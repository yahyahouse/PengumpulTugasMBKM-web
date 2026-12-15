import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { AuthShell } from '../../components/AuthShell'
import { Alert, Button, TextField } from '../../components/ui'
import { api } from '../../lib/endpoints'
import { errorMessage } from '../../lib/errors'

export function ResetPasswordPage() {
  const [token, setToken] = useState('')
  const [password, setPassword] = useState('')
  const [retype, setRetype] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const [loading, setLoading] = useState(false)

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    if (password !== retype) {
      setError('Konfirmasi password tidak sama.')
      return
    }
    setLoading(true)
    try {
      await api.auth.resetPassword(token.trim(), password, retype)
      setDone(true)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell title="Reset password" footer={<Link to="/login" className="font-medium text-brand-600 hover:underline">Kembali ke halaman masuk</Link>}>
      {done ? (
        <Alert tone="success">Password berhasil diganti. Silakan masuk dengan password baru.</Alert>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          {error && <Alert>{error}</Alert>}
          <TextField label="Token dari email" required value={token} onChange={(e) => setToken(e.target.value)} autoComplete="one-time-code" />
          <TextField label="Password baru" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
          <TextField label="Ulangi password baru" type="password" required value={retype} onChange={(e) => setRetype(e.target.value)} autoComplete="new-password" />
          <Button type="submit" loading={loading} className="w-full">Simpan password</Button>
        </form>
      )}
    </AuthShell>
  )
}
