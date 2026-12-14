
import {
  CheckCircle2,
  Circle,
  XCircle
} from 'lucide-react'

export default function LifecycleTrail({
  type,
  record = null,
  requests = [],
  isNew = false
}) {
  const isCustomer = type === 'CUSTOMER'
  const history = record?.history || []

  const actions = history.map(item =>
    String(item.action || '').toLowerCase()
  )

  // Match only requests belonging to this exact record.
  const relatedRequests = requests.filter(request => {
    if (isCustomer) {
      return Boolean(
        record?.id &&
        request.masterType === 'CUSTOMER' &&
        request.customerRecordId === record.id
      )
    }

    return Boolean(
      record?.id &&
      request.masterType !== 'CUSTOMER' &&
      request.schemeId === record.id
    )
  })

  const hasAction = (...keywords) =>
    actions.some(action =>
      keywords.some(keyword => action.includes(keyword))
    )

  const discarded =
    record?.status === 'Discarded' ||
    hasAction('draft discarded', 'customer draft discarded')

  // Stage 1: User has opened Create/Draft or a record exists.
  const draftStarted = Boolean(isNew || record)

  // Stage 2: A draft was actually saved or the record was created.
  const created =
    hasAction(
      'draft created',
      'customer draft created',
      'created and approved',
      'customer created'
    ) ||
    Boolean(record?.createdAt && record?.status !== 'Discarded')

  // Stage 3: A matching request was submitted.
  const pending =
    hasAction('submitted for approval') ||
    relatedRequests.some(request =>
      ['PENDING_APPROVAL', 'APPROVED', 'REJECTED'].includes(
        request.status
      )
    )

  // Stage 4: Only an actual Checker decision completes this stage.
  const approved =
    relatedRequests.some(request => request.status === 'APPROVED') ||
    hasAction('approved')

  const rejected =
    relatedRequests.some(request => request.status === 'REJECTED') ||
    hasAction('rejected')

  const decisionDone = approved || rejected

  const stages = [
    {
      label: isCustomer
        ? 'Customer Create / Draft'
        : 'Scheme Create / Draft',
      done: draftStarted
    },
    {
      label: isCustomer ? 'Customer Created' : 'Scheme Created',
      done: created
    },
    {
      label: 'Pending for Approval',
      done: pending
    },
    {
      label: approved
        ? 'Approved'
        : rejected
          ? 'Rejected'
          : 'Approve / Reject',
      done: decisionDone
    },
    {
      label: 'Discard',
      done: discarded,
      isDiscard: true
    }
  ]

  return (
    <div className="form-lifecycle">
      <div className="form-lifecycle-title">
        Lifecycle Trail
      </div>

      <div className="form-lifecycle-list">
        {stages.map((stage, index) => {
          const cancelled = discarded && !stage.done

          const state = stage.isDiscard && discarded
            ? 'discarded'
            : stage.done
              ? 'done'
              : cancelled
                ? 'cancelled'
                : 'waiting'

          return (
            <div
              className={`form-lifecycle-step ${state}`}
              key={stage.label}
            >
              <div className="form-lifecycle-icon">
                {state === 'done' && (
                  <CheckCircle2 size={19} />
                )}

                {state === 'discarded' && (
                  <XCircle size={19} />
                )}

                {(state === 'waiting' || state === 'cancelled') && (
                  <Circle size={19} />
                )}
              </div>

              <div className="form-lifecycle-text">
                <strong>{stage.label}</strong>

                <small>
                  {state === 'done' && 'Completed'}
                  {state === 'discarded' && 'Draft discarded'}
                  {state === 'cancelled' && 'Not completed'}
                  {state === 'waiting' && 'Awaiting action'}
                </small>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
