import { useQuery } from '@tanstack/react-query'
import type { Timestamp } from './types'
import { api } from './endpoints'

export const queryKeys = {
  me: ['me'] as const,
  lecturers: ['lecturers'] as const,
  studentReports: ['student', 'reports'] as const,
  studentFinalProjects: ['student', 'final-projects'] as const,
  lecturerReports: ['lecturer', 'reports'] as const,
  lecturerFinalProjects: ['lecturer', 'final-projects'] as const,
  adminUsers: ['admin', 'users'] as const,
  adminReports: ['admin', 'reports'] as const,
  adminFinalProjects: ['admin', 'final-projects'] as const,
  history: ['history'] as const,
}

export function useMe() {
  return useQuery({ queryKey: queryKeys.me, queryFn: api.me.get })
}

export function useLecturerReports() {
  return useQuery({ queryKey: queryKeys.lecturerReports, queryFn: api.lecturer.reports, select: pendingFirst })
}

export function useLecturerFinalProjects() {
  return useQuery({ queryKey: queryKeys.lecturerFinalProjects, queryFn: api.lecturer.finalProjects, select: pendingFirst })
}

/** Review queue order: waiting for the lecturer first, then the rest; newest activity first within each group. */
export function pendingFirst<T extends { verifikasi: boolean | null; waktuUpdate: Timestamp; waktuPengumpulan: Timestamp }>(items: T[]): T[] {
  const time = (item: T) => new Date(item.waktuUpdate ?? item.waktuPengumpulan ?? 0).getTime() || 0
  return [...items].sort((a, b) => Number(a.verifikasi !== null) - Number(b.verifikasi !== null) || time(b) - time(a))
}

export function useLecturers() {
  return useQuery({ queryKey: queryKeys.lecturers, queryFn: api.lecturers.list })
}
