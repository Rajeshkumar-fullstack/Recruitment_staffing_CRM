import { Badge, Card, CardBody, CardHeader, PageHeader } from '../../components/common'
import { useAuth } from '../../hooks/useAuth'

const CLIENT_SUMMARY_ITEMS = [
  { label: 'Active Job Requests', value: '3', change: '+1 this month', icon: 'bi-briefcase' },
  { label: 'Shortlisted to Review', value: '8', change: 'Ready for client feedback', icon: 'bi-people' },
  { label: 'Approved for HR Round', value: '4', change: '60%+ AI match score', icon: 'bi-check2-circle' },
]

export default function ClientDashboardPage() {
  const { user } = useAuth()

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${user?.name || 'Client Reviewer'}`}
        description="Review your open requisitions and shortlisted candidates shared by the staffing team."
        badge={<Badge variant="indigo" dot>Client Portal</Badge>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {CLIENT_SUMMARY_ITEMS.map((item, index) => (
          <Card key={item.label} interactive staggerIndex={index}>
            <CardBody className="flex items-start justify-between gap-4">
              <div>
                <p className="crm-caption">{item.label}</p>
                <p className="mt-1.5 text-[28px] font-extrabold tracking-tight text-[#2563EB] dark:text-blue-300 leading-none">
                  {item.value}
                </p>
                <p className="mt-2 text-[12px] text-[#64748B] dark:text-slate-400">{item.change}</p>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#EFF6FF] dark:bg-[#1E3A8A] text-[#2563EB] dark:text-blue-200">
                <i className={`bi ${item.icon} text-lg`} aria-hidden="true" />
              </div>
            </CardBody>
          </Card>
        ))}
      </div>

      <Card staggerIndex={3}>
        <CardHeader
          title="Client Account Context"
          subtitle="Strict portal & tenant isolation enforced"
        />
        <CardBody className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-[14px]">
          <div>
            <p className="crm-caption">Organization</p>
            <p className="font-semibold text-[#0F172A] dark:text-white mt-1">
              {user?.companyName || 'Client Organization'}
            </p>
          </div>
          <div>
            <p className="crm-caption">Signed-in Contact</p>
            <p className="font-semibold text-[#0F172A] dark:text-white mt-1">
              {user?.email || user?.mobile}
            </p>
          </div>
          <div>
            <p className="crm-caption">Staff CRM Access</p>
            <p className="font-semibold text-[#15803D] dark:text-emerald-400 mt-1">
              Blocked (Isolated Portal)
            </p>
          </div>
        </CardBody>
      </Card>
    </div>
  )
}
