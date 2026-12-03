import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  LoadingSpinner,
  PageHeader,
} from '../../components/common'
import { useAuth } from '../../hooks/useAuth'
import { applicationsApi } from '../../services/jobsService'

const CANDIDATE_HIRING_STEPS = [
  { stage: 'Profile & CV Screening', status: 'Selected', tone: 'success' },
  { stage: 'Proctored Aptitude Assessment', status: 'Round 1 Scheduled', tone: 'warning' },
  { stage: 'AI Technical Interview', status: 'Pending', tone: 'slate' },
]

export default function CandidateDashboardPage() {
  const { user } = useAuth()
  const [applications, setApplications] = useState([])
  const [loadingApps, setLoadingApps] = useState(true)

  useEffect(() => {
    let active = true
    applicationsApi
      .listForCandidate(user?.email)
      .then((list) => {
        if (active) setApplications(Array.isArray(list) ? list : [])
      })
      .catch(() => {
        if (active) setApplications([])
      })
      .finally(() => {
        if (active) setLoadingApps(false)
      })
    return () => {
      active = false
    }
  }, [user?.email])

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${user?.name || 'Applicant'}`}
        description="Track your job applications, upcoming assessments, interviews, and offer status."
        badge={<Badge variant="success" dot>Candidate Portal</Badge>}
        actions={
          <Link to="/careers">
            <Button variant="secondary" icon="bi-briefcase">
              Browse Open Roles
            </Button>
          </Link>
        }
      />

      <Card staggerIndex={0}>
        <CardHeader
          title="My Submitted Applications"
          subtitle="Real-time status of every role you applied for"
        />
        {loadingApps ? (
          <CardBody>
            <LoadingSpinner label="Loading your applications..." />
          </CardBody>
        ) : applications.length === 0 ? (
          <CardBody className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-[14px] text-[#64748B] dark:text-slate-300">
              No active applications found for {user?.email}. Explore open roles to apply.
            </p>
            <Link to="/careers">
              <Button size="sm" variant="primary">
                Explore Jobs
              </Button>
            </Link>
          </CardBody>
        ) : (
          <CardBody className="divide-y divide-[#E2E8F0] dark:divide-[#1E40AF] p-0">
            {applications.map((app) => (
              <div
                key={app.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-4 sm:px-6 hover:bg-[#EFF6FF]/50 dark:hover:bg-[#1E3A8A]/25"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono font-semibold text-[#2563EB]">
                      {app.jobCode}
                    </span>
                    <p className="text-[14px] font-bold text-[#1E3A8A] dark:text-white">
                      {app.jobTitle}
                    </p>
                  </div>
                  <p className="text-[12px] text-[#64748B] dark:text-slate-300 mt-0.5">
                    CV: {app.cvFileName} · Applied {app.appliedAt}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {app.passkeyEnrolled && <Badge variant="indigo">Passkey Active</Badge>}
                  <Badge status={app.status} dot>
                    {app.status}
                  </Badge>
                </div>
              </div>
            ))}
          </CardBody>
        )}
      </Card>

      <Card staggerIndex={1}>
        <CardHeader
          title="Your Hiring Journey"
          subtitle="Candidate accounts cannot access internal staff or client dashboards"
        />
        <CardBody className="divide-y divide-[#E2E8F0] dark:divide-[#1E40AF] p-0">
          {CANDIDATE_HIRING_STEPS.map((step) => (
            <div
              key={step.stage}
              className="flex items-center justify-between gap-4 px-4 py-4 sm:px-6 transition-colors duration-200 hover:bg-[#EFF6FF]/50 dark:hover:bg-[#1E3A8A]/25"
            >
              <p className="text-[14px] font-semibold text-[#0F172A] dark:text-white">
                {step.stage}
              </p>
              <Badge status={step.status} variant={step.tone} dot>
                {step.status}
              </Badge>
            </div>
          ))}
        </CardBody>
      </Card>

      <Card staggerIndex={2}>
        <CardHeader title="Account Session Details" />
        <CardBody className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-[14px]">
          <div>
            <p className="crm-caption">Account Identifier</p>
            <p className="font-semibold text-[#0F172A] dark:text-white mt-1">
              {user?.email || user?.mobile}
            </p>
          </div>
          <div>
            <p className="crm-caption">Portal Scope</p>
            <p className="font-semibold text-[#0F172A] dark:text-white mt-1">Candidate Only</p>
          </div>
          <div>
            <p className="crm-caption">Staff / Client Access</p>
            <p className="font-semibold text-[#15803D] dark:text-emerald-400 mt-1">
              Blocked (Isolated Portal)
            </p>
          </div>
        </CardBody>
      </Card>
    </div>
  )
}
