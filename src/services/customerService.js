import apiClient from './apiClient'

// Proposed API contract examples. Confirm endpoint paths with the Spring Boot backend.
export const getCustomers = () => apiClient.get('/customers')
export const getCustomerById = id => apiClient.get(`/customers/${id}`)
export const createCustomer = payload => apiClient.post('/customers', payload)
export const updateCustomer = (id, payload) => apiClient.put(`/customers/${id}`, payload)
export const submitCustomerForApproval = (id, payload) => apiClient.post(`/customers/${id}/submit`, payload)
export const getCustomerRequests = () => apiClient.get('/customers/approval-requests')
export const decideCustomerRequest = (requestId, payload) => apiClient.post(`/customers/approval-requests/${requestId}/decision`, payload)

export const addCustomerSchemeMapping = (id, payload) => apiClient.post(`/customers/${id}/scheme-mappings`, payload)
export const requestCustomerStatusChange = (id, payload) => apiClient.post(`/customers/${id}/status-change`, payload)
export const requestCustomerMappingEndDate = (id, mappingId, payload) => apiClient.post(`/customers/${id}/scheme-mappings/${mappingId}/end-date`, payload)
