export default function Button({
  children = null,
  variant = 'primary',
  size = 'md',
  type = 'button',
  icon = null,
  loading = false,
  disabled = false,
  className = '',
  ...props
}) {
  const isDisabled = disabled || loading

  const baseStyles =
    'inline-flex items-center justify-center gap-2 font-semibold rounded-[10px] transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-[#2563EB]/20'

  const disabledStyles =
    'bg-[#EFF6FF] text-[#64748B] border border-[#DBEAFE] shadow-none cursor-not-allowed dark:bg-[#1E3A8A]/40 dark:text-slate-400 dark:border-[#1E40AF]'

  const variants = {
    primary:
      'bg-[#2563EB] text-white border border-transparent hover:bg-[#1D4ED8] hover:shadow-md hover:-translate-y-[1px] active:translate-y-0',
    secondary:
      'bg-white text-[#1E3A8A] border border-[#E2E8F0] hover:bg-[#EFF6FF] hover:text-[#2563EB] hover:border-[#DBEAFE] dark:bg-[#102347] dark:text-blue-200 dark:border-[#1E40AF] dark:hover:bg-[#1E3A8A]',
    ghost:
      'bg-transparent text-[#64748B] border border-transparent hover:bg-[#EFF6FF] hover:text-[#2563EB] dark:text-slate-300 dark:hover:bg-[#1E3A8A]/50 dark:hover:text-white',
    danger:
      'bg-[#B91C1C] text-white border border-transparent hover:bg-[#991B1B] hover:shadow-md focus:ring-[#B91C1C]/20',
    icon:
      'bg-white text-[#1E3A8A] border border-[#E2E8F0] hover:bg-[#EFF6FF] hover:text-[#2563EB] hover:border-[#DBEAFE] dark:bg-[#0B1733] dark:text-slate-200 dark:border-[#1E40AF] dark:hover:bg-[#1E3A8A]',
  }

  const sizes = {
    sm: 'text-[12px] font-semibold px-3 py-1.5 min-h-[32px]',
    md: 'text-[14px] px-4 py-2 min-h-[40px]',
    lg: 'text-[14px] px-5 py-2.5 min-h-[44px]',
  }

  const iconOnlyPadding = !children ? 'px-2.5' : ''

  return (
    <button
      type={type}
      disabled={isDisabled}
      className={`${baseStyles} ${isDisabled ? disabledStyles : variants[variant] || variants.primary} ${
        sizes[size] || sizes.md
      } ${iconOnlyPadding} ${className}`}
      {...props}
    >
      {loading ? (
        <span
          className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
          aria-hidden="true"
        />
      ) : (
        icon && <i className={`bi ${icon}`} aria-hidden="true" />
      )}
      {children ? <span>{children}</span> : null}
    </button>
  )
}
