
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

export default function CustomerList({
  customers = [],
  schemes = [],
  requests = [],
  onAdd,
  onView,
  onEdit,
  onHistory,
  onDeactivate,
  onDiscardDraft
}) {
  const [filters, setFilters] = useState({
    customerId: '',
    customerName: '',
    contactPerson: '',
    scheme: 'All',
    status: 'All'
  })

  const [applied, setApplied] = useState({
    customerId: '',
    customerName: '',
    contactPerson: '',
    scheme: 'All',
    status: 'All'
  })

  const [page, setPage] = useState(1)
  const pageSize = 7

  // ------------------------------------------
  // Safe data
  // ------------------------------------------

  const safeCustomers = Array.isArray(customers) ? customers : []
  const safeSchemes = Array.isArray(schemes) ? schemes : []
  const safeRequests = Array.isArray(requests) ? requests : []

  // ------------------------------------------
  // Pending customer rows
  // ------------------------------------------

  const displayCustomers = useMemo(() => {
    const pendingRequests = safeRequests.filter(request =>
      request?.masterType === 'CUSTOMER' &&
      ['PENDING_APPROVAL', 'Pending Approval'].includes(request?.status)
    )

    const pendingRows = pendingRequests
      .filter(request => {
        const oldValues = request.oldValues || {}

        // Only show new customer creation requests here.
        return Object.keys(oldValues).length === 0
      })
      .map(request => {
        const proposed =
          request.proposedValues?.customer ||
          request.proposedValues ||
          {}

        return {
          ...proposed,
          id: proposed.id || request.requestId || request.id,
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
          mobile: proposed.mobile || '—',
          email: proposed.email || '—',
          mappings: proposed.mappings || [],
          status: 'Pending Approval',
          isPendingRequest: true,
          requestId: request.requestId || request.id
        }
      })

    const uniquePendingRows = pendingRows.filter(pending =>
      !safeCustomers.some(customer =>
        customer.customerId === pending.customerId &&
        pending.customerId !== 'Pending ID'
      )
    )

    return [...safeCustomers, ...uniquePendingRows]
  }, [safeCustomers, safeRequests])

  // ------------------------------------------
  // Apply search and filters
  // ------------------------------------------

  const filtered = useMemo(() => {
    return displayCustomers.filter(customer => {
      const mapped = (customer.mappings || []).filter(
        mapping => mapping.status !== 'ENDED'
      )

      const matchesCustomerId = String(
        customer.customerId || ''
      )
        .toLowerCase()
        .includes(applied.customerId.toLowerCase())

      const matchesCustomerName = String(
        customer.customerName || ''
      )
        .toLowerCase()
        .includes(applied.customerName.toLowerCase())

      const matchesContactPerson = String(
        customer.contactPersonName || ''
      )
        .toLowerCase()
        .includes(applied.contactPerson.toLowerCase())

      const matchesScheme =
        applied.scheme === 'All' ||
        mapped.some(mapping => mapping.schemeId === applied.scheme)

      const matchesStatus =
        applied.status === 'All' ||
        customer.status === applied.status

      return (
        matchesCustomerId &&
        matchesCustomerName &&
        matchesContactPerson &&
        matchesScheme &&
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
      scheme: 'All',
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
      (customer.mappings || [])
        .filter(mapping => mapping.status !== 'ENDED')
        .map(mapping => mapping.schemeName)
        .join('; '),
      customer.contactPersonName,
      customer.mobile,
      customer.email,
      customer.status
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
    customer => customer.status === 'Active'
  ).length

  const pendingCount = safeRequests.filter(
    request =>
      request.masterType === 'CUSTOMER' &&
      ['PENDING_APPROVAL', 'Pending Approval'].includes(request.status)
  ).length

  const mappingCount = safeCustomers.reduce(
    (sum, customer) =>
      sum +
      (customer.mappings || []).filter(
        mapping => mapping.status !== 'ENDED'
      ).length,
    0
  )

  // ------------------------------------------
  // UI
  // ------------------------------------------

  return (
    <section className="page-section customer-page">

      {/* Page Heading */}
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
          value={mappingCount}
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
              onChange={e => update('customerId', e.target.value)}
              placeholder="Search Customer ID"
            />
          </div>

          <div className="filter-field">
            <label>Customer Name</label>
            <input
              value={filters.customerName}
              onChange={e => update('customerName', e.target.value)}
              placeholder="Search Customer Name"
            />
          </div>

          <div className="filter-field">
            <label>Contact Person</label>
            <input
              value={filters.contactPerson}
              onChange={e => update('contactPerson', e.target.value)}
              placeholder="Search Contact Person"
            />
          </div>

          <div className="filter-field">
            <label>Mapped Scheme</label>
            <select
              value={filters.scheme}
              onChange={e => update('scheme', e.target.value)}
            >
              <option value="All">All Schemes</option>

              {safeSchemes.map(scheme => (
                <option key={scheme.id} value={scheme.id}>
                  {scheme.name}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-field">
            <label>Status</label>
            <select
              value={filters.status}
              onChange={e => update('status', e.target.value)}
            >
              <option value="All">All</option>
              <option value="Active">Active</option>
              <option value="Pending Approval">Pending Approval</option>
              <option value="Draft">Draft</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

        </div>

        <div className="filter-actions">
          <span className="filter-note">
            Search by Customer ID, Customer Name, Contact Person,
            mapped Scheme or Status.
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
                Customer profile is stored once, regardless of
                mapped Schemes.
              </p>
            </div>
          </div>

          <div className="table-tools">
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
              {rows.map(customer => (
                <tr key={customer.requestId || customer.id}>

                  <td>
                    <span className="code-text">
                      {customer.customerId}
                    </span>
                    <small className="sub-id">
                      {customer.id}
                    </small>
                  </td>

                  <td>
                    <b className="scheme-name">
                      {customer.customerName}
                    </b>
                  </td>

                  <td>
                    <div className="customer-scheme-tags">
                      {(customer.mappings || [])
                        .filter(mapping => mapping.status !== 'ENDED')
                        .map(mapping => (
                          <span key={mapping.id || mapping.schemeId}>
                            {mapping.schemeName}
                          </span>
                        ))}

                      {!(customer.mappings || []).some(
                        mapping => mapping.status !== 'ENDED'
                      ) && '—'}
                    </div>
                  </td>

                  <td>{customer.contactPersonName || '—'}</td>
                  <td>{customer.mobile || '—'}</td>
                  <td>{customer.email || '—'}</td>

                  <td>
                    <Badge>{customer.status}</Badge>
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
                        disabled={
                          customer.isPendingRequest ||
                          customer.status === 'Pending Approval'
                        }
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
                          customer.status === 'Active'
                            ? 'Request deactivation'
                            : 'Request activation'
                        }
                        disabled={
                          customer.isPendingRequest ||
                          !['Active', 'Inactive'].includes(customer.status)
                        }
                        onClick={() => onDeactivate?.(customer)}
                      >
                        <Power size={15} />
                      </button>

                      {customer.status === 'Draft' &&
                        !customer.isPendingRequest && (
                          <button
                            title="Discard draft"
                            className="discard-action"
                            onClick={() => onDiscardDraft?.(customer)}
                          >
                            <Trash2 size={15} />
                          </button>
                        )}

                    </div>
                  </td>
                </tr>
              ))}

              {!rows.length && (
                <tr>
                  <td colSpan="8">
                    <div className="empty-state">
                      <Search size={25} />
                      <b>No Customers found</b>
                      <span>
                        Try changing your search filters or add a Customer.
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
            {Math.min(currentPage * pageSize, filtered.length)}
            {' '}of {filtered.length} Customers
          </span>

          <div className="pagination">

            <button
              disabled={currentPage === 1}
              onClick={() => setPage(previous => Math.max(1, previous - 1))}
            >
              <ChevronLeft size={16} />
            </button>

            <span>
              Page <b>{currentPage}</b> of {pages}
            </span>

            <button
              disabled={currentPage === pages}
              onClick={() => setPage(previous => Math.min(pages, previous + 1))}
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
