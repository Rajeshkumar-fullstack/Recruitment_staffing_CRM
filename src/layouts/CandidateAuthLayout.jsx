import { Link, NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

/**
 * Public Candidate Portal & Careers Layout:
 * - Clean white top navigation bar with TalentPulse · Careers, Open Roles & Candidate Login
 * - Very light blue (#F5F8FF) page background
 */
export default function CandidateAuthLayout() {
  const { isAuthenticated, user } = useAuth()
  const isCandidateSignedIn = isAuthenticated && user?.portal === 'candidate'

  return (
    <div className="h-dvh overflow-hidden flex flex-col bg-[#F5F8FF] text-[#0F172A]">
      {/* Clean White Top Navigation Bar */}
      <header className="shrink-0 z-30 bg-white border-b border-[#DBEAFE] shadow-sm">
        <div className="mx-auto max-w-[1440px] flex h-[64px] sm:h-[72px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Link to="/careers" className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#2563EB] text-white shadow-sm">
              <i className="bi bi-layers text-base" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[14px] sm:text-[15px] font-bold tracking-tight text-[#1E3A8A] dark:text-white">
                TalentPulse · Careers
              </p>
              <p className="hidden sm:block truncate text-[11px] font-semibold text-[#64748B] dark:text-slate-300">
                Candidate Portal &amp; Open Roles
              </p>
            </div>
          </Link>

          <nav className="flex items-center gap-1.5 sm:gap-2 shrink-0" aria-label="Careers Navigation">
            <NavLink
              to="/careers"
              className={({ isActive }) =>
                `rounded-[10px] px-2.5 sm:px-3.5 py-2 text-[12px] sm:text-[14px] font-semibold transition-all duration-200 whitespace-nowrap ${
                  isActive
                    ? 'bg-[#EFF6FF] text-[#2563EB] dark:bg-[#1E40AF] dark:text-white'
                    : 'text-[#64748B] dark:text-slate-300 hover:bg-[#EFF6FF] hover:text-[#2563EB] dark:hover:bg-[#1E3A8A]'
                }`
              }
            >
              Open Roles
            </NavLink>

            {isCandidateSignedIn ? (
              <NavLink
                to="/candidate/dashboard"
                className={({ isActive }) =>
                  `rounded-[10px] px-2.5 sm:px-3.5 py-2 text-[12px] sm:text-[14px] font-semibold transition-all duration-200 whitespace-nowrap ${
                    isActive
                      ? 'bg-[#2563EB] text-white shadow-sm'
                      : 'text-[#1E3A8A] border border-[#DBEAFE] hover:bg-[#EFF6FF] hover:text-[#2563EB]'
                  }`
                }
              >
                Candidate Portal
              </NavLink>
            ) : (
              <>
                <NavLink
                  to="/candidate/login"
                  className={({ isActive }) =>
                    `rounded-[10px] px-2.5 sm:px-3.5 py-2 text-[12px] sm:text-[14px] font-semibold transition-all duration-200 whitespace-nowrap ${
                      isActive
                        ? 'bg-[#EFF6FF] text-[#2563EB]'
                        : 'text-[#1E3A8A] border border-[#DBEAFE] hover:bg-[#EFF6FF] hover:text-[#2563EB]'
                    }`
                  }
                >
                  Candidate Login
                </NavLink>
                <NavLink
                  to="/candidate/register"
                  className={({ isActive }) =>
                    `rounded-[10px] px-2.5 sm:px-3.5 py-2 text-[12px] sm:text-[14px] font-semibold transition-all duration-200 whitespace-nowrap ${
                      isActive
                        ? 'bg-[#1D4ED8] text-white shadow-sm'
                        : 'bg-[#2563EB] text-white shadow-sm hover:bg-[#1D4ED8]'
                    }`
                  }
                >
                  Sign Up
                </NavLink>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden overscroll-contain [scrollbar-gutter:stable] flex flex-col">
        <main className="flex-1 flex flex-col">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
