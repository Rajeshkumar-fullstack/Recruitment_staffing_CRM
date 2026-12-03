import React from 'react';

/**
 * Page-level M3 Candidates sub-header with title, action buttons, and underline tabs
 * (All Candidates · Talent Pool) matching the M3 desktop and mobile layout references.
 */
export default function CandidatesModuleHeader({
  title = 'Candidates',
  subtitle,
  activeTab = 'database',
  onNavigateTab,
  candidatesCount,
  poolsCount,
  secondaryAction,
  primaryAction,
}) {
  return (
    <div className="space-y-4" data-testid="candidates-module-header">
      {/* Title Row + Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-bold text-[#1E293B] tracking-tight">
              {title}
            </h1>
          </div>
          {subtitle && (
            <p className="text-xs sm:text-sm text-[#64748B] mt-0.5 truncate">
              {subtitle}
            </p>
          )}
        </div>

        {(secondaryAction || primaryAction) && (
          <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
            {secondaryAction}
            {primaryAction}
          </div>
        )}
      </div>

      {/* Underline Module Tabs */}
      <nav
        aria-label="Candidates Views"
        className="flex items-center gap-6 border-b border-[#E2E8F0] overflow-x-auto crm-scrollbar"
      >
        <button
          type="button"
          onClick={() => onNavigateTab?.('database')}
          aria-current={activeTab === 'database' ? 'page' : undefined}
          className={`relative inline-flex items-center gap-2 pb-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap -mb-px ${
            activeTab === 'database'
              ? 'border-[#2563EB] text-[#2563EB]'
              : 'border-transparent text-[#64748B] hover:text-[#1E293B] hover:border-[#CBD5E1]'
          }`}
        >
          <span>All Candidates</span>
          {typeof candidatesCount === 'number' && (
            <span
              className={`px-2 py-0.5 text-[11px] font-bold rounded-full ${
                activeTab === 'database'
                  ? 'bg-[#EFF6FF] text-[#2563EB]'
                  : 'bg-[#F1F5F9] text-[#64748B]'
              }`}
            >
              {candidatesCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab?.('talent-pool')}
          aria-current={activeTab === 'talent-pool' ? 'page' : undefined}
          className={`relative inline-flex items-center gap-2 pb-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap -mb-px ${
            activeTab === 'talent-pool'
              ? 'border-[#2563EB] text-[#2563EB]'
              : 'border-transparent text-[#64748B] hover:text-[#1E293B] hover:border-[#CBD5E1]'
          }`}
        >
          <span>Talent Pool</span>
          {typeof poolsCount === 'number' && (
            <span
              className={`px-2 py-0.5 text-[11px] font-bold rounded-full ${
                activeTab === 'talent-pool'
                  ? 'bg-[#EFF6FF] text-[#2563EB]'
                  : 'bg-[#F1F5F9] text-[#64748B]'
              }`}
            >
              {poolsCount}
            </span>
          )}
        </button>
      </nav>
    </div>
  );
}
