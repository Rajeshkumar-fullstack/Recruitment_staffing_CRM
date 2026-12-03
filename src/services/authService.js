import apiClient, { getApiErrorMessage } from './apiClient'

/**
 * Auth portal definitions and dashboard routes.
 * Matches M1 Platform portal isolation rules:
 * Staff, Client, and Candidate portals remain strictly separated.
 */
export const PORTAL_ROLES = {
  staff: {
    id: 'staff',
    label: 'Staff',
    title: 'Staff Portal',
    subtitle: 'Admin, HR Manager, Recruiter, Interviewer & Management',
    icon: 'bi-briefcase',
    dashboardPath: '/',
    loginPath: '/staff/login',
    supportsPassword: true,
    supportsOtp: true,
  },
  client: {
    id: 'client',
    label: 'Client',
    title: 'Client Portal',
    subtitle: 'Agency clients reviewing shortlisted candidates & jobs',
    icon: 'bi-building-check',
    dashboardPath: '/client/dashboard',
    loginPath: '/client/login',
    supportsPassword: true,
    supportsOtp: true,
  },
  candidate: {
    id: 'candidate',
    label: 'Candidate',
    title: 'Candidate Portal',
    subtitle: 'Applicants tracking status, tests, interviews & offers',
    icon: 'bi-person-vcard',
    dashboardPath: '/candidate/dashboard',
    loginPath: '/candidate/login',
    supportsPassword: true,
    supportsOtp: true,
  },
}

/**
 * Configurable DRF endpoint paths (override via .env once backend Swagger docs are published).
 * Defaults are placeholders only — never called unless VITE_AUTH_MODE=api.
 */
const AUTH_ENDPOINTS = {
  login: import.meta.env.VITE_AUTH_LOGIN_ENDPOINT || '/auth/login/',
  otpRequest: import.meta.env.VITE_AUTH_OTP_REQUEST_ENDPOINT || '/auth/otp/request/',
  otpVerify: import.meta.env.VITE_AUTH_OTP_VERIFY_ENDPOINT || '/auth/otp/verify/',
  passkeyOptions: import.meta.env.VITE_AUTH_PASSKEY_OPTIONS_ENDPOINT || '/auth/passkey/options/',
  passkeyVerify: import.meta.env.VITE_AUTH_PASSKEY_VERIFY_ENDPOINT || '/auth/passkey/verify/',
  candidateRegister:
    import.meta.env.VITE_AUTH_CANDIDATE_REGISTER_ENDPOINT || '/auth/candidate/register/',
  register: import.meta.env.VITE_AUTH_REGISTER_ENDPOINT || '/auth/register/',
  forgotPassword: import.meta.env.VITE_AUTH_FORGOT_PASSWORD_ENDPOINT || '/auth/password/reset/',
  logout: import.meta.env.VITE_AUTH_LOGOUT_ENDPOINT || '/auth/logout/',
  me: import.meta.env.VITE_AUTH_ME_ENDPOINT || '/auth/me/',
}

/**
 * IMPORTANT SECURITY BOUNDARY:
 * - In production builds (import.meta.env.PROD), demo mode is ALWAYS disabled.
 * - In local development without a running Django backend, VITE_AUTH_MODE defaults to 'demo'
 *   so the UI can be previewed cleanly with temporary fictional sessions.
 */
export function isDemoAuthMode() {
  if (import.meta.env.PROD) return false
  const configured = (import.meta.env.VITE_AUTH_MODE || 'demo').toLowerCase()
  return configured !== 'api'
}

// In-memory temporary demo store (never persisted, never used in production)
const DEMO_USERS = {
  staff: {
    id: 'staff-1',
    name: 'Karan Raja',
    email: 'staff@acmestaffing.com',
    mobile: '+919876543210',
    portal: 'staff',
    roleName: 'Admin',
    companyId: 'CMP-001',
    companyName: 'Acme Staffing Pvt. Ltd.',
  },
  client: {
    id: 'client-1',
    name: 'Priya Menon',
    email: 'client@techcorp.in',
    mobile: '+919811122233',
    portal: 'client',
    roleName: 'Client Reviewer',
    companyId: 'CMP-001',
    companyName: 'TechCorp India (Client)',
  },
  candidate: {
    id: 'candidate-1',
    name: 'Arjun Nair',
    email: 'arjun.nair@applicant.in',
    mobile: '+919900112233',
    portal: 'candidate',
    roleName: 'Candidate',
    companyId: 'CMP-001',
    companyName: 'TalentPulse Candidate Portal',
  },
}

const demoOtpStore = new Map()
const OTP_TTL_MS = 120 * 1000
const OTP_COOLDOWN_MS = 60 * 1000
const MAX_OTP_ATTEMPTS = 5

function delay(ms = 450) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function generateCryptoOtp() {
  const array = new Uint32Array(1)
  window.crypto.getRandomValues(array)
  return String(array[0] % 1000000).padStart(6, '0')
}

function buildError(message, code = 'AUTH_ERROR', extra = {}) {
  const err = new Error(message)
  err.code = code
  Object.assign(err, extra)
  return err
}

export async function loginWithPassword({ portal, identifier, channel, password }) {
  if (isDemoAuthMode()) {
    await delay()
    const profile = DEMO_USERS[portal]
    if (!profile) throw buildError('Invalid portal selected.')
    if (!password || password.length < 8) {
      throw buildError('Invalid credentials. Password must be at least 8 characters.')
    }
    return {
      isDemo: true,
      user: {
        ...profile,
        email: channel === 'email' ? identifier.trim() : profile.email,
        mobile: channel === 'mobile' ? identifier : profile.mobile,
      },
    }
  }

  try {
    const payload = {
      portal,
      password,
      ...(channel === 'mobile' ? { mobile: identifier } : { email: identifier.trim() }),
    }
    const { data } = await apiClient.post(AUTH_ENDPOINTS.login, payload)
    return {
      isDemo: false,
      user: data.user || data,
      accessToken: data.access || data.token || null,
    }
  } catch (error) {
    throw new Error(getApiErrorMessage(error, 'Sign-in failed. Please check your credentials.'))
  }
}

export async function requestLoginOtp({ portal, channel, identifier }) {
  if (isDemoAuthMode()) {
    await delay()
    const key = `${portal}:${channel}:${identifier}`
    const existing = demoOtpStore.get(key)
    const now = Date.now()

    if (existing && now - existing.sentAt < OTP_COOLDOWN_MS) {
      const waitSeconds = Math.ceil((OTP_COOLDOWN_MS - (now - existing.sentAt)) / 1000)
      throw buildError(`Please wait ${waitSeconds}s before requesting another OTP.`, 'RATE_LIMITED', {
        retryAfter: waitSeconds,
      })
    }

    const code = generateCryptoOtp()
    demoOtpStore.set(key, {
      code,
      sentAt: now,
      expiresAt: now + OTP_TTL_MS,
      attempts: 0,
    })

    return {
      isDemo: true,
      cooldownSeconds: 60,
      expiresInSeconds: 120,
      // Returned ONLY in local dev mode so developer can complete the 6-digit OTP UI flow
      demoPreviewCode: code,
      message: `A 6-digit verification code has been sent to ${identifier}.`,
    }
  }

  try {
    const payload = {
      portal,
      channel,
      ...(channel === 'mobile' ? { mobile: identifier } : { email: identifier.trim() }),
    }
    const { data } = await apiClient.post(AUTH_ENDPOINTS.otpRequest, payload)
    return {
      isDemo: false,
      cooldownSeconds: data.resend_after ?? 60,
      expiresInSeconds: data.expires_in ?? 300,
      message: data.detail || data.message || `A 6-digit OTP has been sent to ${identifier}.`,
    }
  } catch (error) {
    throw new Error(getApiErrorMessage(error, 'Could not send OTP. Please try again.'))
  }
}

export async function verifyLoginOtp({ portal, channel, identifier, otp }) {
  if (isDemoAuthMode()) {
    await delay()
    const key = `${portal}:${channel}:${identifier}`
    const record = demoOtpStore.get(key)
    const now = Date.now()

    if (!record) {
      throw buildError('No active OTP request found. Please request a new OTP.', 'OTP_MISSING')
    }
    if (now > record.expiresAt) {
      demoOtpStore.delete(key)
      throw buildError('This OTP has expired. Please request a new code.', 'OTP_EXPIRED')
    }
    if (record.attempts >= MAX_OTP_ATTEMPTS) {
      throw buildError(
        'Maximum verification attempts reached. Please wait and request a new OTP.',
        'RATE_LIMITED'
      )
    }

    if (record.code !== otp) {
      record.attempts += 1
      const remaining = MAX_OTP_ATTEMPTS - record.attempts
      throw buildError(
        remaining > 0
          ? `Incorrect OTP code. ${remaining} attempt(s) remaining.`
          : 'Too many failed attempts. Please request a new OTP.',
        'OTP_INVALID'
      )
    }

    demoOtpStore.delete(key)
    const profile = DEMO_USERS[portal]
    return {
      isDemo: true,
      user: {
        ...profile,
        email: channel === 'email' ? identifier.trim() : profile.email,
        mobile: channel === 'mobile' ? identifier : profile.mobile,
      },
    }
  }

  try {
    const payload = {
      portal,
      otp,
      ...(channel === 'mobile' ? { mobile: identifier } : { email: identifier.trim() }),
    }
    const { data } = await apiClient.post(AUTH_ENDPOINTS.otpVerify, payload)
    return {
      isDemo: false,
      user: data.user || data,
      accessToken: data.access || data.token || null,
    }
  } catch (error) {
    throw new Error(getApiErrorMessage(error, 'OTP verification failed.'))
  }
}

export async function requestPasswordReset({ portal, email }) {
  if (isDemoAuthMode()) {
    await delay()
    return {
      isDemo: true,
      message: `If an account exists for ${email}, reset instructions would be sent by the Django backend.`,
    }
  }

  try {
    const { data } = await apiClient.post(AUTH_ENDPOINTS.forgotPassword, {
      portal,
      email: email.trim(),
    })
    return {
      isDemo: false,
      message:
        data.detail ||
        data.message ||
        `If an account exists for ${email}, password reset instructions have been sent.`,
    }
  } catch (error) {
    throw new Error(getApiErrorMessage(error, 'Unable to process password reset request.'))
  }
}

export async function logoutSession() {
  if (isDemoAuthMode()) {
    await delay(200)
    return
  }

  try {
    await apiClient.post(AUTH_ENDPOINTS.logout)
  } catch {
    // Always clear client session state even if backend session already expired
  }
}

export async function fetchCurrentSession() {
  if (isDemoAuthMode()) {
    return null
  }
  const { data } = await apiClient.get(AUTH_ENDPOINTS.me)
  return data.user || data
}

function base64UrlToUint8Array(base64Url) {
  const padded = `${base64Url}`.replace(/-/g, '+').replace(/_/g, '/')
  const padLength = (4 - (padded.length % 4)) % 4
  const binary = window.atob(padded + '='.repeat(padLength))
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

function arrayBufferToBase64Url(buffer) {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  for (let i = 0; i < bytes.byteLength; i += 1) {
    binary += String.fromCharCode(bytes[i])
  }
  return window.btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export async function isWebAuthnSupported() {
  if (
    typeof window === 'undefined' ||
    !window.PublicKeyCredential ||
    !navigator.credentials?.get
  ) {
    return { supported: false, platformAvailable: false }
  }
  try {
    const platformAvailable =
      typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function'
        ? await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
        : false
    return { supported: true, platformAvailable }
  } catch {
    return { supported: true, platformAvailable: false }
  }
}

/**
 * Authenticates via WebAuthn / FIDO2 Passkey when backend challenge endpoints
 * are available, or reports an explicit unavailable state when unconfigured.
 */
export async function loginWithPasskey({ portal = 'staff', email = '' } = {}) {
  const { supported, platformAvailable } = await isWebAuthnSupported()
  if (!supported) {
    throw buildError(
      'Passkeys (WebAuthn) are not supported in this browser or context. Please sign in with your password or authenticator code.',
      'WEBAUTHN_UNSUPPORTED'
    )
  }

  if (isDemoAuthMode()) {
    await delay(250)
    throw buildError(
      platformAvailable
        ? 'Your browser supports Passkeys, but WebAuthn challenge verification requires an active backend /auth/passkey/options/ endpoint and enrolled credential. Use Email & Password or Authenticator Code to sign in.'
        : 'No platform Passkey authenticator is available on this device, and the backend WebAuthn service is offline. Use Email & Password or Authenticator Code to sign in.',
      'PASSKEY_UNAVAILABLE'
    )
  }

  try {
    const { data: optionsData } = await apiClient.post(AUTH_ENDPOINTS.passkeyOptions, {
      portal,
      ...(email.trim() ? { email: email.trim() } : {}),
    })

    const publicKey = {
      ...optionsData,
      challenge: base64UrlToUint8Array(optionsData.challenge),
      allowCredentials: (optionsData.allowCredentials || []).map((cred) => ({
        ...cred,
        id: base64UrlToUint8Array(cred.id),
      })),
    }

    const assertion = await navigator.credentials.get({ publicKey })
    if (!assertion) {
      throw buildError('Passkey verification was cancelled.', 'PASSKEY_CANCELLED')
    }

    const verifyPayload = {
      portal,
      id: assertion.id,
      rawId: arrayBufferToBase64Url(assertion.rawId),
      type: assertion.type,
      response: {
        authenticatorData: arrayBufferToBase64Url(assertion.response.authenticatorData),
        clientDataJSON: arrayBufferToBase64Url(assertion.response.clientDataJSON),
        signature: arrayBufferToBase64Url(assertion.response.signature),
        userHandle: assertion.response.userHandle
          ? arrayBufferToBase64Url(assertion.response.userHandle)
          : null,
      },
    }

    const { data } = await apiClient.post(AUTH_ENDPOINTS.passkeyVerify, verifyPayload)
    return {
      isDemo: false,
      user: data.user || data,
      accessToken: data.access || data.token || null,
    }
  } catch (error) {
    if (error.name === 'NotAllowedError') {
      throw buildError('Passkey prompt was cancelled or timed out. Please try again.', 'PASSKEY_CANCELLED')
    }
    throw new Error(
      getApiErrorMessage(
        error,
        'Passkey authentication is unavailable or no passkey is registered for this account.'
      )
    )
  }
}

export async function registerCandidateAccount({
  fullName,
  email,
  mobile,
  password,
  targetRole = 'General Application',
}) {
  if (isDemoAuthMode()) {
    await delay()
    return {
      isDemo: true,
      user: {
        ...DEMO_USERS.candidate,
        id: `cand-${Date.now()}`,
        name: fullName.trim(),
        email: email.trim(),
        mobile,
        companyName: 'TalentPulse · Careers',
        appliedRole: targetRole,
      },
    }
  }

  try {
    const { data } = await apiClient.post(AUTH_ENDPOINTS.candidateRegister, {
      full_name: fullName.trim(),
      email: email.trim(),
      mobile,
      password,
      target_role: targetRole,
    })
    return {
      isDemo: false,
      user: data.user || data,
      accessToken: data.access || data.token || null,
    }
  } catch (error) {
    throw new Error(
      getApiErrorMessage(error, 'Could not complete candidate registration. Please try again.')
    )
  }
}

export async function registerPortalAccount({
  portal = 'staff',
  fullName,
  email,
  mobile,
  password,
  organization = '',
}) {
  if (portal === 'candidate') {
    return registerCandidateAccount({ fullName, email, mobile, password })
  }

  if (isDemoAuthMode()) {
    await delay()
    const baseProfile = DEMO_USERS[portal] || DEMO_USERS.staff
    return {
      isDemo: true,
      user: {
        ...baseProfile,
        id: `${portal}-${Date.now()}`,
        name: fullName.trim(),
        email: email.trim(),
        mobile,
        companyName: organization.trim() || baseProfile.companyName,
      },
    }
  }

  try {
    const { data } = await apiClient.post(AUTH_ENDPOINTS.register, {
      portal,
      full_name: fullName.trim(),
      email: email.trim(),
      mobile,
      password,
      organization: organization.trim(),
    })
    return {
      isDemo: false,
      user: data.user || data,
      accessToken: data.access || data.token || null,
    }
  } catch (error) {
    throw new Error(
      getApiErrorMessage(error, 'Could not create your account. Please try again.')
    )
  }
}
