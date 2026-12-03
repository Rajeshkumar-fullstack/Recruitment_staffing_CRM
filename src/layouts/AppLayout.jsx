import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from '../components/navigation/Sidebar'
import Header from '../components/navigation/Header'

/**
 * Shared Application Layout for M1 Platform (#F5F8FF light page, #0B1733 dark page).
 * Follows 8-pt spacing grid with 1440px laptop max-width container.
 */
export default function AppLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  return (
    <div className="h-dvh overflow-hidden flex bg-[#F5F8FF] text-[#0F172A]">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <Header onOpenMobileMenu={() => setMobileMenuOpen(true)} />

        <div className="flex-1 overflow-y-auto overflow-x-hidden overscroll-contain [scrollbar-gutter:stable] flex flex-col">
          <main className="flex-1 p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-[1440px] crm-page-enter">
              <Outlet />
            </div>
          </main>

          <footer className="border-t border-[#E2E8F0] bg-white px-4 py-3 sm:px-6 lg:px-8 text-[12px] font-medium text-[#64748B]">
            <div className="mx-auto max-w-[1440px] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
              <span>TalentPulse CRM · Platform</span>
              <span>Enterprise Blue &amp; White Design System · Django REST Framework Ready</span>
            </div>
          </footer>
        </div>
      </div>
    </div>
  )
}
