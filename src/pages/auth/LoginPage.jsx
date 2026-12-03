import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AlertBanner, Button, OtpInput } from '../../components/common'
import { useAuth } from '../../hooks/useAuth'
import { PORTAL_ROLES } from '../../services/authService'
import {
  normalizeIndianMobile,
  sanitizeMobileInput,
  sanitizeNameInput,
  validateEmail,
  validateFullName,
  validateMobile,
  validateOtp,
  validatePassword,
} from '../../utils/validation'

// Exact requested role tab order: Staff, Candidate, Client
const ROLE_TABS = [PORTAL_ROLES.staff, PORTAL_ROLES.candidate, PORTAL_ROLES.client]

function formatCountdown(seconds) {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export default function LoginPage({ initialPortal = 'staff', initialMode = 'signin' }) {
  const navigate = useNavigate()
  const location = useLocation()
  const {
    signInWithPassword,
    signInWithOtp,
    signInWithPasskey,
    registerAccount,
    sendOtp,
    isDemoMode,
    sessionNotice,
    clearSessionNotice,
  } = useAuth()

  const resolvedInitial =
    initialPortal === 'client' || initialPortal === 'candidate' ? initialPortal : 'staff'
  const [selectedPortal, setSelectedPortal] = useState(resolvedInitial)
  const [authMode, setAuthMode] = useState(initialMode === 'signup' ? 'signup' : 'signin')
  const [authMethod, setAuthMethod] = useState('password')

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [mobile, setMobile] = useState('')
  const [organization, setOrganization] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  // OTP verification state
  const [otpRequested, setOtpRequested] = useState(false)
  const [otpCode, setOtpCode] = useState('')
  const [resendSeconds, setResendSeconds] = useState(0)
  const [expirySeconds, setExpirySeconds] = useState(0)
  const [demoPreviewOtp, setDemoPreviewOtp] = useState('')

  // Validation & feedback
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [formSuccess, setFormSuccess] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [passkeyLoading, setPasskeyLoading] = useState(false)

  useEffect(() => {
    const nextPortal =
      initialPortal === 'client' || initialPortal === 'candidate' ? initialPortal : 'staff'
    setSelectedPortal(nextPortal)
    setAuthMode(initialMode === 'signup' ? 'signup' : 'signin')
    setAuthMethod('password')
    resetTransientState()
  }, [initialPortal, initialMode])

  useEffect(() => {
    if (resendSeconds <= 0 && expirySeconds <= 0) return undefined
    const timer = setInterval(() => {
      setResendSeconds((prev) => (prev > 0 ? prev - 1 : 0))
      setExpirySeconds((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(timer)
  }, [resendSeconds, expirySeconds])

  function resetTransientState() {
    setFieldErrors({})
    setFormError('')
    setFormSuccess('')
    setOtpRequested(false)
    setOtpCode('')
    setResendSeconds(0)
    setExpirySeconds(0)
    setDemoPreviewOtp('')
  }

  const activeRole = PORTAL_ROLES[selectedPortal] || PORTAL_ROLES.staff

  const handleSelectPortal = (portalId) => {
    clearSessionNotice()
    setSelectedPortal(portalId)
    setAuthMethod('password')
    resetTransientState()
    if (authMode === 'signin' && portalId !== 'candidate') {
      navigate(PORTAL_ROLES[portalId].loginPath, { replace: true })
    }
  }

  const handleSwitchAuthMode = (nextMode) => {
    clearSessionNotice()
    setAuthMode(nextMode)
    setAuthMethod('password')
    resetTransientState()
  }

  const handleSignUpSubmit = async (event) => {
    event.preventDefault()
    setFormError('')
    setFormSuccess('')
    clearSessionNotice()

    const errors = {}
    const nameErr = validateFullName(fullName)
    if (nameErr) errors.fullName = nameErr
    const emailErr = validateEmail(email)
    if (emailErr) errors.email = emailErr
    const mobileErr = validateMobile(mobile)
    if (mobileErr) errors.mobile = mobileErr
    const passwordErr = validatePassword(password)
    if (passwordErr) errors.password = passwordErr
    if (confirmPassword !== password) errors.confirmPassword = 'Passwords do not match.'

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    setFieldErrors({})
    setSubmitting(true)
    try {
      const createdUser = await registerAccount({
        portal: selectedPortal,
        fullName,
        email: email.trim(),
        mobile: normalizeIndianMobile(mobile),
        password,
        organization,
      })
      redirectToPortalDashboard(createdUser)
    } catch (error) {
      setFormError(error.message || 'Unable to create your account. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const getCurrentIdentifier = () => email.trim()

  const validateIdentifier = () => {
    const err = validateEmail(email)
    if (err) {
      setFieldErrors({ email: err })
      return false
    }
    return true
  }

  const redirectToPortalDashboard = (signedInUser) => {
    const targetDashboard =
      PORTAL_ROLES[signedInUser?.portal]?.dashboardPath || activeRole.dashboardPath
    const requestedFrom = location.state?.from?.pathname

    if (requestedFrom) {
      const isClientRoute = requestedFrom.startsWith('/client')
      const isCandidateRoute = requestedFrom.startsWith('/candidate')
      const matchesPortal =
        (signedInUser.portal === 'client' && isClientRoute) ||
        (signedInUser.portal === 'candidate' && isCandidateRoute) ||
        (signedInUser.portal === 'staff' && !isClientRoute && !isCandidateRoute)

      if (matchesPortal) {
        navigate(requestedFrom, { replace: true })
        return
      }
    }

    navigate(targetDashboard, { replace: true })
  }

  const handlePasswordSubmit = async (event) => {
    event.preventDefault()
    setFormError('')
    setFormSuccess('')
    clearSessionNotice()

    const errors = {}
    const emailErr = validateEmail(email)
    if (emailErr) errors.email = emailErr
    const passwordErr = validatePassword(password)
    if (passwordErr) errors.password = passwordErr

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    setFieldErrors({})
    setSubmitting(true)
    try {
      const signedInUser = await signInWithPassword({
        portal: selectedPortal,
        channel: 'email',
        identifier: getCurrentIdentifier(),
        password,
      })
      redirectToPortalDashboard(signedInUser)
    } catch (error) {
      setFormError(error.message || 'Sign-in failed. Please verify your credentials.')
    } finally {
      setSubmitting(false)
    }
  }

  const handlePasskeySignIn = async () => {
    setFormError('')
    setFormSuccess('')
    clearSessionNotice()
    setPasskeyLoading(true)
    try {
      const signedInUser = await signInWithPasskey({
        portal: selectedPortal,
        email,
      })
      redirectToPortalDashboard(signedInUser)
    } catch (error) {
      setFormError(error.message || 'Passkey sign-in could not be completed.')
    } finally {
      setPasskeyLoading(false)
    }
  }

  const handleRequestOtp = async (event) => {
    if (event) event.preventDefault()
    setFormError('')
    setFormSuccess('')
    clearSessionNotice()

    if (!validateIdentifier()) return

    setFieldErrors({})
    setSubmitting(true)
    try {
      const res = await sendOtp({
        portal: selectedPortal,
        channel: 'email',
        identifier: getCurrentIdentifier(),
      })
      setOtpRequested(true)
      setOtpCode('')
      setResendSeconds(res.cooldownSeconds || 60)
      setExpirySeconds(res.expiresInSeconds || 120)
      setDemoPreviewOtp(res.demoPreviewCode || '')
      setFormSuccess(res.message)
    } catch (error) {
      if (error.retryAfter) {
        setResendSeconds(error.retryAfter)
      }
      setFormError(error.message || 'Unable to send verification code right now.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleVerifyOtp = async (event) => {
    event.preventDefault()
    setFormError('')
    setFormSuccess('')

    const otpErr = validateOtp(otpCode)
    if (otpErr) {
      setFieldErrors({ otp: otpErr })
      return
    }

    setFieldErrors({})
    setSubmitting(true)
    try {
      const signedInUser = await signInWithOtp({
        portal: selectedPortal,
        channel: 'email',
        identifier: getCurrentIdentifier(),
        otp: otpCode,
      })
      redirectToPortalDashboard(signedInUser)
    } catch (error) {
      setFormError(error.message || 'Verification failed.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="bg-white rounded-[16px] border border-[#DBEAFE] shadow-card p-6 sm:p-8 transition-colors duration-200">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF6FF] border border-[#DBEAFE] px-2.5 py-0.5 text-[11px] font-semibold text-[#2563EB]">
            <i className={`bi ${activeRole.icon}`} aria-hidden="true" />
            <span>{activeRole.title}</span>
          </span>

          {/* Sign In / Sign Up Switcher right next to Sign In */}
          <div
            className="inline-flex rounded-[10px] bg-[#EFF6FF] p-1 border border-[#DBEAFE]"
            role="tablist"
            aria-label="Authentication mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={authMode === 'signin'}
              onClick={() => handleSwitchAuthMode('signin')}
              className={`rounded-[7px] px-3 py-1 text-[12px] font-semibold transition-all duration-200 ${
                authMode === 'signin'
                  ? 'bg-white text-[#2563EB] shadow-sm'
                  : 'text-[#64748B] hover:text-[#1E3A8A]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={authMode === 'signup'}
              onClick={() => handleSwitchAuthMode('signup')}
              className={`rounded-[7px] px-3 py-1 text-[12px] font-semibold transition-all duration-200 ${
                authMode === 'signup'
                  ? 'bg-white text-[#2563EB] shadow-sm'
                  : 'text-[#64748B] hover:text-[#1E3A8A]'
              }`}
            >
              Sign Up
            </button>
          </div>
        </div>

        <h2 className="crm-page-heading">
          {authMode === 'signup'
            ? `Create ${activeRole.label} Account`
            : selectedPortal === 'candidate'
            ? 'Candidate Sign In'
            : 'Sign in to CRM'}
        </h2>
        <p className="mt-1.5 text-[14px] text-[#64748B]">
          {authMode === 'signup'
            ? selectedPortal === 'candidate'
              ? 'Create your candidate profile to apply and track upcoming assessments.'
              : selectedPortal === 'client'
              ? 'Register your organization account to review shortlisted candidates.'
              : 'Create a staff account to manage pipelines, screening, and settings.'
            : selectedPortal === 'candidate'
            ? 'Track your applications, assessments, and offer letters.'
            : selectedPortal === 'client'
            ? 'Review shortlisted candidates and hiring updates for your organization.'
            : 'Access recruitment pipelines, screening scores, and platform settings.'}
        </p>
      </div>

      {/* Role Selection Tabs: Staff | Candidate | Client */}
      <div
        className="mt-6 grid grid-cols-3 rounded-[10px] bg-[#EFF6FF] dark:bg-[#0B1733] p-1 border border-[#DBEAFE] dark:border-[#1E40AF]"
        role="tablist"
        aria-label="Login role selection"
      >
        {ROLE_TABS.map((role) => {
          const isSelected = selectedPortal === role.id
          return (
            <button
              key={role.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => handleSelectPortal(role.id)}
              className={`rounded-[8px] py-2 px-2.5 text-[13px] sm:text-[14px] transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-[#2563EB]/15 ${
                isSelected
                  ? 'bg-white dark:bg-[#2563EB] text-[#2563EB] dark:text-white font-bold shadow-sm'
                  : 'text-[#64748B] dark:text-slate-300 font-semibold hover:text-[#1E3A8A] dark:hover:text-white'
              }`}
            >
              {role.label}
            </button>
          )
        })}
      </div>

      {sessionNotice && (
        <AlertBanner
          variant="info"
          className="mt-4"
          message={sessionNotice}
          onDismiss={clearSessionNotice}
        />
      )}

      {formError && (
        <AlertBanner
          variant="error"
          className="mt-4"
          message={formError}
          onDismiss={() => setFormError('')}
        />
      )}

      {formSuccess && (
        <AlertBanner
          variant="success"
          className="mt-4"
          message={formSuccess}
          onDismiss={() => setFormSuccess('')}
        />
      )}

      {/* Sign Up Form */}
      {authMode === 'signup' && (
        <form onSubmit={handleSignUpSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="signup-name" className="crm-label">
              Full Name
            </label>
            <div className="relative">
              <i
                className="bi bi-person absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B] text-sm pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="signup-name"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(e) => {
                  setFullName(sanitizeNameInput(e.target.value))
                  if (fieldErrors.fullName) setFieldErrors((prev) => ({ ...prev, fullName: '' }))
                }}
                placeholder="e.g., Arjun Nair"
                className={`crm-input pl-10 ${fieldErrors.fullName ? 'crm-input-error' : ''}`}
              />
            </div>
            {fieldErrors.fullName && (
              <p className="mt-1.5 text-[12px] font-semibold text-[#B91C1C]">
                {fieldErrors.fullName}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="signup-email" className="crm-label">
                {selectedPortal === 'candidate' ? 'Email Address' : 'Work Email'}
              </label>
              <input
                id="signup-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: '' }))
                }}
                placeholder="name@company.com"
                className={`crm-input ${fieldErrors.email ? 'crm-input-error' : ''}`}
              />
              {fieldErrors.email && (
                <p className="mt-1.5 text-[12px] font-semibold text-[#B91C1C]">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="signup-mobile" className="crm-label">
                Mobile (+91)
              </label>
              <div className="flex">
                <span className="inline-flex items-center rounded-l-[10px] border border-r-0 border-[#DBEAFE] bg-[#EFF6FF] px-2.5 text-[12px] font-semibold text-[#1E3A8A]">
                  +91
                </span>
                <input
                  id="signup-mobile"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  autoComplete="tel-national"
                  value={mobile}
                  onChange={(e) => {
                    setMobile(sanitizeMobileInput(e.target.value))
                    if (fieldErrors.mobile) setFieldErrors((prev) => ({ ...prev, mobile: '' }))
                  }}
                  placeholder="9876543210"
                  className={`crm-input rounded-l-none ${fieldErrors.mobile ? 'crm-input-error' : ''}`}
                />
              </div>
              {fieldErrors.mobile && (
                <p className="mt-1.5 text-[12px] font-semibold text-[#B91C1C]">
                  {fieldErrors.mobile}
                </p>
              )}
            </div>
          </div>

          {selectedPortal !== 'candidate' && (
            <div>
              <label htmlFor="signup-org" className="crm-label">
                {selectedPortal === 'client' ? 'Company Name (Optional)' : 'Organization / Department (Optional)'}
              </label>
              <input
                id="signup-org"
                type="text"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                placeholder={selectedPortal === 'client' ? 'e.g., TechCorp India' : 'e.g., Acme Staffing Pvt. Ltd.'}
                className="crm-input"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="signup-password" className="crm-label">
                Create Password
              </label>
              <div className="relative">
                <input
                  id="signup-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: '' }))
                  }}
                  placeholder="Min. 8 characters"
                  className={`crm-input pr-10 ${fieldErrors.password ? 'crm-input-error' : ''}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-[8px] p-1 text-[#64748B] hover:text-[#2563EB]"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'} text-sm`} aria-hidden="true" />
                </button>
              </div>
              {fieldErrors.password && (
                <p className="mt-1.5 text-[12px] font-semibold text-[#B91C1C]">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="signup-confirm" className="crm-label">
                Confirm Password
              </label>
              <input
                id="signup-confirm"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value)
                  if (fieldErrors.confirmPassword) {
                    setFieldErrors((prev) => ({ ...prev, confirmPassword: '' }))
                  }
                }}
                placeholder="Re-enter password"
                className={`crm-input ${fieldErrors.confirmPassword ? 'crm-input-error' : ''}`}
              />
              {fieldErrors.confirmPassword && (
                <p className="mt-1.5 text-[12px] font-semibold text-[#B91C1C]">
                  {fieldErrors.confirmPassword}
                </p>
              )}
            </div>
          </div>

          <Button type="submit" variant="primary" size="lg" loading={submitting} className="w-full">
            Create {activeRole.label} Account
          </Button>
        </form>
      )}

      {/* Password Login Form */}
      {authMode === 'signin' && authMethod === 'password' && (
        <form onSubmit={handlePasswordSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label
              htmlFor="login-email"
              className="crm-label"
            >
              {selectedPortal === 'candidate' ? 'Email Address' : 'Work Email'}
            </label>

            <div className="relative">
              <i
                className="bi bi-envelope absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B] text-sm pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                className={`crm-input pl-10 ${fieldErrors.email ? 'crm-input-error' : ''}`}
              />
            </div>
            {fieldErrors.email && (
              <p className="mt-1.5 text-[12px] font-semibold text-[#B91C1C]">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="login-password"
                className="text-[12px] font-semibold text-[#0F172A] dark:text-slate-200"
              >
                Password
              </label>
              <Link
                to={`/forgot-password?portal=${selectedPortal}`}
                state={{ portal: selectedPortal, email }}
                className="text-[12px] font-semibold text-[#2563EB] dark:text-blue-300 hover:text-[#1D4ED8] hover:underline transition-colors duration-200"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <i
                className="bi bi-lock absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B] dark:text-blue-300 text-sm pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className={`crm-input pl-10 pr-11 ${fieldErrors.password ? 'crm-input-error' : ''}`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-[8px] p-1.5 text-[#64748B] hover:bg-[#EFF6FF] hover:text-[#2563EB] dark:text-slate-300 dark:hover:bg-[#1E3A8A] transition-colors duration-200"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'} text-sm`} aria-hidden="true" />
              </button>
            </div>
            {fieldErrors.password && (
              <p className="mt-1.5 text-[12px] font-semibold text-[#B91C1C] dark:text-red-400">
                {fieldErrors.password}
              </p>
            )}
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={submitting}
            className="w-full"
          >
            Sign In
          </Button>

          <div className="relative py-1">
            <div className="absolute inset-0 flex items-center" aria-hidden="true">
              <div className="w-full border-t border-[#DBEAFE] dark:border-[#1E40AF]" />
            </div>
            <div className="relative flex justify-center text-[11px] font-semibold uppercase tracking-wider">
              <span className="bg-white dark:bg-[#102347] px-3 text-[#64748B] dark:text-slate-400">
                Or continue with
              </span>
            </div>
          </div>

          <Button
            type="button"
            variant="secondary"
            size="lg"
            icon="bi-key"
            loading={passkeyLoading}
            onClick={handlePasskeySignIn}
            className="w-full"
          >
            Sign in with Passkey
          </Button>

          <div className="text-center pt-1">
            <button
              type="button"
              onClick={() => {
                setAuthMethod('otp')
                resetTransientState()
              }}
              className="text-[12px] font-semibold text-[#64748B] dark:text-slate-300 hover:text-[#2563EB] transition-colors duration-200"
            >
              Sign in with 6-digit OTP instead
            </button>
          </div>
        </form>
      )}

      {/* 6-Digit OTP Verification Form */}
      {authMode === 'signin' && authMethod === 'otp' && (
        <form
          onSubmit={otpRequested ? handleVerifyOtp : handleRequestOtp}
          className="mt-6 space-y-4"
          noValidate
        >
          <div>
            <label
              htmlFor="otp-email"
              className="crm-label"
            >
              {`${activeRole.label} Email`}
            </label>

            <div className="relative">
              <i
                className="bi bi-envelope absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B] text-sm pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="otp-email"
                type="email"
                autoComplete="email"
                disabled={otpRequested}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                className={`crm-input pl-10 ${fieldErrors.email ? 'crm-input-error' : ''}`}
              />
            </div>
            {fieldErrors.email && (
              <p className="mt-1.5 text-[12px] font-semibold text-[#B91C1C]">
                {fieldErrors.email}
              </p>
            )}
          </div>

          {otpRequested && (
            <div className="space-y-3 rounded-[16px] border border-[#DBEAFE] bg-[#EFF6FF]/75 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="otp-digit-0" className="text-[12px] font-semibold text-[#0F172A]">
                  Enter 6-Digit Verification Code
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setOtpRequested(false)
                    setOtpCode('')
                    setDemoPreviewOtp('')
                    setFormError('')
                    setFormSuccess('')
                  }}
                  className="text-[12px] font-semibold text-[#2563EB] hover:underline"
                >
                  Change email
                </button>
              </div>

              <OtpInput
                value={otpCode}
                onChange={setOtpCode}
                disabled={submitting || expirySeconds === 0}
                error={fieldErrors.otp}
              />

              {isDemoMode && demoPreviewOtp && (
                <div className="rounded-[10px] border border-[#DBEAFE] dark:border-[#1E40AF] bg-white dark:bg-[#102347] px-3 py-2 text-[12px] text-[#0F172A] dark:text-slate-200 flex items-center justify-between gap-2">
                  <span>
                    <strong>Verification Code:</strong>{' '}
                    <code className="font-mono font-bold tracking-widest text-[#2563EB] dark:text-blue-300">
                      {demoPreviewOtp}
                    </code>
                  </span>
                  <span className="text-[10px] uppercase font-semibold text-[#64748B] dark:text-slate-400">
                    One-Time Code
                  </span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[12px]">
                <span className={expirySeconds > 0 ? 'text-[#64748B] dark:text-slate-300' : 'text-[#B91C1C] font-semibold'}>
                  {expirySeconds > 0
                    ? `Expires in ${formatCountdown(expirySeconds)}`
                    : 'OTP expired — request a new code'}
                </span>

                <button
                  type="button"
                  disabled={resendSeconds > 0 || submitting}
                  onClick={handleRequestOtp}
                  className="font-semibold text-[#2563EB] dark:text-blue-300 hover:text-[#1D4ED8] disabled:text-[#64748B]/60 disabled:cursor-not-allowed transition-colors duration-200"
                >
                  {resendSeconds > 0
                    ? `Resend OTP in ${formatCountdown(resendSeconds)}`
                    : 'Resend OTP'}
                </button>
              </div>
            </div>
          )}

          {!otpRequested ? (
            <Button type="submit" variant="primary" size="lg" loading={submitting} className="w-full">
              Send 6-Digit OTP
            </Button>
          ) : (
            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={submitting}
              disabled={expirySeconds === 0}
              className="w-full"
            >
              Verify &amp; Sign In
            </Button>
          )}

          <div className="text-center pt-1">
            <button
              type="button"
              onClick={() => {
                setAuthMethod('password')
                resetTransientState()
              }}
              className="text-[12px] font-semibold text-[#64748B] dark:text-slate-300 hover:text-[#2563EB] transition-colors duration-200"
            >
              Sign in with password instead
            </button>
          </div>
        </form>
      )}

      {/* Sign In / Sign Up Quick Helper & Footer Isolation Notice */}
      <p className="mt-5 text-center text-[12px] text-[#64748B]">
        {authMode === 'signin' ? (
          <>
            Don&apos;t have an account?{' '}
            <button
              type="button"
              onClick={() => handleSwitchAuthMode('signup')}
              className="font-semibold text-[#2563EB] hover:underline"
            >
              Sign Up
            </button>
          </>
        ) : (
          <>
            Already have an account?{' '}
            <button
              type="button"
              onClick={() => handleSwitchAuthMode('signin')}
              className="font-semibold text-[#2563EB] hover:underline"
            >
              Sign In
            </button>
          </>
        )}
        {selectedPortal === 'candidate' && (
          <>
            {' · '}
            <Link to="/careers" className="font-semibold text-[#2563EB] hover:underline">
              Browse Open Roles
            </Link>
          </>
        )}
      </p>
      <p className="mt-3 text-center text-[12px] font-medium text-[#64748B] leading-relaxed">
        Candidate and client logins never open staff screens. Access is limited to your own
        company&apos;s data.
      </p>
    </div>
  )
}
