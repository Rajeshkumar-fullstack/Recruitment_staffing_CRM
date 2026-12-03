/**
 * Central navigation configuration for TalentPulse CRM (M1 Platform + M2 Jobs & Applications).
 * All navigation icons use Bootstrap Icons outline style per design system guidelines.
 */
export const M1_NAV_SECTIONS = [
  {
    section: 'Platform',
    items: [
      {
        label: 'Dashboard',
        path: '/',
        icon: 'bi-grid',
        moduleKey: 'dashboard',
        modulePrefix: 'TalentPulse CRM',
        allowedRoles: ['Admin', 'HR Manager', 'Recruiter', 'Interviewer', 'Management'],
        description: 'User statistics, system overview, notifications, and login history',
      },
      {
        label: 'Users',
        path: '/users',
        icon: 'bi-people',
        moduleKey: 'users',
        modulePrefix: 'TalentPulse CRM',
        allowedRoles: ['Admin', 'HR Manager'],
        description: 'Manage Staff, Client, and Candidate accounts and roles',
      },
      {
        label: 'Roles & Permissions',
        path: '/roles',
        icon: 'bi-shield-lock',
        moduleKey: 'roles',
        modulePrefix: 'TalentPulse CRM',
        allowedRoles: ['Admin', 'HR Manager'],
        description: 'Manage roles and configure module-based permissions',
      },
      {
        label: 'Company Settings',
        path: '/settings',
        icon: 'bi-building-gear',
        moduleKey: 'settings',
        modulePrefix: 'TalentPulse CRM',
        allowedRoles: ['Admin', 'HR Manager'],
        description: 'Company profile, logo, address, and regional defaults',
      },
    ],
  },
  {
    section: 'Jobs & Applications',
    items: [
      {
        label: 'Job List',
        path: '/jobs',
        icon: 'bi-briefcase',
        moduleKey: 'jobs',
        modulePrefix: 'TalentPulse CRM',
        allowedRoles: ['Admin', 'HR Manager', 'Recruiter', 'Interviewer', 'Management'],
        description: 'View open, draft, and pending job requisitions',
      },
      {
        label: 'Create Job',
        path: '/jobs/new',
        icon: 'bi-plus-square',
        moduleKey: 'jobs_create',
        modulePrefix: 'TalentPulse CRM',
        allowedRoles: ['Admin', 'HR Manager', 'Recruiter'],
        description: 'Configure job details, skills, rounds, pass marks, and AI weights',
      },
      {
        label: 'Job Approvals',
        path: '/jobs/approvals',
        icon: 'bi-check2-square',
        moduleKey: 'jobs_approval',
        modulePrefix: 'TalentPulse CRM',
        allowedRoles: ['Admin', 'HR Manager'],
        description: 'Review and approve requisitions before publishing',
      },
      {
        label: 'Bulk CV Upload',
        path: '/applications/bulk-upload',
        icon: 'bi-cloud-arrow-up',
        moduleKey: 'bulk_upload',
        modulePrefix: 'TalentPulse CRM',
        allowedRoles: ['Admin', 'HR Manager', 'Recruiter'],
        description: 'Batch upload candidate resumes with duplicate detection',
      },
      {
        label: 'Public Career Page',
        path: '/careers',
        icon: 'bi-globe',
        moduleKey: 'jobs',
        modulePrefix: 'Public Portal',
        newTab: true,
        allowedRoles: ['Admin', 'HR Manager', 'Recruiter', 'Interviewer', 'Management'],
        description: 'Open candidate-facing career portal and application form',
      },
    ],
  },
  {
    section: 'Candidates & AI Screening',
    items: [
      { label: 'Candidate Database', path: '/candidates', icon: 'bi-people', moduleKey: 'candidates', modulePrefix: 'TalentPulse CRM', allowedRoles: ['Admin', 'HR Manager', 'Recruiter'], description: 'Candidate profiles, AI match evidence, timeline, and talent pool' },
    ],
  },
  {
    section: 'Messaging Templates',
    items: [
      {
        label: 'Email Templates',
        path: '/templates/email',
        icon: 'bi-envelope',
        moduleKey: 'templates',
        allowedRoles: ['Admin', 'HR Manager', 'Recruiter'],
        description: 'SMTP / Outlook email templates and variables',
      },
      {
        label: 'SMS Templates',
        path: '/templates/sms',
        icon: 'bi-chat-dots',
        moduleKey: 'templates',
        allowedRoles: ['Admin', 'HR Manager', 'Recruiter'],
        description: 'MSG91 SMS alerts and 6-digit OTP templates',
      },
      {
        label: 'WhatsApp Templates',
        path: '/templates/whatsapp',
        icon: 'bi-whatsapp',
        moduleKey: 'templates',
        allowedRoles: ['Admin', 'HR Manager', 'Recruiter'],
        description: 'WhatsApp Cloud API candidate notifications',
      },
    ],
  },
  {
    section: 'Governance & Billing',
    items: [
      {
        label: 'Notifications',
        path: '/notifications',
        icon: 'bi-bell',
        moduleKey: 'notifications',
        allowedRoles: ['Admin', 'HR Manager', 'Recruiter', 'Interviewer', 'Management'],
        description: 'System alerts, unread updates, and notification history',
      },
      {
        label: 'Audit Logs',
        path: '/audit-logs',
        icon: 'bi-journal-text',
        moduleKey: 'audit',
        allowedRoles: ['Admin', 'HR Manager', 'Management'],
        description: 'Compliance trail of user actions and configuration changes',
      },
      {
        label: 'Subscription',
        path: '/subscription',
        icon: 'bi-credit-card-2-front',
        moduleKey: 'subscription',
        allowedRoles: ['Admin'],
        description: 'Current plan, pricing tiers, usage limits, and invoices',
      },
    ],
  },
]

export const ALL_M1_NAV_ITEMS = [
  ...M1_NAV_SECTIONS.flatMap((group) =>
    group.items.map((item) => ({ ...item, section: group.section }))
  ),
  {
    label: 'Permissions Matrix',
    path: '/permissions',
    icon: 'bi-sliders',
    section: 'Platform',
    moduleKey: 'permissions',
    allowedRoles: ['Admin', 'HR Manager'],
    description: 'Configure granular module permissions per role',
  },
]
