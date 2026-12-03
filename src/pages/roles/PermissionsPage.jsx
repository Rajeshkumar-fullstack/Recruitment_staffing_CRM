import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  LoadingSpinner,
  PageHeader,
} from '../../components/common'
import {
  PERMISSION_ACTIONS,
  PERMISSION_MODULES,
  PERMISSION_SCOPES,
} from '../../services/m1DemoData'
import { permissionsApi, rolesApi } from '../../services/platformService'

function createEmptyMatrix() {
  const empty = {}
  PERMISSION_MODULES.forEach((mod) => {
    const actions = {}
    PERMISSION_ACTIONS.forEach((action) => {
      actions[action] = false
    })
    empty[mod.key] = { scope: 'own', actions }
  })
  return empty
}

export default function PermissionsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [roles, setRoles] = useState([])
  const [selectedRoleId, setSelectedRoleId] = useState(searchParams.get('role') || '')
  const [matrix, setMatrix] = useState(createEmptyMatrix)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    rolesApi
      .list()
      .then((list) => {
        setRoles(list)
        if (list.length > 0 && !selectedRoleId) {
          setSelectedRoleId(list[0].id)
        }
      })
      .catch((err) => setError(err.message || 'Failed to load roles.'))
  }, [selectedRoleId])

  useEffect(() => {
    if (!selectedRoleId) return
    setLoading(true)
    setError('')
    permissionsApi
      .getForRole(selectedRoleId)
      .then((loaded) => {
        const merged = createEmptyMatrix()
        PERMISSION_MODULES.forEach((mod) => {
          if (loaded[mod.key]) {
            merged[mod.key] = {
              scope: loaded[mod.key].scope || 'own',
              actions: { ...merged[mod.key].actions, ...loaded[mod.key].actions },
            }
          }
        })
        setMatrix(merged)
      })
      .catch((err) => setError(err.message || 'Failed to load permissions matrix.'))
      .finally(() => setLoading(false))
  }, [selectedRoleId])

  const handleToggleAction = (moduleKey, actionKey) => {
    setMatrix((prev) => ({
      ...prev,
      [moduleKey]: {
        ...prev[moduleKey],
        actions: {
          ...prev[moduleKey].actions,
          [actionKey]: !prev[moduleKey].actions[actionKey],
        },
      },
    }))
  }

  const handleScopeChange = (moduleKey, scope) => {
    setMatrix((prev) => ({
      ...prev,
      [moduleKey]: {
        ...prev[moduleKey],
        scope,
      },
    }))
  }

  const handleSave = async () => {
    if (!selectedRoleId) return
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      await permissionsApi.saveForRole(selectedRoleId, matrix)
      const roleName = roles.find((r) => r.id === selectedRoleId)?.name || 'selected role'
      setSuccess(`Saved permission controls for ${roleName}. Backend enforces authorization on all API requests.`)
    } catch (err) {
      setError(err.message || 'Failed to save permission controls.')
    } finally {
      setSaving(false)
    }
  }

  const handleExportCsv = () => {
    const roleName = roles.find((r) => r.id === selectedRoleId)?.name || selectedRoleId
    const header = ['Module', 'Scope', ...PERMISSION_ACTIONS.map((a) => a.toUpperCase())].join(',')
    const rows = PERMISSION_MODULES.map((mod) => {
      const entry = matrix[mod.key]
      const flags = PERMISSION_ACTIONS.map((act) => (entry?.actions?.[act] ? 'YES' : 'NO'))
      return [`"${mod.label}"`, entry?.scope || 'own', ...flags].join(',')
    })
    const csv = [header, ...rows].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `permissions-${roleName.toLowerCase().replace(/\s+/g, '-')}.csv`
    link.click()
    URL.revokeObjectURL(url)
    setSuccess(`Exported permission matrix for ${roleName} as CSV.`)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Permissions Matrix"
        description="Dynamic Create, Read, Update, Delete, Approve, Override, and Export controls per role and record scope."
        badge={<Badge variant="indigo">RBAC Matrix</Badge>}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon="bi-download" onClick={handleExportCsv} disabled={loading}>
              Export CSV
            </Button>
            <Button icon="bi-check2-circle" loading={saving} onClick={handleSave} disabled={loading}>
              Save Permissions
            </Button>
          </div>
        }
      />

      <AlertBanner
        variant="info"
        message="Frontend permission settings configure UI visibility and sync with the backend role_permissions table. Django REST Framework enforces every API check on the server."
      />

      {error && <AlertBanner variant="error" message={error} onDismiss={() => setError('')} />}
      {success && <AlertBanner variant="success" message={success} onDismiss={() => setSuccess('')} />}

      <Card className="overflow-hidden">
        <CardHeader
          title="Select Role to Configure"
          subtitle="Permissions are loaded dynamically per role from backend APIs"
          action={
            <select
              value={selectedRoleId}
              onChange={(e) => {
                setSelectedRoleId(e.target.value)
                setSearchParams({ role: e.target.value })
                setSuccess('')
              }}
              aria-label="Select role"
              className="crm-input sm:w-56 font-semibold"
            >
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          }
        />

        <CardBody className="p-0">
          {loading ? (
            <LoadingSpinner label="Loading permission matrix..." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[14px]">
                <thead className="crm-table-head">
                  <tr>
                    <th className="px-4 py-3 font-semibold min-w-[190px]">Module</th>
                    <th className="px-4 py-3 font-semibold min-w-[140px]">Record Scope</th>
                    {PERMISSION_ACTIONS.map((action) => (
                      <th key={action} className="px-3 py-3 font-semibold text-center">
                        {action}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E40AF]">
                  {PERMISSION_MODULES.map((mod) => {
                    const row = matrix[mod.key]
                    return (
                      <tr key={mod.key} className="crm-table-row">
                        <td className="px-4 py-3 font-semibold text-[#0F172A] dark:text-white">
                          {mod.label}
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={row?.scope || 'own'}
                            onChange={(e) => handleScopeChange(mod.key, e.target.value)}
                            aria-label={`${mod.label} scope`}
                            className="crm-input min-h-[34px] py-1 px-2.5 text-[12px] capitalize font-semibold"
                          >
                            {PERMISSION_SCOPES.map((sc) => (
                              <option key={sc} value={sc}>
                                {sc}
                              </option>
                            ))}
                          </select>
                        </td>
                        {PERMISSION_ACTIONS.map((action) => (
                          <td key={action} className="px-3 py-3 text-center">
                            <input
                              type="checkbox"
                              checked={Boolean(row?.actions?.[action])}
                              onChange={() => handleToggleAction(mod.key, action)}
                              aria-label={`${mod.label} ${action}`}
                              className="h-4 w-4 rounded-[4px] border-[#DBEAFE] text-[#2563EB] focus:ring-4 focus:ring-[#2563EB]/20 cursor-pointer"
                            />
                          </td>
                        ))}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  )
}
