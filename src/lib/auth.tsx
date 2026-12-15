import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { SESSION_STORAGE_KEY, setUnauthorizedHandler } from './api'
import { api } from './endpoints'
import { AuthContext, type AuthContextValue } from './session'
import type { Session } from './types'

function loadSession(): Session | null {
  const raw = localStorage.getItem(SESSION_STORAGE_KEY)
  if (!raw) return null
  try {
    const session = JSON.parse(raw) as Session
    return session.token ? session : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(loadSession)
  const queryClient = useQueryClient()

  const logout = useCallback(() => {
    localStorage.removeItem(SESSION_STORAGE_KEY)
    setSession(null)
    queryClient.clear()
  }, [queryClient])

  useEffect(() => {
    setUnauthorizedHandler(logout)
    return () => setUnauthorizedHandler(null)
  }, [logout])

  const login = useCallback(async (email: string, password: string) => {
    const next = await api.auth.login(email, password)
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(next))
    setSession(next)
    return next
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      login,
      logout,
      hasRole: (...roles) => roles.some((role) => session?.roles.includes(role)),
    }),
    [session, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

