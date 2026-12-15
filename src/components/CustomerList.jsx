
import { useMemo, useState } from 'react'
import {
  Download,
  Eye,
  History,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  UserRound,
  Trash2,
  Power
} from 'lucide-react'

import Badge from './Badge'

const normalizeStatus = status =>
  String(status || '')
    .trim()
    .toUpperCase()
    .replaceAll(' ', '_')

const getStatusLabel = status => {
  const normalized = normalizeStatus(status)

  const labels = {
    ACTIVE: 'Active',
    PENDING_APPROVAL: 'Pending Approval',
    PENDING: 'Pending Approval',
    DRAFT: 'Draft',
    INACTIVE: 'Inactive',
    EXPIRED: 'Expired',
    REJECTED: 'Rejected',
    DISCARDED: 'Discarded'
  }

  return labels[normalized] || status || '—'
}

export default function CustomerList({
  customers = [],
  schemes = [],
  requests = [],
  onAdd,
  onView,
  onEdit,
  onHistory,
  onDeactivate,
  onDiscardDraft,
  onRefresh
}) {
  const [filters, setFilters] = useState({
    customerId: '',
    customerName: '',
    contactPerson: '',
    status: 'All'
  })

  const [applied, setApplied] = useState({
    customerId: '',
    customerName: '',
    contactPerson: '',
    status: 'All'
  })

  const [page, setPage] = useState(1)
  const pageSize = 7

  const safeCustomers = Array.isArray(customers)
    ? customers
    : []

  const safeRequests = Array.isArray(requests)
    ? requests
    : []

  // ------------------------------------------
  // Customer records
  // ------------------------------------------

  const displayCustomers = useMemo(() => {
    const pendingRequests = safeRequests.filter(request =>
      request?.masterType === 'CUSTOMER' &&
      normalizeStatus(request?.status) === 'PENDING_APPROVAL'
    )

    const pendingRows = pendingRequests
      .filter(request =>
        Object.keys(request.oldValues || {}).length === 0
      )
      .map(request => {
        const proposed =
          request.proposedValues?.customer ||
          request.proposedValues ||
          {}

        return {
          ...proposed,
          id:
            proposed.internalId ||
            proposed.id ||
            request.customerInternalId ||
            request.requestId ||
            request.id,
          customerId:
            proposed.customerId ||
            request.customerId ||
            'Pending ID',
          customerName:
            proposed.customerName ||
            proposed.name ||
            '—',
          contactPersonName:
            proposed.contactPersonName || '—',
          mobile:
            proposed.contactMobile ||
            proposed.mobile ||
            '—',
          email:
            proposed.contactEmail ||
            proposed.email ||
            '—',
          mappings: [],
          status: 'PENDING_APPROVAL',
          isPendingRequest: true,
          requestId: request.requestId || request.id
        }
      })

    const uniquePendingRows = pendingRows.filter(pending =>
      !safeCustomers.some(customer =>
        String(customer.customerId) ===
        String(pending.customerId) &&
        pending.customerId !== 'Pending ID'
      )
    )

    return [...safeCustomers, ...uniquePendingRows]
  }, [safeCustomers, safeRequests])

  // ------------------------------------------
  // Search and filters
  // ------------------------------------------

  const filtered = useMemo(() => {
    return displayCustomers.filter(customer => {
      const customerId = String(
        customer.customerId || ''
      ).toLowerCase()

      const customerName = String(
        customer.customerName || ''
      ).toLowerCase()

      const contactPerson = String(
        customer.contactPersonName || ''
      ).toLowerCase()

      const matchesCustomerId = customerId.includes(
        applied.customerId.trim().toLowerCase()
      )

      const matchesCustomerName = customerName.includes(
        applied.customerName.trim().toLowerCase()
      )

      const matchesContactPerson = contactPerson.includes(
        applied.contactPerson.trim().toLowerCase()
      )

      const matchesStatus =
        applied.status === 'All' ||
        normalizeStatus(customer.status) === applied.status

      return (
        matchesCustomerId &&
        matchesCustomerName &&
        matchesContactPerson &&
        matchesStatus
      )
    })
  }, [displayCustomers, applied])

  // ------------------------------------------
  // Pagination
  // ------------------------------------------

  const pages = Math.max(
    1,
    Math.ceil(filtered.length / pageSize)
  )

  const currentPage = Math.min(page, pages)

  const rows = filtered.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  )

  // ------------------------------------------
  // Filter handlers
  // ------------------------------------------

  const update = (key, value) => {
    setFilters(previous => ({
      ...previous,
      [key]: value
    }))
  }

  const reset = () => {
    const empty = {
      customerId: '',
      customerName: '',
      contactPerson: '',
      status: 'All'
    }

    setFilters(empty)
    setApplied(empty)
    setPage(1)
  }

  const applySearch = () => {
    setApplied({ ...filters })
    setPage(1)
  }

  // ------------------------------------------
  // CSV Export
  // ------------------------------------------

  const exportCsv = () => {
    const headers = [
      'Customer ID',
      'Customer Name',
      'Mapped Schemes',
      'Contact Person',
      'Mobile',
      'Email',
      'Status'
    ]

    const lines = filtered.map(customer => [
      customer.customerId,
      customer.customerName,
      '',
      customer.contactPersonName,
      customer.mobile,
      customer.email,
      getStatusLabel(customer.status)
    ])

    const csv = [headers, ...lines]
      .map(row =>
        row
          .map(value =>
            `"${String(value ?? '').replaceAll('"', '""')}"`
          )
          .join(',')
      )
      .join('\n')

    const blob = new Blob(['\uFEFF' + csv], {
      type: 'text/csv;charset=utf-8'
    })

    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')

    anchor.href = url
    anchor.download = 'customer-master-export.csv'
    anchor.click()

    URL.revokeObjectURL(url)
  }

  // ------------------------------------------
  // Summary calculations
  // ------------------------------------------

  const activeCount = safeCustomers.filter(
    customer =>
      normalizeStatus(customer.status) === 'ACTIVE'
  ).length

  const pendingCount = safeCustomers.filter(
    customer =>
      normalizeStatus(customer.status) === 'PENDING_APPROVAL'
  ).length

  // ------------------------------------------
  // UI
  // ------------------------------------------

  return (
    <section className="page-section customer-page">

      <div className="page-heading">
        <div>
          <div className="eyebrow">MASTER MANAGEMENT</div>
          <h1>Customer Master</h1>
          <p>
            Manage government Customers and their effective-dated
            Scheme mappings.
          </p>
        </div>

        <button
          className="btn btn-primary"
          onClick={onAdd}
        >
          <Plus size={17} />
          Add New Customer
        </button>
      </div>

      {/* Summary Cards */}

      <div className="summary-strip">
        <Summary
          icon={<UserRound size={18} />}
          label="Total Customers"
          value={safeCustomers.length}
          tone="navy"
        />

        <Summary
          icon={<UserRound size={18} />}
          label="Active Customers"
          value={activeCount}
          tone="green"
        />

        <Summary
          icon={<History size={18} />}
          label="Pending Approval"
          value={pendingCount}
          tone="amber"
        />

        <Summary
          icon={<SlidersHorizontal size={18} />}
          label="Scheme Mappings"
          value="—"
          tone="slate"
        />
      </div>

      {/* Search and Filter */}

      <div className="panel search-panel">

        <div className="panel-title">
          <div>
            <SlidersHorizontal size={17} />
            <h2>Search & Filter</h2>
          </div>

          <button
            className="text-btn"
            onClick={reset}
          >
            <RefreshCw size={14} />
            Reset filters
          </button>
        </div>

        <div className="filter-grid customer-filter-grid">

          <div className="filter-field">
            <label>Customer ID</label>
            <input
              value={filters.customerId}
              onChange={e =>
                update('customerId', e.target.value)
              }
              placeholder="Search Customer ID"
            />
          </div>

          <div className="filter-field">
            <label>Customer Name</label>
            <input
              value={filters.customerName}
              onChange={e =>
                update('customerName', e.target.value)
              }
              placeholder="Search Customer Name"
            />
          </div>

          <div className="filter-field">
            <label>Contact Person</label>
            <input
              value={filters.contactPerson}
              onChange={e =>
                update('contactPerson', e.target.value)
              }
              placeholder="Search Contact Person"
            />
          </div>

          <div className="filter-field">
            <label>Status</label>
            <select
              value={filters.status}
              onChange={e =>
                update('status', e.target.value)
              }
            >
              <option value="All">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="PENDING_APPROVAL">
                Pending Approval
              </option>
              <option value="DRAFT">Draft</option>
              <option value="INACTIVE">Inactive</option>
              <option value="REJECTED">Rejected</option>
              <option value="EXPIRED">Expired</option>
              <option value="DISCARDED">Discarded</option>
            </select>
          </div>

        </div>

        <div className="filter-actions">
          <span className="filter-note">
            Search by Customer ID, Customer Name, Contact Person
            or Status.
          </span>

          <button
            className="btn btn-primary btn-search"
            onClick={applySearch}
          >
            <Search size={16} />
            Search
          </button>
        </div>
      </div>

      {/* Customer Table */}

      <div className="panel table-panel">

        <div className="panel-title table-title">
          <div>
            <div>
              <h2>Customer List</h2>
              <p>
                Customer records loaded from the backend.
                Scheme mapping information is not currently
                available through the Customer search API.
              </p>
            </div>
          </div>

          <div className="table-tools">

            <button
              className="btn btn-outline btn-sm"
              onClick={onRefresh}
              disabled={!onRefresh}
              title="Refresh Customer List"
            >
              <RefreshCw size={15} />
              Refresh
            </button>

            <button
              className="btn btn-outline btn-sm"
              onClick={exportCsv}
            >
              <Download size={15} />
              Export
            </button>

            <span className="record-count">
              {filtered.length} records
            </span>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>CUSTOMER ID</th>
                <th>CUSTOMER NAME</th>
                <th>MAPPED SCHEMES</th>
                <th>CONTACT PERSON</th>
                <th>MOBILE</th>
                <th>EMAIL</th>
                <th>STATUS</th>
                <th className="right">ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {rows.map(customer => {
                const status = normalizeStatus(customer.status)
                const label = getStatusLabel(customer.status)

                const canEdit =
                  !customer.isPendingRequest &&
                  ['DRAFT', 'ACTIVE', 'INACTIVE'].includes(status)

                const canChangeStatus =
                  !customer.isPendingRequest &&
                  ['ACTIVE', 'INACTIVE'].includes(status)

                return (
                  <tr key={customer.requestId || customer.id}>

                    <td>
                      <span className="code-text">
                        {customer.customerId || '—'}
                      </span>

                      <small className="sub-id">
                        {customer.internalId ?? customer.id ?? ''}
                      </small>
                    </td>

                    <td>
                      <b className="scheme-name">
                        {customer.customerName || '—'}
                      </b>
                    </td>

                    <td>
                      <div className="customer-scheme-tags">
                        —
                      </div>
                    </td>

                    <td>
                      {customer.contactPersonName || '—'}
                    </td>

                    <td>{customer.mobile || '—'}</td>

                    <td>{customer.email || '—'}</td>

                    <td>
                      <Badge>{label}</Badge>
                    </td>

                    <td>
                      <div className="row-actions">

                        <button
                          title="View"
                          onClick={() => onView?.(customer)}
                        >
                          <Eye size={16} />
                        </button>

                        <button
                          title="Edit"
                          disabled={!canEdit}
                          onClick={() => onEdit?.(customer)}
                        >
                          <Pencil size={15} />
                        </button>

                        <button
                          title="History"
                          disabled={customer.isPendingRequest}
                          onClick={() => onHistory?.(customer)}
                        >
                          <History size={15} />
                        </button>

                        <button
                          title={
                            status === 'ACTIVE'
                              ? 'Request deactivation'
                              : 'Request activation'
                          }
                          disabled={!canChangeStatus}
                          onClick={() => onDeactivate?.(customer)}
                        >
                          <Power size={15} />
                        </button>

                        {status === 'DRAFT' &&
                          !customer.isPendingRequest && (
                            <button
                              title="Discard draft"
                              className="discard-action"
                              onClick={() =>
                                onDiscardDraft?.(customer)
                              }
                            >
                              <Trash2 size={15} />
                            </button>
                          )}

                      </div>
                    </td>
                  </tr>
                )
              })}

              {!rows.length && (
                <tr>
                  <td colSpan="8">
                    <div className="empty-state">
                      <Search size={25} />
                      <b>No Customers found</b>
                      <span>
                        Try changing your search filters or add
                        a Customer.
                      </span>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}

        <div className="table-footer">

          <span>
            Showing{' '}
            {filtered.length
              ? (currentPage - 1) * pageSize + 1
              : 0}
            –
            {Math.min(
              currentPage * pageSize,
              filtered.length
            )}
            {' '}of {filtered.length} Customers
          </span>

          <div className="pagination">

            <button
              disabled={currentPage === 1}
              onClick={() =>
                setPage(previous =>
                  Math.max(1, previous - 1)
                )
              }
            >
              <ChevronLeft size={16} />
            </button>

            <span>
              Page <b>{currentPage}</b> of {pages}
            </span>

            <button
              disabled={currentPage === pages}
              onClick={() =>
                setPage(previous =>
                  Math.min(pages, previous + 1)
                )
              }
            >
              <ChevronRight size={16} />
            </button>

          </div>
        </div>
      </div>

      {/* FSD Information */}

      <div className="info-note">
        <span>i</span>
        <p>
          <b>FSD rule:</b> Only Active Customers may be mapped to
          Accounts, Users or transactions. Customer profile details
          are stored once and shared across Scheme mappings.
        </p>
      </div>

    </section>
  )
}

// ------------------------------------------
// Summary Card
// ------------------------------------------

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
