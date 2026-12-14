const styles = {
  Active: 'success', 'Pending Approval': 'warning', Draft: 'neutral',
  Inactive: 'muted', Expired: 'danger', 'Pending Change': 'info', Discarded: 'danger'
}
export default function Badge({ children }) {
  return <span className={`badge badge-${styles[children] || 'neutral'}`}>{children}</span>
}