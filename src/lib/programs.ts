// The backend has no endpoint listing MBKM programs. ProgramConfig seeds them on first start
// in EProgram declaration order, so their IDs are 1..4 in this order.
export const PROGRAMS = [
  { id: 1, code: 'BANGKIT', label: 'Bangkit Academy' },
  { id: 2, code: 'STUDIINDEPENDEN', label: 'Studi Independen' },
  { id: 3, code: 'MAGANG', label: 'Magang' },
  { id: 4, code: 'MENGAJAR', label: 'Kampus Mengajar' },
] as const

export function programLabel(id: number | null | undefined): string {
  return PROGRAMS.find((p) => p.id === id)?.label ?? (id == null ? '-' : `Program #${id}`)
}
