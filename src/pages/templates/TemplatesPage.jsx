import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  ConfirmDialog,
  EmptyState,
  LoadingSpinner,
  Modal,
  PageHeader,
} from '../../components/common'
import { TEMPLATE_CATEGORIES } from '../../services/m1DemoData'
import { templatesApi } from '../../services/platformService'

const CHANNEL_META = {
  all: {
    title: 'Message Templates',
    description: 'Manage Email (SMTP/Outlook), SMS (MSG91), and WhatsApp Cloud templates.',
  },
  email: {
    title: 'Email Templates',
    description: 'Create and edit email templates with subjects, dynamic variables, and live preview.',
  },
  sms: {
    title: 'SMS Templates',
    description: 'Create and edit concise SMS templates with live character count and MSG91 segment tracking.',
  },
  whatsapp: {
    title: 'WhatsApp Templates',
    description: 'Manage WhatsApp Business Cloud API templates by category, variables, and active status.',
  },
}

const CHANNEL_TABS = [
  { id: 'email', label: 'Email Templates', path: '/templates/email', icon: 'bi-envelope' },
  { id: 'sms', label: 'SMS Templates', path: '/templates/sms', icon: 'bi-chat-dots' },
  { id: 'whatsapp', label: 'WhatsApp Templates', path: '/templates/whatsapp', icon: 'bi-whatsapp' },
]

const PLACEHOLDER_TAGS = [
  '{{candidate_name}}',
  '{{client_name}}',
  '{{job_title}}',
  '{{company_name}}',
  '{{interview_date}}',
  '{{interview_time}}',
  '{{otp_code}}',
  '{{ctc_amount}}',
]

const SAMPLE_PREVIEW_VALUES = {
  '{{candidate_name}}': 'Arjun Nair',
  '{{client_name}}': 'Priya Menon',
  '{{job_title}}': 'Senior React Developer',
  '{{company_name}}': 'Acme Staffing Pvt. Ltd.',
  '{{interview_date}}': '05 Dec 2026',
  '{{interview_time}}': '11:00 AM IST',
  '{{otp_code}}': '482910',
  '{{ctc_amount}}': '₹14,50,000 / year',
  '{{expiry_date}}': '04 Dec 2026',
  '{{test_link}}': 'https://portal.acmestaffing.com/assessment/apt-204',
  '{{offer_validity}}': '7',
}

function renderPreviewText(rawText) {
  let output = String(rawText || '')
  Object.entries(SAMPLE_PREVIEW_VALUES).forEach(([token, sample]) => {
    output = output.split(token).join(sample)
  })
  return output
}

function getSmsMetrics(text) {
  const length = String(text || '').length
  const segments = length === 0 ? 0 : Math.ceil(length / 160)
  return { length, segments }
}

export default function TemplatesPage({ channelFilter = 'email' }) {
  const [templates, setTemplates] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [selectedId, setSelectedId] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Editor Modal
  const [modalOpen, setModalOpen] = useState(false)
  const [editingTemplate, setEditingTemplate] = useState(null)
  const [form, setForm] = useState({
    name: '',
    channel: channelFilter === 'all' ? 'email' : channelFilter,
    category: TEMPLATE_CATEGORIES[0],
    subject: '',
    body: '',
    isActive: true,
  })
  const [formErrors, setFormErrors] = useState({})
  const [saving, setSaving] = useState(false)

  // Delete Confirmation
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    templatesApi
      .list()
      .then((list) => {
        setTemplates(list)
        const firstForChannel = list.find((t) => channelFilter === 'all' || t.channel === channelFilter)
        if (firstForChannel) setSelectedId(firstForChannel.id)
      })
      .catch((err) => setError(err.message || 'Failed to load templates.'))
      .finally(() => setLoading(false))
  }, [channelFilter])

  const filteredTemplates = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return templates.filter((t) => {
      const matchesChannel = channelFilter === 'all' || t.channel === channelFilter
      const matchesCategory = categoryFilter === 'all' || t.category === categoryFilter
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && t.isActive) ||
        (statusFilter === 'inactive' && !t.isActive)
      const matchesSearch =
        !query ||
        t.name.toLowerCase().includes(query) ||
        (t.subject || '').toLowerCase().includes(query) ||
        t.body.toLowerCase().includes(query)

      return matchesChannel && matchesCategory && matchesStatus && matchesSearch
    })
  }, [templates, channelFilter, categoryFilter, statusFilter, searchQuery])

  const selectedTemplate = useMemo(() => {
    return filteredTemplates.find((t) => t.id === selectedId) || filteredTemplates[0] || null
  }, [filteredTemplates, selectedId])

  const meta = CHANNEL_META[channelFilter] || CHANNEL_META.all

  const openCreateModal = () => {
    setEditingTemplate(null)
    setForm({
      name: '',
      channel: channelFilter === 'all' ? 'email' : channelFilter,
      category: categoryFilter === 'all' ? TEMPLATE_CATEGORIES[0] : categoryFilter,
      subject: '',
      body: '',
      isActive: true,
    })
    setFormErrors({})
    setModalOpen(true)
  }

  const openEditModal = (tpl) => {
    setEditingTemplate(tpl)
    setForm({
      name: tpl.name,
      channel: tpl.channel,
      category: tpl.category || TEMPLATE_CATEGORIES[0],
      subject: tpl.subject || '',
      body: tpl.body,
      isActive: tpl.isActive,
    })
    setFormErrors({})
    setModalOpen(true)
  }

  const insertToken = (token) => {
    setForm((prev) => ({
      ...prev,
      body: prev.body ? `${prev.body} ${token}` : token,
    }))
  }

  const validate = () => {
    const errs = {}
    if (!form.name.trim()) errs.name = 'Template name is required.'
    if (form.channel === 'email' && !form.subject.trim()) {
      errs.subject = 'Email subject is required.'
    }
    if (!form.body.trim()) errs.body = 'Message body cannot be empty.'
    setFormErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSave = async (event) => {
    event.preventDefault()
    if (!validate()) return

    setSaving(true)
    setError('')
    try {
      if (editingTemplate) {
        const updated = await templatesApi.update(editingTemplate.id, form)
        setTemplates((prev) => prev.map((t) => (t.id === editingTemplate.id ? updated : t)))
        setSelectedId(updated.id)
        setSuccess(`Updated template "${updated.name}".`)
      } else {
        const created = await templatesApi.create(form)
        setTemplates((prev) => [created, ...prev])
        setSelectedId(created.id)
        setSuccess(`Created template "${created.name}".`)
      }
      setModalOpen(false)
    } catch (err) {
      setError(err.message || 'Failed to save template.')
    } finally {
      setSaving(false)
    }
  }

  const handleToggleStatus = async (tpl) => {
    setError('')
    try {
      const updated = await templatesApi.update(tpl.id, { isActive: !tpl.isActive })
      setTemplates((prev) => prev.map((t) => (t.id === tpl.id ? updated : t)))
      setSuccess(
        `"${updated.name}" marked as ${updated.isActive ? 'Active' : 'Inactive'}.`
      )
    } catch (err) {
      setError(err.message || 'Unable to update template status.')
    }
  }

  const handleDeleteTemplate = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    setError('')
    try {
      await templatesApi.remove(deleteTarget.id)
      setTemplates((prev) => prev.filter((t) => t.id !== deleteTarget.id))
      if (selectedId === deleteTarget.id) setSelectedId('')
      setSuccess(`Deleted template "${deleteTarget.name}".`)
      setDeleteTarget(null)
    } catch (err) {
      setError(err.message || 'Failed to delete template.')
    } finally {
      setDeleting(false)
    }
  }

  const previewRenderedBody = selectedTemplate ? renderPreviewText(selectedTemplate.body) : ''
  const previewSmsStats = getSmsMetrics(previewRenderedBody)
  const formSmsStats = getSmsMetrics(form.body)

  return (
    <div className="space-y-6">
      <PageHeader
        title={meta.title}
        description={meta.description}
        badge={<Badge variant="indigo">{filteredTemplates.length} Templates</Badge>}
        actions={
          <Button icon="bi-plus-lg" onClick={openCreateModal}>
            New Template
          </Button>
        }
      />

      <AlertBanner
        variant="info"
        message="Live message dispatch requires configured SMTP/Outlook, MSG91, or WhatsApp Cloud API credentials on the Django backend. Delivery statuses reflect provider confirmation only."
      />

      {error && <AlertBanner variant="error" message={error} onDismiss={() => setError('')} />}
      {success && <AlertBanner variant="success" message={success} onDismiss={() => setSuccess('')} />}

      {/* Channel Tabs */}
      <div className="flex flex-wrap gap-2">
        {CHANNEL_TABS.map((tab) => {
          const active = channelFilter === tab.id
          return (
            <Link
              key={tab.id}
              to={tab.path}
              className={`inline-flex items-center gap-2 rounded-[10px] px-3.5 py-2 text-[12px] sm:text-[14px] font-semibold border transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-[#2563EB]/15 ${
                active
                  ? 'bg-[#2563EB] text-white border-[#2563EB] shadow-sm'
                  : 'bg-white dark:bg-[#102347] text-[#1E3A8A] dark:text-slate-200 border-[#E2E8F0] dark:border-[#1E40AF] hover:bg-[#EFF6FF] hover:text-[#2563EB]'
              }`}
            >
              <i className={`bi ${tab.icon}`} aria-hidden="true" />
              <span>{tab.label}</span>
            </Link>
          )
        })}
      </div>

      {/* Search, Category & Status Filters */}
      <Card>
        <CardBody className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="sm:col-span-2 relative">
            <i className="bi bi-search absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B] dark:text-blue-300 text-xs" aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search templates by name, subject, or content..."
              aria-label="Search templates"
              className="crm-input pl-8"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by template category"
            className="crm-input"
          >
            <option value="all">All Categories</option>
            {TEMPLATE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by template status"
            className="crm-input"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>
        </CardBody>
      </Card>

      {loading ? (
        <LoadingSpinner label="Loading templates..." />
      ) : filteredTemplates.length === 0 ? (
        <EmptyState
          icon="bi-chat-square-text"
          title="No templates match these filters"
          description="Create a new template or adjust your search, category, or status filters."
          action={
            <Button icon="bi-plus-lg" onClick={openCreateModal}>
              Create Template
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Templates List */}
          <Card className="lg:col-span-5 overflow-hidden">
            <CardHeader title={`Templates (${filteredTemplates.length})`} />
            <CardBody className="p-0 divide-y divide-[#E2E8F0] dark:divide-[#1E40AF]">
              {filteredTemplates.map((tpl) => {
                const isSelected = selectedTemplate?.id === tpl.id
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setSelectedId(tpl.id)}
                    className={`w-full text-left px-5 py-4 transition-colors duration-200 ${
                      isSelected
                        ? 'bg-[#EFF6FF] dark:bg-[#1E40AF]/45'
                        : 'hover:bg-[#EFF6FF]/50 dark:hover:bg-[#1E3A8A]/30'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[14px] font-semibold text-[#0F172A] dark:text-white">{tpl.name}</p>
                      <Badge
                        variant={tpl.channel === 'whatsapp' ? 'success' : tpl.channel === 'sms' ? 'warning' : 'indigo'}
                      >
                        {tpl.channel.toUpperCase()}
                      </Badge>
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <span className="text-[12px] font-semibold text-[#2563EB] dark:text-blue-300">
                        {tpl.category || 'General'}
                      </span>
                      <Badge status={tpl.isActive ? 'active' : 'inactive'} variant={tpl.isActive ? 'success' : 'slate'} dot>
                        {tpl.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>
                    <p className="mt-1.5 text-[12px] text-[#64748B] dark:text-slate-300 line-clamp-2">
                      {renderPreviewText(tpl.body)}
                    </p>
                  </button>
                )
              })}
            </CardBody>
          </Card>

          {/* Preview Pane */}
          <Card className="lg:col-span-7">
            {selectedTemplate && (
              <>
                <CardHeader
                  title={selectedTemplate.name}
                  subtitle={`${selectedTemplate.category || 'General'} · ${selectedTemplate.channel.toUpperCase()} · Updated ${selectedTemplate.updatedAt}`}
                  action={
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => handleToggleStatus(selectedTemplate)}
                      >
                        {selectedTemplate.isActive ? 'Set Inactive' : 'Set Active'}
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        icon="bi-pencil"
                        onClick={() => openEditModal(selectedTemplate)}
                      >
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        icon="bi-trash"
                        onClick={() => setDeleteTarget(selectedTemplate)}
                      >
                        Delete
                      </Button>
                    </div>
                  }
                />
                <CardBody className="space-y-4">
                  {selectedTemplate.channel === 'email' && (
                    <div className="rounded-[12px] border border-[#E2E8F0] dark:border-[#1E40AF] bg-[#EFF6FF]/60 dark:bg-[#0B1733] px-4 py-3">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400">
                        Preview Subject
                      </p>
                      <p className="text-[14px] font-semibold text-[#0F172A] dark:text-white mt-0.5">
                        {renderPreviewText(selectedTemplate.subject)}
                      </p>
                    </div>
                  )}

                  <div className="rounded-[12px] border border-[#E2E8F0] dark:border-[#1E40AF] bg-[#F5F8FF] dark:bg-[#0B1733] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400">
                        Message Preview
                      </span>
                      <div className="flex items-center gap-2">
                        {selectedTemplate.channel === 'sms' && (
                          <Badge variant="slate">
                            {previewSmsStats.length} chars · {previewSmsStats.segments} SMS segment(s)
                          </Badge>
                        )}
                        <Badge status={selectedTemplate.isActive ? 'active' : 'inactive'} variant={selectedTemplate.isActive ? 'success' : 'slate'} dot>
                          {selectedTemplate.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </div>
                    </div>
                    <pre className="whitespace-pre-wrap font-sans text-[14px] text-[#0F172A] dark:text-slate-200 leading-relaxed">
                      {previewRenderedBody}
                    </pre>
                  </div>
                </CardBody>
              </>
            )}
          </Card>
        </div>
      )}

      {/* Create / Edit Template Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTemplate ? `Edit Template — ${editingTemplate.name}` : 'Create Message Template'}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="template-form" loading={saving} icon="bi-check2-circle">
              Save Template
            </Button>
          </>
        }
      >
        <form id="template-form" onSubmit={handleSave} className="space-y-4" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-1">
              <label htmlFor="tpl-name" className="crm-label">
                Template Name
              </label>
              <input
                id="tpl-name"
                type="text"
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="e.g., Interview Invite"
                className={`crm-input ${formErrors.name ? 'crm-input-error' : ''}`}
              />
              {formErrors.name && <p className="mt-1 text-[12px] font-semibold text-[#B91C1C]">{formErrors.name}</p>}
            </div>

            <div>
              <label htmlFor="tpl-channel" className="crm-label">
                Channel
              </label>
              <select
                id="tpl-channel"
                value={form.channel}
                onChange={(e) => setForm((prev) => ({ ...prev, channel: e.target.value }))}
                className="crm-input"
              >
                <option value="email">Email (SMTP / Outlook)</option>
                <option value="sms">SMS (MSG91)</option>
                <option value="whatsapp">WhatsApp Cloud API</option>
              </select>
            </div>

            <div>
              <label htmlFor="tpl-category" className="crm-label">
                Category
              </label>
              <select
                id="tpl-category"
                value={form.category}
                onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                className="crm-input"
              >
                {TEMPLATE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {form.channel === 'email' && (
            <div>
              <label htmlFor="tpl-subject" className="crm-label">
                Email Subject
              </label>
              <input
                id="tpl-subject"
                type="text"
                value={form.subject}
                onChange={(e) => setForm((prev) => ({ ...prev, subject: e.target.value }))}
                placeholder="Subject line with optional {{job_title}}"
                className={`crm-input ${formErrors.subject ? 'crm-input-error' : ''}`}
              />
              {formErrors.subject && <p className="mt-1 text-[12px] font-semibold text-[#B91C1C]">{formErrors.subject}</p>}
            </div>
          )}

          <div>
            <p className="crm-label mb-1.5">Insert Dynamic Variable</p>
            <div className="flex flex-wrap gap-1.5">
              {PLACEHOLDER_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => insertToken(tag)}
                  className="rounded-[8px] border border-[#DBEAFE] dark:border-[#2563EB] bg-[#EFF6FF] dark:bg-[#0B1733] px-2.5 py-1 text-[11px] font-mono text-[#2563EB] dark:text-blue-300 hover:bg-[#DBEAFE] dark:hover:bg-[#1E3A8A] transition-colors duration-200"
                >
                  + {tag}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="tpl-body" className="crm-label mb-0">
                Message Body
              </label>
              {form.channel === 'sms' && (
                <span
                  className={`text-[12px] font-semibold ${
                    formSmsStats.length > 160 ? 'text-[#B45309]' : 'text-[#2563EB] dark:text-blue-300'
                  }`}
                >
                  {formSmsStats.length} / 160 chars ({formSmsStats.segments} segment{formSmsStats.segments === 1 ? '' : 's'})
                </span>
              )}
            </div>
            <textarea
              id="tpl-body"
              rows={6}
              value={form.body}
              onChange={(e) => setForm((prev) => ({ ...prev, body: e.target.value }))}
              className={`crm-input font-sans ${formErrors.body ? 'crm-input-error' : ''}`}
            />
            {formErrors.body && <p className="mt-1 text-[12px] font-semibold text-[#B91C1C]">{formErrors.body}</p>}
          </div>

          <label className="flex items-center gap-2 text-[14px] text-[#0F172A] dark:text-slate-200">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm((prev) => ({ ...prev, isActive: e.target.checked }))}
              className="h-4 w-4 rounded-[4px] border-[#DBEAFE] text-[#2563EB] focus:ring-4 focus:ring-[#2563EB]/20"
            />
            <span>Template is active</span>
          </label>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteTemplate}
        loading={deleting}
        variant="danger"
        title="Delete Message Template?"
        confirmLabel="Delete Template"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? Automated workflows referencing this template will no longer find it.`}
      />
    </div>
  )
}
