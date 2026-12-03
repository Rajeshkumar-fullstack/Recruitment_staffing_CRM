import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  FileUpload,
  LoadingSpinner,
  SelectInput,
  TextInput,
} from '../../components/common'
import { useAuth } from '../../hooks/useAuth'
import {
  applicationsApi,
  formatCtcRange,
  jobsApi,
  registerCandidatePasskey,
} from '../../services/jobsService'
import {
  normalizeIndianMobile,
  sanitizeMobileInput,
  sanitizeNameInput,
  validateEmail,
  validateFullName,
  validateMobile,
  validatePassword,
} from '../../utils/validation'

export default function JobApplicationPage() {
  const { jobId } = useParams()
  const navigate = useNavigate()
  const { registerCandidate } = useAuth()

  const [openJobs, setOpenJobs] = useState([])
  const [selectedJobId, setSelectedJobId] = useState(jobId || '')
  const [loading, setLoading] = useState(true)

  // Candidate Sign-up (Password + Passkey)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [mobile, setMobile] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [passkeyState, setPasskeyState] = useState({
    enrolled: false,
    loading: false,
    label: '',
    error: '',
  })

  // Application Profile + CV
  const [location, setLocation] = useState('')
  const [experienceYears, setExperienceYears] = useState('3')
  const [expectedCtc, setExpectedCtc] = useState('1500000')
  const [noticePeriodDays, setNoticePeriodDays] = useState('30')
  const [cvFiles, setCvFiles] = useState([])
  const [consentAccepted, setConsentAccepted] = useState(true)

  const [errors, setErrors] = useState({})
  const [apiError, setApiError] = useState('')
  const [duplicateAlert, setDuplicateAlert] = useState(null)
  const [submittedApp, setSubmittedApp] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true
    jobsApi
      .listPublic()
      .then((list) => {
        if (!active) return
        const valid = Array.isArray(list) ? list : []
        setOpenJobs(valid)
        if (jobId && valid.some((j) => j.id === jobId)) {
          setSelectedJobId(jobId)
        } else if (!selectedJobId && valid.length > 0) {
          setSelectedJobId(valid[0].id)
        }
      })
      .catch((err) => {
        if (active) setApiError(err.message || 'Unable to load open roles.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobId])

  const selectedJob = openJobs.find((j) => j.id === selectedJobId) || null

  const handleEnrollPasskey = async () => {
    setPasskeyState((prev) => ({ ...prev, loading: true, error: '' }))
    const emailErr = validateEmail(email)
    if (!fullName.trim() || emailErr) {
      setPasskeyState({
        enrolled: false,
        loading: false,
        label: '',
        error: 'Enter your Full Name and valid Email Address first to enroll a Passkey.',
      })
      return
    }

    try {
      const result = await registerCandidatePasskey({ email, fullName })
      setPasskeyState({
        enrolled: result.enrolled,
        loading: false,
        label: result.label,
        error: '',
      })
    } catch (err) {
      setPasskeyState({
        enrolled: false,
        loading: false,
        label: '',
        error: err.message || 'Passkey enrollment failed.',
      })
    }
  }

  const validate = () => {
    const next = {}
    if (!selectedJobId) next.jobId = 'Please choose an open position.'
    const nameErr = validateFullName(fullName)
    if (nameErr) next.fullName = nameErr
    const emailErr = validateEmail(email)
    if (emailErr) next.email = emailErr
    const mobileErr = validateMobile(mobile)
    if (mobileErr) next.mobile = mobileErr
    const passErr = validatePassword(password)
    if (passErr) next.password = passErr
    if (confirmPassword !== password) next.confirmPassword = 'Passwords do not match.'
    if (!location.trim()) next.location = 'Current city is required.'
    if (cvFiles.length === 0) next.cv = 'Please upload your CV / Resume (PDF, DOC, or DOCX).'
    if (!consentAccepted) {
      next.consent = 'Consent under DPDP Act 2023 is required to process your application.'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setApiError('')
    setDuplicateAlert(null)
    if (!validate()) return

    setSubmitting(true)
    try {
      const normalizedMobile = normalizeIndianMobile(mobile)
      const appResult = await applicationsApi.submitApplication({
        jobId: selectedJobId,
        jobTitle: selectedJob?.title,
        fullName,
        email,
        mobile: normalizedMobile,
        location,
        experienceYears,
        expectedCtc,
        noticePeriodDays,
        cvFile: cvFiles[0],
        passkeyEnrolled: passkeyState.enrolled,
        consentAccepted,
        source: 'Career Page',
      })

      if (appResult.duplicate) {
        setDuplicateAlert(appResult)
        return
      }

      await registerCandidate({
        fullName,
        email,
        mobile: normalizedMobile,
        password,
        targetRole: selectedJob?.title || 'Open Role',
      })

      setSubmittedApp(appResult.application)
    } catch (err) {
      setApiError(err.message || 'Unable to submit application.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <LoadingSpinner label="Preparing application form..." fullHeight />
  }

  if (submittedApp) {
    return (
      <div className="mx-auto w-full max-w-[680px] px-4 py-12 crm-page-enter">
        <Card>
          <CardBody className="p-6 sm:p-8 text-center space-y-5">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-[#15803D] dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              <i className="bi bi-check-lg text-2xl" aria-hidden="true" />
            </div>

            <div>
              <Badge variant="success" dot>
                Application Submitted · {submittedApp.id}
              </Badge>
              <h1 className="crm-page-heading mt-3">
                You&apos;ve Applied for {submittedApp.jobTitle}
              </h1>
              <p className="mt-2 text-[14px] text-[#64748B] dark:text-slate-300">
                Your candidate account is active with{' '}
                <strong>
                  {submittedApp.passkeyEnrolled ? 'Password + Passkey' : 'Password'}
                </strong>
                . Your CV ({submittedApp.cvFileName}) is now queued for AI screening.
              </p>
            </div>

            <div className="rounded-[12px] border border-[#DBEAFE] dark:border-[#1E40AF] bg-[#F5F8FF] dark:bg-[#0B1733] p-4 text-left grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
              <div>
                <p className="crm-caption">Email</p>
                <p className="font-semibold text-[#0F172A] dark:text-white">{submittedApp.email}</p>
              </div>
              <div>
                <p className="crm-caption">Mobile (+91)</p>
                <p className="font-semibold text-[#0F172A] dark:text-white">{submittedApp.mobile}</p>
              </div>
              <div>
                <p className="crm-caption">Job Code</p>
                <p className="font-semibold text-[#0F172A] dark:text-white">
                  {submittedApp.jobCode}
                </p>
              </div>
              <div>
                <p className="crm-caption">Current Stage</p>
                <Badge status={submittedApp.status} dot>
                  {submittedApp.status}
                </Badge>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Button
                variant="primary"
                size="lg"
                icon="bi-person-vcard"
                onClick={() => navigate('/candidate/dashboard', { replace: true })}
              >
                Open Candidate Portal
              </Button>
              <Link to="/careers">
                <Button variant="secondary" size="lg">
                  Browse More Roles
                </Button>
              </Link>
            </div>
          </CardBody>
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-[980px] px-4 py-8 sm:px-6 lg:px-8 space-y-6 crm-page-enter">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={selectedJob ? `/careers/${selectedJob.id}` : '/careers'}
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#2563EB] hover:underline"
        >
          <i className="bi bi-arrow-left" aria-hidden="true" />
          Back to Role Details
        </Link>
        <Link
          to="/candidate/login"
          className="text-[13px] font-semibold text-[#1E3A8A] dark:text-blue-200 hover:underline"
        >
          Already registered? Sign in with Passkey
        </Link>
      </div>

      {apiError && (
        <AlertBanner variant="error" message={apiError} onDismiss={() => setApiError('')} />
      )}

      {duplicateAlert && (
        <AlertBanner
          variant="warning"
          title="Duplicate Application Detected"
          message={duplicateAlert.message}
          onDismiss={() => setDuplicateAlert(null)}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form onSubmit={handleSubmit} className="lg:col-span-2 space-y-6" noValidate>
          {/* Step 1: Role Selection */}
          <Card>
            <CardHeader
              title="1. Position &amp; Candidate Account"
              subtitle="Sign up with Email, +91 Mobile, Password, and Passkey (no OTPs)"
            />
            <CardBody className="space-y-4">
              <SelectInput
                label="Position Applying For"
                required
                value={selectedJobId}
                onChange={(e) => setSelectedJobId(e.target.value)}
                error={errors.jobId}
                options={openJobs.map((j) => ({
                  value: j.id,
                  label: `${j.code} · ${j.title} (${j.location})`,
                }))}
              />

              <TextInput
                label="Full Name"
                required
                icon="bi-person"
                value={fullName}
                onChange={(e) => {
                  setFullName(sanitizeNameInput(e.target.value))
                  if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: '' }))
                }}
                placeholder="e.g., Arjun Nair"
                error={errors.fullName}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <TextInput
                  label="Email Address"
                  required
                  type="email"
                  icon="bi-envelope"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  error={errors.email}
                />

                <TextInput
                  label="Mobile Number"
                  required
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  prefixText="+91"
                  value={mobile}
                  onChange={(e) => {
                    setMobile(sanitizeMobileInput(e.target.value))
                    if (errors.mobile) setErrors((prev) => ({ ...prev, mobile: '' }))
                  }}
                  placeholder="9876543210"
                  error={errors.mobile}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="relative">
                  <TextInput
                    label="Create Password"
                    required
                    type={showPassword ? 'text' : 'password'}
                    icon="bi-lock"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min. 8 characters"
                    className="pr-10"
                    error={errors.password}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-[34px] p-1 text-[#64748B] hover:text-[#2563EB]"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'} text-sm`} />
                  </button>
                </div>

                <TextInput
                  label="Confirm Password"
                  required
                  type={showPassword ? 'text' : 'password'}
                  icon="bi-lock-fill"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  error={errors.confirmPassword}
                />
              </div>

              {/* Passkey Setup Box */}
              <div className="rounded-[12px] border border-[#DBEAFE] dark:border-[#1E40AF] bg-[#EFF6FF]/75 dark:bg-[#0B1733] p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <i className="bi bi-fingerprint text-[#2563EB] text-lg" aria-hidden="true" />
                      <p className="text-[14px] font-bold text-[#1E3A8A] dark:text-white">
                        Add Passkey (Fingerprint / Face / Device PIN)
                      </p>
                      {passkeyState.enrolled && (
                        <Badge variant="success" dot>
                          Enrolled
                        </Badge>
                      )}
                    </div>
                    <p className="text-[12px] text-[#64748B] dark:text-slate-300 mt-1">
                      Used for passwordless login and offer letter e-acceptance. Zero SMS or email
                      OTPs.
                    </p>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    variant={passkeyState.enrolled ? 'secondary' : 'primary'}
                    icon={passkeyState.enrolled ? 'bi-check2-circle' : 'bi-key'}
                    loading={passkeyState.loading}
                    onClick={handleEnrollPasskey}
                    className="shrink-0"
                  >
                    {passkeyState.enrolled ? 'Passkey Added' : 'Setup Passkey'}
                  </Button>
                </div>

                {passkeyState.label && (
                  <p className="text-[12px] font-semibold text-[#15803D] dark:text-emerald-300">
                    {passkeyState.label}
                  </p>
                )}
                {passkeyState.error && (
                  <p className="text-[12px] font-semibold text-[#B91C1C] dark:text-red-400">
                    {passkeyState.error}
                  </p>
                )}
              </div>
            </CardBody>
          </Card>

          {/* Step 2: Experience & CV Upload */}
          <Card>
            <CardHeader
              title="2. Experience &amp; CV Upload"
              subtitle="Uploaded CVs are screened transparently against the job's required skills"
            />
            <CardBody className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <TextInput
                  label="Current City"
                  required
                  icon="bi-geo-alt"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g., Bengaluru"
                  error={errors.location}
                />
                <TextInput
                  label="Total Experience (Years)"
                  type="number"
                  min={0}
                  max={40}
                  step="0.5"
                  value={experienceYears}
                  onChange={(e) => setExperienceYears(e.target.value)}
                />
                <TextInput
                  label="Expected Annual CTC (INR)"
                  type="number"
                  min={0}
                  step={50000}
                  prefixText="₹"
                  suffixText="/ yr"
                  value={expectedCtc}
                  onChange={(e) => setExpectedCtc(e.target.value)}
                />
                <TextInput
                  label="Notice Period (Days)"
                  type="number"
                  min={0}
                  max={180}
                  value={noticePeriodDays}
                  onChange={(e) => setNoticePeriodDays(e.target.value)}
                />
              </div>

              <FileUpload
                label="Upload CV / Resume"
                required
                multiple={false}
                files={cvFiles}
                onChange={setCvFiles}
                error={errors.cv}
              />

              <div>
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentAccepted}
                    onChange={(e) => setConsentAccepted(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-[#2563EB] text-[#2563EB]"
                  />
                  <span className="text-[12px] text-[#64748B] dark:text-slate-300 leading-relaxed">
                    I consent to the processing of my CV, assessment responses, and interview data
                    for recruitment evaluation under the India DPDP Act 2023.
                  </span>
                </label>
                {errors.consent && (
                  <p className="mt-1 text-[12px] font-semibold text-[#B91C1C]">{errors.consent}</p>
                )}
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                icon="bi-send-check"
                loading={submitting}
                className="w-full"
              >
                Create Account &amp; Submit Application
              </Button>
            </CardBody>
          </Card>
        </form>

        {/* Summary Card */}
        <div className="space-y-6">
          {selectedJob && (
            <Card>
              <CardHeader title="Applying For" subtitle={selectedJob.code} />
              <CardBody className="space-y-3 text-[13px]">
                <p className="text-[16px] font-bold text-[#1E3A8A] dark:text-white">
                  {selectedJob.title}
                </p>
                <div className="space-y-1.5 text-[#64748B] dark:text-slate-300">
                  <p>
                    <i className="bi bi-building mr-1.5 text-[#2563EB]" aria-hidden="true" />
                    {selectedJob.department}
                  </p>
                  <p>
                    <i className="bi bi-geo-alt mr-1.5 text-[#2563EB]" aria-hidden="true" />
                    {selectedJob.location} · {selectedJob.workMode}
                  </p>
                  <p>
                    <i className="bi bi-cash-stack mr-1.5 text-[#2563EB]" aria-hidden="true" />
                    {formatCtcRange(selectedJob.salaryMin, selectedJob.salaryMax)}
                  </p>
                </div>

                <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#1E40AF]">
                  <p className="crm-caption mb-1.5">Key Skills Evaluated</p>
                  <div className="flex flex-wrap gap-1.5">
                    {(selectedJob.skills || []).map((skill) => (
                      <span
                        key={skill}
                        className="rounded-[6px] border border-[#DBEAFE] dark:border-[#1E40AF] bg-[#EFF6FF] dark:bg-[#0B1733] px-2 py-0.5 text-[11px] font-semibold text-[#1E3A8A] dark:text-blue-200"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              </CardBody>
            </Card>
          )}

          <Card>
            <CardHeader title="Duplicate Check &amp; Security" />
            <CardBody className="space-y-2.5 text-[12px] text-[#64748B] dark:text-slate-300">
              <p>
                • Duplicate applications using the same email or <code>+91</code> mobile number for
                this role are automatically detected.
              </p>
              <p>
                • Tip: Try applying to <strong>JOB-101</strong> with{' '}
                <code>arjun.nair@applicant.in</code> to verify duplicate detection.
              </p>
              <p>• No OTPs are ever sent via SMS, email, or WhatsApp.</p>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  )
}
