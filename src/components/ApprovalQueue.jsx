
import { useState } from 'react'
import {
  ClipboardCheck,
  Clock3,
  Eye,
  Inbox
} from 'lucide-react'

export default function ApprovalQueue({
  requests = [],
  onReview,
  masterType = 'SCHEME'
}) {
  const [pendingVisible, setPendingVisible] = useState(true)

  // Show only the selected module's requests.
  const moduleRequests = requests.filter(request =>
    masterType === 'CUSTOMER'
      ? request.masterType === 'CUSTOMER'
      : request.masterType !== 'CUSTOMER'
  )

  const pending = moduleRequests.filter(
    request => request.status === 'PENDING_APPROVAL'
  )

  const processed = moduleRequests.filter(
    request => request.status !== 'PENDING_APPROVAL'
  )

  const isCustomer = masterType === 'CUSTOMER'
  const moduleName = isCustomer ? 'Customer' : 'Scheme'

  const title = request => isCustomer
    ? (
      request.customerName ||
      request.proposedValues?.customerName ||
      request.customerId ||
      'Customer Request'
    )
    : (
      request.schemeName ||
      request.proposedValues?.name ||
      'Scheme Request'
    )

  const recordId = request => isCustomer
    ? (
      request.customerId ||
      request.customerRecordId ||
      'New record'
    )
    : (
      request.schemeId ||
      'New record'
    )

  return (
    <section className="page-section">

      <div className="page-heading">
        <div>
          <div className="eyebrow">
            CHECKER WORKSPACE / {moduleName.toUpperCase()} MASTER
          </div>

          <h1>{moduleName} Approval Queue</h1>

          <p>
            Review only {moduleName.toLowerCase()} master requests.
            Other module requests are available in their separate
            Checker workspace.
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="summary-strip">

        <Summary
          icon={<Inbox size={18} />}
          label="Pending Review"
          value={pending.length}
          tone="amber"
        />

        <Summary
          icon={<ClipboardCheck size={18} />}
          label="Processed Requests"
          value={processed.length}
          tone="green"
        />

        {/* Click this card to hide/show pending requests */}
        <div
          onClick={() => setPendingVisible(prev => !prev)}
          title="Click to show or hide pending requests"
          style={{
            cursor: 'pointer'
          }}
        >
          <Summary
            icon={<Clock3 size={18} />}
            label="Awaiting Decision"
            value={pending.length}
            tone="navy"
          />
        </div>

        <Summary
          icon={<Eye size={18} />}
          label="Total Requests"
          value={moduleRequests.length}
          tone="slate"
        />

      </div>

      {/* Pending Requests Panel */}
      {pendingVisible && (
        <div className="panel approval-queue-panel">

          <div className="table-title">
            <div>
              <h2>Pending {moduleName} Requests</h2>
              <p>
                Submitted by Maker and waiting for your decision.
              </p>
            </div>

            <span className="record-count">
              {pending.length} pending
            </span>
          </div>

          {pending.length > 0 ? (
            <div className="table-scroll">
              <table className="data-table approval-table">

                <thead>
                  <tr>
                    <th>Request ID</th>
                    <th>{moduleName} Name / ID</th>
                    <th>Request Type</th>
                    <th>Maker</th>
                    <th>Submitted</th>
                    <th>Changes</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {pending.map(request => (
                    <tr key={request.id}>

                      <td>
                        <b>{request.id}</b>
                      </td>

                      <td>
                        <b>{title(request)}</b>
                        <small>{recordId(request)}</small>
                      </td>

                      <td>{request.requestType}</td>

                      <td>
                        {request.makerName}
                        <small>{request.makerId}</small>
                      </td>

                      <td>
                        {request.submittedAt
                          ? new Date(request.submittedAt)
                            .toLocaleDateString('en-IN')
                          : '—'}
                      </td>

                      <td>
                        <span className="changed-count">
                          {
                            Object.keys(request.proposedValues || {})
                              .filter(key =>
                                JSON.stringify(
                                  request.oldValues?.[key] ?? null
                                ) !== JSON.stringify(
                                  request.proposedValues?.[key] ?? null
                                )
                              ).length
                          } fields
                        </span>
                      </td>

                      <td>
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => onReview(request)}
                        >
                          Review <Eye size={13} />
                        </button>
                      </td>

                    </tr>
                  ))}
                </tbody>

              </table>
            </div>
          ) : (
            <div className="approval-empty">
              <Inbox size={28} />
              <b>No pending {moduleName.toLowerCase()} requests</b>
              <span>
                {moduleName} Maker submissions will appear here.
              </span>
            </div>
          )}

        </div>
      )}

      {/* Recently Processed Requests */}
      {processed.length > 0 && (
        <div className="panel approval-queue-panel processed-panel">

          <div className="table-title">
            <div>
              <h2>Recently Processed {moduleName} Requests</h2>
              <p>
                Approved and rejected {moduleName.toLowerCase()} requests.
              </p>
            </div>
          </div>

          <div className="table-scroll">
            <table className="data-table">

              <thead>
                <tr>
                  <th>Request ID</th>
                  <th>{moduleName} Name</th>
                  <th>Maker</th>
                  <th>Decision</th>
                  <th>Checker</th>
                  <th>Decision Date</th>
                </tr>
              </thead>

              <tbody>
                {processed.slice().reverse().map(request => (
                  <tr key={request.id}>

                    <td><b>{request.id}</b></td>

                    <td>{title(request)}</td>

                    <td>{request.makerName}</td>

                    <td>
                      <span
                        className={`request-status ${request.status.toLowerCase()}`}
                      >
                        {request.status.replaceAll('_', ' ')}
                      </span>
                    </td>

                    <td>{request.checkerName || '—'}</td>

                    <td>
                      {request.actionAt
                        ? new Date(request.actionAt)
                          .toLocaleString('en-IN')
                        : '—'}
                    </td>

                  </tr>
                ))}
              </tbody>

            </table>
          </div>

        </div>
      )}

    </section>
  )
}

function Summary({ icon, label, value, tone }) {
  return (
    <div className="summary-card">
      <div className={`summary-icon ${tone}`}>
        {icon}
      </div>

      <div>
        <small>{label}</small>
        <strong>{value}</strong>
      </div>
    </div>
  )
}
