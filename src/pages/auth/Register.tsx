import { useState, type FormEvent } from 'react'
import { NPM_HINT, NPM_PATTERN } from '../../lib/validation'
import { Link, useNavigate } from 'react-router'
import { AuthShell } from '../../components/AuthShell'
import { Alert, Button, SelectField, TextField } from '../../components/ui'
import { api } from '../../lib/endpoints'
import { errorMessage } from '../../lib/errors'
import type { ProdiName } from '../../lib/types'

export function RegisterPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ username: '', email: '', namaLengkap: '', npm: '', prodi: 'TI' as ProdiName, password: '', confirm: '' })
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }))

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    if (form.password !== form.confirm) {
      setError('Konfirmasi password tidak sama.')
      return
    }
    setLoading(true)
    try {
      await api.auth.register({
        username: form.username.trim(),
        email: form.email.trim(),
        namaLengkap: form.namaLengkap.trim(),
        npm: form.npm.trim(),
        prodi: [form.prodi],
        password: form.password,
      })
      navigate('/login', { replace: true, state: { registered: true } })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      title="Daftar akun mahasiswa"
      footer={
        <>
          Sudah punya akun? <Link to="/login" className="font-medium text-brand-600 hover:underline">Masuk</Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        {error && <Alert>{error}</Alert>}
        <TextField label="Nama lengkap" required value={form.namaLengkap} onChange={set('namaLengkap')} autoComplete="name" />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="NPM" required pattern={NPM_PATTERN} hint={NPM_HINT} value={form.npm} onChange={set('npm')} inputMode="numeric" />
          <SelectField label="Program studi" value={form.prodi} onChange={set('prodi')}>
            <option value="TI">Teknik Informatika</option>
            <option value="SI">Sistem Informasi</option>
          </SelectField>
        </div>
        <TextField
          label="Username"
          hint="10–20 karakter. Bukan email."
          required
          minLength={10}
          maxLength={20}
          value={form.username}
          onChange={set('username')}
          autoComplete="username"
        />
        <TextField label="Email" type="email" required maxLength={50} value={form.email} onChange={set('email')} autoComplete="email" />
        <TextField
          label="Password"
          hint="6–40 karakter."
          type="password"
          required
          minLength={6}
          maxLength={40}
          value={form.password}
          onChange={set('password')}
          autoComplete="new-password"
        />
        <TextField label="Ulangi password" type="password" required value={form.confirm} onChange={set('confirm')} autoComplete="new-password" />
        <Button type="submit" loading={loading} className="w-full">Daftar</Button>
      </form>
    </AuthShell>
  )
}
