// Shapes mirror the backend DTOs in com.fasilkom.pengumpulmbkm.model.response.

export type Role = 'MAHASISWA' | 'DOSEN' | 'ADMIN'
export type ProdiName = 'TI' | 'SI'

export interface BaseResponse<T> {
  transaction: { transactionId: string | null; status: string; message: string }
  data: T
}

/** Who is signed in. The credential itself lives in an HttpOnly cookie the page cannot read. */
export interface Session {
  userId: string
  username: string
  email: string
  roles: Role[]
}

/** Login response: the profile plus a token for non-browser clients (the web app ignores it). */
export interface LoginResponse extends Session {
  token: string
  type: string
}

export interface RoleEntity {
  roleId: number
  name: Role
}

export interface ProdiEntity {
  prodiId: number
  name: ProdiName
}

export interface User {
  userId: string
  username: string
  namaLengkap: string | null
  email: string
  npm: string | null
  role: RoleEntity[]
  prodi: ProdiEntity[]
  noHp: string | null
}

export interface Lecturer {
  dosenId: string
  userId: string
  namaLengkap: string | null
  email: string
  role: RoleEntity[]
  prodi: ProdiEntity[]
  noHp: string | null
  /** Reports plus final projects this lecturer supervises. */
  jumlahBimbingan: number
}

/** Backend timestamps arrive as epoch millis or ISO strings depending on Jackson settings. */
export type Timestamp = number | string | null

export interface Report {
  laporanId: number
  judul: string | null
  periode: string | null
  userId: string
  dosenId: string
  namaMahasiswa: string | null
  npmMahasiswa: string | null
  namaDosen: string | null
  programId: number
  laporan: string
  verifikasi: boolean | null
  catatan: string | null
  waktuPengumpulan: Timestamp
  waktuUpdate: Timestamp
}

/** byte[] fields are serialized by Jackson as base64 strings. */
export interface FinalProject {
  tugasAkhirId: number
  userId: string
  dosenId: string
  namaMahasiswa: string | null
  npmMahasiswa: string | null
  namaDosen: string | null
  programId: number
  sertifikat: string | null
  lembarPengesahan: string | null
  nilai: string | null
  laporan: string | null
  verifikasi: boolean | null
  catatan: string | null
  waktuPengumpulan: Timestamp
  waktuUpdate: Timestamp
}

export interface SignupRequest {
  username: string
  email: string
  password: string
  namaLengkap: string
  npm: string
  prodi: ProdiName[]
}

export type HistoryAction = 'DIKIRIM' | 'DIREVISI' | 'DITERIMA' | 'PERLU_REVISI'

export interface HistoryEntry {
  aksi: HistoryAction
  catatan: string | null
  olehNama: string | null
  waktu: Timestamp
}

/** One page of a server-side list; page is zero-based. */
export interface Page<T> {
  items: T[]
  page: number
  size: number
  totalItems: number
  totalPages: number
}

export interface ReportInput {
  judul: string
  periode: string
  laporan: string
  programId: number
}

export interface SubmissionQuery {
  page: number
  status?: string
  program?: string
  dosen?: string
  q?: string
}
