import { verificationOf } from '../lib/format'

const styles = {
  pending: { label: 'Menunggu', className: 'bg-amber-50 text-amber-800 ring-amber-200' },
  approved: { label: 'Diterima', className: 'bg-emerald-50 text-emerald-800 ring-emerald-200' },
  rejected: { label: 'Perlu revisi', className: 'bg-red-50 text-red-800 ring-red-200' },
}

export function StatusBadge({ verifikasi }: { verifikasi: boolean | null | undefined }) {
  const { label, className } = styles[verificationOf(verifikasi)]
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${className}`}>{label}</span>
}
