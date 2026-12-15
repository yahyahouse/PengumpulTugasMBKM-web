import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { AuthShell } from '../../components/AuthShell'
import { Alert, Button, TextField } from '../../components/ui'
import { api } from '../../lib/endpoints'
import { errorMessage } from '../../lib/errors'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setLoading(true)
    try {
      await api.auth.forgotPassword(email.trim())
      setSent(true)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      title="Lupa password"
      subtitle="Kami kirim token reset ke email kamu"
      footer={<Link to="/login" className="font-medium text-brand-600 hover:underline">Kembali ke halaman masuk</Link>}
    >
      {sent ? (
        <div className="space-y-4">
          <Alert tone="success">Token reset sudah dikirim ke {email}. Cek inbox atau folder spam.</Alert>
          <Link
            to="/reset-password"
            className="block w-full rounded-lg bg-brand-600 px-3.5 py-2 text-center text-sm font-medium text-white hover:bg-brand-700"
          >
            Saya sudah punya token
          </Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          {error && <Alert>{error}</Alert>}
          <TextField label="Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          <Button type="submit" loading={loading} className="w-full">Kirim token</Button>
          <p className="text-center text-sm">
            <Link to="/reset-password" className="text-brand-600 hover:underline">Sudah punya token?</Link>
          </p>
        </form>
      )}
    </AuthShell>
  )
}
