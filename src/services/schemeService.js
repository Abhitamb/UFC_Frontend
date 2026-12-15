
import api from './api'

// --------------------------------------------------
// STATUS NORMALIZATION
// --------------------------------------------------

export function normalizeSchemeStatus(status) {
  if (!status) return ''

  const value = String(status).trim().toUpperCase()

  const statusMap = {
    ACTIVE: 'Active',
    INACTIVE: 'Inactive',
    DRAFT: 'Draft',
    PENDING_APPROVAL: 'Pending Approval',
    PENDING: 'Pending Approval',
    APPROVED: 'Active',
    REJECTED: 'Rejected',
    EXPIRED: 'Expired',
    DISCARDED: 'Discarded'
  }

  return statusMap[value] || status
}

// --------------------------------------------------
// BACKEND REQUEST MAPPING
// --------------------------------------------------

export function toBackendScheme(scheme = {}) {
  return {
    schemeMode: scheme.schemeMode ?? scheme.mode ?? '',
    pfmsModelType: scheme.pfmsModelType ?? scheme.model ?? '',
    schemeType: scheme.schemeType ?? scheme.type ?? '',
    schemeName: scheme.schemeName ?? scheme.name ?? '',
    schemeCode: scheme.schemeCode ?? scheme.code ?? '',

    stateContribution: Number(
      scheme.stateContribution ?? scheme.state ?? 0
    ),

    centralContribution: Number(
      scheme.centralContribution ?? scheme.central ?? 0
    ),

    description: scheme.description ?? '',
    financialYear: scheme.financialYear ?? scheme.fy ?? '',
    effectiveFrom: scheme.effectiveFrom ?? scheme.startDate ?? '',
    effectiveTo: scheme.effectiveTo ?? scheme.endDate ?? '',
    componentsApplicable: scheme.componentsApplicable ?? '',
    budgetControlled: scheme.budgetControlled ?? false
  }
}

// --------------------------------------------------
// BACKEND RESPONSE MAPPING
// --------------------------------------------------

export function fromBackendScheme(scheme = {}) {
  const stateContribution =
    scheme.stateContribution ?? scheme.state ?? 0

  const centralContribution =
    scheme.centralContribution ?? scheme.central ?? 0

  const schemeMode =
    scheme.schemeMode ?? scheme.mode ?? ''

  const pfmsModelType =
    scheme.pfmsModelType ?? scheme.model ?? ''

  const schemeType =
    scheme.schemeType ?? scheme.type ?? ''

  const schemeName =
    scheme.schemeName ?? scheme.name ?? ''

  const schemeCode =
    scheme.schemeCode ?? scheme.code ?? ''

  return {
    ...scheme,

    id: scheme.id ?? scheme.schemeId ?? '',

    // Scheme identification
    schemeMode,
    mode: schemeMode,

    pfmsModelType,
    model: pfmsModelType,

    schemeType,
    type: schemeType,

    schemeName,
    name: schemeName,

    schemeCode,
    code: schemeCode,

    // Contribution mapping
    stateContribution,
    centralContribution,

    // Aliases used by existing frontend components
    state: stateContribution,
    central: centralContribution,

    // Other scheme details
    description: scheme.description ?? '',

    financialYear:
      scheme.financialYear ?? scheme.fy ?? '',

    effectiveFrom:
      scheme.effectiveFrom ?? scheme.startDate ?? '',

    effectiveTo:
      scheme.effectiveTo ?? scheme.endDate ?? '',

    documents:
      scheme.documents ?? scheme.documentUpload ?? [],

    // Status
    status: normalizeSchemeStatus(scheme.status)
  }
}

// --------------------------------------------------
// COMMON RESPONSE HELPERS
// --------------------------------------------------

function extractList(data) {
  if (Array.isArray(data)) {
    return data
  }

  if (Array.isArray(data?.records)) {
    return data.records
  }

  if (Array.isArray(data?.data)) {
    return data.data
  }

  if (Array.isArray(data?.content)) {
    return data.content
  }

  return []
}

function getErrorMessage(error, fallbackMessage) {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    fallbackMessage
  )
}

// --------------------------------------------------
// GET ALL SCHEMES
// GET /scheme-master
// --------------------------------------------------

export async function getSchemes() {
  try {
    const { data } = await api.get('/scheme-master')

    return {
      ...data,
      records: extractList(data).map(fromBackendScheme)
    }
  } catch (error) {
    throw new Error(
      getErrorMessage(
        error,
        'Unable to fetch Scheme Master records.'
      )
    )
  }
}

// --------------------------------------------------
// GET SCHEME BY ID
// GET /scheme-master/{id}
// --------------------------------------------------

export async function getSchemeById(id) {
  try {
    const { data } = await api.get(`/scheme-master/${id}`)

    const scheme = data?.record ?? data?.data ?? data

    return fromBackendScheme(scheme)
  } catch (error) {
    throw new Error(
      getErrorMessage(
        error,
        'Unable to fetch Scheme details.'
      )
    )
  }
}

// --------------------------------------------------
// CREATE SCHEME DRAFT
// POST /scheme-master/draft
// --------------------------------------------------

export async function createSchemeDraft(scheme) {
  try {
    const payload = toBackendScheme(scheme)

    const { data } = await api.post(
      '/scheme-master/draft',
      payload
    )

    return data
  } catch (error) {
    throw new Error(
      getErrorMessage(
        error,
        'Unable to create Scheme Draft.'
      )
    )
  }
}

// --------------------------------------------------
// SUBMIT SCHEME DRAFT
// POST /scheme-master/{id}/submit
// --------------------------------------------------

export async function submitSchemeDraft(id) {
  try {
    const { data } = await api.post(
      `/scheme-master/${id}/submit`
    )

    return data
  } catch (error) {
    throw new Error(
      getErrorMessage(
        error,
        'Unable to submit Scheme Draft.'
      )
    )
  }
}

// --------------------------------------------------
// SUBMIT SCHEME MODIFICATION
// POST /scheme-master/{id}/modify
// --------------------------------------------------

export async function submitSchemeModification(id, scheme) {
  try {
    const payload = toBackendScheme(scheme)

    const { data } = await api.post(
      `/scheme-master/${id}/modify`,
      payload
    )

    return data
  } catch (error) {
    throw new Error(
      getErrorMessage(
        error,
        'Unable to submit Scheme modification.'
      )
    )
  }
}

// --------------------------------------------------
// GET PENDING SCHEME APPROVALS
// GET /scheme-approvals/pending
// --------------------------------------------------

export async function getPendingSchemeApprovals() {
  try {
    const { data } = await api.get(
      '/scheme-approvals/pending'
    )

    return extractList(data).map(item => ({
      ...item,

      id: String(
        item.id ??
        item.approvalId ??
        item.requestId ??
        ''
      ),

      approvalId:
        item.approvalId ??
        item.requestId ??
        item.id ??
        '',

      schemeId:
        item.schemeId ??
        item.scheme?.id ??
        item.masterId ??
        '',

      status: String(
        item.status ?? 'PENDING_APPROVAL'
      ).trim().toUpperCase()
    }))
  } catch (error) {
    throw new Error(
      getErrorMessage(
        error,
        'Unable to fetch pending Scheme approvals.'
      )
    )
  }
}

// --------------------------------------------------
// APPROVE SCHEME REQUEST
// --------------------------------------------------

export async function approveSchemeRequest(id, remarks = '') {
  try {
    const { data } = await api.post(
      `/scheme-approvals/${id}/approve`,
      { remarks }
    )

    return data
  } catch (error) {
    throw new Error(
      getErrorMessage(
        error,
        'Unable to approve Scheme request.'
      )
    )
  }
}

// --------------------------------------------------
// REJECT SCHEME REQUEST
// --------------------------------------------------

export async function rejectSchemeRequest(id, remarks) {
  try {
    const { data } = await api.post(
      `/scheme-approvals/${id}/reject`,
      { remarks }
    )

    return data
  } catch (error) {
    throw new Error(
      getErrorMessage(
        error,
        'Unable to reject Scheme request.'
      )
    )
  }
}

// --------------------------------------------------
// HISTORY VALUE PARSER
// --------------------------------------------------

function parseHistoryValue(value) {
  if (!value) {
    return {}
  }

  if (typeof value === 'object') {
    return value
  }

  try {
    return JSON.parse(value)
  } catch {
    return {}
  }
}

// --------------------------------------------------
// GET SCHEME HISTORY
// GET /scheme-master/{id}/history
// --------------------------------------------------

export async function getSchemeHistory(id) {
  try {
    const { data } = await api.get(
      `/scheme-master/${id}/history`
    )

    const records = Array.isArray(data)
      ? data
      : Array.isArray(data?.records)
        ? data.records
        : []

    return records.map(item => ({
      referenceNo:
        item.REFERENCE_NO ??
        item.referenceNo ??
        '',

      actionType:
        item.ACTION_TYPE ??
        item.actionType ??
        '',

      actorId:
        item.ACTOR_ID ??
        item.actorId ??
        '',

      actionAt:
        item.ACTION_AT ??
        item.actionAt ??
        '',

      oldValue: parseHistoryValue(
        item.OLD_VALUE ?? item.oldValue
      ),

      newValue: parseHistoryValue(
        item.NEW_VALUE ?? item.newValue
      ),

      remarks:
        item.REMARKS ??
        item.remarks ??
        ''
    }))
  } catch (error) {
    throw new Error(
      getErrorMessage(
        error,
        'Unable to fetch Scheme history.'
      )
    )
  }
}
