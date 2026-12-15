import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { AuthShell } from '../../components/AuthShell'
import { Alert, Button, TextField } from '../../components/ui'
import { homePathFor, useAuth } from '../../lib/session'
import { errorMessage } from '../../lib/errors'

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const registered = Boolean((location.state as { registered?: boolean } | null)?.registered)

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const session = await login(email.trim(), password)
      const from = (location.state as { from?: string } | null)?.from
      navigate(from ?? homePathFor(session.roles), { replace: true })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      title="Masuk"
      subtitle="Pengumpulan laporan dan tugas akhir MBKM"
      footer={
        <>
          Belum punya akun? <Link to="/register" className="font-medium text-brand-600 hover:underline">Daftar</Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        {registered && !error && <Alert tone="success">Akun berhasil dibuat. Silakan masuk.</Alert>}
        {error && <Alert>{error}</Alert>}
        <TextField label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <TextField label="Password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        <div className="flex justify-end">
          <Link to="/lupa-password" className="text-sm text-brand-600 hover:underline">Lupa password?</Link>
        </div>
        <Button type="submit" loading={loading} className="w-full">Masuk</Button>
      </form>
    </AuthShell>
  )
}
