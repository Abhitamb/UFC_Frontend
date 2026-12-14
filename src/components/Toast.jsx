import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react'
const icons = { success: CheckCircle2, error: AlertCircle, info: Info }
export default function Toast({ toast, onClose }) {
  const Icon = icons[toast?.type || 'info']
  return <AnimatePresence>
    {toast && <motion.div className={`toast toast-${toast.type || 'info'}`} initial={{ opacity: 0, y: 18, scale: .97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12 }} role="status">
      <Icon size={19}/><span>{toast.message}</span><button className="icon-btn toast-close" onClick={onClose} aria-label="Close"><X size={16}/></button>
    </motion.div>}
  </AnimatePresence>
}