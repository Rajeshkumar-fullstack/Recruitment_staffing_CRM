export default function EmptyState({
  icon = 'bi-inbox',
  title = 'No records found',
  description = 'There is nothing to display right now.',
  action = null,
}) {
  return (
    <div className="crm-card-stagger flex flex-col items-center justify-center text-center px-6 py-12 bg-white dark:bg-[#102347] rounded-[16px] border border-dashed border-[#DBEAFE] dark:border-[#1E40AF] shadow-card">
      <div className="h-12 w-12 rounded-[10px] bg-[#EFF6FF] dark:bg-[#1E3A8A] text-[#2563EB] dark:text-blue-200 flex items-center justify-center mb-3">
        <i className={`bi ${icon} text-xl`} aria-hidden="true" />
      </div>
      <h3 className="crm-card-title">{title}</h3>
      <p className="text-[14px] text-[#64748B] dark:text-slate-300 max-w-md mt-1">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
