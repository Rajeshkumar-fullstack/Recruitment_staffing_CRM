import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  LoadingSpinner,
  Modal,
  PageHeader,
  TextAreaInput,
} from '../../components/common'
import { useAuth } from '../../hooks/useAuth'
import { formatCtcRange, jobsApi } from '../../services/jobsService'

export default function JobApprovalsPage() {
  const { user } = useAuth()
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const [reviewModal, setReviewModal] = useState(null) // { mode: 'approve' | 'reject', job }
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const loadJobs = () => {
    setLoading(true)
    jobsApi
      .list()
      .then((list) => {
        setJobs(Array.isArray(list) ? list : [])
        setError('')
      })
      .catch((err) => setError(err.message || 'Failed to load approval queue.'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadJobs()
  }, [])

  const pendingJobs = useMemo(
    () => jobs.filter((j) => j.status === 'Pending Approval'),
    [jobs]
  )
  const recentlyApproved = useMemo(
    () => jobs.filter((j) => j.status === 'Open'),
    [jobs]
  )

  const openModal = (mode, job) => {
    setReviewModal({ mode, job })
    setReason(
      mode === 'approve'
        ? 'Verified CTC band, skills, rounds, and pass marks. Approved for publishing.'
        : ''
    )
    setReasonError('')
  }

  const handleDecision = async () => {
    if (!reviewModal) return
    if (reviewModal.mode === 'reject' && !reason.trim()) {
      setReasonError('Please provide a written reason when returning a job to Draft.')
      return
    }

    setSubmitting(true)
    try {
      if (reviewModal.mode === 'approve') {
        await jobsApi.approve(reviewModal.job.id, { reason, actor: user })
        setSuccessMessage(
          `${reviewModal.job.code} (${reviewModal.job.title}) approved and published to active channels.`
        )
      } else {
        await jobsApi.rejectApproval(reviewModal.job.id, { reason, actor: user })
        setSuccessMessage(
          `${reviewModal.job.code} returned to Draft with feedback for ${reviewModal.job.recruiterName}.`
        )
      }
      setReviewModal(null)
      loadJobs()
    } catch (err) {
      setError(err.message || 'Unable to save approval decision.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <LoadingSpinner label="Loading job approval queue..." fullHeight />
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Job Approvals"
        description="HR Manager and Admin review queue before requisitions go live on the public career page and job feeds."
        badge={<Badge variant="warning" dot>{pendingJobs.length} Pending</Badge>}
        actions={
          <Link to="/jobs">
            <Button variant="secondary" icon="bi-briefcase">
              All Jobs
            </Button>
          </Link>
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

      {/* Pending Queue */}
      <div className="space-y-4">
        <h2 className="crm-section-heading">Pending Approval Queue</h2>

        {pendingJobs.length === 0 ? (
          <EmptyState
            icon="bi-check2-all"
            title="All caught up!"
            description="There are no job requisitions waiting for approval right now."
            action={
              <Link to="/jobs">
                <Button variant="secondary">View All Jobs</Button>
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
            {pendingJobs.map((job, idx) => {
              const enabledRounds = (job.rounds || []).filter((r) => r.enabled)
              return (
                <Card key={job.id} staggerIndex={idx} className="flex flex-col h-full">
                  <CardHeader
                    title={`${job.code} · ${job.title}`}
                    subtitle={`Submitted by ${job.recruiterName} · ${job.department} · ${job.location} (${job.workMode})`}
                    action={
                      <Badge status="Pending Approval" dot>
                        Pending Approval
                      </Badge>
                    }
                  />
                  <CardBody className="flex-1 flex flex-col gap-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-[12px] bg-[#F5F8FF] border border-[#DBEAFE] p-3 text-[12px]">
                      <div className="min-w-0">
                        <p className="crm-caption">Annual CTC</p>
                        <p className="font-bold text-[#0F172A] mt-0.5 truncate">
                          {formatCtcRange(job.salaryMin, job.salaryMax)}
                        </p>
                      </div>
                      <div className="min-w-0">
                        <p className="crm-caption">Openings &amp; Exp</p>
                        <p className="font-bold text-[#0F172A] mt-0.5 truncate">
                          {job.openings} pos · {job.experienceMin}–{job.experienceMax} yrs
                        </p>
                      </div>
                      <div className="min-w-0">
                        <p className="crm-caption">AI Cutoff / Blind</p>
                        <p className="font-bold text-[#0F172A] mt-0.5 truncate">
                          {job.shortlistCutoff}% · {job.blindMode ? 'Blind ON' : 'Blind OFF'}
                        </p>
                      </div>
                    </div>

                    <div>
                      <p className="text-[12px] font-semibold text-[#64748B] mb-1.5">
                        Required Skills
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {(job.skills || []).map((s) => (
                          <span
                            key={s}
                            className="rounded-[8px] border border-[#DBEAFE] bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#1E3A8A]"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="text-[12px] font-semibold text-[#64748B] mb-1.5">
                        Configured Rounds &amp; Pass Marks
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {enabledRounds.map((r) => (
                          <span
                            key={r.key}
                            className="rounded-[8px] border border-[#E2E8F0] px-2.5 py-1 text-[11px] font-semibold text-[#0F172A]"
                          >
                            {r.name}: <span className="text-[#2563EB]">{r.passMark}%</span>
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-auto pt-3 border-t border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <Link to={`/jobs/${job.id}`} className="self-start sm:self-auto">
                        <Button size="sm" variant="ghost" icon="bi-eye">
                          Full Specification
                        </Button>
                      </Link>
                      <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                        <Button
                          size="sm"
                          variant="secondary"
                          icon="bi-arrow-return-left"
                          onClick={() => openModal('reject', job)}
                        >
                          Request Changes
                        </Button>
                        <Button
                          size="sm"
                          variant="primary"
                          icon="bi-check2-circle"
                          onClick={() => openModal('approve', job)}
                        >
                          Approve &amp; Publish
                        </Button>
                      </div>
                    </div>
                  </CardBody>
                </Card>
              )
            })}
          </div>
        )}
      </div>

      {/* Recently Published */}
      <Card>
        <CardHeader
          title="Published Open Requisitions"
          subtitle="Approved jobs currently live across career page and portal feeds"
        />
        <CardBody className="divide-y divide-[#E2E8F0] dark:divide-[#1E40AF] p-0">
          {recentlyApproved.map((job) => {
            const latestApproval = (job.approvalHistory || []).slice(-1)[0]
            return (
              <div
                key={job.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-mono font-semibold text-[#2563EB]">
                      {job.code}
                    </span>
                    <Link
                      to={`/jobs/${job.id}`}
                      className="text-[14px] font-bold text-[#1E3A8A] dark:text-white hover:underline"
                    >
                      {job.title}
                    </Link>
                    <Badge status="Open" dot>
                      Open
                    </Badge>
                  </div>
                  {latestApproval && (
                    <p className="text-[12px] text-[#64748B] dark:text-slate-300 mt-1">
                      {latestApproval.action} by {latestApproval.actor} ({latestApproval.timestamp}) —{' '}
                      {latestApproval.reason}
                    </p>
                  )}
                </div>
                <div className="flex gap-2 shrink-0">
                  <Link to={`/careers/${job.id}`} target="_blank" rel="noreferrer">
                    <Button size="sm" variant="secondary" icon="bi-box-arrow-up-right">
                      Career View
                    </Button>
                  </Link>
                </div>
              </div>
            )
          })}
        </CardBody>
      </Card>

      <Modal
        isOpen={Boolean(reviewModal)}
        onClose={() => setReviewModal(null)}
        title={
          reviewModal?.mode === 'approve'
            ? `Approve & Publish ${reviewModal?.job?.code}`
            : `Return ${reviewModal?.job?.code} to Draft`
        }
        subtitle={reviewModal?.job?.title}
        footer={
          <>
            <Button variant="secondary" onClick={() => setReviewModal(null)}>
              Cancel
            </Button>
            <Button
              variant={reviewModal?.mode === 'approve' ? 'primary' : 'danger'}
              loading={submitting}
              onClick={handleDecision}
            >
              {reviewModal?.mode === 'approve' ? 'Approve & Publish' : 'Return to Draft'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-[14px] text-[#0F172A] dark:text-slate-200">
            {reviewModal?.mode === 'approve'
              ? 'Approving this requisition publishes it to the enabled career page and job feeds immediately.'
              : 'Returning this job to Draft requires a written reason so the recruiter knows what to update.'}
          </p>
          <TextAreaInput
            label={reviewModal?.mode === 'approve' ? 'Approval Note' : 'Reason for Changes'}
            required={reviewModal?.mode === 'reject'}
            rows={3}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value)
              setReasonError('')
            }}
            placeholder={
              reviewModal?.mode === 'approve'
                ? 'Optional approval remarks...'
                : 'e.g., Update Round 2 pass mark to 60% and clarify Bengaluru hybrid days.'
            }
            error={reasonError}
          />
        </div>
      </Modal>
    </div>
  )
}
