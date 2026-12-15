import {
  CheckCircle2,
  Circle,
  XCircle,
  Clock3,
  AlertCircle
} from 'lucide-react'

const normalize = value =>
  String(value ?? '').trim().toUpperCase().replaceAll(' ', '_')

function parseObject(value) {
  if (!value) return {}
  if (typeof value === 'object') return value

  try {
    return JSON.parse(value)
  } catch {
    return {}
  }
}

function formatDate(value) {
  if (!value) return ''

  const date = new Date(value)

  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      })
}

function getRelatedRequests(record, requests, isCustomer) {
  const id = String(
    record?.id ??
    record?.schemeId ??
    record?.customerRecordId ??
    ''
  )

  const businessId = String(
    record?.customerId ??
    record?.schemeId ??
    ''
  )

  return (Array.isArray(requests) ? requests : []).filter(request => {
    if (isCustomer) {
      return request.masterType === 'CUSTOMER' && (
        String(
          request.customerRecordId ??
          request.customerInternalId ??
          request.recordId ??
          ''
        ) === id ||
        String(request.customerId ?? '') === businessId
      )
    }

    return request.masterType !== 'CUSTOMER' &&
      String(request.schemeId ?? request.masterId ?? '') === id
  })
}

export default function LifecycleTrail({
  type,
  record = null,
  requests = [],
  isNew = false,
  history = [],
  loading = false,
  error = ''
}) {
  const isCustomer = type === 'CUSTOMER'

  const relatedRequests = getRelatedRequests(
    record,
    requests,
    isCustomer
  )

  const rawStatus = normalize(record?.status)

  const requestStatuses = relatedRequests.map(item =>
    normalize(item.status)
  )

  const audit = (Array.isArray(history) ? history : [])
    .map(item => ({
      ...item,
      actionType: normalize(
        item.actionType ?? item.action ?? item.eventType
      ),
      actorId:
        item.actorId ??
        item.by ??
        item.makerId ??
        item.checkerId ??
        '',
      actionAt:
        item.actionAt ??
        item.createdAt ??
        item.date ??
        item.makerAt ??
        item.checkerAt ??
        '',
      oldValue: parseObject(
        item.oldValue ?? item.oldValues
      ),
      newValue: parseObject(
        item.newValue ?? item.newValues
      ),
      remarks:
        item.remarks ??
        item.checkerRemarks ??
        item.note ??
        ''
    }))
    .sort((a, b) =>
      new Date(a.actionAt || 0) - new Date(b.actionAt || 0)
    )

  const actions = audit.map(item => item.actionType)

  const has = (...terms) =>
    actions.some(action =>
      terms.some(term => action.includes(term))
    )

  const discarded =
    ['DISCARDED', 'CANCELLED'].includes(rawStatus) ||
    has('DISCARD') ||
    relatedRequests.some(item =>
      normalize(item.action ?? item.requestType).includes('DISCARD')
    )

  const created = Boolean(
    record && (
      record.createdAt ||
      record.createdBy ||
      record.id ||
      record.schemeId ||
      record.customerId
    )
  ) || has('CREATE') || isNew

  const approved =
    ['ACTIVE', 'APPROVED'].includes(rawStatus) ||
    requestStatuses.includes('APPROVED') ||
    has('APPROV')

  const rejected =
    rawStatus === 'REJECTED' ||
    requestStatuses.includes('REJECTED') ||
    has('REJECT')

  const hasFinalDecision = approved || rejected

  const pending =
    ['PENDING', 'PENDING_APPROVAL'].includes(rawStatus) ||
    requestStatuses.some(status =>
      ['PENDING', 'PENDING_APPROVAL'].includes(status)
    ) ||
    (has('SUBMIT') && !hasFinalDecision)

  const pendingRequest = relatedRequests.find(item =>
    ['PENDING', 'PENDING_APPROVAL'].includes(
      normalize(item.status)
    )
  )

  const decisionRequest = relatedRequests.find(item =>
    ['APPROVED', 'REJECTED'].includes(
      normalize(item.status)
    )
  )

  const stages = [
    {
      label: isCustomer
        ? 'Customer Create / Draft'
        : 'Scheme Create / Draft',
      done: created,
      detail: record?.createdBy
        ? `Created by ${record.createdBy}`
        : ''
    },
    {
      label: isCustomer
        ? 'Customer Created'
        : 'Scheme Created',
      done: created && !discarded,
      detail: formatDate(record?.createdAt)
    },
    {
      label: 'Pending for Approval',
      done: pending,
      detail: formatDate(
        pendingRequest?.makerAt ??
        pendingRequest?.submittedAt ??
        pendingRequest?.createdAt
      )
    },
    {
      label: approved
        ? 'Approved'
        : rejected
          ? 'Rejected'
          : 'Approve / Reject',
      done: approved || rejected,
      rejected,
      detail:
        decisionRequest?.checkerRemarks ??
        decisionRequest?.remarks ??
        ''
    },
    {
      label: 'Discard',
      done: discarded,
      discard: true
    }
  ]

  return (
    <div className="lifecycle-trail">
      <div className="lifecycle-section-title">
        Lifecycle Stages
      </div>

      <div className="lifecycle-steps">
        {stages.map(stage => {
          const state =
            stage.discard && stage.done
              ? 'discarded'
              : stage.done
                ? stage.rejected
                  ? 'rejected'
                  : 'done'
                : discarded
                  ? 'cancelled'
                  : 'waiting'

          return (
            <div
              className={`lifecycle-step ${state}`}
              key={stage.label}
            >
              <div className="lifecycle-step-marker">
                {state === 'done' && <CheckCircle2 size={19} />}

                {state === 'rejected' && <XCircle size={19} />}

                {state === 'discarded' && <XCircle size={19} />}

                {(state === 'waiting' || state === 'cancelled') && (
                  <Circle size={19} />
                )}
              </div>

              <div className="lifecycle-step-copy">
                <strong>{stage.label}</strong>

                <small>
                  {state === 'done'
                    ? 'Completed'
                    : state === 'rejected'
                      ? 'Rejected by Checker'
                      : state === 'discarded'
                        ? 'Draft discarded'
                        : state === 'cancelled'
                          ? 'Not completed'
                          : 'Awaiting action'}
                </small>

                {stage.detail && <p>{stage.detail}</p>}
              </div>
            </div>
          )
        })}
      </div>

      <div className="lifecycle-section-title lifecycle-events-heading">
        Activity History
      </div>

      {loading ? (
        <div className="lifecycle-message">
          <Clock3 size={16} />
          Loading history...
        </div>
      ) : error ? (
        <div className="lifecycle-message error">
          <AlertCircle size={16} />
          {error}
        </div>
      ) : (
        audit.length ||
        relatedRequests.length ||
        record?.history?.length
      ) ? (
        <div className="lifecycle-events">
          {audit.map((item, index) => (
            <div
              className="lifecycle-event"
              key={`${item.actionType}-${item.actionAt}-${index}`}
            >
              <span className="lifecycle-event-dot" />

              <div>
                <strong>
                  {item.actionType.replaceAll('_', ' ') || 'Activity'}
                </strong>

                <small>
                  {item.actorId
                    ? `By ${item.actorId}`
                    : 'User not available'}

                  {formatDate(item.actionAt)
                    ? ` · ${formatDate(item.actionAt)}`
                    : ''}
                </small>

                {item.remarks && (
                  <p>Remarks: {item.remarks}</p>
                )}

                {item.referenceNo && (
                  <p>Reference: {item.referenceNo}</p>
                )}
              </div>
            </div>
          ))}

          {relatedRequests.map((item, index) => (
            <div
              className="lifecycle-event"
              key={`request-${item.id ?? item.approvalId ?? index}`}
            >
              <span className="lifecycle-event-dot" />

              <div>
                <strong>
                  {String(
                    item.requestType ??
                    item.action ??
                    'Approval request'
                  ).replaceAll('_', ' ')}
                </strong>

                <small>
                  {item.makerId || item.makerName || 'Maker'}
                  {' · '}
                  {formatDate(
                    item.makerAt ??
                    item.submittedAt ??
                    item.createdAt
                  )}
                </small>

                <p>
                  Status:{' '}
                  {String(item.status ?? 'Unknown').replaceAll('_', ' ')}
                </p>

                {item.checkerRemarks && (
                  <p>
                    Checker remarks: {item.checkerRemarks}
                  </p>
                )}
              </div>
            </div>
          ))}

          {(record?.history || []).map((item, index) => (
            <div
              className="lifecycle-event"
              key={`record-history-${index}`}
            >
              <span className="lifecycle-event-dot" />

              <div>
                <strong>{item.action || 'Activity'}</strong>

                <small>
                  {item.by || ''} {item.date || ''}
                </small>

                <p>{item.note || ''}</p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="lifecycle-empty">
          No activity history is available for this record yet.
        </div>
      )}
    </div>
  )
}