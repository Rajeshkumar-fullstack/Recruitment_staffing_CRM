import { useMemo, useState } from 'react'
import {
  Badge,
  Button,
  Card,
  CardBody,
  ConfirmDialog,
  EmptyState,
  LoadingSpinner,
  PageHeader,
} from '../../components/common'
import { useNotifications } from '../../hooks/useNotifications'

export default function NotificationsPage() {
  const {
    notifications,
    unreadCount,
    loading,
    markNotificationRead,
    markAllRead,
    removeNotification,
    clearAllNotifications,
  } = useNotifications()
  const [statusFilter, setStatusFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false)

  const categories = useMemo(() => {
    const set = new Set(notifications.map((n) => n.category).filter(Boolean))
    return ['all', ...Array.from(set)]
  }, [notifications])

  const filtered = useMemo(() => {
    return notifications.filter((item) => {
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'unread' && item.unread) ||
        (statusFilter === 'read' && !item.unread)
      const matchesCategory = categoryFilter === 'all' || item.category === categoryFilter
      return matchesStatus && matchesCategory
    })
  }, [notifications, statusFilter, categoryFilter])

  const handleConfirmClear = async () => {
    await clearAllNotifications()
    setClearConfirmOpen(false)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications Center"
        description="Track security alerts, user updates, template edits, and subscription notices."
        badge={
          <Badge variant={unreadCount > 0 ? 'indigo' : 'slate'} dot>
            {unreadCount} Unread
          </Badge>
        }
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              icon="bi-check2-all"
              disabled={unreadCount === 0}
              onClick={markAllRead}
            >
              Mark All Read
            </Button>
            <Button
              variant="secondary"
              icon="bi-trash"
              disabled={notifications.length === 0}
              onClick={() => setClearConfirmOpen(true)}
            >
              Clear All
            </Button>
          </div>
        }
      />

      {/* Filters */}
      <Card>
        <CardBody className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {['all', 'unread', 'read'].map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-[10px] px-3.5 py-2 text-[12px] font-semibold capitalize border transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-[#2563EB]/15 ${
                  statusFilter === status
                    ? 'bg-[#2563EB] text-white border-[#2563EB] shadow-sm'
                    : 'bg-white dark:bg-[#0B1733] text-[#1E3A8A] dark:text-slate-200 border-[#E2E8F0] dark:border-[#1E40AF] hover:bg-[#EFF6FF] hover:text-[#2563EB]'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter notifications by category"
            className="crm-input sm:w-52"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'all' ? 'All Categories' : cat}
              </option>
            ))}
          </select>
        </CardBody>
      </Card>

      {loading ? (
        <LoadingSpinner label="Loading notifications..." />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="bi-bell-slash"
          title="No notifications to show"
          description="You are all caught up."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="divide-y divide-[#E2E8F0] dark:divide-[#1E40AF]">
            {filtered.map((item) => (
              <div
                key={item.id}
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-4 sm:px-6 transition-colors duration-200 ${
                  item.unread
                    ? 'bg-[#EFF6FF] dark:bg-[#1E3A8A]/40'
                    : 'hover:bg-[#EFF6FF]/40 dark:hover:bg-[#1E3A8A]/20'
                }`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        item.unread ? 'bg-[#2563EB]' : 'bg-[#64748B]/40 dark:bg-slate-600'
                      }`}
                    />
                    <p className="text-[14px] font-semibold text-[#0F172A] dark:text-white">{item.title}</p>
                    <Badge variant="slate">{item.category}</Badge>
                  </div>
                  <p className="text-[14px] text-[#64748B] dark:text-slate-300">{item.message}</p>
                  <p className="text-[12px] text-[#64748B] dark:text-slate-400">{item.createdAt}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={item.unread ? 'bi-check2' : 'bi-envelope-open'}
                    onClick={() => markNotificationRead(item.id, !item.unread)}
                  >
                    {item.unread ? 'Mark Read' : 'Mark Unread'}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    icon="bi-x-lg"
                    onClick={() => removeNotification(item.id)}
                    aria-label={`Dismiss ${item.title}`}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <ConfirmDialog
        isOpen={clearConfirmOpen}
        onClose={() => setClearConfirmOpen(false)}
        onConfirm={handleConfirmClear}
        variant="danger"
        title="Clear All Notifications?"
        confirmLabel="Clear All"
        message="This will remove all notifications from your current notification feed."
      />
    </div>
  )
}
