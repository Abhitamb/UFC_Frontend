
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  History
} from 'lucide-react'

const LABELS = {
  mode: 'Scheme Mode',
  model: 'PFMS Model Type',
  type: 'Scheme Type',
  name: 'Scheme Name',
  code: 'Scheme Code',
  state: 'State Contribution (%)',
  central: 'Central Contribution (%)',
  description: 'Description',
  financialYear: 'Financial Year',
  startDate: 'Start Date',
  endDate: 'End Date',
  componentsApplicable: 'Components Applicable',
  budgetControlled: 'Budget Controlled',
  documents: 'Documents',
  status: 'Scheme Status',
  deactivationReason: 'Deactivation Reason'
}

const SYSTEM_FIELDS = [
  'id',
  'customers',
  'history',
  'createdBy',
  'createdAt',
  'updatedAt',
  'approvedBy',
  'approvedAt',
  'makerId',
  'makerName',
  'submittedAt',
  'checkerId',
  'checkerName',
  'actionAt'
]

function formatValue(value) {
  if (value === undefined || value === null || value === '') {
    return '—'
  }

  if (Array.isArray(value)) {
    return value.length ? value.join(', ') : '—'
  }

  if (typeof value === 'object') {
    return JSON.stringify(value)
  }

  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No'
  }

  return String(value)
}

function getStatusLabel(status) {
  const labels = {
    PENDING_APPROVAL: 'Pending Approval',
    APPROVED: 'Approved',
    REJECTED: 'Rejected'
  }

  return labels[status] || status || 'Pending Approval'
}

export default function CheckerReview({
  request,
  currentUser,
  onBack,
  onDecision
}) {
  const [remarks, setRemarks] = useState('')
  const [error, setError] = useState('')
  const [showRequestHistory, setShowRequestHistory] = useState(false)
  const navigate = useNavigate()

  const proposedValues = request?.proposedValues || {}

  const fields = Object.entries(proposedValues).filter(
    ([key]) => !SYSTEM_FIELDS.includes(key)
  )

  const pending = request?.status === 'PENDING_APPROVAL'
    || request?.status === 'Pending Approval'

  const sameMaker = request?.makerId === currentUser?.id

  const handleDecision = decision => {
    setError('')

    if (!pending) {
      setError('This request has already been processed.')
      return
    }

    if (sameMaker) {
      setError('Maker cannot approve their own request.')
      return
    }

    if (
      decision === 'REJECTED' &&
      !remarks.trim()
    ) {
      setError('Please enter remarks before rejecting.')
      return
    }

    onDecision({
      requestId: request.id,
      decision,
      remarks: remarks.trim(),
      checkerId: currentUser.id,
      checkerName: currentUser.name,
      actionAt: new Date().toISOString()
    })
  }

  return (
    <section className="checker-page checker-review-compact">
      {/* Scheme Details */}
      <div className="checker-compare-panel">
        <div className="checker-section-heading">
          <div>
            <h3>Scheme Details</h3>
            <p>Maker's proposed scheme values.</p>
          </div>
          <span className="field-count">{fields.length} Fields</span>
        </div>

        <div className="scheme-form-grid">
          {fields.length === 0 ? (
            <p className="review-empty">No scheme details available.</p>
          ) : (
            fields.map(([key, value]) => (
              <div className="scheme-form-field" key={key}>
                <label>{LABELS[key] || key}</label>
                <div className="scheme-form-value">{formatValue(value)}</div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Checker Remarks */}
      <div className="checker-remarks-panel">
        <div className="checker-section-heading">
          <div>
            <h3>Checker Remarks</h3>
            <p>Remarks are mandatory when rejecting a request.</p>
          </div>
        </div>

        <textarea
          rows={3}
          value={remarks}
          onChange={event => setRemarks(event.target.value)}
          placeholder="Enter checker remarks..."
          disabled={!pending || sameMaker}
        />

        {error && <div className="checker-error">{error}</div>}

        {sameMaker && pending && (
          <div className="checker-warning">Maker cannot review their own request.</div>
        )}
      </div>

      {/* Request history opens from the compact history icon in the bottom bar */}
      {showRequestHistory && (
        <div className="checker-meta-panel checker-history-panel">
          <div className="checker-meta-item">
            <small>Request ID</small>
            <b>{request?.id || '—'}</b>
          </div>
          <div className="checker-meta-item">
            <small>Scheme ID</small>
            <b>{request?.schemeId || '—'}</b>
          </div>
          <div className="checker-meta-item">
            <small>Request Type</small>
            <b>{request?.requestType || '—'}</b>
          </div>
          <div className="checker-meta-item">
            <small>Maker Name</small>
            <b>{request?.makerName || '—'}</b>
          </div>
          <div className="checker-meta-item">
            <small>Submitted At</small>
            <b>
              {request?.submittedAt
                ? new Date(request.submittedAt).toLocaleString('en-IN')
                : '—'}
            </b>
          </div>
          <div className="checker-meta-item">
            <small>Status</small>
            <b>{getStatusLabel(request?.status)}</b>
          </div>
        </div>
      )}

      {/* Bottom actions: utility icons on the right, followed by decisions */}
      <div className="checker-actionbar checker-actionbar-compact">
        <div className="checker-action-info">
          <ShieldCheck size={17} />
          <span>Checker authorization required</span>
        </div>

        <div className="checker-action-buttons">
          <button
            type="button"
            className={`checker-utility-btn ${showRequestHistory ? 'active' : ''}`}
            onClick={() => setShowRequestHistory(value => !value)}
            title={showRequestHistory ? 'Hide request history' : 'View request history'}
            aria-label={showRequestHistory ? 'Hide request history' : 'View request history'}
          >
            <History size={17} />
          </button>

          <button
            type="button"
            className="checker-utility-btn"
            onClick={() => navigate('/checker/queue')}
            title="Back to queue"
            aria-label="Back to queue"
          >
            <ArrowLeft size={17} />
          </button>

          <button
            type="button"
            className="btn btn-danger"
            disabled={!pending || sameMaker}
            onClick={() => handleDecision('REJECTED')}
          >
            <XCircle size={16} />
            Reject
          </button>

          <button
            type="button"
            className="btn btn-primary"
            disabled={!pending || sameMaker}
            onClick={() => handleDecision('APPROVED')}
          >
            <CheckCircle2 size={16} />
            Approve
          </button>
        </div>
      </div>
    </section>
  )
}
