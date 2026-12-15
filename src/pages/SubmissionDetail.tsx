import { useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { useQuery, type QueryKey } from '@tanstack/react-query'
import { ArrowLeft, Pencil } from 'lucide-react'
import { FinalProjectForm } from '../components/FinalProjectForm'
import { ReportForm } from '../components/ReportForm'
import { StatusBadge } from '../components/StatusBadge'
import { FileLinks, ReviewActions } from '../components/submissions'
import { Alert, Button, Card, Modal, Spinner } from '../components/ui'
import { api } from '../lib/endpoints'
import { errorMessage } from '../lib/errors'
import { formatDate, reportTitle, splitLinks } from '../lib/format'
import { programLabel } from '../lib/programs'
import { queryKeys } from '../lib/queries'
import type { FinalProject, HistoryAction, HistoryEntry, Report } from '../lib/types'
import { NotFoundPage } from './NotFound'

export type Scope = 'student' | 'lecturer' | 'admin'

const LIST_KEY = {
  report: { student: queryKeys.studentReports, lecturer: queryKeys.lecturerReports, admin: queryKeys.adminReports },
  finalProject: { student: queryKeys.studentFinalProjects, lecturer: queryKeys.lecturerFinalProjects, admin: queryKeys.adminFinalProjects },
} as const

const BACK = {
  report: { student: '/laporan', lecturer: '/dosen/laporan', admin: '/admin/laporan' },
  finalProject: { student: '/tugas-akhir', lecturer: '/dosen/tugas-akhir', admin: '/admin/tugas-akhir' },
} as const

const FETCH_REPORT = { student: api.student.report, lecturer: api.lecturer.report, admin: api.admin.report }
const FETCH_FINAL_PROJECT = { student: api.student.finalProject, lecturer: api.lecturer.finalProject, admin: api.admin.finalProject }

const ACTION_LABEL: Record<HistoryAction, string> = {
  DIKIRIM: 'Dikirim',
  DIREVISI: 'Direvisi mahasiswa',
  DITERIMA: 'Diterima dosen',
  PERLU_REVISI: 'Perlu revisi',
}

const ACTION_DOT: Record<HistoryAction, string> = {
  DIKIRIM: 'bg-slate-400',
  DIREVISI: 'bg-brand-500',
  DITERIMA: 'bg-emerald-500',
  PERLU_REVISI: 'bg-red-500',
}

function useIdParam(): number | null {
  const { id } = useParams()
  const n = Number(id)
  return Number.isInteger(n) && n > 0 ? n : null
}

function LinkedText({ text }: { text: string }) {
  return (
    <p className="text-sm whitespace-pre-line break-words text-slate-800">
      {splitLinks(text).map((part, i) =>
        part.href ? (
          <a key={i} href={part.href} target="_blank" rel="noopener noreferrer" className="text-brand-700 underline hover:text-brand-600">
            {part.text}
          </a>
        ) : (
          <span key={i}>{part.text}</span>
        ),
      )}
    </p>
  )
}

function Meta({ items }: { items: Array<[string, ReactNode]> }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt className="text-xs font-medium text-slate-500">{label}</dt>
          <dd className="mt-0.5 text-sm text-slate-900">{value || '-'}</dd>
        </div>
      ))}
    </dl>
  )
}

function History({ queryKey, load, submittedAt }: { queryKey: QueryKey; load: () => Promise<HistoryEntry[]>; submittedAt: Report['waktuPengumpulan'] }) {
  const history = useQuery({ queryKey, queryFn: load })
  if (history.isLoading) return <Spinner />
  if (history.error) return <Alert>{errorMessage(history.error)}</Alert>
  // Submissions made before history was recorded only know when they were sent.
  const entries: HistoryEntry[] = history.data?.length
    ? history.data
    : [{ aksi: 'DIKIRIM', catatan: null, olehNama: null, waktu: submittedAt }]
  return (
    <ol className="space-y-4">
      {entries.map((entry, i) => (
        <li key={i} className="flex gap-3">
          <span className={`mt-1.5 size-2.5 shrink-0 rounded-full ${ACTION_DOT[entry.aksi]}`} aria-hidden />
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-900">
              {ACTION_LABEL[entry.aksi]}
              {entry.olehNama && <span className="font-normal text-slate-500"> oleh {entry.olehNama}</span>}
            </p>
            <p className="text-xs text-slate-500">{formatDate(entry.waktu)}</p>
            {entry.catatan && <p className="mt-1 rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-700">{entry.catatan}</p>}
          </div>
        </li>
      ))}
    </ol>
  )
}

function DetailShell({
  back,
  title,
  subtitle,
  verifikasi,
  actions,
  children,
  history,
}: {
  back: string
  title: string
  subtitle?: string | null
  verifikasi: boolean | null
  actions?: ReactNode
  children: ReactNode
  history: ReactNode
}) {
  return (
    <>
      <Link to={back} className="mb-4 inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900">
        <ArrowLeft className="size-4" aria-hidden /> Kembali
      </Link>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold break-words text-slate-900">{title}</h1>
            <StatusBadge verifikasi={verifikasi} />
          </div>
          {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
        </div>
        {actions}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">{children}</div>
        <Card className="h-fit p-6">
          <h2 className="mb-4 font-semibold text-slate-900">Riwayat</h2>
          {history}
        </Card>
      </div>
    </>
  )
}

function lecturerNote(verifikasi: boolean | null, catatan: string | null) {
  return verifikasi === false && catatan ? <Alert>Catatan dosen: {catatan}</Alert> : null
}

export function ReportDetailPage({ scope }: { scope: Scope }) {
  const id = useIdParam()
  const [editing, setEditing] = useState(false)
  const listKey = LIST_KEY.report[scope]
  const historyKey = [...queryKeys.history, 'report', id]
  const query = useQuery({
    queryKey: [...listKey, 'detail', id],
    queryFn: () => FETCH_REPORT[scope](id!),
    enabled: id !== null,
  })

  if (id === null || (query.error && /not found/i.test(errorMessage(query.error)))) return <NotFoundPage />
  if (query.isLoading) return <Spinner />
  if (query.error || !query.data) return <Alert>{errorMessage(query.error)}</Alert>
  const r = query.data

  const actions =
    scope === 'student' && r.verifikasi !== true ? (
      <Button variant="secondary" onClick={() => setEditing(true)}>
        <Pencil className="size-4" aria-hidden /> Ubah
      </Button>
    ) : scope === 'lecturer' && r.verifikasi === null ? (
      <ReviewActions
        verifikasi={r.verifikasi}
        invalidate={[listKey, queryKeys.history]}
        approve={() => api.lecturer.approveReport(r.laporanId)}
        reject={(catatan) => api.lecturer.rejectReport(r.laporanId, catatan)}
      />
    ) : undefined

  return (
    <DetailShell
      back={BACK.report[scope]}
      title={reportTitle(r)}
      subtitle={r.periode}
      verifikasi={r.verifikasi}
      actions={actions}
      history={<History queryKey={historyKey} load={() => api.history.report(r.laporanId)} submittedAt={r.waktuPengumpulan} />}
    >
      {lecturerNote(r.verifikasi, r.catatan)}
      <Card className="p-6">
        <Meta
          items={[
            ['Mahasiswa', r.namaMahasiswa && `${r.namaMahasiswa}${r.npmMahasiswa ? ` (${r.npmMahasiswa})` : ''}`],
            ['Dosen pembimbing', r.namaDosen],
            ['Program', programLabel(r.programId)],
            ['Periode', r.periode],
            ['Dikirim', formatDate(r.waktuPengumpulan)],
            ['Diperbarui', formatDate(r.waktuUpdate)],
          ]}
        />
      </Card>
      <Card className="p-6">
        <h2 className="mb-3 font-semibold text-slate-900">Isi laporan</h2>
        <LinkedText text={r.laporan} />
      </Card>
      <Modal open={editing} title="Ubah laporan" onClose={() => setEditing(false)}>
        {editing && <ReportForm initial={r} onDone={() => setEditing(false)} />}
      </Modal>
    </DetailShell>
  )
}

export function FinalProjectDetailPage({ scope }: { scope: Scope }) {
  const id = useIdParam()
  const [editing, setEditing] = useState(false)
  const listKey = LIST_KEY.finalProject[scope]
  const historyKey = [...queryKeys.history, 'final-project', id]
  const query = useQuery({
    queryKey: [...listKey, 'detail', id],
    queryFn: () => FETCH_FINAL_PROJECT[scope](id!),
    enabled: id !== null,
  })

  if (id === null || (query.error && /not found/i.test(errorMessage(query.error)))) return <NotFoundPage />
  if (query.isLoading) return <Spinner />
  if (query.error || !query.data) return <Alert>{errorMessage(query.error)}</Alert>
  const p: FinalProject = query.data

  const actions =
    scope === 'student' && p.verifikasi !== true ? (
      <Button variant="secondary" onClick={() => setEditing(true)}>
        <Pencil className="size-4" aria-hidden /> Ubah
      </Button>
    ) : scope === 'lecturer' && p.verifikasi === null ? (
      <ReviewActions
        verifikasi={p.verifikasi}
        invalidate={[listKey, queryKeys.history]}
        approve={() => api.lecturer.approveFinalProject(p.tugasAkhirId)}
        reject={(catatan) => api.lecturer.rejectFinalProject(p.tugasAkhirId, catatan)}
      />
    ) : undefined

  return (
    <DetailShell
      back={BACK.finalProject[scope]}
      title={`Tugas Akhir #${p.tugasAkhirId}`}
      subtitle={programLabel(p.programId)}
      verifikasi={p.verifikasi}
      actions={actions}
      history={<History queryKey={historyKey} load={() => api.history.finalProject(p.tugasAkhirId)} submittedAt={p.waktuPengumpulan} />}
    >
      {lecturerNote(p.verifikasi, p.catatan)}
      <Card className="p-6">
        <Meta
          items={[
            ['Mahasiswa', p.namaMahasiswa && `${p.namaMahasiswa}${p.npmMahasiswa ? ` (${p.npmMahasiswa})` : ''}`],
            ['Dosen pembimbing', p.namaDosen],
            ['Program', programLabel(p.programId)],
            ['Dikirim', formatDate(p.waktuPengumpulan)],
            ['Diperbarui', formatDate(p.waktuUpdate)],
          ]}
        />
      </Card>
      <Card className="p-6">
        <h2 className="mb-3 font-semibold text-slate-900">Berkas</h2>
        <FileLinks project={p} />
      </Card>
      <Modal open={editing} title="Ubah tugas akhir" onClose={() => setEditing(false)}>
        {editing && <FinalProjectForm initial={p} onDone={() => setEditing(false)} />}
      </Modal>
    </DetailShell>
  )
}
