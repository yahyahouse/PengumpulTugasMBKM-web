import { useState } from 'react'
import { queryKeys, useMe } from '../lib/queries'
import { api } from '../lib/endpoints'
import { useQuery } from '@tanstack/react-query'
import { NavLink, Outlet } from 'react-router'
import { BookOpen, FileText, GraduationCap, LogOut, Menu, UserCog, Users, UserRound, X } from 'lucide-react'
import { useAuth } from '../lib/session'
import type { Role } from '../lib/types'

interface NavItem {
  to: string
  label: string
  icon: typeof FileText
  roles: Role[]
  /** Which review queue's pending count to show next to the item. */
  queue?: 'reports' | 'finalProjects'
}

/** Number of submissions waiting for this lecturer; only fetched for lecturers. */
function usePendingCounts(enabled: boolean) {
  const reports = useQuery({ queryKey: queryKeys.lecturerReports, queryFn: api.lecturer.reports, enabled })
  const finalProjects = useQuery({ queryKey: queryKeys.lecturerFinalProjects, queryFn: api.lecturer.finalProjects, enabled })
  const pending = (items: { verifikasi: boolean | null }[] | undefined) => (items ?? []).filter((i) => i.verifikasi === null).length
  return { reports: pending(reports.data), finalProjects: pending(finalProjects.data) }
}

const NAV: Array<{ section: string; items: NavItem[] }> = [
  {
    section: 'Mahasiswa',
    items: [
      { to: '/laporan', label: 'Laporan Saya', icon: FileText, roles: ['MAHASISWA'] },
      { to: '/tugas-akhir', label: 'Tugas Akhir Saya', icon: GraduationCap, roles: ['MAHASISWA'] },
    ],
  },
  {
    section: 'Dosen',
    items: [
      { to: '/dosen/laporan', label: 'Laporan Bimbingan', icon: FileText, roles: ['DOSEN'], queue: 'reports' },
      { to: '/dosen/tugas-akhir', label: 'Tugas Akhir Bimbingan', icon: GraduationCap, roles: ['DOSEN'], queue: 'finalProjects' },
    ],
  },
  {
    section: 'Admin',
    items: [
      { to: '/admin/laporan', label: 'Semua Laporan', icon: FileText, roles: ['ADMIN'] },
      { to: '/admin/tugas-akhir', label: 'Semua Tugas Akhir', icon: GraduationCap, roles: ['ADMIN'] },
      { to: '/admin/pengguna', label: 'Pengguna', icon: Users, roles: ['ADMIN'] },
      { to: '/admin/dosen', label: 'Dosen', icon: UserCog, roles: ['ADMIN'] },
    ],
  },
]

export function Layout() {
  const { session, hasRole, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const me = useMe()
  const pendingCounts = usePendingCounts(hasRole('DOSEN'))
  const displayName = me.data?.namaLengkap || session?.username

  const sections = NAV.map((s) => ({ ...s, items: s.items.filter((i) => hasRole(...i.roles)) })).filter(
    (s) => s.items.length > 0,
  )

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`

  const nav = (
    <nav className="flex h-full flex-col gap-6 p-4" aria-label="Navigasi utama">
      <div className="flex items-center gap-2 px-2">
        <BookOpen className="size-6 text-brand-600" aria-hidden />
        <span className="font-semibold text-slate-900">Pengumpul MBKM</span>
      </div>
      <div className="flex-1 space-y-6">
        {sections.map((section) => (
          <div key={section.section}>
            {sections.length > 1 && (
              <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wide text-slate-400">{section.section}</p>
            )}
            <ul className="space-y-1">
              {section.items.map((item) => (
                <li key={item.to}>
                  <NavLink to={item.to} className={linkClass} onClick={() => setOpen(false)}>
                    <item.icon className="size-4" aria-hidden />
                    <span className="flex-1">{item.label}</span>
                    {item.queue && pendingCounts[item.queue] > 0 && (
                      <span
                        className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800"
                        aria-label={`${pendingCounts[item.queue]} menunggu review`}
                      >
                        {pendingCounts[item.queue]}
                      </span>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="space-y-1 border-t border-slate-200 pt-4">
        <NavLink to="/profil" className={linkClass} onClick={() => setOpen(false)}>
          <UserRound className="size-4" aria-hidden />
          <span className="min-w-0">
            <span className="block truncate">{displayName}</span>
            <span className="block truncate text-xs font-normal text-slate-500">{session?.email}</span>
          </span>
        </NavLink>
        <button
          type="button"
          onClick={logout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
        >
          <LogOut className="size-4" aria-hidden />
          Keluar
        </button>
      </div>
    </nav>
  )

  return (
    <div className="min-h-screen lg:flex">
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block">
        <div className="sticky top-0 h-screen">{nav}</div>
      </aside>

      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
        <span className="flex items-center gap-2 font-semibold">
          <BookOpen className="size-5 text-brand-600" aria-hidden /> Pengumpul MBKM
        </span>
        <button type="button" onClick={() => setOpen(true)} className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100" aria-label="Buka menu">
          <Menu className="size-5" />
        </button>
      </header>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 bg-white shadow-xl">
            <button type="button" onClick={() => setOpen(false)} className="absolute top-4 right-4 rounded-md p-1 text-slate-400 hover:bg-slate-100" aria-label="Tutup menu">
              <X className="size-5" />
            </button>
            {nav}
          </div>
        </div>
      )}

      <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 sm:py-8">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
