import Button from './Button'

/**
 * Reusable Blue & White pagination bar for tables and lists.
 */
export default function Pagination({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  if (totalItems === 0) return null

  const start = (currentPage - 1) * pageSize + 1
  const end = Math.min(totalItems, currentPage * pageSize)

  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-4 sm:px-6 py-3.5 border-t border-[#E2E8F0] dark:border-[#1E40AF] bg-white dark:bg-[#102347] rounded-b-[16px]">
      <p className="text-[12px] font-semibold text-[#64748B] dark:text-slate-300">
        Showing <span className="text-[#0F172A] dark:text-white">{start}</span>–
        <span className="text-[#0F172A] dark:text-white">{end}</span> of{' '}
        <span className="text-[#0F172A] dark:text-white">{totalItems}</span> records
      </p>

      <div className="flex flex-wrap items-center gap-1.5">
        <Button
          size="sm"
          variant="secondary"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          icon="bi-chevron-left"
        >
          Prev
        </Button>
        {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => (
          <button
            key={page}
            type="button"
            onClick={() => onPageChange(page)}
            className={`h-8 min-w-[32px] rounded-[10px] px-2 text-[12px] font-semibold transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-[#2563EB]/15 ${
              page === currentPage
                ? 'bg-[#2563EB] text-white shadow-sm'
                : 'border border-[#E2E8F0] dark:border-[#1E40AF] bg-white dark:bg-[#0B1733] text-[#1E3A8A] dark:text-slate-200 hover:bg-[#EFF6FF] hover:text-[#2563EB]'
            }`}
          >
            {page}
          </button>
        ))}
        <Button
          size="sm"
          variant="secondary"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
        >
          Next <i className="bi bi-chevron-right text-[11px]" aria-hidden="true" />
        </Button>
      </div>
    </div>
  )
}
