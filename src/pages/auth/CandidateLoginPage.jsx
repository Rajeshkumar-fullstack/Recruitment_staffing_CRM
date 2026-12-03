import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AlertBanner, Button, OtpInput } from '../../components/common'
import { useAuth } from '../../hooks/useAuth'
import { validateEmail, validateOtp, validatePassword } from '../../utils/validation'

export default function CandidateLoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const {
    signInWithPassword,
    signInWithOtp,
    signInWithPasskey,
    sessionNotice,
    clearSessionNotice,
  } = useAuth()

  const [useAuthenticator, setUseAuthenticator] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [authenticatorCode, setAuthenticatorCode] = useState('')

  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [passkeyLoading, setPasskeyLoading] = useState(false)

  const redirectAfterLogin = () => {
    const requestedFrom = location.state?.from?.pathname
    if (requestedFrom && requestedFrom.startsWith('/candidate')) {
      navigate(requestedFrom, { replace: true })
      return
    }
    navigate('/candidate/dashboard', { replace: true })
  }

  const handlePasskeyLogin = async () => {
    setFormError('')
    clearSessionNotice()
    setPasskeyLoading(true)
    try {
      await signInWithPasskey({ portal: 'candidate', email })
      redirectAfterLogin()
    } catch (error) {
      setFormError(error.message || 'Passkey sign-in unavailable.')
    } finally {
      setPasskeyLoading(false)
    }
  }

  const handlePasswordSubmit = async (event) => {
    event.preventDefault()
    setFormError('')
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
      await signInWithPassword({
        portal: 'candidate',
        channel: 'email',
        identifier: email.trim(),
        password,
      })
      redirectAfterLogin()
    } catch (error) {
      setFormError(error.message || 'Invalid email or password.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleAuthenticatorSubmit = async (event) => {
    event.preventDefault()
    setFormError('')
    clearSessionNotice()

    const errors = {}
    const emailErr = validateEmail(email)
    if (emailErr) errors.email = emailErr
    const codeErr = validateOtp(authenticatorCode)
    if (codeErr) errors.otp = codeErr

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    setFieldErrors({})
    setSubmitting(true)
    try {
      await signInWithOtp({
        portal: 'candidate',
        channel: 'email',
        identifier: email.trim(),
        otp: authenticatorCode,
      })
      redirectAfterLogin()
    } catch (error) {
      setFormError(
        error.message ||
          'Authenticator code verification requires an enrolled authenticator app on the backend.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex-1 flex items-center justify-center px-4 py-8 sm:px-6">
      <div className="w-full max-w-[440px] crm-page-enter">
        <div className="bg-white rounded-[16px] border border-[#DBEAFE] shadow-card p-6 sm:p-8">
          {/* Sign In / Sign Up Mode Switcher */}
          <div className="mb-6 grid grid-cols-2 rounded-[10px] bg-[#EFF6FF] p-1 border border-[#DBEAFE]">
            <span className="rounded-[8px] bg-white py-2 text-center text-[13px] font-semibold text-[#1E3A8A] shadow-sm">
              Sign In
            </span>
            <Link
              to="/candidate/register"
              className="rounded-[8px] py-2 text-center text-[13px] font-semibold text-[#64748B] hover:text-[#2563EB] transition-colors"
            >
              Sign Up
            </Link>
          </div>

          {/* Heading & Subtitle */}
          <div className="text-center">
            <h1 className="text-[24px] sm:text-[28px] font-extrabold tracking-tight text-[#1E3A8A] leading-tight">
              Welcome Back, Candidate
            </h1>
            <p className="mt-1.5 text-[14px] text-[#64748B]">
              Track your applications, assessments and offers.
            </p>
          </div>

          {sessionNotice && (
            <AlertBanner
              variant="info"
              className="mt-5"
              message={sessionNotice}
              onDismiss={clearSessionNotice}
            />
          )}

          {formError && (
            <AlertBanner
              variant="error"
              className="mt-5"
              message={formError}
              onDismiss={() => setFormError('')}
            />
          )}

          {/* Prominent Blue Passkey Sign-In Button */}
          <div className="mt-6">
            <Button
              type="button"
              variant="primary"
              size="lg"
              icon="bi-key"
              loading={passkeyLoading}
              onClick={handlePasskeyLogin}
              className="w-full"
            >
              Sign in with Passkey
            </Button>
          </div>

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center" aria-hidden="true">
              <div className="w-full border-t border-[#DBEAFE] dark:border-[#1E40AF]" />
            </div>
            <div className="relative flex justify-center text-[11px] font-semibold uppercase tracking-wider">
              <span className="bg-white dark:bg-[#102347] px-3 text-[#64748B] dark:text-slate-400">
                OR USE YOUR PASSWORD
              </span>
            </div>
          </div>

          {!useAuthenticator ? (
            <form onSubmit={handlePasswordSubmit} className="space-y-4" noValidate>
              <div>
                <label htmlFor="candidate-email" className="crm-label">
                  Email Address
                </label>
                <div className="relative">
                  <i
                    className="bi bi-envelope absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B] dark:text-blue-300 text-sm pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="candidate-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className={`crm-input pl-10 ${fieldErrors.email ? 'crm-input-error' : ''}`}
                  />
                </div>
                {fieldErrors.email && (
                  <p className="mt-1.5 text-[12px] font-semibold text-[#B91C1C] dark:text-red-400">
                    {fieldErrors.email}
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="candidate-password" className="crm-label mb-0">
                    Password
                  </label>
                  <Link
                    to="/forgot-password?portal=candidate"
                    state={{ portal: 'candidate', email }}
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
                    id="candidate-password"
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
                    <i
                      className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'} text-sm`}
                      aria-hidden="true"
                    />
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
            </form>
          ) : (
            <form onSubmit={handleAuthenticatorSubmit} className="space-y-4" noValidate>
              <div>
                <label htmlFor="candidate-auth-email" className="crm-label">
                  Email Address
                </label>
                <div className="relative">
                  <i
                    className="bi bi-envelope absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B] dark:text-blue-300 text-sm pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="candidate-auth-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className={`crm-input pl-10 ${fieldErrors.email ? 'crm-input-error' : ''}`}
                  />
                </div>
                {fieldErrors.email && (
                  <p className="mt-1.5 text-[12px] font-semibold text-[#B91C1C] dark:text-red-400">
                    {fieldErrors.email}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="candidate-totp-0" className="crm-label">
                  6-Digit Authenticator Code
                </label>
                <OtpInput
                  idPrefix="candidate-totp"
                  value={authenticatorCode}
                  onChange={setAuthenticatorCode}
                  disabled={submitting}
                  error={fieldErrors.otp}
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                loading={submitting}
                className="w-full"
              >
                Verify Authenticator Code
              </Button>
            </form>
          )}

          {/* Secondary Action Links */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-[12px]">
            <button
              type="button"
              onClick={() => {
                setUseAuthenticator((prev) => !prev)
                setFieldErrors({})
                setFormError('')
              }}
              className="inline-flex items-center gap-1.5 font-semibold text-[#2563EB] dark:text-blue-300 hover:text-[#1D4ED8] hover:underline transition-colors duration-200"
            >
              <i className={`bi ${useAuthenticator ? 'bi-lock' : 'bi-shield-lock'}`} aria-hidden="true" />
              <span>{useAuthenticator ? 'Use password instead' : 'Use authenticator code'}</span>
            </button>

            <Link
              to="/candidate/register"
              className="font-semibold text-[#2563EB] hover:text-[#1D4ED8] hover:underline transition-colors duration-200"
            >
              New here? Sign Up
            </Link>
          </div>

          {/* Light Blue Security Information Banner */}
          <div
            className="mt-5 flex items-center gap-2.5 rounded-[10px] border border-[#DBEAFE] dark:border-[#1E40AF] bg-[#EFF6FF] dark:bg-[#0B1733] px-3.5 py-2.5 text-[12px] font-semibold text-[#1E3A8A] dark:text-blue-200"
            role="note"
          >
            <i className="bi bi-shield-check text-[#2563EB] dark:text-blue-300 text-base shrink-0" aria-hidden="true" />
            <span>We never send OTPs by SMS, email or WhatsApp.</span>
          </div>
        </div>

        {/* Subtle Portal Switch Helper */}
        <p className="mt-4 text-center text-[12px] text-[#64748B] dark:text-slate-400">
          Are you a recruiter or hiring client?{' '}
          <Link to="/staff/login" className="font-semibold text-[#2563EB] hover:underline">
            Go to Staff &amp; Client Login
          </Link>
        </p>
      </div>
    </div>
  )
}
