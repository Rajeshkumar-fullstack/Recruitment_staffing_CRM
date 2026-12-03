export default function LoadingSpinner({ label = 'Loading...', fullHeight = false }) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 text-[#64748B] dark:text-slate-300 ${
        fullHeight ? 'min-h-[320px]' : 'py-10'
      }`}
      role="status"
      aria-live="polite"
    >
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#DBEAFE] dark:border-[#1E3A8A] border-t-[#2563EB]" />
      <span className="text-[14px] font-medium">{label}</span>
    </div>
  )
}
