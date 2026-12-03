import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ALL_M1_NAV_ITEMS } from '../../utils/navigation'
import { useAuth } from '../../hooks/useAuth'
import { usePermissions } from '../../hooks/usePermissions'
import { useNotifications } from '../../hooks/useNotifications'

export default function Header({ onOpenMobileMenu }) {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, signOut } = useAuth()
  const { canAccessM1Module } = usePermissions()
  const { notifications, unreadCount, markAllRead } = useNotifications()

  const [searchQuery, setSearchQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)

  const displayName = user?.name || 'Staff Member'
  const displayRole = user?.roleName || 'Staff'
  const displayEmail = user?.email || user?.mobile || ''
  const initials =
    displayName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('') || 'ST'

  const searchRef = useRef(null)
  const notifRef = useRef(null)
  const profileRef = useRef(null)

  const currentNav = useMemo(() => {
    const exactMatch = ALL_M1_NAV_ITEMS.find((item) => item.path === location.pathname)
    if (exactMatch) return exactMatch

    if (location.pathname.startsWith('/jobs/') && location.pathname.endsWith('/edit')) {
      return {
        label: 'Edit Job Requisition',
        section: 'Jobs & Applications',
        modulePrefix: 'TalentPulse CRM',
        description: 'Update skills, rounds, pass marks, and screening weights',
      }
    }
    if (location.pathname.startsWith('/jobs/')) {
      return {
        label: 'Job Details & Applicants',
        section: 'Jobs & Applications',
        modulePrefix: 'TalentPulse CRM',
        description: 'Requisition overview, configured rounds, and applicants',
      }
    }

    return (
      ALL_M1_NAV_ITEMS.find((item) =>
        item.path === '/' ? location.pathname === '/' : location.pathname.startsWith(item.path)
      ) || {
        label: 'TalentPulse CRM',
        section: 'Platform',
        modulePrefix: 'TalentPulse CRM',
        description: 'Recruitment & Staffing CRM',
      }
    )
  }, [location.pathname])

  const searchResults = useMemo(() => {
    const accessibleItems = ALL_M1_NAV_ITEMS.filter((item) =>
      canAccessM1Module(item.moduleKey)
    )
    const query = searchQuery.trim().toLowerCase()
    if (!query) return accessibleItems.slice(0, 6)
    return accessibleItems.filter(
      (item) =>
        item.label.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        item.section.toLowerCase().includes(query)
    )
  }, [searchQuery, canAccessM1Module])

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setSearchOpen(false)
      }
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifOpen(false)
      }
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleQuickJumpSubmit = (event) => {
    event.preventDefault()
    if (searchResults.length > 0) {
      navigate(searchResults[0].path)
      setSearchOpen(false)
      setSearchQuery('')
    }
  }

  const handleLogoutClick = async () => {
    setSigningOut(true)
    setProfileOpen(false)
    await signOut()
    setSigningOut(false)
    navigate('/login', { replace: true })
  }

  return (
    <header className="shrink-0 z-30 bg-white border-b border-[#E2E8F0] shadow-sm">
      <div className="flex h-[72px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left: Mobile drawer button + Breadcrumbs */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="inline-flex lg:hidden crm-icon-btn h-9 w-9"
            aria-label="Open navigation menu"
          >
            <i className="bi bi-list text-lg" aria-hidden="true" />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#64748B] dark:text-slate-400">
              <span className="text-[#2563EB] dark:text-blue-300">
                {currentNav.modulePrefix || 'TalentPulse CRM'}
              </span>
              <i className="bi bi-chevron-right text-[10px]" aria-hidden="true" />
              <span className="truncate">{currentNav.section}</span>
            </div>
            <p className="truncate text-[16px] font-bold text-[#1E3A8A] dark:text-white leading-tight">
              {currentNav.label}
            </p>
          </div>
        </div>

        {/* Right: Quick Search + Notification Bell + Profile Dropdown */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Quick Navigation Search */}
          <div ref={searchRef} className="relative hidden md:block w-56 lg:w-72">
            <form onSubmit={handleQuickJumpSubmit}>
              <i
                className="bi bi-search absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B] dark:text-blue-300 text-xs pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setSearchOpen(true)
                }}
                placeholder="Jump to screen..."
                aria-label="Jump to screen"
                className="crm-input min-h-[38px] bg-[#F5F8FF] pl-8 pr-3 py-1.5"
              />
            </form>

            {searchOpen && (
              <div className="crm-dropdown-enter absolute right-0 mt-2 w-80 rounded-[16px] border border-[#E2E8F0] dark:border-[#1E40AF] bg-white dark:bg-[#102347] shadow-card-hover py-2 z-40">
                <p className="px-4 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400">
                  Quick Navigation
                </p>
                {searchResults.length === 0 ? (
                  <p className="px-4 py-3 text-[12px] text-[#64748B] dark:text-slate-300">
                    No matching screens found.
                  </p>
                ) : (
                  <ul className="max-h-64 overflow-y-auto">
                    {searchResults.map((item) => (
                      <li key={item.path}>
                        <button
                          type="button"
                          onClick={() => {
                            navigate(item.path)
                            setSearchOpen(false)
                            setSearchQuery('')
                          }}
                          className="flex w-full items-start gap-3 px-4 py-2 text-left hover:bg-[#EFF6FF] dark:hover:bg-[#1E3A8A]/60 transition-colors duration-200"
                        >
                          <i
                            className={`bi ${item.icon} text-[#2563EB] dark:text-blue-300 mt-0.5`}
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <p className="text-[14px] font-semibold text-[#0F172A] dark:text-white truncate">
                              {item.label}
                            </p>
                            <p className="text-[12px] text-[#64748B] dark:text-slate-300 truncate">
                              {item.description}
                            </p>
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          {/* Notification Bell Dropdown */}
          <div ref={notifRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((prev) => !prev)
                setProfileOpen(false)
              }}
              className="relative crm-icon-btn"
              aria-label="Open notifications"
              aria-expanded={notifOpen}
            >
              <i className="bi bi-bell text-base text-[#2563EB] dark:text-blue-300" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#2563EB] px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="crm-dropdown-enter absolute right-0 mt-2 w-80 sm:w-96 rounded-[16px] border border-[#E2E8F0] dark:border-[#1E40AF] bg-white dark:bg-[#102347] shadow-card-hover z-40 overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b border-[#E2E8F0] dark:border-[#1E40AF]">
                  <div>
                    <p className="crm-card-title text-[14px]">Notifications</p>
                    <p className="text-[12px] text-[#64748B] dark:text-slate-300">
                      {unreadCount} unread alert(s)
                    </p>
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllRead}
                      className="text-[12px] font-semibold text-[#2563EB] dark:text-blue-300 hover:text-[#1D4ED8] hover:underline transition-colors duration-200"
                    >
                      Mark all read
                    </button>
                  )}
                </div>

                <ul className="divide-y divide-[#E2E8F0] dark:divide-[#1E40AF] max-h-72 overflow-y-auto">
                  {notifications.slice(0, 5).map((item) => (
                    <li
                      key={item.id}
                      className={`px-4 py-3 text-[14px] transition-colors duration-200 ${
                        item.unread
                          ? 'bg-[#EFF6FF] dark:bg-[#1E3A8A]/50'
                          : 'bg-white dark:bg-[#102347]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold text-[#0F172A] dark:text-white">{item.title}</p>
                        <span className="text-[11px] text-[#64748B] dark:text-slate-400 shrink-0">
                          {item.createdAt}
                        </span>
                      </div>
                      <p className="text-[12px] text-[#64748B] dark:text-slate-300 mt-0.5">
                        {item.message}
                      </p>
                    </li>
                  ))}
                </ul>

                <div className="border-t border-[#E2E8F0] dark:border-[#1E40AF] bg-[#F5F8FF] dark:bg-[#0B1733] px-4 py-2.5 text-center">
                  <Link
                    to="/notifications"
                    onClick={() => setNotifOpen(false)}
                    className="text-[12px] font-semibold text-[#2563EB] dark:text-blue-300 hover:underline"
                  >
                    View all notifications
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* User Profile Menu */}
          <div ref={profileRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setProfileOpen((prev) => !prev)
                setNotifOpen(false)
              }}
              className="flex items-center gap-2.5 rounded-[10px] border border-[#E2E8F0] dark:border-[#1E40AF] bg-white dark:bg-[#0B1733] px-2.5 py-1.5 hover:bg-[#EFF6FF] hover:border-[#DBEAFE] dark:hover:bg-[#1E3A8A] transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-[#2563EB]/15"
              aria-label="Open user profile menu"
              aria-expanded={profileOpen}
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#EFF6FF] dark:bg-[#2563EB] text-[12px] font-bold text-[#2563EB] dark:text-white border border-[#DBEAFE] dark:border-blue-400">
                {initials}
              </div>
              <div className="hidden sm:block text-left leading-tight">
                <p className="text-[12px] font-semibold text-[#0F172A] dark:text-white">
                  {displayName}
                </p>
                <p className="text-[11px] font-medium text-[#64748B] dark:text-slate-300">
                  {displayRole}
                </p>
              </div>
              <i className="bi bi-chevron-down text-[11px] text-[#64748B]" aria-hidden="true" />
            </button>

            {profileOpen && (
              <div className="crm-dropdown-enter absolute right-0 mt-2 w-60 rounded-[16px] border border-[#E2E8F0] dark:border-[#1E40AF] bg-white dark:bg-[#102347] shadow-card-hover py-1.5 z-40">
                <div className="px-4 py-2.5 border-b border-[#E2E8F0] dark:border-[#1E40AF]">
                  <p className="text-[14px] font-bold text-[#1E3A8A] dark:text-white">
                    {displayName}
                  </p>
                  <p className="text-[12px] text-[#64748B] dark:text-slate-300 truncate">
                    {displayEmail}
                  </p>
                </div>

                <Link
                  to="/settings"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2 text-[14px] text-[#0F172A] dark:text-slate-200 hover:bg-[#EFF6FF] dark:hover:bg-[#1E3A8A]/60 hover:text-[#2563EB] transition-colors duration-200"
                >
                  <i className="bi bi-building-gear text-[#2563EB] dark:text-blue-300" aria-hidden="true" />
                  <span>Company Settings</span>
                </Link>
                <Link
                  to="/audit-logs"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2 text-[14px] text-[#0F172A] dark:text-slate-200 hover:bg-[#EFF6FF] dark:hover:bg-[#1E3A8A]/60 hover:text-[#2563EB] transition-colors duration-200"
                >
                  <i className="bi bi-journal-text text-[#2563EB] dark:text-blue-300" aria-hidden="true" />
                  <span>Audit Logs</span>
                </Link>
                <Link
                  to="/subscription"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2 text-[14px] text-[#0F172A] dark:text-slate-200 hover:bg-[#EFF6FF] dark:hover:bg-[#1E3A8A]/60 hover:text-[#2563EB] transition-colors duration-200"
                >
                  <i className="bi bi-credit-card-2-front text-[#2563EB] dark:text-blue-300" aria-hidden="true" />
                  <span>Subscription</span>
                </Link>

                <div className="my-1 border-t border-[#E2E8F0] dark:border-[#1E40AF]" />

                <button
                  type="button"
                  disabled={signingOut}
                  onClick={handleLogoutClick}
                  className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-[14px] font-semibold text-[#B91C1C] dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 disabled:opacity-60 transition-colors duration-200"
                >
                  <i className="bi bi-box-arrow-right" aria-hidden="true" />
                  <span>{signingOut ? 'Signing out...' : 'Switch Role / Sign Out'}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
