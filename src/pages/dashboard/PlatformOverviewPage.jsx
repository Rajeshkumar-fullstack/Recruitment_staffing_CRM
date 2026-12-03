import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { Badge, Button, Card, CardBody, CardHeader, LoadingSpinner, PageHeader } from '../../components/common'
import {
  auditApi,
  dashboardApi,
  rolesApi,
  settingsApi,
  subscriptionApi,
  templatesApi,
  usersApi,
} from '../../services/platformService'
import { useNotifications } from '../../hooks/useNotifications'

export default function PlatformOverviewPage() {
  const { notifications, unreadCount } = useNotifications()
  const [summary, setSummary] = useState(null)
  const [users, setUsers] = useState([])
  const [roles, setRoles] = useState([])
  const [templates, setTemplates] = useState([])
  const [settings, setSettings] = useState(null)
  const [subscription, setSubscription] = useState(null)
  const [recentAudits, setRecentAudits] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    Promise.all([
      dashboardApi.getSummary(),
      usersApi.list(),
      rolesApi.list(),
      templatesApi.list(),
      settingsApi.get(),
      subscriptionApi.get(),
      auditApi.list(),
    ])
      .then(([dashData, userList, roleList, tplList, settingsData, subData, auditList]) => {
        if (!active) return
        setSummary(dashData)
        setUsers(Array.isArray(userList) ? userList : [])
        setRoles(Array.isArray(roleList) ? roleList : [])
        setTemplates(Array.isArray(tplList) ? tplList : [])
        setSettings(settingsData)
        setSubscription(subData)
        setRecentAudits(Array.isArray(auditList) ? auditList.slice(0, 4) : [])
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const userStats = useMemo(() => {
    const totalUsers = users.length
    const activeStaff = users.filter((u) => (u.userType || 'staff') === 'staff' && u.isActive).length
    const activeClients = users.filter((u) => u.userType === 'client' && u.isActive).length
    const registeredCandidates = users.filter((u) => u.userType === 'candidate').length
    const inactiveUsers = users.filter((u) => !u.isActive).length

    return {
      totalUsers,
      activeStaff,
      activeClients,
      registeredCandidates,
      inactiveUsers,
      chartData: [
        { category: 'Staff', active: activeStaff, total: users.filter((u) => (u.userType || 'staff') === 'staff').length },
        { category: 'Clients', active: activeClients, total: users.filter((u) => u.userType === 'client').length },
        { category: 'Candidates', active: users.filter((u) => u.userType === 'candidate' && u.isActive).length, total: registeredCandidates },
      ],
    }
  }, [users])

  if (loading || !summary) {
    return <LoadingSpinner label="Loading TalentPulse dashboard..." fullHeight />
  }

  const kpiCards = [
    {
      label: 'Total Users',
      value: userStats.totalUsers,
      helper: `${userStats.inactiveUsers} inactive ${userStats.inactiveUsers === 1 ? 'account' : 'accounts'}`,
      icon: 'bi-people',
      to: '/users',
    },
    {
      label: 'Active Staff',
      value: userStats.activeStaff,
      helper: `${roles.length} configured roles`,
      icon: 'bi-person-badge',
      to: '/roles',
    },
    {
      label: 'Active Clients',
      value: userStats.activeClients,
      helper: 'Isolated client portal',
      icon: 'bi-building-check',
      to: '/users',
    },
    {
      label: 'Registered Candidates',
      value: userStats.registeredCandidates,
      helper: `${summary.kpis.totalCandidates} total applicants in CRM`,
      icon: 'bi-person-vcard',
      to: '/users',
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Dashboard"
        description="User statistics, system configuration, notifications, subscription overview, and recent login activity."
        badge={<Badge variant="success" dot>Operational</Badge>}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to="/jobs">
              <Button variant="secondary" icon="bi-briefcase">
                Jobs &amp; Applications
              </Button>
            </Link>
            <Link to="/users">
              <Button variant="secondary" icon="bi-person-plus">
                Manage Users
              </Button>
            </Link>
            <Link to="/roles">
              <Button variant="secondary" icon="bi-shield-lock">
                Roles &amp; Access
              </Button>
            </Link>
            <Link to="/settings">
              <Button variant="primary" icon="bi-building-gear">
                Company Settings
              </Button>
            </Link>
          </div>
        }
      />

      {/* 4 Primary M1 User KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map((card, index) => (
          <Link key={card.label} to={card.to} className="block group">
            <Card interactive staggerIndex={index} className="h-full">
              <CardBody className="flex items-start justify-between gap-4">
                <div>
                  <p className="crm-caption">{card.label}</p>
                  <p className="mt-1.5 text-[28px] font-extrabold tracking-tight text-[#2563EB] dark:text-blue-300 leading-none">
                    {card.value}
                  </p>
                  <p className="mt-2 text-[12px] text-[#64748B] dark:text-slate-400">{card.helper}</p>
                </div>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#EFF6FF] dark:bg-[#1E3A8A] text-[#2563EB] dark:text-blue-200 transition-colors duration-200 group-hover:bg-[#DBEAFE]">
                  <i className={`bi ${card.icon} text-lg`} aria-hidden="true" />
                </div>
              </CardBody>
            </Card>
          </Link>
        ))}
      </div>

      {/* User Statistics & Recruitment Activity Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card staggerIndex={4} className="lg:col-span-5">
          <CardHeader
            title="User Statistics by Portal"
            subtitle="Active vs total registered accounts across Staff, Clients, and Candidates"
            action={<Badge variant="indigo">Platform Users</Badge>}
          />
          <CardBody>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={userStats.chartData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="category" tick={{ fontSize: 12, fill: '#64748B' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '10px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="active"
                    name="Active Accounts"
                    fill="#2563EB"
                    radius={[6, 6, 0, 0]}
                    animationDuration={1100}
                  />
                  <Bar
                    dataKey="total"
                    name="Total Registered"
                    fill="#38BDF8"
                    radius={[6, 6, 0, 0]}
                    animationDuration={1100}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardBody>
        </Card>

        <Card staggerIndex={5} className="lg:col-span-7">
          <CardHeader
            title="Platform & Hiring Velocity"
            subtitle="Monthly candidate intake vs shortlisted profiles"
            action={<Badge variant="indigo">Monthly Trend</Badge>}
          />
          <CardBody>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={summary.monthlyPerformance} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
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
                  <Area
                    type="monotone"
                    dataKey="applications"
                    name="Applications"
                    stroke="#2563EB"
                    fill="#EFF6FF"
                    strokeWidth={2.5}
                    animationDuration={1200}
                  />
                  <Area
                    type="monotone"
                    dataKey="shortlisted"
                    name="Shortlisted"
                    stroke="#38BDF8"
                    fill="#DBEAFE"
                    strokeWidth={2}
                    animationDuration={1200}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardBody>
        </Card>
      </div>

      {/* System Overview + Subscription Overview + Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card staggerIndex={6} className="lg:col-span-4">
          <CardHeader
            title="System Overview"
            subtitle="Tenant & security configuration"
            action={
              <Link to="/settings" className="text-[12px] font-semibold text-[#2563EB] hover:text-[#1D4ED8] hover:underline">
                Configure
              </Link>
            }
          />
          <CardBody className="space-y-3 text-[14px]">
            <div className="flex items-center justify-between py-1.5 border-b border-[#E2E8F0] dark:border-[#1E40AF]">
              <span className="text-[#64748B] dark:text-slate-300">Company</span>
              <span className="font-semibold text-[#0F172A] dark:text-white truncate max-w-[180px]">
                {settings?.companyName}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-[#E2E8F0] dark:border-[#1E40AF]">
              <span className="text-[#64748B] dark:text-slate-300">Active Templates</span>
              <span className="font-semibold text-[#2563EB] dark:text-blue-300">
                {templates.filter((t) => t.isActive).length} / {templates.length}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-[#E2E8F0] dark:border-[#1E40AF]">
              <span className="text-[#64748B] dark:text-slate-300">Blind Screening Default</span>
              <Badge variant={settings?.blindScreeningDefault ? 'success' : 'slate'}>
                {settings?.blindScreeningDefault ? 'Enabled' : 'Disabled'}
              </Badge>
            </div>
            <div className="flex items-center justify-between py-1.5">
              <span className="text-[#64748B] dark:text-slate-300">Recording Retention</span>
              <span className="font-semibold text-[#0F172A] dark:text-white">
                {settings?.recordingRetentionDays || 90} days
              </span>
            </div>
          </CardBody>
        </Card>

        <Card staggerIndex={7} className="lg:col-span-4">
          <CardHeader
            title="Subscription Overview"
            subtitle="Current plan & seat utilization"
            action={
              <Link to="/subscription" className="text-[12px] font-semibold text-[#2563EB] hover:text-[#1D4ED8] hover:underline">
                Manage
              </Link>
            }
          />
          <CardBody className="space-y-3 text-[14px]">
            <div className="flex items-center justify-between gap-2">
              <p className="font-bold text-[#1E3A8A] dark:text-white">{subscription?.planName}</p>
              <Badge variant="success" dot>{subscription?.status}</Badge>
            </div>
            <p className="text-[12px] text-[#64748B] dark:text-slate-300">
              {subscription?.priceInr} · Renews on{' '}
              <strong className="text-[#2563EB] dark:text-blue-300">{subscription?.renewalDate}</strong>
            </p>
            {(subscription?.usage || []).slice(0, 2).map((u) => {
              const pct = Math.min(100, Math.round((u.used / u.limit) * 100))
              return (
                <div key={u.metric} className="space-y-1.5">
                  <div className="flex justify-between text-[12px]">
                    <span className="text-[#64748B] dark:text-slate-300">{u.metric}</span>
                    <span className="font-semibold text-[#0F172A] dark:text-white">
                      {u.used} / {u.limit} {u.unit}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#EFF6FF] dark:bg-[#0B1733] overflow-hidden">
                    <div className="h-full rounded-full bg-[#2563EB] transition-all duration-500" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              )
            })}
          </CardBody>
        </Card>

        <Card staggerIndex={8} className="lg:col-span-4">
          <CardHeader
            title="Notifications"
            subtitle={`${unreadCount} unread system alert(s)`}
            action={
              <Link to="/notifications" className="text-[12px] font-semibold text-[#2563EB] hover:text-[#1D4ED8] hover:underline">
                View all
              </Link>
            }
          />
          <CardBody className="p-0 divide-y divide-[#E2E8F0] dark:divide-[#1E40AF]">
            {notifications.slice(0, 3).map((item) => (
              <div key={item.id} className="px-4 py-3 sm:px-6 space-y-0.5 transition-colors duration-200 hover:bg-[#EFF6FF]/40">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[12px] font-bold text-[#0F172A] dark:text-white truncate">{item.title}</p>
                  {item.unread && <span className="h-2 w-2 shrink-0 rounded-full bg-[#2563EB]" />}
                </div>
                <p className="text-[12px] text-[#64748B] dark:text-slate-300 line-clamp-1">{item.message}</p>
                <p className="text-[11px] text-[#64748B] dark:text-slate-400">{item.createdAt}</p>
              </div>
            ))}
          </CardBody>
        </Card>
      </div>

      {/* Recent Login History + Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 overflow-hidden">
          <CardHeader
            title="Recent Login History"
            subtitle="Latest Staff, Client, and Candidate portal sign-ins"
            action={
              <Link to="/audit-logs" className="text-[12px] font-semibold text-[#2563EB] hover:text-[#1D4ED8] hover:underline">
                Audit Logs
              </Link>
            }
          />
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[14px]">
              <thead className="crm-table-head">
                <tr>
                  <th className="px-4 py-3 font-semibold">User</th>
                  <th className="px-4 py-3 font-semibold">Portal / Role</th>
                  <th className="px-4 py-3 font-semibold">IP Address</th>
                  <th className="px-4 py-3 font-semibold">Time</th>
                  <th className="px-4 py-3 font-semibold text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E40AF]">
                {(summary.recentLogins || []).map((entry) => (
                  <tr key={entry.id} className="crm-table-row">
                    <td className="px-4 py-3 font-semibold text-[#0F172A] dark:text-white">{entry.name}</td>
                    <td className="px-4 py-3 text-[#64748B] dark:text-slate-300">
                      {entry.portal} · {entry.role}
                    </td>
                    <td className="px-4 py-3 font-mono text-[12px] text-[#64748B] dark:text-slate-300">
                      {entry.ipAddress}
                    </td>
                    <td className="px-4 py-3 text-[12px] text-[#64748B] dark:text-slate-300">{entry.timestamp}</td>
                    <td className="px-4 py-3 text-right">
                      <Badge status={entry.status} variant="success" dot>{entry.status}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader
            title="Recent Activities"
            subtitle="Latest platform configuration and security events"
            action={
              <Link to="/audit-logs" className="text-[12px] font-semibold text-[#2563EB] hover:text-[#1D4ED8] hover:underline">
                View all
              </Link>
            }
          />
          <CardBody className="p-0 divide-y divide-[#E2E8F0] dark:divide-[#1E40AF]">
            {recentAudits.map((log) => (
              <div key={log.id} className="px-4 py-3.5 sm:px-6 space-y-1 transition-colors duration-200 hover:bg-[#EFF6FF]/40">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[12px] font-bold text-[#0F172A] dark:text-white">{log.username}</p>
                  <Badge variant="indigo">{log.module}</Badge>
                </div>
                <p className="text-[12px] text-[#64748B] dark:text-slate-300 line-clamp-2">{log.details}</p>
                <p className="text-[11px] font-mono text-[#64748B] dark:text-slate-400">{log.timestamp}</p>
              </div>
            ))}
          </CardBody>
        </Card>
      </div>
    </div>
  )
}
