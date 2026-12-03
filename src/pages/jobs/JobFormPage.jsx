import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  LoadingSpinner,
  PageHeader,
  SelectInput,
  SkillTagInput,
  TextAreaInput,
  TextInput,
} from '../../components/common'
import { useAuth } from '../../hooks/useAuth'
import { usePermissions } from '../../hooks/usePermissions'
import { formatRupeesLakh, jobsApi } from '../../services/jobsService'
import {
  DEFAULT_JOB_ROUNDS,
  DEFAULT_SCREENING_WEIGHTS,
  JOB_DEPARTMENTS,
  SKILL_SUGGESTIONS,
} from '../../services/m2DemoData'

function buildInitialForm() {
  return {
    title: '',
    department: 'Engineering',
    employmentType: 'Full-Time',
    workMode: 'Hybrid',
    location: 'Bengaluru',
    isAgencyJob: false,
    clientName: '',
    openings: 1,
    experienceMin: 2,
    experienceMax: 5,
    qualification: 'B.E. / B.Tech or equivalent',
    salaryMin: 1200000,
    salaryMax: 1800000,
    description: '',
    responsibilities: '',
    skills: ['React 18', 'REST APIs'],
    rounds: DEFAULT_JOB_ROUNDS.map((r) => ({ ...r })),
    screeningWeights: { ...DEFAULT_SCREENING_WEIGHTS },
    shortlistCutoff: 60,
    reviewCutoff: 40,
    blindMode: false,
    portalFeeds: {
      careerPage: true,
      naukri: true,
      linkedin: true,
      indeed: false,
      whatsapp: true,
    },
    approvalNote: '',
  }
}

export default function JobFormPage() {
  const { jobId } = useParams()
  const isEditing = Boolean(jobId)
  const navigate = useNavigate()
  const { user } = useAuth()
  const { canAccessM1Module } = usePermissions()
  const canApproveDirectly = canAccessM1Module('jobs_approval')

  const [form, setForm] = useState(buildInitialForm)
  const [loading, setLoading] = useState(isEditing)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})
  const [apiError, setApiError] = useState('')

  useEffect(() => {
    if (!isEditing) return undefined
    let active = true
    jobsApi
      .getById(jobId)
      .then((job) => {
        if (!active) return
        setForm({
          title: job.title || '',
          department: job.department || 'Engineering',
          employmentType: job.employmentType || 'Full-Time',
          workMode: job.workMode || 'Hybrid',
          location: job.location || '',
          isAgencyJob: Boolean(job.isAgencyJob),
          clientName: job.clientName || '',
          openings: job.openings ?? 1,
          experienceMin: job.experienceMin ?? 0,
          experienceMax: job.experienceMax ?? 5,
          qualification: job.qualification || '',
          salaryMin: job.salaryMin ?? 0,
          salaryMax: job.salaryMax ?? 0,
          description: job.description || '',
          responsibilities: job.responsibilities || '',
          skills: Array.isArray(job.skills) ? job.skills : [],
          rounds:
            Array.isArray(job.rounds) && job.rounds.length > 0
              ? job.rounds.map((r) => ({ ...r }))
              : DEFAULT_JOB_ROUNDS.map((r) => ({ ...r })),
          screeningWeights: job.screeningWeights || { ...DEFAULT_SCREENING_WEIGHTS },
          shortlistCutoff: job.shortlistCutoff ?? 60,
          reviewCutoff: job.reviewCutoff ?? 40,
          blindMode: Boolean(job.blindMode),
          portalFeeds: job.portalFeeds || {
            careerPage: true,
            naukri: true,
            linkedin: true,
            indeed: false,
            whatsapp: true,
          },
          approvalNote: '',
        })
      })
      .catch((err) => {
        if (active) setApiError(err.message || 'Unable to load job for editing.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [isEditing, jobId])

  const weightTotal = useMemo(() => {
    return Object.values(form.screeningWeights).reduce((acc, v) => acc + (Number(v) || 0), 0)
  }, [form.screeningWeights])

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const updateRound = (roundKey, patch) => {
    setForm((prev) => ({
      ...prev,
      rounds: prev.rounds.map((r) => (r.key === roundKey ? { ...r, ...patch } : r)),
    }))
  }

  const updateWeight = (weightKey, value) => {
    const parsed = Math.max(0, Math.min(100, Number(value) || 0))
    setForm((prev) => ({
      ...prev,
      screeningWeights: {
        ...prev.screeningWeights,
        [weightKey]: parsed,
      },
    }))
  }

  const validate = () => {
    const next = {}
    if (!form.title.trim()) next.title = 'Job title is required.'
    if (!form.location.trim()) next.location = 'Location is required.'
    if (form.isAgencyJob && !form.clientName.trim()) {
      next.clientName = 'Client name is required for agency jobs.'
    }
    if (Number(form.openings) < 1) next.openings = 'Openings must be at least 1.'
    if (Number(form.experienceMax) < Number(form.experienceMin)) {
      next.experienceMax = 'Max experience cannot be less than min experience.'
    }
    if (Number(form.salaryMin) <= 0) {
      next.salaryMin = 'Minimum annual CTC (₹/year) is required.'
    }
    if (Number(form.salaryMax) < Number(form.salaryMin)) {
      next.salaryMax = 'Maximum CTC must be greater than or equal to minimum CTC.'
    }
    if (!form.description.trim()) next.description = 'Job description is required.'
    if (form.skills.length === 0) next.skills = 'Add at least one required skill.'
    if (form.rounds.every((r) => !r.enabled)) {
      next.rounds = 'Enable at least one hiring round.'
    }
    if (weightTotal !== 100) {
      next.weights = `AI screening weights must total 100% (currently ${weightTotal}%).`
    }
    if (Number(form.reviewCutoff) >= Number(form.shortlistCutoff)) {
      next.shortlistCutoff = 'Shortlist cutoff must be greater than recruiter review cutoff.'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSave = async (targetStatus) => {
    setApiError('')
    if (!validate()) return

    setSaving(true)
    try {
      const payload = {
        ...form,
        openings: Number(form.openings),
        experienceMin: Number(form.experienceMin),
        experienceMax: Number(form.experienceMax),
        salaryMin: Number(form.salaryMin),
        salaryMax: Number(form.salaryMax),
        shortlistCutoff: Number(form.shortlistCutoff),
        reviewCutoff: Number(form.reviewCutoff),
        status: targetStatus,
      }

      if (isEditing) {
        const updated = await jobsApi.update(jobId, payload, user)
        navigate(`/jobs/${updated.id}`, { replace: true })
      } else {
        const created = await jobsApi.create(payload, user)
        navigate(`/jobs/${created.id}`, { replace: true })
      }
    } catch (err) {
      setApiError(err.message || 'Unable to save job requisition.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <LoadingSpinner label="Loading job requisition..." fullHeight />
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={isEditing ? 'Edit Job Requisition' : 'Create Job Requisition'}
        description="Configure job details, required skills, CTC in rupees/year, assessment rounds, pass marks, and AI screening rules."
        badge={<Badge variant="indigo">{isEditing ? 'Edit Mode' : 'New Requisition'}</Badge>}
        actions={
          <Link to="/jobs">
            <Button variant="secondary" icon="bi-arrow-left">
              Back to Jobs
            </Button>
          </Link>
        }
      />

      {apiError && (
        <AlertBanner variant="error" message={apiError} onDismiss={() => setApiError('')} />
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-6">
          {/* 1. Basic Role Information */}
          <Card>
            <CardHeader
              title="1. Role &amp; Hiring Details"
              subtitle="Job title, department, work mode, openings, and agency client mapping"
            />
            <CardBody className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <TextInput
                  label="Job Title"
                  required
                  value={form.title}
                  onChange={(e) => updateField('title', e.target.value)}
                  placeholder="e.g., Senior React Frontend Engineer"
                  error={errors.title}
                  containerClassName="sm:col-span-2"
                />

                <SelectInput
                  label="Department"
                  required
                  value={form.department}
                  onChange={(e) => updateField('department', e.target.value)}
                  options={JOB_DEPARTMENTS}
                />

                <SelectInput
                  label="Employment Type"
                  required
                  value={form.employmentType}
                  onChange={(e) => updateField('employmentType', e.target.value)}
                  options={['Full-Time', 'Contract', 'Part-Time', 'Internship']}
                />

                <SelectInput
                  label="Work Mode"
                  required
                  value={form.workMode}
                  onChange={(e) => updateField('workMode', e.target.value)}
                  options={['Hybrid', 'Remote', 'On-Site']}
                />

                <TextInput
                  label="Location"
                  required
                  icon="bi-geo-alt"
                  value={form.location}
                  onChange={(e) => updateField('location', e.target.value)}
                  placeholder="e.g., Bengaluru / Remote · India"
                  error={errors.location}
                />

                <TextInput
                  label="Number of Openings"
                  required
                  type="number"
                  min={1}
                  max={100}
                  value={form.openings}
                  onChange={(e) => updateField('openings', e.target.value)}
                  error={errors.openings}
                />

                <TextInput
                  label="Qualification"
                  value={form.qualification}
                  onChange={(e) => updateField('qualification', e.target.value)}
                  placeholder="e.g., B.E. / B.Tech / MCA"
                />

                <TextInput
                  label="Min Experience (Years)"
                  type="number"
                  min={0}
                  max={30}
                  value={form.experienceMin}
                  onChange={(e) => updateField('experienceMin', e.target.value)}
                />

                <TextInput
                  label="Max Experience (Years)"
                  type="number"
                  min={0}
                  max={35}
                  value={form.experienceMax}
                  onChange={(e) => updateField('experienceMax', e.target.value)}
                  error={errors.experienceMax}
                />
              </div>

              {/* Agency Client Toggle */}
              <div className="rounded-[12px] border border-[#DBEAFE] dark:border-[#1E40AF] bg-[#EFF6FF]/60 dark:bg-[#0B1733] p-4 space-y-3">
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <div>
                    <p className="text-[14px] font-semibold text-[#1E3A8A] dark:text-white">
                      Agency Client Requisition
                    </p>
                    <p className="text-[12px] text-[#64748B] dark:text-slate-300">
                      Enable if hiring on behalf of an external client (unlocks Client Portal review).
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={form.isAgencyJob}
                    onChange={(e) => {
                      const checked = e.target.checked
                      updateField('isAgencyJob', checked)
                      updateRound('client_review', { enabled: checked })
                    }}
                    className="h-4 w-4 rounded border-[#2563EB] text-[#2563EB] focus:ring-[#2563EB]"
                  />
                </label>

                {form.isAgencyJob && (
                  <TextInput
                    label="Client Company Name"
                    required
                    value={form.clientName}
                    onChange={(e) => updateField('clientName', e.target.value)}
                    placeholder="e.g., TechCorp India"
                    error={errors.clientName}
                  />
                )}
              </div>
            </CardBody>
          </Card>

          {/* 2. Compensation & Description */}
          <Card>
            <CardHeader
              title="2. Compensation (CTC in ₹/year) &amp; Skills"
              subtitle="All salary ranges are stored in Indian Rupees per year per CRM standard"
            />
            <CardBody className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <TextInput
                  label="Minimum Annual CTC (INR)"
                  required
                  type="number"
                  min={100000}
                  step={50000}
                  prefixText="₹"
                  suffixText="/ yr"
                  value={form.salaryMin}
                  onChange={(e) => updateField('salaryMin', e.target.value)}
                  helperText={`Display: ${formatRupeesLakh(form.salaryMin)} per annum`}
                  error={errors.salaryMin}
                />
                <TextInput
                  label="Maximum Annual CTC (INR)"
                  required
                  type="number"
                  min={100000}
                  step={50000}
                  prefixText="₹"
                  suffixText="/ yr"
                  value={form.salaryMax}
                  onChange={(e) => updateField('salaryMax', e.target.value)}
                  helperText={`Display: ${formatRupeesLakh(form.salaryMax)} per annum`}
                  error={errors.salaryMax}
                />
              </div>

              <SkillTagInput
                label="Required Skills"
                required
                skills={form.skills}
                onChange={(next) => updateField('skills', next)}
                suggestions={SKILL_SUGGESTIONS}
                error={errors.skills}
              />

              <TextAreaInput
                label="Job Description"
                required
                rows={4}
                maxLength={2500}
                value={form.description}
                onChange={(e) => updateField('description', e.target.value)}
                placeholder="Describe the role, tech stack, team context, and impact..."
                error={errors.description}
              />

              <TextAreaInput
                label="Key Responsibilities"
                rows={3}
                maxLength={1500}
                value={form.responsibilities}
                onChange={(e) => updateField('responsibilities', e.target.value)}
                placeholder="List day-to-day deliverables and ownership..."
              />
            </CardBody>
          </Card>

          {/* 3. Rounds & Pass Marks */}
          <Card>
            <CardHeader
              title="3. Hiring Rounds &amp; Pass Marks"
              subtitle="Configure which assessment rounds apply and the minimum pass mark (%) for each stage"
              actions={
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => updateField('rounds', DEFAULT_JOB_ROUNDS.map((r) => ({ ...r })))}
                >
                  Reset Defaults
                </Button>
              }
            />
            <CardBody className="space-y-3">
              {errors.rounds && <AlertBanner variant="error" message={errors.rounds} />}

              {form.rounds.map((round, index) => (
                <div
                  key={round.key}
                  className={`rounded-[12px] border p-4 transition-colors ${
                    round.enabled
                      ? 'border-[#DBEAFE] dark:border-[#1E40AF] bg-white dark:bg-[#0B1733]'
                      : 'border-[#E2E8F0] dark:border-[#1E40AF]/50 bg-[#F5F8FF]/60 dark:bg-[#0B1733]/40 opacity-75'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <label className="flex items-start gap-3 cursor-pointer flex-1">
                      <input
                        type="checkbox"
                        checked={round.enabled}
                        onChange={(e) => updateRound(round.key, { enabled: e.target.checked })}
                        className="mt-1 h-4 w-4 rounded border-[#2563EB] text-[#2563EB]"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB] dark:text-blue-300">
                            Stage {index + 1}
                          </span>
                          <p className="text-[14px] font-bold text-[#1E3A8A] dark:text-white">
                            {round.name}
                          </p>
                        </div>
                        <p className="text-[12px] text-[#64748B] dark:text-slate-300 mt-0.5">
                          {round.description}
                        </p>
                      </div>
                    </label>

                    {round.enabled && (
                      <div className="flex items-center gap-3 shrink-0 pl-7 sm:pl-0">
                        <div className="w-28">
                          <label className="block text-[11px] font-semibold text-[#64748B] dark:text-slate-400 mb-1">
                            Pass Mark %
                          </label>
                          <input
                            type="number"
                            min={10}
                            max={100}
                            value={round.passMark}
                            onChange={(e) =>
                              updateRound(round.key, {
                                passMark: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                              })
                            }
                            className="crm-input min-h-[34px] py-1 px-2.5 text-[13px]"
                          />
                        </div>
                        {round.key !== 'client_review' && (
                          <div className="w-24">
                            <label className="block text-[11px] font-semibold text-[#64748B] dark:text-slate-400 mb-1">
                              Mins
                            </label>
                            <input
                              type="number"
                              min={5}
                              max={240}
                              value={round.durationMinutes}
                              onChange={(e) =>
                                updateRound(round.key, {
                                  durationMinutes: Math.max(0, Number(e.target.value) || 0),
                                })
                              }
                              className="crm-input min-h-[34px] py-1 px-2.5 text-[13px]"
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </CardBody>
          </Card>
        </div>

        {/* Right Column: AI Screening Rules, Channels, Submit Actions */}
        <div className="space-y-6">
          <Card>
            <CardHeader
              title="AI Screening &amp; Cutoffs"
              subtitle="Per-job AI match score weights (must total 100%)"
            />
            <CardBody className="space-y-4">
              {errors.weights && <AlertBanner variant="error" message={errors.weights} />}

              <div className="space-y-3">
                {[
                  { key: 'skills', label: 'Matched Skills' },
                  { key: 'experience', label: 'Experience Match' },
                  { key: 'projects', label: 'Projects & Depth' },
                  { key: 'qualification', label: 'Qualification' },
                  { key: 'other', label: 'Other Requirements' },
                ].map((item) => (
                  <div key={item.key} className="flex items-center justify-between gap-3">
                    <span className="text-[13px] font-medium text-[#0F172A] dark:text-slate-200">
                      {item.label}
                    </span>
                    <div className="flex items-center gap-1.5 w-24">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={form.screeningWeights[item.key]}
                        onChange={(e) => updateWeight(item.key, e.target.value)}
                        className="crm-input min-h-[34px] py-1 px-2.5 text-right text-[13px]"
                      />
                      <span className="text-[12px] font-semibold text-[#64748B]">%</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between rounded-[10px] bg-[#EFF6FF] dark:bg-[#0B1733] border border-[#DBEAFE] dark:border-[#1E40AF] px-3 py-2 text-[12px] font-bold">
                <span className="text-[#1E3A8A] dark:text-blue-200">Total Weight</span>
                <span className={weightTotal === 100 ? 'text-[#15803D]' : 'text-[#B91C1C]'}>
                  {weightTotal}% / 100%
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <TextInput
                  label="Shortlist Cutoff %"
                  type="number"
                  min={10}
                  max={100}
                  value={form.shortlistCutoff}
                  onChange={(e) => updateField('shortlistCutoff', e.target.value)}
                  error={errors.shortlistCutoff}
                />
                <TextInput
                  label="Review Cutoff %"
                  type="number"
                  min={0}
                  max={99}
                  value={form.reviewCutoff}
                  onChange={(e) => updateField('reviewCutoff', e.target.value)}
                />
              </div>

              <label className="flex items-start gap-3 rounded-[10px] border border-[#DBEAFE] dark:border-[#1E40AF] p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.blindMode}
                  onChange={(e) => updateField('blindMode', e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-[#2563EB] text-[#2563EB]"
                />
                <div>
                  <p className="text-[13px] font-bold text-[#1E3A8A] dark:text-white">
                    Enable Blind Screening Mode
                  </p>
                  <p className="text-[11px] text-[#64748B] dark:text-slate-300 mt-0.5">
                    Hides name, photo, gender, age, and college until the candidate is shortlisted.
                  </p>
                </div>
              </label>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Publishing Channels"
              subtitle="Where this job goes live once approved"
            />
            <CardBody className="space-y-2.5">
              {[
                { key: 'careerPage', label: 'Public Career Page', icon: 'bi-globe' },
                { key: 'naukri', label: 'Naukri Job Feed', icon: 'bi-rss' },
                { key: 'linkedin', label: 'LinkedIn Job Feed', icon: 'bi-linkedin' },
                { key: 'indeed', label: 'Indeed Job Feed', icon: 'bi-search' },
                { key: 'whatsapp', label: 'WhatsApp Chatbot Apply', icon: 'bi-whatsapp' },
              ].map((ch) => (
                <label
                  key={ch.key}
                  className="flex items-center justify-between rounded-[10px] border border-[#E2E8F0] dark:border-[#1E40AF] px-3 py-2 cursor-pointer hover:bg-[#EFF6FF]/60 dark:hover:bg-[#1E3A8A]/40"
                >
                  <span className="flex items-center gap-2.5 text-[13px] font-semibold text-[#0F172A] dark:text-slate-200">
                    <i className={`bi ${ch.icon} text-[#2563EB]`} aria-hidden="true" />
                    {ch.label}
                  </span>
                  <input
                    type="checkbox"
                    checked={Boolean(form.portalFeeds[ch.key])}
                    onChange={(e) =>
                      updateField('portalFeeds', {
                        ...form.portalFeeds,
                        [ch.key]: e.target.checked,
                      })
                    }
                    className="h-4 w-4 rounded border-[#2563EB] text-[#2563EB]"
                  />
                </label>
              ))}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Save &amp; Submit" />
            <CardBody className="space-y-3">
              <TextAreaInput
                label="Submission / Edit Note"
                rows={2}
                value={form.approvalNote}
                onChange={(e) => updateField('approvalNote', e.target.value)}
                placeholder="Optional note for HR Manager approval trail..."
              />

              <div className="space-y-2 pt-1">
                <Button
                  variant="primary"
                  size="lg"
                  icon="bi-send-check"
                  loading={saving}
                  onClick={() => handleSave('Pending Approval')}
                  className="w-full"
                >
                  Submit for HR Approval
                </Button>

                {canApproveDirectly && (
                  <Button
                    variant="secondary"
                    size="md"
                    icon="bi-broadcast"
                    loading={saving}
                    onClick={() => handleSave('Open')}
                    className="w-full"
                  >
                    Approve &amp; Publish Immediately
                  </Button>
                )}

                <Button
                  variant="ghost"
                  size="md"
                  icon="bi-save"
                  loading={saving}
                  onClick={() => handleSave('Draft')}
                  className="w-full"
                >
                  Save as Draft
                </Button>
              </div>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  )
}
