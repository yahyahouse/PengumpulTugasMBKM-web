import { useQuery } from '@tanstack/react-query'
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
}

export function useLecturers() {
  return useQuery({ queryKey: queryKeys.lecturers, queryFn: api.lecturers.list })
}
