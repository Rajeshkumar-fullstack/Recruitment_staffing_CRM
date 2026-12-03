import { Link } from 'react-router-dom'
import { Badge, Button, Card, CardBody, PageHeader } from '../../components/common'

export default function ModulePlaceholderPage({ title, description, phaseLabel, icon = 'bi-grid' }) {
  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        description={description}
        badge={<Badge variant="indigo">{phaseLabel}</Badge>}
        actions={
          <Link to="/">
            <Button variant="secondary" icon="bi-arrow-left">
              Back to Overview
            </Button>
          </Link>
        }
      />

      <Card>
        <CardBody className="py-12 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
            <i className={`bi ${icon} text-2xl`} aria-hidden="true" />
          </div>
          <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-slate-500">
            This route is connected to the shared dashboard layout and verified for navigation.
            Its full UI and functionality will be implemented in <strong>{phaseLabel}</strong>.
          </p>
        </CardBody>
      </Card>
    </div>
  )
}
