import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Pencil, Plus } from 'lucide-react'
import { ReportTable } from '../../components/submissions'
import { LecturerSelect, ProgramSelect } from '../../components/SubmissionFields'
import { Alert, Button, Modal, PageHeader, TextArea } from '../../components/ui'
import { api } from '../../lib/endpoints'
import { errorMessage } from '../../lib/errors'
import { queryKeys } from '../../lib/queries'
import type { Report } from '../../lib/types'

function ReportForm({ initial, onDone }: { initial: Report | null; onDone: () => void }) {
  const queryClient = useQueryClient()
  const [dosenId, setDosenId] = useState('')
  const [programId, setProgramId] = useState<number>(initial?.programId ?? 0)
  const [laporan, setLaporan] = useState(initial?.laporan ?? '')

  const mutation = useMutation({
    mutationFn: () =>
      initial
        ? api.student.updateReport(initial.laporanId, laporan.trim(), programId)
        : api.student.createReport(dosenId, laporan.trim(), programId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.studentReports })
      onDone()
    },
  })

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    mutation.mutate()
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {mutation.error && <Alert>{errorMessage(mutation.error)}</Alert>}
      {initial && <Alert tone="info">Setelah disimpan, status kembali menjadi Menunggu dan dosen akan memeriksa ulang.</Alert>}
      {!initial && <LecturerSelect value={dosenId} onChange={setDosenId} />}
      <ProgramSelect value={programId} onChange={setProgramId} />
      <TextArea
        label="Isi laporan"
        hint="Tulis ringkasan kegiatan atau tempel tautan dokumen laporan."
        required
        rows={6}
        value={laporan}
        onChange={(e) => setLaporan(e.target.value)}
      />
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onDone}>Batal</Button>
        <Button type="submit" loading={mutation.isPending}>{initial ? 'Simpan' : 'Kumpulkan'}</Button>
      </div>
    </form>
  )
}

export function StudentReportsPage() {
  const query = useQuery({ queryKey: queryKeys.studentReports, queryFn: api.student.reports })
  const [editing, setEditing] = useState<Report | null | undefined>(undefined)

  return (
    <>
      <PageHeader
        title="Laporan Saya"
        description="Laporan kegiatan MBKM yang sudah kamu kumpulkan."
        action={<Button onClick={() => setEditing(null)}><Plus className="size-4" aria-hidden /> Laporan baru</Button>}
      />
      <ReportTable
        reports={query.data}
        state={query}
        emptyText={{ title: 'Belum ada laporan', description: 'Kumpulkan laporan pertamamu lewat tombol Laporan baru.' }}
        actions={(r) =>
          r.verifikasi === true ? null : (
            <Button variant="ghost" className="px-2 py-1" onClick={() => setEditing(r)}>
              <Pencil className="size-4" aria-hidden /> Ubah
            </Button>
          )
        }
      />
      <Modal open={editing !== undefined} title={editing ? 'Ubah laporan' : 'Kumpulkan laporan'} onClose={() => setEditing(undefined)}>
        {editing !== undefined && <ReportForm key={editing?.laporanId ?? 'new'} initial={editing} onDone={() => setEditing(undefined)} />}
      </Modal>
    </>
  )
}
