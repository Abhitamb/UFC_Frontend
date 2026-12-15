
import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Search,
  Plus,
  Download,
  Eye,
  Pencil,
  History,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  RefreshCw,
  Trash2,
  X
} from 'lucide-react'

import Badge from './Badge'

export default function SchemeList({
  schemes = [],
  pagination,
  loading = false,
  onPageChange,
  onAdd,
  onView,
  onEdit,
  onHistory,
  onDeactivate,
  onDiscardDraft,
  canDiscardDraft
}) {
  const [filters, setFilters] = useState({
    code: '',
    name: '',
    mode: 'All',
    model: 'All',
    status: 'All'
  })

  const [applied, setApplied] = useState({
    code: '',
    name: '',
    mode: 'All',
    model: 'All',
    status: 'All'
  })

  const [localPage, setLocalPage] = useState(1)

  const pageSize = 5

  const safeSchemes = Array.isArray(schemes) ? schemes : []

  // ------------------------------------------
  // SERVER-SIDE PAGINATION
  // ------------------------------------------

  const serverPagination = Boolean(
    pagination && typeof onPageChange === 'function'
  )

  const currentPage = serverPagination
    ? Number(pagination.page ?? 0) + 1
    : localPage

  const totalElements = serverPagination
    ? Number(pagination.totalElements ?? 0)
    : safeSchemes.length

  const serverPageSize = serverPagination
    ? Number(pagination.size ?? 10)
    : pageSize

  const totalPages = serverPagination
    ? Number(pagination.totalPages ?? 0)
    : Math.max(1, Math.ceil(safeSchemes.length / pageSize))

  // ------------------------------------------
  // SEARCH AND FILTER
  // ------------------------------------------

  const filtered = useMemo(() => {
    return safeSchemes.filter(scheme => {
      const code = String(scheme.code || '').toLowerCase()
      const name = String(scheme.name || '').toLowerCase()
      const mode = String(scheme.mode || '')
      const model = String(scheme.model || '')
      const status = String(scheme.status || '')

      return (
        code.includes(applied.code.toLowerCase()) &&
        name.includes(applied.name.toLowerCase()) &&
        (applied.mode === 'All' || mode === applied.mode) &&
        (applied.model === 'All' || model === applied.model) &&
        (applied.status === 'All' || status === applied.status)
      )
    })
  }, [safeSchemes, applied])

  // In server-side mode, the backend has already returned
  // the records for the requested page.
  const rows = serverPagination
    ? filtered
    : filtered.slice(
        (Math.min(localPage, Math.max(1, Math.ceil(filtered.length / pageSize))) - 1) * pageSize,
        Math.min(localPage, Math.max(1, Math.ceil(filtered.length / pageSize))) * pageSize
      )

  const displayTotal = serverPagination
    ? totalElements
    : filtered.length

  // ------------------------------------------
  // FILTER HANDLERS
  // ------------------------------------------

  const update = (key, value) => {
    setFilters(previous => ({
      ...previous,
      [key]: value
    }))
  }

  const search = () => {
    setApplied({ ...filters })
    setLocalPage(1)

    // Start from first backend page when searching.
    if (serverPagination && currentPage !== 1) {
      onPageChange(0)
    }
  }

  const reset = () => {
    const empty = {
      code: '',
      name: '',
      mode: 'All',
      model: 'All',
      status: 'All'
    }

    setFilters(empty)
    setApplied(empty)
    setLocalPage(1)

    if (serverPagination && currentPage !== 1) {
      onPageChange(0)
    }
  }

  // ------------------------------------------
  // PAGINATION HANDLERS
  // ------------------------------------------

  const goToPreviousPage = () => {
    if (loading || currentPage <= 1) return

    if (serverPagination) {
      onPageChange(currentPage - 2)
    } else {
      setLocalPage(previous => Math.max(1, previous - 1))
    }
  }

  const goToNextPage = () => {
    if (loading || currentPage >= totalPages) return

    if (serverPagination) {
      onPageChange(currentPage)
    } else {
      setLocalPage(previous => Math.min(totalPages, previous + 1))
    }
  }

  // ------------------------------------------
  // CSV EXPORT
  // ------------------------------------------

  const exportCsv = () => {
    const headers = [
      'Scheme Code',
      'Scheme Name',
      'Mode',
      'PFMS Model',
      'Type',
      'State %',
      'Central %',
      'Customers',
      'Status'
    ]

    const lines = filtered.map(scheme => {
      const customers = Array.isArray(scheme.customers)
        ? scheme.customers
        : []

      return [
        scheme.code,
        scheme.name,
        scheme.mode,
        scheme.model || '-',
        scheme.type || '-',
        scheme.state,
        scheme.central,
        customers.join('; '),
        scheme.status
      ]
    })

    const csv = [headers, ...lines]
      .map(row =>
        row
          .map(value =>
            `"${String(value ?? '').replaceAll('"', '""')}"`
          )
          .join(',')
      )
      .join('\n')

    const blob = new Blob(
      ['\uFEFF' + csv],
      { type: 'text/csv;charset=utf-8' }
    )

    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')

    anchor.href = url
    anchor.download = 'scheme-master-export.csv'
    anchor.click()

    URL.revokeObjectURL(url)
  }

  // ------------------------------------------
  // SUMMARY CALCULATIONS
  // ------------------------------------------

  const activeCount = safeSchemes.filter(
    scheme => scheme.status === 'Active'
  ).length

  const pendingCount = safeSchemes.filter(
    scheme => scheme.status === 'Pending Approval'
  ).length

  const mappedCustomerCount = new Set(
    safeSchemes.flatMap(scheme =>
      Array.isArray(scheme.customers)
        ? scheme.customers
        : []
    )
  ).size

  const startRecord = displayTotal === 0
    ? 0
    : (currentPage - 1) * serverPageSize + 1

  const endRecord = displayTotal === 0
    ? 0
    : Math.min(
        currentPage * serverPageSize,
        displayTotal
      )

  // ------------------------------------------
  // RENDER
  // ------------------------------------------

  return (
    <section className="page-section">

      {/* Page heading */}

      <div className="page-heading">
        <div>
          <h1>Scheme Master</h1>
          <p>
            Configure and manage government schemes supported by UFC.
          </p>
        </div>

        <button
          className="btn btn-primary"
          onClick={onAdd}
        >
          <Plus size={17} />
          Add New Scheme
        </button>
      </div>

      {/* Summary cards */}

      <div className="summary-strip">

        <div className="summary-card">
          <div className="summary-icon navy">
            <Layers3Icon />
          </div>
          <div>
            <small>Total Schemes</small>
            <strong>{totalElements}</strong>
          </div>
        </div>

        <div className="summary-card">
          <div className="summary-icon green">
            <span className="dot-icon" />
          </div>
          <div>
            <small>Active (current page)</small>
            <strong>{activeCount}</strong>
          </div>
        </div>

        <div className="summary-card">
          <div className="summary-icon amber">
            <History size={18} />
          </div>
          <div>
            <small>Pending (current page)</small>
            <strong>{pendingCount}</strong>
          </div>
        </div>

        <div className="summary-card">
          <div className="summary-icon slate">
            <UsersIcon />
          </div>
          <div>
            <small>Mapped Customers</small>
            <strong>{mappedCustomerCount}</strong>
          </div>
        </div>

      </div>

      {/* Search panel */}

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

        <div className="filter-grid">

          <div className="filter-field">
            <label>Scheme Code</label>
            <input
              value={filters.code}
              onChange={event =>
                update('code', event.target.value)
              }
              placeholder="Enter scheme code"
            />
          </div>

          <div className="filter-field">
            <label>Scheme Name</label>
            <input
              value={filters.name}
              onChange={event =>
                update('name', event.target.value)
              }
              placeholder="Search by name"
            />
          </div>

          <div className="filter-field">
            <label>Scheme Mode</label>
            <select
              value={filters.mode}
              onChange={event =>
                update('mode', event.target.value)
              }
            >
              <option>All</option>
              <option>PFMS</option>
              <option>NON-PFMS</option>
            </select>
          </div>

          <div className="filter-field">
            <label>PFMS Model</label>
            <select
              value={filters.model}
              onChange={event =>
                update('model', event.target.value)
              }
            >
              <option>All</option>
              <option>SNA Model-I (MIS)</option>
              <option>SNA Model-II</option>
            </select>
          </div>

          <div className="filter-field">
            <label>Status</label>
            <select
              value={filters.status}
              onChange={event =>
                update('status', event.target.value)
              }
            >
              <option>All</option>
              <option>Active</option>
              <option>Pending Approval</option>
              <option>Draft</option>
              <option>Inactive</option>
              <option>Expired</option>
              <option>Discarded</option>
            </select>
          </div>

        </div>

        <div className="filter-actions">
          <span className="filter-note">
            Use one or more filters to find a Scheme.
          </span>

          <button
            className="btn btn-primary btn-search"
            onClick={search}
          >
            <Search size={16} />
            Search
          </button>
        </div>

      </div>

      {/* Scheme table */}

      <div className="panel table-panel">

        <div className="panel-title table-title">

          <div>
            <div>
              <h2>Scheme List</h2>
              <p>View and manage all configured schemes.</p>
            </div>
          </div>

          <div className="table-tools">
            <button
              className="btn btn-outline btn-sm"
              onClick={exportCsv}
              disabled={!filtered.length}
            >
              <Download size={15} />
              Export
            </button>

            <span className="record-count">
              {filtered.length} records on this page
            </span>
          </div>

        </div>

        <div className="table-wrap">

          <table>

            <thead>
              <tr>
                <th>SCHEME CODE</th>
                <th>SCHEME NAME</th>
                <th>MODE</th>
                <th>PFMS MODEL / TYPE</th>
                <th>CONTRIBUTION</th>
                <th>CUSTOMERS</th>
                <th>STATUS</th>
                <th className="right">ACTIONS</th>
              </tr>
            </thead>

            <tbody>

              {rows.map((scheme, index) => {
                const customers = Array.isArray(scheme.customers)
                  ? scheme.customers
                  : []

                const isPending =
                  scheme.status === 'Pending Approval'

                const isDiscarded =
                  scheme.status === 'Discarded'

                return (
                  <motion.tr
                    key={scheme.id || scheme.code || index}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: index * 0.035 }}
                  >

                    <td>
                      <span className="code-text">
                        {scheme.code || '—'}
                      </span>
                      <small className="sub-id">
                        {scheme.id || '—'}
                      </small>
                    </td>

                    <td>
                      <b className="scheme-name">
                        {scheme.name || '—'}
                      </b>
                    </td>

                    <td>
                      <span
                        className={`mode-pill ${
                          scheme.mode === 'PFMS'
                            ? 'pfms'
                            : 'nonpfms'
                        }`}
                      >
                        {scheme.mode || '—'}
                      </span>
                    </td>

                    <td>
                      <span className="model-text">
                        {scheme.model || '—'}
                      </span>
                      <small className="sub-id">
                        {scheme.type || '—'}
                      </small>
                    </td>

                    <td>
                      <span className="contribution">
                        {scheme.state ?? '—'}%
                        <i>/</i>
                        {scheme.central ?? '—'}%
                      </span>
                    </td>

                    <td>
                      <span className="customer-count">
                        {customers.length}
                      </span>
                    </td>

                    <td>
                      <Badge>
                        {scheme.status || 'Draft'}
                      </Badge>
                    </td>

                    <td>
                      <div className="row-actions">

                        <button
                          title="View"
                          onClick={() => onView?.(scheme)}
                        >
                          <Eye size={16} />
                        </button>

                        <button
  type="button"
  title="Edit"
  onClick={() => onEdit?.(scheme)}
  disabled={
    ['PENDING_APPROVAL', 'PENDING APPROVAL', 'DISCARDED']
      .includes(
        String(scheme.status || '').trim().toUpperCase()
      )
  }
>
  <Pencil size={15} />
</button>

                        <button
                          title="History"
                          onClick={() => onHistory?.(scheme)}
                        >
                          <History size={15} />
                        </button>

                        <button
                          title={
                            scheme.status === 'Active'
                              ? 'Request deactivation'
                              : 'Activate'
                          }
                          className="status-action"
                          onClick={() => onDeactivate?.(scheme)}
                          disabled={isPending || isDiscarded}
                        >
                          <X size={16} />
                        </button>

                        {canDiscardDraft &&
                          scheme.status === 'Draft' && (
                            <button
                              title="Discard draft"
                              onClick={() =>
                                onDiscardDraft?.(scheme)
                              }
                              className="discard-action"
                            >
                              <Trash2 size={15} />
                            </button>
                          )}

                      </div>
                    </td>

                  </motion.tr>
                )
              })}

              {!rows.length && (
                <tr>
                  <td colSpan="8">
                    <div className="empty-state">
                      <Search size={25} />
                      <b>No schemes found</b>
                      <span>
                        Try changing your search filters.
                      </span>
                    </div>
                  </td>
                </tr>
              )}

            </tbody>

          </table>

          {loading && (
            <div className="empty-state">
              Loading schemes...
            </div>
          )}

        </div>

        {/* Table footer */}

        <div className="table-footer">

          <span>
            Showing {startRecord}–{endRecord} of {totalElements} schemes
          </span>

          <div className="pagination">

            <button
              disabled={currentPage <= 1 || loading}
              onClick={goToPreviousPage}
              title="Previous page"
            >
              <ChevronLeft size={16} />
            </button>

            <span>
              Page <b>{totalPages === 0 ? 0 : currentPage}</b> of {totalPages}
            </span>

            <button
              disabled={
                totalPages === 0 ||
                currentPage >= totalPages ||
                loading
              }
              onClick={goToNextPage}
              title="Next page"
            >
              <ChevronRight size={16} />
            </button>

          </div>

        </div>

      </div>

      {/* Information note */}

      <div className="info-note">
        <span>i</span>
        <p>
          <b>Note:</b> Only Active and approved Schemes are available
          for selection in dependent modules. Changes to an existing
          Scheme are applied after Checker approval.
        </p>
      </div>

    </section>
  )
}

function Layers3Icon() {
  return <span className="stack-icon">▱</span>
}

function UsersIcon() {
  return <span className="people-icon">♧</span>
}
