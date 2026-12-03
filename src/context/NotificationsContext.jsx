import { useCallback, useEffect, useMemo, useState } from 'react'
import { NotificationsContext } from './uiContexts'
import { notificationsApi } from '../services/platformService'

export function NotificationsProvider({ children }) {
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)

  const refreshNotifications = useCallback(async () => {
    setLoading(true)
    try {
      const list = await notificationsApi.list()
      setNotifications(Array.isArray(list) ? list : [])
    } catch {
      // Keep current notifications if refresh fails
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshNotifications()
  }, [refreshNotifications])

  const markNotificationRead = useCallback(async (id, unread = false) => {
    setNotifications((prev) => prev.map((item) => (item.id === id ? { ...item, unread } : item)))
    await notificationsApi.markRead(id, unread)
  }, [])

  const markAllRead = useCallback(async () => {
    setNotifications((prev) => prev.map((item) => ({ ...item, unread: false })))
    await notificationsApi.markAllRead()
  }, [])

  const removeNotification = useCallback(async (id) => {
    setNotifications((prev) => prev.filter((item) => item.id !== id))
    await notificationsApi.remove(id)
  }, [])

  const clearAllNotifications = useCallback(async () => {
    setNotifications([])
    await notificationsApi.clearAll()
  }, [])

  const unreadCount = useMemo(
    () => notifications.filter((item) => item.unread).length,
    [notifications]
  )

  const value = useMemo(
    () => ({
      notifications,
      unreadCount,
      loading,
      refreshNotifications,
      markNotificationRead,
      markAllRead,
      removeNotification,
      clearAllNotifications,
    }),
    [
      notifications,
      unreadCount,
      loading,
      refreshNotifications,
      markNotificationRead,
      markAllRead,
      removeNotification,
      clearAllNotifications,
    ]
  )

  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>
}
