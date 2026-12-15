import { ApiError, request, requestMessage } from './api'
import type { FinalProject, Lecturer, Report, Session, SignupRequest, User } from './types'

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

export const api = {
  auth: {
    login: (email: string, password: string) =>
      request<Session>('/api/v1/auth/login', { method: 'POST', json: { email, password } }),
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
    createReport: (dosenId: string, laporan: string, programId: number) =>
      request<Report>('/api/v1/reports', { method: 'POST', query: { dosenId, laporan, program_id: programId } }),
    updateReport: (laporanId: number, laporan: string, programId: number) =>
      request<Report>(`/api/v1/reports/${laporanId}`, { method: 'PUT', query: { laporan, program_id: programId } }),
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
    reports: () => listOrEmpty<Report>('/api/v1/admin/reports'),
    finalProjects: () => listOrEmpty<FinalProject>('/api/v1/admin/final-projects'),
    promoteToLecturer: (userId: string) =>
      requestMessage(`/api/v1/admin/lecturers/${encodeURIComponent(userId)}`, { method: 'POST' }),
    deleteLecturer: (dosenId: string) =>
      requestMessage(`/api/v1/admin/lecturers/${encodeURIComponent(dosenId)}`, { method: 'DELETE' }),
  },
}
