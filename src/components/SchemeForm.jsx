
import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowLeft,
  Save,
  Send,
  X,
  UploadCloud,
  FileText,
  Trash2,
  AlertTriangle,
  Info
} from 'lucide-react'

import Field from './Field'
import ConfirmDialog from './ConfirmDialog'
import {
  validateScheme,
  validateFiles
} from '../utils/schemeValidation'
import LifecycleTrail from './LifecycleTrail'

// --------------------------------------------------
// DEFAULT FORM VALUES
// --------------------------------------------------

const blank = {
  mode: '',
  model: '',
  type: '',
  name: '',
  code: '',
  state: '',
  central: '',
  description: '',
  financialYear: '2026-27',
  startDate: '2026-04-01',
  endDate: '2027-03-31',
  componentsApplicable: 'No',
  budgetControlled: 'Yes',
  documents: []
}

// --------------------------------------------------
// DOCUMENT NORMALIZATION
// --------------------------------------------------

const normalizeDocuments = documents => {
  if (Array.isArray(documents)) {
    return documents
  }

  if (typeof documents === 'string' && documents.trim()) {
    return documents
      .split(',')
      .map(name => name.trim())
      .filter(Boolean)
      .map(name => ({
        name,
        size: 0
      }))
  }

  return []
}

// --------------------------------------------------
// SCHEME FORM NORMALIZATION
// --------------------------------------------------

const normalizeSchemeForm = source => {
  const data = source || {}

  return {
    ...blank,
    ...data,

    // Backend fields -> Frontend fields
    mode: data.mode ?? data.schemeMode ?? '',
    model: data.model ?? data.pfmsModelType ?? '',
    type: data.type ?? data.schemeType ?? '',
    name: data.name ?? data.schemeName ?? '',
    code: data.code ?? data.schemeCode ?? '',

    state: data.state ?? data.stateContribution ?? '',
    central: data.central ?? data.centralContribution ?? '',

    description: data.description ?? '',

    financialYear:
      data.financialYear ?? data.fy ?? blank.financialYear,

    startDate:
      data.startDate ?? data.effectiveFrom ?? blank.startDate,

    endDate:
      data.endDate ?? data.effectiveTo ?? blank.endDate,

    componentsApplicable:
      data.componentsApplicable ?? blank.componentsApplicable,

    budgetControlled:
      data.budgetControlled ?? blank.budgetControlled,

    documents: normalizeDocuments(
      data.documents ?? data.documentUpload
    )
  }
}

// --------------------------------------------------
// MAIN COMPONENT
// --------------------------------------------------

export default function SchemeForm({
  initial,
  schemes = [],
  requests = [],
  onCancel,
  onSave,
  onSubmit,
  notify
}) {
  const editing = Boolean(initial)

  const [form, setForm] = useState(() =>
    normalizeSchemeForm(initial)
  )

  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})
  const [modeWarning, setModeWarning] = useState(false)
  const [fileErrors, setFileErrors] = useState([])
  const [confirmation, setConfirmation] = useState(null)

  // --------------------------------------------------
  // REFRESH FORM WHEN SELECTED SCHEME CHANGES
  // --------------------------------------------------

  useEffect(() => {
    setForm(normalizeSchemeForm(initial))
    setErrors({})
    setTouched({})
    setFileErrors([])
    setModeWarning(false)
    setConfirmation(null)
  }, [initial])

  // --------------------------------------------------
  // CONTRIBUTION TOTAL
  // --------------------------------------------------

  const total = useMemo(() => {
    const a = Number(form.state)
    const b = Number(form.central)

    return (
      (Number.isFinite(a) ? a : 0) +
      (Number.isFinite(b) ? b : 0)
    )
  }, [form.state, form.central])

  // --------------------------------------------------
  // FIELD UPDATE
  // --------------------------------------------------

  const set = (key, value) => {
    setForm(previous => ({
      ...previous,
      [key]: value
    }))
  }

  // --------------------------------------------------
  // LIVE VALIDATION
  // --------------------------------------------------

  useEffect(() => {
    setErrors(
      validateScheme(
        form,
        schemes,
        initial?.id ?? initial?.schemeId
      )
    )
  }, [form, schemes, initial])

  // --------------------------------------------------
  // SCHEME MODE CHANGE
  // --------------------------------------------------

  const updateMode = value => {
    if (
      form.mode === 'PFMS' &&
      value === 'NON-PFMS' &&
      (form.model || form.type)
    ) {
      setModeWarning(true)
      return
    }

    setForm(previous => ({
      ...previous,
      mode: value,
      model: value === 'PFMS' ? previous.model : '',
      type: value === 'PFMS' ? previous.type : ''
    }))
  }

  const confirmModeChange = () => {
    setForm(previous => ({
      ...previous,
      mode: 'NON-PFMS',
      model: '',
      type: ''
    }))

    setModeWarning(false)

    notify(
      'PFMS Model Type and Scheme Type were cleared.',
      'info'
    )
  }

  // --------------------------------------------------
  // DOCUMENT UPLOAD
  // --------------------------------------------------

  const handleFiles = event => {
    const selected = Array.from(event.target.files || [])
    const problems = validateFiles(selected)

    setFileErrors(problems)

    if (problems.length) {
      notify(problems[0], 'error')
      event.target.value = ''
      return
    }

    set(
      'documents',
      [
        ...normalizeDocuments(form.documents),
        ...selected.map(file => ({
          name: file.name,
          size: file.size,
          file
        }))
      ]
    )

    event.target.value = ''
  }

  const removeFile = index => {
    set(
      'documents',
      normalizeDocuments(form.documents).filter(
        (_, i) => i !== index
      )
    )
  }

  // --------------------------------------------------
  // TOUCH FIELD
  // --------------------------------------------------

  const touch = key => {
    setTouched(previous => ({
      ...previous,
      [key]: true
    }))
  }

  const shownError = key =>
    touched[key] ? errors[key] : ''

  // --------------------------------------------------
  // CONFIRMATION ACTIONS
  // --------------------------------------------------

  const askSaveDraft = () =>
    setConfirmation('draft')

  const askCancel = () =>
    setConfirmation('cancel')

  const confirmSaveDraft = () => {
    setConfirmation(null)

    onSave({
      ...form,
      status: 'Draft'
    })
  }

  const confirmCancel = () => {
    setConfirmation(null)
    onCancel()
  }

  // --------------------------------------------------
  // SUBMIT FOR APPROVAL
  // --------------------------------------------------

  const submit = () => {
    const next = validateScheme(
      form,
      schemes,
      initial?.id ?? initial?.schemeId
    )

    console.log('Submitting scheme:', form)
    console.log('Validation errors:', next)

    setErrors(next)

    setTouched(
      Object.fromEntries(
        Object.keys(next).map(key => [key, true])
      )
    )

    if (Object.keys(next).length > 0) {
      notify(
        'Please correct the highlighted fields before submitting.',
        'error'
      )
      return
    }

    onSubmit({
      ...form,
      status: 'Pending Approval'
    })
  }

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <>
      <motion.section
        className="form-page"
        initial={{ opacity: 0, x: 16 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -12 }}
        transition={{ duration: 0.22 }}
      >

        {/* PAGE HEADING */}

        <div className="form-page-heading">
          <button
            className="back-link"
            onClick={askCancel}
            type="button"
          >
            <ArrowLeft size={17} />
            Back to Scheme List
          </button>

          <div className="form-heading-row">
            <div>
              <div className="eyebrow">
                {editing
                  ? 'SCHEME CONFIGURATION'
                  : 'MASTER MANAGEMENT'}
              </div>

              <h1>
                {editing ? 'Edit Scheme' : 'Add New Scheme'}
              </h1>

              <p>
                {editing
                  ? 'Update scheme information. Changes take effect after Checker approval.'
                  : 'Enter the scheme details to create a new Scheme Master record.'}
              </p>
            </div>

            <span className="required-legend">
              <i>*</i> Mandatory fields
            </span>
          </div>
        </div>

        <div className="form-layout">

          <div className="form-main">

            {/* SECTION 01: BASIC INFORMATION */}

            <div className="panel form-card">
              <div className="form-card-title">
                <div className="section-number">01</div>
                <div>
                  <h2>Scheme Basic Information</h2>
                  <p>
                    Choose the scheme mode and enter its identifying details.
                  </p>
                </div>
              </div>

              <div className="form-grid two">

                <Field
                  label="Scheme Mode"
                  required
                  error={shownError('mode')}
                >
                  <select
                    className="control"
                    value={form.mode}
                    onChange={e => updateMode(e.target.value)}
                    onBlur={() => touch('mode')}
                  >
                    <option value="">Select Scheme Mode</option>
                    <option value="PFMS">PFMS</option>
                    <option value="NON-PFMS">NON-PFMS</option>
                  </select>
                </Field>

                {form.mode === 'PFMS' && (
                  <Field
                    label="PFMS Model Type"
                    required
                    error={shownError('model')}
                  >
                    <select
                      className="control"
                      value={form.model}
                      onChange={e => {
                        set('model', e.target.value)
                        set('type', '')
                      }}
                      onBlur={() => touch('model')}
                    >
                      <option value="">Select PFMS Model</option>
                      <option>SNA Model-I (MIS)</option>
                      <option>SNA Model-II</option>
                    </select>
                  </Field>
                )}

                {form.mode === 'PFMS' && form.model && (
                  <Field
                    label="Scheme Type"
                    required
                    error={shownError('type')}
                  >
                    <select
                      className="control"
                      value={form.type}
                      onChange={e => set('type', e.target.value)}
                      onBlur={() => touch('type')}
                    >
                      <option value="">Select Scheme Type</option>
                      <option>DBT</option>
                      <option>Non-DBT</option>
                    </select>
                  </Field>
                )}

                <Field
                  label="Scheme Name"
                  required
                  error={shownError('name')}
                >
                  <input
                    className="control"
                    value={form.name}
                    maxLength={250}
                    placeholder="Enter scheme name"
                    onChange={e => set('name', e.target.value)}
                    onBlur={() => touch('name')}
                  />

                  <div className="char-count">
                    {form.name.length}/250 characters
                  </div>
                </Field>

                <Field
                  label="Scheme Code"
                  required
                  error={shownError('code')}
                  hint="Up to 20 characters. Allowed: letters, numbers, hyphen (-), underscore (_) and slash (/)."
                >
                  <input
                    className="control uppercase"
                    value={form.code}
                    maxLength={20}
                    placeholder="e.g. RHA/2026-27"
                    onChange={e =>
                      set('code', e.target.value.toUpperCase())
                    }
                    onBlur={() => touch('code')}
                  />
                </Field>

              </div>

              <AnimatePresence>
                {modeWarning && (
                  <motion.div
                    className="inline-warning"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                  >
                    <AlertTriangle size={17} />

                    <div>
                      <b>Change Scheme Mode?</b>

                      <p>
                        Changing to NON-PFMS will clear the selected PFMS Model Type and Scheme Type.
                      </p>

                      <div>
                        <button
                          className="btn btn-sm btn-outline"
                          onClick={() => setModeWarning(false)}
                          type="button"
                        >
                          Keep PFMS
                        </button>

                        <button
                          className="btn btn-sm btn-warning"
                          onClick={confirmModeChange}
                          type="button"
                        >
                          Change to NON-PFMS
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {form.mode === 'NON-PFMS' && (
                <div className="conditional-note">
                  <Info size={15} />
                  PFMS Model Type and Scheme Type are not applicable for NON-PFMS schemes.
                </div>
              )}
            </div>

            {/* SECTION 02: CONTRIBUTION */}

            <div className="panel form-card">
              <div className="form-card-title">
                <div className="section-number">02</div>
                <div>
                  <h2>Contribution Details</h2>
                  <p>
                    Define how the scheme cost is shared between the State and Central Government.
                  </p>
                </div>
              </div>

              <div className="form-grid two">

                <Field
                  label="State Contribution (%)"
                  required
                  error={shownError('state')}
                >
                  <div className="input-suffix">
                    <input
                      className="control"
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      value={form.state}
                      placeholder="0.00"
                      onChange={e => set('state', e.target.value)}
                      onBlur={() => touch('state')}
                    />
                    <span>%</span>
                  </div>
                </Field>

                <Field
                  label="Central Contribution (%)"
                  required
                  error={shownError('central')}
                >
                  <div className="input-suffix">
                    <input
                      className="control"
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      value={form.central}
                      placeholder="0.00"
                      onChange={e => set('central', e.target.value)}
                      onBlur={() => touch('central')}
                    />
                    <span>%</span>
                  </div>
                </Field>

              </div>

              <div
                className={`contribution-meter ${Math.round(total * 100) / 100 === 100
                    ? 'valid'
                    : 'invalid'
                  }`}
              >
                <div className="meter-head">
                  <span>Total Contribution</span>

                  <strong>
                    {Number.isFinite(total)
                      ? Number(total.toFixed(2))
                      : 0}%

                    <small>
                      {Math.round(total * 100) / 100 === 100
                        ? '✓ Valid'
                        : '· Must equal 100%'}
                    </small>
                  </strong>
                </div>

                <div className="meter-track">
                  <motion.div
                    className="meter-fill state-fill"
                    animate={{
                      width: `${Math.min(
                        100,
                        Math.max(0, Number(form.state) || 0)
                      )}%`
                    }}
                  />

                  <motion.div
                    className="meter-fill central-fill"
                    animate={{
                      width: `${Math.min(
                        100,
                        Math.max(0, Number(form.central) || 0)
                      )}%`
                    }}
                  />
                </div>

                <div className="meter-legend">
                  <span>
                    <i className="legend-state" />
                    State {form.state || 0}%
                  </span>

                  <span>
                    <i className="legend-central" />
                    Central {form.central || 0}%
                  </span>
                </div>

                {shownError('contribution') && (
                  <div className="field-error">
                    {errors.contribution}
                  </div>
                )}
              </div>
            </div>

            {/* SECTION 03: DESCRIPTION */}

            <div className="panel form-card">
              <div className="form-grid two">
                <Field
                  label="Description"
                  className="span-2"
                  hint="Purpose and coverage of the Scheme."
                >
                  <textarea
                    className="control textarea"
                    rows="3"
                    maxLength={1000}
                    value={form.description}
                    placeholder="Enter scheme description (optional)"
                    onChange={e =>
                      set('description', e.target.value)
                    }
                  />
                </Field>
              </div>
            </div>

            {/* SECTION 04: SUPPORTING DOCUMENTS */}

            <div className="panel form-card">
              <div className="form-card-title">
                <div className="section-number">04</div>

                <div>
                  <h2>Supporting Documents</h2>
                  <p>
                    Upload sanction orders, guidelines or approval notes.
                  </p>
                </div>

                <span className="optional-label">
                  OPTIONAL*
                </span>
              </div>

              <label className="upload-zone">
                <input
                  type="file"
                  multiple
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={handleFiles}
                />

                <div className="upload-icon">
                  <UploadCloud size={22} />
                </div>

                <b>
                  Click to upload <span>or drag and drop</span>
                </b>

                <small>
                  PDF, JPG, JPEG or PNG · Maximum 25 MB per file
                </small>
              </label>

              {fileErrors.map((error, index) => (
                <div className="field-error" key={index}>
                  {error}
                </div>
              ))}

              {normalizeDocuments(form.documents).length > 0 && (
                <div className="file-list">
                  {normalizeDocuments(form.documents).map(
                    (file, index) => (
                      <div
                        className="file-item"
                        key={`${file.name}-${index}`}
                      >
                        <div className="file-icon">
                          <FileText size={18} />
                        </div>

                        <div>
                          <b>{file.name}</b>

                          <small>
                            {file.size
                              ? `${(
                                file.size /
                                1024 /
                                1024
                              ).toFixed(2)} MB`
                              : 'Attached document'}
                          </small>
                        </div>

                        <button
                          className="icon-btn"
                          onClick={() => removeFile(index)}
                          aria-label="Remove file"
                          type="button"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    )
                  )}
                </div>
              )}

              <p className="small-disclaimer">
                *Whether a document is mandatory is implementation-specific. Replacing or removing a document after approval should be handled as a modification request.
              </p>
            </div>

          </div>

          {/* RIGHT SIDEBAR */}

          <aside className="form-aside">
            <div className="panel sticky-card">

              <div className="sticky-head" />

              <LifecycleTrail
                type="SCHEME"
                record={initial}
                requests={requests}
                isNew={!initial}
              />

              <div className="aside-divider" />

              <div className="status-preview">
                <span>Record Status</span>
                <b className="draft-chip">Draft</b>
              </div>

              <div className="status-preview">
                <span>Scheme ID</span>
                <b>
                  {initial?.id || initial?.schemeId || 'Generated on save'}
                </b>
              </div>

              <div className="aside-divider" />

              <div className="aside-hint">
                <Info size={15} />
                <span>
                  On Submit, the record moves to <b>Pending Approval</b> and appears in the Checker queue.
                </span>
              </div>

            </div>
          </aside>

        </div>

        {/* BOTTOM ACTION BAR */}

        <div className="form-actionbar">
          <div className="actionbar-note">
            <span className="required">*</span>
            Required fields must be completed before Submit.
          </div>

          <div className="action-buttons">

            <button
              className="btn btn-outline"
              onClick={askCancel}
              type="button"
            >
              <X size={16} />
              Cancel
            </button>

            <button
              className="btn btn-outline"
              onClick={askSaveDraft}
              type="button"
            >
              <Save size={16} />
              Save as Draft
            </button>

            <button
              className="btn btn-primary"
              onClick={submit}
              type="button"
            >
              <Send size={16} />
              Submit for Approval
            </button>

          </div>
        </div>

      </motion.section>

      {/* CONFIRMATION DIALOG */}

      <ConfirmDialog
        open={Boolean(confirmation)}
        title={
          confirmation === 'draft'
            ? 'Save Scheme as Draft?'
            : 'Cancel Scheme Creation?'
        }
        message={
          confirmation === 'draft'
            ? 'Do you want to save this Scheme as a Draft?'
            : 'Are you sure you want to leave this page? Unsaved changes will be lost.'
        }
        confirmText={
          confirmation === 'draft'
            ? 'Yes, Save Draft'
            : 'Yes, Cancel'
        }
        cancelText="No"
        danger={confirmation === 'cancel'}
        onCancel={() => setConfirmation(null)}
        onConfirm={
          confirmation === 'draft'
            ? confirmSaveDraft
            : confirmCancel
        }
      />

    </>
  )
}
