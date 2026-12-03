import { useEffect, useState } from 'react'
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
import { settingsApi } from '../../services/platformService'
import { normalizeIndianMobile, sanitizeMobileInput, validateEmail, validateMobile } from '../../utils/validation'

export default function CompanySettingsPage() {
  const [form, setForm] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})
  const [apiError, setApiError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    settingsApi
      .get()
      .then((data) => {
        setForm({
          ...data,
          contactPhone: (data.contactPhone || '').replace(/^\+91/, ''),
        })
      })
      .catch((err) => setApiError(err.message || 'Failed to load company settings.'))
      .finally(() => setLoading(false))
  }, [])

  const handleLogoUpload = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setErrors((prev) => ({ ...prev, logoUrl: 'Please select a valid image file (PNG, JPG, SVG).' }))
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      setForm((prev) => ({ ...prev, logoUrl: String(reader.result || '') }))
      setErrors((prev) => ({ ...prev, logoUrl: '' }))
    }
    reader.readAsDataURL(file)
  }

  const validate = () => {
    const next = {}
    if (!form.companyName?.trim()) next.companyName = 'Company name is required.'
    const emailErr = validateEmail(form.contactEmail)
    if (emailErr) next.contactEmail = emailErr
    const phoneErr = validateMobile(form.contactPhone)
    if (phoneErr) next.contactPhone = phoneErr
    if (!form.addressLine1?.trim()) next.addressLine1 = 'Street address is required.'
    if (!form.city?.trim()) next.city = 'City is required.'
    if (!form.state?.trim()) next.state = 'State is required.'
    if (Number(form.defaultScreeningCutoff) < 0 || Number(form.defaultScreeningCutoff) > 100) {
      next.defaultScreeningCutoff = 'Cutoff must be between 0 and 100.'
    }
    if (Number(form.recordingRetentionDays) < 1) {
      next.recordingRetentionDays = 'Retention days must be at least 1.'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!validate()) return

    setSaving(true)
    setApiError('')
    setSuccess('')
    try {
      const updated = await settingsApi.update({
        ...form,
        companyName: form.companyName.trim(),
        contactEmail: form.contactEmail.trim(),
        contactPhone: normalizeIndianMobile(form.contactPhone),
        defaultScreeningCutoff: Number(form.defaultScreeningCutoff),
        recordingRetentionDays: Number(form.recordingRetentionDays),
        offerValidityDays: Number(form.offerValidityDays),
      })
      setForm({
        ...updated,
        contactPhone: (updated.contactPhone || '').replace(/^\+91/, ''),
      })
      setSuccess('Company settings saved successfully.')
    } catch (err) {
      setApiError(err.message || 'Failed to save company settings.')
    } finally {
      setSaving(false)
    }
  }

  if (loading || !form) {
    return <LoadingSpinner label="Loading company settings..." fullHeight />
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      <PageHeader
        title="Company Settings"
        description="Manage company branding, contact details, office address, regional preferences, and platform defaults."
        badge={<Badge variant="indigo">Company Profile</Badge>}
        actions={
          <Button type="submit" loading={saving} icon="bi-check2-circle">
            Save Changes
          </Button>
        }
      />

      {apiError && <AlertBanner variant="error" message={apiError} onDismiss={() => setApiError('')} />}
      {success && <AlertBanner variant="success" message={success} onDismiss={() => setSuccess('')} />}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Company Profile & Logo */}
        <Card staggerIndex={0} className="lg:col-span-2">
          <CardHeader title="Company Profile & Information" subtitle="Identity displayed across portals, emails, and offer letters" />
          <CardBody className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-4 border-b border-[#E2E8F0] dark:border-[#1E40AF]">
              <div className="h-20 w-20 rounded-[10px] border border-[#DBEAFE] dark:border-[#2563EB] bg-[#EFF6FF] dark:bg-[#0B1733] flex items-center justify-center overflow-hidden shrink-0">
                {form.logoUrl ? (
                  <img src={form.logoUrl} alt="Company logo preview" className="h-full w-full object-contain" />
                ) : (
                  <i className="bi bi-building text-2xl text-[#2563EB]" aria-hidden="true" />
                )}
              </div>
              <div className="space-y-2">
                <p className="text-[14px] font-bold text-[#1E3A8A] dark:text-white">Company Logo</p>
                <div className="flex flex-wrap gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-[#E2E8F0] dark:border-[#1E40AF] bg-white dark:bg-[#0B1733] px-3 py-1.5 text-[12px] font-semibold text-[#1E3A8A] dark:text-blue-200 hover:bg-[#EFF6FF] hover:text-[#2563EB] transition-colors duration-200">
                    <i className="bi bi-upload" aria-hidden="true" />
                    <span>Upload Logo</span>
                    <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                  </label>
                  {form.logoUrl && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setForm((prev) => ({ ...prev, logoUrl: '' }))}
                    >
                      Remove
                    </Button>
                  )}
                </div>
                {errors.logoUrl && <p className="text-[12px] font-semibold text-[#B91C1C]">{errors.logoUrl}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="company-name" className="crm-label">
                  Company Name
                </label>
                <input
                  id="company-name"
                  type="text"
                  value={form.companyName}
                  onChange={(e) => setForm((prev) => ({ ...prev, companyName: e.target.value }))}
                  className={`crm-input ${errors.companyName ? 'crm-input-error' : ''}`}
                />
                {errors.companyName && <p className="mt-1 text-[12px] font-semibold text-[#B91C1C]">{errors.companyName}</p>}
              </div>

              <div>
                <label htmlFor="legal-name" className="crm-label">
                  Registered Legal Name
                </label>
                <input
                  id="legal-name"
                  type="text"
                  value={form.legalName}
                  onChange={(e) => setForm((prev) => ({ ...prev, legalName: e.target.value }))}
                  className="crm-input"
                />
              </div>

              <div>
                <label htmlFor="contact-email" className="crm-label">
                  Company Email
                </label>
                <input
                  id="contact-email"
                  type="email"
                  value={form.contactEmail}
                  onChange={(e) => setForm((prev) => ({ ...prev, contactEmail: e.target.value }))}
                  className={`crm-input ${errors.contactEmail ? 'crm-input-error' : ''}`}
                />
                {errors.contactEmail && <p className="mt-1 text-[12px] font-semibold text-[#B91C1C]">{errors.contactEmail}</p>}
              </div>

              <div>
                <label htmlFor="contact-phone" className="crm-label">
                  Phone Number (+91)
                </label>
                <div className="flex">
                  <span className="inline-flex items-center rounded-l-[10px] border border-r-0 border-[#DBEAFE] dark:border-[#1E40AF] bg-[#EFF6FF] dark:bg-[#1E3A8A] px-3 text-[12px] font-semibold text-[#1E3A8A] dark:text-blue-200">
                    +91
                  </span>
                  <input
                    id="contact-phone"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={form.contactPhone}
                    onChange={(e) => setForm((prev) => ({ ...prev, contactPhone: sanitizeMobileInput(e.target.value) }))}
                    className={`crm-input rounded-l-none ${errors.contactPhone ? 'crm-input-error' : ''}`}
                  />
                </div>
                {errors.contactPhone && <p className="mt-1 text-[12px] font-semibold text-[#B91C1C]">{errors.contactPhone}</p>}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="company-website" className="crm-label">
                  Website URL
                </label>
                <input
                  id="company-website"
                  type="url"
                  value={form.website}
                  onChange={(e) => setForm((prev) => ({ ...prev, website: e.target.value }))}
                  className="crm-input"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="company-about" className="crm-label">
                  Company Information
                </label>
                <textarea
                  id="company-about"
                  rows={3}
                  value={form.companyAbout || ''}
                  onChange={(e) => setForm((prev) => ({ ...prev, companyAbout: e.target.value }))}
                  className="crm-input"
                />
              </div>
            </div>
          </CardBody>
        </Card>

        {/* Regional & General Platform Rules */}
        <Card staggerIndex={1}>
          <CardHeader title="Regional & General Settings" subtitle="Locale, timezone, date format, and CRM defaults" />
          <CardBody className="space-y-4">
            <div>
              <label htmlFor="locale" className="crm-label">
                Regional Format
              </label>
              <select
                id="locale"
                value={form.locale || 'en-IN'}
                onChange={(e) => setForm((prev) => ({ ...prev, locale: e.target.value }))}
                className="crm-input"
              >
                <option value="en-IN">India (en-IN · INR ₹)</option>
                <option value="en-US">United States (en-US)</option>
                <option value="en-GB">United Kingdom (en-GB)</option>
              </select>
            </div>

            <div>
              <label htmlFor="timezone" className="crm-label">
                Time Zone
              </label>
              <select
                id="timezone"
                value={form.timezone}
                onChange={(e) => setForm((prev) => ({ ...prev, timezone: e.target.value }))}
                className="crm-input"
              >
                <option value="Asia/Kolkata">Asia/Kolkata (IST · UTC+05:30)</option>
                <option value="UTC">UTC</option>
              </select>
            </div>

            <div>
              <label htmlFor="date-format" className="crm-label">
                Date Format
              </label>
              <select
                id="date-format"
                value={form.dateFormat || 'DD/MM/YYYY'}
                onChange={(e) => setForm((prev) => ({ ...prev, dateFormat: e.target.value }))}
                className="crm-input"
              >
                <option value="DD/MM/YYYY">DD/MM/YYYY (30/11/2026)</option>
                <option value="MM/DD/YYYY">MM/DD/YYYY (11/30/2026)</option>
                <option value="YYYY-MM-DD">YYYY-MM-DD (2026-11-30)</option>
              </select>
            </div>

            <div>
              <label htmlFor="cutoff" className="crm-label">
                Default AI Screening Cutoff (%)
              </label>
              <input
                id="cutoff"
                type="number"
                min="0"
                max="100"
                value={form.defaultScreeningCutoff}
                onChange={(e) => setForm((prev) => ({ ...prev, defaultScreeningCutoff: e.target.value }))}
                className={`crm-input ${errors.defaultScreeningCutoff ? 'crm-input-error' : ''}`}
              />
              {errors.defaultScreeningCutoff && (
                <p className="mt-1 text-[12px] font-semibold text-[#B91C1C]">{errors.defaultScreeningCutoff}</p>
              )}
            </div>

            <div>
              <label htmlFor="strike-action" className="crm-label">
                3-Strike Proctoring Action
              </label>
              <select
                id="strike-action"
                value={form.proctoringStrikeAction}
                onChange={(e) => setForm((prev) => ({ ...prev, proctoringStrikeAction: e.target.value }))}
                className="crm-input"
              >
                <option value="freeze">Freeze &amp; Send to Recruiter Review</option>
                <option value="terminate">Terminate Attempt Immediately</option>
              </select>
            </div>

            <div>
              <label htmlFor="retention" className="crm-label">
                Recording Retention (Days)
              </label>
              <input
                id="retention"
                type="number"
                min="1"
                value={form.recordingRetentionDays}
                onChange={(e) => setForm((prev) => ({ ...prev, recordingRetentionDays: e.target.value }))}
                className={`crm-input ${errors.recordingRetentionDays ? 'crm-input-error' : ''}`}
              />
              {errors.recordingRetentionDays && (
                <p className="mt-1 text-[12px] font-semibold text-[#B91C1C]">{errors.recordingRetentionDays}</p>
              )}
            </div>

            <label className="flex items-center gap-2.5 text-[14px] text-[#0F172A] dark:text-slate-200 pt-1">
              <input
                type="checkbox"
                checked={Boolean(form.blindScreeningDefault)}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, blindScreeningDefault: e.target.checked }))
                }
                className="h-4 w-4 rounded-[4px] border-[#DBEAFE] text-[#2563EB] focus:ring-4 focus:ring-[#2563EB]/20"
              />
              <span>Enable Blind Screening by default</span>
            </label>
          </CardBody>
        </Card>
      </div>

      {/* Office Address */}
      <Card staggerIndex={2}>
        <CardHeader title="Company Address" subtitle="Used for invoices, offer letters, and compliance records" />
        <CardBody className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="sm:col-span-2 lg:col-span-4">
            <label htmlFor="addr-1" className="crm-label">
              Address Line
            </label>
            <input
              id="addr-1"
              type="text"
              value={form.addressLine1}
              onChange={(e) => setForm((prev) => ({ ...prev, addressLine1: e.target.value }))}
              className={`crm-input ${errors.addressLine1 ? 'crm-input-error' : ''}`}
            />
            {errors.addressLine1 && <p className="mt-1 text-[12px] font-semibold text-[#B91C1C]">{errors.addressLine1}</p>}
          </div>

          <div>
            <label htmlFor="city" className="crm-label">
              City
            </label>
            <input
              id="city"
              type="text"
              value={form.city}
              onChange={(e) => setForm((prev) => ({ ...prev, city: e.target.value }))}
              className={`crm-input ${errors.city ? 'crm-input-error' : ''}`}
            />
            {errors.city && <p className="mt-1 text-[12px] font-semibold text-[#B91C1C]">{errors.city}</p>}
          </div>

          <div>
            <label htmlFor="state" className="crm-label">
              State
            </label>
            <input
              id="state"
              type="text"
              value={form.state}
              onChange={(e) => setForm((prev) => ({ ...prev, state: e.target.value }))}
              className={`crm-input ${errors.state ? 'crm-input-error' : ''}`}
            />
            {errors.state && <p className="mt-1 text-[12px] font-semibold text-[#B91C1C]">{errors.state}</p>}
          </div>

          <div>
            <label htmlFor="postal" className="crm-label">
              PIN / Postal Code
            </label>
            <input
              id="postal"
              type="text"
              value={form.postalCode}
              onChange={(e) => setForm((prev) => ({ ...prev, postalCode: e.target.value }))}
              className="crm-input"
            />
          </div>

          <div>
            <label htmlFor="country" className="crm-label">
              Country
            </label>
            <input
              id="country"
              type="text"
              value={form.country}
              onChange={(e) => setForm((prev) => ({ ...prev, country: e.target.value }))}
              className="crm-input"
            />
          </div>
        </CardBody>
      </Card>
    </form>
  )
}
