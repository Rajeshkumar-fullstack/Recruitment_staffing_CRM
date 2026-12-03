import React, { useState, useRef, useEffect } from 'react';

/**
 * RowActions Component
 * Renders quick action buttons and an optional overflow dropdown menu for individual table rows.
 */
export default function RowActions({
  actions = [],
  row,
  rowIndex,
  maxInline = 2,
  align = 'right',
}) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef(null);

  // Close dropdown menu when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  if (!actions || actions.length === 0) return null;

  const inlineActions = actions.slice(0, maxInline);
  const overflowActions = actions.slice(maxInline);

  return (
    <div
      className="inline-flex items-center gap-1 relative"
      data-prevent-row-click
      onClick={(e) => e.stopPropagation()}
    >
      {/* Inline Quick Action Buttons */}
      {inlineActions.map((action, idx) => {
        const isDanger = action.variant === 'danger';
        const isPrimary = action.variant === 'primary';

        return (
          <button
            key={idx}
            type="button"
            disabled={action.disabled}
            onClick={(e) => {
              e.stopPropagation();
              action.onClick?.(row, rowIndex);
            }}
            title={action.tooltip || action.label}
            className={`p-1.5 rounded-lg text-xs font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
              isDanger
                ? 'text-rose-600 hover:bg-rose-50'
                : isPrimary
                ? 'text-[#2563EB] hover:bg-[#2563EB]/10'
                : 'text-[#64748B] hover:text-[#1E293B] hover:bg-[#F8FAFC]'
            }`}
          >
            {action.icon && <i className={`bi ${action.icon} text-sm`}></i>}
            {action.showLabel && <span className="ml-1.5">{action.label}</span>}
          </button>
        );
      })}

      {/* Overflow Dropdown for 3+ Actions */}
      {overflowActions.length > 0 && (
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsOpen((prev) => !prev);
            }}
            className="p-1.5 rounded-lg text-[#64748B] hover:text-[#1E293B] hover:bg-[#F8FAFC] transition-colors"
            title="More actions"
            aria-expanded={isOpen}
          >
            <i className="bi bi-three-dots-vertical text-sm"></i>
          </button>

          {isOpen && (
            <div
              className={`absolute top-full mt-1 w-44 bg-white rounded-lg border border-[#E2E8F0] shadow-crm-dropdown z-30 py-1 font-sans ${
                align === 'right' ? 'right-0' : 'left-0'
              }`}
            >
              {overflowActions.map((action, idx) => {
                const isDanger = action.variant === 'danger';
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={action.disabled}
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsOpen(false);
                      action.onClick?.(row, rowIndex);
                    }}
                    className={`w-full text-left px-3.5 py-2 text-xs flex items-center gap-2.5 transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                      isDanger
                        ? 'text-rose-600 hover:bg-rose-50'
                        : 'text-[#1E293B] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    {action.icon && (
                      <i className={`bi ${action.icon} text-xs`}></i>
                    )}
                    <span>{action.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
