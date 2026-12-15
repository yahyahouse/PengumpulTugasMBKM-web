import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { SESSION_STORAGE_KEY, setUnauthorizedHandler } from './api'
import { api } from './endpoints'
import { AuthContext, type AuthContextValue } from './session'
import type { Session } from './types'

const LEGACY_TOKEN_KEY = 'mbkm.session'

function loadSession(): Session | null {
  // Earlier versions kept the JWT in localStorage; drop it so it cannot be read by injected scripts.
  localStorage.removeItem(LEGACY_TOKEN_KEY)
  const raw = localStorage.getItem(SESSION_STORAGE_KEY)
  if (!raw) return null
  try {
    const session = JSON.parse(raw) as Session
    return session.userId && Array.isArray(session.roles) ? session : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(loadSession)
  const queryClient = useQueryClient()

  const sessionRef = useRef(session)
  useEffect(() => {
    sessionRef.current = session
  }, [session])

  /** Forget the signed-in user locally (used when the server says the session is gone). */
  const clearSession = useCallback(() => {
    localStorage.removeItem(SESSION_STORAGE_KEY)
    setSession(null)
    queryClient.clear()
  }, [queryClient])

  const logout = useCallback(() => {
    // Ask the server to expire the HttpOnly cookie; sign out locally even if that request fails.
    api.auth.logout().catch(() => undefined)
    clearSession()
  }, [clearSession])

  useEffect(() => {
    setUnauthorizedHandler(() => {
      if (sessionRef.current) clearSession()
    })
    return () => setUnauthorizedHandler(null)
  }, [clearSession])

  const login = useCallback(async (email: string, password: string) => {
    const { userId, username, email: userEmail, roles } = await api.auth.login(email, password)
    const next: Session = { userId, username, email: userEmail, roles }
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

