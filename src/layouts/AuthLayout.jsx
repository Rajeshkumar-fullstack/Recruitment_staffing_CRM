import { Outlet } from 'react-router-dom'

const FEATURE_HIGHLIGHTS = [
  {
    title: 'Explainable AI CV Screening',
    description: 'Every match score shows transparent skill, experience, and criteria reasoning.',
  },
  {
    title: 'Proctored Assessments & AI Interviews',
    description: 'Automated coding, aptitude, and Round 1 voice/video screening workflows.',
  },
  {
    title: 'Multi-Stage Candidate Approvals',
    description: 'Seamless recruiter reviews, client shortlists, and final offer governance.',
  },
]

const CANDIDATE_PREVIEW_CARDS = [
  {
    initials: 'AD',
    name: 'Ananya Deshmukh',
    role: 'Senior Frontend Engineer',
    score: '94% Match',
    status: 'Selected',
    statusClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30',
  },
  {
    initials: 'RK',
    name: 'Rohan Kulkarni',
    role: 'Backend Architect',
    score: '89% Match',
    status: 'Round 1 Scheduled',
    statusClass: 'bg-amber-400/20 text-amber-100 border-amber-300/30',
  },
  {
    initials: 'MK',
    name: 'Meera Krishnan',
    role: 'Lead Product Designer',
    score: '86% Match',
    status: 'Recruiter Review',
    statusClass: 'bg-sky-400/20 text-sky-100 border-sky-300/30',
  },
]

/**
 * Split-screen SaaS authentication layout for Staff & Client portals:
 * - Desktop (>= lg): Left dark navy -> royal blue gradient panel + Right white login panel
 * - Tablet (md): Balanced stacked hero + centered form card
 * - Mobile (< md, 390px): Compact stacked header + full-width form without decorative cards
 */
export default function AuthLayout() {
  const appName = import.meta.env.VITE_APP_NAME || 'TalentPulse CRM'

  return (
    <div className="min-h-screen bg-[#F5F8FF] dark:bg-[#0B1733] text-[#0F172A] dark:text-slate-100 flex flex-col overflow-x-clip">
      {/* Mobile / Compact Tablet Hero Banner (stacks cleanly above login form) */}
      <section className="lg:hidden w-full bg-gradient-to-br from-[#0F172A] via-[#1E3A8A] to-[#2563EB] text-white px-5 py-6 sm:px-8 sm:py-8">
        <div className="mx-auto max-w-[640px]">
          <div className="flex items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-white text-[#2563EB] shadow-sm">
                <i className="bi bi-layers text-base" aria-hidden="true" />
              </div>
              <div>
                <p className="text-[14px] font-bold tracking-tight text-white">{appName}</p>
                <p className="text-[11px] font-medium text-[#DBEAFE]">HireIQ · Enterprise CRM</p>
              </div>
            </div>
          </div>

          <h1 className="mt-4 text-[24px] sm:text-[28px] font-extrabold leading-tight tracking-tight text-white">
            Hire Faster with AI That Explains Every Score.
          </h1>
          <p className="mt-2 text-[14px] leading-relaxed text-[#DBEAFE]">
            Unify AI CV screening, proctored assessments, automated interviews, and candidate
            approvals in one platform.
          </p>

          {/* Compact Candidate Previews visible on Tablet (hidden on 390px mobile) */}
          <div className="hidden md:grid grid-cols-3 gap-3 mt-5">
            {CANDIDATE_PREVIEW_CARDS.map((cand) => (
              <div
                key={cand.name}
                className="rounded-[12px] bg-white/10 border border-white/15 backdrop-blur-sm p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-bold text-white truncate">{cand.name}</span>
                  <span className="text-[11px] font-bold text-[#38BDF8] shrink-0">{cand.score}</span>
                </div>
                <p className="text-[11px] text-[#DBEAFE] truncate mt-0.5">{cand.role}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Desktop Split-Screen Container */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12">
        {/* Left Split-Screen Gradient Branding & Candidate Preview Panel */}
        <aside className="hidden lg:flex lg:col-span-6 xl:col-span-6 flex-col justify-between bg-gradient-to-br from-[#0F172A] via-[#1E3A8A] to-[#2563EB] text-white p-10 xl:p-12 relative overflow-hidden">
          <div className="relative z-10">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-[10px] bg-white text-[#2563EB] shadow-sm">
                <i className="bi bi-layers text-xl" aria-hidden="true" />
              </div>
              <div>
                <p className="text-[18px] font-bold tracking-tight text-white">{appName}</p>
                <p className="text-[12px] font-semibold text-[#DBEAFE]">
                  HireIQ Recruitment Management Platform
                </p>
              </div>
            </div>

            <div className="mt-10 max-w-xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/20 px-3 py-1 text-[12px] font-semibold text-white">
                <i className="bi bi-stars text-[#38BDF8]" aria-hidden="true" />
                <span>Explainable AI Hiring Suite</span>
              </span>

              <h1 className="mt-5 text-[34px] xl:text-[40px] font-extrabold leading-[1.15] tracking-tight text-white">
                Hire Faster with AI That Explains Every Score.
              </h1>

              <p className="mt-4 text-[14px] xl:text-[15px] leading-relaxed text-[#DBEAFE]">
                Streamline CV screening, proctored skill assessments, structured AI interviews, and
                transparent candidate approvals across your staffing and hiring teams.
              </p>
            </div>

            {/* Three Feature Highlights with Check Icons */}
            <ul className="mt-8 space-y-3.5 text-[14px] text-white max-w-xl">
              {FEATURE_HIGHLIGHTS.map((item) => (
                <li key={item.title} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-[#2563EB] shadow-sm">
                    <i className="bi bi-check2 text-sm font-bold" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="font-bold text-white leading-snug">{item.title}</p>
                    <p className="text-[12px] text-[#DBEAFE] mt-0.5 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Bottom Candidate Profile Preview Cards */}
          <div className="relative z-10 mt-8 pt-6 border-t border-white/15">
            <div className="flex items-center justify-between mb-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#DBEAFE]">
                Live Pipeline Preview · Explainable Shortlist
              </p>
              <span className="text-[11px] font-semibold text-[#38BDF8]">
                <i className="bi bi-shield-check mr-1" aria-hidden="true" />
                Tenant Isolated
              </span>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-3">
              {CANDIDATE_PREVIEW_CARDS.map((cand) => (
                <div
                  key={cand.name}
                  className="rounded-[16px] bg-white/10 border border-white/15 backdrop-blur-sm p-3.5 transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/20 text-[11px] font-bold text-white border border-white/25">
                      {cand.initials}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-bold text-white">{cand.name}</p>
                      <p className="truncate text-[11px] text-[#DBEAFE]">{cand.role}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#38BDF8]">{cand.score}</span>
                    <span
                      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${cand.statusClass}`}
                    >
                      {cand.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* Right Split-Screen Clean White Login Panel */}
        <div className="lg:col-span-6 xl:col-span-6 flex flex-col bg-white dark:bg-[#0B1733]">
          <main className="flex-1 flex items-start lg:items-center justify-center px-4 py-6 sm:px-8">
            <div className="w-full max-w-[440px] crm-page-enter">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </div>
  )
}
