import apiClient, { getApiErrorMessage } from './apiClient'
import { isDemoAuthMode } from './authService'
import {
  DEMO_AUDIT_LOGS,
  DEMO_COMPANY_SETTINGS,
  DEMO_DASHBOARD_SUMMARY,
  DEMO_NOTIFICATIONS,
  DEMO_ROLES_LIST,
  DEMO_ROLE_PERMISSIONS,
  DEMO_SUBSCRIPTION,
  DEMO_TEMPLATES,
  DEMO_USERS_LIST,
} from './m1DemoData'

/**
 * DRF-ready M1 Platform service layer.
 * Uses Swagger-documented endpoints when VITE_AUTH_MODE='api' (and in production),
 * or clean in-memory demo collections in local dev preview.
 */
const M1_ENDPOINTS = {
  users: import.meta.env.VITE_M1_USERS_ENDPOINT || '/users/',
  roles: import.meta.env.VITE_M1_ROLES_ENDPOINT || '/roles/',
  permissions: import.meta.env.VITE_M1_PERMISSIONS_ENDPOINT || '/permissions/',
  settings: import.meta.env.VITE_M1_SETTINGS_ENDPOINT || '/company/settings/',
  templates: import.meta.env.VITE_M1_TEMPLATES_ENDPOINT || '/templates/',
  notifications: import.meta.env.VITE_M1_NOTIFICATIONS_ENDPOINT || '/notifications/',
  auditLogs: import.meta.env.VITE_M1_AUDIT_ENDPOINT || '/audit-logs/',
  subscription: import.meta.env.VITE_M1_SUBSCRIPTION_ENDPOINT || '/subscription/',
}

const clone = (value) => JSON.parse(JSON.stringify(value))
const wait = (ms = 220) => new Promise((resolve) => setTimeout(resolve, ms))

// In-memory local demo state so CRUD edits persist during the browser session
const demoState = {
  users: clone(DEMO_USERS_LIST),
  roles: clone(DEMO_ROLES_LIST),
  rolePermissions: clone(DEMO_ROLE_PERMISSIONS),
  settings: clone(DEMO_COMPANY_SETTINGS),
  templates: clone(DEMO_TEMPLATES),
  notifications: clone(DEMO_NOTIFICATIONS),
  auditLogs: clone(DEMO_AUDIT_LOGS),
  subscription: clone(DEMO_SUBSCRIPTION),
}

async function runRequest(fn, fallbackMessage) {
  try {
    return await fn()
  } catch (error) {
    throw new Error(getApiErrorMessage(error, fallbackMessage))
  }
}

export const usersApi = {
  async list() {
    if (isDemoAuthMode()) {
      await wait()
      return clone(demoState.users)
    }
    return runRequest(async () => {
      const { data } = await apiClient.get(M1_ENDPOINTS.users)
      return data.results || data
    }, 'Failed to load users.')
  },
  async create(payload) {
    if (isDemoAuthMode()) {
      await wait()
      const role = demoState.roles.find((r) => r.id === payload.roleId)
      const created = {
        ...payload,
        id: `usr-${Date.now()}`,
        roleName: role?.name || payload.roleName || 'Recruiter',
        companyId: 'CMP-001',
        lastLogin: 'Never',
        createdAt: new Date().toISOString().slice(0, 10),
      }
      demoState.users.unshift(created)
      return clone(created)
    }
    return runRequest(async () => {
      const { data } = await apiClient.post(M1_ENDPOINTS.users, payload)
      return data
    }, 'Failed to create user.')
  },
  async update(id, payload) {
    if (isDemoAuthMode()) {
      await wait()
      const role = demoState.roles.find((r) => r.id === payload.roleId)
      demoState.users = demoState.users.map((u) =>
        u.id === id ? { ...u, ...payload, roleName: role?.name || u.roleName } : u
      )
      return clone(demoState.users.find((u) => u.id === id))
    }
    return runRequest(async () => {
      const { data } = await apiClient.patch(`${M1_ENDPOINTS.users}${id}/`, payload)
      return data
    }, 'Failed to update user.')
  },
  async remove(id) {
    if (isDemoAuthMode()) {
      await wait()
      demoState.users = demoState.users.filter((u) => u.id !== id)
      return true
    }
    return runRequest(async () => {
      await apiClient.delete(`${M1_ENDPOINTS.users}${id}/`)
      return true
    }, 'Failed to delete user.')
  },
}

export const rolesApi = {
  async list() {
    if (isDemoAuthMode()) {
      await wait()
      return demoState.roles.map((r) => ({
        ...r,
        userCount: demoState.users.filter((u) => u.roleId === r.id).length,
      }))
    }
    return runRequest(async () => {
      const { data } = await apiClient.get(M1_ENDPOINTS.roles)
      return data.results || data
    }, 'Failed to load roles.')
  },
  async create(payload) {
    if (isDemoAuthMode()) {
      await wait()
      const created = {
        ...payload,
        id: `role-${Date.now()}`,
        isSystem: false,
        userCount: 0,
        companyId: 'CMP-001',
      }
      demoState.roles.push(created)
      return clone(created)
    }
    return runRequest(async () => {
      const { data } = await apiClient.post(M1_ENDPOINTS.roles, payload)
      return data
    }, 'Failed to create role.')
  },
  async update(id, payload) {
    if (isDemoAuthMode()) {
      await wait()
      demoState.roles = demoState.roles.map((r) => (r.id === id ? { ...r, ...payload } : r))
      return clone(demoState.roles.find((r) => r.id === id))
    }
    return runRequest(async () => {
      const { data } = await apiClient.patch(`${M1_ENDPOINTS.roles}${id}/`, payload)
      return data
    }, 'Failed to update role.')
  },
  async remove(id) {
    if (isDemoAuthMode()) {
      await wait()
      demoState.roles = demoState.roles.filter((r) => r.id !== id)
      return true
    }
    return runRequest(async () => {
      await apiClient.delete(`${M1_ENDPOINTS.roles}${id}/`)
      return true
    }, 'Failed to delete role.')
  },
}

export const permissionsApi = {
  async getForRole(roleId) {
    if (isDemoAuthMode()) {
      await wait()
      return clone(demoState.rolePermissions[roleId] || {})
    }
    return runRequest(async () => {
      const { data } = await apiClient.get(`${M1_ENDPOINTS.permissions}?role_id=${roleId}`)
      return data
    }, 'Failed to load permissions.')
  },
  async saveForRole(roleId, matrix) {
    if (isDemoAuthMode()) {
      await wait()
      demoState.rolePermissions[roleId] = clone(matrix)
      return clone(matrix)
    }
    return runRequest(async () => {
      const { data } = await apiClient.put(`${M1_ENDPOINTS.permissions}${roleId}/`, matrix)
      return data
    }, 'Failed to save permissions.')
  },
}

export const settingsApi = {
  async get() {
    if (isDemoAuthMode()) {
      await wait()
      return clone(demoState.settings)
    }
    return runRequest(async () => {
      const { data } = await apiClient.get(M1_ENDPOINTS.settings)
      return data
    }, 'Failed to load company settings.')
  },
  async update(payload) {
    if (isDemoAuthMode()) {
      await wait()
      demoState.settings = { ...demoState.settings, ...payload }
      return clone(demoState.settings)
    }
    return runRequest(async () => {
      const { data } = await apiClient.patch(M1_ENDPOINTS.settings, payload)
      return data
    }, 'Failed to update company settings.')
  },
}

export const templatesApi = {
  async list() {
    if (isDemoAuthMode()) {
      await wait()
      return clone(demoState.templates)
    }
    return runRequest(async () => {
      const { data } = await apiClient.get(M1_ENDPOINTS.templates)
      return data.results || data
    }, 'Failed to load templates.')
  },
  async create(payload) {
    if (isDemoAuthMode()) {
      await wait()
      const created = {
        ...payload,
        id: `tpl-${Date.now()}`,
        updatedAt: new Date().toISOString().slice(0, 10),
      }
      demoState.templates.unshift(created)
      return clone(created)
    }
    return runRequest(async () => {
      const { data } = await apiClient.post(M1_ENDPOINTS.templates, payload)
      return data
    }, 'Failed to create template.')
  },
  async update(id, payload) {
    if (isDemoAuthMode()) {
      await wait()
      demoState.templates = demoState.templates.map((t) =>
        t.id === id ? { ...t, ...payload, updatedAt: new Date().toISOString().slice(0, 10) } : t
      )
      return clone(demoState.templates.find((t) => t.id === id))
    }
    return runRequest(async () => {
      const { data } = await apiClient.patch(`${M1_ENDPOINTS.templates}${id}/`, payload)
      return data
    }, 'Failed to update template.')
  },
  async remove(id) {
    if (isDemoAuthMode()) {
      await wait()
      demoState.templates = demoState.templates.filter((t) => t.id !== id)
      return true
    }
    return runRequest(async () => {
      await apiClient.delete(`${M1_ENDPOINTS.templates}${id}/`)
      return true
    }, 'Failed to delete template.')
  },
}

export const notificationsApi = {
  async list() {
    if (isDemoAuthMode()) {
      await wait(120)
      return clone(demoState.notifications)
    }
    return runRequest(async () => {
      const { data } = await apiClient.get(M1_ENDPOINTS.notifications)
      return data.results || data
    }, 'Failed to load notifications.')
  },
  async markRead(id, unread = false) {
    if (isDemoAuthMode()) {
      demoState.notifications = demoState.notifications.map((n) =>
        n.id === id ? { ...n, unread } : n
      )
      return true
    }
    return runRequest(async () => {
      await apiClient.patch(`${M1_ENDPOINTS.notifications}${id}/`, { unread })
      return true
    }, 'Failed to update notification.')
  },
  async markAllRead() {
    if (isDemoAuthMode()) {
      demoState.notifications = demoState.notifications.map((n) => ({ ...n, unread: false }))
      return true
    }
    return runRequest(async () => {
      await apiClient.post(`${M1_ENDPOINTS.notifications}mark-all-read/`)
      return true
    }, 'Failed to mark notifications as read.')
  },
  async remove(id) {
    if (isDemoAuthMode()) {
      demoState.notifications = demoState.notifications.filter((n) => n.id !== id)
      return true
    }
    return runRequest(async () => {
      await apiClient.delete(`${M1_ENDPOINTS.notifications}${id}/`)
      return true
    }, 'Failed to remove notification.')
  },
  async clearAll() {
    if (isDemoAuthMode()) {
      demoState.notifications = []
      return true
    }
    return runRequest(async () => {
      await apiClient.delete(`${M1_ENDPOINTS.notifications}clear/`)
      return true
    }, 'Failed to clear notifications.')
  },
}

export const auditApi = {
  async list() {
    if (isDemoAuthMode()) {
      await wait()
      return clone(demoState.auditLogs)
    }
    return runRequest(async () => {
      const { data } = await apiClient.get(M1_ENDPOINTS.auditLogs)
      return data.results || data
    }, 'Failed to load audit logs.')
  },
}

export const subscriptionApi = {
  async get() {
    if (isDemoAuthMode()) {
      await wait()
      return clone(demoState.subscription)
    }
    return runRequest(async () => {
      const { data } = await apiClient.get(M1_ENDPOINTS.subscription)
      return data
    }, 'Failed to load subscription details.')
  },
  async selectPlan(planId) {
    if (isDemoAuthMode()) {
      await wait()
      const target = demoState.subscription.plans.find((p) => p.id === planId)
      if (target) {
        demoState.subscription = {
          ...demoState.subscription,
          planId: target.id,
          planName: target.name,
          priceInr: target.price,
        }
      }
      return clone(demoState.subscription)
    }
    return runRequest(async () => {
      const { data } = await apiClient.post(`${M1_ENDPOINTS.subscription}change-plan/`, { plan_id: planId })
      return data
    }, 'Failed to change subscription plan.')
  },
}

export const dashboardApi = {
  async getSummary() {
    if (isDemoAuthMode()) {
      await wait(160)
      return clone(DEMO_DASHBOARD_SUMMARY)
    }
    return runRequest(async () => {
      const { data } = await apiClient.get('/dashboard/summary/')
      return data
    }, 'Failed to load dashboard metrics.')
  },
}
