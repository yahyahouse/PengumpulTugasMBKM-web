import { type Verification } from '../lib/format'
import { PROGRAMS } from '../lib/programs'
import { useLecturers } from '../lib/queries'

const STATUS_OPTIONS: Array<{ value: Verification; label: string }> = [
  { value: 'pending', label: 'Menunggu' },
  { value: 'rejected', label: 'Perlu revisi' },
  { value: 'approved', label: 'Diterima' },
]

const controlClass =
  'rounded-lg border-0 bg-white px-3 py-2 text-sm text-slate-900 ring-1 ring-slate-300 focus:ring-2 focus:ring-brand-500 focus:outline-none'

export function FilterBar({
  values,
  onChange,
  onReset,
  active,
  shown,
  total,
}: {
  values: { status: string; program: string; dosen: string; q: string }
  onChange: (key: string, value: string) => void
  onReset: () => void
  active: boolean
  shown: number
  total: number
}) {
  const lecturers = useLecturers()
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2" role="search" aria-label="Filter kiriman">
      <input
        type="search"
        placeholder="Cari nama atau NPM"
        aria-label="Cari nama atau NPM mahasiswa"
        value={values.q}
        onChange={(e) => onChange('q', e.target.value)}
        className={`${controlClass} w-full sm:w-56`}
      />
      <select aria-label="Status" value={values.status} onChange={(e) => onChange('status', e.target.value)} className={controlClass}>
        <option value="">Semua status</option>
        {STATUS_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
      <select aria-label="Program" value={values.program} onChange={(e) => onChange('program', e.target.value)} className={controlClass}>
        <option value="">Semua program</option>
        {PROGRAMS.map((p) => (
          <option key={p.id} value={p.id}>{p.label}</option>
        ))}
      </select>
      <select aria-label="Dosen" value={values.dosen} onChange={(e) => onChange('dosen', e.target.value)} className={controlClass}>
        <option value="">Semua dosen</option>
        {(lecturers.data ?? []).map((d) => (
          <option key={d.dosenId} value={d.dosenId}>{d.namaLengkap || d.email}</option>
        ))}
      </select>
      {active && (
        <button type="button" onClick={onReset} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100">
          Reset
        </button>
      )}
      <span className="ml-auto text-xs text-slate-500" aria-live="polite">
        {active ? `${shown} dari ${total}` : `${total}`} kiriman
      </span>
    </div>
  )
}
