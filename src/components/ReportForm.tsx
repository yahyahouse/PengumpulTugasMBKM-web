import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { LecturerSelect, ProgramSelect } from './SubmissionFields'
import { Alert, Button, TextArea, TextField } from './ui'
import { api } from '../lib/endpoints'
import { errorMessage } from '../lib/errors'
import { queryKeys } from '../lib/queries'
import type { Report } from '../lib/types'

/** Create a report (initial = null) or revise an existing one. */
export function ReportForm({ initial, onDone }: { initial: Report | null; onDone: () => void }) {
  const queryClient = useQueryClient()
  const [dosenId, setDosenId] = useState('')
  const [programId, setProgramId] = useState<number>(initial?.programId ?? 0)
  const [judul, setJudul] = useState(initial?.judul ?? '')
  const [periode, setPeriode] = useState(initial?.periode ?? '')
  const [laporan, setLaporan] = useState(initial?.laporan ?? '')

  const mutation = useMutation({
    mutationFn: () => {
      const input = { judul: judul.trim(), periode: periode.trim(), laporan: laporan.trim(), programId }
      return initial ? api.student.updateReport(initial.laporanId, input) : api.student.createReport(dosenId, input)
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.studentReports }),
        queryClient.invalidateQueries({ queryKey: queryKeys.history }),
      ])
      onDone()
    },
  })

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    mutation.mutate()
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {initial && <Alert tone="info">Setelah disimpan, status kembali menjadi Menunggu dan dosen akan memeriksa ulang.</Alert>}
      {mutation.error && <Alert>{errorMessage(mutation.error)}</Alert>}
      <TextField label="Judul" required maxLength={150} value={judul} onChange={(e) => setJudul(e.target.value)} placeholder="Contoh: Membangun API autentikasi" />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Periode"
          required
          maxLength={50}
          value={periode}
          onChange={(e) => setPeriode(e.target.value)}
          placeholder="Contoh: Minggu ke-3"
        />
        <ProgramSelect value={programId} onChange={setProgramId} />
      </div>
      {!initial && <LecturerSelect value={dosenId} onChange={setDosenId} />}
      <TextArea
        label="Isi laporan"
        hint="Ringkasan kegiatan. Tautan (https://…) bisa diklik di halaman detail."
        required
        rows={8}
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
