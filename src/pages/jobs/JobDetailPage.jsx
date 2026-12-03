import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  LoadingSpinner,
  PageHeader,
} from '../../components/common'
import { useAuth } from '../../hooks/useAuth'
import { usePermissions } from '../../hooks/usePermissions'
import { applicationsApi, formatCtcRange, jobsApi } from '../../services/jobsService'

export default function JobDetailPage() {
  const { jobId } = useParams()
  const { user } = useAuth()
  const { canAccessM1Module } = usePermissions()
  const canEdit = canAccessM1Module('jobs_create')
  const canApprove = canAccessM1Module('jobs_approval')
  const canBulkUpload = canAccessM1Module('bulk_upload')

  const [job, setJob] = useState(null)
  const [applications, setApplications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [updatingStatus, setUpdatingStatus] = useState(false)

  const loadData = () => {
    setLoading(true)
    Promise.all([jobsApi.getById(jobId), applicationsApi.listByJob(jobId)])
      .then(([jobData, appList]) => {
        setJob(jobData)
        setApplications(Array.isArray(appList) ? appList : [])
        setError('')
      })
      .catch((err) => setError(err.message || 'Unable to load job details.'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobId])

  const handleStatusChange = async (status, closedReason = '') => {
    if (!job) return
    setUpdatingStatus(true)
    try {
      const updated = await jobsApi.updateStatus(job.id, {
        status,
        closedReason,
        actor: user,
      })
      setJob(updated)
      setNotice(`Job status updated to ${status}${closedReason ? ` (${closedReason})` : ''}.`)
    } catch (err) {
      setError(err.message || 'Failed to update status.')
    } finally {
      setUpdatingStatus(false)
    }
  }

  const handleCopyCareerLink = async () => {
    const url = `${window.location.origin}/careers/${job.id}`
    try {
      await navigator.clipboard.writeText(url)
      setNotice(`Public career URL copied: ${url}`)
    } catch {
      setNotice(`Public career URL: ${url}`)
    }
  }

  if (loading) {
    return <LoadingSpinner label="Loading job requisition..." fullHeight />
  }

  if (!job) {
    return (
      <EmptyState
        icon="bi-briefcase"
        title="Job not found"
        description={error || 'This requisition does not exist or belongs to another company.'}
        action={
          <Link to="/jobs">
            <Button variant="secondary" icon="bi-arrow-left">
              Back to Job List
            </Button>
          </Link>
        }
      />
    )
  }

  const enabledRounds = (job.rounds || []).filter((r) => r.enabled)

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${job.code} · ${job.title}`}
        description={`${job.department} · ${job.location} (${job.workMode}) · ${job.openings} ${job.openings === 1 ? 'opening' : 'openings'}`}
        badge={
          <div className="flex flex-wrap gap-1.5">
            <Badge status={job.status} dot>
              {job.status}
            </Badge>
            {job.blindMode && <Badge variant="indigo">Blind Screening ON</Badge>}
            {job.isAgencyJob && <Badge variant="navy">Client: {job.clientName}</Badge>}
          </div>
        }
        actions={
          <>
            <Link to="/jobs">
              <Button variant="secondary" icon="bi-arrow-left">
                All Jobs
              </Button>
            </Link>
            {job.status === 'Open' && (
              <Link to={`/careers/${job.id}`} target="_blank" rel="noreferrer">
                <Button variant="secondary" icon="bi-box-arrow-up-right">
                  Public Career View
                </Button>
              </Link>
            )}
            {canBulkUpload && (
              <Link to={`/applications/bulk-upload?jobId=${job.id}`}>
                <Button variant="secondary" icon="bi-cloud-arrow-up">
                  Bulk Upload CVs
                </Button>
              </Link>
            )}
            {canEdit && (
              <Link to={`/jobs/${job.id}/edit`}>
                <Button variant="primary" icon="bi-pencil">
                  Edit Job
                </Button>
              </Link>
            )}
          </>
        }
      />

      {error && <AlertBanner variant="error" message={error} onDismiss={() => setError('')} />}
      {notice && <AlertBanner variant="success" message={notice} onDismiss={() => setNotice('')} />}

      {/* Top Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardBody>
            <p className="crm-caption">Annual CTC (INR)</p>
            <p className="mt-1 text-[18px] font-extrabold text-[#1E3A8A] dark:text-white">
              {formatCtcRange(job.salaryMin, job.salaryMax)}
            </p>
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <p className="crm-caption">Experience &amp; Openings</p>
            <p className="mt-1 text-[18px] font-extrabold text-[#1E3A8A] dark:text-white">
              {job.experienceMin}–{job.experienceMax} yrs · {job.openings} pos
            </p>
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <p className="crm-caption">Total Applications</p>
            <p className="mt-1 text-[18px] font-extrabold text-[#2563EB] dark:text-blue-300">
              {applications.length}
            </p>
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <p className="crm-caption">AI Shortlist Cutoff</p>
            <p className="mt-1 text-[18px] font-extrabold text-[#1E3A8A] dark:text-white">
              {job.shortlistCutoff}% (Review ≥ {job.reviewCutoff}%)
            </p>
          </CardBody>
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-6">
          {/* Job Description & Skills */}
          <Card>
            <CardHeader title="Role Overview &amp; Required Skills" />
            <CardBody className="space-y-4">
              <div>
                <p className="crm-caption mb-1">Description</p>
                <p className="crm-body whitespace-pre-line">{job.description}</p>
              </div>
              {job.responsibilities && (
                <div>
                  <p className="crm-caption mb-1">Key Responsibilities</p>
                  <p className="crm-body whitespace-pre-line">{job.responsibilities}</p>
                </div>
              )}
              <div>
                <p className="crm-caption mb-1">Qualification</p>
                <p className="text-[14px] font-semibold text-[#0F172A] dark:text-white">
                  {job.qualification || 'Any relevant degree'}
                </p>
              </div>
              <div>
                <p className="crm-caption mb-2">Required Skills</p>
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
            </CardBody>
          </Card>

          {/* Rounds & Pass Marks */}
          <Card>
            <CardHeader
              title="Configured Assessment Rounds &amp; Pass Marks"
              subtitle="Candidates must clear each enabled stage to advance"
            />
            <CardBody className="divide-y divide-[#E2E8F0] dark:divide-[#1E40AF] p-0">
              {enabledRounds.map((round, index) => (
                <div
                  key={round.key}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-6 py-4"
                >
                  <div>
                    <p className="text-[14px] font-bold text-[#1E3A8A] dark:text-white">
                      {index + 1}. {round.name}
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

          {/* Applicants List */}
          <Card>
            <CardHeader
              title={`Applications (${applications.length})`}
              subtitle="All candidates received via Career Page, Job Feeds, and Bulk CV Upload"
              actions={
                canBulkUpload && (
                  <Link to={`/applications/bulk-upload?jobId=${job.id}`}>
                    <Button size="sm" variant="secondary" icon="bi-cloud-arrow-up">
                      Upload More CVs
                    </Button>
                  </Link>
                )
              }
            />
            {applications.length === 0 ? (
              <CardBody className="text-center py-8">
                <p className="text-[14px] text-[#64748B] dark:text-slate-300">
                  No applications received yet for this job.
                </p>
              </CardBody>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="crm-table-head">
                    <tr>
                      <th className="px-5 py-3">Candidate</th>
                      <th className="px-4 py-3">Contact (+91)</th>
                      <th className="px-4 py-3">Exp &amp; Source</th>
                      <th className="px-4 py-3">CV &amp; Passkey</th>
                      <th className="px-5 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E40AF]">
                    {applications.map((app) => (
                      <tr key={app.id} className="crm-table-row text-[13px]">
                        <td className="px-5 py-3.5">
                          <p className="font-bold text-[#1E3A8A] dark:text-white">
                            {job.blindMode && app.status !== 'Shortlisted'
                              ? `Candidate #${app.id.slice(-4)}`
                              : app.candidateName}
                          </p>
                          <p className="text-[11px] text-[#64748B] dark:text-slate-400">
                            Applied {app.appliedAt}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="text-[#0F172A] dark:text-slate-200">{app.email}</p>
                          <p className="text-[12px] text-[#64748B] dark:text-slate-400">
                            {app.mobile}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-[#0F172A] dark:text-white">
                            {app.experienceYears} yrs
                          </p>
                          <p className="text-[12px] text-[#64748B] dark:text-slate-400">
                            {app.source}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="truncate max-w-[160px] text-[12px] font-medium text-[#2563EB] dark:text-blue-300">
                            {app.cvFileName}
                          </p>
                          <span className="text-[11px] text-[#64748B] dark:text-slate-400">
                            {app.passkeyEnrolled ? 'Passkey active' : 'No passkey yet'}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <Badge status={app.status} dot>
                            {app.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>

        {/* Right Sidebar: Lifecycle Actions, Weights, Channels, History */}
        <div className="space-y-6">
          <Card>
            <CardHeader title="Lifecycle &amp; Publishing Controls" />
            <CardBody className="space-y-3">
              {job.status === 'Open' && (
                <Button
                  variant="secondary"
                  icon="bi-link-45deg"
                  className="w-full"
                  onClick={handleCopyCareerLink}
                >
                  Copy Public Career Link
                </Button>
              )}

              {job.status === 'Pending Approval' && canApprove && (
                <Link to="/jobs/approvals" className="block">
                  <Button variant="primary" icon="bi-check2-circle" className="w-full">
                    Review in Approval Queue
                  </Button>
                </Link>
              )}

              {job.status === 'Draft' && canEdit && (
                <Button
                  variant="primary"
                  icon="bi-send-check"
                  loading={updatingStatus}
                  className="w-full"
                  onClick={() => handleStatusChange('Pending Approval')}
                >
                  Submit for HR Approval
                </Button>
              )}

              {job.status === 'Open' && canEdit && (
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    icon="bi-pause-circle"
                    loading={updatingStatus}
                    onClick={() => handleStatusChange('On Hold')}
                  >
                    Put On Hold
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    icon="bi-x-circle"
                    loading={updatingStatus}
                    onClick={() => handleStatusChange('Closed', 'Filled')}
                  >
                    Close (Filled)
                  </Button>
                </div>
              )}

              {job.status === 'On Hold' && canEdit && (
                <Button
                  variant="primary"
                  icon="bi-play-circle"
                  loading={updatingStatus}
                  className="w-full"
                  onClick={() => handleStatusChange('Open')}
                >
                  Reopen Job
                </Button>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="AI Screening Weights" />
            <CardBody className="space-y-2 text-[13px]">
              {Object.entries(job.screeningWeights || {}).map(([key, val]) => (
                <div key={key} className="flex items-center justify-between">
                  <span className="capitalize text-[#64748B] dark:text-slate-300">{key}</span>
                  <span className="font-bold text-[#1E3A8A] dark:text-white">{val}%</span>
                </div>
              ))}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Approval &amp; Status History" />
            <CardBody className="space-y-3">
              {(job.approvalHistory || []).map((entry, index) => (
                <div
                  key={`${entry.timestamp}-${index}`}
                  className="border-l-2 border-[#2563EB] pl-3 py-0.5"
                >
                  <p className="text-[13px] font-bold text-[#1E3A8A] dark:text-white">
                    {entry.action}
                  </p>
                  <p className="text-[12px] text-[#64748B] dark:text-slate-300 mt-0.5">
                    {entry.reason}
                  </p>
                  <p className="text-[11px] text-[#64748B] dark:text-slate-400 mt-1">
                    {entry.actor} ({entry.role}) · {entry.timestamp}
                  </p>
                </div>
              ))}
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  )
}
