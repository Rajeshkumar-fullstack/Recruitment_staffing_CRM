import { useState } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import { Badge, Button } from '../components/common'
import { useAuth } from '../hooks/useAuth'

/**
 * Separate portal layout for Client and Candidate dashboards.
 */
export default function PortalLayout({ portalLabel, portalIcon, accentBadge = 'Portal' }) {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const [signingOut, setSigningOut] = useState(false)

  const appName = import.meta.env.VITE_APP_NAME || 'TalentPulse CRM'

  const handleSignOut = async () => {
    setSigningOut(true)
    const targetLogin = user?.portal ? `/${user.portal}/login` : '/login'
    await signOut()
    navigate(targetLogin, { replace: true })
  }

  return (
    <div className="h-dvh overflow-hidden flex flex-col bg-[#F5F8FF] text-[#0F172A]">
      <header className="shrink-0 z-30 bg-white border-b border-[#E2E8F0] shadow-sm">
        <div className="mx-auto max-w-[1440px] flex h-[72px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#2563EB] text-white">
              <i className={`bi ${portalIcon} text-base`} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="truncate text-[16px] font-bold text-[#1E3A8A] dark:text-white">
                  {appName}
                </p>
                <Badge variant="indigo">{accentBadge}</Badge>
              </div>
              <p className="truncate text-[12px] font-medium text-[#64748B] dark:text-slate-300">
                {portalLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden md:block text-right leading-tight">
              <p className="text-[12px] font-semibold text-[#0F172A] dark:text-white">
                {user?.name || 'Portal User'}
              </p>
              <p className="text-[11px] text-[#64748B] dark:text-slate-300">
                {user?.email || user?.mobile}
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              icon="bi-box-arrow-right"
              loading={signingOut}
              onClick={handleSignOut}
            >
              Switch / Sign Out
            </Button>
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto overflow-x-hidden overscroll-contain [scrollbar-gutter:stable] flex flex-col">
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-[1440px] crm-page-enter">
            <Outlet />
          </div>
        </main>

        <footer className="border-t border-[#E2E8F0] bg-white px-4 py-3 text-center text-[12px] font-medium text-[#64748B]">
          {portalLabel} · Isolated from Staff CRM Administration
        </footer>
      </div>
    </div>
  )
}
