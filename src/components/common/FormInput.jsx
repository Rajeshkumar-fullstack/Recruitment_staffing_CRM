import { useId, useState } from 'react'

/**
 * Shared form field wrapper with standardized label, required indicator,
 * helper text, and error message styling for M1 & M2.
 */
export function FormField({
  label,
  htmlFor,
  required = false,
  error = '',
  helperText = '',
  className = '',
  children,
}) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={htmlFor} className="crm-label">
          {label}
          {required && (
            <span className="ml-0.5 text-[#B91C1C] dark:text-red-400" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      {children}
      {error ? (
        <p className="mt-1 text-[12px] font-semibold text-[#B91C1C] dark:text-red-400" role="alert">
          {error}
        </p>
      ) : helperText ? (
        <p className="mt-1 text-[12px] text-[#64748B] dark:text-slate-400">{helperText}</p>
      ) : null}
    </div>
  )
}

export function TextInput({
  label = '',
  id,
  required = false,
  error = '',
  helperText = '',
  icon = '',
  prefixText = '',
  suffixText = '',
  containerClassName = '',
  className = '',
  ...props
}) {
  const generatedId = useId()
  const inputId = id || generatedId

  return (
    <FormField
      label={label}
      htmlFor={inputId}
      required={required}
      error={error}
      helperText={helperText}
      className={containerClassName}
    >
      <div className="relative flex items-stretch">
        {prefixText && (
          <span className="inline-flex items-center rounded-l-[10px] border border-r-0 border-[#DBEAFE] dark:border-[#1E40AF] bg-[#EFF6FF] dark:bg-[#1E3A8A] px-3 text-[12px] font-semibold text-[#1E3A8A] dark:text-blue-100 shrink-0">
            {prefixText}
          </span>
        )}
        <div className="relative flex-1 min-w-0">
          {icon && (
            <i
              className={`bi ${icon} absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B] dark:text-blue-300 text-sm pointer-events-none`}
              aria-hidden="true"
            />
          )}
          <input
            id={inputId}
            className={`crm-input ${icon ? 'pl-10' : ''} ${prefixText ? 'rounded-l-none' : ''} ${
              suffixText ? 'pr-16' : ''
            } ${error ? 'crm-input-error' : ''} ${className}`}
            aria-invalid={Boolean(error)}
            {...props}
          />
          {suffixText && (
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-[#64748B] dark:text-slate-400 pointer-events-none">
              {suffixText}
            </span>
          )}
        </div>
      </div>
    </FormField>
  )
}

export function SelectInput({
  label = '',
  id,
  required = false,
  error = '',
  helperText = '',
  options = [],
  placeholder = '',
  icon = '',
  containerClassName = '',
  className = '',
  children,
  ...props
}) {
  const generatedId = useId()
  const selectId = id || generatedId

  return (
    <FormField
      label={label}
      htmlFor={selectId}
      required={required}
      error={error}
      helperText={helperText}
      className={containerClassName}
    >
      <div className="relative">
        {icon && (
          <i
            className={`bi ${icon} absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B] dark:text-blue-300 text-sm pointer-events-none`}
            aria-hidden="true"
          />
        )}
        <select
          id={selectId}
          className={`crm-input ${icon ? 'pl-10' : ''} ${error ? 'crm-input-error' : ''} ${className}`}
          aria-invalid={Boolean(error)}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((opt) => {
            const value = typeof opt === 'string' ? opt : opt.value
            const text = typeof opt === 'string' ? opt : opt.label
            return (
              <option key={value} value={value}>
                {text}
              </option>
            )
          })}
          {children}
        </select>
      </div>
    </FormField>
  )
}

export function TextAreaInput({
  label = '',
  id,
  required = false,
  error = '',
  helperText = '',
  rows = 4,
  maxLength,
  value = '',
  containerClassName = '',
  className = '',
  ...props
}) {
  const generatedId = useId()
  const textareaId = id || generatedId

  return (
    <FormField
      label={label}
      htmlFor={textareaId}
      required={required}
      error={error}
      helperText={helperText}
      className={containerClassName}
    >
      <textarea
        id={textareaId}
        rows={rows}
        maxLength={maxLength}
        value={value}
        className={`crm-input min-h-[96px] resize-y ${error ? 'crm-input-error' : ''} ${className}`}
        aria-invalid={Boolean(error)}
        {...props}
      />
      {maxLength && (
        <div className="mt-1 flex justify-end text-[11px] font-medium text-[#64748B] dark:text-slate-400">
          {String(value || '').length} / {maxLength}
        </div>
      )}
    </FormField>
  )
}

export function SkillTagInput({
  label = 'Required Skills',
  skills = [],
  onChange,
  suggestions = [],
  required = false,
  error = '',
  helperText = 'Type a skill and press Enter or comma to add.',
  placeholder = 'e.g., React 18, Python, PostgreSQL',
}) {
  const inputId = useId()
  const [draft, setDraft] = useState('')

  const addSkill = (raw) => {
    const cleaned = String(raw || '').trim()
    if (!cleaned) return
    const exists = skills.some((item) => item.toLowerCase() === cleaned.toLowerCase())
    if (!exists) {
      onChange([...skills, cleaned])
    }
    setDraft('')
  }

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault()
      addSkill(draft)
    } else if (event.key === 'Backspace' && !draft && skills.length > 0) {
      onChange(skills.slice(0, -1))
    }
  }

  const removeSkill = (skillToRemove) => {
    onChange(skills.filter((s) => s !== skillToRemove))
  }

  const availableSuggestions = suggestions.filter(
    (s) => !skills.some((existing) => existing.toLowerCase() === s.toLowerCase())
  )

  return (
    <FormField
      label={label}
      htmlFor={inputId}
      required={required}
      error={error}
      helperText={helperText}
    >
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <i
            className="bi bi-tags absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B] dark:text-blue-300 text-sm pointer-events-none"
            aria-hidden="true"
          />
          <input
            id={inputId}
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className={`crm-input pl-10 ${error ? 'crm-input-error' : ''}`}
          />
        </div>
        <button
          type="button"
          onClick={() => addSkill(draft)}
          className="inline-flex items-center justify-center gap-1.5 rounded-[10px] border border-[#DBEAFE] dark:border-[#1E40AF] bg-[#EFF6FF] dark:bg-[#1E3A8A]/60 px-4 py-2 text-[13px] font-semibold text-[#1E3A8A] dark:text-blue-100 hover:bg-[#DBEAFE] dark:hover:bg-[#1E3A8A] transition-colors duration-200 shrink-0"
        >
          <i className="bi bi-plus-lg text-xs" aria-hidden="true" />
          Add Skill
        </button>
      </div>

      {skills.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-2">
          {skills.map((skill) => (
            <span
              key={skill}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DBEAFE] dark:border-[#1E40AF] bg-[#EFF6FF] dark:bg-[#0B1733] px-3 py-1 text-[12px] font-semibold text-[#1E3A8A] dark:text-blue-200"
            >
              <span>{skill}</span>
              <button
                type="button"
                onClick={() => removeSkill(skill)}
                className="rounded-full p-0.5 text-[#64748B] hover:text-[#B91C1C] dark:text-slate-400 dark:hover:text-red-400 transition-colors"
                aria-label={`Remove ${skill}`}
              >
                <i className="bi bi-x text-sm leading-none" aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
      )}

      {availableSuggestions.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold text-[#64748B] dark:text-slate-400 mr-1">
            Quick add:
          </span>
          {availableSuggestions.slice(0, 8).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => addSkill(item)}
              className="rounded-[8px] border border-dashed border-[#CBD5E1] dark:border-[#1E40AF] px-2 py-0.5 text-[11px] font-medium text-[#64748B] dark:text-slate-300 hover:border-[#2563EB] hover:text-[#2563EB] dark:hover:text-blue-300 transition-colors"
            >
              + {item}
            </button>
          ))}
        </div>
      )}
    </FormField>
  )
}
