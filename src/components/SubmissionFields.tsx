import { SelectField } from './ui'
import { useAuth } from '../lib/session'
import { PROGRAMS } from '../lib/programs'
import { useLecturers } from '../lib/queries'

/** value 0 means nothing chosen yet; the select is required so the form cannot be sent that way. */
export function ProgramSelect({ value, onChange }: { value: number; onChange: (id: number) => void }) {
  return (
    <SelectField label="Program MBKM" required value={value || ''} onChange={(e) => onChange(Number(e.target.value))}>
      <option value="" disabled>Pilih program</option>
      {PROGRAMS.map((p) => (
        <option key={p.id} value={p.id}>{p.label}</option>
      ))}
    </SelectField>
  )
}

export function LecturerSelect({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const { data, isLoading } = useLecturers()
  const { session } = useAuth()
  // Supervising yourself is not allowed (the backend rejects it too).
  const lecturers = (data ?? []).filter((d) => d.userId !== session?.userId)
  return (
    <SelectField
      label="Dosen pembimbing"
      required
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={isLoading}
      hint={!isLoading && lecturers.length === 0 ? 'Belum ada dosen yang bisa dipilih. Hubungi admin.' : undefined}
    >
      <option value="" disabled>{isLoading ? 'Memuat…' : 'Pilih dosen'}</option>
      {lecturers.map((d) => (
        <option key={d.dosenId} value={d.dosenId}>{d.namaLengkap || d.email}</option>
      ))}
    </SelectField>
  )
}
