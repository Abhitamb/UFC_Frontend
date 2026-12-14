
import api from './api'

/*
 * React Scheme fields -> Backend Scheme DTO fields
 *
 * Unsupported frontend-only fields are deliberately excluded.
 */

export function toBackendScheme(scheme = {}) {
  const documents = Array.isArray(scheme.documents)
    ? scheme.documents
      .map(file => typeof file === 'string' ? file : file?.name)
      .filter(Boolean)
      .join(',')
    : typeof scheme.documents === 'string'
      ? scheme.documents
      : ''

  return {
    schemeMode: scheme.mode || '',
    pfmsModelType: scheme.mode === 'PFMS' ? (scheme.model || '') : '',
    schemeType: scheme.mode === 'PFMS' ? (scheme.type || '') : '',
    schemeName: (scheme.name || '').trim(),
    schemeCode: (scheme.code || '').trim(),
    stateContribution: Number(scheme.state || 0),
    centralContribution: Number(scheme.central || 0),
    remarks1: scheme.description || '',
    documentUpload: documents
  }
}

/*
 * Backend Scheme DTO -> React Scheme object
 */

export function fromBackendScheme(source = {}) {
  const scheme = source.scheme || source.data || source

  const rawDocuments =
    scheme.documentUpload ??
    scheme.documents ??
    ''

  const documents = Array.isArray(rawDocuments)
    ? rawDocuments
    : String(rawDocuments || '')
      .split(',')
      .map(name => name.trim())
      .filter(Boolean)
      .map(name => ({ name, size: 0 }))

  return {
    id: String(scheme.id ?? scheme.schemeId ?? ''),
    mode: scheme.schemeMode ?? '',
    model: scheme.pfmsModelType ?? '',
    type: scheme.schemeType ?? '',
    name: scheme.schemeName ?? '',
    code: scheme.schemeCode ?? '',
    state: scheme.stateContribution ?? '',
    central: scheme.centralContribution ?? '',
    description: scheme.remarks1 ?? '',
    documents,
    status: normalizeSchemeStatus(scheme.status),
    customers: [],
    createdBy: scheme.makerId ?? scheme.createdBy ?? '',
    createdAt: scheme.createdAt ?? '',
    approvedBy: scheme.checkerId ?? scheme.approvedBy ?? '',
    approvedAt: scheme.approvedAt ?? '',
    history: Array.isArray(scheme.history) ? scheme.history : []
  }
}

export function normalizeSchemeStatus(status) {
  const value = String(status || '').toUpperCase().replaceAll(' ', '_')

  const statusMap = {
    DRAFT: 'Draft',
    PENDING_APPROVAL: 'Pending Approval',
    PENDING: 'Pending Approval',
    ACTIVE: 'Active',
    APPROVED: 'Active',
    REJECTED: 'Rejected',
    INACTIVE: 'Inactive',
    DISCARDED: 'Discarded',
    EXPIRED: 'Expired'
  }

  return statusMap[value] || status || 'Draft'
}

function extractList(response) {
  if (Array.isArray(response)) return response

  if (Array.isArray(response?.content)) return response.content
  if (Array.isArray(response?.data)) return response.data
  if (Array.isArray(response?.schemes)) return response.schemes
  if (Array.isArray(response?.items)) return response.items
  if (Array.isArray(response?.result)) return response.result

  return []
}

/*
 * Scheme Master APIs
 */


export const getSchemes = async (filters = {}) => {
  const response = await api.get('/scheme-master', {
    params: filters
  })

  const result = response.data

  // Backend returns records inside the "records" property.
  const records = Array.isArray(result)
    ? result
    : Array.isArray(result?.records)
      ? result.records
      : []

  return {
    records: records.map(fromBackendScheme),
    totalElements: result?.totalElements ?? records.length,
    page: result?.page ?? 0,
    size: result?.size ?? records.length,
    totalPages: result?.totalPages ?? 1
  }
}


export async function getSchemeById(id) {
  const { data } = await api.get(`/scheme-master/${id}`)

  return fromBackendScheme(data)
}

export async function createSchemeDraft(scheme) {
  const { data } = await api.post(
    '/scheme-master/draft',
    toBackendScheme(scheme)
  )

  return data
}

export async function submitSchemeDraft(id, reason = '') {
  const { data } = await api.post(
    `/scheme-master/${id}/submit`,
    null,
    {
      params: reason ? { reason } : {}
    }
  )

  return data
}

export async function submitSchemeModification(id, scheme, reason = '') {
  const { data } = await api.post(
    `/scheme-master/${id}/modify`,
    toBackendScheme(scheme),
    {
      params: reason ? { reason } : {}
    }
  )

  return data
}

export async function getPendingSchemeApprovals() {
  const { data } = await api.get('/scheme-approvals/pending')

  return extractList(data)
}

/*
 * Approval action request bodies must be checked against the
 * running backend Swagger contract before enabling these actions.
 */

export async function approveSchemeRequest(approvalId, remarks = '') {
  const { data } = await api.post(
    `/scheme-approvals/${approvalId}/approve`,
    remarks ? { remarks } : {}
  )

  return data
}

export async function rejectSchemeRequest(approvalId, remarks) {
  const { data } = await api.post(
    `/scheme-approvals/${approvalId}/reject`,
    { remarks }
  )

  return data
}

// export async function getSchemeHistory(id) {
//   const { data } = await api.get(`/scheme-master/${id}/history`)

//   return data
// }


function parseHistoryValue(value) {
  if (!value) return {}

  if (typeof value === 'object') {
    return value
  }

  try {
    return JSON.parse(value)
  } catch {
    return {}
  }
}

export async function getSchemeHistory(id) {
  const { data } = await api.get(`/scheme-master/${id}/history`)

  const records = Array.isArray(data)
    ? data
    : Array.isArray(data?.records)
      ? data.records
      : []

  return records.map(item => ({
    referenceNo: item.REFERENCE_NO ?? item.referenceNo ?? '',
    actionType: item.ACTION_TYPE ?? item.actionType ?? '',
    actorId: item.ACTOR_ID ?? item.actorId ?? '',
    actionAt: item.ACTION_AT ?? item.actionAt ?? '',
    oldValue: parseHistoryValue(
      item.OLD_VALUE ?? item.oldValue
    ),
    newValue: parseHistoryValue(
      item.NEW_VALUE ?? item.newValue
    ),
    remarks: item.REMARKS ?? item.remarks ?? ''
  }))
}
