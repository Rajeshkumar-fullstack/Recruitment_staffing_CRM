import { useMemo } from 'react'
import { useAuth } from './useAuth'

/**
 * Frontend UI-hint permission helper aligned with M1 role definitions.
 * Note: Django REST Framework enforces actual authorization and company_id isolation on every API.
 */
const ROLE_ALLOWED_M1_MODULES = {
  Admin: [
    'dashboard',
    'users',
    'roles',
    'permissions',
    'settings',
    'templates',
    'notifications',
    'audit',
    'subscription',
    'jobs',
    'jobs_create',
    'jobs_approval',
    'bulk_upload',
    'candidates',
  ],
  'HR Manager': [
    'dashboard',
    'users',
    'roles',
    'permissions',
    'settings',
    'templates',
    'notifications',
    'audit',
    'jobs',
    'jobs_create',
    'jobs_approval',
    'bulk_upload',
    'candidates',
  ],
  Recruiter: [
    'dashboard',
    'templates',
    'notifications',
    'jobs',
    'jobs_create',
    'bulk_upload',
    'candidates',
  ],
  Interviewer: ['dashboard', 'notifications', 'jobs'],
  Management: ['dashboard', 'notifications', 'audit', 'jobs'],
}

export function usePermissions() {
  const { user } = useAuth()

  return useMemo(() => {
    const roleName = user?.roleName || 'Admin'
    const allowedModules = ROLE_ALLOWED_M1_MODULES[roleName] || ROLE_ALLOWED_M1_MODULES.Admin

    const canAccessM1Module = (moduleKey) => {
      if (!moduleKey) return true
      return allowedModules.includes(moduleKey)
    }

    return {
      roleName,
      allowedModules,
      canAccessM1Module,
    }
  }, [user?.roleName])
}
