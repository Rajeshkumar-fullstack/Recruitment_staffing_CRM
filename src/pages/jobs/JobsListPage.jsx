import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardBody,
  ConfirmDialog,
  EmptyState,
  LoadingSpinner,
  PageHeader,
  Pagination,
  SelectInput,
  TextInput,
} from '../../components/common'
import { useAuth } from '../../hooks/useAuth'
import { usePermissions } from '../../hooks/usePermissions'
import { formatCtcRange, jobsApi } from '../../services/jobsService'
import { JOB_DEPARTMENTS } from '../../services/m2DemoData'

const STATUS_TABS = ['All', 'Open', 'Pending Approval', 'Draft', 'On Hold', 'Closed']

export default function JobsListPage() {
  const { user } = useAuth()
  const { canAccessM1Module } = usePermissions()
  const canCreateOrEdit = canAccessM1Module('jobs_create')
  const canApprove = canAccessM1Module('jobs_approval')
  const canBulkUpload = canAccessM1Module('bulk_upload')

  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const [statusTab, setStatusTab] = useState('All')
  const [search, setSearch] = useState('')
  const [department, setDepartment] = useState('all')
  const [workMode, setWorkMode] = useState('all')
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 6

  const [actionTarget, setActionTarget] = useState(null)
  const [actionLoading, setActionLoading] = useState(false)

  const loadJobs = () => {
    setLoading(true)
    jobsApi
      .list()
      .then((list) => {
        setJobs(Array.isArray(list) ? list : [])
        setError('')
      })
      .catch((err) => setError(err.message || 'Failed to load job requisitions.'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadJobs()
  }, [])

  const stats = useMemo(() => {
    const open = jobs.filter((j) => j.status === 'Open').length
    const pending = jobs.filter((j) => j.status === 'Pending Approval').length
    const totalOpenings = jobs
      .filter((j) => j.status === 'Open')
      .reduce((acc, j) => acc + (Number(j.openings) || 0), 0)
    const totalApplicants = jobs.reduce((acc, j) => acc + (Number(j.applicantCount) || 0), 0)
    return { total: jobs.length, open, pending, totalOpenings, totalApplicants }
  }, [jobs])

  const filteredJobs = useMemo(() => {
    const q = search.trim().toLowerCase()
    return jobs.filter((job) => {
      const matchesStatus = statusTab === 'All' || job.status === statusTab
      const matchesDept = department === 'all' || job.department === department
      const matchesMode = workMode === 'all' || job.workMode === workMode
      const matchesQuery =
        !q ||
        job.title.toLowerCase().includes(q) ||
        job.code.toLowerCase().includes(q) ||
        job.location.toLowerCase().includes(q) ||
        (job.clientName || '').toLowerCase().includes(q) ||
        (job.skills || []).some((s) => s.toLowerCase().includes(q))

      return matchesStatus && matchesDept && matchesMode && matchesQuery
    })
  }, [jobs, statusTab, department, workMode, search])

  const totalPages = Math.max(1, Math.ceil(filteredJobs.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)
  const paginatedJobs = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filteredJobs.slice(start, start + pageSize)
  }, [filteredJobs, safePage])

  const handleConfirmAction = async () => {
    if (!actionTarget) return
    setActionLoading(true)
    try {
      if (actionTarget.type === 'submit') {
        await jobsApi.submitForApproval(actionTarget.job.id, user)
        setSuccessMessage(`${actionTarget.job.code} submitted for HR Manager approval.`)
      } else if (actionTarget.type === 'hold') {
        await jobsApi.updateStatus(actionTarget.job.id, { status: 'On Hold', actor: user })
        setSuccessMessage(`${actionTarget.job.code} placed On Hold.`)
      } else if (actionTarget.type === 'reopen') {
        await jobsApi.updateStatus(actionTarget.job.id, { status: 'Open', actor: user })
        setSuccessMessage(`${actionTarget.job.code} reopened for applications.`)
      } else if (actionTarget.type === 'close') {
        await jobsApi.updateStatus(actionTarget.job.id, {
          status: 'Closed',
          closedReason: 'Filled',
          actor: user,
        })
        setSuccessMessage(`${actionTarget.job.code} marked Closed (Filled).`)
      }
      setActionTarget(null)
      loadJobs()
    } catch (err) {
      setError(err.message || 'Unable to update job.')
    } finally {
      setActionLoading(false)
    }
  }

  if (loading) {
    return <LoadingSpinner label="Loading job requisitions..." fullHeight />
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Job Requisitions"
        description="Create, configure rounds & pass marks, approve, and publish open positions across career portals."
        badge={<Badge variant="indigo" dot>Jobs &amp; Applications</Badge>}
        actions={
          <>
            <Link to="/careers" target="_blank" rel="noreferrer">
              <Button variant="secondary" icon="bi-box-arrow-up-right">
                Public Career Page
              </Button>
            </Link>
            {canBulkUpload && (
              <Link to="/applications/bulk-upload">
                <Button variant="secondary" icon="bi-cloud-arrow-up">
                  Bulk CV Upload
                </Button>
              </Link>
            )}
            {canCreateOrEdit && (
              <Link to="/jobs/new">
                <Button variant="primary" icon="bi-plus-lg">
                  Create Job
                </Button>
              </Link>
            )}
          </>
        }
      />

      {error && <AlertBanner variant="error" message={error} onDismiss={() => setError('')} />}
      {successMessage && (
        <AlertBanner
          variant="success"
          message={successMessage}
          onDismiss={() => setSuccessMessage('')}
        />
      )}

      {/* KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Total Requisitions',
            value: stats.total,
            helper: `Tenant ${user?.companyId || 'CMP-001'}`,
            icon: 'bi-briefcase',
          },
          {
            label: 'Open Positions',
            value: stats.open,
            helper: `${stats.totalOpenings} active headcount openings`,
            icon: 'bi-broadcast',
          },
          {
            label: 'Pending Approval',
            value: stats.pending,
            helper: canApprove ? 'Awaiting HR sign-off' : 'Submitted to HR',
            icon: 'bi-hourglass-split',
          },
          {
            label: 'Total Applicants',
            value: stats.totalApplicants,
            helper: 'Career page & bulk CV uploads',
            icon: 'bi-people',
          },
        ].map((item, idx) => (
          <Card key={item.label} staggerIndex={idx}>
            <CardBody className="flex items-start justify-between gap-3">
              <div>
                <p className="crm-caption">{item.label}</p>
                <p className="mt-1 text-[24px] font-extrabold text-[#1E3A8A] dark:text-white">
                  {item.value}
                </p>
                <p className="mt-0.5 text-[11px] text-[#64748B] dark:text-slate-400">
                  {item.helper}
                </p>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#EFF6FF] dark:bg-[#1E3A8A] text-[#2563EB] dark:text-blue-200">
                <i className={`bi ${item.icon} text-lg`} aria-hidden="true" />
              </div>
            </CardBody>
          </Card>
        ))}
      </div>

      {/* Status Tabs & Filters */}
      <Card>
        <CardBody className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {STATUS_TABS.map((tab) => {
              const count =
                tab === 'All' ? jobs.length : jobs.filter((j) => j.status === tab).length
              const active = statusTab === tab
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setStatusTab(tab)
                    setCurrentPage(1)
                  }}
                  className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[12px] font-semibold border transition-all duration-200 ${
                    active
                      ? 'bg-[#2563EB] text-white border-[#2563EB] shadow-sm'
                      : 'bg-white dark:bg-[#0B1733] text-[#1E3A8A] dark:text-slate-200 border-[#DBEAFE] dark:border-[#1E40AF] hover:bg-[#EFF6FF]'
                  }`}
                >
                  <span>{tab}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-[#EFF6FF] dark:bg-[#1E3A8A] text-[#2563EB] dark:text-blue-200'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="lg:col-span-2">
              <TextInput
                icon="bi-search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setCurrentPage(1)
                }}
                placeholder="Search job code, title, skill, city, or client..."
                aria-label="Search jobs"
              />
            </div>
            <SelectInput
              value={department}
              onChange={(e) => {
                setDepartment(e.target.value)
                setCurrentPage(1)
              }}
              aria-label="Filter by department"
              options={[
                { value: 'all', label: 'All Departments' },
                ...JOB_DEPARTMENTS.map((d) => ({ value: d, label: d })),
              ]}
            />
            <SelectInput
              value={workMode}
              onChange={(e) => {
                setWorkMode(e.target.value)
                setCurrentPage(1)
              }}
              aria-label="Filter by work mode"
              options={[
                { value: 'all', label: 'All Work Modes' },
                { value: 'Hybrid', label: 'Hybrid' },
                { value: 'Remote', label: 'Remote' },
                { value: 'On-Site', label: 'On-Site' },
              ]}
            />
          </div>
        </CardBody>
      </Card>

      {/* Jobs Table (Desktop) & Cards (Mobile) */}
      {paginatedJobs.length === 0 ? (
        <EmptyState
          icon="bi-briefcase"
          title="No matching jobs found"
          description="Try clearing your filters or create a new job requisition."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setStatusTab('All')
                setSearch('')
                setDepartment('all')
                setWorkMode('all')
              }}
            >
              Reset Filters
            </Button>
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="crm-table-head">
                <tr>
                  <th className="px-5 py-3.5">Job &amp; Skills</th>
                  <th className="px-4 py-3.5">Department &amp; Mode</th>
                  <th className="px-4 py-3.5">CTC (₹/yr) &amp; Openings</th>
                  <th className="px-4 py-3.5">Rounds</th>
                  <th className="px-4 py-3.5">Applicants</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E40AF]">
                {paginatedJobs.map((job) => {
                  const enabledRounds = (job.rounds || []).filter((r) => r.enabled)
                  return (
                    <tr key={job.id} className="crm-table-row">
                      <td className="px-5 py-4 align-top">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-mono font-semibold text-[#2563EB] dark:text-blue-300">
                            {job.code}
                          </span>
                          {job.isAgencyJob && (
                            <Badge variant="navy">{job.clientName || 'Agency Client'}</Badge>
                          )}
                          {job.blindMode && <Badge variant="indigo">Blind</Badge>}
                        </div>
                        <Link
                          to={`/jobs/${job.id}`}
                          className="mt-1 block text-[14px] font-bold text-[#1E3A8A] dark:text-white hover:text-[#2563EB] hover:underline"
                        >
                          {job.title}
                        </Link>
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {(job.skills || []).slice(0, 3).map((skill) => (
                            <span
                              key={skill}
                              className="rounded-[6px] bg-[#EFF6FF] dark:bg-[#0B1733] border border-[#DBEAFE] dark:border-[#1E40AF] px-2 py-0.5 text-[11px] font-medium text-[#1E3A8A] dark:text-blue-200"
                            >
                              {skill}
                            </span>
                          ))}
                          {(job.skills || []).length > 3 && (
                            <span className="text-[11px] text-[#64748B] dark:text-slate-400 px-1">
                              +{job.skills.length - 3}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-4 align-top text-[13px]">
                        <p className="font-semibold text-[#0F172A] dark:text-white">
                          {job.department}
                        </p>
                        <p className="text-[12px] text-[#64748B] dark:text-slate-300 mt-0.5">
                          {job.location} · {job.workMode}
                        </p>
                      </td>

                      <td className="px-4 py-4 align-top text-[13px]">
                        <p className="font-semibold text-[#0F172A] dark:text-white">
                          {formatCtcRange(job.salaryMin, job.salaryMax)}
                        </p>
                        <p className="text-[12px] text-[#64748B] dark:text-slate-300 mt-0.5">
                          {job.openings} {job.openings === 1 ? 'opening' : 'openings'} · {job.experienceMin}–{job.experienceMax} yrs
                        </p>
                      </td>

                      <td className="px-4 py-4 align-top text-[12px] text-[#64748B] dark:text-slate-300">
                        <p className="font-semibold text-[#1E3A8A] dark:text-blue-200">
                          {enabledRounds.length} rounds
                        </p>
                        <p className="mt-0.5">AI Cutoff: {job.shortlistCutoff || 60}%</p>
                      </td>

                      <td className="px-4 py-4 align-top">
                        <Link
                          to={`/jobs/${job.id}`}
                          className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#2563EB] dark:text-blue-300 hover:underline"
                        >
                          <i className="bi bi-people" aria-hidden="true" />
                          <span>{job.applicantCount || 0}</span>
                        </Link>
                      </td>

                      <td className="px-4 py-4 align-top">
                        <Badge status={job.status} dot>
                          {job.status}
                        </Badge>
                      </td>

                      <td className="px-5 py-4 align-top">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link to={`/jobs/${job.id}`} title="View Job Details">
                            <Button size="sm" variant="secondary" icon="bi-eye" />
                          </Link>
                          {canCreateOrEdit && (
                            <Link to={`/jobs/${job.id}/edit`} title="Edit Job">
                              <Button size="sm" variant="secondary" icon="bi-pencil" />
                            </Link>
                          )}
                          {job.status === 'Draft' && canCreateOrEdit && (
                            <Button
                              size="sm"
                              variant="primary"
                              onClick={() => setActionTarget({ type: 'submit', job })}
                            >
                              Submit
                            </Button>
                          )}
                          {job.status === 'Pending Approval' && canApprove && (
                            <Link to="/jobs/approvals">
                              <Button size="sm" variant="primary" icon="bi-check2-circle">
                                Review
                              </Button>
                            </Link>
                          )}
                          {job.status === 'Open' && canCreateOrEdit && (
                            <Button
                              size="sm"
                              variant="ghost"
                              title="Put On Hold"
                              icon="bi-pause-circle"
                              onClick={() => setActionTarget({ type: 'hold', job })}
                            />
                          )}
                          {job.status === 'On Hold' && canCreateOrEdit && (
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => setActionTarget({ type: 'reopen', job })}
                            >
                              Reopen
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Responsive Cards */}
          <div className="md:hidden divide-y divide-[#E2E8F0] dark:divide-[#1E40AF]">
            {paginatedJobs.map((job) => (
              <div key={job.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-mono font-semibold text-[#2563EB]">
                      {job.code}
                    </span>
                    <Link
                      to={`/jobs/${job.id}`}
                      className="block text-[15px] font-bold text-[#1E3A8A] dark:text-white"
                    >
                      {job.title}
                    </Link>
                  </div>
                  <Badge status={job.status} dot>
                    {job.status}
                  </Badge>
                </div>

                <div className="flex flex-wrap gap-3 text-[12px] text-[#64748B] dark:text-slate-300">
                  <span>{job.department}</span>
                  <span>·</span>
                  <span>
                    {job.location} ({job.workMode})
                  </span>
                  <span>·</span>
                  <span className="font-semibold text-[#0F172A] dark:text-white">
                    {formatCtcRange(job.salaryMin, job.salaryMax)}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <span className="text-[12px] font-semibold text-[#2563EB]">
                    {job.applicantCount || 0} {(job.applicantCount || 0) === 1 ? 'applicant' : 'applicants'}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <Link to={`/jobs/${job.id}`}>
                      <Button size="sm" variant="secondary">
                        Details
                      </Button>
                    </Link>
                    {canCreateOrEdit && (
                      <Link to={`/jobs/${job.id}/edit`}>
                        <Button size="sm" variant="secondary">
                          Edit
                        </Button>
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="px-5 pb-4">
            <Pagination
              currentPage={safePage}
              totalPages={totalPages}
              totalItems={filteredJobs.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
            />
          </div>
        </Card>
      )}

      <ConfirmDialog
        isOpen={Boolean(actionTarget)}
        onClose={() => setActionTarget(null)}
        onConfirm={handleConfirmAction}
        loading={actionLoading}
        title={
          actionTarget?.type === 'submit'
            ? 'Submit Job for Approval'
            : actionTarget?.type === 'hold'
              ? 'Put Job On Hold'
              : actionTarget?.type === 'reopen'
                ? 'Reopen Job Posting'
                : 'Close Job Requisition'
        }
        message={
          actionTarget?.type === 'submit'
            ? `Submit ${actionTarget?.job?.code} (${actionTarget?.job?.title}) to HR Manager for approval?`
            : actionTarget?.type === 'hold'
              ? `Temporarily pause applications for ${actionTarget?.job?.title}?`
              : `Reopen ${actionTarget?.job?.title} so candidates can apply again?`
        }
        confirmLabel={
          actionTarget?.type === 'submit'
            ? 'Submit for Approval'
            : actionTarget?.type === 'hold'
              ? 'Put On Hold'
              : 'Confirm'
        }
      />
    </div>
  )
}
