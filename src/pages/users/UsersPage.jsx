import { useEffect, useMemo, useState } from 'react'
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardBody,
  ConfirmDialog,
  EmptyState,
  LoadingSpinner,
  Modal,
  PageHeader,
  Pagination,
} from '../../components/common'
import { rolesApi, usersApi } from '../../services/platformService'
import {
  normalizeIndianMobile,
  sanitizeMobileInput,
  sanitizeNameInput,
  validateEmail,
  validateFullName,
  validateMobile,
} from '../../utils/validation'

const EMPTY_FORM = {
  name: '',
  email: '',
  mobile: '',
  userType: 'staff',
  roleId: '',
  department: '',
  isActive: true,
}

const USER_TYPE_TABS = [
  { id: 'all', label: 'All Accounts' },
  { id: 'staff', label: 'Staff' },
  { id: 'client', label: 'Clients' },
  { id: 'candidate', label: 'Candidates' },
]

export default function UsersPage() {
  const [users, setUsers] = useState([])
  const [roles, setRoles] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  // Filters, Sorting & Pagination
  const [userTypeFilter, setUserTypeFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [sortBy, setSortBy] = useState('name-asc')
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 5

  // Add / Edit Modal
  const [formModalOpen, setFormModalOpen] = useState(false)
  const [editingUser, setEditingUser] = useState(null)
  const [formData, setFormData] = useState(EMPTY_FORM)
  const [formErrors, setFormErrors] = useState({})
  const [saving, setSaving] = useState(false)

  // View Details Modal
  const [viewingUser, setViewingUser] = useState(null)

  // Activate / Deactivate Confirmation
  const [statusTarget, setStatusTarget] = useState(null)
  const [togglingStatus, setTogglingStatus] = useState(false)

  // Delete Confirmation
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    let active = true
    Promise.all([usersApi.list(), rolesApi.list()])
      .then(([userList, roleList]) => {
        if (!active) return
        setUsers(userList)
        setRoles(roleList)
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load users.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const filteredUsers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    const filtered = users.filter((u) => {
      const matchesType = userTypeFilter === 'all' || (u.userType || 'staff') === userTypeFilter
      const matchesSearch =
        !query ||
        u.name.toLowerCase().includes(query) ||
        u.email.toLowerCase().includes(query) ||
        u.mobile.toLowerCase().includes(query) ||
        (u.department || '').toLowerCase().includes(query)

      const matchesRole = roleFilter === 'all' || u.roleId === roleFilter
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && u.isActive) ||
        (statusFilter === 'inactive' && !u.isActive)

      return matchesType && matchesSearch && matchesRole && matchesStatus
    })

    return [...filtered].sort((a, b) => {
      if (sortBy === 'name-desc') return b.name.localeCompare(a.name)
      if (sortBy === 'role') return (a.roleName || '').localeCompare(b.roleName || '')
      if (sortBy === 'status') return Number(b.isActive) - Number(a.isActive)
      return a.name.localeCompare(b.name)
    })
  }, [users, userTypeFilter, searchQuery, roleFilter, statusFilter, sortBy])

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)
  const paginatedUsers = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filteredUsers.slice(start, start + pageSize)
  }, [filteredUsers, safePage])

  const openAddModal = () => {
    setEditingUser(null)
    setFormData({
      ...EMPTY_FORM,
      userType: userTypeFilter === 'all' ? 'staff' : userTypeFilter,
      roleId: roles[0]?.id || '',
    })
    setFormErrors({})
    setFormModalOpen(true)
  }

  const openEditModal = (userItem) => {
    setEditingUser(userItem)
    setFormData({
      name: userItem.name,
      email: userItem.email,
      mobile: userItem.mobile.replace(/^\+91/, ''),
      userType: userItem.userType || 'staff',
      roleId: userItem.roleId,
      department: userItem.department || '',
      isActive: userItem.isActive,
    })
    setFormErrors({})
    setFormModalOpen(true)
  }

  const validateForm = () => {
    const errors = {}
    const nameErr = validateFullName(formData.name)
    if (nameErr) errors.name = nameErr
    const emailErr = validateEmail(formData.email)
    if (emailErr) errors.email = emailErr
    const mobileErr = validateMobile(formData.mobile)
    if (mobileErr) errors.mobile = mobileErr
    if (!formData.roleId) errors.roleId = 'Please assign a role.'
    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSaveUser = async (event) => {
    event.preventDefault()
    if (!validateForm()) return

    setSaving(true)
    setError('')
    try {
      const payload = {
        name: formData.name.trim(),
        email: formData.email.trim(),
        mobile: normalizeIndianMobile(formData.mobile),
        userType: formData.userType,
        roleId: formData.roleId,
        department: formData.department.trim() || 'General',
        isActive: formData.isActive,
      }

      if (editingUser) {
        const updated = await usersApi.update(editingUser.id, payload)
        setUsers((prev) => prev.map((u) => (u.id === editingUser.id ? updated : u)))
        setSuccessMessage(`Updated user "${updated.name}" successfully.`)
      } else {
        const created = await usersApi.create(payload)
        setUsers((prev) => [created, ...prev])
        setSuccessMessage(`Added user "${created.name}" successfully.`)
      }
      setFormModalOpen(false)
    } catch (err) {
      setError(err.message || 'Unable to save user.')
    } finally {
      setSaving(false)
    }
  }

  const handleToggleUserStatus = async () => {
    if (!statusTarget) return
    setTogglingStatus(true)
    setError('')
    try {
      const nextActive = !statusTarget.isActive
      const updated = await usersApi.update(statusTarget.id, {
        ...statusTarget,
        isActive: nextActive,
      })
      setUsers((prev) => prev.map((u) => (u.id === statusTarget.id ? updated : u)))
      setSuccessMessage(
        `${updated.name} has been ${nextActive ? 'activated' : 'deactivated'}.`
      )
      setStatusTarget(null)
    } catch (err) {
      setError(err.message || 'Unable to update user status.')
    } finally {
      setTogglingStatus(false)
    }
  }

  const handleDeleteUser = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    setError('')
    try {
      await usersApi.remove(deleteTarget.id)
      setUsers((prev) => prev.filter((u) => u.id !== deleteTarget.id))
      setSuccessMessage(`Deleted user "${deleteTarget.name}".`)
      setDeleteTarget(null)
    } catch (err) {
      setError(err.message || 'Unable to delete user.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Management"
        description="Manage Staff, Client, and Candidate accounts, role assignments, and account status."
        badge={<Badge variant="indigo">{users.length} Accounts</Badge>}
        actions={
          <Button icon="bi-person-plus-fill" onClick={openAddModal}>
            Add User
          </Button>
        }
      />

      {error && <AlertBanner variant="error" message={error} onDismiss={() => setError('')} />}
      {successMessage && (
        <AlertBanner variant="success" message={successMessage} onDismiss={() => setSuccessMessage('')} />
      )}

      {/* User Portal Type Tabs */}
      <div className="flex flex-wrap gap-2">
        {USER_TYPE_TABS.map((tab) => {
          const active = userTypeFilter === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setUserTypeFilter(tab.id)
                setCurrentPage(1)
              }}
              className={`rounded-[10px] px-3.5 py-2 text-[12px] sm:text-[14px] font-semibold border transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-[#2563EB]/15 ${
                active
                  ? 'bg-[#2563EB] text-white border-[#2563EB] shadow-sm'
                  : 'bg-white dark:bg-[#102347] text-[#1E3A8A] dark:text-slate-200 border-[#E2E8F0] dark:border-[#1E40AF] hover:bg-[#EFF6FF] hover:text-[#2563EB]'
              }`}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Search, Filters & Sorting */}
      <Card>
        <CardBody className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="sm:col-span-2 relative">
            <i
              className="bi bi-search absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B] dark:text-blue-300 text-xs"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setCurrentPage(1)
              }}
              placeholder="Search name, email, +91 mobile, or organization..."
              aria-label="Search users"
              className="crm-input pl-8"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value)
              setCurrentPage(1)
            }}
            aria-label="Filter by role"
            className="crm-input"
          >
            <option value="all">All Roles</option>
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value)
              setCurrentPage(1)
            }}
            aria-label="Filter by status"
            className="crm-input"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort users"
            className="crm-input"
          >
            <option value="name-asc">Sort: Name (A–Z)</option>
            <option value="name-desc">Sort: Name (Z–A)</option>
            <option value="role">Sort: Role</option>
            <option value="status">Sort: Active First</option>
          </select>
        </CardBody>
      </Card>

      {loading ? (
        <LoadingSpinner label="Loading accounts..." />
      ) : filteredUsers.length === 0 ? (
        <EmptyState
          icon="bi-people"
          title="No matching users found"
          description="Try clearing your search filters or add a new user account."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setUserTypeFilter('all')
                setSearchQuery('')
                setRoleFilter('all')
                setStatusFilter('all')
              }}
            >
              Reset Filters
            </Button>
          }
        />
      ) : (
        <Card className="overflow-hidden">
          {/* Desktop / Tablet Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-[14px]">
              <thead className="crm-table-head">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">User</th>
                  <th className="px-5 py-3.5 font-semibold">Portal</th>
                  <th className="px-5 py-3.5 font-semibold">Role</th>
                  <th className="px-5 py-3.5 font-semibold">Department / Org</th>
                  <th className="px-5 py-3.5 font-semibold">Status</th>
                  <th className="px-5 py-3.5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E40AF]">
                {paginatedUsers.map((u) => (
                  <tr key={u.id} className="crm-table-row">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-[#0F172A] dark:text-white">{u.name}</p>
                      <p className="text-[12px] text-[#64748B] dark:text-slate-300">
                        {u.email} · {u.mobile}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 capitalize text-[#64748B] dark:text-slate-300">
                      {u.userType || 'staff'}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant="indigo">{u.roleName}</Badge>
                    </td>
                    <td className="px-5 py-3.5 text-[#0F172A] dark:text-slate-200">{u.department}</td>
                    <td className="px-5 py-3.5">
                      <Badge status={u.isActive ? 'active' : 'inactive'} variant={u.isActive ? 'success' : 'slate'} dot>
                        {u.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1">
                        <Button size="sm" variant="ghost" icon="bi-eye" onClick={() => setViewingUser(u)}>
                          View
                        </Button>
                        <Button size="sm" variant="ghost" icon="bi-pencil" onClick={() => openEditModal(u)}>
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => setStatusTarget(u)}
                        >
                          {u.isActive ? 'Deactivate' : 'Activate'}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          icon="bi-trash"
                          className="text-[#B91C1C] hover:bg-red-50 hover:text-[#B91C1C]"
                          onClick={() => setDeleteTarget(u)}
                          aria-label={`Delete ${u.name}`}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card View */}
          <div className="md:hidden divide-y divide-[#E2E8F0] dark:divide-[#1E40AF]">
            {paginatedUsers.map((u) => (
              <div key={u.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[#0F172A] dark:text-white">{u.name}</p>
                    <p className="text-[12px] text-[#64748B] dark:text-slate-300">{u.email}</p>
                    <p className="text-[12px] text-[#64748B] dark:text-slate-300 mt-0.5">{u.mobile}</p>
                  </div>
                  <Badge status={u.isActive ? 'active' : 'inactive'} variant={u.isActive ? 'success' : 'slate'} dot>
                    {u.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[12px]">
                  <Badge variant="indigo">{u.roleName}</Badge>
                  <Badge variant="slate" className="capitalize">{u.userType || 'staff'}</Badge>
                  <span className="text-[#64748B] dark:text-slate-300">{u.department}</span>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button size="sm" variant="secondary" icon="bi-eye" onClick={() => setViewingUser(u)}>
                    View
                  </Button>
                  <Button size="sm" variant="secondary" icon="bi-pencil" onClick={() => openEditModal(u)}>
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant={u.isActive ? 'secondary' : 'primary'}
                    onClick={() => setStatusTarget(u)}
                  >
                    {u.isActive ? 'Deactivate' : 'Activate'}
                  </Button>
                  <Button size="sm" variant="danger" icon="bi-trash" onClick={() => setDeleteTarget(u)}>
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>

          <Pagination
            currentPage={safePage}
            totalItems={filteredUsers.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
          />
        </Card>
      )}

      {/* Add / Edit User Modal */}
      <Modal
        isOpen={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        title={editingUser ? `Edit User — ${editingUser.name}` : 'Add User Account'}
        subtitle="Assign portal type, role, and tenant-scoped access."
        footer={
          <>
            <Button variant="secondary" onClick={() => setFormModalOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="user-form" loading={saving} icon="bi-check2-circle">
              {editingUser ? 'Save Changes' : 'Create User'}
            </Button>
          </>
        }
      >
        <form id="user-form" onSubmit={handleSaveUser} className="space-y-4" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="user-name" className="crm-label">
                Full Name
              </label>
              <input
                id="user-name"
                type="text"
                value={formData.name}
                onChange={(e) => {
                  const cleaned = sanitizeNameInput(e.target.value)
                  setFormData((prev) => ({ ...prev, name: cleaned }))
                  if (formErrors.name) setFormErrors((prev) => ({ ...prev, name: '' }))
                }}
                placeholder="e.g., Priya Sharma"
                className={`crm-input ${formErrors.name ? 'crm-input-error' : ''}`}
              />
              {formErrors.name && <p className="mt-1 text-[12px] font-semibold text-[#B91C1C]">{formErrors.name}</p>}
            </div>

            <div>
              <label htmlFor="user-type" className="crm-label">
                Portal Type
              </label>
              <select
                id="user-type"
                value={formData.userType}
                onChange={(e) => setFormData((prev) => ({ ...prev, userType: e.target.value }))}
                className="crm-input"
              >
                <option value="staff">Staff</option>
                <option value="client">Client</option>
                <option value="candidate">Candidate</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="user-email" className="crm-label">
                Email Address
              </label>
              <input
                id="user-email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
                placeholder="priya@company.com"
                className={`crm-input ${formErrors.email ? 'crm-input-error' : ''}`}
              />
              {formErrors.email && <p className="mt-1 text-[12px] font-semibold text-[#B91C1C]">{formErrors.email}</p>}
            </div>

            <div>
              <label htmlFor="user-mobile" className="crm-label">
                Mobile (+91)
              </label>
              <div className="flex">
                <span className="inline-flex items-center rounded-l-[10px] border border-r-0 border-[#DBEAFE] dark:border-[#1E40AF] bg-[#EFF6FF] dark:bg-[#1E3A8A] px-2.5 text-[12px] font-semibold text-[#1E3A8A] dark:text-blue-200">
                  +91
                </span>
                <input
                  id="user-mobile"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={formData.mobile}
                  onChange={(e) => {
                    const cleaned = sanitizeMobileInput(e.target.value)
                    setFormData((prev) => ({ ...prev, mobile: cleaned }))
                    if (formErrors.mobile) setFormErrors((prev) => ({ ...prev, mobile: '' }))
                  }}
                  placeholder="9876543210"
                  className={`crm-input rounded-l-none ${formErrors.mobile ? 'crm-input-error' : ''}`}
                />
              </div>
              {formErrors.mobile && <p className="mt-1 text-[12px] font-semibold text-[#B91C1C]">{formErrors.mobile}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="user-role" className="crm-label">
                Assigned Role
              </label>
              <select
                id="user-role"
                value={formData.roleId}
                onChange={(e) => setFormData((prev) => ({ ...prev, roleId: e.target.value }))}
                className="crm-input"
              >
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
              {formErrors.roleId && <p className="mt-1 text-[12px] font-semibold text-[#B91C1C]">{formErrors.roleId}</p>}
            </div>

            <div>
              <label htmlFor="user-dept" className="crm-label">
                Department / Organization
              </label>
              <input
                id="user-dept"
                type="text"
                value={formData.department}
                onChange={(e) => setFormData((prev) => ({ ...prev, department: e.target.value }))}
                placeholder="e.g., Talent Acquisition"
                className="crm-input"
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-[14px] text-[#0F172A] dark:text-slate-200 pt-1">
            <input
              type="checkbox"
              checked={formData.isActive}
              onChange={(e) => setFormData((prev) => ({ ...prev, isActive: e.target.checked }))}
              className="h-4 w-4 rounded-[4px] border-[#DBEAFE] text-[#2563EB] focus:ring-4 focus:ring-[#2563EB]/20"
            />
            <span>Account is active and allowed to sign in</span>
          </label>
        </form>
      </Modal>

      {/* View User Details Modal */}
      <Modal
        isOpen={Boolean(viewingUser)}
        onClose={() => setViewingUser(null)}
        title="User Profile Details"
        subtitle={viewingUser?.email}
        footer={
          <Button variant="secondary" onClick={() => setViewingUser(null)}>
            Close
          </Button>
        }
      >
        {viewingUser && (
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[14px]">
            <div>
              <dt className="crm-caption">Full Name</dt>
              <dd className="font-semibold text-[#0F172A] dark:text-white mt-0.5">{viewingUser.name}</dd>
            </div>
            <div>
              <dt className="crm-caption">Portal Type</dt>
              <dd className="mt-0.5 capitalize font-semibold text-[#0F172A] dark:text-white">{viewingUser.userType || 'staff'}</dd>
            </div>
            <div>
              <dt className="crm-caption">Assigned Role</dt>
              <dd className="mt-0.5">
                <Badge variant="indigo">{viewingUser.roleName}</Badge>
              </dd>
            </div>
            <div>
              <dt className="crm-caption">Mobile (+91)</dt>
              <dd className="font-medium text-[#0F172A] dark:text-slate-200 mt-0.5">{viewingUser.mobile}</dd>
            </div>
            <div>
              <dt className="crm-caption">Department / Org</dt>
              <dd className="font-medium text-[#0F172A] dark:text-slate-200 mt-0.5">{viewingUser.department}</dd>
            </div>
            <div>
              <dt className="crm-caption">Status</dt>
              <dd className="mt-0.5">
                <Badge status={viewingUser.isActive ? 'active' : 'inactive'} variant={viewingUser.isActive ? 'success' : 'slate'} dot>
                  {viewingUser.isActive ? 'Active' : 'Inactive'}
                </Badge>
              </dd>
            </div>
            <div>
              <dt className="crm-caption">Last Login</dt>
              <dd className="font-medium text-[#0F172A] dark:text-slate-200 mt-0.5">{viewingUser.lastLogin}</dd>
            </div>
            <div>
              <dt className="crm-caption">Tenant ID</dt>
              <dd className="font-mono text-[12px] text-[#0F172A] dark:text-slate-200 mt-0.5">{viewingUser.companyId}</dd>
            </div>
          </dl>
        )}
      </Modal>

      {/* Activate / Deactivate Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        onConfirm={handleToggleUserStatus}
        loading={togglingStatus}
        variant={statusTarget?.isActive ? 'danger' : 'primary'}
        title={statusTarget?.isActive ? 'Deactivate User Account?' : 'Activate User Account?'}
        confirmLabel={statusTarget?.isActive ? 'Deactivate' : 'Activate'}
        message={
          statusTarget?.isActive
            ? `Deactivating ${statusTarget?.name} will immediately prevent them from signing into the CRM until reactivated.`
            : `Activating ${statusTarget?.name} will restore their access with the ${statusTarget?.roleName} role.`
        }
      />

      {/* Delete User Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteUser}
        loading={deleting}
        variant="danger"
        title="Delete User Account?"
        confirmLabel="Delete User"
        message={`Are you sure you want to permanently remove "${deleteTarget?.name}" (${deleteTarget?.email})?`}
      />
    </div>
  )
}
