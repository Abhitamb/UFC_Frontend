
import {
  ArrowLeft,
  Pencil,
  History
} from 'lucide-react'

import Badge from './Badge'

export default function CustomerView({
  customer,
  onBack,
  onEdit,
  onHistory,
  onEndMapping,
  mappingsLoading = false,
  mappingsError = ''
}) {
  const details = [
    ['Customer ID', customer.customerId],
    ['Customer Name', customer.customerName],
    ['Customer Address', customer.address],
    ['Contact Person Name', customer.contactPersonName],
    ['Contact Person Mobile Number', customer.mobile],
    ['Contact Person Email ID', customer.email]
  ]

  const mappings = Array.isArray(customer.mappings)
    ? customer.mappings
    : []

  const formatDate = value => {
    if (!value) return '—'

    const date = new Date(value)

    if (Number.isNaN(date.getTime())) {
      return value
    }

    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    })
  }

  const getMappingStatus = status => {
    const value = String(status || '').toUpperCase()

    if (['ACTIVE', 'APPROVED', 'MAPPED'].includes(value)) {
      return 'Active'
    }

    if (['ENDED', 'INACTIVE', 'EXPIRED'].includes(value)) {
      return 'Inactive'
    }

    if (value === 'DRAFT') {
      return 'Draft'
    }

    return status || '—'
  }

  return (
    <section className="page-section customer-page">

      {/* PAGE HEADER */}
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            MASTER MANAGEMENT / CUSTOMER MASTER
          </div>

          <h1>Customer Details</h1>

          <p>
            Customer profile and all associated Scheme mappings.
          </p>
        </div>

        <div className="customer-view-actions">
          <button
            type="button"
            className="btn btn-outline"
            onClick={onBack}
          >
            <ArrowLeft size={16} />
            Back
          </button>

          <button
            type="button"
            className="btn btn-outline"
            onClick={() => onHistory(customer)}
          >
            <History size={16} />
            History
          </button>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onEdit(customer)}
          >
            <Pencil size={16} />
            Modify
          </button>
        </div>
      </div>

      {/* CUSTOMER DETAILS */}
      <div className="panel customer-view-panel">

        <div className="customer-view-head">
          <div>
            <small>INTERNAL CUSTOMER RECORD</small>

            <h2>{customer.customerName}</h2>

            <span>
              {customer.customerId || customer.id}
            </span>
          </div>

          <Badge>
            {customer.status}
          </Badge>
        </div>

        <div className="customer-view-grid">
          {details.map(([label, value]) => (
            <div
              className="customer-view-field"
              key={label}
            >
              <label>{label}</label>

              <div>{value || '—'}</div>
            </div>
          ))}
        </div>

        {/* MAPPED SCHEMES */}
        <div className="customer-form-section">

          <div className="customer-form-section-head">
            <div>
              <h2>Mapped Schemes</h2>

              <p>
                Scheme–Customer mappings and effective dates.
              </p>
            </div>
          </div>

          {mappingsLoading ? (
            <div className="page-loading-note">
              Loading mapped Schemes...
            </div>
          ) : mappingsError ? (
            <div className="login-error">
              {mappingsError}
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>SCHEME NAME</th>
                    <th>SCHEME ID</th>
                    <th>EFFECTIVE FROM</th>
                    <th>EFFECTIVE TO</th>
                    <th>MAPPING STATUS</th>
                    <th>ACTION</th>
                  </tr>
                </thead>

                <tbody>
                  {mappings.map((mapping, index) => {
                    const status = String(
                      mapping.status || ''
                    ).toUpperCase()

                    return (
                      <tr
                        key={
                          mapping.mappingPk ||
                          mapping.id ||
                          `${mapping.schemeId}-${index}`
                        }
                      >
                        <td>
                          <b>
                            {mapping.schemeName || '—'}
                          </b>
                        </td>

                        <td>
                          {mapping.schemeId || '—'}
                        </td>

                        <td>
                          {formatDate(mapping.effectiveFrom)}
                        </td>

                        <td>
                          {mapping.effectiveTo
                            ? formatDate(mapping.effectiveTo)
                            : 'Open ended'}
                        </td>

                        <td>
                          <Badge>
                            {getMappingStatus(status)}
                          </Badge>
                        </td>

                        <td>
                          {onEndMapping &&
                            !['ENDED', 'INACTIVE', 'EXPIRED', 'DRAFT'].includes(status) &&
                            customer.status === 'Active' ? (
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() =>
                                onEndMapping(customer, mapping)
                              }
                            >
                              Request end-date
                            </button>
                          ) : (
                            '—'
                          )}
                        </td>
                      </tr>
                    )
                  })}

                  {mappings.length === 0 && (
                    <tr>
                      <td colSpan="6">
                        No approved Scheme mappings available.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* AUDIT INFORMATION */}
        <div className="customer-view-audit">
          <span>
            Created By:
            {' '}
            <b>{customer.createdBy || '—'}</b>
          </span>

          <span>
            Approved By:
            {' '}
            <b>{customer.approvedBy || '—'}</b>
          </span>

          <span>
            Approved At:
            {' '}
            <b>{customer.approvedAt || '—'}</b>
          </span>
        </div>

      </div>
    </section>
  )
}
