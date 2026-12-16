
import api from './api'

// --------------------------------------------------
// Response helpers
// --------------------------------------------------

function unwrapResponse(response) {
    return response?.data?.data ?? response?.data ?? response
}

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
        response?.detail ||
        error?.message ||
        'Something went wrong. Please try again.'
    )
}

function getArray(payload) {
    if (Array.isArray(payload)) return payload

    const result =
        payload?.records ??
        payload?.content ??
        payload?.approvals ??
        payload?.data ??
        []

    return Array.isArray(result) ? result : []
}

// --------------------------------------------------
// Backend -> Frontend Customer mapping
// --------------------------------------------------

export function fromBackendCustomer(customer = {}) {
    const customerPk =
        customer.customerPk ??
        customer.internalId ??
        customer.id ??
        null

    return {
        id: customerPk,
        customerPk,
        internalId:
            customer.internalId ??
            customer.id ??
            customerPk,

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
// --------------------------------------------------

export async function createCustomerDraft(customer) {
    try {
        const response = await api.post(
            '/customers/draft',
            toBackendCustomer(customer)
        )

        const result = unwrapResponse(response)

        return result && (
            result.internalId != null ||
            result.customerPk != null ||
            result.id != null
        )
            ? fromBackendCustomer(result)
            : result
    } catch (error) {
        throw new Error(getErrorMessage(error))
    }
}

// --------------------------------------------------
// Update Customer Draft
// PUT /customers/{id}/draft
// --------------------------------------------------

export async function updateCustomerDraft(id, customer) {
    try {
        if (!id) {
            throw new Error(
                'Customer internal ID is required to update draft.'
            )
        }

        const response = await api.put(
            `/customers/${id}/draft`,
            toBackendCustomer(customer)
        )

        const result = unwrapResponse(response)

        return result && typeof result === 'object'
            ? fromBackendCustomer(result)
            : result
    } catch (error) {
        throw new Error(getErrorMessage(error))
    }
}

// --------------------------------------------------
// Submit Customer Draft
// POST /customers/{id}/submit
// --------------------------------------------------

export async function submitCustomerDraft(id) {
    try {
        if (!id) {
            throw new Error(
                'Customer internal ID is required to submit draft.'
            )
        }

        const response = await api.post(
            `/customers/${id}/submit`
        )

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
        if (!id) {
            throw new Error('Customer internal ID is required.')
        }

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

        return result
            ? fromBackendCustomer(result)
            : null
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

        return result
            ? fromBackendCustomer(result)
            : null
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
// --------------------------------------------------

export async function getPendingCustomerApprovals() {
    try {
        const response = await api.get('/approvals/pending')
        const result = unwrapResponse(response)
        const approvals = getArray(result)

        const customerApprovals = approvals.filter(item => {
            const reference = String(
                item.referenceNo ??
                item.referenceNumber ??
                ''
            ).toUpperCase()

            const type = String(
                item.masterType ??
                item.module ??
                item.entityType ??
                ''
            ).toUpperCase()

            return (
                type === 'CUSTOMER' ||
                reference.startsWith('CUS-') ||
                item.customerInternalId != null ||
                item.customer != null
            )
        })

        return Promise.all(
            customerApprovals.map(async item => {
                const approvalId =
                    item.requestId ??
                    item.approvalId ??
                    item.id

                const customerInternalId =
                    item.customerInternalId ??
                    item.entityId ??
                    item.masterId ??
                    item.referenceId

                let customer =
                    item.customer ??
                    item.proposedValues ??
                    item.customerDetails ??
                    {}

                if (customerInternalId) {
                    try {
                        customer = await getCustomerById(
                            customerInternalId
                        )
                    } catch (error) {
                        console.warn(
                            `Unable to load Customer ${customerInternalId}:`,
                            error.message
                        )
                    }
                }

                const rawStatus = String(
                    item.status ?? 'PENDING'
                ).trim().toUpperCase()

                const status = [
                    'PENDING',
                    'PENDING_APPROVAL',
                    'PENDING APPROVAL'
                ].includes(rawStatus)
                    ? 'PENDING_APPROVAL'
                    : rawStatus

                return {
                    ...item,

                    id: String(approvalId ?? ''),
                    requestId: approvalId,
                    approvalId,

                    referenceNo:
                        item.referenceNo ??
                        item.referenceNumber ??
                        '',

                    customerInternalId,

                    customerRecordId:
                        customerInternalId == null
                            ? ''
                            : String(customerInternalId),

                    customerId:
                        customer.customerId ??
                        item.customerId ??
                        '',

                    customerName:
                        customer.customerName ??
                        item.customerName ??
                        '',

                    masterType: 'CUSTOMER',

                    requestType:
                        item.action ??
                        item.requestType ??
                        item.operation ??
                        'CREATE',

                    status,

                    makerId:
                        item.makerId ??
                        item.createdBy ??
                        '',

                    makerName:
                        item.makerName ??
                        item.makerId ??
                        item.createdBy ??
                        '—',

                    createdAt:
                        item.createdAt ??
                        item.createdOn ??
                        item.makerAt ??
                        '',

                    submittedAt:
                        item.submittedAt ??
                        item.submittedOn ??
                        item.makerAt ??
                        item.createdAt ??
                        '',

                    checkerId: item.checkerId ?? '',

                    checkerAt:
                        item.checkerAt ??
                        item.actionAt ??
                        '',

                    checkerRemarks:
                        item.checkerRemarks ??
                        item.remarks ??
                        '',

                    proposedValues:
                        item.proposedValues ??
                        customer,

                    oldValues:
                        item.oldValues ?? {},

                    customer
                }
            })
        )
    } catch (error) {
        throw new Error(getErrorMessage(error))
    }
}

// --------------------------------------------------
// Approve Customer Request
// POST /approvals/{requestId}/approve
// --------------------------------------------------

export async function approveCustomerRequest(
    requestId,
    remarks = ''
) {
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
// Reject Customer Request
// POST /approvals/{requestId}/reject
// --------------------------------------------------

export async function rejectCustomerRequest(
    requestId,
    remarks = ''
) {
    try {
        if (!requestId) {
            throw new Error('Approval request ID is required.')
        }

        if (!remarks.trim()) {
            throw new Error(
                'Remarks are required to reject a Customer request.'
            )
        }

        const response = await api.post(
            `/approvals/${requestId}/reject`,
            { remarks: remarks.trim() }
        )

        return unwrapResponse(response)
    } catch (error) {
        throw new Error(getErrorMessage(error))
    }
}

// ==================================================
// CUSTOMER - SCHEME MAPPING APIs
// ==================================================

// --------------------------------------------------
// Create Customer-Scheme Mapping Request
// POST /customer-scheme-mapping/requests
// --------------------------------------------------

export async function createCustomerSchemeMappingRequest({
    customerPk,
    schemeId,
    effectiveFrom,
    effectiveTo = null,
    requestReason = 'Initial Customer-Scheme mapping request'
}) {
    try {
        if (!customerPk) {
            throw new Error(
                'Customer primary key is required for mapping.'
            )
        }

        if (!schemeId) {
            throw new Error(
                'Scheme ID is required for mapping.'
            )
        }

        if (!effectiveFrom) {
            throw new Error(
                'Mapping Effective From date is required.'
            )
        }

        const payload = {
            customerPk: Number(customerPk),
            schemeId: Number(schemeId),
            effectiveFrom,
            effectiveTo: effectiveTo || null,
            requestReason
        }

        const response = await api.post(
            '/customer-scheme-mapping/requests',
            payload
        )

        const result = unwrapResponse(response)

        return result?.approval ?? result
    } catch (error) {
        throw new Error(getErrorMessage(error))
    }
}

// --------------------------------------------------
// Get Pending Customer-Scheme Mapping Approvals
// GET /customer-scheme-mapping/approvals/pending
// --------------------------------------------------

export async function getPendingCustomerSchemeMappingApprovals() {
    try {
        const response = await api.get(
            '/customer-scheme-mapping/approvals/pending'
        )

        const result = unwrapResponse(response)

        return getArray(result).map(item => ({
            ...item,

            approvalPk:
                item.approvalPk ??
                item.approvalId ??
                item.id,

            customerPk:
                item.customerPk ??
                item.customerInternalId,

            schemeId:
                item.schemeId ??
                item.schemePk,

            status: String(
                item.requestStatus ??
                item.status ??
                ''
            ).trim().toUpperCase(),

            masterType: 'CUSTOMER_SCHEME_MAPPING'
        }))
    } catch (error) {
        throw new Error(getErrorMessage(error))
    }
}

// --------------------------------------------------
// Decide Customer-Scheme Mapping Approval
// POST /customer-scheme-mapping/decide
// --------------------------------------------------

export async function decideCustomerSchemeMappingApproval({
    approvalPk,
    decision,
    checkerRemarks
}) {
    try {
        if (!approvalPk) {
            throw new Error(
                'Mapping approval ID is required.'
            )
        }

        const normalizedDecision = String(
            decision ?? ''
        ).trim().toUpperCase()

        if (!['APPROVE', 'REJECT'].includes(normalizedDecision)) {
            throw new Error(
                'Mapping decision must be APPROVE or REJECT.'
            )
        }

        if (!checkerRemarks?.trim()) {
            throw new Error(
                'Checker remarks are mandatory for mapping decisions.'
            )
        }

        const response = await api.post(
            '/customer-scheme-mapping/decide',
            {
                approvalPk: Number(approvalPk),
                decision: normalizedDecision,
                checkerRemarks: checkerRemarks.trim()
            }
        )

        return unwrapResponse(response)
    } catch (error) {
        throw new Error(getErrorMessage(error))
    }
}

// --------------------------------------------------
// Get mappings for a Customer
// GET /customer-scheme-mapping/customer/{customerPk}
// --------------------------------------------------

export async function getCustomerSchemeMappings(customerPk) {
    try {
        if (!customerPk) {
            throw new Error(
                'Customer primary key is required.'
            )
        }

        const response = await api.get(
            `/customer-scheme-mapping/customer/${encodeURIComponent(customerPk)}`
        )

        return unwrapResponse(response)
    } catch (error) {
        throw new Error(getErrorMessage(error))
    }
}

// --------------------------------------------------
// Get mappings for a Scheme
// GET /customer-scheme-mapping/scheme/{schemeId}
// --------------------------------------------------

export async function getSchemeCustomerMappings(schemeId) {
    try {
        if (!schemeId) {
            throw new Error('Scheme ID is required.')
        }

        const response = await api.get(
            `/customer-scheme-mapping/scheme/${encodeURIComponent(schemeId)}`
        )

        return unwrapResponse(response)
    } catch (error) {
        throw new Error(getErrorMessage(error))
    }
}

// --------------------------------------------------
// Get Customer-Scheme Mapping History
// GET /customer-scheme-mapping/{mappingId}/history
// --------------------------------------------------

export async function getCustomerSchemeMappingHistory(mappingId) {
    try {
        if (!mappingId) {
            throw new Error('Mapping ID is required.')
        }

        const response = await api.get(
            `/customer-scheme-mapping/${encodeURIComponent(mappingId)}/history`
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

        const response = await api.get(
            `/customers/${id}/history`
        )

        return unwrapResponse(response)
    } catch (error) {
        throw new Error(getErrorMessage(error))
    }
}

// --------------------------------------------------
// Get All Customers
// GET /customers/search
// --------------------------------------------------

export async function getCustomers() {
    try {
        const response = await api.get('/customers/search')
        const payload = unwrapResponse(response)

        const rows = getArray(payload)

        return rows.map(customer => {
            const mapped = fromBackendCustomer(customer)

            const customerPk =
                customer.customerPk ??
                customer.internalId ??
                customer.id ??
                null

            return {
                ...mapped,

                id: customerPk,
                customerPk,

                internalId:
                    customer.internalId ??
                    customer.id ??
                    customerPk,

                customerId: customer.customerId ?? '',
                customerName: customer.customerName ?? '',

                address:
                    customer.customerAddress ??
                    customer.address ??
                    '',

                contactPersonName:
                    customer.contactPersonName ??
                    '',

                mobile:
                    customer.contactMobile ??
                    customer.mobile ??
                    '',

                email:
                    customer.contactEmail ??
                    customer.email ??
                    '',

                status:
                    customer.status ??
                    mapped.status ??
                    '',

                mappings: Array.isArray(customer.mappings)
                    ? customer.mappings
                    : []
            }
        })
    } catch (error) {
        throw new Error(getErrorMessage(error))
    }
}

// --------------------------------------------------
// Export error helper for components
// --------------------------------------------------

export { getErrorMessage }
