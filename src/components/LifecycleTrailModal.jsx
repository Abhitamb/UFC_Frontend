import { X, Clock3 } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import LifecycleTrail from './LifecycleTrail'

export default function LifecycleTrailModal({
  open, onClose, type, record, requests = [],
  history = [], loading = false, error = ''
}) {
  const isCustomer = type === 'CUSTOMER'
  const name = isCustomer
    ? record?.customerName
    : record?.name ?? record?.schemeName
  const recordId = isCustomer
    ? record?.customerId ?? record?.id
    : record?.id ?? record?.schemeId

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="lifecycle-modal-overlay"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onMouseDown={onClose}>
          <motion.div className="lifecycle-modal" role="dialog" aria-modal="true"
            aria-labelledby="lifecycle-modal-title"
            initial={{ opacity: 0, scale: 0.97, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 12 }}
            transition={{ duration: 0.18 }}
            onMouseDown={event => event.stopPropagation()}>
            <header className="lifecycle-modal-header">
              <div className="lifecycle-modal-heading">
                <span className="lifecycle-modal-icon"><Clock3 size={20}/></span>
                <div>
                  <h2 id="lifecycle-modal-title">History &amp; Lifecycle</h2>
                  <p>{isCustomer ? 'Customer Master' : 'Scheme Master'} activity trail</p>
                </div>
              </div>
              <button type="button" className="lifecycle-modal-close" onClick={onClose} aria-label="Close"><X size={19}/></button>
            </header>
            <div className="lifecycle-modal-record">
              <div><small>{isCustomer ? 'CUSTOMER NAME' : 'SCHEME NAME'}</small><strong>{name || '—'}</strong></div>
              <div><small>RECORD ID</small><strong>{recordId || '—'}</strong></div>
              <div><small>STATUS</small><strong>{record?.status || '—'}</strong></div>
            </div>
            <div className="lifecycle-modal-body">
              <LifecycleTrail type={type} record={record} requests={requests}
                history={history} loading={loading} error={error}/>
            </div>
            <footer className="lifecycle-modal-footer">
              <button type="button" className="btn btn-outline" onClick={onClose}>Close</button>
            </footer>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
