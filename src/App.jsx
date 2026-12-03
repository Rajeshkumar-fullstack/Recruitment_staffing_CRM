import M3CandidatesModule from './modules/candidates/M3CandidatesModule'
import { Link, Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './layouts/AppLayout'
import AuthLayout from './layouts/AuthLayout'
import CandidateAuthLayout from './layouts/CandidateAuthLayout'
import PortalLayout from './layouts/PortalLayout'
import { ProtectedRoute, PublicOnlyRoute } from './components/auth/ProtectedRoute'
import LoginPage from './pages/auth/LoginPage'
import CandidateLoginPage from './pages/auth/CandidateLoginPage'
import CandidateRegisterPage from './pages/auth/CandidateRegisterPage'
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage'
import UnauthorizedPage from './pages/auth/UnauthorizedPage'
import CareersPage from './pages/portals/CareersPage'
import PublicJobDetailPage from './pages/portals/PublicJobDetailPage'
import JobApplicationPage from './pages/portals/JobApplicationPage'
import JobsListPage from './pages/jobs/JobsListPage'
import JobFormPage from './pages/jobs/JobFormPage'
import JobApprovalsPage from './pages/jobs/JobApprovalsPage'
import JobDetailPage from './pages/jobs/JobDetailPage'
import BulkCvUploadPage from './pages/applications/BulkCvUploadPage'
import PlatformOverviewPage from './pages/dashboard/PlatformOverviewPage'
import UsersPage from './pages/users/UsersPage'
import RolesPage from './pages/roles/RolesPage'
import PermissionsPage from './pages/roles/PermissionsPage'
import CompanySettingsPage from './pages/settings/CompanySettingsPage'
import TemplatesPage from './pages/templates/TemplatesPage'
import NotificationsPage from './pages/notifications/NotificationsPage'
import AuditLogsPage from './pages/audit/AuditLogsPage'
import SubscriptionPage from './pages/subscription/SubscriptionPage'
import ClientDashboardPage from './pages/portals/ClientDashboardPage'
import CandidateDashboardPage from './pages/portals/CandidateDashboardPage'
import { Button, EmptyState } from './components/common'

export default function App() {
  return (
    <Routes>
      {/* Public Auth Routes (redirect to user's own dashboard if already signed in) */}
      <Route element={<PublicOnlyRoute />}>
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage initialPortal="staff" />} />
          <Route path="/staff/login" element={<LoginPage initialPortal="staff" />} />
          <Route path="/client/login" element={<LoginPage initialPortal="client" />} />
          <Route path="/signup" element={<LoginPage initialPortal="staff" initialMode="signup" />} />
          <Route path="/register" element={<LoginPage initialPortal="staff" initialMode="signup" />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        </Route>
      </Route>

      <Route element={<PublicOnlyRoute portal="candidate" />}>
        <Route element={<CandidateAuthLayout />}>
          <Route path="/candidate/login" element={<CandidateLoginPage />} />
          <Route path="/candidate/register" element={<CandidateRegisterPage />} />
        </Route>
      </Route>

      {/* Public Careers / Open Roles Portal */}
      <Route element={<CandidateAuthLayout />}>
        <Route path="/careers" element={<CareersPage />} />
        <Route path="/careers/:jobId" element={<PublicJobDetailPage />} />
        <Route path="/careers/:jobId/apply" element={<JobApplicationPage />} />
        <Route path="/apply" element={<JobApplicationPage />} />
        <Route path="/open-roles" element={<Navigate to="/careers" replace />} />
      </Route>

      <Route path="/auth-portals" element={<Navigate to="/login" replace />} />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />

      {/* Staff Portal Routes (M1 Platform — strictly restricted to staff role) */}
      <Route element={<ProtectedRoute allowedPortals={['staff']} loginPath="/staff/login" />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<PlatformOverviewPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />

          <Route
            element={
              <ProtectedRoute
                allowedPortals={['staff']}
                allowedStaffRoles={['Admin', 'HR Manager', 'Recruiter']}
                loginPath="/staff/login"
              />
            }
          >
            <Route path="/candidates" element={<M3CandidatesModule />} />
          </Route>

          <Route
            element={
              <ProtectedRoute
                allowedPortals={['staff']}
                allowedStaffRoles={['Admin', 'HR Manager']}
                loginPath="/staff/login"
              />
            }
          >
            <Route path="/users" element={<UsersPage />} />
            <Route path="/roles" element={<RolesPage />} />
            <Route path="/permissions" element={<PermissionsPage />} />
            <Route path="/settings" element={<CompanySettingsPage />} />
          </Route>

          <Route
            element={
              <ProtectedRoute
                allowedPortals={['staff']}
                allowedStaffRoles={['Admin', 'HR Manager', 'Recruiter']}
                loginPath="/staff/login"
              />
            }
          >
            <Route path="/templates" element={<Navigate to="/templates/email" replace />} />
            <Route path="/templates/email" element={<TemplatesPage channelFilter="email" />} />
            <Route path="/templates/sms" element={<TemplatesPage channelFilter="sms" />} />
            <Route path="/templates/whatsapp" element={<TemplatesPage channelFilter="whatsapp" />} />
          </Route>

          <Route
            element={
              <ProtectedRoute
                allowedPortals={['staff']}
                allowedStaffRoles={['Admin', 'HR Manager', 'Management']}
                loginPath="/staff/login"
              />
            }
          >
            <Route path="/audit-logs" element={<AuditLogsPage />} />
          </Route>

          <Route
            element={
              <ProtectedRoute
                allowedPortals={['staff']}
                allowedStaffRoles={['Admin']}
                loginPath="/staff/login"
              />
            }
          >
            <Route path="/subscription" element={<SubscriptionPage />} />
          </Route>

          {/* M2 Jobs & Applications Staff Routes */}
          <Route
            element={
              <ProtectedRoute
                allowedPortals={['staff']}
                allowedStaffRoles={['Admin', 'HR Manager', 'Recruiter', 'Interviewer', 'Management']}
                loginPath="/staff/login"
              />
            }
          >
            <Route path="/jobs" element={<JobsListPage />} />
            <Route path="/jobs/:jobId" element={<JobDetailPage />} />
          </Route>

          <Route
            element={
              <ProtectedRoute
                allowedPortals={['staff']}
                allowedStaffRoles={['Admin', 'HR Manager', 'Recruiter']}
                loginPath="/staff/login"
              />
            }
          >
            <Route path="/jobs/new" element={<JobFormPage />} />
            <Route path="/jobs/:jobId/edit" element={<JobFormPage />} />
            <Route path="/applications/bulk-upload" element={<BulkCvUploadPage />} />
          </Route>

          <Route
            element={
              <ProtectedRoute
                allowedPortals={['staff']}
                allowedStaffRoles={['Admin', 'HR Manager']}
                loginPath="/staff/login"
              />
            }
          >
            <Route path="/jobs/approvals" element={<JobApprovalsPage />} />
          </Route>
        </Route>
      </Route>

      {/* Client Portal Routes (isolated from Staff and Candidate portals) */}
      <Route element={<ProtectedRoute allowedPortals={['client']} loginPath="/client/login" />}>
        <Route
          element={
            <PortalLayout
              portalLabel="Agency Client Portal"
              portalIcon="bi-building-check"
              accentBadge="Client"
            />
          }
        >
          <Route path="/client/dashboard" element={<ClientDashboardPage />} />
        </Route>
      </Route>

      {/* Candidate Portal Routes (isolated from Staff and Client portals) */}
      <Route element={<ProtectedRoute allowedPortals={['candidate']} loginPath="/candidate/login" />}>
        <Route
          element={
            <PortalLayout
              portalLabel="Candidate Self-Service Portal"
              portalIcon="bi-person-vcard"
              accentBadge="Candidate"
            />
          }
        >
          <Route path="/candidate/dashboard" element={<CandidateDashboardPage />} />
        </Route>
      </Route>

      {/* Fallback 404 */}
      <Route
        path="*"
        element={
          <div className="min-h-screen flex items-center justify-center bg-[#F5F8FF] dark:bg-[#0B1733] p-4">
            <EmptyState
              icon="bi-signpost-split"
              title="Page not found"
              description="The page you requested does not exist."
              action={
                <Link to="/">
                  <Button icon="bi-house-door">Return Home</Button>
                </Link>
              }
            />
          </div>
        }
      />
    </Routes>
  )
}
