import { createContext, useContext } from 'react'
import type { Role, Session } from './types'

export interface AuthContextValue {
  session: Session | null
  login: (email: string, password: string) => Promise<Session>
  logout: () => void
  hasRole: (...roles: Role[]) => boolean
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}

/** Landing page for a role; admins first, then lecturers, then students. */
export function homePathFor(roles: Role[]): string {
  if (roles.includes('ADMIN')) return '/admin/laporan'
  if (roles.includes('DOSEN')) return '/dosen/laporan'
  return '/laporan'
}
