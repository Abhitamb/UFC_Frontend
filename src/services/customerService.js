
import api from './api'

// --------------------------------------------------
// Response helpers
// --------------------------------------------------

function unwrapResponse(response) {
    return response?.data?.data ?? response?.data ?? response
}

// function getErrorMessage(error) {}

function getErrorMessage(error) {
    const response = error?.response?.data

    if (response?.fieldErrors) {
        return Object.entries(response.fieldErrors)
            .map(([field, message]) => `${field}: ${message}`)
            .join('\n')
    }

    return (
        response?.message ||
        response?.error ||
        error?.message ||
        'Something went wrong. Please try again.'
    )
}

// --------------------------------------------------
// Backend -> Frontend Customer mapping
// --------------------------------------------------

export function fromBackendCustomer(customer = {}) {
    return {
        id: customer.internalId ?? customer.id,
        internalId: customer.internalId ?? customer.id,
        customerId: customer.customerId ?? '',
        customerName: customer.customerName ?? '',
        address: customer.customerAddress ?? customer.address ?? '',
        contactPersonName: customer.contactPersonName ?? '',
        mobile: customer.contactMobile ?? customer.mobile ?? '',
        email: customer.contactEmail ?? customer.email ?? '',
        status: customer.status ?? '',
        createdBy: customer.createdBy ?? '',
        createdAt: customer.createdAt ?? '',
        updatedBy: customer.updatedBy ?? '',
        updatedAt: customer.updatedAt ?? '',
        version: customer.version,
        mappings: Array.isArray(customer.mappings)
            ? customer.mappings
            : []
    }
}

// --------------------------------------------------
// Frontend -> Backend Customer mapping
// Only fields supported by the supplied API contract.
// --------------------------------------------------

export function toBackendCustomer(customer = {}) {
    return {
        customerId: customer.customerId?.trim() ?? '',
        customerName: customer.customerName?.trim() ?? '',
        customerAddress: customer.address?.trim() ?? '',
        contactPersonName: customer.contactPersonName?.trim() ?? '',
        contactMobile: customer.mobile?.trim() ?? '',
        contactEmail: customer.email?.trim() ?? ''
    }
}

// --------------------------------------------------
// Create Customer Draft
// POST /customers/draft
// Authorization: Bearer <Maker JWT>
// --------------------------------------------------

export async function createCustomerDraft(customer) {
    try {
        const response = await api.post(
            '/customers/draft',
            toBackendCustomer(customer)
        )

        const result = unwrapResponse(response)

        return result?.internalId || result?.id
            ? fromBackendCustomer(result)
            : result
    } catch (error) {
        throw new Error(getErrorMessage(error))
    }
}

// --------------------------------------------------
// Submit Customer Draft
// POST /customers/{id}/submit
// Authorization: Bearer <Maker JWT>
// --------------------------------------------------

export async function submitCustomerDraft(id) {
    try {
        if (!id) {
            throw new Error('Customer internal ID is required to submit draft.')
        }

        const response = await api.post(`/customers/${id}/submit`)
        return unwrapResponse(response)
    } catch (error) {
        throw new Error(getErrorMessage(error))
    }
}

// --------------------------------------------------
// Get Customer Details
// GET /customers/{id}
// --------------------------------------------------

export async function getCustomerById(id) {
    try {
        const response = await api.get(`/customers/${id}`)
        const customer = unwrapResponse(response)

        return fromBackendCustomer(customer)
    } catch (error) {
        throw new Error(getErrorMessage(error))
    }
}

// --------------------------------------------------
// Search Customer by Customer ID
// GET /customers/search?customerId=...
// --------------------------------------------------

export async function searchCustomerById(customerId) {
    try {
        const response = await api.get('/customers/search', {
            params: { customerId }
        })

        const result = unwrapResponse(response)

        if (Array.isArray(result)) {
            return result.map(fromBackendCustomer)
        }

        return result ? fromBackendCustomer(result) : null
    } catch (error) {
        throw new Error(getErrorMessage(error))
    }
}

// --------------------------------------------------
// Search Customer by Customer Name
// GET /customers/search?customerName=...
// --------------------------------------------------

export async function searchCustomerByName(customerName) {
    try {
        const response = await api.get('/customers/search', {
            params: { customerName }
        })

        const result = unwrapResponse(response)

        if (Array.isArray(result)) {
            return result.map(fromBackendCustomer)
        }

        return result ? fromBackendCustomer(result) : null
    } catch (error) {
        throw new Error(getErrorMessage(error))
    }
}

// --------------------------------------------------
// Modify Customer
// POST /customers/{id}/modify
// --------------------------------------------------

export async function modifyCustomer(id, customer) {
    try {
        if (!id) {
            throw new Error('Customer internal ID is required.')
        }

        const response = await api.post(
            `/customers/${id}/modify`,
            toBackendCustomer(customer)
        )

        return unwrapResponse(response)
    } catch (error) {
        throw new Error(getErrorMessage(error))
    }
}

// --------------------------------------------------
// Get Pending Customer Approvals
// GET /approvals/pending
// Customer requests identified by CUS- reference.
// --------------------------------------------------

export async function getPendingCustomerApprovals() {
    try {
        const response = await api.get('/approvals/pending')
        const result = unwrapResponse(response)

        const approvals = Array.isArray(result) ? result : []

        const customerApprovals = approvals.filter(item =>
            item.referenceNo?.startsWith('CUS-')
        )

        const detailedApprovals = await Promise.all(
            customerApprovals.map(async item => {
                let customer = {}

                try {
                    customer = await getCustomerById(
                        item.customerInternalId
                    )
                } catch (error) {
                    console.error(
                        `Unable to load Customer ${item.customerInternalId}:`,
                        error.message
                    )
                }

                return {
                    id: String(item.requestId),
                    requestId: item.requestId,
                    referenceNo: item.referenceNo,

                    customerInternalId: item.customerInternalId,
                    customerRecordId: String(item.customerInternalId),

                    customerId: customer.customerId ?? '',
                    customerName: customer.customerName ?? '',

                    masterType: 'CUSTOMER',
                    requestType: item.action,

                    status:
                        item.status === 'PENDING'
                            ? 'PENDING_APPROVAL'
                            : item.status,

                    makerId: item.makerId,
                    makerName: item.makerId,
                    submittedAt: item.makerAt,

                    checkerId: item.checkerId,
                    checkerAt: item.checkerAt,
                    reason: item.reason,
                    checkerRemarks: item.checkerRemarks,

                    proposedValues: customer,
                    oldValues: {},

                    customer
                }
            })
        )

        return detailedApprovals
    } catch (error) {
        throw new Error(getErrorMessage(error))
    }
}

// --------------------------------------------------
// Approve Customer Request
// POST /approvals/{requestId}/approve
// Authorization: Bearer <Checker JWT>
// --------------------------------------------------

export async function approveCustomerRequest(requestId, remarks = '') {
    try {
        if (!requestId) {
            throw new Error('Approval request ID is required.')
        }

        const response = await api.post(
            `/approvals/${requestId}/approve`,
            { remarks }
        )

        return unwrapResponse(response)
    } catch (error) {
        throw new Error(getErrorMessage(error))
    }
}

// --------------------------------------------------
// Customer History
// GET /customers/{id}/history
// --------------------------------------------------

export async function getCustomerHistory(id) {
    try {
        if (!id) {
            throw new Error('Customer internal ID is required.')
        }

        const response = await api.get(`/customers/${id}/history`)
        return unwrapResponse(response)
    } catch (error) {
        throw new Error(getErrorMessage(error))
    }
}

// --------------------------------------------------
// Error helper for components
// --------------------------------------------------

export { getErrorMessage }


// --------------------------------------------------
// GET ALL CUSTOMERS
// --------------------------------------------------

export async function getCustomers() {
  const response = await api.get('/customers/search')
  const payload = unwrapResponse(response)

  const rows = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.data)
      ? payload.data
      : Array.isArray(payload?.records)
        ? payload.records
        : []

  return rows.map(customer => {
    const mapped = fromBackendCustomer(customer)

    return {
      ...mapped,
      id: customer.internalId ?? customer.id ?? mapped.id,
      internalId: customer.internalId ?? customer.id ?? mapped.internalId,
      customerId: customer.customerId ?? '',
      customerName: customer.customerName ?? '',
      address: customer.customerAddress ?? customer.address ?? '',
      contactPersonName: customer.contactPersonName ?? '',
      mobile: customer.contactMobile ?? customer.mobile ?? '',
      email: customer.contactEmail ?? customer.email ?? '',
      status: customer.status ?? mapped.status ?? '',
      mappings: Array.isArray(customer.mappings)
        ? customer.mappings
        : []
    }
  })
}
