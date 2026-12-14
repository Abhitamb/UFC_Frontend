import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft, Save, Send, Info, UserRoundCheck, CheckCircle2
} from 'lucide-react'
import Field from './Field'
import { validateCustomer } from '../utils/customerValidation'
import LifecycleTrail from './LifecycleTrail'

const TODAY = new Date().toISOString().slice(0, 10)

const EMPTY = {
  customerName: '',
  customerId: '',
  address: '',
  contactPersonName: '',
  mobile: '',
  email: ''
}

const createMapping = scheme => ({
  schemeId: scheme.id,
  schemeName: scheme.name,
  effectiveFrom: TODAY,
  effectiveTo: ''
})

export default function CustomerForm({
  initial,
  customers,
  schemes,
  requests = [],
  onCancel,
  onSave,
  onSubmit,
  notify
}) {
  const [mappings, setMappings] = useState([])
  const [form, setForm] = useState(EMPTY)
  const [existingCustomer, setExistingCustomer] = useState(null)
  const [existingDetailsDiffer, setExistingDetailsDiffer] = useState(false)
  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})
  const [attempted, setAttempted] = useState(false)
  const [confirmation, setConfirmation] = useState(null)

  const activeSchemes = useMemo(
    () => schemes.filter(scheme => scheme.status === 'Active'),
    [schemes]
  )

  const isEdit = Boolean(initial)
  const fieldsEnabled = mappings.length > 0
  const profileReadOnly = Boolean(existingCustomer && !isEdit)

  useEffect(() => {
    if (!initial) return

    // const activeMappings = (initial.mappings || [])
    //   .filter(mapping =>
    //     mapping.status !== 'ENDED' &&
    //     activeSchemes.some(scheme => scheme.id === mapping.schemeId)
    //   )
    const activeMappings = (initial.mappings || [])
      .filter(mapping =>
        mapping.status !== 'ENDED' &&
        activeSchemes.some(scheme => scheme.id === mapping.schemeId)
      )

    // Reopen every mapping on a Draft. For an existing approved Customer
    // modification, retain the original single-mapping edit behaviour.
    const mappingsToLoad = initial.status === 'Draft'
      ? activeMappings
      : activeMappings.slice(0, 1)

    setMappings(
      mappingsToLoad.map(mapping => ({
        schemeId: mapping.schemeId,
        schemeName:
          mapping.schemeName ||
          activeSchemes.find(scheme => scheme.id === mapping.schemeId)?.name ||
          '',
        effectiveFrom: mapping.effectiveFrom || TODAY,
        effectiveTo: mapping.effectiveTo || ''
      }))
    )

    setForm({
      customerName: initial.draftValues?.customerName || initial.customerName || '',
      customerId: initial.draftValues?.customerId || initial.customerId || '',
      address: initial.draftValues?.address || initial.address || '',
      contactPersonName: initial.draftValues?.contactPersonName || initial.contactPersonName || '',
      mobile: initial.draftValues?.mobile || initial.mobile || '',
      email: initial.draftValues?.email || initial.email || ''
    })
  }, [initial, activeSchemes])

  const selectedSchemeIds = mappings.map(mapping => mapping.schemeId)

  const update = (key, value) => {
    setForm(previous => ({ ...previous, [key]: value }))
    setErrors(previous => ({ ...previous, [key]: '' }))

    if (key === 'customerId' && !isEdit) {
      setExistingCustomer(null)
      setExistingDetailsDiffer(false)
    }
  }

  const updateMapping = (schemeId, key, value) => {
    setMappings(previous =>
      previous.map(mapping =>
        mapping.schemeId === schemeId
          ? { ...mapping, [key]: value }
          : mapping
      )
    )

    setErrors(previous => ({
      ...previous,
      [`mappings.${mappings.findIndex(item => item.schemeId === schemeId)}.${key}`]: ''
    }))
  }

  const toggleScheme = scheme => {
    setErrors({})

    setMappings(previous => {
      const alreadySelected = previous.some(item => item.schemeId === scheme.id)

      if (alreadySelected) {
        return previous.filter(item => item.schemeId !== scheme.id)
      }

      return [...previous, createMapping(scheme)]
    })
  }

  const getPayload = () => ({
    ...form,
    customerId: form.customerId.trim(),
    customerName: form.customerName.trim(),
    address: form.address.trim(),
    contactPersonName: form.contactPersonName.trim(),
    mobile: form.mobile.replace(/\s+/g, ''),
    email: form.email.trim(),
    mappings: mappings.map(mapping => ({
      schemeId: mapping.schemeId,
      schemeName: mapping.schemeName,
      effectiveFrom: mapping.effectiveFrom,
      effectiveTo: mapping.effectiveTo || ''
    })),
    // Legacy fields retained for older components/data.
    schemeId: mappings[0]?.schemeId || '',
    schemeName: mappings[0]?.schemeName || '',
    effectiveFrom: mappings[0]?.effectiveFrom || '',
    effectiveTo: mappings[0]?.effectiveTo || '',
    existingCustomerId: existingCustomer?.id || ''
  })

  const validateAll = () => {
    const next = validateCustomer(getPayload(), {
      customers,
      schemes,
      requests,
      editingId: initial?.id
    })

    if (existingDetailsDiffer) {
      next.customerId =
        'Entered details differ from the existing Customer record. Use Modify Customer to change the profile; this request can only add Scheme mappings (CUS-V03).'
    }

    setErrors(next)
    setAttempted(true)

    return Object.values(next).every(value => !value)
  }

  const validateField = key => {
    setTouched(previous => ({ ...previous, [key]: true }))

    const next = validateCustomer(getPayload(), {
      customers,
      schemes,
      requests,
      editingId: initial?.id
    })

    setErrors(previous => ({
      ...previous,
      [key]: next[key] || ''
    }))
  }

  const findExistingCustomer = () => {
    if (isEdit) return

    const entered = form.customerId.trim().toLowerCase()

    if (!entered) {
      setErrors(previous => ({
        ...previous,
        customerId: 'Customer ID is mandatory (CUS-V02).'
      }))
      return
    }

    const found = customers.find(
      customer => customer.customerId?.trim().toLowerCase() === entered
    )

    const pendingCreate = requests.find(request => {
      if (
        request.masterType !== 'CUSTOMER' ||
        request.status !== 'PENDING_APPROVAL' ||
        request.requestType !== 'CREATE'
      ) return false

      const requestCustomerId =
        request.customerId || request.proposedValues?.customerId

      return String(requestCustomerId || '').trim().toLowerCase() === entered
    })

    if (pendingCreate && !found) {
      setErrors(previous => ({
        ...previous,
        customerId: 'This Customer ID is already awaiting Checker approval.'
      }))
      setExistingCustomer(null)
      setExistingDetailsDiffer(false)
      return
    }

    if (!found) {
      setExistingCustomer(null)
      setExistingDetailsDiffer(false)

      const next = validateCustomer(getPayload(), {
        customers,
        schemes,
        requests
      })

      setErrors(previous => ({
        ...previous,
        customerId: next.customerId || ''
      }))
      return
    }

    if (found.status !== 'Active') {
      setErrors(previous => ({
        ...previous,
        customerId: 'Only an Active Customer can be reused for new Scheme mappings (CUS-V07).'
      }))
      setExistingCustomer(null)
      setExistingDetailsDiffer(false)
      return
    }

    // const differs = [
    //   'customerName',
    //   'address',
    //   'contactPersonName',
    //   'mobile',
    //   'email'
    // ].some(key =>
    //   String(form[key] || '').trim().toLowerCase() !==
    //   String(found[key] || '').trim().toLowerCase()
    // )
    const differs = [
      'customerName',
      'address',
      'contactPersonName',
      'mobile',
      'email'
    ].some(key =>
      String(form[key] || '').trim() &&
      String(form[key]).trim().toLowerCase() !==
      String(found[key] || '').trim().toLowerCase()
    )
    setExistingCustomer(found)
    setExistingDetailsDiffer(differs)

    setForm(previous => ({
      ...previous,
      customerName: found.customerName || '',
      customerId: found.customerId || '',
      address: found.address || '',
      contactPersonName: found.contactPersonName || '',
      mobile: found.mobile || '',
      email: found.email || ''
    }))

    notify?.(
      differs
        ? 'Customer ID already exists but entered details differ. Existing approved details have been loaded. Use Modify Customer to change the profile (CUS-V03).'
        : 'Existing Customer found. Details loaded read-only. You can add multiple new Scheme mappings.',
      differs ? 'error' : 'info'
    )
  }

  const saveDraft = () => {
    if (mappings.length === 0) {
      setErrors({
        schemeId: 'Select at least one Active Scheme before saving the Customer (CUS-V01).'
      })
      return
    }

    const enteredId = form.customerId.trim().toLowerCase()

    if (enteredId) {
      const duplicate = customers.find(
        customer =>
          customer.id !== initial?.id &&
          customer.customerId?.trim().toLowerCase() === enteredId
      )

      const pendingCreate = requests.some(request => {
        if (
          request.masterType !== 'CUSTOMER' ||
          request.status !== 'PENDING_APPROVAL' ||
          request.requestType !== 'CREATE'
        ) return false

        const requestCustomerId =
          request.customerId || request.proposedValues?.customerId

        return String(requestCustomerId || '').trim().toLowerCase() === enteredId
      })

      if ((duplicate && !existingCustomer) || (pendingCreate && !existingCustomer)) {
        setErrors(previous => ({
          ...previous,
          customerId: 'This Customer ID already exists or is awaiting approval. Reuse the existing Customer instead of saving a duplicate (CUS-V03).'
        }))
        setTouched(previous => ({ ...previous, customerId: true }))
        return
      }
    }

    setConfirmation('draft')
  }

  const confirmSaveDraft = () => {
    setConfirmation(null)
    onSave(getPayload(), initial, existingCustomer)
  }

  const confirmCancel = () => {
    setConfirmation(null)
    onCancel?.()
  }

  const submit = event => {
    event.preventDefault()
    if (!validateAll()) return
    onSubmit(getPayload(), initial, existingCustomer)
  }

  const visibleError = key =>
    attempted || touched[key] ? errors[key] : ''

  const selectedMappingError = (index, field) =>
    visibleError(`mappings.${index}.${field}`)

  return (
    <section className="page-section customer-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">MASTER MANAGEMENT / CUSTOMER MASTER</div>
          <h1>{isEdit ? 'Modify Customer' : 'Create Customer'}</h1>
          <p>Select one or more Active Schemes. Each Scheme has its own mapping validity period.</p>
        </div>

        <button type="button" className="btn btn-outline" onClick={() => setConfirmation('cancel')}>
          <ArrowLeft size={16} /> Back to Customers
        </button>
      </div>

      <div className="customer-form-layout">
        <form
          className="panel customer-form-panel customer-form-main"
          onSubmit={submit}
          noValidate
        >
          <div className="customer-form-section-head">
            <div>
              <h2>Scheme Mapping</h2>
              <p>Select multiple Active Schemes for this Customer.</p>
            </div>
            <span className="customer-step">STEP 1</span>
          </div>

          {visibleError('schemeId') && (
            <div className="field-error">{visibleError('schemeId')}</div>
          )}

          <div className="customer-scheme-options">
            {activeSchemes.map(scheme => {
              const checked = selectedSchemeIds.includes(scheme.id)

              return (
                <label
                  className={`customer-scheme-option ${checked ? 'selected' : ''}`}
                  key={scheme.id}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleScheme(scheme)}
                  />
                  <span className="customer-scheme-option-check">
                    {checked ? <CheckCircle2 size={17} /> : null}
                  </span>
                  <span className="customer-scheme-option-text">
                    <b>{scheme.name}</b>
                    <small>{scheme.code} · {scheme.id}</small>
                  </span>
                </label>
              )
            })}

            {activeSchemes.length === 0 && (
              <p className="customer-scheme-empty">
                No Active Schemes are available for mapping.
              </p>
            )}
          </div>

          <div className={`customer-form-section ${!fieldsEnabled ? 'is-disabled' : ''}`}>
            <div className="customer-form-section-head">
              <div>
                <h2>Customer Details</h2>
                <p>Enter the Customer and contact person information.</p>
              </div>
              <span className="customer-step">STEP 2</span>
            </div>

            {existingCustomer && (
              <div className="customer-reuse-alert">
                <UserRoundCheck size={18} />
                <div>
                  <b>Existing Customer reused</b>
                  <span>
                    Customer ID {existingCustomer.customerId} already exists.
                    The approved profile is read-only. This request will add
                    the selected Scheme mappings.
                    {existingDetailsDiffer
                      ? ' Entered details differ from the approved profile. Submission is blocked; use Modify Customer to change the profile.'
                      : ''}
                  </span>
                </div>
              </div>
            )}

            <div className="customer-form-grid">
              <Field label="Customer Name" required error={visibleError('customerName')}>
                <input
                  className="control"
                  disabled={!fieldsEnabled || profileReadOnly}
                  value={form.customerName}
                  onChange={e => update('customerName', e.target.value)}
                  onBlur={() => validateField('customerName')}
                  placeholder="Enter Customer Name"
                />
              </Field>

              <Field
                label="Customer ID"
                required
                error={visibleError('customerId')}
                hint="Unique across all Customers. Existing ID reuses the record."
              >
                <input
                  className="control"
                  disabled={!fieldsEnabled || profileReadOnly}
                  value={form.customerId}
                  onChange={e => update('customerId', e.target.value)}
                  onBlur={() => {
                    setTouched(previous => ({ ...previous, customerId: true }))
                    findExistingCustomer()
                  }}
                  placeholder="Enter Customer ID"
                />
              </Field>

              <Field label="Customer Address" required error={visibleError('address')}>
                <textarea
                  className="control customer-textarea"
                  disabled={!fieldsEnabled || profileReadOnly}
                  value={form.address}
                  onChange={e => update('address', e.target.value)}
                  onBlur={() => validateField('address')}
                  placeholder="Enter complete Customer Address"
                  rows={3}
                />
              </Field>

              <Field label="Contact Person Name" required error={visibleError('contactPersonName')}>
                <input
                  className="control"
                  disabled={!fieldsEnabled || profileReadOnly}
                  value={form.contactPersonName}
                  onChange={e => update('contactPersonName', e.target.value)}
                  onBlur={() => validateField('contactPersonName')}
                  placeholder="Enter Contact Person Name"
                />
              </Field>

              <Field
                label="Contact Person Mobile Number"
                required
                error={visibleError('mobile')}
                hint="10 digits (CUS-V05)."
              >
                <input
                  className="control"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  disabled={!fieldsEnabled || profileReadOnly}
                  value={form.mobile}
                  onChange={e => update('mobile', e.target.value.replace(/\D/g, '').slice(0, 10))}
                  onBlur={() => validateField('mobile')}
                  placeholder="10-digit mobile number"
                />
              </Field>

              <Field label="Contact Person Email ID" required error={visibleError('email')}>
                <input
                  className="control"
                  type="email"
                  disabled={!fieldsEnabled || profileReadOnly}
                  value={form.email}
                  onChange={e => update('email', e.target.value)}
                  onBlur={() => validateField('email')}
                  placeholder="name@example.gov"
                />
              </Field>
            </div>
          </div>

          <div className={`customer-form-section ${!fieldsEnabled ? 'is-disabled' : ''}`}>
            <div className="customer-form-section-head">
              <div>
                <h2>Mapping Validity</h2>
                <p>Set separate effective dates for each selected Scheme.</p>
              </div>
              <span className="customer-step">STEP 3</span>
            </div>

            {mappings.length === 0 ? (
              <div className="customer-scheme-note">
                <Info size={17} />
                <span>Select at least one Scheme to enter mapping validity dates.</span>
              </div>
            ) : (
              <div className="customer-mapping-list">
                {mappings.map((mapping, index) => (
                  <div className="customer-mapping-card" key={mapping.schemeId}>
                    <div className="customer-mapping-card-head">
                      {visibleError(`mappings.${index}.schemeId`) && (
                        <div className="field-error">
                          {visibleError(`mappings.${index}.schemeId`)}
                        </div>
                      )}
                      <div>
                        <b>{mapping.schemeName}</b>
                        <small>{mapping.schemeId}</small>
                      </div>
                      <span>Mapping {index + 1}</span>
                    </div>

                    <div className="customer-form-grid customer-mapping-date-grid">
                      <Field
                        label="Effective From"
                        required
                        error={selectedMappingError(index, 'effectiveFrom')}
                      >
                        <input
                          className="control"
                          type="date"
                          value={mapping.effectiveFrom}
                          onChange={e => updateMapping(mapping.schemeId, 'effectiveFrom', e.target.value)}
                          onBlur={() => validateField(`mappings.${index}.effectiveFrom`)}
                        />
                      </Field>

                      <Field
                        label="Effective To"
                        error={selectedMappingError(index, 'effectiveTo')}
                        hint="Leave blank for an open-ended mapping."
                      >
                        <input
                          className="control"
                          type="date"
                          value={mapping.effectiveTo}
                          onChange={e => updateMapping(mapping.schemeId, 'effectiveTo', e.target.value)}
                          onBlur={() => validateField(`mappings.${index}.effectiveTo`)}
                        />
                      </Field>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="customer-form-footer">
            <span className="customer-mandatory-note">
              * Mandatory fields. Drafts may be incomplete; Submit requires all validations.
            </span>

            <div className="action-buttons">
              <button type="button" className="btn btn-outline" onClick={() => setConfirmation('cancel')}>
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-outline"
                disabled={!fieldsEnabled}
                onClick={saveDraft}
              >
                <Save size={16} /> Save as Draft
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={!fieldsEnabled}
              >
                <Send size={16} /> Submit for Approval
              </button>
            </div>
          </div>
        </form>

        <aside className="customer-form-aside">
          <div className="panel sticky-card">
            <div className="sticky-head">
              <span className="aside-icon"><Info size={17} /></span>
              <b>Submission Checklist</b>
            </div>

            <p>Review these requirements before submitting your Customer.</p>

            <div className="check-row">
              <CheckCircle2 size={16} className={mappings.length ? 'checked' : ''} />
              <span>{mappings.length} Active Scheme(s) selected</span>
            </div>

            <div className="check-row">
              <CheckCircle2 size={16} className={form.customerName.trim() ? 'checked' : ''} />
              <span>Customer Name entered</span>
            </div>

            <div className="check-row">
              <CheckCircle2 size={16} className={form.customerId.trim() && !errors.customerId ? 'checked' : ''} />
              <span>Unique Customer ID</span>
            </div>

            <div className="check-row">
              <CheckCircle2 size={16} className={form.mobile.length === 10 ? 'checked' : ''} />
              <span>Valid Mobile Number</span>
            </div>

            <div className="check-row">
              <CheckCircle2 size={16} className={form.email.includes('@') && !errors.email ? 'checked' : ''} />
              <span>Email ID entered</span>
            </div>

            <div className="aside-divider" />

            <LifecycleTrail
              type="CUSTOMER"
              record={initial}
              requests={requests}
              isNew={!initial}
            />

            <div className="aside-divider" />

            <div className="status-preview">
              <span>Record Status</span>
              <b className="draft-chip">{initial?.status || 'Draft'}</b>
            </div>

            <div className="status-preview">
              <span>Customer ID</span>
              <b>{initial?.id || 'Generated on save'}</b>
            </div>

            <div className="aside-divider" />

            <div className="aside-hint">
              <Info size={15} />
              <span>
                On Submit, the Customer moves to <b>Pending Approval</b> and
                appears in the Checker queue.
              </span>
            </div>
          </div>
        </aside>
      </div>

      {confirmation && (
        <div
          role="presentation"
          onMouseDown={event => {
            if (event.target === event.currentTarget) setConfirmation(null)
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 2000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            background: 'rgba(12, 27, 43, 0.55)'
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="customer-confirm-title"
            style={{
              width: '100%',
              maxWidth: '440px',
              overflow: 'hidden',
              borderRadius: '12px',
              background: '#ffffff',
              boxShadow: '0 20px 60px rgba(0, 0, 0, 0.22)'
            }}
          >
            <div style={{ padding: '22px 24px 12px' }}>
              <h2
                id="customer-confirm-title"
                style={{
                  margin: 0,
                  color: '#18324b',
                  fontSize: '18px',
                  fontWeight: 700
                }}
              >
                {confirmation === 'draft'
                  ? 'Save Customer as Draft?'
                  : 'Cancel Customer Creation?'}
              </h2>
            </div>

            <div style={{ padding: '4px 24px 22px', color: '#526274', lineHeight: 1.6 }}>
              {confirmation === 'draft'
                ? 'Are you sure you want to save this Customer as Draft? You can continue editing it later.'
                : 'Are you sure you want to cancel? Any unsaved changes will be lost.'}
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: '10px',
                padding: '14px 24px',
                borderTop: '1px solid #e7edf3',
                background: '#f8fafc'
              }}
            >
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setConfirmation(null)}
              >
                No
              </button>
              <button
                type="button"
                className={`btn ${confirmation === 'cancel' ? 'btn-danger' : 'btn-primary'}`}
                onClick={confirmation === 'draft' ? confirmSaveDraft : confirmCancel}
              >
                Yes, {confirmation === 'draft' ? 'Save Draft' : 'Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}