import React from 'react';
import StatusBadge from './StatusBadge';
import RowActions from './RowActions';

/**
 * DataTableRow Component
 * Renders individual table rows, custom cell renderers, dynamic status badges, and row selection.
 */
export default function DataTableRow({
  row,
  columns = [],
  isSelected = false,
  onSelectRow,
  selectable = false,
  keyField = 'id',
  onRowClick,
  rowIndex,
  striped = false,
}) {
  const rowId = row[keyField] ?? rowIndex;

  const handleRowClick = (e) => {
    // Avoid triggering row click when user interacts with checkboxes, buttons, links, or action dropdowns
    if (
      e.target.closest('input[type="checkbox"]') ||
      e.target.closest('button') ||
      e.target.closest('a') ||
      e.target.closest('[data-prevent-row-click]')
    ) {
      return;
    }
    onRowClick?.(row, rowIndex);
  };

  const rowBaseBg = striped && rowIndex % 2 === 1 ? 'bg-[#F8FAFC]/60' : 'bg-white';

  return (
    <tr
      onClick={handleRowClick}
      className={`border-b border-[#E2E8F0] transition-colors ${
        isSelected
          ? 'bg-[#2563EB]/5 hover:bg-[#2563EB]/10'
          : `${rowBaseBg} hover:bg-[#F8FAFC]`
      } ${onRowClick ? 'cursor-pointer' : ''}`}
    >
      {/* Row Selection Checkbox */}
      {selectable && (
        <td className="w-12 min-w-[48px] px-3 py-3.5 text-center">
          <label className="inline-flex items-center justify-center cursor-pointer">
            <input
              type="checkbox"
              checked={isSelected}
              onChange={(e) => onSelectRow?.(rowId, e.target.checked)}
              className="w-4 h-4 text-[#2563EB] bg-white border-[#E2E8F0] rounded focus:ring-2 focus:ring-[#2563EB]/20 focus:ring-offset-0 cursor-pointer transition-colors"
              aria-label={`Select row ${rowId}`}
            />
          </label>
        </td>
      )}

      {/* Row Data Cells */}
      {columns.map((col) => {
        const cellValue = row[col.key];
        const alignment =
          col.align === 'center'
            ? 'text-center'
            : col.align === 'right'
            ? 'text-right'
            : 'text-left';

        return (
          <td
            key={col.key}
            style={{ width: col.width, minWidth: col.minWidth }}
            className={`px-3 py-3.5 text-sm text-[#1E293B] align-middle ${alignment} ${
              col.cellClassName || col.className || ''
            }`}
          >
            {/* 1. Custom Cell Render Function */}
            {col.render ? (
              col.render(cellValue, row, rowIndex)
            ) : col.type === 'badge' || col.isBadge ? (
              /* 2. Dynamic Status Badge Support */
              <StatusBadge
                status={cellValue}
                variant={
                  typeof col.badgeVariant === 'function'
                    ? col.badgeVariant(cellValue, row)
                    : col.badgeVariant
                }
                icon={col.badgeIcon}
              />
            ) : col.type === 'actions' || col.actions ? (
              /* 3. Reusable Row Action Buttons / Dropdown */
              <RowActions
                actions={
                  typeof col.actions === 'function'
                    ? col.actions(row, rowIndex)
                    : col.actions
                }
                row={row}
                rowIndex={rowIndex}
                align={col.align === 'left' ? 'left' : 'right'}
              />
            ) : (
              /* 4. Default Text Display */
              <span className="truncate block">
                {cellValue !== undefined && cellValue !== null
                  ? String(cellValue)
                  : '—'}
              </span>
            )}
          </td>
        );
      })}
    </tr>
  );
}
