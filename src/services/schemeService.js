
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
// ERROR MESSAGE HELPER
// --------------------------------------------------

function getErrorMessage(error, fallbackMessage = 'Something went wrong.') {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    fallbackMessage
  )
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

    stateContribution,
    centralContribution,

    state: stateContribution,
    central: centralContribution,

    description: scheme.description ?? '',

    financialYear:
      scheme.financialYear ?? scheme.fy ?? '',

    effectiveFrom:
      scheme.effectiveFrom ?? scheme.startDate ?? '',

    effectiveTo:
      scheme.effectiveTo ?? scheme.endDate ?? '',

    documents:
      scheme.documents ?? scheme.documentUpload ?? [],

    status: normalizeSchemeStatus(scheme.status)
  }
}

// --------------------------------------------------
// RESPONSE EXTRACTION
// Supports:
// 1. Direct array
// 2. { records: [] }
// 3. { data: [] }
// 4. { data: { records: [] } }
// 5. { data: { content: [] } }
// --------------------------------------------------

function extractList(response) {
  if (Array.isArray(response)) {
    return response
  }

  if (Array.isArray(response?.records)) {
    return response.records
  }

  if (Array.isArray(response?.content)) {
    return response.content
  }

  if (Array.isArray(response?.data)) {
    return response.data
  }

  if (Array.isArray(response?.data?.records)) {
    return response.data.records
  }

  if (Array.isArray(response?.data?.content)) {
    return response.data.content
  }

  return []
}

// --------------------------------------------------
// GET ALL SCHEMES - PAGINATION SUPPORT
// GET /scheme-master
// --------------------------------------------------

export async function getSchemes(page = 0, size = 10) {
  try {
    const { data } = await api.get('/scheme-master', {
      params: {
        page,
        size
      }
    })

    const records = extractList(data)

    // Supports both direct pagination and nested pagination.
    const pagination = data?.data &&
      !Array.isArray(data.data) &&
      typeof data.data === 'object'
      ? data.data
      : data

    return {
      records: records.map(fromBackendScheme),

      totalElements: Number(
        pagination?.totalElements ?? records.length
      ),

      page: Number(
        pagination?.page ?? page
      ),

      size: Number(
        pagination?.size ?? size
      ),

      totalPages: Number(
        pagination?.totalPages ??
        (records.length ? 1 : 0)
      )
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
      getErrorMessage(error, 'Unable to fetch Scheme details.')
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
      getErrorMessage(error, 'Unable to create Scheme Draft.')
    )
  }
}

// --------------------------------------------------
// SUBMIT SCHEME DRAFT
// POST /scheme-master/{id}/submit
// --------------------------------------------------


export async function submitSchemeDraft(id, scheme) {
  try {
    const payload = {
      ...toBackendScheme(scheme),
      id: Number(id),
      status: 'DRAFT'
    }

    const { data } = await api.post(
      `/scheme-master/${id}/submit`,
      payload
    )

    return data
  } catch (error) {
    throw new Error(
      getErrorMessage(error, 'Unable to submit Scheme for approval.')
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
      getErrorMessage(error, 'Unable to submit Scheme modification.')
    )
  }
}

// --------------------------------------------------
// GET PENDING SCHEME APPROVALS
// GET /scheme-approvals/pending
// --------------------------------------------------

export async function getPendingSchemeApprovals() {
  try {
    const { data } = await api.get('/scheme-approvals/pending')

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
      getErrorMessage(error, 'Unable to fetch pending Scheme approvals.')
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
      getErrorMessage(error, 'Unable to approve Scheme request.')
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
      getErrorMessage(error, 'Unable to reject Scheme request.')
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
        : Array.isArray(data?.data)
          ? data.data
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
      getErrorMessage(error, 'Unable to fetch Scheme history.')
    )
  }
}
