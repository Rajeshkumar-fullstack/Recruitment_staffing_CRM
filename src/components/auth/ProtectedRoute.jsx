import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { LoadingSpinner } from '../common'
import { useAuth } from '../../hooks/useAuth'

/**
 * Protects private routes by requiring an authenticated user whose portal role
 * is explicitly listed in allowedPortals (strict Staff / Client / Candidate isolation),
 * and optionally checking Staff module role permissions.
 */
export function ProtectedRoute({ allowedPortals, allowedStaffRoles = null, loginPath = '/login' }) {
  const { user, isAuthenticated, initializing } = useAuth()
  const location = useLocation()

  if (initializing) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F8FF] dark:bg-[#0B1733]">
        <LoadingSpinner label="Checking your session..." fullHeight />
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to={loginPath} state={{ from: location }} replace />
  }

  if (allowedPortals && !allowedPortals.includes(user?.portal)) {
    return <Navigate to="/unauthorized" state={{ attemptedPath: location.pathname }} replace />
  }

  if (
    allowedStaffRoles &&
    user?.portal === 'staff' &&
    !allowedStaffRoles.includes(user?.roleName)
  ) {
    return <Navigate to="/unauthorized" state={{ attemptedPath: location.pathname }} replace />
  }

  return <Outlet />
}

/**
 * Redirects already-authenticated users away from login screens to their own dashboard.
 */
export function PublicOnlyRoute({ portal = null }) {
  const { user, isAuthenticated, initializing, getDashboardForUser } = useAuth()

  if (initializing) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F8FF] dark:bg-[#0B1733]">
        <LoadingSpinner label="Loading workspace..." fullHeight />
      </div>
    )
  }

  if (isAuthenticated && (!portal || user?.portal === portal)) {
    return <Navigate to={getDashboardForUser()} replace />
  }

  return <Outlet />
}
