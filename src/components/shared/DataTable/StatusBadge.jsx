import React from 'react';

/**
 * StatusBadge Component
 * Reusable dynamic status pill for CRM tables.
 *
 * Variants:
 * - primary: Blue (#2563EB)
 * - success: Emerald / Green
 * - warning: Amber / Orange
 * - danger: Rose / Red
 * - info: Sky Blue
 * - neutral: Slate / Gray
 */
export default function StatusBadge({
  status,
  variant,
  dot = true,
  icon,
  size = 'md',
  className = '',
}) {
  if (!status && status !== 0) return null;

  // Auto-detect variant if not explicitly provided
  const resolvedVariant = (() => {
    if (variant) return variant;
    const s = String(status).toLowerCase();
    if (['active', 'approved', 'offer', 'completed', 'verified', 'hired', 'top match', 'success'].some(k => s.includes(k))) return 'success';
    if (['pending', 'in review', 'screening', 'interview', 'ai screened', 'moderate'].some(k => s.includes(k))) return 'primary';
    if (['warning', 'hold', 'paused', 'action required', 'review'].some(k => s.includes(k))) return 'warning';
    if (['rejected', 'inactive', 'failed', 'declined', 'cancelled'].some(k => s.includes(k))) return 'danger';
    if (['info', 'new', 'draft', 'scheduled'].some(k => s.includes(k))) return 'info';
    return 'neutral';
  })();

  const variantStyles = {
    primary: {
      badge: 'bg-[#2563EB]/10 text-[#2563EB] border-[#2563EB]/20',
      dot: 'bg-[#2563EB]',
    },
    success: {
      badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      dot: 'bg-emerald-500',
    },
    warning: {
      badge: 'bg-amber-50 text-amber-700 border-amber-200',
      dot: 'bg-amber-500',
    },
    danger: {
      badge: 'bg-rose-50 text-rose-700 border-rose-200',
      dot: 'bg-rose-500',
    },
    info: {
      badge: 'bg-sky-50 text-sky-700 border-sky-200',
      dot: 'bg-sky-500',
    },
    neutral: {
      badge: 'bg-[#F8FAFC] text-[#64748B] border-[#E2E8F0]',
      dot: 'bg-[#94A3B8]',
    },
  };

  const currentTheme = variantStyles[resolvedVariant] || variantStyles.neutral;

  const sizeStyles = {
    sm: 'text-[11px] px-2 py-0.5 gap-1',
    md: 'text-xs px-2.5 py-1 gap-1.5',
  };

  return (
    <span
      className={`inline-flex items-center font-medium rounded-full border shadow-sm transition-colors whitespace-nowrap shrink-0 ${
        sizeStyles[size] || sizeStyles.md
      } ${currentTheme.badge} ${className}`}
    >
      {dot && (
        <span
          className={`w-1.5 h-1.5 rounded-full shrink-0 ${currentTheme.dot}`}
          aria-hidden="true"
        ></span>
      )}
      {icon && <i className={`bi ${icon} text-xs shrink-0`}></i>}
      <span className="whitespace-nowrap">{status}</span>
    </span>
  );
}
