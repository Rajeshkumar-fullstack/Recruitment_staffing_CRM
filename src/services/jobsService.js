import apiClient, { getApiErrorMessage } from './apiClient'
import { isDemoAuthMode, isWebAuthnSupported } from './authService'
import { normalizeIndianMobile } from '../utils/validation'
import { DEMO_APPLICATIONS, DEMO_BULK_BATCHES, DEMO_JOBS } from './m2DemoData'

/**
 * DRF-ready M2 (Jobs & Applications) service layer.
 * Section 3B compliance:
 * - React never connects to Supabase directly; calls Django REST APIs only.
 * - All uploads pass through Django file_service (/jobs/{id}/bulk-cv-upload/, /applications/).
 * - All queries carry company_id isolation enforced by Django.
 */
const M2_ENDPOINTS = {
  jobs: import.meta.env.VITE_M2_JOBS_ENDPOINT || '/jobs/',
  publicJobs: import.meta.env.VITE_M2_PUBLIC_JOBS_ENDPOINT || '/careers/jobs/',
  applications: import.meta.env.VITE_M2_APPLICATIONS_ENDPOINT || '/applications/',
  bulkUpload: import.meta.env.VITE_M2_BULK_UPLOAD_ENDPOINT || '/applications/bulk-cv-upload/',
  passkeyRegisterOptions:
    import.meta.env.VITE_AUTH_PASSKEY_REGISTER_OPTIONS_ENDPOINT ||
    '/auth/passkey/register/options/',
  passkeyRegisterVerify:
    import.meta.env.VITE_AUTH_PASSKEY_REGISTER_VERIFY_ENDPOINT ||
    '/auth/passkey/register/verify/',
}

const clone = (value) => JSON.parse(JSON.stringify(value))
const wait = (ms = 220) => new Promise((resolve) => setTimeout(resolve, ms))

const demoM2State = {
  jobs: clone(DEMO_JOBS),
  applications: clone(DEMO_APPLICATIONS),
  bulkBatches: clone(DEMO_BULK_BATCHES),
}

async function runRequest(fn, fallbackMessage) {
  try {
    return await fn()
  } catch (error) {
    throw new Error(getApiErrorMessage(error, fallbackMessage))
  }
}

export function formatRupeesLakh(amountInRupees) {
  const num = Number(amountInRupees) || 0
  if (num >= 10000000) {
    return `₹${(num / 10000000).toFixed(2).replace(/\.00$/, '')} Cr`
  }
  if (num >= 100000) {
    return `₹${(num / 100000).toFixed(1).replace(/\.0$/, '')}L`
  }
  return `₹${num.toLocaleString('en-IN')}`
}

export function formatCtcRange(salaryMin, salaryMax) {
  if (!salaryMin && !salaryMax) return 'Not Disclosed'
  if (salaryMin && salaryMax) {
    return `${formatRupeesLakh(salaryMin)} – ${formatRupeesLakh(salaryMax)} / yr`
  }
  return `${formatRupeesLakh(salaryMin || salaryMax)} / yr`
}

export const jobsApi = {
  async list() {
    if (isDemoAuthMode()) {
      await wait()
      return clone(demoM2State.jobs)
    }
    return runRequest(async () => {
      const { data } = await apiClient.get(M2_ENDPOINTS.jobs)
      return data.results || data
    }, 'Failed to load jobs.')
  },

  async listPublic() {
    if (isDemoAuthMode()) {
      await wait(160)
      return clone(
        demoM2State.jobs.filter((job) => job.status === 'Open' && job.portalFeeds?.careerPage !== false)
      )
    }
    return runRequest(async () => {
      const { data } = await apiClient.get(M2_ENDPOINTS.publicJobs)
      return data.results || data
    }, 'Failed to load open roles.')
  },

  async getById(id) {
    if (isDemoAuthMode()) {
      await wait(140)
      const found = demoM2State.jobs.find(
        (j) => j.id === id || j.code.toLowerCase() === String(id || '').toLowerCase()
      )
      if (!found) throw new Error('Job requisition not found.')
      return clone(found)
    }
    return runRequest(async () => {
      const { data } = await apiClient.get(`${M2_ENDPOINTS.jobs}${id}/`)
      return data
    }, 'Failed to load job details.')
  },

  async getPublicById(id) {
    if (isDemoAuthMode()) {
      await wait(140)
      const found = demoM2State.jobs.find(
        (j) =>
          (j.id === id || j.code.toLowerCase() === String(id || '').toLowerCase()) &&
          j.status === 'Open'
      )
      if (!found) throw new Error('This job posting is closed or unavailable.')
      return clone(found)
    }
    return runRequest(async () => {
      const { data } = await apiClient.get(`${M2_ENDPOINTS.publicJobs}${id}/`)
      return data
    }, 'Failed to load job posting.')
  },

  async create(payload, actor = { name: 'Rajesh Kumar', roleName: 'Recruiter' }) {
    if (isDemoAuthMode()) {
      await wait()
      const nextNum = 101 + demoM2State.jobs.length
      const today = new Date().toISOString().slice(0, 10)
      const nowTime = new Date().toISOString().slice(0, 16).replace('T', ' ')
      const status = payload.status || 'Draft'

      const created = {
        ...payload,
        id: `job-${Date.now()}`,
        code: `JOB-${nextNum}`,
        companyId: 'CMP-001',
        closedReason: '',
        recruiterName: actor.name || 'Rajesh Kumar',
        createdBy: actor.name || 'Rajesh Kumar',
        createdAt: today,
        updatedAt: today,
        applicantCount: 0,
        approvalHistory: [
          {
            action:
              status === 'Open'
                ? 'Created & Published'
                : status === 'Pending Approval'
                  ? 'Created & Submitted for Approval'
                  : 'Saved as Draft',
            actor: actor.name || 'Rajesh Kumar',
            role: actor.roleName || 'Recruiter',
            reason: payload.approvalNote || 'Initial requisition created.',
            timestamp: nowTime,
          },
        ],
      }

      demoM2State.jobs.unshift(created)
      return clone(created)
    }

    return runRequest(async () => {
      const { data } = await apiClient.post(M2_ENDPOINTS.jobs, payload)
      return data
    }, 'Failed to create job.')
  },

  async update(id, payload, actor = { name: 'Rajesh Kumar', roleName: 'Recruiter' }) {
    if (isDemoAuthMode()) {
      await wait()
      const today = new Date().toISOString().slice(0, 10)
      const nowTime = new Date().toISOString().slice(0, 16).replace('T', ' ')
      demoM2State.jobs = demoM2State.jobs.map((job) => {
        if (job.id !== id) return job
        const history = [...(job.approvalHistory || [])]
        history.push({
          action:
            payload.status && payload.status !== job.status
              ? `Updated & moved to ${payload.status}`
              : 'Requisition Updated',
          actor: actor.name || 'Rajesh Kumar',
          role: actor.roleName || 'Recruiter',
          reason: payload.approvalNote || 'Updated job specifications, skills, or round pass marks.',
          timestamp: nowTime,
        })
        return {
          ...job,
          ...payload,
          updatedAt: today,
          approvalHistory: history,
        }
      })
      return clone(demoM2State.jobs.find((j) => j.id === id))
    }

    return runRequest(async () => {
      const { data } = await apiClient.patch(`${M2_ENDPOINTS.jobs}${id}/`, payload)
      return data
    }, 'Failed to update job.')
  },

  async submitForApproval(id, actor = { name: 'Rajesh Kumar', roleName: 'Recruiter' }) {
    return jobsApi.update(
      id,
      { status: 'Pending Approval', approvalNote: 'Submitted for HR Manager approval.' },
      actor
    )
  },

  async approve(id, { reason = 'Approved for publishing.', actor } = {}) {
    if (isDemoAuthMode()) {
      await wait()
      const today = new Date().toISOString().slice(0, 10)
      const nowTime = new Date().toISOString().slice(0, 16).replace('T', ' ')
      demoM2State.jobs = demoM2State.jobs.map((job) => {
        if (job.id !== id) return job
        return {
          ...job,
          status: 'Open',
          updatedAt: today,
          approvalHistory: [
            ...(job.approvalHistory || []),
            {
              action: 'Approved & Published',
              actor: actor?.name || 'HR Manager',
              role: actor?.roleName || 'HR Manager',
              reason: reason.trim() || 'Approved for publishing.',
              timestamp: nowTime,
            },
          ],
        }
      })
      return clone(demoM2State.jobs.find((j) => j.id === id))
    }

    return runRequest(async () => {
      const { data } = await apiClient.post(`${M2_ENDPOINTS.jobs}${id}/approve/`, { reason })
      return data
    }, 'Failed to approve job.')
  },

  async rejectApproval(id, { reason, actor } = {}) {
    if (isDemoAuthMode()) {
      await wait()
      const today = new Date().toISOString().slice(0, 10)
      const nowTime = new Date().toISOString().slice(0, 16).replace('T', ' ')
      demoM2State.jobs = demoM2State.jobs.map((job) => {
        if (job.id !== id) return job
        return {
          ...job,
          status: 'Draft',
          updatedAt: today,
          approvalHistory: [
            ...(job.approvalHistory || []),
            {
              action: 'Returned to Draft',
              actor: actor?.name || 'HR Manager',
              role: actor?.roleName || 'HR Manager',
              reason: reason?.trim() || 'Changes requested before publishing.',
              timestamp: nowTime,
            },
          ],
        }
      })
      return clone(demoM2State.jobs.find((j) => j.id === id))
    }

    return runRequest(async () => {
      const { data } = await apiClient.post(`${M2_ENDPOINTS.jobs}${id}/reject/`, { reason })
      return data
    }, 'Failed to return job.')
  },

  async updateStatus(id, { status, closedReason = '', reason = '', actor } = {}) {
    if (isDemoAuthMode()) {
      await wait()
      const today = new Date().toISOString().slice(0, 10)
      const nowTime = new Date().toISOString().slice(0, 16).replace('T', ' ')
      demoM2State.jobs = demoM2State.jobs.map((job) => {
        if (job.id !== id) return job
        return {
          ...job,
          status,
          closedReason: status === 'Closed' ? closedReason || 'Filled' : '',
          updatedAt: today,
          approvalHistory: [
            ...(job.approvalHistory || []),
            {
              action:
                status === 'Closed'
                  ? `Closed (${closedReason || 'Filled'})`
                  : `Status changed to ${status}`,
              actor: actor?.name || 'Staff',
              role: actor?.roleName || 'Recruiter',
              reason: reason || `Job status updated to ${status}.`,
              timestamp: nowTime,
            },
          ],
        }
      })
      return clone(demoM2State.jobs.find((j) => j.id === id))
    }

    return runRequest(async () => {
      const { data } = await apiClient.post(`${M2_ENDPOINTS.jobs}${id}/status/`, {
        status,
        closed_reason: closedReason,
        reason,
      })
      return data
    }, 'Failed to update job status.')
  },
}

/**
 * Registers a WebAuthn Passkey during candidate sign-up / application (Section 3A).
 * Uses browser WebAuthn API + Django py_webauthn when VITE_AUTH_MODE=api,
 * or verifies device capability and creates a demo enrollment receipt locally.
 */
export async function registerCandidatePasskey({ email, fullName }) {
  const { supported, platformAvailable } = await isWebAuthnSupported()

  if (isDemoAuthMode()) {
    await wait(350)
    return {
      enrolled: true,
      mode: supported ? (platformAvailable ? 'webauthn-device' : 'webauthn-sim') : 'demo-sim',
      credentialId: `pk-${Date.now().toString(36)}`,
      label: platformAvailable
        ? 'Platform Passkey (Fingerprint / Face / Device PIN)'
        : 'Passkey Credential Enrolled (Dev Preview)',
    }
  }

  if (!supported || !navigator.credentials?.create) {
    throw new Error('Passkeys (WebAuthn) are not supported in this browser.')
  }

  return runRequest(async () => {
    const { data: options } = await apiClient.post(M2_ENDPOINTS.passkeyRegisterOptions, {
      email: email.trim(),
      full_name: fullName.trim(),
    })

    const credential = await navigator.credentials.create({ publicKey: options })
    if (!credential) {
      throw new Error('Passkey setup was cancelled.')
    }

    const { data } = await apiClient.post(M2_ENDPOINTS.passkeyRegisterVerify, {
      id: credential.id,
      type: credential.type,
      email: email.trim(),
    })

    return {
      enrolled: true,
      mode: 'webauthn-live',
      credentialId: data.credential_id || credential.id,
      label: 'Passkey Registered',
    }
  }, 'Unable to enroll passkey.')
}

export const applicationsApi = {
  async listByJob(jobId) {
    if (isDemoAuthMode()) {
      await wait(160)
      return clone(demoM2State.applications.filter((app) => app.jobId === jobId))
    }
    return runRequest(async () => {
      const { data } = await apiClient.get(`${M2_ENDPOINTS.jobs}${jobId}/applications/`)
      return data.results || data
    }, 'Failed to load job applications.')
  },

  async listForCandidate(email) {
    if (isDemoAuthMode()) {
      await wait(150)
      const normalized = String(email || '').trim().toLowerCase()
      if (!normalized) return []
      return clone(
        demoM2State.applications.filter((app) => app.email.toLowerCase() === normalized)
      )
    }
    return runRequest(async () => {
      const { data } = await apiClient.get(M2_ENDPOINTS.applications)
      return data.results || data
    }, 'Failed to load your applications.')
  },

  /**
   * Submits a candidate application and checks duplicates by email and +91 mobile
   * (Section 5 Step 2 & Section 10 Test 1).
   */
  async submitApplication(payload) {
    if (isDemoAuthMode()) {
      await wait(320)
      const cleanEmail = String(payload.email || '').trim().toLowerCase()
      const cleanMobile = normalizeIndianMobile(payload.mobile)
      const job = demoM2State.jobs.find((j) => j.id === payload.jobId)

      const duplicateForSameJob = demoM2State.applications.find(
        (app) =>
          app.jobId === payload.jobId &&
          (app.email.toLowerCase() === cleanEmail || app.mobile === cleanMobile)
      )

      if (duplicateForSameJob) {
        return {
          duplicate: true,
          sameJob: true,
          existingApplication: clone(duplicateForSameJob),
          message: `Duplicate detected: An application with ${
            duplicateForSameJob.email.toLowerCase() === cleanEmail ? cleanEmail : cleanMobile
          } already exists for ${job?.title || 'this role'} (${duplicateForSameJob.id}).`,
        }
      }

      const existingAcrossJobs = demoM2State.applications.find(
        (app) => app.email.toLowerCase() === cleanEmail || app.mobile === cleanMobile
      )

      const created = {
        id: `app-${Date.now()}`,
        companyId: job?.companyId || 'CMP-001',
        jobId: payload.jobId,
        jobCode: job?.code || 'JOB-NEW',
        jobTitle: job?.title || payload.jobTitle || 'Open Role',
        candidateName: payload.fullName.trim(),
        email: cleanEmail,
        mobile: cleanMobile,
        location: payload.location?.trim() || 'India',
        experienceYears: Number(payload.experienceYears) || 0,
        expectedCtc: Number(payload.expectedCtc) || 0,
        noticePeriodDays: Number(payload.noticePeriodDays) || 30,
        source: payload.source || 'Career Page',
        cvFileName: payload.cvFile?.name || 'Candidate_Resume.pdf',
        passkeyEnrolled: Boolean(payload.passkeyEnrolled),
        consentAccepted: Boolean(payload.consentAccepted),
        linkedExistingProfile: Boolean(existingAcrossJobs),
        status: 'Applied',
        appliedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      }

      demoM2State.applications.unshift(created)
      if (job) {
        job.applicantCount = (job.applicantCount || 0) + 1
      }

      return {
        duplicate: false,
        linkedExistingProfile: Boolean(existingAcrossJobs),
        application: clone(created),
      }
    }

    return runRequest(async () => {
      const formData = new FormData()
      formData.append('job_id', payload.jobId)
      formData.append('full_name', payload.fullName.trim())
      formData.append('email', payload.email.trim())
      formData.append('mobile', normalizeIndianMobile(payload.mobile))
      formData.append('location', payload.location || '')
      formData.append('experience_years', String(payload.experienceYears || 0))
      formData.append('expected_ctc', String(payload.expectedCtc || 0))
      formData.append('notice_period_days', String(payload.noticePeriodDays || 30))
      formData.append('passkey_enrolled', String(Boolean(payload.passkeyEnrolled)))
      formData.append('consent_accepted', String(Boolean(payload.consentAccepted)))
      if (payload.cvFile) {
        formData.append('cv_file', payload.cvFile)
      }

      const { data } = await apiClient.post(M2_ENDPOINTS.applications, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      return data
    }, 'Failed to submit application.')
  },

  async listBulkBatches() {
    if (isDemoAuthMode()) {
      await wait(160)
      return clone(demoM2State.bulkBatches)
    }
    return runRequest(async () => {
      const { data } = await apiClient.get(M2_ENDPOINTS.bulkUpload)
      return data.results || data
    }, 'Failed to load bulk upload history.')
  },

  async bulkUpload({ jobId, source = 'Bulk Upload', files = [], actor = { name: 'Rajesh Kumar' } }) {
    if (isDemoAuthMode()) {
      await wait(550)
      const job = demoM2State.jobs.find((j) => j.id === jobId)
      const nowTime = new Date().toISOString().slice(0, 16).replace('T', ' ')

      let parsedCount = 0
      let duplicateCount = 0

      const parsedFiles = files.map((file, idx) => {
        const baseName = file.name.replace(/\.(pdf|docx?|txt)$/i, '').replace(/[_-]+/g, ' ').trim()
        const cleanLabel = baseName || `Candidate ${idx + 1}`
        const slug = cleanLabel.toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '')
        const inferredEmail = `${slug || `candidate${idx + 1}`}@example.in`
        const inferredMobile = `+9198${String(10000000 + ((Date.now() + idx * 1731) % 89999999))}`

        const isDuplicate =
          file.name.toLowerCase().includes('duplicate') ||
          demoM2State.applications.some(
            (a) =>
              a.jobId === jobId &&
              (a.cvFileName.toLowerCase() === file.name.toLowerCase() ||
                a.email.toLowerCase() === inferredEmail)
          )

        if (isDuplicate) {
          duplicateCount += 1
          return {
            fileName: file.name,
            candidateName: cleanLabel,
            email: inferredEmail,
            mobile: inferredMobile,
            status: 'Duplicate Linked',
          }
        }

        parsedCount += 1
        demoM2State.applications.unshift({
          id: `app-${Date.now()}-${idx}`,
          companyId: job?.companyId || 'CMP-001',
          jobId,
          jobCode: job?.code || 'JOB',
          jobTitle: job?.title || 'Open Role',
          candidateName: cleanLabel,
          email: inferredEmail,
          mobile: inferredMobile,
          location: job?.location || 'India',
          experienceYears: job?.experienceMin || 2,
          expectedCtc: job?.salaryMin || 1200000,
          noticePeriodDays: 30,
          source,
          cvFileName: file.name,
          passkeyEnrolled: false,
          consentAccepted: true,
          status: 'Queued for AI Screening',
          appliedAt: nowTime,
        })

        if (job) {
          job.applicantCount = (job.applicantCount || 0) + 1
        }

        return {
          fileName: file.name,
          candidateName: cleanLabel,
          email: inferredEmail,
          mobile: inferredMobile,
          status: 'Queued for AI Screening',
        }
      })

      const batch = {
        id: `batch-${Date.now()}`,
        companyId: job?.companyId || 'CMP-001',
        jobId,
        jobCode: job?.code || 'JOB',
        jobTitle: job?.title || 'Target Role',
        source,
        uploadedBy: actor?.name || 'Rajesh Kumar',
        uploadedAt: nowTime,
        totalFiles: files.length,
        parsedCount,
        duplicateCount,
        files: parsedFiles,
      }

      demoM2State.bulkBatches.unshift(batch)
      return clone(batch)
    }

    return runRequest(async () => {
      const formData = new FormData()
      formData.append('job_id', jobId)
      formData.append('source', source)
      files.forEach((file) => {
        formData.append('files', file)
      })
      const { data } = await apiClient.post(M2_ENDPOINTS.bulkUpload, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      return data
    }, 'Bulk CV upload failed.')
  },
}
