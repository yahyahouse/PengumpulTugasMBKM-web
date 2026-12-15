import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'react-router'
import { Trash2, UserPlus } from 'lucide-react'
import { Alert, Button, Card, EmptyState, Modal, PageHeader, Spinner } from '../../components/ui'
import { tableClass } from '../../components/table'
import { api } from '../../lib/endpoints'
import { errorMessage } from '../../lib/errors'
import { queryKeys, useLecturers } from '../../lib/queries'
import type { Lecturer, Role, User } from '../../lib/types'

function RoleChips({ roles }: { roles: { name: string }[] }) {
  return (
    <div className="flex flex-wrap gap-1">
      {roles.map((r) => (
        <span key={r.name} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">{r.name}</span>
      ))}
    </div>
  )
}

const ROLE_FILTERS: Array<{ value: Role | null; label: string }> = [
  { value: null, label: 'Semua' },
  { value: 'MAHASISWA', label: 'Mahasiswa' },
  { value: 'DOSEN', label: 'Dosen' },
  { value: 'ADMIN', label: 'Admin' },
]

function hasRole(user: User, role: Role | null) {
  return role === null || user.role.some((r) => r.name === role)
}

/** Tabs that filter the user list by role; the choice lives in ?role= so it survives a refresh. */
function RoleFilter({ users, value, onChange }: { users: User[]; value: Role | null; onChange: (role: Role | null) => void }) {
  return (
    <div role="tablist" aria-label="Filter role" className="mb-4 inline-flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
      {ROLE_FILTERS.map((f) => {
        const active = f.value === value
        return (
          <button
            key={f.label}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(f.value)}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              active ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {f.label}
            <span className="ml-1.5 text-xs text-slate-400">{users.filter((u) => hasRole(u, f.value)).length}</span>
          </button>
        )
      })}
    </div>
  )
}

export function AdminUsersPage() {
  const queryClient = useQueryClient()
  const users = useQuery({ queryKey: queryKeys.adminUsers, queryFn: api.admin.users })
  const lecturers = useLecturers()
  const lecturerUserIds = new Set((lecturers.data ?? []).map((l) => l.userId))
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null)
  const [searchParams, setSearchParams] = useSearchParams()
  const roleParam = searchParams.get('role')
  const roleFilter = ROLE_FILTERS.some((f) => f.value === roleParam) ? (roleParam as Role) : null
  const allUsers = users.data ?? []
  const visibleUsers = allUsers.filter((u) => hasRole(u, roleFilter))

  function changeRole(role: Role | null) {
    setSearchParams(role ? { role } : {}, { replace: true })
  }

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
      ) : allUsers.length === 0 ? (
        <Card><EmptyState title="Belum ada pengguna" /></Card>
      ) : (
        <>
          <RoleFilter users={allUsers} value={roleFilter} onChange={changeRole} />
          {visibleUsers.length === 0 ? (
            <Card><EmptyState title="Tidak ada pengguna dengan role ini" /></Card>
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
                    {visibleUsers.map((u) => (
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
      )}
    </>
  )
}

/** dosenId -> number of reports and final projects they supervise (the backend refuses to delete those). */
function useSupervisedCounts(): Map<string, number> {
  const reports = useQuery({ queryKey: queryKeys.adminReports, queryFn: api.admin.reports })
  const finalProjects = useQuery({ queryKey: queryKeys.adminFinalProjects, queryFn: api.admin.finalProjects })
  const counts = new Map<string, number>()
  for (const item of [...(reports.data ?? []), ...(finalProjects.data ?? [])]) {
    counts.set(item.dosenId, (counts.get(item.dosenId) ?? 0) + 1)
  }
  return counts
}

export function AdminLecturersPage() {
  const queryClient = useQueryClient()
  const lecturers = useLecturers()
  const [target, setTarget] = useState<Lecturer | null>(null)
  const supervisedCount = useSupervisedCounts()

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
                      {(supervisedCount.get(d.dosenId) ?? 0) > 0 ? (
                        <span className="text-xs whitespace-nowrap text-slate-500">
                          Membimbing {supervisedCount.get(d.dosenId)} kiriman, tidak bisa dihapus
                        </span>
                      ) : (
                        <Button variant="ghost" className="px-2 py-1 text-red-600 hover:bg-red-50" onClick={() => { remove.reset(); setTarget(d) }}>
                          <Trash2 className="size-4" aria-hidden /> Hapus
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
