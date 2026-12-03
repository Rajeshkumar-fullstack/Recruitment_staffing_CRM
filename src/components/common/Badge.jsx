const STATUS_VARIANT_MAP = {
  selected: 'success',
  active: 'success',
  open: 'success',
  approved: 'success',
  shortlisted: 'success',
  completed: 'success',
  operational: 'success',
  paid: 'success',
  parsed: 'success',
  filled: 'navy',
  draft: 'slate',
  inactive: 'slate',
  closed: 'slate',
  cancelled: 'slate',
  pending: 'warning',
  'pending approval': 'warning',
  'round 1 scheduled': 'warning',
  'on hold': 'warning',
  'duplicate linked': 'warning',
  'recruiter review': 'indigo',
  'queued for ai screening': 'indigo',
  applied: 'indigo',
  'integrity review': 'warning',
  rejected: 'danger',
  'not qualified': 'danger',
  failed: 'danger',
}

export default function Badge({
  children,
  variant = 'slate',
  status = '',
  dot = false,
  className = '',
}) {
  const normalizedStatus = String(status || children || '')
    .trim()
    .toLowerCase()
  const resolvedVariant = status
    ? STATUS_VARIANT_MAP[normalizedStatus] || variant
    : variant

  const variants = {
    slate:
      'bg-[#F5F8FF] text-[#64748B] border-[#E2E8F0] dark:bg-[#0B1733] dark:text-slate-200 dark:border-[#1E40AF]',
    indigo:
      'bg-[#EFF6FF] text-[#2563EB] border-[#DBEAFE] dark:bg-[#1E3A8A]/70 dark:text-blue-200 dark:border-[#2563EB]',
    primary:
      'bg-[#EFF6FF] text-[#2563EB] border-[#DBEAFE] dark:bg-[#1E3A8A]/70 dark:text-blue-200 dark:border-[#2563EB]',
    navy:
      'bg-[#EFF6FF] text-[#1E3A8A] border-[#DBEAFE] dark:bg-[#1E40AF]/70 dark:text-blue-100 dark:border-[#2563EB]',
    success:
      'bg-emerald-50 text-[#15803D] border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
    warning:
      'bg-amber-50 text-[#B45309] border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
    danger:
      'bg-red-50 text-[#B91C1C] border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800',
  }

  const dotColors = {
    slate: 'bg-[#64748B]',
    indigo: 'bg-[#2563EB]',
    primary: 'bg-[#2563EB]',
    navy: 'bg-[#1E3A8A]',
    success: 'bg-[#15803D]',
    warning: 'bg-[#B45309]',
    danger: 'bg-[#B91C1C]',
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[12px] font-semibold border transition-colors duration-200 ${
        variants[resolvedVariant] || variants.slate
      } ${className}`}
    >
      {dot && (
        <span
          className={`h-1.5 w-1.5 rounded-full ${dotColors[resolvedVariant] || dotColors.slate}`}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  )
}
