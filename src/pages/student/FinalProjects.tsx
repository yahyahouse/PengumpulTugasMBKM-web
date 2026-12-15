import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Pencil, Plus } from 'lucide-react'
import { FinalProjectTable } from '../../components/submissions'
import { LecturerSelect, ProgramSelect } from '../../components/SubmissionFields'
import { Alert, Button, Modal, PageHeader, TextField } from '../../components/ui'
import { api, type FinalProjectFiles } from '../../lib/endpoints'
import { errorMessage } from '../../lib/errors'
import { PROGRAMS } from '../../lib/programs'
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
  const [programId, setProgramId] = useState<number>(initial?.programId ?? PROGRAMS[0].id)
  const [files, setFiles] = useState<FinalProjectFiles>({})
  const [localError, setLocalError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: () =>
      initial
        ? api.student.updateFinalProject(initial.tugasAkhirId, programId, files)
        : api.student.createFinalProject(dosenId, programId, files),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.studentFinalProjects })
      onDone()
    },
  })

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    const total = Object.values(files).reduce((sum, f) => sum + (f?.size ?? 0), 0)
    if (total > MAX_TOTAL_BYTES) {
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
          accept=".pdf,image/*"
          required={!initial}
          hint={initial ? 'Kosongkan jika tidak ingin mengganti berkas.' : undefined}
          onChange={(e) => setFiles((f) => ({ ...f, [input.key]: e.target.files?.[0] ?? null }))}
        />
      ))}
      <p className="text-xs text-slate-500">Total maksimal 20 MB.</p>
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
