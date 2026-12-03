import React, { useEffect, useRef } from 'react';

/**
 * DataTableHeader Component
 * Renders the table column headers, sorting indicators, and select-all checkbox.
 */
export default function DataTableHeader({
  columns = [],
  sortColumn,
  sortDirection,
  onSort,
  selectable = false,
  allSelected = false,
  someSelected = false,
  onSelectAll,
}) {
  const checkboxRef = useRef(null);

  // Synchronize indeterminate checkbox state for partial selection
  useEffect(() => {
    if (checkboxRef.current) {
      checkboxRef.current.indeterminate = someSelected && !allSelected;
    }
  }, [someSelected, allSelected]);

  return (
    <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] select-none">
      <tr>
        {/* Select All Checkbox Header */}
        {selectable && (
          <th scope="col" className="w-12 min-w-[48px] px-3 py-3.5 text-center">
            <label className="inline-flex items-center justify-center cursor-pointer">
              <input
                ref={checkboxRef}
                type="checkbox"
                checked={allSelected}
                onChange={(e) => onSelectAll?.(e.target.checked)}
                className="w-4 h-4 text-[#2563EB] bg-white border-[#E2E8F0] rounded focus:ring-2 focus:ring-[#2563EB]/20 focus:ring-offset-0 cursor-pointer transition-colors"
                aria-label="Select all rows"
              />
            </label>
          </th>
        )}

        {/* Column Headers */}
        {columns.map((col) => {
          const isSorted = sortColumn === col.key;
          const isSortable = col.sortable !== false;
          const alignment =
            col.align === 'center'
              ? 'text-center'
              : col.align === 'right'
              ? 'text-right'
              : 'text-left';

          return (
            <th
              key={col.key}
              scope="col"
              style={{ width: col.width, minWidth: col.minWidth }}
              className={`px-3 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#64748B] align-middle whitespace-nowrap ${alignment} ${
                col.headerClassName || col.className || ''
              }`}
            >
              {col.headerRender ? (
                col.headerRender(col, { isSorted, sortDirection })
              ) : isSortable ? (
                <button
                  type="button"
                  onClick={() => onSort?.(col.key)}
                  className={`inline-flex items-center gap-1.5 group hover:text-[#1E293B] transition-colors focus:outline-none ${
                    col.align === 'right'
                      ? 'flex-row-reverse'
                      : col.align === 'center'
                      ? 'justify-center w-full'
                      : ''
                  }`}
                >
                  <span>{col.label}</span>
                  <span className="flex items-center text-xs">
                    {isSorted ? (
                      sortDirection === 'asc' ? (
                        <i className="bi bi-arrow-up text-[#2563EB] font-bold"></i>
                      ) : (
                        <i className="bi bi-arrow-down text-[#2563EB] font-bold"></i>
                      )
                    ) : (
                      <i className="bi bi-arrow-down-up text-[#64748B]/40 group-hover:text-[#64748B] transition-colors"></i>
                    )}
                  </span>
                </button>
              ) : (
                <span>{col.label}</span>
              )}
            </th>
          );
        })}
      </tr>
    </thead>
  );
}
