import React, { useState, useMemo, useEffect } from 'react';
import DataTableHeader from './DataTableHeader';
import DataTableRow from './DataTableRow';
import DataTableToolbar from './DataTableToolbar';
import DataTablePagination from './DataTablePagination';
import StatusBadge from './StatusBadge';
import RowActions from './RowActions';
import useIsMobile from './useIsMobile';

/**
 * Enterprise Reusable Shared DataTable Component
 * 
 * 100% Domain-Agnostic & Modular.
 * Supports:
 * - Dynamic columns & data via props
 * - Client-side & controlled search
 * - Multi-attribute ascending/descending sorting
 * - Pagination with customizable rows-per-page
 * - Row selection & indeterminate "Select All"
 * - Selected row counts & contextual batch actions
 * - Dynamic status badge presets
 * - Custom action buttons & dropdown menus
 * - Skeleton loading state
 * - Empty data illustration state
 * - Custom cell rendering via col.render(val, row, idx)
 * - Fully responsive layout (Desktop, Tablet, Mobile)
 */
export default function DataTable({
  data = [],
  columns = [],
  keyField = 'id',
  title,
  subtitle,
  badge,
  // Search
  searchable = true,
  searchPlaceholder = 'Search records...',
  searchValue,
  onSearchChange,
  searchFields,
  // Selection
  selectable = false,
  selectedKeys,
  onSelectionChange,
  batchActions,
  // Toolbar slots
  filters,
  mobileQuickFilters,
  activeFilterCount = 0,
  actions,
  hasActiveFilters = false,
  onResetFilters,
  // Responsive Mobile Card Renderer
  mobileCardRender,
  // States
  loading = false,
  emptyMessage = 'No records found matching your query.',
  emptyTitle = 'No Records Found',
  emptyIcon = 'bi-inbox',
  // Pagination
  pagination = true,
  defaultPageSize = 10,
  pageSize: propPageSize,
  pageSizeOptions = [10, 25, 50, 100],
  // Styling & Callbacks
  onRowClick,
  striped = false,
  className = '',
}) {
  const isMobile = useIsMobile();
  const showMobileCards = Boolean(mobileCardRender && isMobile);
  // --- Internal State (Uncontrolled Fallbacks) ---
  const [internalSearch, setInternalSearch] = useState('');
  const [sortColumn, setSortColumn] = useState(null);
  const [sortDirection, setSortDirection] = useState('asc'); // 'asc' | 'desc'
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(propPageSize || defaultPageSize);
  const [internalSelectedKeys, setInternalSelectedKeys] = useState(new Set());

  // Search resolution
  const query = searchValue !== undefined ? searchValue : internalSearch;
  const handleSearchChange = (newVal) => {
    setCurrentPage(1); // Always return to first page on search
    if (onSearchChange) {
      onSearchChange(newVal);
    } else {
      setInternalSearch(newVal);
    }
  };

  // Sync propPageSize if provided from outside
  useEffect(() => {
    if (propPageSize !== undefined) {
      setPageSize(propPageSize);
      setCurrentPage(1);
    }
  }, [propPageSize]);

  // Reset to page 1 whenever search query, data, or active filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [query, data, hasActiveFilters]);

  // Selection resolution
  const isControlledSelection = selectedKeys !== undefined;
  const activeSelectedKeys = useMemo(() => {
    return isControlledSelection ? new Set(selectedKeys) : internalSelectedKeys;
  }, [isControlledSelection, selectedKeys, internalSelectedKeys]);

  const updateSelection = (newSet) => {
    if (!isControlledSelection) {
      setInternalSelectedKeys(newSet);
    }
    if (onSelectionChange) {
      const selectedRows = data.filter((row) =>
        newSet.has(row[keyField])
      );
      onSelectionChange(Array.from(newSet), selectedRows);
    }
  };

  const handleSelectRow = (rowId, checked) => {
    const next = new Set(activeSelectedKeys);
    if (checked) {
      next.add(rowId);
    } else {
      next.delete(rowId);
    }
    updateSelection(next);
  };

  // Sorting handler
  const handleSort = (colKey) => {
    if (sortColumn === colKey) {
      if (sortDirection === 'asc') {
        setSortDirection('desc');
      } else {
        // Reset sort to neutral
        setSortColumn(null);
        setSortDirection('asc');
      }
    } else {
      setSortColumn(colKey);
      setSortDirection('asc');
    }
  };

  // --- Filtering & Searching Pipeline ---
  const filteredData = useMemo(() => {
    if (!query || !query.trim()) return data;
    const lowerQuery = query.toLowerCase().trim();

    return data.filter((item) => {
      // If searchFields are specified, search only those fields; otherwise check all visible columns
      const fieldsToCheck = searchFields || columns.map((c) => c.key);

      return fieldsToCheck.some((key) => {
        const val = item[key];
        if (val === null || val === undefined) return false;
        if (typeof val === 'string' || typeof val === 'number') {
          return String(val).toLowerCase().includes(lowerQuery);
        }
        if (Array.isArray(val)) {
          return val.some((v) => String(v).toLowerCase().includes(lowerQuery));
        }
        return false;
      });
    });
  }, [data, query, searchFields, columns]);

  // --- Sorting Pipeline ---
  const sortedData = useMemo(() => {
    if (!sortColumn) return filteredData;

    const columnDef = columns.find((c) => c.key === sortColumn);

    return [...filteredData].sort((a, b) => {
      let valA = columnDef?.sortAccessor ? columnDef.sortAccessor(a) : a[sortColumn];
      let valB = columnDef?.sortAccessor ? columnDef.sortAccessor(b) : b[sortColumn];

      if (valA === valB) return 0;
      if (valA === null || valA === undefined) return 1;
      if (valB === null || valB === undefined) return -1;

      // Numeric comparison
      if (typeof valA === 'number' && typeof valB === 'number') {
        return sortDirection === 'asc' ? valA - valB : valB - valA;
      }

      // Date comparison (auto-detected if format matches ISO/date string)
      const dateA = Date.parse(valA);
      const dateB = Date.parse(valB);
      if (!isNaN(dateA) && !isNaN(dateB) && typeof valA === 'string' && (valA.includes('-') || valA.includes('/'))) {
        return sortDirection === 'asc' ? dateA - dateB : dateB - dateA;
      }

      // String comparison
      const strA = String(valA).toLowerCase();
      const strB = String(valB).toLowerCase();
      return sortDirection === 'asc'
        ? strA.localeCompare(strB)
        : strB.localeCompare(strA);
    });
  }, [filteredData, sortColumn, sortDirection, columns]);

  // --- Pagination Pipeline ---
  const totalPages = Math.max(1, Math.ceil(sortedData.length / pageSize));

  // Ensure current page does not exceed totalPages when records shrink
  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedData = useMemo(() => {
    if (!pagination) return sortedData;
    const start = (currentPage - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, pagination, currentPage, pageSize]);

  // --- Select All Handlers for Visible Rows ---
  const visibleRowIds = useMemo(
    () => paginatedData.map((row) => row[keyField]),
    [paginatedData, keyField]
  );

  const allVisibleSelected =
    visibleRowIds.length > 0 &&
    visibleRowIds.every((id) => activeSelectedKeys.has(id));

  const someVisibleSelected =
    visibleRowIds.some((id) => activeSelectedKeys.has(id)) &&
    !allVisibleSelected;

  const handleSelectAll = (checked) => {
    const next = new Set(activeSelectedKeys);
    if (checked) {
      visibleRowIds.forEach((id) => next.add(id));
    } else {
      visibleRowIds.forEach((id) => next.delete(id));
    }
    updateSelection(next);
  };

  return (
    <div
      className={`bg-white rounded-xl border border-[#E2E8F0] shadow-sm font-sans flex flex-col overflow-hidden ${className}`}
    >
      {/* Optional Card Header (Title & Actions) */}
      {(title || subtitle || actions) && (
        <div className="px-6 py-4 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              {title && (
                <h3 className="text-base font-bold text-[#1E293B] tracking-tight">
                  {title}
                </h3>
              )}
              {badge}
            </div>
            {subtitle && (
              <p className="text-xs text-[#64748B] mt-0.5">{subtitle}</p>
            )}
          </div>
        </div>
      )}

      {/* Toolbar: Search, Filters, and Batch Actions */}
      {searchable && (
        <DataTableToolbar
          searchQuery={query}
          onSearchChange={handleSearchChange}
          searchPlaceholder={searchPlaceholder}
          selectedCount={activeSelectedKeys.size}
          totalCount={sortedData.length}
          batchActions={batchActions}
          filters={filters}
          mobileQuickFilters={mobileQuickFilters}
          activeFilterCount={activeFilterCount}
          actions={actions}
          hasActiveFilters={hasActiveFilters}
          onResetFilters={onResetFilters}
        />
      )}

      {/* Responsive Viewport Container: Compact Mobile Cards vs Desktop Table */}
      {showMobileCards ? (
        <div
          data-testid="datatable-mobile-cards"
          className="p-3 space-y-2.5 bg-[#F8FAFC]/70"
        >
          {selectable && paginatedData.length > 0 && !loading && (
            <div className="flex items-center justify-between px-1 pb-1 text-xs text-[#64748B]">
              <label className="inline-flex items-center gap-2 font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={allVisibleSelected}
                  onChange={(e) => handleSelectAll(e.target.checked)}
                  className="w-4 h-4 text-[#2563EB] bg-white border-[#E2E8F0] rounded focus:ring-2 focus:ring-[#2563EB]/20 cursor-pointer"
                  aria-label="Select all rows"
                />
                <span>Select all on page ({paginatedData.length})</span>
              </label>
              <span>{sortedData.length} total</span>
            </div>
          )}

          {loading ? (
            Array.from({ length: Math.min(pageSize, 5) }).map((_, i) => (
              <div
                key={`mobile-skeleton-${i}`}
                className="bg-white rounded-xl border border-[#E2E8F0] p-3.5 space-y-2.5 animate-pulse"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="h-4 bg-[#E2E8F0] rounded w-1/2"></div>
                  <div className="h-5 bg-[#E2E8F0] rounded-full w-16"></div>
                </div>
                <div className="h-3 bg-[#E2E8F0] rounded w-2/3"></div>
                <div className="h-6 bg-[#E2E8F0] rounded w-full"></div>
              </div>
            ))
          ) : paginatedData.length > 0 ? (
            paginatedData.map((row, idx) => {
              const rowId = row[keyField] ?? idx;
              const isSelected = activeSelectedKeys.has(rowId);
              const handleCardClick = (e) => {
                if (
                  e.target.closest('input[type="checkbox"]') ||
                  e.target.closest('button') ||
                  e.target.closest('a') ||
                  e.target.closest('[data-prevent-row-click]')
                ) {
                  return;
                }
                onRowClick?.(row, idx);
              };

              return (
                <div
                  key={rowId}
                  onClick={handleCardClick}
                  className={`bg-white rounded-xl border transition-all p-3.5 shadow-2xs ${
                    isSelected
                      ? 'border-[#2563EB] ring-1 ring-[#2563EB]/20 bg-[#EFF6FF]/30'
                      : 'border-[#E2E8F0] hover:border-[#CBD5E1]'
                  } ${onRowClick ? 'cursor-pointer' : ''}`}
                >
                  {mobileCardRender(row, {
                    isSelected,
                    onToggleSelect: (checked) => handleSelectRow(rowId, checked),
                    rowIndex: idx,
                  })}
                </div>
              );
            })
          ) : (
            <div className="bg-white rounded-xl border border-[#E2E8F0] px-5 py-10 text-center">
              <div className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-[#64748B] mb-2.5">
                <i className={`bi ${emptyIcon} text-lg`}></i>
              </div>
              <h4 className="text-sm font-semibold text-[#1E293B]">
                {emptyTitle}
              </h4>
              <p className="text-xs text-[#64748B] mt-1 max-w-xs mx-auto">
                {emptyMessage}
              </p>
              {hasActiveFilters && onResetFilters && (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-white border border-[#E2E8F0] text-[#1E293B] hover:bg-[#F8FAFC] transition-colors"
                >
                  <i className="bi bi-arrow-counterclockwise"></i>
                  Reset Filters
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
      <div className="overflow-x-auto crm-scrollbar">
        <table className="w-full text-left border-collapse" role="table">
          <DataTableHeader
            columns={columns}
            sortColumn={sortColumn}
            sortDirection={sortDirection}
            onSort={handleSort}
            selectable={selectable}
            allSelected={allVisibleSelected}
            someSelected={someVisibleSelected}
            onSelectAll={handleSelectAll}
          />

          <tbody className="divide-y divide-[#E2E8F0]">
            {loading ? (
              // 12. Skeleton Loading Rows
              Array.from({ length: pageSize }).map((_, i) => (
                <tr key={`skeleton-${i}`} className="animate-pulse">
                  {selectable && (
                    <td className="w-12 min-w-[48px] px-3 py-3.5 text-center">
                      <div className="w-4 h-4 bg-[#E2E8F0] rounded mx-auto"></div>
                    </td>
                  )}
                  {columns.map((col, j) => (
                    <td key={`skeleton-cell-${j}`} className="px-3 py-3.5">
                      <div
                        className="h-4 bg-[#E2E8F0] rounded"
                        style={{
                          width: `${Math.floor(Math.random() * 40 + 50)}%`,
                        }}
                      ></div>
                    </td>
                  ))}
                </tr>
              ))
            ) : paginatedData.length > 0 ? (
              // Data Rows
              paginatedData.map((row, idx) => {
                const rowId = row[keyField] ?? idx;
                return (
                  <DataTableRow
                    key={rowId}
                    row={row}
                    rowIndex={idx}
                    columns={columns}
                    keyField={keyField}
                    selectable={selectable}
                    isSelected={activeSelectedKeys.has(rowId)}
                    onSelectRow={handleSelectRow}
                    onRowClick={onRowClick}
                    striped={striped}
                  />
                );
              })
            ) : (
              // 13. Empty Data State
              <tr>
                <td
                  colSpan={columns.length + (selectable ? 1 : 0)}
                  className="px-6 py-12 text-center"
                >
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-[#64748B] mb-3">
                    <i className={`bi ${emptyIcon} text-xl`}></i>
                  </div>
                  <h4 className="text-sm font-semibold text-[#1E293B]">
                    {emptyTitle}
                  </h4>
                  <p className="text-xs text-[#64748B] mt-1 max-w-sm mx-auto">
                    {emptyMessage}
                  </p>
                  {hasActiveFilters && onResetFilters && (
                    <button
                      type="button"
                      onClick={onResetFilters}
                      className="mt-3.5 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-white border border-[#E2E8F0] text-[#1E293B] hover:bg-[#F8FAFC] transition-colors"
                    >
                      <i className="bi bi-arrow-counterclockwise"></i>
                      Reset Filters
                    </button>
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      )}

      {/* 5. Pagination Footer */}
      {pagination && (
        <DataTablePagination
          currentPage={currentPage}
          totalItems={sortedData.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={(newSize) => {
            setPageSize(newSize);
            setCurrentPage(1);
          }}
          pageSizeOptions={pageSizeOptions}
          selectedCount={activeSelectedKeys.size}
        />
      )}
    </div>
  );
}
