import { useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { AlertBanner, Button } from '../../components/common'
import { PORTAL_ROLES, requestPasswordReset } from '../../services/authService'
import { validateEmail } from '../../utils/validation'

export default function ForgotPasswordPage() {
  const [searchParams] = useSearchParams()
  const location = useLocation()

  const initialPortal =
    location.state?.portal || searchParams.get('portal') || 'staff'
  const validPortal = PORTAL_ROLES[initialPortal] ? initialPortal : 'staff'

  const [portal, setPortal] = useState(validPortal)
  const [email, setEmail] = useState(location.state?.email || '')
  const [emailError, setEmailError] = useState('')
  const [apiError, setApiError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const backLoginPath = PORTAL_ROLES[portal]?.loginPath || '/staff/login'

  const handleSubmit = async (event) => {
    event.preventDefault()
    setApiError('')
    setSuccessMessage('')

    const err = validateEmail(email)
    if (err) {
      setEmailError(err)
      return
    }

    setEmailError('')
    setSubmitting(true)
    try {
      const res = await requestPasswordReset({ portal, email })
      setSuccessMessage(res.message)
    } catch (error) {
      setApiError(error.message || 'Unable to process password reset request.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="bg-white dark:bg-[#102347] rounded-[16px] border border-[#DBEAFE] dark:border-[#1E40AF] shadow-card p-6 sm:p-8">
      <Link
        to={backLoginPath}
        className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#2563EB] dark:text-blue-300 hover:text-[#1D4ED8] hover:underline mb-4"
      >
        <i className="bi bi-arrow-left" aria-hidden="true" />
        <span>Back to {PORTAL_ROLES[portal]?.label} Login</span>
      </Link>

      <h1 className="crm-page-heading">Reset Password</h1>
      <p className="mt-1.5 text-[14px] text-[#64748B] dark:text-slate-300">
        Enter your registered email address and we will send recovery instructions for your account.
      </p>

      {/* Portal Selector */}
      <div className="mt-5 grid grid-cols-3 rounded-[10px] bg-[#EFF6FF] dark:bg-[#0B1733] p-1 border border-[#DBEAFE] dark:border-[#1E40AF]">
        {['staff', 'candidate', 'client'].map((id) => {
          const active = portal === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setPortal(id)
                setApiError('')
                setSuccessMessage('')
              }}
              className={`rounded-[8px] py-2 px-2.5 text-[13px] transition-all duration-200 ${
                active
                  ? 'bg-white dark:bg-[#2563EB] text-[#2563EB] dark:text-white font-bold shadow-sm'
                  : 'text-[#64748B] dark:text-slate-300 font-semibold hover:text-[#1E3A8A]'
              }`}
            >
              {PORTAL_ROLES[id].label}
            </button>
          )
        })}
      </div>

      {apiError && (
        <AlertBanner
          variant="error"
          className="mt-4"
          message={apiError}
          onDismiss={() => setApiError('')}
        />
      )}

      {successMessage && (
        <AlertBanner
          variant="success"
          className="mt-4"
          message={successMessage}
        />
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
        <div>
          <label htmlFor="recovery-email" className="crm-label">
            Registered Email Address
          </label>
          <div className="relative">
            <i
              className="bi bi-envelope absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B] dark:text-blue-300 text-sm pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="recovery-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
              className={`crm-input pl-10 ${emailError ? 'crm-input-error' : ''}`}
            />
          </div>
          {emailError && (
            <p className="mt-1.5 text-[12px] font-semibold text-[#B91C1C] dark:text-red-400">
              {emailError}
            </p>
          )}
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          loading={submitting}
          icon="bi-envelope-check"
          className="w-full"
        >
          Send Reset Instructions
        </Button>
      </form>
    </div>
  )
}
