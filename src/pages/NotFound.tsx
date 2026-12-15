import { Link } from 'react-router'
import { homePathFor, useAuth } from '../lib/session'

export function NotFoundPage() {
  const { session } = useAuth()
  return (
    <div className="py-20 text-center">
      <p className="text-sm font-semibold text-brand-600">404</p>
      <h1 className="mt-2 text-2xl font-semibold text-slate-900">Halaman tidak ditemukan</h1>
      <p className="mt-2 text-sm text-slate-500">Alamat yang kamu buka tidak ada atau sudah dipindahkan.</p>
      <Link
        to={session ? homePathFor(session.roles) : '/login'}
        className="mt-6 inline-flex rounded-lg bg-brand-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-brand-700"
      >
        Kembali ke beranda
      </Link>
    </div>
  )
}
