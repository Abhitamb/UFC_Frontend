
import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate, Outlet, useNavigate, useParams } from 'react-router-dom'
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
import { demoCustomers } from './data/demoCustomers'
import { login, getCurrentUser, getToken, clearToken } from './services/api'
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

// import { getSchemeHistory } from './services/schemeService'

const CUSTOMER_STORAGE_KEY = 'ufc-customer-master-demo-v1'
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
    throw new Error('Your account does not have a supported Maker or Checker role.')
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

          <button type="submit" className="login-submit" disabled={loading}>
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
    mode: scheme.mode ?? '', model: scheme.model ?? '', type: scheme.type ?? '',
    name: scheme.name ?? '', code: scheme.code ?? '', state: scheme.state ?? '',
    central: scheme.central ?? '', description: scheme.description ?? '',
    documents: scheme.documents ?? []
  }
}


function getSchemeAuditInfo(history = []) {
  const records = (Array.isArray(history) ? history : [])
    .map(item => ({
      ...item,
      actionType: String(item.actionType ?? item.ACTION_TYPE ?? '').toUpperCase(),
      actorId: item.actorId ?? item.ACTOR_ID ?? '',
      actionAt: item.actionAt ?? item.ACTION_AT ?? '',
      oldValue: item.oldValue ?? item.OLD_VALUE ?? {},
      newValue: item.newValue ?? item.NEW_VALUE ?? ''
    }))
    .map(item => {
      const parseValue = value => {
        if (!value) return {}
        if (typeof value === 'object') return value
        try { return JSON.parse(value) } catch { return {} }
      }
      return {
        ...item,
        oldValue: parseValue(item.oldValue),
        newValue: parseValue(item.newValue)
      }
    })
    .sort((a, b) => new Date(a.actionAt || 0) - new Date(b.actionAt || 0))

  const isApprovalEvent = item => {
    const oldStatus = String(item.oldValue?.status ?? '').toUpperCase()
    const newStatus = String(item.newValue?.status ?? '').toUpperCase()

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
    if (item.actionType !== 'CREATE' || isApprovalEvent(item)) return false

    const oldKeys = Object.keys(item.oldValue || {})
    const newStatus = String(item.newValue?.status ?? '').toUpperCase()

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

function AppContent() {
  const routerNavigate = useNavigate()
  const [currentUser, setCurrentUser] = useState(null)
  const [authReady, setAuthReady] = useState(false)

  const [schemes, setSchemes] = useState([])
  const [schemeRequests, setSchemeRequests] = useState([])
  const [schemeLoading, setSchemeLoading] = useState(false)

  // Customer requests remain local until Customer Master backend integration.
  const [requests, setRequests] = useState(() => {
    try {
      const stored = localStorage.getItem('ufc-scheme-master-requests-v1')
      return stored ? JSON.parse(stored).filter(item => item.masterType === 'CUSTOMER') : []
    } catch {
      return []
    }
  })

  const [reviewing, setReviewing] = useState(null)
  const [customers, setCustomers] = useState(() => {
    try {
      const stored = localStorage.getItem(CUSTOMER_STORAGE_KEY)
      return stored ? JSON.parse(stored) : demoCustomers
    } catch { return demoCustomers }
  })
  const [screen, setScreenState] = useState('list')

  const setScreen = target => {
    setScreenState(target)
    if (target === 'list') routerNavigate('/schemes')
    else if (target === 'form') routerNavigate(editing?.id ? `/schemes/${editing.id}/edit` : '/schemes/new')
    else if (target === 'view') routerNavigate(selected?.id ? `/schemes/${selected.id}` : '/schemes')
    else if (target === 'queue') routerNavigate('/checker/schemes')
    else if (target === 'review') routerNavigate(reviewing?.id ? `/checker/review/${reviewing.id}` : '/checker/schemes')
  }
  const [selected, setSelected] = useState(null)
  const [editing, setEditing] = useState(null)
  const [toast, setToast] = useState(null)
  const [dialog, setDialog] = useState(null)
  // const [historyScheme, setHistoryScheme] = useState(null)
  // const [historyCustomer, setHistoryCustomer] = useState(null)
  const [historyScheme, setHistoryScheme] = useState(null)
  const [historyCustomer, setHistoryCustomer] = useState(null)

  const [schemeHistoryRecords, setSchemeHistoryRecords] = useState([])
  const [schemeHistoryLoading, setSchemeHistoryLoading] = useState(false)
  const [schemeHistoryError, setSchemeHistoryError] = useState('')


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
        localStorage.setItem(SESSION_KEY, JSON.stringify(session))
        setScreenState(session.role === 'CHECKER' ? 'queue' : 'list')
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

  useEffect(() => {
    localStorage.setItem('ufc-scheme-master-requests-v1', JSON.stringify(requests))
  }, [requests])


  const refreshSchemeData = async () => {
    if (!currentUser) return

    setSchemeLoading(true)

    try {
      // MAKER: Load Scheme Master records from backend.
      if (currentUser.role === 'MAKER') {
        const schemeResponse = await getSchemes()

        // Backend returns records inside the "records" property.
        const schemeRows = Array.isArray(schemeResponse)
          ? schemeResponse
          : Array.isArray(schemeResponse?.records)
            ? schemeResponse.records
            : []

        setSchemes(schemeRows)
        setSchemeRequests([])
        return
      }

      // CHECKER: Load pending approval requests separately.
      // if (currentUser.role === 'CHECKER') {
      //   const approvalRows = await getPendingSchemeApprovals()
      //   setSchemeRequests(
      //     approvalRows.map(mapSchemeApproval).filter(item => item.id)
      //   )
      // }
      // CHECKER: Load pending approval requests and their scheme details.
      if (currentUser.role === 'CHECKER') {
        const approvalRows = await getPendingSchemeApprovals()

        const enrichedApprovals = await Promise.all(
          approvalRows.map(async approval => {
            try {
              if (!approval.schemeId) {
                return mapSchemeApproval(approval)
              }

              // Fetch complete scheme details using the Scheme ID.
              const schemeDetails = await getSchemeById(approval.schemeId)

              return mapSchemeApproval(approval, schemeDetails)

            } catch (error) {
              console.error(
                `Unable to load scheme ${approval.schemeId}:`,
                error
              )

              // Keep the approval visible even if scheme details fail to load.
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


  useEffect(() => {
    if (currentUser) refreshSchemeData()
  }, [currentUser])

  useEffect(() => {
    localStorage.setItem(CUSTOMER_STORAGE_KEY, JSON.stringify(customers))
  }, [customers])

  useEffect(() => {
    if (!toast) return

    const id = setTimeout(() => setToast(null), 3800)
    return () => clearTimeout(id)
  }, [toast])

  const notify = (message, type = 'success') => {
    setToast({ message, type })
  }

  const handleLogin = async (username, password) => {
    try {
      const response = await login(username, password)
      const session = mapBackendUser(response)

      localStorage.setItem(SESSION_KEY, JSON.stringify(session))
      setCurrentUser(session)
      setScreenState(session.role === 'CHECKER' ? 'queue' : 'list')
      setReviewing(null)

      routerNavigate(
        session.role === 'CHECKER' ? '/checker/schemes' : '/schemes',
        { replace: true }
      )
    } catch (error) {
      clearToken()
      throw error
    }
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
    setHistoryCustomer(null)
    setScreenState('list')
    routerNavigate('/login', { replace: true })
  }

  const navigate = target => {
    if (!currentUser) return

    if (target === 'queue' && currentUser.role !== 'CHECKER') {
      notify('Only Checker users can access the approval queue.', 'error')
      return
    }

    if (
      ['form', 'view', 'list'].includes(target) &&
      currentUser.role !== 'MAKER'
    ) {
      notify('This screen is not available for Checker users.', 'error')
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
    setEditing(scheme)
    routerNavigate(`/schemes/${scheme.id}/edit`)
  }

  const view = scheme => {
    if (currentUser?.role !== 'MAKER') return
    setSelected(scheme)
    routerNavigate(`/schemes/${scheme.id}`)
  }

  const save = async (data, targetScheme = editing) => {
    if (currentUser?.role !== 'MAKER') return
    if (targetScheme) {
      notify('The backend does not currently expose an endpoint to update an existing Scheme Draft. No changes were saved.', 'error')
      return
    }
    try {
      await createSchemeDraft(data)
      await refreshSchemeData()
      setScreen('list')
      notify('Scheme Draft saved successfully.')
    } catch (error) {
      notify(error.message || 'Unable to save Scheme Draft.', 'error')
    }
  }

  const submit = async (data, targetScheme = editing) => {
    if (currentUser?.role !== 'MAKER') return
    try {
      if (targetScheme) {
        if (String(targetScheme.status).toLowerCase() === 'draft') {
          throw new Error('The backend does not provide an endpoint to update an existing Draft. Please create a new Scheme request; the existing Draft has not been changed.')
        }
        await submitSchemeModification(targetScheme.id, data)
      } else {
        const created = await createSchemeDraft(data)
        const schemeId = created?.schemeId ?? created?.scheme?.id ?? created?.data?.schemeId
        if (schemeId === undefined || schemeId === null || schemeId === '') {
          throw new Error('Draft was created, but the response did not include its Scheme ID. Please refresh the Scheme List and submit the Draft from there.')
        }
        await submitSchemeDraft(schemeId)
      }
      await refreshSchemeData()
      setScreen('list')
      notify('Scheme request submitted for Checker approval.', 'info')
    } catch (error) {
      notify(error.message || 'Unable to submit Scheme request.', 'error')
    }
  }

  const handleDecision = async decision => {
    if (currentUser?.role !== 'CHECKER') return
    if (!['APPROVED', 'REJECTED'].includes(decision.decision)) {
      notify('Only Approve and Reject decisions are allowed.', 'error')
      return
    }
    const request = schemeRequests.find(item => item.id === String(decision.requestId))
    if (!request || request.status !== 'PENDING_APPROVAL') {
      notify('This request is no longer pending.', 'error')
      setReviewing(null)
      routerNavigate('/checker/schemes')
      return
    }
    if (request.makerId && request.makerId === decision.checkerId) {
      notify('Maker cannot approve their own request.', 'error')
      return
    }
    try {
      if (decision.decision === 'APPROVED') {
        await approveSchemeRequest(request.approvalId || request.id, decision.remarks || '')
      } else {
        if (!decision.remarks?.trim()) {
          notify('Remarks are required to reject a Scheme request.', 'error')
          return
        }
        await rejectSchemeRequest(request.approvalId || request.id, decision.remarks.trim())
      }
      setReviewing(null)
      await refreshSchemeData()
      routerNavigate('/checker/schemes')
      notify(decision.decision === 'APPROVED' ? 'Scheme request approved.' : 'Scheme request rejected.', 'success')
    } catch (error) {
      notify(error.message || 'Unable to process Scheme approval.', 'error')
    }
  }

  const customerValues = customer => Object.fromEntries(
    Object.entries(customer || {}).filter(([key]) => !['id', 'status', 'mappings', 'history', 'createdBy', 'createdAt', 'approvedBy', 'approvedAt', 'openAccountCount', 'pendingItemCount', 'draftValues', 'schemeId', 'schemeName', 'effectiveFrom', 'effectiveTo', 'existingCustomerId'].includes(key))
  )

  const saveCustomer = (data, targetCustomer = null, existingCustomer = null) => {
    if (currentUser?.role !== 'MAKER') return
    const now = new Date().toISOString()
    const mapping = {
      id: `MAP-${Date.now()}`,
      schemeId: data.schemeId,
      schemeName: data.schemeName,
      effectiveFrom: data.effectiveFrom,
      effectiveTo: data.effectiveTo || '',
      status: 'DRAFT'
    }

    if (targetCustomer) {
      setCustomers(list => list.map(customer => customer.id === targetCustomer.id
        ? { ...customer, draftValues: customerValues(data), history: [...(customer.history || []), { action: 'Customer draft modification saved', by: currentUser.name, date: now }] }
        : customer))
      notify('Customer changes saved as Draft. Existing approved values remain in force until approval.')
    } else if (existingCustomer) {
      setCustomers(list => list.map(customer => customer.id === existingCustomer.id
        ? { ...customer, mappings: [...(customer.mappings || []).filter(item => !(item.schemeId === mapping.schemeId && item.status === 'DRAFT')), mapping], history: [...(customer.history || []), { action: 'Scheme mapping draft saved', by: currentUser.name, date: now }] }
        : customer))
      notify('New Scheme mapping saved as Draft. Customer profile was reused.')
    } else {
      const nextNumber = Math.max(0, ...customers.map(customer => Number(String(customer.id).split('-')[1]) || 0)) + 1
      const id = `CUS-${String(nextNumber).padStart(4, '0')}`
      setCustomers(list => [{
        ...customerValues(data), id, status: 'Draft', mappings: [{ ...mapping, status: 'DRAFT' }],
        createdBy: currentUser.name, createdAt: now, approvedBy: '', approvedAt: '',
        openAccountCount: 0, pendingItemCount: 0,
        history: [{ action: 'Customer draft created', by: currentUser.name, date: now }]
      }, ...list])
      notify('Customer saved as Draft.')
    }
    routerNavigate('/customers')
  }

  const submitCustomer = (data, targetCustomer = null, existingCustomer = null) => {
    if (currentUser?.role !== 'MAKER') return
    const requestType = targetCustomer ? (targetCustomer.status === 'Draft' ? 'CREATE' : 'MODIFY') : existingCustomer ? 'ADD_MAPPING' : 'CREATE'
    const customerRecordId = targetCustomer?.id || existingCustomer?.id || ''
    const oldValues = targetCustomer && requestType === 'MODIFY' ? customerValues(targetCustomer) : existingCustomer ? customerValues(existingCustomer) : {}
    const proposedValues = requestType === 'MODIFY' ? customerValues(data) : {
      customerName: data.customerName, customerId: data.customerId, address: data.address,
      contactPersonName: data.contactPersonName, mobile: data.mobile, email: data.email,
      schemeId: data.schemeId, schemeName: data.schemeName,
      effectiveFrom: data.effectiveFrom, effectiveTo: data.effectiveTo || ''
    }
    const request = {
      id: `CUS-REQ-${String(Date.now()).slice(-7)}`,
      masterType: 'CUSTOMER', customerRecordId, customerId: data.customerId,
      customerName: data.customerName, requestType,
      makerId: currentUser.id, makerName: currentUser.name,
      status: 'PENDING_APPROVAL', oldValues, proposedValues,
      submittedAt: new Date().toISOString()
    }
    setRequests(list => [request, ...list])
    notify(requestType === 'ADD_MAPPING' ? 'Existing Customer reused. New Scheme mapping submitted for Checker approval.' : 'Customer request submitted for Checker approval.', 'info')
    routerNavigate('/customers')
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

  const handleCustomerDecision = decision => {
    if (currentUser?.role !== 'CHECKER') return
    if (!['APPROVED', 'REJECTED'].includes(decision.decision)) {
      notify('Only Approve and Reject decisions are allowed.', 'error')
      return
    }
    const request = requests.find(item => item.id === decision.requestId && item.masterType === 'CUSTOMER')
    if (!request || request.status !== 'PENDING_APPROVAL') {
      notify('This Customer request is no longer pending.', 'error')
      routerNavigate('/checker/schemes')
      return
    }
    if (request.makerId === decision.checkerId) {
      notify('Maker cannot approve their own request.', 'error')
      return
    }
    setRequests(list => list.map(item => item.id === request.id ? {
      ...item, status: decision.decision, checkerId: decision.checkerId,
      checkerName: decision.checkerName, checkerRemarks: decision.remarks, actionAt: decision.actionAt
    } : item))

    if (decision.decision === 'APPROVED') {
      const values = request.proposedValues || {}
      const now = new Date().toISOString()
      if (request.requestType === 'CREATE') {
        const nextNumber = Math.max(0, ...customers.map(customer => Number(String(customer.id).split('-')[1]) || 0)) + 1
        const id = request.customerRecordId || `CUS-${String(nextNumber).padStart(4, '0')}`
        const approvedCustomer = {
          ...customerValues(values), id, status: 'Active', draftValues: undefined,
          mappings: [{ id: `MAP-${Date.now()}`, schemeId: values.schemeId, schemeName: values.schemeName, effectiveFrom: values.effectiveFrom, effectiveTo: values.effectiveTo || '', status: 'ACTIVE' }],
          createdBy: request.makerName, createdAt: now, approvedBy: decision.checkerName, approvedAt: now,
          openAccountCount: 0, pendingItemCount: 0,
          history: [{ action: 'Customer created and approved', by: decision.checkerName, date: now, note: `Approved ${request.id}` }]
        }
        setCustomers(list => list.some(customer => customer.id === id)
          ? list.map(customer => customer.id === id ? { ...customer, ...approvedCustomer, history: [...(customer.history || []), ...approvedCustomer.history] } : customer)
          : [approvedCustomer, ...list])
      } else if (request.requestType === 'ADD_MAPPING') {
        setCustomers(list => list.map(customer => customer.id === request.customerRecordId ? {
          ...customer,
          mappings: (customer.mappings || []).some(mapping => mapping.schemeId === values.schemeId && mapping.status === 'DRAFT')
            ? (customer.mappings || []).map(mapping => mapping.schemeId === values.schemeId && mapping.status === 'DRAFT' ? { ...mapping, status: 'ACTIVE', effectiveFrom: values.effectiveFrom, effectiveTo: values.effectiveTo || '' } : mapping)
            : [...(customer.mappings || []), { id: `MAP-${Date.now()}`, schemeId: values.schemeId, schemeName: values.schemeName, effectiveFrom: values.effectiveFrom, effectiveTo: values.effectiveTo || '', status: 'ACTIVE' }],
          history: [...(customer.history || []), { action: 'Scheme mapping approved', by: decision.checkerName, date: now, note: `Added ${values.schemeName}` }]
        } : customer))
      } else if (request.requestType === 'MODIFY') {
        setCustomers(list => list.map(customer => customer.id === request.customerRecordId ? {
          ...customer, ...values, draftValues: undefined, status: 'Active', approvedBy: decision.checkerName, approvedAt: now,
          history: [...(customer.history || []), { action: 'Customer modification approved', by: decision.checkerName, date: now, note: `Approved ${request.id}` }]
        } : customer))
      } else if (request.requestType === 'END_MAPPING') {
        setCustomers(list => list.map(customer => customer.id === request.customerRecordId ? {
          ...customer,
          mappings: (customer.mappings || []).map(mapping => mapping.id === values.mappingId ? { ...mapping, status: 'ENDED', effectiveTo: values.effectiveTo } : mapping),
          history: [...(customer.history || []), { action: 'Scheme mapping end-dated', by: decision.checkerName, date: now, note: values.reason || '' }]
        } : customer))
      } else if (request.requestType === 'ACTIVATE') {
        setCustomers(list => list.map(customer => customer.id === request.customerRecordId ? {
          ...customer, status: 'Active', approvedBy: decision.checkerName, approvedAt: now,
          history: [...(customer.history || []), { action: 'Customer activated', by: decision.checkerName, date: now, note: values.reason || '' }]
        } : customer))
      } else if (request.requestType === 'DEACTIVATE') {
        setCustomers(list => list.map(customer => customer.id === request.customerRecordId ? {
          ...customer, status: 'Inactive', mappings: (customer.mappings || []).map(mapping => ({ ...mapping, status: 'ENDED', effectiveTo: mapping.effectiveTo || now.slice(0, 10) })),
          approvedBy: decision.checkerName, approvedAt: now,
          history: [...(customer.history || []), { action: 'Customer deactivated', by: decision.checkerName, date: now, note: values.reason || '' }]
        } : customer))
      }
    } else if (request.customerRecordId) {
      setCustomers(list => list.map(customer => customer.id === request.customerRecordId ? {
        ...customer,
        history: [...(customer.history || []), { action: 'Customer request rejected', by: decision.checkerName, date: new Date().toISOString(), note: decision.remarks || `Rejected ${request.id}` }]
      } : customer))
    }
    routerNavigate('/checker/schemes')
    notify(decision.decision === 'APPROVED' ? 'Customer request approved.' : 'Customer request rejected.', decision.decision === 'APPROVED' ? 'success' : 'error')
  }

  const requestCustomerStatus = customer => {
    const activating = customer.status === 'Inactive'
    if (!activating && (customer.openAccountCount > 0 || customer.pendingItemCount > 0)) {
      notify(`Deactivation blocked: resolve ${customer.openAccountCount || 0} open Account(s) and ${customer.pendingItemCount || 0} pending item(s) first (CUS-V08).`, 'error')
      return
    }
    const actionLabel = activating ? 'activation' : 'deactivation'
    const reason = window.prompt(`Enter mandatory ${actionLabel} reason for ${customer.customerName}:`)
    if (!reason?.trim()) {
      notify(`${actionLabel} cancelled. A reason is mandatory.`, 'error')
      return
    }
    setRequests(list => [{
      id: `CUS-REQ-${String(Date.now()).slice(-7)}`, masterType: 'CUSTOMER', customerRecordId: customer.id,
      customerId: customer.customerId, customerName: customer.customerName, requestType: activating ? 'ACTIVATE' : 'DEACTIVATE',
      makerId: currentUser.id, makerName: currentUser.name, status: 'PENDING_APPROVAL',
      oldValues: { status: customer.status }, proposedValues: { status: activating ? 'Active' : 'Inactive', reason: reason.trim() },
      submittedAt: new Date().toISOString()
    }, ...list])
    notify(`Customer ${actionLabel} submitted for Checker approval.`, 'info')
  }

  const requestCustomerEndMapping = (customer, mapping) => {
    const effectiveTo = window.prompt('Enter mapping end date (YYYY-MM-DD):', new Date().toISOString().slice(0, 10))
    if (!effectiveTo) return
    if (mapping.effectiveFrom && effectiveTo < mapping.effectiveFrom) {
      notify('End date cannot be earlier than the mapping start date.', 'error')
      return
    }
    const reason = window.prompt(`Enter mandatory reason for ending ${mapping.schemeName} mapping:`)
    if (!reason?.trim()) {
      notify('Mapping end-date cancelled. A reason is mandatory.', 'error')
      return
    }
    setRequests(list => [{
      id: `CUS-REQ-${String(Date.now()).slice(-7)}`, masterType: 'CUSTOMER', customerRecordId: customer.id,
      customerId: customer.customerId, customerName: customer.customerName, requestType: 'END_MAPPING',
      makerId: currentUser.id, makerName: currentUser.name, status: 'PENDING_APPROVAL',
      oldValues: { schemeName: mapping.schemeName, effectiveFrom: mapping.effectiveFrom, effectiveTo: mapping.effectiveTo || '' },
      proposedValues: { mappingId: mapping.id, schemeName: mapping.schemeName, effectiveFrom: mapping.effectiveFrom, effectiveTo, reason },
      submittedAt: new Date().toISOString()
    }, ...list])
    notify('Scheme mapping end-date submitted for Checker approval.', 'info')
  }

  const askDeactivate = scheme => {
    notify('Scheme activation/deactivation is not available in the current backend API.', 'error')
  }

  const askDiscardDraft = scheme => {
    notify('Discard Draft is not available in the current backend API.', 'error')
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

  // const showHistory = scheme => setHistoryScheme(scheme)
  const showHistory = async scheme => {
    if (!scheme?.id) {
      notify('Scheme ID is missing. Unable to load history.', 'error')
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
      <Route path="/login" element={
        currentUser
          ? <Navigate to={currentUser.role === 'CHECKER' ? '/checker/schemes' : '/schemes'} replace />
          : <LoginPage onLogin={handleLogin} />
      } />
      <Route element={<RouteGuard currentUser={currentUser} />}>
        <Route element={
          <AppShell
            currentUser={currentUser}
            onLogout={handleLogout}
            overlays={
              <>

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
                      }}
                    >
                      <motion.div
                        className="history-modal"
                        initial={{ opacity: 0, y: 16, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10 }}
                        onMouseDown={event => event.stopPropagation()}
                      >
                        <div className="modal-header">
                          <div>
                            <div className="eyebrow">AUDIT TRAIL</div>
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
                              <p>No history records found for this scheme.</p>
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

                              const changedFields = fields.filter(field =>
                                JSON.stringify(oldValue[field]) !==
                                JSON.stringify(newValue[field])
                              )

                              return (
                                <div className="timeline-item" key={`${item.referenceNo}-${index}`}>
                                  <div className="timeline-icon">◷</div>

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
                            }}
                          >
                            Close
                          </button>
                        </div>
                      </motion.div>
                    </motion.div>
                  )}
                </AnimatePresence>


                <AnimatePresence>
                  {historyCustomer && (
                    <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={() => setHistoryCustomer(null)}>
                      <motion.div className="history-modal" initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10 }} onMouseDown={event => event.stopPropagation()}>
                        <div className="modal-header"><div><div className="eyebrow">AUDIT TRAIL</div><h2>Customer History</h2><p>{historyCustomer.customerName} · {historyCustomer.customerId}</p></div><button className="icon-btn" onClick={() => setHistoryCustomer(null)}>×</button></div>
                        <div className="history-timeline">{(historyCustomer.history || []).slice().reverse().map((item, index) => <div className="timeline-item" key={index}><div className="timeline-icon">◷</div><div><b>{item.action}</b><p>{item.note || ''}</p><small>{item.by} · {item.date}</small></div></div>)}</div>
                        <div className="dialog-actions"><button className="btn btn-outline" onClick={() => setHistoryCustomer(null)}>Close</button></div>
                      </motion.div>
                    </motion.div>
                  )}
                </AnimatePresence>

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
                    dialog?.action === 'discard' ? 'Discard Draft' : 'Submit Request'
                  }
                  onCancel={() => setDialog(null)}
                  onConfirm={confirmStatus}
                  danger={
                    dialog?.action === 'deactivate' ||
                    dialog?.action === 'discard'
                  }
                />

                <Toast toast={toast} onClose={() => setToast(null)} />

                <div className="demo-ribbon">
                  <span className="demo-dot" />
                  SCHEME MASTER · BACKEND CONNECTED
                </div>

              </>
            }
          />
        }>
          <Route path="/" element={<Navigate to={currentUser?.role === 'CHECKER' ? '/checker/schemes' : '/schemes'} replace />} />
          <Route path="/dashboard" element={<Navigate to={currentUser?.role === 'CHECKER' ? '/checker/schemes' : '/schemes'} replace />} />

          <Route path="/schemes" element={
            currentUser?.role === 'MAKER'
              ? <>
                {schemeLoading && <div className="page-loading-note">Loading Scheme Master data...</div>}
                <SchemeList
                  schemes={schemes}
                  onAdd={add}
                  onView={view}
                  onEdit={edit}
                  onHistory={showHistory}
                  onDeactivate={askDeactivate}
                  onDiscardDraft={askDiscardDraft}
                  canDiscardDraft
                />
              </>
              : <Navigate to="/checker/schemes" replace />
          } />

          <Route path="/schemes/new" element={
            currentUser?.role === 'MAKER'
              ? <SchemeForm
                initial={null}
                schemes={schemes}
                onCancel={() => setScreen('list')}
                onSave={save}
                onSubmit={submit}
                notify={notify}
              />
              : <Navigate to="/checker/schemes" replace />
          } />

          <Route path="/schemes/:id/edit" element={
            <SchemeEditRoute
              schemes={schemes}
              currentUser={currentUser}
              onCancel={() => setScreen('list')}
              onSave={save}
              onSubmit={submit}
              notify={notify}
            />
          } />

          <Route path="/schemes/:id" element={
            <SchemeViewRoute
              schemes={schemes}
              currentUser={currentUser}
              onBack={() => setScreen('list')}
              onEdit={edit}
              onHistory={showHistory}
            />
          } />

          <Route path="/customers" element={
            currentUser?.role === 'MAKER'
              ? <CustomerList customers={customers} schemes={schemes} requests={requests} onAdd={() => routerNavigate('/customers/new')} onView={customer => routerNavigate(`/customers/${customer.id}`)} onEdit={customer => routerNavigate(`/customers/${customer.id}/edit`)} onHistory={setHistoryCustomer} onDeactivate={requestCustomerStatus} />
              : <Navigate to="/checker/schemes" replace />
          } />

          <Route path="/customers/new" element={
            currentUser?.role === 'MAKER'
              ? <CustomerForm customers={customers} schemes={schemes} requests={requests} onCancel={() => routerNavigate('/customers')} onSave={saveCustomer} onSubmit={submitCustomer} notify={notify} />
              : <Navigate to="/checker/schemes" replace />
          } />

          <Route path="/customers/:id/edit" element={
            <CustomerEditRoute customers={customers} schemes={schemes} requests={requests} currentUser={currentUser} onCancel={() => routerNavigate('/customers')} onSave={saveCustomer} onSubmit={submitCustomer} notify={notify} />
          } />

          <Route path="/customers/:id" element={
            <CustomerViewRoute customers={customers} currentUser={currentUser} onBack={() => routerNavigate('/customers')} onEdit={customer => routerNavigate(`/customers/${customer.id}/edit`)} onHistory={setHistoryCustomer} onEndMapping={requestCustomerEndMapping} />
          } />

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
                to={currentUser?.role === 'CHECKER' ? '/checker/schemes' : '/schemes'}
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
                      routerNavigate(`/checker/review/${request.id}`)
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
                      routerNavigate(`/checker/customer-review/${request.id}`)
                    }}
                  />
                )
                : <Navigate to="/schemes" replace />
            }
          />

          <Route path="/checker/review/:requestId" element={
            <CheckerReviewRoute
              requests={schemeRequests}
              currentUser={currentUser}
              onBack={() => routerNavigate('/checker/schemes')}
              onDecision={handleDecision}
            />
          } />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Route>
    </Routes>
  )
}



function RouteGuard({ currentUser }) {
  return currentUser ? <Outlet /> : <Navigate to="/login" replace />
}


function SchemeEditRoute({
  schemes,
  currentUser,
  onCancel,
  onSave,
  onSubmit,
  notify
}) {
  const { id } = useParams()

  // Match numeric backend IDs with string URL parameters.
  const scheme = schemes.find(
    item => String(item.id) === String(id)
  )

  if (currentUser?.role !== 'MAKER') {
    return <Navigate to="/checker/schemes" replace />
  }

  if (!scheme) {
    return (
      <div className="page-loading-note">
        Scheme not found. Please return to Scheme Master.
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
      key={scheme.id}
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

  // Match IDs as strings because URL parameters are always strings.
  const schemeFromList = schemes.find(
    item => String(item.id) === String(id)
  )

  const [fetchedScheme, setFetchedScheme] = useState(null)
  const [viewLoading, setViewLoading] = useState(false)
  const [viewError, setViewError] = useState('')

  const [auditInfo, setAuditInfo] = useState({
    createdBy: '',
    createdAt: '',
    approvedBy: '',
    approvedAt: ''
  })

  const [auditLoading, setAuditLoading] = useState(true)

  // Load Scheme details from the backend if not available in the list.
  useEffect(() => {
    let isCurrent = true

    const loadScheme = async () => {
      if (!id || currentUser?.role !== 'MAKER') {
        setViewLoading(false)
        return
      }

      if (schemeFromList) {
        setFetchedScheme(null)
        setViewError('')
        setViewLoading(false)
        return
      }

      setViewLoading(true)
      setViewError('')

      try {
        const response = await getSchemeById(id)

        if (isCurrent) {
          setFetchedScheme(response)
        }
      } catch (error) {
        console.error('Unable to load Scheme details:', error)

        if (isCurrent) {
          setViewError(
            error.message || 'Unable to load Scheme details.'
          )
        }
      } finally {
        if (isCurrent) {
          setViewLoading(false)
        }
      }
    }

    loadScheme()

    return () => {
      isCurrent = false
    }
  }, [id, currentUser?.role, schemeFromList])

  // Use the list record first, otherwise use the fetched backend record.
  const scheme = schemeFromList || fetchedScheme

  // Load Scheme audit information.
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

  if (viewLoading) {
    return (
      <div className="page-loading-note">
        Loading Scheme details...
      </div>
    )
  }

  if (viewError && !scheme) {
    return (
      <section className="view-page">
        <button className="back-link" onClick={onBack}>
          <span>←</span> Back to Scheme List
        </button>

        <div className="empty-state">
          <h3>Unable to load Scheme details</h3>
          <p>{viewError}</p>
          <button className="btn btn-primary" onClick={() => window.location.reload()}>
            Retry
          </button>
        </div>
      </section>
    )
  }

  if (!scheme) {
    return (
      <div className="page-loading-note">
        Scheme details are not available.
      </div>
    )
  }

  return (
    <SchemeView
      scheme={{
        ...scheme,
        ...auditInfo
      }}
      auditLoading={auditLoading}
      onBack={onBack}
      onEdit={() => onEdit(scheme)}
      onHistory={() => onHistory(scheme)}
    />
  )
}


function CustomerEditRoute({ customers, schemes, requests, currentUser, onCancel, onSave, onSubmit, notify }) {
  const { id } = useParams()
  const customer = customers.find(item => item.id === id)
  if (currentUser?.role !== 'MAKER') return <Navigate to="/checker/schemes" replace />
  if (!customer) return <Navigate to="/customers" replace />
  return <CustomerForm key={customer.id} initial={customer} customers={customers} schemes={schemes} requests={requests} onCancel={onCancel} onSave={data => onSave(data, customer)} onSubmit={data => onSubmit(data, customer)} notify={notify} />
}

function CustomerViewRoute({ customers, currentUser, onBack, onEdit, onHistory, onEndMapping }) {
  const { id } = useParams()
  const customer = customers.find(item => item.id === id)
  if (currentUser?.role !== 'MAKER') return <Navigate to="/checker/schemes" replace />
  if (!customer) return <Navigate to="/customers" replace />
  return <CustomerView customer={customer} onBack={onBack} onEdit={() => onEdit(customer)} onHistory={onHistory} onEndMapping={onEndMapping} />
}

function CustomerApprovalReviewRoute({ requests, currentUser, onBack, onDecision }) {
  const { requestId } = useParams()
  const request = requests.find(item => item.id === requestId && item.masterType === 'CUSTOMER')
  if (currentUser?.role !== 'CHECKER') return <Navigate to="/schemes" replace />
  if (!request) return <Navigate to="/checker/customers" replace />
  return <CustomerApprovalReview request={request} currentUser={currentUser} onBack={onBack} onDecision={onDecision} />
}

function CheckerReviewRoute({ requests, currentUser, onBack, onDecision }) {
  const { requestId } = useParams()
  const request = requests.find(item => item.id === requestId)
  if (currentUser?.role !== 'CHECKER') return <Navigate to="/schemes" replace />
  if (!request) return <Navigate to="/checker/schemes" replace />
  return <CheckerReview request={request} currentUser={currentUser} onBack={onBack} onDecision={onDecision} />
}

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  )
}