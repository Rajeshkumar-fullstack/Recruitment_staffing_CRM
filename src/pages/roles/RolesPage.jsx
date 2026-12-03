import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  ConfirmDialog,
  LoadingSpinner,
  Modal,
  PageHeader,
} from '../../components/common'
import { rolesApi } from '../../services/platformService'

export default function RolesPage() {
  const [roles, setRoles] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [modalOpen, setModalOpen] = useState(false)
  const [editingRole, setEditingRole] = useState(null)
  const [viewingRole, setViewingRole] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [nameError, setNameError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    rolesApi
      .list()
      .then(setRoles)
      .catch((err) => setError(err.message || 'Failed to load roles.'))
      .finally(() => setLoading(false))
  }, [])

  const openCreateModal = () => {
    setEditingRole(null)
    setName('')
    setDescription('')
    setNameError('')
    setModalOpen(true)
  }

  const openEditModal = (role) => {
    setEditingRole(role)
    setName(role.name)
    setDescription(role.description || '')
    setNameError('')
    setModalOpen(true)
  }

  const handleSaveRole = async (event) => {
    event.preventDefault()
    if (!name.trim()) {
      setNameError('Role name is required.')
      return
    }
    setNameError('')
    setSaving(true)
    setError('')
    try {
      if (editingRole) {
        const updated = await rolesApi.update(editingRole.id, {
          name: name.trim(),
          description: description.trim(),
        })
        setRoles((prev) => prev.map((r) => (r.id === editingRole.id ? updated : r)))
        setSuccess(`Updated role "${updated.name}".`)
      } else {
        const created = await rolesApi.create({
          name: name.trim(),
          description: description.trim(),
        })
        setRoles((prev) => [...prev, created])
        setSuccess(`Created custom role "${created.name}".`)
      }
      setModalOpen(false)
    } catch (err) {
      setError(err.message || 'Failed to save role.')
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteRole = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    setError('')
    try {
      await rolesApi.remove(deleteTarget.id)
      setRoles((prev) => prev.filter((r) => r.id !== deleteTarget.id))
      setSuccess(`Deleted custom role "${deleteTarget.name}".`)
      setDeleteTarget(null)
    } catch (err) {
      setError(err.message || 'Failed to delete role.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Roles & Permissions"
        description="Define system and custom company roles and configure module-level access permissions."
        badge={<Badge variant="indigo">{roles.length} Roles</Badge>}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to="/permissions">
              <Button variant="secondary" icon="bi-shield-lock">
                Permissions Matrix
              </Button>
            </Link>
            <Button icon="bi-plus-lg" onClick={openCreateModal}>
              Create Role
            </Button>
          </div>
        }
      />

      {error && <AlertBanner variant="error" message={error} onDismiss={() => setError('')} />}
      {success && <AlertBanner variant="success" message={success} onDismiss={() => setSuccess('')} />}

      {loading ? (
        <LoadingSpinner label="Loading company roles..." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {roles.map((role, index) => (
            <Card key={role.id} interactive staggerIndex={index} className="flex flex-col justify-between">
              <CardHeader
                title={role.name}
                subtitle={`${role.userCount} assigned user(s)`}
                action={
                  <Badge variant={role.isSystem ? 'indigo' : 'slate'}>
                    {role.isSystem ? 'System Role' : 'Custom'}
                  </Badge>
                }
              />
              <CardBody className="flex-1 flex flex-col justify-between gap-4">
                <p className="text-[14px] text-[#64748B] dark:text-slate-300 leading-relaxed">
                  {role.description || 'No description provided.'}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#E2E8F0] dark:border-[#1E40AF]">
                  <div className="flex gap-1">
                    <Button size="sm" variant="ghost" icon="bi-eye" onClick={() => setViewingRole(role)}>
                      View
                    </Button>
                    <Button size="sm" variant="ghost" icon="bi-pencil" onClick={() => openEditModal(role)}>
                      Edit
                    </Button>
                    {!role.isSystem && (
                      <Button
                        size="sm"
                        variant="ghost"
                        icon="bi-trash"
                        className="text-[#B91C1C] hover:bg-red-50 hover:text-[#B91C1C]"
                        onClick={() => setDeleteTarget(role)}
                        aria-label={`Delete ${role.name}`}
                      />
                    )}
                  </div>
                  <Link to={`/permissions?role=${role.id}`}>
                    <Button size="sm" variant="secondary" icon="bi-sliders">
                      Permissions
                    </Button>
                  </Link>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}

      {/* Create / Edit Role Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingRole ? `Edit Role — ${editingRole.name}` : 'Create Role'}
        subtitle="Configure role metadata for this tenant."
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="role-form" loading={saving} icon="bi-check2-circle">
              {editingRole ? 'Save Role' : 'Create Role'}
            </Button>
          </>
        }
      >
        <form id="role-form" onSubmit={handleSaveRole} className="space-y-4" noValidate>
          <div>
            <label htmlFor="role-name" className="crm-label">
              Role Name
            </label>
            <input
              id="role-name"
              type="text"
              value={name}
              disabled={Boolean(editingRole?.isSystem)}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Technical Lead"
              className={`crm-input ${nameError ? 'crm-input-error' : ''}`}
            />
            {editingRole?.isSystem && (
              <p className="mt-1 text-[11px] text-[#64748B]">System role names are locked; description remains editable.</p>
            )}
            {nameError && <p className="mt-1 text-[12px] font-semibold text-[#B91C1C]">{nameError}</p>}
          </div>

          <div>
            <label htmlFor="role-desc" className="crm-label">
              Description
            </label>
            <textarea
              id="role-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what responsibilities this role holds..."
              className="crm-input"
            />
          </div>
        </form>
      </Modal>

      {/* View Role Details Modal */}
      <Modal
        isOpen={Boolean(viewingRole)}
        onClose={() => setViewingRole(null)}
        title={viewingRole?.name || 'Role Details'}
        footer={
          <div className="flex gap-2">
            <Link to={`/permissions?role=${viewingRole?.id}`}>
              <Button variant="primary" icon="bi-shield-lock">
                Open Permissions Matrix
              </Button>
            </Link>
            <Button variant="secondary" onClick={() => setViewingRole(null)}>
              Close
            </Button>
          </div>
        }
      >
        {viewingRole && (
          <dl className="space-y-3 text-[14px]">
            <div>
              <dt className="crm-caption">Role Type</dt>
              <dd className="mt-1">
                <Badge variant={viewingRole.isSystem ? 'indigo' : 'slate'}>
                  {viewingRole.isSystem ? 'System Default Role' : 'Custom Company Role'}
                </Badge>
              </dd>
            </div>
            <div>
              <dt className="crm-caption">Assigned Users</dt>
              <dd className="font-semibold text-[#0F172A] dark:text-white mt-0.5">{viewingRole.userCount}</dd>
            </div>
            <div>
              <dt className="crm-caption">Tenant ID</dt>
              <dd className="font-mono text-[12px] text-[#0F172A] dark:text-slate-200 mt-0.5">{viewingRole.companyId}</dd>
            </div>
            <div>
              <dt className="crm-caption">Responsibilities</dt>
              <dd className="text-[#0F172A] dark:text-slate-300 mt-0.5">{viewingRole.description}</dd>
            </div>
          </dl>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteRole}
        loading={deleting}
        variant="danger"
        title="Delete Custom Role?"
        confirmLabel="Delete Role"
        message={`Are you sure you want to delete the custom role "${deleteTarget?.name}"?`}
      />
    </div>
  )
}
