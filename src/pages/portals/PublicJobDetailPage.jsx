import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  LoadingSpinner,
} from '../../components/common'
import { formatCtcRange, jobsApi } from '../../services/jobsService'

export default function PublicJobDetailPage() {
  const { jobId } = useParams()
  const [job, setJob] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    jobsApi
      .getPublicById(jobId)
      .then((data) => {
        if (active) setJob(data)
      })
      .catch((err) => {
        if (active) setError(err.message || 'This role is no longer open.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [jobId])

  if (loading) {
    return <LoadingSpinner label="Loading job details..." fullHeight />
  }

  if (!job) {
    return (
      <div className="mx-auto w-full max-w-[960px] px-4 py-12">
        <EmptyState
          icon="bi-briefcase"
          title="Job Posting Unavailable"
          description={error || 'This role may have been filled or placed on hold.'}
          action={
            <Link to="/careers">
              <Button variant="primary" icon="bi-arrow-left">
                Browse Open Roles
              </Button>
            </Link>
          }
        />
      </div>
    )
  }

  const enabledRounds = (job.rounds || []).filter((r) => r.enabled)

  return (
    <div className="mx-auto w-full max-w-[1040px] px-4 py-8 sm:px-6 lg:px-8 space-y-6 crm-page-enter">
      {/* Breadcrumb */}
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/careers"
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#2563EB] hover:underline"
        >
          <i className="bi bi-arrow-left" aria-hidden="true" />
          Back to All Open Roles
        </Link>
        <span className="text-[12px] font-mono text-[#64748B] dark:text-slate-400">
          Requisition {job.code}
        </span>
      </div>

      {/* Role Header Card */}
      <div className="rounded-[16px] border border-[#DBEAFE] dark:border-[#1E40AF] bg-white dark:bg-[#102347] shadow-card p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="indigo" dot>
              {job.department}
            </Badge>
            <Badge variant="slate">{job.employmentType || 'Full-Time'}</Badge>
            {job.blindMode && <Badge variant="success">Blind Screening Active</Badge>}
          </div>

          <h1 className="crm-page-heading">{job.title}</h1>

          <div className="flex flex-wrap gap-4 text-[13px] text-[#64748B] dark:text-slate-300">
            <span>
              <i className="bi bi-geo-alt mr-1.5 text-[#2563EB]" aria-hidden="true" />
              {job.location} ({job.workMode})
            </span>
            <span>
              <i className="bi bi-briefcase mr-1.5 text-[#2563EB]" aria-hidden="true" />
              {job.experienceMin}–{job.experienceMax} years
            </span>
            <span>
              <i className="bi bi-cash-stack mr-1.5 text-[#2563EB]" aria-hidden="true" />
              {formatCtcRange(job.salaryMin, job.salaryMax)}
            </span>
            <span>
              <i className="bi bi-people mr-1.5 text-[#2563EB]" aria-hidden="true" />
              {job.openings} {job.openings === 1 ? 'opening' : 'openings'}
            </span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row md:flex-col gap-2.5 shrink-0">
          <Link to={`/careers/${job.id}/apply`}>
            <Button variant="primary" size="lg" icon="bi-send" className="w-full">
              Apply for This Role
            </Button>
          </Link>
          <Link to="/candidate/login">
            <Button variant="secondary" size="md" className="w-full">
              Sign In to Track Application
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader title="About This Role" />
            <CardBody className="space-y-5">
              <div>
                <h2 className="text-[14px] font-bold text-[#1E3A8A] dark:text-white mb-1.5">
                  Role Overview
                </h2>
                <p className="crm-body whitespace-pre-line">{job.description}</p>
              </div>

              {job.responsibilities && (
                <div>
                  <h2 className="text-[14px] font-bold text-[#1E3A8A] dark:text-white mb-1.5">
                    Key Responsibilities
                  </h2>
                  <p className="crm-body whitespace-pre-line">{job.responsibilities}</p>
                </div>
              )}

              <div>
                <h2 className="text-[14px] font-bold text-[#1E3A8A] dark:text-white mb-2">
                  Required Skills
                </h2>
                <div className="flex flex-wrap gap-2">
                  {(job.skills || []).map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full border border-[#DBEAFE] dark:border-[#1E40AF] bg-[#EFF6FF] dark:bg-[#0B1733] px-3 py-1 text-[12px] font-semibold text-[#1E3A8A] dark:text-blue-200"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <h2 className="text-[14px] font-bold text-[#1E3A8A] dark:text-white mb-1">
                  Eligibility &amp; Qualification
                </h2>
                <p className="crm-body">{job.qualification || 'Relevant degree or equivalent experience'}</p>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Transparent Hiring Process"
              subtitle="Every stage, duration, and pass mark is shared upfront"
            />
            <CardBody className="divide-y divide-[#E2E8F0] dark:divide-[#1E40AF] p-0">
              {enabledRounds.map((round, index) => (
                <div
                  key={round.key}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-6 py-4"
                >
                  <div>
                    <p className="text-[14px] font-bold text-[#1E3A8A] dark:text-white">
                      Round {index + 1}: {round.name}
                    </p>
                    <p className="text-[12px] text-[#64748B] dark:text-slate-300 mt-0.5">
                      {round.description}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {round.durationMinutes > 0 && (
                      <Badge variant="slate">{round.durationMinutes} mins</Badge>
                    )}
                    <Badge variant="indigo">Pass ≥ {round.passMark}%</Badge>
                  </div>
                </div>
              ))}
            </CardBody>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Fairness &amp; Privacy" />
            <CardBody className="space-y-3 text-[13px] text-[#64748B] dark:text-slate-300">
              <div className="flex items-start gap-2.5">
                <i className="bi bi-shield-check text-[#2563EB] text-base mt-0.5" aria-hidden="true" />
                <p>
                  <strong className="text-[#0F172A] dark:text-white">Password + Passkey Login:</strong>{' '}
                  Sign up once with email, password, and device passkey. We never send OTPs by SMS,
                  email, or WhatsApp.
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <i className="bi bi-eye-slash text-[#2563EB] text-base mt-0.5" aria-hidden="true" />
                <p>
                  <strong className="text-[#0F172A] dark:text-white">AI Evidence &amp; Fairness:</strong>{' '}
                  AI scores evaluate only skills, experience, and answers — never gender, age,
                  religion, or caste.
                </p>
              </div>
              {job.blindMode && (
                <div className="rounded-[10px] border border-[#DBEAFE] dark:border-[#1E40AF] bg-[#EFF6FF] dark:bg-[#0B1733] p-3 text-[12px] font-semibold text-[#1E3A8A] dark:text-blue-200">
                  Blind Screening is enabled on this job: personal details remain hidden until
                  shortlisted.
                </div>
              )}
              <Link to={`/careers/${job.id}/apply`} className="block pt-2">
                <Button variant="primary" size="lg" icon="bi-arrow-right" className="w-full">
                  Proceed to Application
                </Button>
              </Link>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  )
}
