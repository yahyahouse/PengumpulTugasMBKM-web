import { Navigate, Outlet, useLocation } from 'react-router'
import { homePathFor, useAuth } from '../lib/session'
import type { Role } from '../lib/types'

/** Requires a session; with roles, also requires one of them. */
export function RequireAuth({ roles }: { roles?: Role[] }) {
  const { session, hasRole } = useAuth()
  const location = useLocation()
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (roles && !hasRole(...roles)) return <Navigate to={homePathFor(session.roles)} replace />
  return <Outlet />
}

/** For login/register pages: signed-in users go straight to their home page. */
export function GuestOnly() {
  const { session } = useAuth()
  return session ? <Navigate to={homePathFor(session.roles)} replace /> : <Outlet />
}

export function HomeRedirect() {
  const { session } = useAuth()
  return <Navigate to={session ? homePathFor(session.roles) : '/login'} replace />
}
