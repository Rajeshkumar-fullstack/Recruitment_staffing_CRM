import { useEffect, useState } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  ConfirmDialog,
  LoadingSpinner,
  PageHeader,
} from '../../components/common'
import { subscriptionApi } from '../../services/platformService'

export default function SubscriptionPage() {
  const [sub, setSub] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [planNotice, setPlanNotice] = useState('')
  const [pendingPlan, setPendingPlan] = useState(null)
  const [updatingPlan, setUpdatingPlan] = useState(false)

  useEffect(() => {
    subscriptionApi
      .get()
      .then(setSub)
      .catch((err) => setError(err.message || 'Failed to load subscription details.'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return <LoadingSpinner label="Loading subscription & usage..." fullHeight />
  }

  if (error || !sub) {
    return <AlertBanner variant="error" message={error || 'Subscription data unavailable.'} />
  }

  const handleConfirmPlanChange = async () => {
    if (!pendingPlan) return
    setUpdatingPlan(true)
    setError('')
    try {
      const updated = await subscriptionApi.selectPlan(pendingPlan.id)
      setSub(updated)
      setPlanNotice(
        `Plan switched to ${pendingPlan.name}. Live payment checkout connects automatically once payment provider credentials are configured.`
      )
      setPendingPlan(null)
    } catch (err) {
      setError(err.message || 'Unable to change subscription plan.')
    } finally {
      setUpdatingPlan(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Subscription & Billing"
        description="Monitor your active plan, start and renewal dates, available plans, usage limits, and billing history."
        badge={<Badge variant="success" dot>{sub.status}</Badge>}
      />

      {planNotice && (
        <AlertBanner variant="info" message={planNotice} onDismiss={() => setPlanNotice('')} />
      )}

      {/* Current Plan Summary */}
      <Card staggerIndex={0}>
        <CardBody className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="crm-section-heading">{sub.planName}</h2>
              <Badge status={sub.status} variant="success" dot>{sub.status}</Badge>
            </div>
            <p className="text-[14px] text-[#64748B] dark:text-slate-300">
              Billing cycle: <strong className="text-[#0F172A] dark:text-white">{sub.billingCycle}</strong> · Tenant ID:{' '}
              <code className="font-mono text-[12px] text-[#1E3A8A] dark:text-blue-200">{sub.tenantId}</code>
            </p>
          </div>

          <div className="flex flex-wrap gap-6 text-[14px]">
            <div>
              <p className="crm-caption">Plan Rate</p>
              <p className="text-[18px] font-bold text-[#0F172A] dark:text-white">{sub.priceInr}</p>
            </div>
            <div>
              <p className="crm-caption">Start Date</p>
              <p className="text-[18px] font-bold text-[#0F172A] dark:text-white">{sub.startDate}</p>
            </div>
            <div>
              <p className="crm-caption">Renewal Date</p>
              <p className="text-[18px] font-bold text-[#2563EB] dark:text-blue-300">{sub.renewalDate}</p>
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Usage Quotas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {sub.usage.map((item, idx) => {
          const pct = Math.min(100, Math.round((item.used / item.limit) * 100))
          return (
            <Card key={item.metric} interactive staggerIndex={idx + 1}>
              <CardBody className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="crm-caption">{item.metric}</p>
                  <span className="text-[12px] font-bold text-[#2563EB] dark:text-blue-300">{pct}%</span>
                </div>
                <p className="text-[22px] font-extrabold text-[#0F172A] dark:text-white leading-tight">
                  {item.used}{' '}
                  <span className="text-[12px] font-medium text-[#64748B] dark:text-slate-400">
                    / {item.limit} {item.unit}
                  </span>
                </p>
                <div className="h-2 w-full rounded-full bg-[#EFF6FF] dark:bg-[#0B1733] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#2563EB] transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </CardBody>
            </Card>
          )
        })}
      </div>

      {/* Available Plans & Pricing Cards */}
      <Card>
        <CardHeader
          title="Available Subscription Plans"
          subtitle="Upgrade or downgrade your tenant tier"
        />
        <CardBody className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(sub.plans || []).map((plan) => {
            const isCurrent = plan.id === sub.planId
            return (
              <div
                key={plan.id}
                className={`rounded-[16px] border p-5 flex flex-col justify-between gap-4 transition-all duration-200 ${
                  isCurrent
                    ? 'border-[#2563EB] bg-[#EFF6FF] dark:bg-[#1E40AF]/45 shadow-card'
                    : 'border-[#E2E8F0] dark:border-[#1E40AF] bg-white dark:bg-[#0B1733] hover:border-[#DBEAFE] hover:shadow-card-hover'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="crm-card-title">{plan.name}</p>
                    {isCurrent && <Badge variant="indigo">Current Plan</Badge>}
                  </div>
                  <p className="mt-2 text-[28px] font-extrabold tracking-tight text-[#2563EB] dark:text-blue-300">
                    {plan.price}
                  </p>
                  <p className="mt-2 text-[12px] text-[#64748B] dark:text-slate-300 leading-relaxed">
                    {plan.summary}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant={isCurrent ? 'secondary' : 'primary'}
                  disabled={isCurrent}
                  onClick={() => setPendingPlan(plan)}
                >
                  {isCurrent ? 'Active Plan' : 'Switch to Plan'}
                </Button>
              </div>
            )
          })}
        </CardBody>
      </Card>

      {/* Recharts Consumption + Available Features */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Monthly AI & Interview Quota Usage"
            subtitle="Screenings and interviews processed under current subscription"
          />
          <CardBody>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sub.monthlyConsumption} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '10px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="screenings"
                    name="AI CV Screenings"
                    fill="#2563EB"
                    radius={[6, 6, 0, 0]}
                    animationDuration={1100}
                  />
                  <Bar
                    dataKey="interviews"
                    name="AI Interviews"
                    fill="#38BDF8"
                    radius={[6, 6, 0, 0]}
                    animationDuration={1100}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Included Plan Features" subtitle="Active entitlements for this tenant" />
          <CardBody>
            <ul className="space-y-2.5 text-[14px]">
              {(sub.features || []).map((feat) => (
                <li key={feat} className="flex items-start gap-2.5 text-[#0F172A] dark:text-slate-200">
                  <i className="bi bi-check-circle text-[#15803D] dark:text-emerald-400 mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      </div>

      {/* Billing History */}
      <Card className="overflow-hidden">
        <CardHeader title="Billing History & Payment Status" subtitle="Invoices synced from backend billing provider" />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[14px]">
            <thead className="crm-table-head">
              <tr>
                <th className="px-5 py-3 font-semibold">Invoice ID</th>
                <th className="px-5 py-3 font-semibold">Date</th>
                <th className="px-5 py-3 font-semibold">Payment Method</th>
                <th className="px-5 py-3 font-semibold">Amount</th>
                <th className="px-5 py-3 font-semibold text-right">Payment Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E40AF]">
              {sub.invoices.map((inv) => (
                <tr key={inv.id} className="crm-table-row">
                  <td className="px-5 py-3.5 font-semibold text-[#0F172A] dark:text-white">{inv.id}</td>
                  <td className="px-5 py-3.5 text-[#64748B] dark:text-slate-300">{inv.date}</td>
                  <td className="px-5 py-3.5 text-[#64748B] dark:text-slate-300">{inv.method}</td>
                  <td className="px-5 py-3.5 font-semibold text-[#0F172A] dark:text-white">{inv.amount}</td>
                  <td className="px-5 py-3.5 text-right">
                    <Badge status={inv.status} variant="success" dot>{inv.status}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <ConfirmDialog
        isOpen={Boolean(pendingPlan)}
        onClose={() => setPendingPlan(null)}
        onConfirm={handleConfirmPlanChange}
        loading={updatingPlan}
        variant="primary"
        title={`Switch to ${pendingPlan?.name}?`}
        confirmLabel="Confirm Plan Change"
        message={`Your organization will switch to ${pendingPlan?.name} (${pendingPlan?.price}). Payment provider checkout triggers when backend billing credentials are configured.`}
      />
    </div>
  )
}
