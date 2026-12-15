import { ApiError, request, requestMessage } from './api'
import type { FinalProject, HistoryEntry, Lecturer, LoginResponse, Page, Report, ReportInput, SignupRequest, SubmissionQuery, User } from './types'

/** The backend answers 404 instead of [] for "no submissions yet". */
async function listOrEmpty<T>(path: string): Promise<T[]> {
  try {
    return (await request<T[] | null>(path)) ?? []
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return []
    throw error
  }
}

export interface FinalProjectFiles {
  sertifikat?: File | null
  lembarPengesahan?: File | null
  nilai?: File | null
  laporanTugasAkhir?: File | null
}

function filesToForm(files: FinalProjectFiles): FormData {
  const form = new FormData()
  for (const [key, file] of Object.entries(files)) {
    if (file) form.append(key, file)
  }
  return form
}

function reportParams(input: ReportInput) {
  return { judul: input.judul, periode: input.periode, laporan: input.laporan, program_id: input.programId }
}

export const PAGE_SIZE = 20

export const api = {
  auth: {
    login: (email: string, password: string) =>
      request<LoginResponse>('/api/v1/auth/login', { method: 'POST', json: { email, password } }),
    logout: () => requestMessage('/api/v1/auth/logout', { method: 'POST' }),
    register: (body: SignupRequest) =>
      requestMessage('/api/v1/auth/register', { method: 'POST', json: body }),
    forgotPassword: (email: string) =>
      requestMessage('/api/v1/auth/password/forgot', { method: 'POST', query: { email } }),
    resetPassword: (token: string, password: string, passwordRetype: string) =>
      requestMessage(`/api/v1/auth/password/reset/${encodeURIComponent(token)}`, {
        method: 'POST',
        query: { password, passwordRetype },
      }),
  },

  me: {
    get: () => request<User>('/api/v1/users/me'),
    updateProfile: (body: { noHp: string; namaLengkap: string; npm: string; password: string }) =>
      requestMessage('/api/v1/users/me', { method: 'PUT', query: body }),
    changePassword: (oldPassword: string, password: string, retypePassword: string) =>
      requestMessage('/api/v1/users/me/password', {
        method: 'PUT',
        query: { old_password: oldPassword, password, retype_password: retypePassword },
      }),
  },

  lecturers: {
    list: () => listOrEmpty<Lecturer>('/api/v1/lecturers'),
  },

  student: {
    reports: () => listOrEmpty<Report>('/api/v1/reports/me'),
    report: (id: number) => request<Report>(`/api/v1/reports/${id}`),
    createReport: (dosenId: string, input: ReportInput) =>
      request<Report>('/api/v1/reports', { method: 'POST', query: { dosenId, ...reportParams(input) } }),
    updateReport: (laporanId: number, input: ReportInput) =>
      request<Report>(`/api/v1/reports/${laporanId}`, { method: 'PUT', query: reportParams(input) }),
    finalProjects: () => listOrEmpty<FinalProject>('/api/v1/final-projects/me'),
    finalProject: (id: number) => request<FinalProject>(`/api/v1/final-projects/${id}`),
    createFinalProject: (dosenId: string, programId: number, files: FinalProjectFiles, onUploadProgress?: (fraction: number) => void) =>
      request<FinalProject>('/api/v1/final-projects', {
        method: 'POST',
        query: { dosenId, programId },
        form: filesToForm(files),
        onUploadProgress,
      }),
    updateFinalProject: (id: number, programId: number, files: FinalProjectFiles, onUploadProgress?: (fraction: number) => void) =>
      request<FinalProject>(`/api/v1/final-projects/${id}`, {
        method: 'PUT',
        query: { programId },
        form: filesToForm(files),
        onUploadProgress,
      }),
  },

  lecturer: {
    reports: () => listOrEmpty<Report>('/api/v1/lecturer/reports'),
    finalProjects: () => listOrEmpty<FinalProject>('/api/v1/lecturer/final-projects'),
    report: (id: number) => request<Report>(`/api/v1/lecturer/reports/${id}`),
    finalProject: (id: number) => request<FinalProject>(`/api/v1/lecturer/final-projects/${id}`),
    approveReport: (id: number) => request<Report>(`/api/v1/lecturer/reports/${id}/approve`, { method: 'POST' }),
    rejectReport: (id: number, catatan: string) =>
      request<Report>(`/api/v1/lecturer/reports/${id}/reject`, { method: 'POST', query: { catatan } }),
    approveFinalProject: (id: number) =>
      request<FinalProject>(`/api/v1/lecturer/final-projects/${id}/approve`, { method: 'POST' }),
    rejectFinalProject: (id: number, catatan: string) =>
      request<FinalProject>(`/api/v1/lecturer/final-projects/${id}/reject`, { method: 'POST', query: { catatan } }),
  },

  admin: {
    users: () => listOrEmpty<User>('/api/v1/admin/users'),
    reports: (query: SubmissionQuery) => request<Page<Report>>('/api/v1/admin/reports', { query: { ...query, size: PAGE_SIZE } }),
    finalProjects: (query: SubmissionQuery) =>
      request<Page<FinalProject>>('/api/v1/admin/final-projects', { query: { ...query, size: PAGE_SIZE } }),
    report: (id: number) => request<Report>(`/api/v1/admin/reports/${id}`),
    finalProject: (id: number) => request<FinalProject>(`/api/v1/admin/final-projects/${id}`),
    promoteToLecturer: (userId: string) =>
      requestMessage(`/api/v1/admin/lecturers/${encodeURIComponent(userId)}`, { method: 'POST' }),
    deleteLecturer: (dosenId: string) =>
      requestMessage(`/api/v1/admin/lecturers/${encodeURIComponent(dosenId)}`, { method: 'DELETE' }),
  },

  history: {
    report: (id: number) => request<HistoryEntry[]>(`/api/v1/history/reports/${id}`),
    finalProject: (id: number) => request<HistoryEntry[]>(`/api/v1/history/final-projects/${id}`),
  },
}
