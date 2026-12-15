
import { useState } from 'react'
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  History
} from 'lucide-react'

const LABELS = {
  customerName: 'Customer Name',
  customerId: 'Customer ID',
  address: 'Customer Address',
  contactPersonName: 'Contact Person Name',
  mobile: 'Contact Person Mobile Number',
  email: 'Contact Person Email ID',
  schemeName: 'Scheme Name',
  schemeId: 'Scheme ID',
  effectiveFrom: 'Effective From',
  effectiveTo: 'Effective To',
  reason: 'Reason',
  status: 'Status'
}

function format(value) {
  if (value === undefined || value === null || value === '') {
    return '—'
  }

  if (typeof value === 'object') {
    return JSON.stringify(value)
  }

  return String(value)
}

// Formats backend ISO timestamps into Indian Standard Time.
function formatDateTime(value) {
  if (!value) return '—'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return '—'

  const formatted = new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata'
  }).formatToParts(date)

  const parts = Object.fromEntries(
    formatted.map(part => [part.type, part.value])
  )

  return `${parts.day}-${parts.month}-${parts.year} ${parts.hour}:${parts.minute}:${parts.second} ${parts.dayPeriod.toUpperCase()}`
}

export default function CustomerApprovalReview({
  request,
  currentUser,
  onBack,
  onDecision
}) {
  const [remarks, setRemarks] = useState('')
  const [error, setError] = useState('')
  const [historyOpen, setHistoryOpen] = useState(false)

  const values = request.proposedValues || {}
  const pending = request.status === 'PENDING_APPROVAL'
  const sameMaker = request.makerId === currentUser?.id

  const decision = action => {
    setError('')

    if (!pending) {
      setError('This request has already been processed.')
      return
    }

    if (sameMaker) {
      setError('Maker cannot approve their own request.')
      return
    }

    // Backend requires remarks for both Approve and Reject.
    const trimmedRemarks = remarks.trim()

    if (!trimmedRemarks) {
      setError('Remarks are mandatory for both Approve and Reject.')
      return
    }

    onDecision({
      requestId: request.id,
      decision: action,
      remarks: trimmedRemarks,
      checkerId: currentUser.id,
      checkerName: currentUser.name,
      actionAt: new Date().toISOString()
    })
  }

  return (
    <section className="page-section customer-page">

      {/* Top actions */}
      <div className="customer-review-top">
        <button className="btn btn-outline" onClick={onBack}>
          <ArrowLeft size={16} />
          Back to Queue
        </button>

        <button
          className="btn btn-outline customer-history-icon"
          title="Request History"
          onClick={() => setHistoryOpen(v => !v)}
        >
          <History size={17} />
        </button>
      </div>

      {/* Request History */}
      {historyOpen && (
        <div className="panel customer-request-history">

          <div>
            <small>REQUEST ID</small>
            <b>{request.id}</b>
          </div>

          <div>
            <small>CUSTOMER ID</small>
            <b>{request.customerId || values.customerId || '—'}</b>
          </div>

          <div>
            <small>REQUEST TYPE</small>
            <b>{request.requestType || '—'}</b>
          </div>

          <div>
            <small>MAKER</small>
            <b>{request.makerName || '—'}</b>
          </div>

          <div>
            <small>CREATED AT</small>
            <b>{formatDateTime(request.createdAt)}</b>
          </div>

          <div>
            <small>SUBMITTED AT</small>
            <b>{formatDateTime(request.submittedAt)}</b>
          </div>

          <div>
            <small>STATUS</small>
            <b>{request.status || '—'}</b>
          </div>

        </div>
      )}

      {/* Previous Customer Values */}
      {request.requestType === 'MODIFY' && (
        <div className="panel customer-review-panel">
          <div className="customer-form-section-head">
            <div>
              <h2>Last Approved Values</h2>
              <p>
                Existing Customer information before this request.
              </p>
            </div>
          </div>

          <div className="customer-view-grid">
            {Object.entries(request.oldValues || {})
              .filter(([key]) =>
                ![
                  'id',
                  'internalId',
                  'mappingId',
                  'existingCustomerId',
                  'mappings',
                  'version'
                ].includes(key)
              )
              .map(([key, value]) => (
                <div className="customer-view-field" key={key}>
                  <label>{LABELS[key] || key}</label>
                  <div>{format(value)}</div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Proposed Customer Values */}
      <div className="panel customer-review-panel">
        <div className="customer-form-section-head">
          <div>
            <h2>
              {request.requestType === 'MODIFY'
                ? 'Proposed Customer Values'
                : 'Customer Details'}
            </h2>
            <p>
              Review the Maker's proposed Customer information.
            </p>
          </div>

          <span className="customer-request-type">
            {request.requestType}
          </span>
        </div>

        <div className="customer-view-grid">
          {Object.entries(values)
            .filter(([key]) =>
              ![
                'id',
                'internalId',
                'mappingId',
                'existingCustomerId',
                'mappings',
                'version'
              ].includes(key)
            )
            .map(([key, value]) => (
              <div className="customer-view-field" key={key}>
                <label>{LABELS[key] || key}</label>
                <div>{format(value)}</div>
              </div>
            ))}
        </div>

        {request.requestType === 'ADD_MAPPING' && (
          <div className="customer-reuse-alert">
            <History size={18} />
            <div>
              <b>Existing Customer – Mapping only</b>
              <span>
                No duplicate Customer profile will be created.
                Approval adds the new Scheme mapping to the existing Customer.
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Checker Remarks */}
      <div className="panel customer-review-remarks">
        <h2>Checker Remarks</h2>
        <p>Remarks are mandatory for both Approve and Reject.</p>

        <textarea
          className="control"
          rows="4"
          value={remarks}
          onChange={e => {
            setRemarks(e.target.value)
            if (error) setError('')
          }}
          placeholder="Enter Checker remarks..."
          disabled={!pending || sameMaker}
          required
        />

        {error && (
          <div className="field-error">
            {error}
          </div>
        )}

        {sameMaker && (
          <div className="field-error">
            Maker cannot review their own request.
          </div>
        )}
      </div>

      {/* Approve / Reject Actions */}
      <div className="customer-review-actions">
        <div>
          <ShieldCheck size={18} />
          Checker authorization required
        </div>

        <div className="action-buttons">
          <button
            className="btn btn-danger"
            disabled={!pending || sameMaker}
            onClick={() => decision('REJECTED')}
          >
            <XCircle size={16} />
            Reject
          </button>

          <button
            className="btn btn-primary"
            disabled={!pending || sameMaker}
            onClick={() => decision('APPROVED')}
          >
            <CheckCircle2 size={16} />
            Approve
          </button>
        </div>
      </div>

    </section>
  )
}
