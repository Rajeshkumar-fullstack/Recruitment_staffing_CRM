import { useLocation, useNavigate } from 'react-router-dom'
import { Button, Card, CardBody } from '../../components/common'
import { useAuth } from '../../hooks/useAuth'

/**
 * Shown when an authenticated user attempts to navigate to another portal's routes.
 */
export default function UnauthorizedPage() {
  const { user, getDashboardForUser, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const attemptedPath = location.state?.attemptedPath

  const handleGoHome = () => {
    navigate(getDashboardForUser(), { replace: true })
  }

  const handleSwitchAccount = async () => {
    await signOut()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F5F8FF] dark:bg-[#0B1733] px-4 py-12">
      <Card className="w-full max-w-md rounded-[20px]">
        <CardBody className="text-center p-6 sm:p-8">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-[16px] bg-red-50 dark:bg-red-950/60 text-[#B91C1C] dark:text-red-400">
            <i className="bi bi-shield-exclamation text-2xl" aria-hidden="true" />
          </div>
          <h1 className="crm-section-heading">Portal Access Restricted</h1>
          <p className="mt-2 text-[14px] text-[#64748B] dark:text-slate-300 leading-relaxed">
            You are signed in to the{' '}
            <strong className="capitalize text-[#0F172A] dark:text-white">
              {user?.portal || 'current'}
            </strong>{' '}
            portal and do not have permission to view{' '}
            {attemptedPath ? (
              <code className="rounded-[6px] bg-[#EFF6FF] dark:bg-[#1E3A8A] px-1.5 py-0.5 text-[12px] font-semibold text-[#1E3A8A] dark:text-blue-200">
                {attemptedPath}
              </code>
            ) : (
              'this route'
            )}
            .
          </p>

          <div className="mt-6 flex flex-col sm:flex-row gap-2.5 justify-center">
            <Button variant="primary" icon="bi-arrow-left" onClick={handleGoHome}>
              Go to My Dashboard
            </Button>
            <Button variant="secondary" icon="bi-box-arrow-right" onClick={handleSwitchAccount}>
              Switch Account
            </Button>
          </div>
        </CardBody>
      </Card>
    </div>
  )
}
