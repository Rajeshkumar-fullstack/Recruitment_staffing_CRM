import { useEffect } from 'react'

export default function Modal({
  isOpen,
  onClose,
  title,
  subtitle = '',
  size = 'md',
  children,
  footer = null,
}) {
  useEffect(() => {
    if (!isOpen) return undefined

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const sizeClasses = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F172A]/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={onClose}
    >
      <div
        className={`crm-dropdown-enter w-full ${sizeClasses[size] || sizeClasses.md} bg-white dark:bg-[#102347] rounded-[20px] shadow-xl border border-[#E2E8F0] dark:border-[#1E40AF] overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#E2E8F0] dark:border-[#1E40AF]">
          <div>
            <h2 id="modal-title" className="crm-section-heading">
              {title}
            </h2>
            {subtitle && (
              <p className="text-[12px] font-medium text-[#64748B] dark:text-slate-300 mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="crm-icon-btn h-8 w-8"
            aria-label="Close dialog"
          >
            <i className="bi bi-x-lg text-xs" aria-hidden="true" />
          </button>
        </div>

        <div className="px-6 py-5 max-h-[75vh] overflow-y-auto">{children}</div>

        {footer && (
          <div className="flex items-center justify-end gap-2 px-6 py-4 bg-[#F5F8FF] dark:bg-[#0B1733] border-t border-[#E2E8F0] dark:border-[#1E40AF]">
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}
