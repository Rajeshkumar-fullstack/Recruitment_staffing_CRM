export function Card({
  children,
  interactive = false,
  staggerIndex = null,
  className = '',
}) {
  const hoverStyles = interactive
    ? 'transition-[border-color,box-shadow] duration-200 hover:border-[#93C5FD] hover:shadow-card-hover'
    : 'transition-shadow duration-200'
  const staggerClass = staggerIndex !== null ? 'crm-card-stagger' : ''
  const style = staggerIndex !== null ? { '--stagger-index': staggerIndex } : undefined

  return (
    <div
      style={style}
      className={`bg-white dark:bg-[#102347] rounded-[16px] border border-[#E2E8F0] dark:border-[#1E40AF] shadow-card ${hoverStyles} ${staggerClass} ${className}`}
    >
      {children}
    </div>
  )
}

export function CardHeader({ title, subtitle, action, actions, className = '' }) {
  const headerAction = action || actions
  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 px-4 py-4 sm:px-6 border-b border-[#E2E8F0] ${className}`}
    >
      <div className="min-w-0">
        {title && <h2 className="crm-card-title break-words">{title}</h2>}
        {subtitle && (
          <p className="text-[12px] font-medium text-[#64748B] mt-0.5 break-words">
            {subtitle}
          </p>
        )}
      </div>
      {headerAction && <div className="flex items-center gap-2 shrink-0 flex-wrap">{headerAction}</div>}
    </div>
  )
}

export function CardBody({ children, className = '' }) {
  const hasCustomPadding = /\bp-\d|\bp-0\b|\bpx-\d|\bpy-\d/.test(className)
  return (
    <div className={`${hasCustomPadding ? '' : 'p-4 sm:p-6'} ${className}`}>
      {children}
    </div>
  )
}
