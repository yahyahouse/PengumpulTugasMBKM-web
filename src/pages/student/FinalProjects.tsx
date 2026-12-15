import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Pencil, Plus } from 'lucide-react'
import { FinalProjectTable } from '../../components/submissions'
import { LecturerSelect, ProgramSelect } from '../../components/SubmissionFields'
import { Alert, Button, Modal, PageHeader, TextField } from '../../components/ui'
import { api, type FinalProjectFiles } from '../../lib/endpoints'
import { errorMessage } from '../../lib/errors'
import { formatBytes } from '../../lib/format'
import { queryKeys } from '../../lib/queries'
import type { FinalProject } from '../../lib/types'

// Matches spring.servlet.multipart.max-request-size on the backend.
const MAX_TOTAL_BYTES = 20 * 1024 * 1024

const FILE_INPUTS: Array<{ key: keyof FinalProjectFiles; label: string }> = [
  { key: 'laporanTugasAkhir', label: 'Laporan tugas akhir' },
  { key: 'sertifikat', label: 'Sertifikat' },
  { key: 'lembarPengesahan', label: 'Lembar pengesahan' },
  { key: 'nilai', label: 'Nilai' },
]

function FinalProjectForm({ initial, onDone }: { initial: FinalProject | null; onDone: () => void }) {
  const queryClient = useQueryClient()
  const [dosenId, setDosenId] = useState('')
  const [programId, setProgramId] = useState<number>(initial?.programId ?? 0)
  const [files, setFiles] = useState<FinalProjectFiles>({})
  const [localError, setLocalError] = useState<string | null>(null)
  const [progress, setProgress] = useState<number | null>(null)
  const totalBytes = Object.values(files).reduce((sum, f) => sum + (f?.size ?? 0), 0)

  const mutation = useMutation({
    mutationFn: () =>
      initial
        ? api.student.updateFinalProject(initial.tugasAkhirId, programId, files, setProgress)
        : api.student.createFinalProject(dosenId, programId, files, setProgress),
    onSettled: () => setProgress(null),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.studentFinalProjects })
      onDone()
    },
  })

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (totalBytes > MAX_TOTAL_BYTES) {
      setLocalError('Total ukuran berkas melebihi 20 MB.')
      return
    }
    setLocalError(null)
    mutation.mutate()
  }

  const error = localError ?? (mutation.error ? errorMessage(mutation.error) : null)

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {error && <Alert>{error}</Alert>}
      {initial && <Alert tone="info">Setelah disimpan, status kembali menjadi Menunggu dan dosen akan memeriksa ulang.</Alert>}
      {!initial && <LecturerSelect value={dosenId} onChange={setDosenId} />}
      <ProgramSelect value={programId} onChange={setProgramId} />
      {FILE_INPUTS.map((input) => (
        <TextField
          key={input.key}
          label={input.label}
          type="file"
          accept=".pdf,.png,.jpg,.jpeg"
          required={!initial}
          hint={
            files[input.key]
              ? formatBytes(files[input.key]!.size)
              : initial
                ? 'Kosongkan jika tidak ingin mengganti berkas.'
                : undefined
          }
          onChange={(e) => setFiles((f) => ({ ...f, [input.key]: e.target.files?.[0] ?? null }))}
        />
      ))}
      <p className="text-xs text-slate-500">
        Format: PDF, PNG, atau JPG. Total maksimal 20 MB
        {totalBytes > 0 && <> (terpilih {formatBytes(totalBytes)})</>}.
      </p>
      {progress !== null && (
        <div className="space-y-1">
          <div
            className="h-2 overflow-hidden rounded-full bg-slate-100"
            role="progressbar"
            aria-label="Progres upload"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress * 100)}
          >
            <div className="h-full bg-brand-600 transition-[width]" style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>
          <p className="text-xs text-slate-500">{progress < 1 ? `Mengunggah ${Math.round(progress * 100)}%` : 'Memproses…'}</p>
        </div>
      )}
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onDone}>Batal</Button>
        <Button type="submit" loading={mutation.isPending}>{initial ? 'Simpan' : 'Kumpulkan'}</Button>
      </div>
    </form>
  )
}

export function StudentFinalProjectsPage() {
  const query = useQuery({ queryKey: queryKeys.studentFinalProjects, queryFn: api.student.finalProjects })
  const [editing, setEditing] = useState<FinalProject | null | undefined>(undefined)

  return (
    <>
      <PageHeader
        title="Tugas Akhir Saya"
        description="Berkas tugas akhir MBKM dan status verifikasinya."
        action={<Button onClick={() => setEditing(null)}><Plus className="size-4" aria-hidden /> Kumpulkan tugas akhir</Button>}
      />
      <FinalProjectTable
        projects={query.data}
        state={query}
        emptyText={{ title: 'Belum ada tugas akhir', description: 'Kumpulkan berkas tugas akhirmu lewat tombol Kumpulkan tugas akhir.' }}
        actions={(p) =>
          p.verifikasi === true ? null : (
            <Button variant="ghost" className="px-2 py-1" onClick={() => setEditing(p)}>
              <Pencil className="size-4" aria-hidden /> Ubah
            </Button>
          )
        }
      />
      <Modal open={editing !== undefined} title={editing ? 'Ubah tugas akhir' : 'Kumpulkan tugas akhir'} onClose={() => setEditing(undefined)}>
        {editing !== undefined && (
          <FinalProjectForm key={editing?.tugasAkhirId ?? 'new'} initial={editing} onDone={() => setEditing(undefined)} />
        )}
      </Modal>
    </>
  )
}
