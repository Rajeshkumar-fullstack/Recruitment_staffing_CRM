import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardBody,
  EmptyState,
  LoadingSpinner,
  SelectInput,
  TextInput,
} from '../../components/common'
import { formatCtcRange, jobsApi } from '../../services/jobsService'

export default function CareersPage() {
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [search, setSearch] = useState('')
  const [department, setDepartment] = useState('all')
  const [workMode, setWorkMode] = useState('all')

  useEffect(() => {
    let active = true
    jobsApi
      .listPublic()
      .then((list) => {
        if (active) setJobs(Array.isArray(list) ? list : [])
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load open roles.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const departments = useMemo(() => {
    const unique = Array.from(new Set(jobs.map((j) => j.department).filter(Boolean)))
    return ['all', ...unique]
  }, [jobs])

  const filteredRoles = useMemo(() => {
    const q = search.trim().toLowerCase()
    return jobs.filter((role) => {
      const matchesDept = department === 'all' || role.department === department
      const matchesMode = workMode === 'all' || role.workMode === workMode
      const matchesSearch =
        !q ||
        role.title.toLowerCase().includes(q) ||
        role.location.toLowerCase().includes(q) ||
        role.code.toLowerCase().includes(q) ||
        (role.skills || []).some((s) => s.toLowerCase().includes(q))
      return matchesDept && matchesMode && matchesSearch
    })
  }, [jobs, search, department, workMode])

  if (loading) {
    return <LoadingSpinner label="Loading open roles..." fullHeight />
  }

  return (
    <div className="mx-auto w-full max-w-[1120px] px-4 py-8 sm:px-6 lg:px-8 space-y-6 crm-page-enter">
      {/* Hero Banner */}
      <div className="rounded-[16px] border border-[#DBEAFE] dark:border-[#1E40AF] bg-white dark:bg-[#102347] shadow-card p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <Badge variant="indigo" dot>
            TalentPulse · Public Career Page
          </Badge>
          <h1 className="crm-page-heading mt-3">Open Roles &amp; Opportunities</h1>
          <p className="mt-1.5 text-[14px] text-[#64748B] dark:text-slate-300 max-w-2xl">
            Explore approved open positions, inspect assessment rounds &amp; pass criteria upfront,
            and apply with secure Password + Passkey sign-up.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <Link to="/candidate/login">
            <Button variant="secondary" icon="bi-box-arrow-in-right">
              Already Applied? Sign In
            </Button>
          </Link>
        </div>
      </div>

      {error && <AlertBanner variant="error" message={error} onDismiss={() => setError('')} />}

      {/* Filters */}
      <Card>
        <CardBody className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="sm:col-span-2">
            <TextInput
              icon="bi-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search role title, skill, city, or job code..."
              aria-label="Search open roles"
            />
          </div>
          <SelectInput
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            aria-label="Filter by department"
            options={departments.map((dept) => ({
              value: dept,
              label: dept === 'all' ? 'All Departments' : dept,
            }))}
          />
          <SelectInput
            value={workMode}
            onChange={(e) => setWorkMode(e.target.value)}
            aria-label="Filter by work mode"
            options={[
              { value: 'all', label: 'All Work Modes' },
              { value: 'Hybrid', label: 'Hybrid' },
              { value: 'Remote', label: 'Remote' },
              { value: 'On-Site', label: 'On-Site' },
            ]}
          />
        </CardBody>
      </Card>

      {/* Role Cards */}
      {filteredRoles.length === 0 ? (
        <EmptyState
          icon="bi-briefcase"
          title="No matching roles found"
          description="Try clearing your search or choosing another department or work mode."
          action={
            <Button
              variant="secondary"
              onClick={() => {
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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredRoles.map((role, index) => {
            const enabledRounds = (role.rounds || []).filter((r) => r.enabled)
            return (
              <Card key={role.id} interactive staggerIndex={index}>
                <CardBody className="flex flex-col justify-between gap-4 h-full">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#2563EB] dark:text-blue-300">
                          {role.department}
                        </span>
                        {role.blindMode && <Badge variant="indigo">Blind Screening</Badge>}
                      </div>
                      <Badge variant="slate">{role.employmentType || 'Full-Time'}</Badge>
                    </div>

                    <Link
                      to={`/careers/${role.id}`}
                      className="mt-1.5 block text-[18px] font-bold text-[#1E3A8A] dark:text-white hover:text-[#2563EB] transition-colors"
                    >
                      {role.title}
                    </Link>

                    <div className="mt-2 flex flex-wrap gap-3 text-[12px] text-[#64748B] dark:text-slate-300">
                      <span>
                        <i className="bi bi-geo-alt mr-1 text-[#2563EB]" aria-hidden="true" />
                        {role.location} · {role.workMode}
                      </span>
                      <span>
                        <i className="bi bi-briefcase mr-1 text-[#2563EB]" aria-hidden="true" />
                        {role.experienceMin}–{role.experienceMax} years
                      </span>
                      <span>
                        <i className="bi bi-cash-stack mr-1 text-[#2563EB]" aria-hidden="true" />
                        {formatCtcRange(role.salaryMin, role.salaryMax)}
                      </span>
                    </div>

                    <p className="mt-2.5 text-[13px] text-[#64748B] dark:text-slate-300 line-clamp-2">
                      {role.description}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {(role.skills || []).map((skill) => (
                        <span
                          key={skill}
                          className="rounded-[8px] border border-[#DBEAFE] dark:border-[#1E40AF] bg-[#EFF6FF] dark:bg-[#0B1733] px-2.5 py-0.5 text-[11px] font-semibold text-[#1E3A8A] dark:text-blue-200"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#1E40AF] flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[12px] font-mono text-[#64748B] dark:text-slate-400">
                      {role.code} · {enabledRounds.length}{' '}
                      {enabledRounds.length === 1 ? 'round' : 'rounds'} · {role.openings}{' '}
                      {role.openings === 1 ? 'opening' : 'openings'}
                    </span>
                    <div className="flex items-center gap-2">
                      <Link to={`/careers/${role.id}`}>
                        <Button size="sm" variant="secondary">
                          View Details
                        </Button>
                      </Link>
                      <Link to={`/careers/${role.id}/apply`}>
                        <Button size="sm" variant="primary" icon="bi-arrow-right">
                          Apply Now
                        </Button>
                      </Link>
                    </div>
                  </div>
                </CardBody>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
