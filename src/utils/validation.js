/**
 * Reusable form validation helpers for M1 Platform.
 * Follows Recruitment & Staffing CRM rules (e.g., +91 mobile numbers).
 */

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const NAME_ALLOWED_REGEX = /^[A-Za-z\s.'-]+$/

export function sanitizeNameInput(value) {
  return String(value || '').replace(/[^A-Za-z\s.'-]/g, '')
}

export function validateFullName(name, label = 'Full name') {
  const value = String(name || '').trim()
  if (!value) return `${label} is required.`
  if (/\d/.test(value)) return `${label} must contain letters only (numbers are not allowed).`
  if (!NAME_ALLOWED_REGEX.test(value) || !/[A-Za-z]/.test(value)) {
    return `${label} must contain letters only.`
  }
  if (value.replace(/[^A-Za-z]/g, '').length < 2) {
    return `${label} must be at least 2 letters.`
  }
  return ''
}

export function sanitizeMobileInput(value) {
  return String(value || '')
    .replace(/\D/g, '')
    .slice(0, 10)
}

export function validateEmail(email) {
  const value = String(email || '').trim()
  if (!value) return 'Email address is required.'
  if (!EMAIL_REGEX.test(value)) return 'Please enter a valid email address.'
  return ''
}

/**
 * Normalize and validate mobile numbers with +91 country code.
 * Accepts 10-digit mobile numbers (e.g., 9876543210) or +919876543210.
 */
export function normalizeIndianMobile(input) {
  const digits = String(input || '').replace(/[^\d+]/g, '')
  if (digits.startsWith('+91')) {
    return `+91${digits.slice(3).replace(/\D/g, '')}`
  }
  const cleanDigits = digits.replace(/\D/g, '')
  if (cleanDigits.length === 12 && cleanDigits.startsWith('91')) {
    return `+${cleanDigits}`
  }
  return `+91${cleanDigits}`
}

export function validateMobile(input) {
  const raw = String(input || '').trim()
  if (!raw) return 'Mobile number is required.'
  const withoutCountry = raw.startsWith('+91') ? raw.slice(3).trim() : raw
  if (/[^\d]/.test(withoutCountry)) {
    return 'Mobile number must contain digits only (letters are not allowed).'
  }
  if (!/^\d{10}$/.test(withoutCountry)) {
    return 'Mobile number must be exactly 10 digits.'
  }
  return ''
}

export function validatePassword(password) {
  const value = String(password || '')
  if (!value) return 'Password is required.'
  if (value.length < 8) return 'Password must be at least 8 characters.'
  return ''
}

export function validateOtp(otp) {
  const value = String(otp || '').trim()
  if (!value) return 'Please enter the 6-digit OTP.'
  if (!/^\d{6}$/.test(value)) return 'OTP must be exactly 6 digits.'
  return ''
}
