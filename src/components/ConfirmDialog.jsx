
import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, X } from 'lucide-react'

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  onConfirm,
  onCancel,
  danger = false
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={onCancel}
        >
          <motion.div
            className="confirm-card"
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12 }}
            onMouseDown={e => e.stopPropagation()}
          >
            <button
              className="icon-btn modal-x"
              onClick={onCancel}
              type="button"
            >
              <X size={18} />
            </button>

            <div className={`confirm-icon ${danger ? 'danger' : ''}`}>
              <AlertTriangle size={22} />
            </div>

            <h3>{title}</h3>
            <p>{message}</p>

            <div className="dialog-actions">
              <button
                className="btn btn-outline"
                onClick={onCancel}
                type="button"
              >
                {cancelText}
              </button>

              <button
                className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`}
                onClick={onConfirm}
                type="button"
              >
                {confirmText}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}