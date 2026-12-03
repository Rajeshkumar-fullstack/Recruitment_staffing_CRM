import { useCallback, useEffect, useMemo, useState } from 'react'
import { AuthContext } from './authContextInstance'
import apiClient, { setUnauthorizedHandler } from '../services/apiClient'
import {
  fetchCurrentSession,
  isDemoAuthMode,
  loginWithPasskey,
  loginWithPassword,
  logoutSession,
  PORTAL_ROLES,
  registerCandidateAccount,
  registerPortalAccount,
  requestLoginOtp,
  verifyLoginOtp,
} from '../services/authService'

const DEFAULT_DEMO_STAFF_USER = {
  id: 'staff-1',
  name: 'Karan Raja',
  email: 'karan.raja@acmestaffing.com',
  mobile: '+919876543210',
  portal: 'staff',
  roleName: 'Admin',
  companyId: 'CMP-001',
  companyName: 'Acme Staffing Pvt. Ltd.',
}

/**
 * AuthProvider stores the authenticated user and any short-lived access token
 * strictly in React memory (never localStorage/sessionStorage).
 * In local development demo mode, opens directly onto the Staff M1 Dashboard preview;
 * in production or VITE_AUTH_MODE=api, starts unauthenticated and verifies via DRF /auth/me/.
 */
export function AuthProvider({ children }) {
  const demoMode = isDemoAuthMode()
  const [user, setUser] = useState(() => (demoMode ? DEFAULT_DEMO_STAFF_USER : null))
  const [accessToken, setAccessToken] = useState(null)
  const [initializing, setInitializing] = useState(() => !demoMode)
  const [sessionNotice, setSessionNotice] = useState('')

  // Attach in-memory Authorization header only when backend returns a bearer token
  useEffect(() => {
    const interceptorId = apiClient.interceptors.request.use((config) => {
      if (accessToken) {
        config.headers = config.headers || {}
        config.headers.Authorization = `Bearer ${accessToken}`
      }
      return config
    })

    return () => apiClient.interceptors.request.eject(interceptorId)
  }, [accessToken])

  const clearAuth = useCallback((notice = '') => {
    setUser(null)
    setAccessToken(null)
    if (notice) setSessionNotice(notice)
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearAuth('Your session expired. Please sign in again.')
    })
    return () => setUnauthorizedHandler(null)
  }, [clearAuth])

  // Check active HttpOnly cookie session on initial load when connected to DRF API
  useEffect(() => {
    if (demoMode) return undefined

    let active = true
    fetchCurrentSession()
      .then((sessionUser) => {
        if (active && sessionUser) {
          setUser(sessionUser)
        }
      })
      .catch(() => {
        if (active) setUser(null)
      })
      .finally(() => {
        if (active) setInitializing(false)
      })

    return () => {
      active = false
    }
  }, [demoMode])

  const signInWithPassword = useCallback(async (credentials) => {
    const result = await loginWithPassword(credentials)
    setUser(result.user)
    setAccessToken(result.accessToken || null)
    setSessionNotice('')
    return result.user
  }, [])

  const signInWithOtp = useCallback(async (payload) => {
    const result = await verifyLoginOtp(payload)
    setUser(result.user)
    setAccessToken(result.accessToken || null)
    setSessionNotice('')
    return result.user
  }, [])

  const sendOtp = useCallback(async (payload) => {
    return requestLoginOtp(payload)
  }, [])

  const signInWithPasskey = useCallback(async (payload) => {
    const result = await loginWithPasskey(payload)
    setUser(result.user)
    setAccessToken(result.accessToken || null)
    setSessionNotice('')
    return result.user
  }, [])

  const registerCandidate = useCallback(async (payload) => {
    const result = await registerCandidateAccount(payload)
    setUser(result.user)
    setAccessToken(result.accessToken || null)
    setSessionNotice('')
    return result.user
  }, [])

  const registerAccount = useCallback(async (payload) => {
    const result = await registerPortalAccount(payload)
    setUser(result.user)
    setAccessToken(result.accessToken || null)
    setSessionNotice('')
    return result.user
  }, [])

  const signOut = useCallback(async () => {
    await logoutSession()
    clearAuth('')
  }, [clearAuth])

  const getDashboardForUser = useCallback((targetUser = user) => {
    const portalKey = targetUser?.portal
    return PORTAL_ROLES[portalKey]?.dashboardPath || '/login'
  }, [user])

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isDemoMode: demoMode,
      initializing,
      sessionNotice,
      clearSessionNotice: () => setSessionNotice(''),
      signInWithPassword,
      signInWithOtp,
      signInWithPasskey,
      registerCandidate,
      registerAccount,
      sendOtp,
      signOut,
      getDashboardForUser,
    }),
    [
      user,
      demoMode,
      initializing,
      sessionNotice,
      signInWithPassword,
      signInWithOtp,
      signInWithPasskey,
      registerCandidate,
      registerAccount,
      sendOtp,
      signOut,
      getDashboardForUser,
    ]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
