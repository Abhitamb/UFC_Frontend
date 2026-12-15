
import { motion } from 'framer-motion'
import {
  ArrowLeft,
  Pencil,
  History,
  Users,
  ShieldCheck
} from 'lucide-react'
import Badge from './Badge'

function formatAuditDate(value) {
  if (!value) return '—'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value

  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  })
}

// Safely convert document data into an array.
function normalizeDocuments(value) {
  if (Array.isArray(value)) {
    return value
  }

  if (typeof value === 'string' && value.trim()) {
    return value.split(',').map(item => item.trim()).filter(Boolean)
  }

  return []
}

// Safely convert customer data into an array.
function normalizeCustomers(value) {
  if (Array.isArray(value)) {
    return value
  }

  return []
}

export default function SchemeView({
  scheme,
  onBack,
  onEdit,
  onHistory,
  auditLoading = false
}) {
  const Row = ({ label, children }) => (
    <div className="detail-row">
      <span>{label}</span>
      <b>{children || '—'}</b>
    </div>
  )

  const customers = normalizeCustomers(scheme?.customers)

  // Supports both frontend and backend document field names.
  const documents = normalizeDocuments(
    scheme?.documents ?? scheme?.documentUpload
  )

  // Supports both frontend and backend contribution field names.
  const stateContribution = Number(
    scheme?.state ?? scheme?.stateContribution ?? 0
  )

  const centralContribution = Number(
    scheme?.central ?? scheme?.centralContribution ?? 0
  )

  const totalContribution =
    stateContribution + centralContribution

  return (
    <motion.section
      className="view-page"
      initial={{ opacity: 0, x: 12 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -10 }}
    >
      <button className="back-link" onClick={onBack}>
        <ArrowLeft size={17} />
        Back to Scheme List
      </button>

      <div className="page-heading view-heading">
        <div>
          <div className="eyebrow">SCHEME DETAILS</div>
          <h1>{scheme?.name || 'Scheme Details'}</h1>
          <p>{scheme?.code || '—'} · {scheme?.id || '—'}</p>
        </div>

        <div className="view-actions">
          <button
            className="btn btn-outline"
            onClick={() => onHistory?.(scheme)}
          >
            <History size={16} />
            View History
          </button>

          <button
            className="btn btn-primary"
            onClick={() => onEdit?.(scheme)}
            disabled={scheme?.status === 'Pending Approval'}
          >
            <Pencil size={16} />
            Edit Scheme
          </button>
        </div>
      </div>

      <div className="view-summary panel">
        <div className="summary-main-icon">
          <ShieldCheck size={25} />
        </div>

        <div>
          <small>Current Status</small>
          <div>
            <Badge>{scheme?.status || '—'}</Badge>
          </div>
        </div>

        <div className="summary-separator" />

        <div>
          <small>Scheme Mode</small>
          <b>{scheme?.mode || scheme?.schemeMode || '—'}</b>
        </div>

        <div className="summary-separator" />

        <div>
          <small>Mapped Customers</small>
          <b>{customers.length}</b>
        </div>
      </div>

      <div className="view-grid">
        {/* Basic Information */}
        <div className="panel detail-card">
          <div className="detail-card-title">
            <span>01</span>
            <div>
              <h2>Basic Information</h2>
              <p>Scheme identification and classification</p>
            </div>
          </div>

          <div className="detail-grid">
            <Row label="Scheme ID">{scheme?.id}</Row>
            <Row label="Scheme Code">{scheme?.code || scheme?.schemeCode}</Row>
            <Row label="Scheme Name">{scheme?.name || scheme?.schemeName}</Row>
            <Row label="Scheme Mode">{scheme?.mode || scheme?.schemeMode}</Row>
            <Row label="PFMS Model Type">{scheme?.model || scheme?.pfmsModelType}</Row>
            <Row label="Scheme Type">{scheme?.type || scheme?.schemeType}</Row>
            <Row label="Description">{scheme?.description}</Row>
          </div>
        </div>

        {/* Contribution Details */}
        <div className="panel detail-card">
          <div className="detail-card-title">
            <span>02</span>
            <div>
              <h2>Contribution Details</h2>
              <p>State and Central cost sharing</p>
            </div>
          </div>

          <div className="detail-grid">
            <Row label="State Contribution">
              {stateContribution}%
            </Row>

            <Row label="Central Contribution">
              {centralContribution}%
            </Row>

            <Row label="Total Contribution">
              {totalContribution}%
            </Row>
          </div>

          <div className="detail-contribution">
            <div style={{ width: `${stateContribution}%` }} />
            <div style={{ width: `${centralContribution}%` }} />
          </div>

          <div className="detail-legend">
            <span>State {stateContribution}%</span>
            <span>Central {centralContribution}%</span>
          </div>
        </div>

        {/* Mapped Customers */}
        <div className="panel detail-card">
          <div className="detail-card-title">
            <span>03</span>
            <div>
              <h2>Mapped Customers</h2>
              <p>Customers linked to this Scheme</p>
            </div>
            <span className="count-chip">{customers.length}</span>
          </div>

          {customers.length ? (
            <div className="mapped-list">
              {customers.map((customer, index) => {
                const customerName =
                  typeof customer === 'string'
                    ? customer
                    : customer?.customerName || customer?.customerId || 'Customer'

                return (
                  <div
                    className="mapped-customer"
                    key={customer?.id || customer?.customerId || index}
                  >
                    <div className="customer-avatar">
                      {String(customerName).slice(0, 2)}
                    </div>

                    <div>
                      <b>{customerName}</b>
                      <small>
                        Active mapping · Effective dates to be confirmed
                      </small>
                    </div>

                    <Badge>Active</Badge>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="empty-inline">
              <Users size={20} />
              No Customers mapped yet
            </div>
          )}
        </div>

        {/* Documents and Audit Information */}
        <div className="panel detail-card">
          <div className="detail-card-title">
            <span>05</span>
            <div>
              <h2>Documents &amp; Audit Information</h2>
              <p>Supporting files and record ownership</p>
            </div>
          </div>

          <div className="detail-grid">
            <Row label="Documents">
              {documents.length
                ? documents
                    .map(document =>
                      typeof document === 'string'
                        ? document
                        : document?.name || ''
                    )
                    .filter(Boolean)
                    .join(', ')
                : 'No documents attached'}
            </Row>

            <Row label="Created By">
              {auditLoading ? 'Loading...' : scheme?.createdBy}
            </Row>

            <Row label="Created Date">
              {auditLoading
                ? 'Loading...'
                : formatAuditDate(scheme?.createdAt)}
            </Row>

            <Row label="Approved By">
              {auditLoading ? 'Loading...' : scheme?.approvedBy}
            </Row>

            <Row label="Approved Date">
              {auditLoading
                ? 'Loading...'
                : formatAuditDate(scheme?.approvedAt)}
            </Row>
          </div>
        </div>
      </div>
    </motion.section>
  )
}
