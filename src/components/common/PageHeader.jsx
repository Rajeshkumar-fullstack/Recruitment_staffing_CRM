export default function PageHeader({ title, description, badge = null, actions = null }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="crm-page-heading">{title}</h1>
          {badge}
        </div>
        {description && (
          <p className="text-[14px] text-[#64748B] dark:text-slate-300 mt-1 leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  )
}
