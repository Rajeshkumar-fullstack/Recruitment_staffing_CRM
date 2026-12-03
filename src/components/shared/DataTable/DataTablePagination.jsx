import React from 'react';

/**
 * DataTablePagination Component
 * Displays record counts, page size changer, and accessible page navigation buttons.
 */
export default function DataTablePagination({
  currentPage = 1,
  totalItems = 0,
  pageSize = 10,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 25, 50, 100],
  selectedCount = 0,
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);

  // Generate page numbers with responsive windowing
  const getPageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;

    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      let start = Math.max(1, currentPage - 2);
      let end = Math.min(totalPages, currentPage + 2);

      if (currentPage <= 3) {
        start = 1;
        end = 5;
      } else if (currentPage >= totalPages - 2) {
        start = totalPages - 4;
        end = totalPages;
      }

      for (let i = start; i <= end; i++) {
        pages.push(i);
      }
    }
    return pages;
  };

  return (
    <div
      data-testid="datatable-pagination"
      className="p-4 bg-white border-t border-[#E2E8F0] flex flex-col md:flex-row md:items-center justify-between gap-4 select-none font-sans"
    >
      {/* Left section: Records count summary, Page indicator & row selection count */}
      <div className="flex flex-wrap items-center gap-3 text-xs text-[#64748B]">
        <span>
          Showing <span className="font-semibold text-[#1E293B]">{startItem}</span> to{' '}
          <span className="font-semibold text-[#1E293B]">{endItem}</span> of{' '}
          <span className="font-semibold text-[#1E293B]">{totalItems}</span> records
        </span>

        <span className="text-[#CBD5E1] hidden sm:inline">•</span>

        {/* Current page and total pages (e.g., Page 1 of 2) */}
        <span className="font-semibold text-[#1E293B]" data-testid="page-indicator">
          Page {currentPage} of {totalPages}
        </span>

        {selectedCount > 0 && (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#2563EB]/10 text-[#2563EB] font-semibold">
            <i className="bi bi-check2"></i>
            {selectedCount} of {totalItems} selected
          </span>
        )}
      </div>

      {/* Right section: Page size changer & Navigation buttons */}
      <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 sm:gap-4">
        {/* Rows Per Page Selector (10, 25, 50, 100) */}
        {pageSizeOptions && pageSizeOptions.length > 0 && (
          <div className="flex items-center gap-2 text-xs text-[#64748B]">
            <label htmlFor="crm-page-size" className="whitespace-nowrap font-medium">
              Rows per page:
            </label>
            <select
              id="crm-page-size"
              aria-label="Rows per page"
              value={pageSize}
              onChange={(e) => onPageSizeChange?.(Number(e.target.value))}
              className="py-1 px-2.5 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[#1E293B] font-semibold focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] transition-colors cursor-pointer"
            >
              {pageSizeOptions.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Page Navigation Controls */}
        <nav aria-label="Pagination" className="inline-flex items-center gap-1.5">
          {/* Jump to First Page */}
          <button
            type="button"
            onClick={() => onPageChange?.(1)}
            disabled={currentPage <= 1}
            aria-label="First page"
            title="First page"
            className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#64748B] hover:text-[#1E293B] hover:bg-[#F8FAFC] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <i className="bi bi-chevron-double-left text-xs"></i>
          </button>

          {/* Previous Page Button with icon and text */}
          <button
            type="button"
            onClick={() => onPageChange?.(currentPage - 1)}
            disabled={currentPage <= 1}
            aria-label="Previous page"
            title="Previous page"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#E2E8F0] bg-white text-[#1E293B] hover:bg-[#F8FAFC] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <i className="bi bi-chevron-left text-xs"></i>
            <span>Previous</span>
          </button>

          {/* Direct Page Numbers */}
          <div className="inline-flex items-center gap-1">
            {getPageNumbers().map((page) => {
              const isActive = page === currentPage;
              return (
                <button
                  key={page}
                  type="button"
                  onClick={() => onPageChange?.(page)}
                  aria-current={isActive ? 'page' : undefined}
                  aria-label={`Page ${page}`}
                  className={`min-w-8 h-8 px-2 inline-flex items-center justify-center rounded-lg text-xs font-semibold transition-colors ${
                    isActive
                      ? 'bg-[#2563EB] text-white shadow-sm'
                      : 'border border-[#E2E8F0] bg-white text-[#1E293B] hover:bg-[#F8FAFC]'
                  }`}
                >
                  {page}
                </button>
              );
            })}
          </div>

          {/* Next Page Button with icon and text */}
          <button
            type="button"
            onClick={() => onPageChange?.(currentPage + 1)}
            disabled={currentPage >= totalPages}
            aria-label="Next page"
            title="Next page"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#E2E8F0] bg-white text-[#1E293B] hover:bg-[#F8FAFC] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <span>Next</span>
            <i className="bi bi-chevron-right text-xs"></i>
          </button>

          {/* Jump to Last Page */}
          <button
            type="button"
            onClick={() => onPageChange?.(totalPages)}
            disabled={currentPage >= totalPages}
            aria-label="Last page"
            title="Last page"
            className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#64748B] hover:text-[#1E293B] hover:bg-[#F8FAFC] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <i className="bi bi-chevron-double-right text-xs"></i>
          </button>
        </nav>
      </div>
    </div>
  );
}
