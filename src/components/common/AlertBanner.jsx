export default function AlertBanner({
  variant = 'info',
  title = '',
  message,
  onDismiss = null,
  className = '',
}) {
  const styles = {
    info: {
      wrapper:
        'bg-[#EFF6FF] border-[#DBEAFE] text-[#1E3A8A] dark:bg-[#102347] dark:border-[#2563EB] dark:text-blue-200',
      icon: 'bi-info-circle text-[#2563EB] dark:text-blue-300',
    },
    success: {
      wrapper:
        'bg-emerald-50 border-emerald-200 text-[#15803D] dark:bg-emerald-950/50 dark:border-emerald-800 dark:text-emerald-200',
      icon: 'bi-check-circle text-[#15803D] dark:text-emerald-300',
    },
    warning: {
      wrapper:
        'bg-amber-50 border-amber-200 text-[#B45309] dark:bg-amber-950/50 dark:border-amber-800 dark:text-amber-200',
      icon: 'bi-exclamation-triangle text-[#B45309] dark:text-amber-300',
    },
    error: {
      wrapper:
        'bg-red-50 border-red-200 text-[#B91C1C] dark:bg-red-950/50 dark:border-red-800 dark:text-red-200',
      icon: 'bi-x-octagon text-[#B91C1C] dark:text-red-300',
    },
  }

  const current = styles[variant] || styles.info

  return (
    <div
      className={`crm-toast-enter flex items-start gap-3 rounded-[10px] border px-4 py-3 text-[14px] ${current.wrapper} ${className}`}
      role="alert"
    >
      <i className={`bi ${current.icon} text-base mt-0.5 shrink-0`} aria-hidden="true" />
      <div className="flex-1 min-w-0">
        {title && <p className="font-bold">{title}</p>}
        {message && <p className={title ? 'mt-0.5 opacity-90' : ''}>{message}</p>}
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="text-current opacity-60 hover:opacity-100 p-1 rounded-[10px] transition-opacity duration-200"
          aria-label="Dismiss alert"
        >
          <i className="bi bi-x-lg text-xs" aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
