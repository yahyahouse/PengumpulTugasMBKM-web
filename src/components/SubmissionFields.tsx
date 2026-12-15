import { SelectField } from './ui'
import { PROGRAMS } from '../lib/programs'
import { useLecturers } from '../lib/queries'

export function ProgramSelect({ value, onChange }: { value: number; onChange: (id: number) => void }) {
  return (
    <SelectField label="Program MBKM" required value={value} onChange={(e) => onChange(Number(e.target.value))}>
      {PROGRAMS.map((p) => (
        <option key={p.id} value={p.id}>{p.label}</option>
      ))}
    </SelectField>
  )
}

export function LecturerSelect({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const { data, isLoading } = useLecturers()
  return (
    <SelectField
      label="Dosen pembimbing"
      required
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={isLoading}
      hint={!isLoading && (data ?? []).length === 0 ? 'Belum ada dosen terdaftar. Hubungi admin.' : undefined}
    >
      <option value="" disabled>{isLoading ? 'Memuat…' : 'Pilih dosen'}</option>
      {(data ?? []).map((d) => (
        <option key={d.dosenId} value={d.dosenId}>{d.namaLengkap || d.email}</option>
      ))}
    </SelectField>
  )
}
