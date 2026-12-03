import { useContext } from 'react'
import { NotificationsContext } from '../context/uiContexts'

export function useNotifications() {
  const context = useContext(NotificationsContext)
  if (!context) {
    throw new Error('useNotifications must be used inside a NotificationsProvider.')
  }
  return context
}
