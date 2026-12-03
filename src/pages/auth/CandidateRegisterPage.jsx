import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AlertBanner, Button } from '../../components/common'
import { useAuth } from '../../hooks/useAuth'
import { OPEN_ROLES_LIST } from '../../utils/careersData'
import {
  normalizeIndianMobile,
  sanitizeMobileInput,
  sanitizeNameInput,
  validateEmail,
  validateFullName,
  validateMobile,
  validatePassword,
} from '../../utils/validation'

export default function CandidateRegisterPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { registerCandidate } = useAuth()

  const preselectedRole = searchParams.get('role') || OPEN_ROLES_LIST[0].title

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [mobile, setMobile] = useState('')
  const [targetRole, setTargetRole] = useState(preselectedRole)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const [errors, setErrors] = useState({})
  const [apiError, setApiError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const validate = () => {
    const next = {}
    const nameErr = validateFullName(fullName)
    if (nameErr) next.fullName = nameErr
    const emailErr = validateEmail(email)
    if (emailErr) next.email = emailErr
    const mobileErr = validateMobile(mobile)
    if (mobileErr) next.mobile = mobileErr
    const passwordErr = validatePassword(password)
    if (passwordErr) next.password = passwordErr
    if (confirmPassword !== password) next.confirmPassword = 'Passwords do not match.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setApiError('')
    if (!validate()) return

    setSubmitting(true)
    try {
      await registerCandidate({
        fullName,
        email,
        mobile: normalizeIndianMobile(mobile),
        password,
        targetRole,
      })
      navigate('/candidate/dashboard', { replace: true })
    } catch (error) {
      setApiError(error.message || 'Unable to create candidate profile.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex-1 flex items-center justify-center px-4 py-8 sm:px-6">
      <div className="w-full max-w-[480px] crm-page-enter">
        <div className="bg-white rounded-[16px] border border-[#DBEAFE] shadow-card p-6 sm:p-8">
          {/* Sign In / Sign Up Mode Switcher */}
          <div className="mb-6 grid grid-cols-2 rounded-[10px] bg-[#EFF6FF] p-1 border border-[#DBEAFE]">
            <Link
              to="/candidate/login"
              className="rounded-[8px] py-2 text-center text-[13px] font-semibold text-[#64748B] hover:text-[#2563EB] transition-colors"
            >
              Sign In
            </Link>
            <span className="rounded-[8px] bg-white py-2 text-center text-[13px] font-semibold text-[#1E3A8A] shadow-sm">
              Sign Up
            </span>
          </div>

          <div>
            <h1 className="text-[24px] sm:text-[28px] font-extrabold tracking-tight text-[#1E3A8A] leading-tight">
              Candidate Sign Up
            </h1>
            <p className="mt-1.5 text-[14px] text-[#64748B]">
              Create your TalentPulse candidate profile to apply and track upcoming assessments.
            </p>
          </div>

          {apiError && (
            <AlertBanner
              variant="error"
              className="mt-4"
              message={apiError}
              onDismiss={() => setApiError('')}
            />
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="cand-reg-role" className="crm-label">
                Position Applying For
              </label>
              <select
                id="cand-reg-role"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="crm-input"
              >
                {OPEN_ROLES_LIST.map((role) => (
                  <option key={role.id} value={role.title}>
                    {role.title} ({role.location})
                  </option>
                ))}
                <option value="General Talent Pool">General Talent Pool</option>
              </select>
            </div>

            <div>
              <label htmlFor="cand-reg-name" className="crm-label">
                Full Name
              </label>
              <input
                id="cand-reg-name"
                type="text"
                value={fullName}
                onChange={(e) => {
                  const cleaned = sanitizeNameInput(e.target.value)
                  setFullName(cleaned)
                  if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: '' }))
                }}
                placeholder="e.g., Arjun Nair"
                className={`crm-input ${errors.fullName ? 'crm-input-error' : ''}`}
              />
              {errors.fullName && (
                <p className="mt-1 text-[12px] font-semibold text-[#B91C1C]">{errors.fullName}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="cand-reg-email" className="crm-label">
                  Email Address
                </label>
                <input
                  id="cand-reg-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={`crm-input ${errors.email ? 'crm-input-error' : ''}`}
                />
                {errors.email && (
                  <p className="mt-1 text-[12px] font-semibold text-[#B91C1C]">{errors.email}</p>
                )}
              </div>

              <div>
                <label htmlFor="cand-reg-mobile" className="crm-label">
                  Mobile (+91)
                </label>
                <div className="flex">
                  <span className="inline-flex items-center rounded-l-[10px] border border-r-0 border-[#DBEAFE] dark:border-[#1E40AF] bg-[#EFF6FF] dark:bg-[#1E3A8A] px-2.5 text-[12px] font-semibold text-[#1E3A8A] dark:text-blue-100">
                    +91
                  </span>
                  <input
                    id="cand-reg-mobile"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={mobile}
                    onChange={(e) => {
                      const cleaned = sanitizeMobileInput(e.target.value)
                      setMobile(cleaned)
                      if (errors.mobile) setErrors((prev) => ({ ...prev, mobile: '' }))
                    }}
                    placeholder="9876543210"
                    className={`crm-input rounded-l-none ${errors.mobile ? 'crm-input-error' : ''}`}
                  />
                </div>
                {errors.mobile && (
                  <p className="mt-1 text-[12px] font-semibold text-[#B91C1C]">{errors.mobile}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="cand-reg-pass" className="crm-label">
                  Create Password
                </label>
                <div className="relative">
                  <input
                    id="cand-reg-pass"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min. 8 characters"
                    className={`crm-input pr-10 ${errors.password ? 'crm-input-error' : ''}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#2563EB]"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'} text-sm`} aria-hidden="true" />
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1 text-[12px] font-semibold text-[#B91C1C]">{errors.password}</p>
                )}
              </div>

              <div>
                <label htmlFor="cand-reg-confirm" className="crm-label">
                  Confirm Password
                </label>
                <input
                  id="cand-reg-confirm"
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className={`crm-input ${errors.confirmPassword ? 'crm-input-error' : ''}`}
                />
                {errors.confirmPassword && (
                  <p className="mt-1 text-[12px] font-semibold text-[#B91C1C]">
                    {errors.confirmPassword}
                  </p>
                )}
              </div>
            </div>

            <Button type="submit" variant="primary" size="lg" loading={submitting} className="w-full">
              Create Profile &amp; Apply
            </Button>
          </form>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-[12px]">
            <Link to="/careers" className="font-semibold text-[#2563EB] hover:underline">
              <i className="bi bi-arrow-left mr-1" aria-hidden="true" />
              Browse Open Roles
            </Link>
            <Link to="/candidate/login" className="font-semibold text-[#2563EB] hover:underline">
              Already have an account? Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
