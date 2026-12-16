
import { useState } from 'react'
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  History,
  Layers3
} from 'lucide-react'

const LABELS = {
  customerName: 'Customer Name',
  customerId: 'Customer ID',
  address: 'Customer Address',
  customerAddress: 'Customer Address',
  contactPersonName: 'Contact Person Name',
  mobile: 'Contact Person Mobile Number',
  contactMobile: 'Contact Person Mobile Number',
  email: 'Contact Person Email ID',
  contactEmail: 'Contact Person Email ID',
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

function formatDateTime(value) {
  if (!value) return '—'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return '—'

  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata'
  }).format(date)
}

function parseMappingPayload(mapping) {
  if (!mapping?.requestPayload) return {}

  if (typeof mapping.requestPayload === 'object') {
    return mapping.requestPayload
  }

  try {
    return JSON.parse(mapping.requestPayload)
  } catch {
    return {}
  }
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
  const [processing, setProcessing] = useState(false)

  const values = request.proposedValues || {}
  const pending = request.status === 'PENDING_APPROVAL'
  const sameMaker = request.makerId === currentUser?.id

  const mappingApprovals = Array.isArray(request.mappingApprovals)
    ? request.mappingApprovals
    : []

  const decision = async action => {
    setError('')

    if (!pending) {
      setError('This request has already been processed.')
      return
    }

    if (sameMaker) {
      setError('Maker cannot approve their own request.')
      return
    }

    const trimmedRemarks = remarks.trim()

    if (!trimmedRemarks) {
      setError('Remarks are mandatory for both Approve and Reject.')
      return
    }

    setProcessing(true)

    try {
      await onDecision({
        requestId: request.id,
        decision: action,
        remarks: trimmedRemarks,
        checkerId: currentUser.id,
        checkerName: currentUser.name,
        mappingApprovals
      })
    } catch (err) {
      setError(err.message || 'Unable to process this request.')
    } finally {
      setProcessing(false)
    }
  }

  const visibleValues = Object.entries(values)
    .filter(([key]) => ![
      'id',
      'internalId',
      'mappingId',
      'existingCustomerId',
      'mappings',
      'version'
    ].includes(key))

  return (
    <section className="page-section customer-page">
      <div className="customer-review-top">
        <button className="btn btn-outline" onClick={onBack}>
          <ArrowLeft size={16} />
          Back to Queue
        </button>

        <button
          className="btn btn-outline customer-history-icon"
          title="Request History"
          onClick={() => setHistoryOpen(value => !value)}
        >
          <History size={17} />
        </button>
      </div>

      {historyOpen && (
        <div className="panel customer-request-history">
          <div>
            <small>REQUEST ID</small>
            <b>{request.id}</b>
          </div>

          <div>
            <small>REFERENCE NUMBER</small>
            <b>{request.referenceNo || '—'}</b>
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

      {request.requestType === 'MODIFY' && (
        <div className="panel customer-review-panel">
          <div className="customer-form-section-head">
            <div>
              <h2>Last Approved Values</h2>
              <p>Existing Customer information before this request.</p>
            </div>
          </div>

          <div className="customer-view-grid">
            {Object.entries(request.oldValues || {})
              .filter(([key]) => ![
                'id',
                'internalId',
                'mappingId',
                'existingCustomerId',
                'mappings',
                'version'
              ].includes(key))
              .map(([key, value]) => (
                <div className="customer-view-field" key={key}>
                  <label>{LABELS[key] || key}</label>
                  <div>{format(value)}</div>
                </div>
              ))}
          </div>
        </div>
      )}

      <div className="panel customer-review-panel">
        <div className="customer-form-section-head">
          <div>
            <h2>
              {request.requestType === 'MODIFY'
                ? 'Proposed Customer Values'
                : 'Customer Details'}
            </h2>
            <p>Review the Maker's proposed Customer information.</p>
          </div>

          <span className="customer-request-type">
            {request.requestType}
          </span>
        </div>

        <div className="customer-view-grid">
          {visibleValues.map(([key, value]) => (
            <div className="customer-view-field" key={key}>
              <label>{LABELS[key] || key}</label>
              <div>{format(value)}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Customer-Scheme Mapping Requests */}
      <div className="panel customer-review-panel">
        <div className="customer-form-section-head">
          <div>
            <h2>
              <Layers3
                size={18}
                style={{
                  display: 'inline-block',
                  verticalAlign: 'middle',
                  marginRight: 8
                }}
              />
              Scheme Mapping Requests
            </h2>

            <p>
              These Scheme mappings are submitted with this Customer request.
            </p>
          </div>

          <span className="customer-request-type">
            {mappingApprovals.length} Mapping
            {mappingApprovals.length === 1 ? '' : 's'}
          </span>
        </div>

        {mappingApprovals.length === 0 ? (
          <div className="empty-state">
            <p>No pending Scheme mapping requests are associated with this Customer.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Scheme Name</th>
                  <th>Scheme Code</th>
                  <th>Effective From</th>
                  <th>Effective To</th>
                  <th>Mapping Status</th>
                </tr>
              </thead>

              <tbody>
                {mappingApprovals.map((mapping, index) => {
                  const payload = parseMappingPayload(mapping)

                  return (
                    <tr key={mapping.approvalPk ?? index}>
                      <td>
                        <strong>
                          {mapping.schemeName || '—'}
                        </strong>
                      </td>

                      <td>{mapping.schemeCode || '—'}</td>

                      <td>
                        {format(
                          payload.effectiveFrom ??
                          mapping.effectiveFrom
                        )}
                      </td>

                      <td>
                        {format(
                          payload.effectiveTo ??
                          mapping.effectiveTo
                        )}
                      </td>

                      <td>
                        <span className="status-badge pending">
                          {mapping.requestStatus || mapping.status || 'PENDING'}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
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

      <div className="panel customer-review-remarks">
        <h2>Checker Remarks</h2>
        <p>Remarks are mandatory for both Approve and Reject.</p>

        <textarea
          className="control"
          rows="4"
          value={remarks}
          onChange={event => {
            setRemarks(event.target.value)
            if (error) setError('')
          }}
          placeholder="Enter Checker remarks..."
          disabled={!pending || sameMaker || processing}
          required
        />

        {error && (
          <div className="field-error">{error}</div>
        )}

        {sameMaker && (
          <div className="field-error">
            Maker cannot review their own request.
          </div>
        )}
      </div>

      <div className="customer-review-actions">
        <div>
          <ShieldCheck size={18} />
          Checker authorization required
        </div>

        <div className="action-buttons">
          <button
            className="btn btn-danger"
            disabled={!pending || sameMaker || processing}
            onClick={() => decision('REJECTED')}
          >
            <XCircle size={16} />
            {processing ? 'Processing...' : 'Reject'}
          </button>

          <button
            className="btn btn-primary"
            disabled={!pending || sameMaker || processing}
            onClick={() => decision('APPROVED')}
          >
            <CheckCircle2 size={16} />
            {processing ? 'Processing...' : 'Approve'}
          </button>
        </div>
      </div>
    </section>
  )
}
