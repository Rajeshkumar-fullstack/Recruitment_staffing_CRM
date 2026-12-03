import React, { useState } from 'react';
import useIsMobile from './useIsMobile';

/**
 * DataTableToolbar Component
 * Renders search bar, filter slots, batch action controls, and view actions.
 * On mobile viewports, provides a compact search bar with an easy-to-tap filter panel.
 */
export default function DataTableToolbar({
  searchQuery = '',
  onSearchChange,
  searchPlaceholder = 'Search records...',
  selectedCount = 0,
  batchActions,
  filters,
  mobileQuickFilters,
  activeFilterCount = 0,
  actions,
  onResetFilters,
  hasActiveFilters = false,
}) {
  const isMobile = useIsMobile();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  return (
    <div className="p-3.5 sm:p-4 bg-white border-b border-[#E2E8F0] flex flex-col gap-3 font-sans">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Left section: Search bar & Filter controls */}
        <div className="flex flex-1 flex-wrap items-center gap-2.5 min-w-0">
          {/* Search Input with Bootstrap Icon */}
          <div className="relative w-full md:w-72 lg:w-80 shrink-0">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-[#64748B]">
              <i className="bi bi-search text-sm"></i>
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange?.(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full h-9 pl-9 pr-8 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[#1E293B] placeholder-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange?.('')}
                className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-[#64748B] hover:text-[#1E293B] transition-colors"
                title="Clear search"
              >
                <i className="bi bi-x-circle-fill text-xs"></i>
              </button>
            )}
          </div>

          {/* Mobile: Compact Filter Toggle Button */}
          {isMobile && filters && (
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((prev) => !prev)}
              aria-expanded={mobileFiltersOpen}
              className={`h-9 inline-flex items-center gap-1.5 px-3 text-xs font-semibold rounded-lg border transition-colors shrink-0 ${
                mobileFiltersOpen || hasActiveFilters
                  ? 'bg-[#EFF6FF] text-[#2563EB] border-[#BFDBFE]'
                  : 'bg-[#F8FAFC] text-[#1E293B] border-[#E2E8F0]'
              }`}
            >
              <i className="bi bi-sliders"></i>
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-[#2563EB] text-white">
                  {activeFilterCount}
                </span>
              )}
            </button>
          )}

          {/* Desktop: Dynamic Filter Controls Inline */}
          {!isMobile && filters && (
            <div className="flex items-center gap-2 flex-wrap">
              {filters}
            </div>
          )}

          {/* Clear Filters Button */}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="h-9 inline-flex items-center gap-1.5 px-3 text-xs font-semibold text-[#64748B] hover:text-[#1E293B] hover:bg-[#F8FAFC] rounded-lg border border-[#E2E8F0] transition-colors shrink-0"
              title="Reset active filters"
            >
              <i className="bi bi-arrow-counterclockwise"></i>
              Reset
            </button>
          )}
        </div>

        {/* Right section: Batch Actions OR Default Actions */}
        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0 flex-wrap w-full md:w-auto justify-between md:justify-end">
          {selectedCount > 0 ? (
            <div className="flex items-center gap-2 bg-[#F8FAFC] px-3 py-1.5 rounded-lg border border-[#2563EB]/30 animate-fadeIn w-full md:w-auto justify-between md:justify-start">
              <span className="text-xs font-semibold text-[#2563EB] flex items-center gap-1.5">
                <i className="bi bi-check2-circle text-sm font-bold"></i>
                {selectedCount} selected
              </span>
              <div className="h-4 w-px bg-[#E2E8F0] mx-1 hidden sm:block"></div>
              {batchActions ? (
                batchActions
              ) : (
                <span className="text-xs text-[#64748B]">Batch ready</span>
              )}
            </div>
          ) : (
            actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>
          )}
        </div>
      </div>

      {/* Mobile: Quick Filter Chips Row (always 1-tap accessible) */}
      {isMobile && mobileQuickFilters && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 crm-scrollbar">
          {mobileQuickFilters}
        </div>
      )}

      {/* Mobile: Expandable Filter Panel */}
      {isMobile && filters && mobileFiltersOpen && (
        <div
          data-testid="mobile-filters-panel"
          className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] grid grid-cols-1 gap-2.5"
        >
          {filters}
        </div>
      )}
    </div>
  );
}
