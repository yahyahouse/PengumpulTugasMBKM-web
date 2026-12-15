import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query'
import { Check, Download, X } from 'lucide-react'
import { Alert, Button, Card, EmptyState, Modal, Spinner, TextArea } from './ui'
import { tableClass } from './table'
import { StatusBadge } from './StatusBadge'
import { downloadBase64, formatDate, reportTitle } from '../lib/format'
import { errorMessage } from '../lib/errors'
import { programLabel } from '../lib/programs'
import type { FinalProject, Report } from '../lib/types'

interface TableState {
  isLoading: boolean
  error: unknown
}

export interface EmptyText {
  title: string
  description?: string
}

const DEFAULT_EMPTY: EmptyText = { title: 'Belum ada data', description: 'Data akan muncul di sini setelah dikumpulkan.' }

function TableFrame({ state, empty, emptyText = DEFAULT_EMPTY, children }: { state: TableState; empty: boolean; emptyText?: EmptyText; children: ReactNode }) {
  if (state.isLoading) return <Card><Spinner /></Card>
  if (state.error) return <Alert>{errorMessage(state.error)}</Alert>
  if (empty) return <Card><EmptyState title={emptyText.title} description={emptyText.description} /></Card>
  return <Card className="overflow-hidden"><div className={tableClass.wrapper}>{children}</div></Card>
}

function StudentName({ name, npm }: { name: string | null; npm: string | null }) {
  return (
    <>
      <p className="font-medium text-slate-900">{name ?? '-'}</p>
      {npm && <p className="text-xs text-slate-500">{npm}</p>}
    </>
  )
}

function Note({ text }: { text: string | null }) {
  return text ? <p className="max-w-xs text-xs text-slate-600">{text}</p> : <span className="text-slate-400">-</span>
}

export function ReportTable({
  reports,
  state,
  showStudent = false,
  detailBase,
  emptyText,
  actions,
}: {
  reports: Report[] | undefined
  state: TableState
  showStudent?: boolean
  /** Rows link to `${detailBase}/${laporanId}`. */
  detailBase: string
  emptyText?: EmptyText
  actions?: (report: Report) => ReactNode
}) {
  const rows = reports ?? []
  return (
    <TableFrame state={state} empty={rows.length === 0} emptyText={emptyText}>
      <table className={tableClass.table}>
        <thead className="bg-slate-50">
          <tr>
            {showStudent && <th className={tableClass.th}>Mahasiswa</th>}
            <th className={tableClass.th}>Laporan</th>
            <th className={tableClass.th}>Program</th>
            <th className={tableClass.th}>Dosen</th>
            <th className={tableClass.th}>Status</th>
            <th className={tableClass.th}>Catatan</th>
            <th className={tableClass.th}>Diperbarui</th>
            {actions && <th className={tableClass.th}><span className="sr-only">Aksi</span></th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((r) => (
            <tr key={r.laporanId} className={tableClass.row}>
              {showStudent && <td className={tableClass.td}><StudentName name={r.namaMahasiswa} npm={r.npmMahasiswa} /></td>}
              <td className={tableClass.td}>
                <Link to={`${detailBase}/${r.laporanId}`} className="font-medium text-brand-700 hover:underline">
                  {reportTitle(r)}
                </Link>
                {r.periode && <p className="text-xs text-slate-500">{r.periode}</p>}
              </td>
              <td className={tableClass.td}>{programLabel(r.programId)}</td>
              <td className={tableClass.td}>{r.namaDosen ?? '-'}</td>
              <td className={tableClass.td}><StatusBadge verifikasi={r.verifikasi} /></td>
              <td className={tableClass.td}><Note text={r.catatan} /></td>
              <td className={`${tableClass.td} whitespace-nowrap text-slate-500`}>{formatDate(r.waktuUpdate ?? r.waktuPengumpulan)}</td>
              {actions && <td className={`${tableClass.td} text-right`}>{actions(r)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </TableFrame>
  )
}

const FILE_FIELDS = [
  { key: 'laporan', label: 'Laporan' },
  { key: 'sertifikat', label: 'Sertifikat' },
  { key: 'lembarPengesahan', label: 'Pengesahan' },
  { key: 'nilai', label: 'Nilai' },
] as const

export function FileLinks({ project }: { project: FinalProject }) {
  const present = FILE_FIELDS.filter((f) => project[f.key])
  if (present.length === 0) return <span className="text-slate-400">-</span>
  return (
    <div className="flex flex-wrap gap-1.5">
      {present.map((f) => (
        <button
          key={f.key}
          type="button"
          onClick={() => downloadBase64(project[f.key] as string, `${f.key}-TA${project.tugasAkhirId}`)}
          className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200"
        >
          <Download className="size-3" aria-hidden />
          {f.label}
        </button>
      ))}
    </div>
  )
}

export function FinalProjectTable({
  projects,
  state,
  showStudent = false,
  detailBase,
  emptyText,
  actions,
}: {
  projects: FinalProject[] | undefined
  state: TableState
  showStudent?: boolean
  /** Rows link to `${detailBase}/${tugasAkhirId}`. */
  detailBase: string
  emptyText?: EmptyText
  actions?: (project: FinalProject) => ReactNode
}) {
  const rows = projects ?? []
  return (
    <TableFrame state={state} empty={rows.length === 0} emptyText={emptyText}>
      <table className={tableClass.table}>
        <thead className="bg-slate-50">
          <tr>
            {showStudent && <th className={tableClass.th}>Mahasiswa</th>}
            <th className={tableClass.th}>Tugas akhir</th>
            <th className={tableClass.th}>Berkas</th>
            <th className={tableClass.th}>Program</th>
            <th className={tableClass.th}>Dosen</th>
            <th className={tableClass.th}>Status</th>
            <th className={tableClass.th}>Catatan</th>
            <th className={tableClass.th}>Diperbarui</th>
            {actions && <th className={tableClass.th}><span className="sr-only">Aksi</span></th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((p) => (
            <tr key={p.tugasAkhirId} className={tableClass.row}>
              {showStudent && <td className={tableClass.td}><StudentName name={p.namaMahasiswa} npm={p.npmMahasiswa} /></td>}
              <td className={`${tableClass.td} whitespace-nowrap`}>
                <Link to={`${detailBase}/${p.tugasAkhirId}`} className="font-medium text-brand-700 hover:underline">
                  Tugas Akhir #{p.tugasAkhirId}
                </Link>
              </td>
              <td className={tableClass.td}><FileLinks project={p} /></td>
              <td className={tableClass.td}>{programLabel(p.programId)}</td>
              <td className={tableClass.td}>{p.namaDosen ?? '-'}</td>
              <td className={tableClass.td}><StatusBadge verifikasi={p.verifikasi} /></td>
              <td className={tableClass.td}><Note text={p.catatan} /></td>
              <td className={`${tableClass.td} whitespace-nowrap text-slate-500`}>{formatDate(p.waktuUpdate ?? p.waktuPengumpulan)}</td>
              {actions && <td className={`${tableClass.td} text-right`}>{actions(p)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </TableFrame>
  )
}

/** Approve / reject buttons for a pending submission; rejection asks for a note. */
export function ReviewActions({
  verifikasi,
  invalidate,
  approve,
  reject,
}: {
  verifikasi: boolean | null
  /** Queries to refresh after a decision (lists, details, history). */
  invalidate: QueryKey[]
  approve: () => Promise<unknown>
  reject: (catatan: string) => Promise<unknown>
}) {
  const queryClient = useQueryClient()
  const [rejecting, setRejecting] = useState(false)
  const [catatan, setCatatan] = useState('')
  const onSuccess = () => Promise.all(invalidate.map((queryKey) => queryClient.invalidateQueries({ queryKey })))

  const approveMutation = useMutation({ mutationFn: approve, onSuccess })
  const rejectMutation = useMutation({
    mutationFn: () => reject(catatan.trim()),
    onSuccess: async () => {
      await onSuccess()
      setRejecting(false)
      setCatatan('')
    },
  })

  // Only pending submissions need a decision; a student's revision puts them back to pending.
  if (verifikasi !== null) {
    return (
      <span className="text-xs whitespace-nowrap text-slate-500">
        {verifikasi ? 'Selesai' : 'Menunggu revisi mahasiswa'}
      </span>
    )
  }

  return (
    <div className="space-y-1.5">
      <div className="flex justify-end gap-2 whitespace-nowrap">
        <Button
          variant="secondary"
          className="px-2.5 py-1.5"
          loading={approveMutation.isPending}
          onClick={() => approveMutation.mutate()}
        >
          <Check className="size-4 text-emerald-600" aria-hidden /> Terima
        </Button>
        <Button variant="secondary" className="px-2.5 py-1.5" onClick={() => setRejecting(true)}>
          <X className="size-4 text-red-600" aria-hidden /> Tolak
        </Button>
      </div>
      {approveMutation.error && (
        <p role="alert" className="text-right text-xs text-red-600">{errorMessage(approveMutation.error)}</p>
      )}

      <Modal open={rejecting} title="Tolak dan beri catatan" onClose={() => setRejecting(false)}>
        <form
          className="space-y-4 text-left"
          onSubmit={(e) => {
            e.preventDefault()
            rejectMutation.mutate()
          }}
        >
          {rejectMutation.error && <Alert>{errorMessage(rejectMutation.error)}</Alert>}
          <TextArea label="Catatan untuk mahasiswa" required value={catatan} onChange={(e) => setCatatan(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setRejecting(false)}>Batal</Button>
            <Button type="submit" variant="danger" loading={rejectMutation.isPending}>Tolak</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
