import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Trash2, UserPlus } from 'lucide-react'
import { Alert, Button, Card, EmptyState, Modal, PageHeader, Spinner } from '../../components/ui'
import { tableClass } from '../../components/table'
import { api } from '../../lib/endpoints'
import { errorMessage } from '../../lib/errors'
import { queryKeys, useLecturers } from '../../lib/queries'
import type { Lecturer, User } from '../../lib/types'

function RoleChips({ roles }: { roles: { name: string }[] }) {
  return (
    <div className="flex flex-wrap gap-1">
      {roles.map((r) => (
        <span key={r.name} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">{r.name}</span>
      ))}
    </div>
  )
}

export function AdminUsersPage() {
  const queryClient = useQueryClient()
  const users = useQuery({ queryKey: queryKeys.adminUsers, queryFn: api.admin.users })
  const lecturers = useLecturers()
  const lecturerUserIds = new Set((lecturers.data ?? []).map((l) => l.userId))
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null)

  const promote = useMutation({
    mutationFn: (user: User) => api.admin.promoteToLecturer(user.userId),
    onSuccess: async (_message, user) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.lecturers }),
        queryClient.invalidateQueries({ queryKey: queryKeys.adminUsers }),
      ])
      setNotice({ tone: 'success', text: `${user.namaLengkap || user.username} sekarang dosen. Minta dia keluar lalu masuk lagi agar menu dosen muncul.` })
    },
    onError: (error) => setNotice({ tone: 'error', text: errorMessage(error) }),
  })

  return (
    <>
      <PageHeader title="Pengguna" description="Semua akun terdaftar. Jadikan akun sebagai dosen agar bisa dipilih mahasiswa." />
      {notice && <div className="mb-4"><Alert tone={notice.tone}>{notice.text}</Alert></div>}
      {users.isLoading ? (
        <Card><Spinner /></Card>
      ) : users.error ? (
        <Alert>{errorMessage(users.error)}</Alert>
      ) : (users.data ?? []).length === 0 ? (
        <Card><EmptyState title="Belum ada pengguna" /></Card>
      ) : (
        <Card className="overflow-hidden">
          <div className={tableClass.wrapper}>
            <table className={tableClass.table}>
              <thead className="bg-slate-50">
                <tr>
                  <th className={tableClass.th}>Nama</th>
                  <th className={tableClass.th}>Email</th>
                  <th className={tableClass.th}>NPM</th>
                  <th className={tableClass.th}>Role</th>
                  <th className={tableClass.th}><span className="sr-only">Aksi</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(users.data ?? []).map((u) => (
                  <tr key={u.userId} className={tableClass.row}>
                    <td className={tableClass.td}>
                      <p className="font-medium text-slate-900">{u.namaLengkap || '-'}</p>
                      <p className="text-xs text-slate-500">@{u.username}</p>
                    </td>
                    <td className={tableClass.td}>{u.email}</td>
                    <td className={tableClass.td}>{u.npm || '-'}</td>
                    <td className={tableClass.td}><RoleChips roles={u.role} /></td>
                    <td className={`${tableClass.td} text-right`}>
                      {lecturerUserIds.has(u.userId) ? (
                        <span className="text-xs text-slate-500">Sudah dosen</span>
                      ) : (
                        <Button
                          variant="secondary"
                          className="px-2.5 py-1.5"
                          loading={promote.isPending && promote.variables?.userId === u.userId}
                          onClick={() => promote.mutate(u)}
                        >
                          <UserPlus className="size-4" aria-hidden /> Jadikan dosen
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </>
  )
}

export function AdminLecturersPage() {
  const queryClient = useQueryClient()
  const lecturers = useLecturers()
  const [target, setTarget] = useState<Lecturer | null>(null)

  const remove = useMutation({
    mutationFn: (dosenId: string) => api.admin.deleteLecturer(dosenId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.lecturers }),
        queryClient.invalidateQueries({ queryKey: queryKeys.adminUsers }),
      ])
      setTarget(null)
    },
  })

  return (
    <>
      <PageHeader title="Dosen" description="Dosen hanya bisa dihapus jika belum membimbing laporan atau tugas akhir." />
      {lecturers.isLoading ? (
        <Card><Spinner /></Card>
      ) : lecturers.error ? (
        <Alert>{errorMessage(lecturers.error)}</Alert>
      ) : (lecturers.data ?? []).length === 0 ? (
        <Card><EmptyState title="Belum ada dosen" description="Tambahkan dari halaman Pengguna." /></Card>
      ) : (
        <Card className="overflow-hidden">
          <div className={tableClass.wrapper}>
            <table className={tableClass.table}>
              <thead className="bg-slate-50">
                <tr>
                  <th className={tableClass.th}>Nama</th>
                  <th className={tableClass.th}>Email</th>
                  <th className={tableClass.th}>No. HP</th>
                  <th className={tableClass.th}>Prodi</th>
                  <th className={tableClass.th}><span className="sr-only">Aksi</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(lecturers.data ?? []).map((d) => (
                  <tr key={d.dosenId} className={tableClass.row}>
                    <td className={`${tableClass.td} font-medium text-slate-900`}>{d.namaLengkap || '-'}</td>
                    <td className={tableClass.td}>{d.email}</td>
                    <td className={tableClass.td}>{d.noHp || '-'}</td>
                    <td className={tableClass.td}>{d.prodi.map((p) => p.name).join(', ') || '-'}</td>
                    <td className={`${tableClass.td} text-right`}>
                      <Button variant="ghost" className="px-2 py-1 text-red-600 hover:bg-red-50" onClick={() => { remove.reset(); setTarget(d) }}>
                        <Trash2 className="size-4" aria-hidden /> Hapus
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal open={target !== null} title="Hapus dosen?" onClose={() => setTarget(null)}>
        <div className="space-y-4">
          {remove.error && <Alert>{errorMessage(remove.error)}</Alert>}
          <p className="text-sm text-slate-600">
            <strong className="text-slate-900">{target?.namaLengkap || target?.email}</strong> akan dihapus dari daftar dosen. Role DOSEN dicabut, akun penggunanya tetap ada.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setTarget(null)}>Batal</Button>
            <Button variant="danger" loading={remove.isPending} onClick={() => target && remove.mutate(target.dosenId)}>Hapus</Button>
          </div>
        </div>
      </Modal>
    </>
  )
}
