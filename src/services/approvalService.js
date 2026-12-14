import apiClient from './apiClient'

export const getApprovalQueue = () => apiClient.get('/approvals/queue')
export const getApprovalRequest = requestId => apiClient.get(`/approvals/${requestId}`)
export const approveRequest = (requestId, payload) =>
  apiClient.post(`/approvals/${requestId}/approve`, payload)
export const rejectRequest = (requestId, payload) =>
  apiClient.post(`/approvals/${requestId}/reject`, payload)
