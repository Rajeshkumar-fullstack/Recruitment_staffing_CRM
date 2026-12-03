import { useId, useRef, useState } from 'react'

function formatFileSize(bytes) {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function getFileIcon(name = '') {
  const lower = name.toLowerCase()
  if (lower.endsWith('.pdf')) return 'bi-file-earmark-pdf text-[#B91C1C] dark:text-red-400'
  if (lower.endsWith('.doc') || lower.endsWith('.docx')) {
    return 'bi-file-earmark-word text-[#2563EB] dark:text-blue-300'
  }
  return 'bi-file-earmark-text text-[#1E3A8A] dark:text-blue-200'
}

/**
 * Shared FileUpload component for M1 & M2 (candidate CV upload & bulk CV upload).
 * Files are validated client-side and passed up to the service layer, which routes
 * uploads through the Django backend file_service (Cloudinary in dev, Azure Blob in prod).
 */
export default function FileUpload({
  label = 'Upload Resume / CV',
  required = false,
  multiple = false,
  accept = '.pdf,.doc,.docx',
  maxSizeMB = 5,
  maxFiles = 25,
  files = [],
  onChange,
  error = '',
  helperText = 'Supported formats: PDF, DOC, DOCX. Max 5 MB per file.',
  disabled = false,
}) {
  const inputId = useId()
  const inputRef = useRef(null)
  const [isDragging, setIsDragging] = useState(false)
  const [localError, setLocalError] = useState('')

  const allowedExtensions = accept
    .split(',')
    .map((ext) => ext.trim().toLowerCase())
    .filter(Boolean)

  const validateAndAddFiles = (incomingList) => {
    if (disabled) return
    setLocalError('')
    const incoming = Array.from(incomingList || [])
    if (incoming.length === 0) return

    const maxBytes = maxSizeMB * 1024 * 1024
    const rejected = []
    const valid = []

    incoming.forEach((file) => {
      const lowerName = file.name.toLowerCase()
      const matchesType =
        allowedExtensions.length === 0 ||
        allowedExtensions.some((ext) => lowerName.endsWith(ext))

      if (!matchesType) {
        rejected.push(`${file.name} (unsupported format)`)
        return
      }
      if (file.size > maxBytes) {
        rejected.push(`${file.name} (exceeds ${maxSizeMB} MB)`)
        return
      }
      valid.push(file)
    })

    if (rejected.length > 0) {
      setLocalError(`Skipped: ${rejected.join(', ')}`)
    }

    if (valid.length === 0) return

    if (!multiple) {
      onChange([valid[0]])
      return
    }

    const existingKeys = new Set(files.map((f) => `${f.name}:${f.size}`))
    const merged = [...files]
    for (const file of valid) {
      const key = `${file.name}:${file.size}`
      if (!existingKeys.has(key)) {
        merged.push(file)
        existingKeys.add(key)
      }
    }

    if (merged.length > maxFiles) {
      setLocalError(`Maximum ${maxFiles} files allowed per batch.`)
      onChange(merged.slice(0, maxFiles))
    } else {
      onChange(merged)
    }
  }

  const handleDrop = (event) => {
    event.preventDefault()
    setIsDragging(false)
    validateAndAddFiles(event.dataTransfer?.files)
  }

  const handleRemove = (indexToRemove) => {
    onChange(files.filter((_, index) => index !== indexToRemove))
    setLocalError('')
  }

  const displayedError = error || localError

  return (
    <div>
      {label && (
        <label htmlFor={inputId} className="crm-label">
          {label}
          {required && (
            <span className="ml-0.5 text-[#B91C1C] dark:text-red-400" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}

      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(e) => {
          if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault()
            inputRef.current?.click()
          }
        }}
        onDragOver={(e) => {
          e.preventDefault()
          if (!disabled) setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`rounded-[14px] border-2 border-dashed px-4 py-6 text-center transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-[#2563EB]/15 ${
          disabled
            ? 'cursor-not-allowed border-[#E2E8F0] bg-[#F5F8FF] opacity-60 dark:border-[#1E40AF] dark:bg-[#0B1733]'
            : isDragging
              ? 'cursor-pointer border-[#2563EB] bg-[#EFF6FF] dark:bg-[#1E3A8A]/45'
              : displayedError
                ? 'cursor-pointer border-[#B91C1C]/60 bg-red-50/40 dark:border-red-500/60 dark:bg-red-950/20'
                : 'cursor-pointer border-[#DBEAFE] dark:border-[#1E40AF] bg-[#F5F8FF]/65 dark:bg-[#0B1733]/70 hover:border-[#2563EB] hover:bg-[#EFF6FF]'
        }`}
      >
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          multiple={multiple}
          accept={accept}
          disabled={disabled}
          className="sr-only"
          onChange={(e) => {
            validateAndAddFiles(e.target.files)
            e.target.value = ''
          }}
        />

        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-[12px] bg-[#EFF6FF] dark:bg-[#1E3A8A] text-[#2563EB] dark:text-blue-200 border border-[#DBEAFE] dark:border-[#2563EB]">
          <i className="bi bi-cloud-arrow-up text-xl" aria-hidden="true" />
        </div>

        <p className="mt-3 text-[14px] font-semibold text-[#1E3A8A] dark:text-white">
          {multiple ? 'Drag & drop CV files here, or browse' : 'Drag & drop your CV here, or browse'}
        </p>
        <p className="mt-1 text-[12px] text-[#64748B] dark:text-slate-300">{helperText}</p>
      </div>

      {displayedError && (
        <p className="mt-1.5 text-[12px] font-semibold text-[#B91C1C] dark:text-red-400" role="alert">
          {displayedError}
        </p>
      )}

      {files.length > 0 && (
        <ul className="mt-3 space-y-2">
          {files.map((file, idx) => (
            <li
              key={`${file.name}-${file.size}-${idx}`}
              className="flex items-center justify-between gap-3 rounded-[10px] border border-[#DBEAFE] dark:border-[#1E40AF] bg-white dark:bg-[#102347] px-3.5 py-2.5"
            >
              <div className="flex items-center gap-3 min-w-0">
                <i className={`bi ${getFileIcon(file.name)} text-lg shrink-0`} aria-hidden="true" />
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-[#0F172A] dark:text-white">
                    {file.name}
                  </p>
                  <p className="text-[11px] text-[#64748B] dark:text-slate-400">
                    {formatFileSize(file.size)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={disabled}
                onClick={() => handleRemove(idx)}
                className="crm-icon-btn h-8 w-8 shrink-0 text-[#B91C1C] hover:bg-red-50 hover:text-[#B91C1C] dark:text-red-400"
                aria-label={`Remove ${file.name}`}
              >
                <i className="bi bi-trash text-xs" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
