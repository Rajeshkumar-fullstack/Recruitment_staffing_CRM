import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  FileUpload,
  LoadingSpinner,
  PageHeader,
  SelectInput,
} from '../../components/common'
import { useAuth } from '../../hooks/useAuth'
import { applicationsApi, jobsApi } from '../../services/jobsService'
import { APPLICATION_SOURCES } from '../../services/m2DemoData'

export default function BulkCvUploadPage() {
  const [searchParams] = useSearchParams()
  const preselectedJobId = searchParams.get('jobId') || ''
  const { user } = useAuth()

  const [jobs, setJobs] = useState([])
  const [selectedJobId, setSelectedJobId] = useState(preselectedJobId)
  const [source, setSource] = useState('Bulk Upload')
  const [files, setFiles] = useState([])
  const [batches, setBatches] = useState([])
  const [latestBatch, setLatestBatch] = useState(null)

  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([jobsApi.list(), applicationsApi.listBulkBatches()])
      .then(([jobList, batchList]) => {
        if (!active) return
        const availableJobs = (jobList || []).filter((j) => j.status !== 'Closed')
        setJobs(availableJobs)
        setBatches(Array.isArray(batchList) ? batchList : [])
        if (!selectedJobId && availableJobs.length > 0) {
          setSelectedJobId(availableJobs[0].id)
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load jobs for bulk upload.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleUploadBatch = async (event) => {
    event.preventDefault()
    setError('')
    setSuccessMessage('')

    if (!selectedJobId) {
      setError('Please select a target job requisition.')
      return
    }
    if (files.length === 0) {
      setError('Please add at least one CV file (PDF, DOC, or DOCX).')
      return
    }

    setUploading(true)
    try {
      const batch = await applicationsApi.bulkUpload({
        jobId: selectedJobId,
        source,
        files,
        actor: user,
      })
      setLatestBatch(batch)
      setBatches((prev) => [batch, ...prev])
      setFiles([])
      setSuccessMessage(
        `Processed ${batch.totalFiles} CV(s) for ${batch.jobCode}: ${batch.parsedCount} queued for AI screening, ${batch.duplicateCount} duplicate(s) linked.`
      )
    } catch (err) {
      setError(err.message || 'Bulk CV upload failed.')
    } finally {
      setUploading(false)
    }
  }

  if (loading) {
    return <LoadingSpinner label="Loading bulk CV uploader..." fullHeight />
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Bulk CV Upload"
        description="Upload multiple candidate CVs (PDF, Word, or scanned resumes) against a job requisition with automatic duplicate detection."
        badge={<Badge variant="indigo" dot>File Service</Badge>}
        actions={
          <Link to="/jobs">
            <Button variant="secondary" icon="bi-arrow-left">
              Back to Jobs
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

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Upload Candidate CV Batch"
            subtitle="Files are routed through the Django file_service and checked for duplicate email / +91 mobile numbers"
          />
          <CardBody>
            <form onSubmit={handleUploadBatch} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <SelectInput
                  label="Target Job Requisition"
                  required
                  value={selectedJobId}
                  onChange={(e) => setSelectedJobId(e.target.value)}
                  options={jobs.map((j) => ({
                    value: j.id,
                    label: `${j.code} · ${j.title} (${j.status})`,
                  }))}
                />
                <SelectInput
                  label="Candidate Source"
                  required
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  options={APPLICATION_SOURCES}
                />
              </div>

              <FileUpload
                label="Select CV Files (Up to 25 per batch)"
                required
                multiple
                maxFiles={25}
                maxSizeMB={5}
                files={files}
                onChange={setFiles}
                disabled={uploading}
                helperText="Supported: PDF, DOC, DOCX (max 5 MB each). Files with matching email/+91 mobile are automatically linked."
              />

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <p className="text-[12px] text-[#64748B] dark:text-slate-400">
                  Tip: Include &ldquo;duplicate&rdquo; in a test filename in demo mode to preview duplicate linking.
                </p>
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  icon="bi-cloud-arrow-up"
                  loading={uploading}
                >
                  Upload &amp; Run Duplicate Check ({files.length})
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="How Bulk Ingestion Works" />
          <CardBody className="space-y-3 text-[13px] text-[#0F172A] dark:text-slate-200">
            {[
              {
                icon: 'bi-cloud-check',
                title: '1. Unified File Service',
                text: 'Uploads go to Django file_service (Cloudinary in dev, Azure Blob in production).',
              },
              {
                icon: 'bi-file-earmark-text',
                title: '2. CV Extraction',
                text: 'pdfplumber / python-docx / AI OCR extracts candidate name, email, +91 mobile, and skills.',
              },
              {
                icon: 'bi-intersect',
                title: '3. Duplicate Prevention',
                text: 'Matching email or +91 phone numbers link to existing candidate profiles instead of creating duplicates.',
              },
              {
                icon: 'bi-cpu',
                title: '4. AI Screening Queue',
                text: 'New applications enter AI Resume Screening with transparent match % and evidence.',
              },
            ].map((step) => (
              <div
                key={step.title}
                className="flex items-start gap-3 rounded-[10px] border border-[#DBEAFE] dark:border-[#1E40AF] bg-[#F5F8FF] dark:bg-[#0B1733] p-3"
              >
                <i className={`bi ${step.icon} text-[#2563EB] text-base mt-0.5`} aria-hidden="true" />
                <div>
                  <p className="font-bold text-[#1E3A8A] dark:text-white">{step.title}</p>
                  <p className="text-[12px] text-[#64748B] dark:text-slate-300 mt-0.5">
                    {step.text}
                  </p>
                </div>
              </div>
            ))}
          </CardBody>
        </Card>
      </div>

      {/* Latest Batch Results */}
      {latestBatch && (
        <Card>
          <CardHeader
            title={`Latest Batch Results · ${latestBatch.jobCode}`}
            subtitle={`${latestBatch.totalFiles} file(s) uploaded via ${latestBatch.source} at ${latestBatch.uploadedAt}`}
            actions={
              <Link to={`/jobs/${latestBatch.jobId}`}>
                <Button size="sm" variant="secondary" icon="bi-eye">
                  View Job Applicants
                </Button>
              </Link>
            }
          />
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="crm-table-head">
                <tr>
                  <th className="px-5 py-3">File Name</th>
                  <th className="px-4 py-3">Parsed Candidate</th>
                  <th className="px-4 py-3">Email &amp; Mobile (+91)</th>
                  <th className="px-5 py-3">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E40AF]">
                {latestBatch.files.map((item, idx) => (
                  <tr key={`${item.fileName}-${idx}`} className="crm-table-row text-[13px]">
                    <td className="px-5 py-3 font-medium text-[#1E3A8A] dark:text-blue-200">
                      {item.fileName}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#0F172A] dark:text-white">
                      {item.candidateName}
                    </td>
                    <td className="px-4 py-3 text-[#64748B] dark:text-slate-300">
                      {item.email} · {item.mobile}
                    </td>
                    <td className="px-5 py-3">
                      <Badge status={item.status} dot>
                        {item.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Batch History */}
      <Card>
        <CardHeader title="Recent Bulk Upload Batches" />
        <CardBody className="divide-y divide-[#E2E8F0] dark:divide-[#1E40AF] p-0">
          {batches.map((batch) => (
            <div
              key={batch.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-6 py-4 text-[13px]"
            >
              <div>
                <p className="font-bold text-[#1E3A8A] dark:text-white">
                  {batch.jobCode} · {batch.jobTitle}
                </p>
                <p className="text-[12px] text-[#64748B] dark:text-slate-300 mt-0.5">
                  Source: {batch.source} · Uploaded by {batch.uploadedBy} on {batch.uploadedAt}
                </p>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <Badge variant="indigo">{batch.totalFiles} files</Badge>
                <Badge variant="success">{batch.parsedCount} queued</Badge>
                {batch.duplicateCount > 0 && (
                  <Badge variant="warning">{batch.duplicateCount} duplicate(s)</Badge>
                )}
              </div>
            </div>
          ))}
        </CardBody>
      </Card>
    </div>
  )
}
