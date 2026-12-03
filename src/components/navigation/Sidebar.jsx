import { useEffect, useMemo, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { M1_NAV_SECTIONS } from '../../utils/navigation'
import { useAuth } from '../../hooks/useAuth'
import { usePermissions } from '../../hooks/usePermissions'

export default function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) {
  const { user, signOut } = useAuth()
  const { canAccessM1Module } = usePermissions()
  const navigate = useNavigate()
  const [signingOut, setSigningOut] = useState(false)

  const visibleSections = useMemo(
    () =>
      M1_NAV_SECTIONS.map((group) => ({
        ...group,
        items: group.items.filter((item) => canAccessM1Module(item.moduleKey)),
      })).filter((group) => group.items.length > 0),
    [canAccessM1Module]
  )

  const companyName = user?.companyName || 'Acme Staffing Pvt. Ltd.'
  const tenantCode = user?.companyId || 'CMP-001'

  useEffect(() => {
    if (!mobileOpen) return undefined
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onCloseMobile()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [mobileOpen, onCloseMobile])

  const handleLogout = async () => {
    setSigningOut(true)
    await signOut()
    setSigningOut(false)
    if (mobileOpen) onCloseMobile()
    navigate('/login', { replace: true })
  }

  const renderSidebarContent = (isMobile = false) => {
    const isCompact = !isMobile && collapsed

    return (
      <div className="flex h-full flex-col bg-white dark:bg-[#102347] text-[#0F172A] dark:text-slate-100 border-r border-[#E2E8F0] dark:border-[#1E40AF] select-none transition-colors duration-200">
        {/* Brand Header (72px height on 8-pt grid) */}
        <div className="flex h-[72px] items-center justify-between px-4 border-b border-[#E2E8F0] dark:border-[#1E40AF] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#2563EB] text-white shadow-sm">
              <i className="bi bi-layers text-lg" aria-hidden="true" />
            </div>
            {!isCompact && (
              <div className="min-w-0">
                <p className="truncate text-[14px] font-bold tracking-tight text-[#1E3A8A] dark:text-white">
                  {import.meta.env.VITE_APP_NAME || 'TalentPulse CRM'}
                </p>
                <p className="truncate text-[12px] font-semibold text-[#2563EB] dark:text-blue-300">
                  Recruitment CRM
                </p>
              </div>
            )}
          </div>

          {isMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              className="crm-icon-btn h-8 w-8"
              aria-label="Close navigation menu"
            >
              <i className="bi bi-x-lg text-xs" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="hidden lg:inline-flex crm-icon-btn h-8 w-8"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              <i
                className={`bi ${collapsed ? 'bi-chevron-bar-right' : 'bi-chevron-bar-left'} text-sm`}
                aria-hidden="true"
              />
            </button>
          )}
        </div>

        {/* Active Tenant Card */}
        {!isCompact && (
          <div className="mx-4 mt-4 shrink-0 rounded-[12px] bg-[#EFF6FF] dark:bg-[#0B1733] border border-[#DBEAFE] dark:border-[#1E40AF] px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#2563EB] dark:text-blue-300">
                Active Tenant
              </span>
              <span className="rounded-[6px] bg-white dark:bg-[#102347] border border-[#DBEAFE] dark:border-[#2563EB] px-1.5 py-0.5 text-[10px] font-semibold text-[#1E3A8A] dark:text-blue-200">
                {tenantCode}
              </span>
            </div>
            <p
              className="mt-1 truncate text-[12px] font-semibold text-[#0F172A] dark:text-white"
              title={companyName}
            >
              {companyName}
            </p>
          </div>
        )}

        {/* Navigation Sections */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Platform Navigation">
          {visibleSections.map((group) => (
            <div key={group.section}>
              {!isCompact && (
                <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400">
                  {group.section}
                </p>
              )}
              <ul className="space-y-1">
                {group.items.map((item) => (
                  <li key={item.path}>
                    <NavLink
                      to={item.path}
                      end={item.path === '/' || item.path === '/jobs'}
                      target={item.newTab ? '_blank' : undefined}
                      rel={item.newTab ? 'noreferrer' : undefined}
                      onClick={() => {
                        if (isMobile) onCloseMobile()
                      }}
                      title={isCompact ? item.label : undefined}
                      className={({ isActive }) =>
                        `group relative flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-[14px] transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-[#2563EB]/15 ${
                          isActive
                            ? 'bg-[#EFF6FF] dark:bg-[#1E40AF]/75 text-[#2563EB] dark:text-white font-semibold'
                            : 'text-[#1E3A8A] dark:text-slate-300 font-medium hover:bg-[#EFF6FF]/75 dark:hover:bg-[#1E3A8A]/45 hover:text-[#2563EB] dark:hover:text-white'
                        } ${isCompact ? 'justify-center px-2' : ''}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && !isCompact && (
                            <span
                              className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-[#2563EB]"
                              aria-hidden="true"
                            />
                          )}
                          <i
                            className={`bi ${item.icon} text-base shrink-0 transition-colors duration-200 ${
                              isActive
                                ? 'text-[#2563EB] dark:text-blue-200'
                                : 'text-[#64748B] dark:text-blue-300 group-hover:text-[#2563EB]'
                            }`}
                            aria-hidden="true"
                          />
                          {!isCompact && <span className="truncate">{item.label}</span>}
                        </>
                      )}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        {/* Bottom Logout Action */}
        <div className="border-t border-[#E2E8F0] dark:border-[#1E40AF] p-3 shrink-0">
          <button
            type="button"
            disabled={signingOut}
            onClick={handleLogout}
            title={isCompact ? 'Logout' : undefined}
            className={`flex w-full items-center gap-3 rounded-[10px] px-3 py-2.5 text-[14px] font-semibold text-[#B91C1C] dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors duration-200 disabled:opacity-60 focus:outline-none focus:ring-4 focus:ring-[#B91C1C]/15 ${
              isCompact ? 'justify-center px-2' : ''
            }`}
          >
            <i className="bi bi-box-arrow-right text-base shrink-0" aria-hidden="true" />
            {!isCompact && <span>{signingOut ? 'Signing out...' : 'Logout'}</span>}
          </button>
        </div>
      </div>
    )
  }

  return (
    <>
      <aside
        className={`hidden lg:block h-full shrink-0 transition-all duration-200 ${
          collapsed ? 'w-[76px]' : 'w-[256px]'
        }`}
      >
        <div className="h-full">{renderSidebarContent(false)}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-[#0F172A]/50 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl">
            {renderSidebarContent(true)}
          </div>
        </div>
      )}
    </>
  )
}
