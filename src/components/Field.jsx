export default function Field({ label, required, error, hint, children, className = '' }) {
  return <div className={`field ${className}`}>
    <label className="field-label">{label}{required && <span className="required"> *</span>}</label>
    {children}
    {error && <div className="field-error">{error}</div>}
    {!error && hint && <div className="field-hint">{hint}</div>}
  </div>
}