import { useState, type FormEvent } from 'react'
import { NPM_HINT, NPM_PATTERN, PHONE_HINT, PHONE_PATTERN } from '../lib/validation'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Alert, Button, Card, PageHeader, Spinner, TextField } from '../components/ui'
import { api } from '../lib/endpoints'
import { errorMessage } from '../lib/errors'
import { queryKeys, useMe } from '../lib/queries'
import type { User } from '../lib/types'

function ProfileForm({ user }: { user: User }) {
  const queryClient = useQueryClient()
  const [form, setForm] = useState({ namaLengkap: user.namaLengkap ?? '', npm: user.npm ?? '', noHp: user.noHp ?? '', password: '' })
  const mutation = useMutation({
    mutationFn: () => api.me.updateProfile(form),
    onSuccess: async () => {
      setForm((f) => ({ ...f, password: '' }))
      await queryClient.invalidateQueries({ queryKey: queryKeys.me })
    },
  })
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }))

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    mutation.mutate()
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {mutation.isSuccess && <Alert tone="success">Profil berhasil diperbarui.</Alert>}
      {mutation.error && <Alert>{errorMessage(mutation.error)}</Alert>}
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Username" value={user.username} disabled autoComplete="username" />
        <TextField label="Email" value={user.email} disabled autoComplete="email" />
      </div>
      <TextField label="Nama lengkap" required value={form.namaLengkap} onChange={set('namaLengkap')} autoComplete="name" />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="NPM" required pattern={NPM_PATTERN} hint={NPM_HINT} inputMode="numeric" autoComplete="off" value={form.npm} onChange={set('npm')} />
        <TextField label="No. HP" required type="tel" pattern={PHONE_PATTERN} hint={PHONE_HINT} autoComplete="tel" value={form.noHp} onChange={set('noHp')} />
      </div>
      <TextField label="Password saat ini" hint="Diperlukan untuk menyimpan perubahan." type="password" required value={form.password} onChange={set('password')} autoComplete="current-password" />
      <div className="flex justify-end">
        <Button type="submit" loading={mutation.isPending}>Simpan profil</Button>
      </div>
    </form>
  )
}

function PasswordForm() {
  const [form, setForm] = useState({ old: '', next: '', retype: '' })
  const mutation = useMutation({
    mutationFn: () => api.me.changePassword(form.old, form.next, form.retype),
    onSuccess: () => setForm({ old: '', next: '', retype: '' }),
  })
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }))

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        mutation.mutate()
      }}
      className="space-y-4"
    >
      {mutation.isSuccess && <Alert tone="success">Password berhasil diganti.</Alert>}
      {mutation.error && <Alert>{errorMessage(mutation.error)}</Alert>}
      <TextField label="Password lama" type="password" required value={form.old} onChange={set('old')} autoComplete="current-password" />
      <TextField label="Password baru" type="password" required value={form.next} onChange={set('next')} autoComplete="new-password" />
      <TextField label="Ulangi password baru" type="password" required value={form.retype} onChange={set('retype')} autoComplete="new-password" />
      <div className="flex justify-end">
        <Button type="submit" loading={mutation.isPending}>Ganti password</Button>
      </div>
    </form>
  )
}

export function ProfilePage() {
  const me = useMe()
  return (
    <>
      <PageHeader title="Profil" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="mb-4 font-semibold text-slate-900">Data diri</h2>
          {me.isLoading ? <Spinner /> : me.error ? <Alert>{errorMessage(me.error)}</Alert> : me.data && <ProfileForm user={me.data} />}
        </Card>
        <Card className="p-6">
          <h2 className="mb-4 font-semibold text-slate-900">Ganti password</h2>
          <PasswordForm />
        </Card>
      </div>
    </>
  )
}
