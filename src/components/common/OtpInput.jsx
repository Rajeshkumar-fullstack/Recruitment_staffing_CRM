import { useRef } from 'react'

/**
 * Accessible 6-digit OTP input component with auto-focus, backspace navigation,
 * arrow-key navigation, and full 6-digit paste support.
 */
export default function OtpInput({
  value = '',
  onChange,
  length = 6,
  disabled = false,
  error = '',
  idPrefix = 'otp-digit',
}) {
  const inputRefs = useRef([])
  const digits = Array.from({ length }, (_, index) => value[index] || '')

  const focusIndex = (index) => {
    const target = inputRefs.current[index]
    if (target) {
      target.focus()
      target.select()
    }
  }

  const updateDigitAt = (index, digit) => {
    const next = [...digits]
    next[index] = digit
    onChange(next.join(''))
  }

  const handleChange = (index, event) => {
    const raw = event.target.value.replace(/\D/g, '')
    if (!raw) {
      updateDigitAt(index, '')
      return
    }

    // Handle multi-digit input (e.g., mobile SMS autofill)
    if (raw.length > 1) {
      const next = [...digits]
      for (let offset = 0; offset < raw.length && index + offset < length; offset += 1) {
        next[index + offset] = raw[offset]
      }
      onChange(next.join(''))
      focusIndex(Math.min(index + raw.length, length - 1))
      return
    }

    updateDigitAt(index, raw)
    if (index < length - 1) {
      focusIndex(index + 1)
    }
  }

  const handleKeyDown = (index, event) => {
    if (event.key === 'Backspace') {
      if (digits[index]) {
        updateDigitAt(index, '')
      } else if (index > 0) {
        updateDigitAt(index - 1, '')
        focusIndex(index - 1)
      }
      event.preventDefault()
    } else if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault()
      focusIndex(index - 1)
    } else if (event.key === 'ArrowRight' && index < length - 1) {
      event.preventDefault()
      focusIndex(index + 1)
    }
  }

  const handlePaste = (event) => {
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, length)
    if (!pasted) return
    event.preventDefault()
    onChange(pasted)
    focusIndex(Math.min(pasted.length, length - 1))
  }

  return (
    <div>
      <div className="grid grid-cols-6 gap-2 sm:gap-2.5" onPaste={handlePaste}>
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(el) => {
              inputRefs.current[index] = el
            }}
            id={`${idPrefix}-${index}`}
            type="text"
            inputMode="numeric"
            autoComplete={index === 0 ? 'one-time-code' : 'off'}
            maxLength={1}
            disabled={disabled}
            value={digit}
            onChange={(e) => handleChange(index, e)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            aria-label={`OTP digit ${index + 1} of ${length}`}
            className={`h-11 sm:h-12 w-full rounded-[10px] border text-center text-lg font-bold tracking-wider transition-all duration-200 focus:outline-none focus:ring-4 ${
              error
                ? 'border-[#B91C1C] bg-red-50/40 text-[#B91C1C] focus:border-[#B91C1C] focus:ring-[#B91C1C]/15 dark:bg-red-950/30 dark:text-red-300'
                : 'border-[#DBEAFE] dark:border-[#1E40AF] bg-white dark:bg-[#0B1733] text-[#0F172A] dark:text-white focus:border-[#2563EB] focus:bg-[#EFF6FF]/40 dark:focus:bg-[#1E3A8A]/40 focus:ring-[#2563EB]/15'
            } disabled:bg-[#EFF6FF]/60 dark:disabled:bg-slate-800 disabled:text-[#64748B]`}
          />
        ))}
      </div>
      {error && (
        <p className="mt-1.5 text-[12px] font-semibold text-[#B91C1C]" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
