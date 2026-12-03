import axios from 'axios'

/**
 * Shared Axios instance for Django REST Framework (DRF) API communication.
 *
 * Security notes:
 * - API base URL comes from VITE_API_BASE_URL (never hardcoded).
 * - Uses withCredentials: true so HttpOnly cookie-based auth / CSRF works safely.
 * - Sensitive tokens are NEVER persisted in localStorage/sessionStorage.
 */
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1',
  timeout: 15000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
})

let unauthorizedHandler = null

/**
 * Register a callback (e.g., from AuthContext) to handle 401 Unauthorized responses.
 */
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler
}

/**
 * Extract a user-friendly error message from a DRF / Axios error object.
 */
export function getApiErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback

  if (error.response?.data) {
    const data = error.response.data
    if (typeof data === 'string') return data
    if (data.detail) return data.detail
    if (data.message) return data.message
    if (data.error) return data.error

    // Handle DRF field validation dictionaries like { email: ["Enter a valid email."] }
    const firstKey = Object.keys(data)[0]
    if (firstKey) {
      const value = data[firstKey]
      if (Array.isArray(value) && value.length > 0) {
        return `${firstKey}: ${value[0]}`
      }
      if (typeof value === 'string') {
        return `${firstKey}: ${value}`
      }
    }
  }

  if (error.message === 'Network Error') {
    return 'Unable to reach the server. Please check your connection or backend status.'
  }

  return error.message || fallback
}

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status

    if (status === 401 && typeof unauthorizedHandler === 'function') {
      unauthorizedHandler(error)
    }

    return Promise.reject(error)
  }
)

export default apiClient
