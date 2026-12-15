import { ChevronLeft, ChevronRight } from 'lucide-react'

/** page is 1-based. Renders nothing when everything fits on one page. */
export function Pagination({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (page: number) => void }) {
  if (totalPages <= 1) return null
  const button =
    'inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50'
  return (
    <nav className="mt-4 flex items-center justify-between gap-2" aria-label="Halaman">
      <button type="button" className={button} disabled={page <= 1} onClick={() => onChange(page - 1)}>
        <ChevronLeft className="size-4" aria-hidden /> Sebelumnya
      </button>
      <span className="text-sm text-slate-600" aria-current="page">
        Halaman {page} dari {totalPages}
      </span>
      <button type="button" className={button} disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        Berikutnya <ChevronRight className="size-4" aria-hidden />
      </button>
    </nav>
  )
}
