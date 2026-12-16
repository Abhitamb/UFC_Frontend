
import { useEffect, useState } from 'react'
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
  useNavigate,
  useParams
} from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Landmark, ShieldCheck } from 'lucide-react'

import AppShell from './components/AppShell'
import SchemeList from './components/SchemeList'
import SchemeForm from './components/SchemeForm'
import SchemeView from './components/SchemeView'
import Toast from './components/Toast'
import ConfirmDialog from './components/ConfirmDialog'
import ApprovalQueue from './components/ApprovalQueue'
import CheckerReview from './components/CheckerReview'
import CustomerList from './components/CustomerList'
import CustomerForm from './components/CustomerForm'
import CustomerView from './components/CustomerView'
import CustomerApprovalReview from './components/CustomerApprovalReview'
import LifecycleTrailModal from './components/LifecycleTrailModal'

import {
  login,
  getCurrentUser,
  getToken,
  clearToken
} from './services/api'

import {
  getSchemes,
  getSchemeById,
  getSchemeHistory,
  createSchemeDraft,
  submitSchemeDraft,
  submitSchemeModification,
  getPendingSchemeApprovals,
  approveSchemeRequest,
  rejectSchemeRequest
} from './services/schemeService'

import {
  getCustomers,
  getCustomerById,
  getCustomerHistory,
  createCustomerDraft,
  updateCustomerDraft,
  submitCustomerDraft,
  getPendingCustomerApprovals,
  approveCustomerRequest,
  rejectCustomerRequest,
  createCustomerSchemeMappingRequest,
  getPendingCustomerSchemeMappingApprovals,
  decideCustomerSchemeMappingApproval,
  getCustomerSchemeMappings
} from './services/customerService'


// const [mappingRequests, setMappingRequests] = useState([])

const SESSION_KEY = 'ufc-scheme-master-session-v1'

function mapBackendUser(user) {
  const roles = user?.roles || []
  const modules = user?.modules || []

  const role = roles.includes('CHECKER')
    ? 'CHECKER'
    : roles.includes('MAKER')
      ? 'MAKER'
      : null

  if (!role) {
    throw new Error(
      'Your account does not have a supported Maker or Checker role.'
    )
  }

  return {
    id: user.username,
    username: user.username,
    name: user.username,
    role,
    roles,
    modules
  }
}

function LoginPage({ onLogin }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async event => {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      await onLogin(username, password)
    } catch (err) {
      setError(err.message || 'Unable to sign in. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <div className="login-brand">
          <div className="login-brand-icon">
            <Landmark size={27} />
          </div>
          <div>
            <h1>UFC</h1>
            <p>Unified Fund Control</p>
          </div>
        </div>

        <div className="login-heading">
          <div className="login-shield">
            <ShieldCheck size={23} />
          </div>
          <h2>Welcome Back</h2>
          <p>Sign in to access your UFC workspace.</p>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          <label htmlFor="login-username">Username</label>
          <input
            id="login-username"
            type="text"
            value={username}
            onChange={event => setUsername(event.target.value)}
            placeholder="Enter your user ID"
            autoComplete="username"
            required
            disabled={loading}
          />

          <label htmlFor="login-password">Password</label>
          <div className="login-password-wrap">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={event => setPassword(event.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
              disabled={loading}
            />
            <button
              type="button"
              className="login-show-password"
              onClick={() => setShowPassword(value => !value)}
              disabled={loading}
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>

          {error && <div className="login-error">{error}</div>}

          <button
            type="submit"
            className="login-submit"
            disabled={loading}
          >
            {loading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>
      </section>
    </main>
  )
}

function mapSchemeApproval(item = {}, schemeDetails = {}) {
  const proposed =
    item.proposedValues ??
    item.newValues ??
    item.proposedScheme ??
    item.scheme ??
    schemeDetails

  const old =
    item.oldValues ??
    item.previousValues ??
    item.oldScheme ??
    {}

  const approvalId =
    item.approvalId ??
    item.requestId ??
    item.id ??
    item.schemeApprovalId

  const rawStatus = String(
    item.status ?? 'PENDING_APPROVAL'
  ).toUpperCase().replaceAll(' ', '_')

  return {
    ...item,
    id: String(approvalId ?? ''),
    approvalId: String(approvalId ?? ''),
    masterType: 'SCHEME',
    schemeId: String(
      item.schemeId ??
      proposed.id ??
      old.id ??
      ''
    ),
    schemeName:
      item.schemeName ??
      proposed.name ??
      proposed.schemeName ??
      item.name ??
      '',
    requestType:
      item.requestType ??
      item.actionType ??
      item.action ??
      'CREATE',
    makerId: item.makerId ?? item.createdBy ?? '',
    makerName:
      item.makerName ??
      item.makerUsername ??
      item.makerId ??
      item.createdBy ??
      '',
    status: ['PENDING', 'PENDING_APPROVAL'].includes(rawStatus)
      ? 'PENDING_APPROVAL'
      : rawStatus,
    oldValues: old,
    proposedValues: proposed,
    submittedAt:
      item.submittedAt ??
      item.makerAt ??
      item.createdAt ??
      item.requestDate ??
      ''
  }
}

function schemeValues(scheme = {}) {
  return {
    mode: scheme.mode ?? '',
    model: scheme.model ?? '',
    type: scheme.type ?? '',
    name: scheme.name ?? '',
    code: scheme.code ?? '',
    state: scheme.state ?? '',
    central: scheme.central ?? '',
    description: scheme.description ?? '',
    documents: scheme.documents ?? []
  }
}

function getSchemeAuditInfo(history = []) {
  const records = (Array.isArray(history) ? history : [])
    .map(item => ({
      ...item,
      actionType: String(
        item.actionType ?? item.ACTION_TYPE ?? ''
      ).toUpperCase(),
      actorId: item.actorId ?? item.ACTOR_ID ?? '',
      actionAt: item.actionAt ?? item.ACTION_AT ?? '',
      oldValue: item.oldValue ?? item.OLD_VALUE ?? {},
      newValue: item.newValue ?? item.NEW_VALUE ?? ''
    }))
    .map(item => {
      const parseValue = value => {
        if (!value) return {}
        if (typeof value === 'object') return value

        try {
          return JSON.parse(value)
        } catch {
          return {}
        }
      }

      return {
        ...item,
        oldValue: parseValue(item.oldValue),
        newValue: parseValue(item.newValue)
      }
    })
    .sort((a, b) =>
      new Date(a.actionAt || 0) - new Date(b.actionAt || 0)
    )

  const isApprovalEvent = item => {
    const oldStatus = String(
      item.oldValue?.status ?? ''
    ).toUpperCase()

    const newStatus = String(
      item.newValue?.status ?? ''
    ).toUpperCase()

    return (
      item.actionType.includes('APPROV') ||
      (
        ['PENDING', 'PENDING_APPROVAL'].includes(oldStatus) &&
        ['ACTIVE', 'APPROVED'].includes(newStatus)
      )
    )
  }

  const approvalRecord = [...records].reverse().find(isApprovalEvent)

  const creationRecord = records.find(item => {
    if (item.actionType !== 'CREATE' || isApprovalEvent(item)) {
      return false
    }

    const oldKeys = Object.keys(item.oldValue || {})
    const newStatus = String(
      item.newValue?.status ?? ''
    ).toUpperCase()

    return oldKeys.length === 0 ||
      ['PENDING', 'PENDING_APPROVAL'].includes(newStatus)
  })

  return {
    createdBy: creationRecord?.actorId || '',
    createdAt: creationRecord?.actionAt || '',
    approvedBy: approvalRecord?.actorId || '',
    approvedAt: approvalRecord?.actionAt || ''
  }
}

function normalizeHistoryResponse(response) {
  if (Array.isArray(response)) return response

  const possibleArrays = [
    response?.records,
    response?.content,
    response?.history,
    response?.data,
    response?.data?.records,
    response?.data?.content,
    response?.data?.history
  ]

  return possibleArrays.find(Array.isArray) || []
}

function AppContent() {
  const [mappingRequests, setMappingRequests] = useState([])
  const routerNavigate = useNavigate()

  const [currentUser, setCurrentUser] = useState(null)
  const [authReady, setAuthReady] = useState(false)

  const [schemes, setSchemes] = useState([])
  const [schemeRequests, setSchemeRequests] = useState([])
  const [schemeLoading, setSchemeLoading] = useState(false)

  // Server-side Scheme Master pagination metadata.
  const [schemePagination, setSchemePagination] = useState({
    totalElements: 0,
    page: 0,
    size: 10,
    totalPages: 0
  })

  const [requests, setRequests] = useState([])
  const [reviewing, setReviewing] = useState(null)
  const [customers, setCustomers] = useState([])
  const [screen, setScreenState] = useState('list')

  const [selected, setSelected] = useState(null)
  const [editing, setEditing] = useState(null)

  const [toast, setToast] = useState(null)
  const [dialog, setDialog] = useState(null)

  const [historyScheme, setHistoryScheme] = useState(null)
  const [historyCustomer, setHistoryCustomer] = useState(null)

  const [schemeHistoryRecords, setSchemeHistoryRecords] = useState([])
  const [schemeHistoryLoading, setSchemeHistoryLoading] = useState(false)
  const [schemeHistoryError, setSchemeHistoryError] = useState('')

  const [customerHistoryRecords, setCustomerHistoryRecords] = useState([])
  const [customerHistoryLoading, setCustomerHistoryLoading] = useState(false)
  const [customerHistoryError, setCustomerHistoryError] = useState('')

  // Prevent stale Customer History responses from updating a newer popup.
  const [customerHistoryRequestId, setCustomerHistoryRequestId] = useState(0)

  const setScreen = target => {
    setScreenState(target)

    if (target === 'list') {
      routerNavigate('/schemes')
    } else if (target === 'form') {
      routerNavigate(
        editing?.id
          ? `/schemes/${editing.id}/edit`
          : '/schemes/new'
      )
    } else if (target === 'view') {
      routerNavigate(
        selected?.id
          ? `/schemes/${selected.id}`
          : '/schemes'
      )
    } else if (target === 'queue') {
      routerNavigate('/checker/schemes')
    } else if (target === 'review') {
      routerNavigate(
        reviewing?.id
          ? `/checker/review/${reviewing.id}`
          : '/checker/schemes'
      )
    }
  }

  useEffect(() => {
    const token = getToken()

    if (!token) {
      setAuthReady(true)
      return
    }

    getCurrentUser(token)
      .then(user => {
        const session = mapBackendUser(user)

        setCurrentUser(session)
        localStorage.setItem(
          SESSION_KEY,
          JSON.stringify(session)
        )

        setScreenState(
          session.role === 'CHECKER' ? 'queue' : 'list'
        )
      })
      .catch(() => {
        clearToken()
        localStorage.removeItem(SESSION_KEY)
        setCurrentUser(null)
      })
      .finally(() => {
        setAuthReady(true)
      })
  }, [])

  const notify = (message, type = 'success') => {
    setToast({ message, type })
  }

  // --------------------------------------------------
  // REFRESH SCHEME DATA WITH SERVER-SIDE PAGINATION
  // --------------------------------------------------

  const refreshSchemeData = async (page = 0) => {
    if (!currentUser) return

    setSchemeLoading(true)

    try {
      if (currentUser.role === 'MAKER') {
        const schemeResponse = await getSchemes(page, 10)

        const schemeRows = Array.isArray(schemeResponse?.records)
          ? schemeResponse.records
          : Array.isArray(schemeResponse)
            ? schemeResponse
            : []

        setSchemes(schemeRows)

        setSchemePagination({
          totalElements: Number(
            schemeResponse?.totalElements ?? schemeRows.length
          ),
          page: Number(
            schemeResponse?.page ?? page
          ),
          size: Number(
            schemeResponse?.size ?? 10
          ),
          totalPages: Number(
            schemeResponse?.totalPages ??
            Math.ceil(
              Number(schemeResponse?.totalElements ?? schemeRows.length) / 10
            )
          )
        })

        setSchemeRequests([])
        return
      }

      if (currentUser.role === 'CHECKER') {
        const approvalRows = await getPendingSchemeApprovals()

        const enrichedApprovals = await Promise.all(
          approvalRows.map(async approval => {
            try {
              if (!approval.schemeId) {
                return mapSchemeApproval(approval)
              }

              const schemeDetails = await getSchemeById(
                approval.schemeId
              )

              return mapSchemeApproval(
                approval,
                schemeDetails
              )
            } catch (error) {
              console.error(
                `Unable to load scheme ${approval.schemeId}:`,
                error
              )

              return mapSchemeApproval(approval)
            }
          })
        )

        setSchemeRequests(
          enrichedApprovals.filter(item => item.id)
        )
      }
    } catch (error) {
      console.error('Scheme Master API Error:', error)

      notify(
        error.message || 'Unable to load Scheme Master data.',
        'error'
      )
    } finally {
      setSchemeLoading(false)
    }
  }

  const refreshCustomerData = async () => {
    if (!currentUser) return

    try {
      if (currentUser.role === 'MAKER') {
        const customerRows = await getCustomers()

      setCustomers(customerRows)
      setRequests([])
      setMappingRequests([])
      return
    }

    if (currentUser.role === 'CHECKER') {
      const [pendingRows, pendingMappings] = await Promise.all([
        getPendingCustomerApprovals(),
        getPendingCustomerSchemeMappingApprovals()
      ])

      const customerRequests = pendingRows.filter(item => item.id)

      const enrichedRequests = customerRequests.map(request => {
        const customerPk =
          request.customerInternalId ??
          request.customerRecordId ??
          request.customer?.internalId

        const associatedMappings = pendingMappings.filter(mapping =>
          String(mapping.customerPk) === String(customerPk) &&
          mapping.status === 'PENDING'
        )

        return {
          ...request,
          mappingApprovals: associatedMappings
        }
      })

      setRequests(enrichedRequests)
      setMappingRequests(pendingMappings)
    }
  } catch (error) {
    console.error('Customer Master API Error:', error)

      notify(
        error.message || 'Unable to load Customer Master data.',
        'error'
      )
    }
  }

  useEffect(() => {
    if (currentUser) {
      refreshSchemeData(0)
      refreshCustomerData()
    }
  }, [currentUser])

  useEffect(() => {
    if (!toast) return

    const id = setTimeout(() => setToast(null), 3800)

    return () => clearTimeout(id)
  }, [toast])

  const handleLogin = async (username, password) => {
    try {
      const response = await login(username, password)
      const session = mapBackendUser(response)

      localStorage.setItem(
        SESSION_KEY,
        JSON.stringify(session)
      )

      setCurrentUser(session)

      setScreenState(
        session.role === 'CHECKER' ? 'queue' : 'list'
      )

      setReviewing(null)

      routerNavigate(
        session.role === 'CHECKER'
          ? '/checker/schemes'
          : '/schemes',
        { replace: true }
      )
    } catch (error) {
      clearToken()
      throw error
    }
  }

  const closeCustomerHistory = () => {
    setCustomerHistoryRequestId(value => value + 1)
    setHistoryCustomer(null)
    setCustomerHistoryRecords([])
    setCustomerHistoryError('')
    setCustomerHistoryLoading(false)
  }

  const handleLogout = () => {
    clearToken()
    localStorage.removeItem(SESSION_KEY)

    setCurrentUser(null)
    setReviewing(null)
    setSelected(null)
    setEditing(null)
    setDialog(null)

    setHistoryScheme(null)
    setSchemeHistoryRecords([])
    setSchemeHistoryError('')
    setSchemeHistoryLoading(false)

    setSchemePagination({
      totalElements: 0,
      page: 0,
      size: 10,
      totalPages: 0
    })

    closeCustomerHistory()

    setScreenState('list')

    routerNavigate('/login', { replace: true })
  }

  const navigate = target => {
    if (!currentUser) return

    if (
      target === 'queue' &&
      currentUser.role !== 'CHECKER'
    ) {
      notify(
        'Only Checker users can access the approval queue.',
        'error'
      )
      return
    }

    if (
      ['form', 'view', 'list'].includes(target) &&
      currentUser.role !== 'MAKER'
    ) {
      notify(
        'This screen is not available for Checker users.',
        'error'
      )
      return
    }

    setScreen(target)
  }

  const add = () => {
    if (currentUser?.role !== 'MAKER') return

    setEditing(null)
    routerNavigate('/schemes/new')
  }

  const edit = scheme => {
    if (currentUser?.role !== 'MAKER') return

    const schemeId = scheme?.id ?? scheme?.schemeId

    if (!schemeId) {
      notify(
        'Scheme ID is missing. Unable to edit this Scheme.',
        'error'
      )
      return
    }

    setEditing(scheme)
    routerNavigate(`/schemes/${schemeId}/edit`)
  }

  const view = scheme => {
    if (currentUser?.role !== 'MAKER') return

    setSelected(scheme)
    routerNavigate(`/schemes/${scheme.id}`)
  }

  const getCreatedSchemeId = response => {
    return (
      response?.schemeId ??
      response?.scheme?.id ??
      response?.data?.schemeId ??
      response?.data?.scheme?.id ??
      response?.id ??
      response?.data?.id ??
      response?.data?.data?.schemeId ??
      response?.data?.data?.id
    )
  }

  const save = async (data, targetScheme = editing) => {
    if (currentUser?.role !== 'MAKER') return

    try {
      await createSchemeDraft(data)

      await refreshSchemeData(0)

      setEditing(null)
      routerNavigate('/schemes')

      notify(
        targetScheme
          ? 'New Scheme Draft created successfully. Existing Draft remains unchanged.'
          : 'Scheme Draft saved successfully.',
        'success'
      )
    } catch (error) {
      notify(
        error.message || 'Unable to save Scheme Draft.',
        'error'
      )
    }
  }

  const submit = async (data, targetScheme = editing) => {
    if (currentUser?.role !== 'MAKER') return

    try {
      let response

      if (targetScheme) {
        const schemeId =
          targetScheme.id ?? targetScheme.schemeId

        if (!schemeId) {
          throw new Error('Scheme ID is missing.')
        }

        response = await submitSchemeDraft(
          schemeId,
          data
        )
      } else {
        const created = await createSchemeDraft(data)
        const schemeId = getCreatedSchemeId(created)

        if (!schemeId) {
          throw new Error(
            'Scheme created, but Scheme ID was not returned.'
          )
        }

        response = await submitSchemeDraft(
          schemeId,
          data
        )
      }

      await refreshSchemeData(0)

      setEditing(null)
      routerNavigate('/schemes')

      notify(
        `Scheme submitted successfully. Approval ID: ${response?.approvalId ?? 'Created'}`,
        'success'
      )
    } catch (error) {
      notify(
        error.message || 'Unable to submit Scheme for approval.',
        'error'
      )
    }
  }

  const handleDecision = async decision => {
    if (currentUser?.role !== 'CHECKER') return

    if (
      !['APPROVED', 'REJECTED'].includes(decision.decision)
    ) {
      notify(
        'Only Approve and Reject decisions are allowed.',
        'error'
      )
      return
    }

    const request = schemeRequests.find(
      item => item.id === String(decision.requestId)
    )

    if (!request || request.status !== 'PENDING_APPROVAL') {
      notify('This request is no longer pending.', 'error')

      setReviewing(null)
      routerNavigate('/checker/schemes')
      return
    }

    if (
      request.makerId &&
      request.makerId === decision.checkerId
    ) {
      notify(
        'Maker cannot approve their own request.',
        'error'
      )
      return
    }

    try {
      if (decision.decision === 'APPROVED') {
        await approveSchemeRequest(
          request.approvalId || request.id,
          decision.remarks || ''
        )
      } else {
        if (!decision.remarks?.trim()) {
          notify(
            'Remarks are required to reject a Scheme request.',
            'error'
          )
          return
        }

        await rejectSchemeRequest(
          request.approvalId || request.id,
          decision.remarks.trim()
        )
      }

      setReviewing(null)

      await refreshSchemeData(0)

      routerNavigate('/checker/schemes')

      notify(
        decision.decision === 'APPROVED'
          ? 'Scheme request approved.'
          : 'Scheme request rejected.',
        'success'
      )
    } catch (error) {
      notify(
        error.message || 'Unable to process Scheme approval.',
        'error'
      )
    }
  }

  const saveCustomer = async (
    data,
    targetCustomer = null,
    existingCustomer = null
  ) => {
    if (currentUser?.role !== 'MAKER') return

    try {
      if (existingCustomer && !targetCustomer) {
        throw new Error(
          'Adding a Scheme mapping to an existing Customer is not exposed by the current Customer API. No local-only request was created.'
        )
      }

      if (targetCustomer) {
        await updateCustomerDraft(
          targetCustomer.internalId ?? targetCustomer.id,
          data
        )
      } else {
        await createCustomerDraft(data)
      }

      await refreshCustomerData()

      routerNavigate('/customers')

      notify('Customer Draft saved successfully.')
    } catch (error) {
      notify(
        error.message || 'Unable to save Customer Draft.',
        'error'
      )
    }
  }

  const submitCustomer = async (
    data,
    targetCustomer = null,
    existingCustomer = null
  ) => {
    if (currentUser?.role !== 'MAKER') return

    try {
      if (existingCustomer && !targetCustomer) {
        throw new Error(
        'Adding mappings to an existing Customer requires the backend mapping modification workflow.'
      )
    }

    let customerPk =
      targetCustomer?.internalId ??
      targetCustomer?.id

    if (targetCustomer) {
      await updateCustomerDraft(customerPk, data)
    } else {
      const created = await createCustomerDraft(data)

      customerPk =
        created?.internalId ??
        created?.id ??
        created?.data?.internalId
    }

    if (!customerPk) {
      throw new Error(
        'Customer Draft was created, but its internal ID was not returned.'
      )
    }

    // First submit the Customer.
    const submission = await submitCustomerDraft(customerPk)

    const submittedCustomerPk =
      submission?.customerInternalId ??
      customerPk

    if (!submittedCustomerPk) {
      throw new Error(
        'Customer was submitted, but its internal ID is unavailable.'
      )
    }

    // Then create one mapping request per selected Scheme.
    const selectedMappings = Array.isArray(data.mappings)
      ? data.mappings
      : []

    const mappingResults = await Promise.allSettled(
      selectedMappings.map(mapping =>
        createCustomerSchemeMappingRequest({
          customerPk: submittedCustomerPk,
          schemeId: mapping.schemeId,
          effectiveFrom: mapping.effectiveFrom,
          effectiveTo: mapping.effectiveTo || null,
          requestReason:
            'Initial Customer-Scheme mapping request'
        })
      )
    )

    const failedMappings = mappingResults.filter(
      result => result.status === 'rejected'
    )

    await refreshCustomerData()

    routerNavigate('/customers')

    if (failedMappings.length > 0) {
      notify(
        `Customer submitted successfully, but ${failedMappings.length} of ${selectedMappings.length} Scheme mapping requests failed. Please verify the pending mappings before retrying.`,
        'error'
      )
      return
    }

    notify(
      `Customer submitted successfully. ${selectedMappings.length} Scheme mapping request(s) submitted for Checker approval.`,
      'success'
    )
  } catch (error) {
    await refreshCustomerData()

      notify(
        error.message || 'Unable to submit Customer request.',
        'error'
      )
    }
  }

  function formatHistoryDate(value) {
    if (!value) return 'Date unavailable'

    const date = new Date(value)

    if (Number.isNaN(date.getTime())) {
      return value
    }

    return date.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    })
  }

  const showCustomerHistory = async customer => {
    const customerId =
      customer?.internalId ?? customer?.id

    if (!customerId) {
      notify(
        'Customer internal ID is missing. Unable to load history.',
        'error'
      )
      return
    }

    const requestId = customerHistoryRequestId + 1
    setCustomerHistoryRequestId(requestId)

    setHistoryCustomer(customer)
    setCustomerHistoryRecords([])
    setCustomerHistoryError('')
    setCustomerHistoryLoading(true)

    try {
      const response = await getCustomerHistory(customerId)

      // Ignore an outdated API response.
      if (requestId !== customerHistoryRequestId + 1) return

      setCustomerHistoryRecords(
        normalizeHistoryResponse(response)
      )
    } catch (error) {
      if (requestId !== customerHistoryRequestId + 1) return

      console.error('Customer History API Error:', error)

      setCustomerHistoryError(
        error.message || 'Unable to load Customer History.'
      )
    } finally {
      if (requestId === customerHistoryRequestId + 1) {
        setCustomerHistoryLoading(false)
      }
    }
  }

  const handleCustomerDecision = async decision => {
    if (currentUser?.role !== 'CHECKER') return

    if (!['APPROVED', 'REJECTED'].includes(decision.decision)) {
      notify('Only Approve and Reject decisions are allowed.', 'error')
      return
    }

    const request = requests.find(
    item => String(item.id) === String(decision.requestId)
  )

    if (!request || request.status !== 'PENDING_APPROVAL') {
    notify('This Customer request is no longer pending.', 'error')

    setReviewing(null)
    routerNavigate('/checker/customers')
    return
  }

    if (
      request.makerId &&
      request.makerId === decision.checkerId
    ) {
    notify('Maker cannot approve their own request.', 'error')
    return
  }

    const remarks = decision.remarks?.trim()

    if (!remarks) {
      notify('Remarks are mandatory for both Approve and Reject.', 'error')
      return
    }

    const mappingApprovals = Array.isArray(request.mappingApprovals)
      ? request.mappingApprovals
      : []

    const customerApprovalId =
      request.approvalId ??
      request.requestId ??
      request.id

    const mappingDecision =
      decision.decision === 'APPROVED'
        ? 'APPROVE'
        : 'REJECT'

    try {
    // 1. Process the Customer approval first.
    if (decision.decision === 'APPROVED') {
      await approveCustomerRequest(customerApprovalId, remarks)
    } else {
      await rejectCustomerRequest(customerApprovalId, remarks)
    }

    // 2. Process every associated pending mapping approval.
    const mappingResults = await Promise.allSettled(
      mappingApprovals.map(mapping =>
        decideCustomerSchemeMappingApproval({
          approvalPk: mapping.approvalPk,
          decision: mappingDecision,
          checkerRemarks: remarks
        })
      )
    )

    const failedMappings = mappingResults.filter(
      result => result.status === 'rejected'
    )

    setReviewing(null)

    await refreshCustomerData()

    routerNavigate('/checker/customers')

    if (failedMappings.length > 0) {
      notify(
        `Customer ${decision.decision.toLowerCase()} successfully, but ${failedMappings.length} mapping decision(s) failed. Please check the remaining mapping approvals.`,
        'error'
      )
      return
    }

    notify(
      decision.decision === 'APPROVED'
        ? 'Customer and associated Scheme mappings approved successfully.'
        : 'Customer and associated Scheme mappings rejected successfully.',
      'success'
    )
  } catch (error) {
    await refreshCustomerData()

    notify(
      error.message ||
      'Unable to process the Customer and Scheme mapping approvals.',
      'error'
    )
    }
  }

  const askDeactivate = scheme => {
    notify(
      'Scheme activation/deactivation is not available in the current backend API.',
      'error'
    )
  }

  const askDiscardDraft = scheme => {
    notify(
      'Discard Draft is not available in the current backend API.',
      'error'
    )
  }

  const confirmStatus = () => {
    if (!dialog || !currentUser) return

    const { scheme, action } = dialog

    if (action === 'discard') {
      const now = new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      })

      setSchemes(list =>
        list.map(item =>
          item.id === scheme.id && item.status === 'Draft'
            ? {
              ...item,
              status: 'Discarded',
              discardedBy: currentUser.name,
              discardedAt: now,
              history: [
                ...(item.history || []),
                {
                  action: 'Draft discarded',
                  by: currentUser.name,
                  date: now,
                  note: 'Draft discarded by Maker; retained for audit history'
                }
              ]
            }
            : item
        )
      )

      setDialog(null)

      notify(
        'Draft discarded. It is retained as Discarded for audit history.',
        'success'
      )
      return
    }

    const now = new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    })

    const status = 'Pending Approval'

    setSchemes(list =>
      list.map(item =>
        item.id === scheme.id
          ? {
            ...item,
            status,
            history: [
              ...(item.history || []),
              {
                action:
                  action === 'deactivate'
                    ? 'Deactivation requested'
                    : 'Activation requested',
                by: currentUser.name,
                date: now,
                note: 'Awaiting Checker approval'
              }
            ]
          }
          : item
      )
    )

    setDialog(null)

    notify(
      `${action === 'deactivate' ? 'Deactivation' : 'Activation'} request submitted for Checker approval.`,
      'info'
    )
  }

  const showHistory = async scheme => {
    if (!scheme?.id) {
      notify(
        'Scheme ID is missing. Unable to load history.',
        'error'
      )
      return
    }

    setHistoryScheme(scheme)
    setSchemeHistoryRecords([])
    setSchemeHistoryError('')
    setSchemeHistoryLoading(true)

    try {
      const history = await getSchemeHistory(scheme.id)

      setSchemeHistoryRecords(
        Array.isArray(history) ? history : []
      )
    } catch (error) {
      console.error('Scheme History API Error:', error)

      setSchemeHistoryError(
        error.message || 'Unable to load Scheme History.'
      )
    } finally {
      setSchemeHistoryLoading(false)
    }
  }

  if (!authReady) {
    return (
      <div className="login-page">
        <div className="login-card">
          <h2>UFC</h2>
          <p>Verifying your session...</p>
        </div>
      </div>
    )
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={
          currentUser
            ? (
              <Navigate
                to={
                  currentUser.role === 'CHECKER'
                    ? '/checker/schemes'
                    : '/schemes'
                }
                replace
              />
            )
            : <LoginPage onLogin={handleLogin} />
        }
      />

      <Route element={<RouteGuard currentUser={currentUser} />}>
        <Route
          element={
            <AppShell
              currentUser={currentUser}
              onLogout={handleLogout}
              overlays={
                <>
                  {/* Scheme History Popup */}
                  <AnimatePresence>
                    {historyScheme && (
                      <motion.div
                        className="modal-backdrop"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onMouseDown={() => {
                          setHistoryScheme(null)
                          setSchemeHistoryRecords([])
                          setSchemeHistoryError('')
                        }}
                      >
                        <motion.div
                          className="history-modal"
                          initial={{
                            opacity: 0,
                            y: 16,
                            scale: 0.98
                          }}
                          animate={{
                            opacity: 1,
                            y: 0,
                            scale: 1
                          }}
                          exit={{
                            opacity: 0,
                            y: 10
                          }}
                          onMouseDown={event =>
                            event.stopPropagation()
                          }
                        >
                          <div className="modal-header">
                            <div>
                              <div className="eyebrow">
                                AUDIT TRAIL
                              </div>
                              <h2>Scheme History</h2>
                              <p>
                                {historyScheme.name} · {historyScheme.code}
                              </p>
                            </div>

                            <button
                              className="icon-btn"
                              onClick={() => {
                                setHistoryScheme(null)
                                setSchemeHistoryRecords([])
                                setSchemeHistoryError('')
                              }}
                            >
                              ×
                            </button>
                          </div>

                          <div className="history-timeline">
                            {schemeHistoryLoading ? (
                              <div className="page-loading-note">
                                Loading Scheme History...
                              </div>
                            ) : schemeHistoryError ? (
                              <div className="login-error">
                                {schemeHistoryError}
                              </div>
                            ) : schemeHistoryRecords.length === 0 ? (
                              <div className="empty-state">
                                <p>
                                  No history records found for this scheme.
                                </p>
                              </div>
                            ) : (
                              schemeHistoryRecords.map((item, index) => {
                                const oldValue = item.oldValue || {}
                                const newValue = item.newValue || {}

                                const fields = [
                                  ...new Set([
                                    ...Object.keys(oldValue),
                                    ...Object.keys(newValue)
                                  ])
                                ]

                                const changedFields = fields.filter(
                                  field =>
                                    JSON.stringify(oldValue[field]) !==
                                    JSON.stringify(newValue[field])
                                )

                                return (
                                  <div
                                    className="timeline-item"
                                    key={`${item.referenceNo}-${index}`}
                                  >
                                    <div className="timeline-icon">
                                      ◷
                                    </div>

                                    <div className="timeline-content">
                                      <b>
                                        {(item.actionType || 'ACTION')
                                          .replaceAll('_', ' ')}
                                      </b>

                                      <p>
                                        Reference: {item.referenceNo || '-'}
                                      </p>

                                      <small>
                                        Performed by: {item.actorId || 'Unknown'}
                                      </small>

                                      <br />

                                      <small>
                                        {formatHistoryDate(item.actionAt)}
                                      </small>

                                      {changedFields.length > 0 && (
                                        <div className="history-change-details">
                                          <p><b>Changes</b></p>

                                          {changedFields.map(field => (
                                            <div
                                              className="history-change-row"
                                              key={field}
                                            >
                                              <span className="history-field-name">
                                                {field}
                                              </span>

                                              <div>
                                                <small>
                                                  Previous: {
                                                    oldValue[field] == null
                                                      ? '-'
                                                      : String(oldValue[field])
                                                  }
                                                </small>

                                                <br />

                                                <small>
                                                  Updated: {
                                                    newValue[field] == null
                                                      ? '-'
                                                      : String(newValue[field])
                                                  }
                                                </small>
                                              </div>
                                            </div>
                                          ))}
                                        </div>
                                      )}

                                      {item.remarks && (
                                        <div className="history-remarks">
                                          <b>Remarks:</b> {item.remarks}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                )
                              })
                            )}
                          </div>

                          <div className="dialog-actions">
                            <button
                              className="btn btn-outline"
                              onClick={() => {
                                setHistoryScheme(null)
                                setSchemeHistoryRecords([])
                                setSchemeHistoryError('')
                              }}
                            >
                              Close
                            </button>
                          </div>
                        </motion.div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Customer History and Lifecycle Popup */}
                  <LifecycleTrailModal
                    open={Boolean(historyCustomer)}
                    onClose={closeCustomerHistory}
                    type="CUSTOMER"
                    record={historyCustomer}
                    requests={requests}
                    history={customerHistoryRecords}
                    loading={customerHistoryLoading}
                    error={customerHistoryError}
                  />

                  <ConfirmDialog
                    open={Boolean(dialog)}
                    title={
                      dialog?.action === 'discard'
                        ? 'Discard Scheme Draft?'
                        : dialog?.action === 'deactivate'
                          ? 'Request Scheme Deactivation'
                          : 'Request Scheme Activation'
                    }
                    message={
                      dialog?.action === 'discard'
                        ? `Are you sure you want to discard the draft for ${dialog?.scheme?.name}? It will no longer be editable or available for submission. The record will be retained as Discarded for audit history.`
                        : dialog?.action === 'deactivate'
                          ? `Submit a deactivation request for ${dialog?.scheme?.name}? The change will require Checker approval. Resolve dependent items before deactivation.`
                          : `Submit an activation request for ${dialog?.scheme?.name}? The change will require Checker approval.`
                    }
                    confirmText={
                      dialog?.action === 'discard'
                        ? 'Discard Draft'
                        : 'Submit Request'
                    }
                    onCancel={() => setDialog(null)}
                    onConfirm={confirmStatus}
                    danger={
                      dialog?.action === 'deactivate' ||
                      dialog?.action === 'discard'
                    }
                  />

                  <Toast
                    toast={toast}
                    onClose={() => setToast(null)}
                  />
                </>
              }
            />
          }
        >
          <Route
            path="/"
            element={
              <Navigate
                to={
                  currentUser?.role === 'CHECKER'
                    ? '/checker/schemes'
                    : '/schemes'
                }
                replace
              />
            }
          />

          <Route
            path="/dashboard"
            element={
              <Navigate
                to={
                  currentUser?.role === 'CHECKER'
                    ? '/checker/schemes'
                    : '/schemes'
                }
                replace
              />
            }
          />

          {/* Maker Scheme Master */}
          <Route
            path="/schemes"
            element={
              currentUser?.role === 'MAKER'
                ? (
                    <SchemeList
                      schemes={schemes}
                    pagination={schemePagination}
                    loading={schemeLoading}
                    onPageChange={refreshSchemeData}
                      onAdd={add}
                      onView={view}
                      onEdit={edit}
                      onHistory={showHistory}
                      onDeactivate={askDeactivate}
                      onDiscardDraft={askDiscardDraft}
                      canDiscardDraft
                  />
                )
                : <Navigate to="/checker/schemes" replace />
            }
          />

          <Route
            path="/schemes/new"
            element={
              currentUser?.role === 'MAKER'
                ? (
                  <SchemeForm
                    initial={null}
                    schemes={schemes}
                    onCancel={() => setScreen('list')}
                    onSave={save}
                    onSubmit={submit}
                    notify={notify}
                  />
                )
                : <Navigate to="/checker/schemes" replace />
            }
          />

          <Route
            path="/schemes/:id/edit"
            element={
              <SchemeEditRoute
                schemes={schemes}
                currentUser={currentUser}
                onCancel={() => setScreen('list')}
                onSave={save}
                onSubmit={submit}
                notify={notify}
              />
            }
          />

          <Route
            path="/schemes/:id"
            element={
              <SchemeViewRoute
                schemes={schemes}
                currentUser={currentUser}
                onBack={() => setScreen('list')}
                onEdit={edit}
                onHistory={showHistory}
              />
            }
          />

          {/* Maker Customer Master */}
          <Route
            path="/customers"
            element={
              currentUser?.role === 'MAKER'
                ? (
                  <CustomerList
                    customers={customers}
                    schemes={schemes}
                    requests={requests}
                    onAdd={() => routerNavigate('/customers/new')}
                    onView={customer =>
                      routerNavigate(`/customers/${customer.id}`)
                    }
                    onEdit={customer =>
                      routerNavigate(`/customers/${customer.id}/edit`)
                    }
                    onHistory={showCustomerHistory}
                  />
                )
                : <Navigate to="/checker/schemes" replace />
            }
          />

          <Route
            path="/customers/new"
            element={
              currentUser?.role === 'MAKER'
                ? (
                  <CustomerForm
                    customers={customers}
                    schemes={schemes}
                    requests={requests}
                    onCancel={() => routerNavigate('/customers')}
                    onSave={saveCustomer}
                    onSubmit={submitCustomer}
                    notify={notify}
                  />
                )
                : <Navigate to="/checker/schemes" replace />
            }
          />

          <Route
            path="/customers/:id/edit"
            element={
              <CustomerEditRoute
                customers={customers}
                schemes={schemes}
                requests={requests}
                currentUser={currentUser}
                onCancel={() => routerNavigate('/customers')}
                onSave={saveCustomer}
                onSubmit={submitCustomer}
                notify={notify}
              />
            }
          />

          <Route
            path="/customers/:id"
            element={
              <CustomerViewRoute
                customers={customers}
                currentUser={currentUser}
                onBack={() => routerNavigate('/customers')}
                onEdit={customer =>
                  routerNavigate(`/customers/${customer.id}/edit`)
                }
                onHistory={showCustomerHistory}
              />
            }
          />

          {/* Customer Checker Review */}
          <Route
            path="/checker/customer-review/:requestId"
            element={
              <CustomerApprovalReviewRoute
                requests={requests}
                currentUser={currentUser}
                onBack={() => routerNavigate('/checker/customers')}
                onDecision={handleCustomerDecision}
              />
            }
          />

          {/* Legacy Checker Queue URL */}
          <Route
            path="/checker/queue"
            element={
              <Navigate
                to={
                  currentUser?.role === 'CHECKER'
                    ? '/checker/schemes'
                    : '/schemes'
                }
                replace
              />
            }
          />

          {/* Scheme Approval Queue */}
          <Route
            path="/checker/schemes"
            element={
              currentUser?.role === 'CHECKER'
                ? (
                  <ApprovalQueue
                    requests={schemeRequests}
                    masterType="SCHEME"
                    onReview={request => {
                      setReviewing(request)
                      routerNavigate(
                        `/checker/review/${request.id}`
                      )
                    }}
                  />
                )
                : <Navigate to="/schemes" replace />
            }
          />

          {/* Customer Approval Queue */}
          <Route
            path="/checker/customers"
            element={
              currentUser?.role === 'CHECKER'
                ? (
                  <ApprovalQueue
                    requests={requests}
                    masterType="CUSTOMER"
                    onReview={request => {
                      setReviewing(request)
                      routerNavigate(
                        `/checker/customer-review/${request.id}`
                      )
                    }}
                  />
                )
                : <Navigate to="/schemes" replace />
            }
          />

          <Route
            path="/checker/review/:requestId"
            element={
              <CheckerReviewRoute
                requests={schemeRequests}
                currentUser={currentUser}
                onBack={() => routerNavigate('/checker/schemes')}
                onDecision={handleDecision}
              />
            }
          />

          <Route
            path="*"
            element={<Navigate to="/" replace />}
          />
        </Route>
      </Route>
    </Routes>
  )
}

function RouteGuard({ currentUser }) {
  return currentUser
    ? <Outlet />
    : <Navigate to="/login" replace />
}

function SchemeEditRoute({
  schemes = [],
  currentUser,
  onCancel,
  onSave,
  onSubmit,
  notify
}) {
  const { id } = useParams()

  const scheme = schemes.find(item =>
    String(item.id ?? item.schemeId) === String(id)
  )

  if (currentUser?.role !== 'MAKER') {
    return <Navigate to="/checker/schemes" replace />
  }

  if (!scheme) {
    return (
      <div className="page-loading-note">
        <p>
          Scheme not found. Please return to Scheme Master.
        </p>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={onCancel}
        >
          Back to Scheme Master
        </button>
      </div>
    )
  }

  return (
    <SchemeForm
      key={scheme.id ?? scheme.schemeId}
      initial={scheme}
      schemes={schemes}
      onCancel={onCancel}
      onSave={data => onSave(data, scheme)}
      onSubmit={data => onSubmit(data, scheme)}
      notify={notify}
    />
  )
}

function SchemeViewRoute({
  schemes,
  currentUser,
  onBack,
  onEdit,
  onHistory
}) {
  const { id } = useParams()

  const scheme = schemes.find(item =>
    String(item.id ?? item.schemeId) === String(id)
  )

  const [auditInfo, setAuditInfo] = useState({
    createdBy: '',
    createdAt: '',
    approvedBy: '',
    approvedAt: ''
  })

  const [auditLoading, setAuditLoading] = useState(true)

  useEffect(() => {
    let isCurrent = true

    const loadAuditInformation = async () => {
      if (!id || currentUser?.role !== 'MAKER') {
        setAuditLoading(false)
        return
      }

      setAuditLoading(true)

      try {
        const history = await getSchemeHistory(id)

        if (isCurrent) {
          setAuditInfo(getSchemeAuditInfo(history))
        }
      } catch (error) {
        console.error(
          'Unable to load Scheme audit information:',
          error
        )

        if (isCurrent) {
          setAuditInfo({
            createdBy: '',
            createdAt: '',
            approvedBy: '',
            approvedAt: ''
          })
        }
      } finally {
        if (isCurrent) {
          setAuditLoading(false)
        }
      }
    }

    loadAuditInformation()

    return () => {
      isCurrent = false
    }
  }, [id, currentUser?.role])

  if (currentUser?.role !== 'MAKER') {
    return <Navigate to="/checker/schemes" replace />
  }

  if (!scheme) {
    return <Navigate to="/schemes" replace />
  }

  return (
    <SchemeView
      scheme={{ ...scheme, ...auditInfo }}
      auditLoading={auditLoading}
      onBack={onBack}
      onEdit={onEdit}
      onHistory={onHistory}
    />
  )
}

function CustomerEditRoute({
  customers,
  schemes,
  requests,
  currentUser,
  onCancel,
  onSave,
  onSubmit,
  notify
}) {
  const { id } = useParams()

  const customer = customers.find(item =>
    String(item.id) === String(id)
  )

  if (currentUser?.role !== 'MAKER') {
    return <Navigate to="/checker/schemes" replace />
  }

  if (!customer) {
    return <Navigate to="/customers" replace />
  }

  return (
    <CustomerForm
      key={customer.id}
      initial={customer}
      customers={customers}
      schemes={schemes}
      requests={requests}
      onCancel={onCancel}
      onSave={data => onSave(data, customer)}
      onSubmit={data => onSubmit(data, customer)}
      notify={notify}
    />
  )
}




function CustomerViewRoute({
  customers,
  currentUser,
  onBack,
  onEdit,
  onHistory
}) {
  const { id } = useParams()

  const customer = customers.find(item =>
    String(item.id) === String(id)
  )

  const [mappings, setMappings] = useState([])
  const [mappingsLoading, setMappingsLoading] = useState(false)
  const [mappingsError, setMappingsError] = useState('')

  useEffect(() => {
    let isCurrent = true

    const loadCustomerMappings = async () => {
      if (!customer || currentUser?.role !== 'MAKER') {
        setMappings([])
        setMappingsLoading(false)
        return
      }

      setMappings([])
      setMappingsError('')
      setMappingsLoading(true)

      try {
        console.log('Maker Customer List Record:', customer)
        console.log('Customer Route ID:', id)

        // Fetch complete Customer details from backend.
        const customerDetails = await getCustomerById(id)

        if (!isCurrent) return

        console.log('Customer Details API Response:', customerDetails)

        // Resolve actual backend Customer Primary Key.
        const customerPk =
          customerDetails?.customerPk ??
          customerDetails?.internalId ??
          customerDetails?.id ??
          customer?.customerPk ??
          customer?.internalId ??
          customer?.id

        console.log('Resolved Backend Customer PK:', customerPk)

        if (customerPk == null || customerPk === '') {
          throw new Error(
            'Customer Primary Key is missing. Unable to load Scheme mappings.'
          )
        }

        // Fetch approved Customer-Scheme mappings.
        const response = await getCustomerSchemeMappings(customerPk)

        if (!isCurrent) return

        console.log('Customer Scheme Mapping API Response:', response)

        let rows = []

        if (Array.isArray(response)) {
          rows = response
        } else if (Array.isArray(response?.records)) {
          rows = response.records
        } else if (Array.isArray(response?.mappings)) {
          rows = response.mappings
        } else if (Array.isArray(response?.content)) {
          rows = response.content
        } else if (Array.isArray(response?.data)) {
          rows = response.data
        }

        const normalizedMappings = rows.map(mapping => ({
          ...mapping,

          id: mapping.mappingPk ?? mapping.id,

          schemeId:
            mapping.schemeId ??
            mapping.schemePk ??
            '',

          schemeName:
            mapping.schemeName ??
            mapping.name ??
            '',

          effectiveFrom: mapping.effectiveFrom ?? '',
          effectiveTo: mapping.effectiveTo ?? '',

          status: String(
            mapping.status ?? 'ACTIVE'
          ).trim().toUpperCase()
        }))

        console.log('Normalized Maker Mappings:', normalizedMappings)

        setMappings(normalizedMappings)

      } catch (error) {
        console.error(
          'Maker Customer Mapping Loading Error:',
          error
        )

        if (isCurrent) {
          setMappingsError(
            error.message || 'Unable to load mapped Schemes.'
          )
        }
      } finally {
        if (isCurrent) {
          setMappingsLoading(false)
        }
      }
    }

    loadCustomerMappings()

    return () => {
      isCurrent = false
    }
  }, [
    id,
    currentUser?.role,
    customer?.id,
    customer?.customerPk,
    customer?.internalId
  ])

  if (currentUser?.role !== 'MAKER') {
    return <Navigate to="/checker/schemes" replace />
  }

  if (!customer) {
    return <Navigate to="/customers" replace />
  }

  return (
    <CustomerView
      customer={{
        ...customer,
        mappings
      }}
      mappingsLoading={mappingsLoading}
      mappingsError={mappingsError}
      onBack={onBack}
      onEdit={() => onEdit(customer)}
      onHistory={onHistory}
    />
  )
}




function CustomerApprovalReviewRoute({
  requests,
  currentUser,
  onBack,
  onDecision
}) {
  const { requestId } = useParams()

  const request = requests.find(
    item =>
      String(item.id) === String(requestId) &&
      item.masterType === 'CUSTOMER'
  )

  if (currentUser?.role !== 'CHECKER') {
    return <Navigate to="/schemes" replace />
  }

  if (!request) {
    return <Navigate to="/checker/customers" replace />
  }

  return (
    <CustomerApprovalReview
      request={request}
      currentUser={currentUser}
      onBack={onBack}
      onDecision={onDecision}
    />
  )
}

function CheckerReviewRoute({
  requests,
  currentUser,
  onBack,
  onDecision
}) {
  const { requestId } = useParams()

  const request = requests.find(
    item => item.id === requestId
  )

  if (currentUser?.role !== 'CHECKER') {
    return <Navigate to="/schemes" replace />
  }

  if (!request) {
    return <Navigate to="/checker/schemes" replace />
  }

  return (
    <CheckerReview
      request={request}
      currentUser={currentUser}
      onBack={onBack}
      onDecision={onDecision}
    />
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  )
}