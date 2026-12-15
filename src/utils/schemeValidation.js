
export const allowedExtensions = ['pdf', 'jpg', 'jpeg', 'png']
export const MAX_FILE_SIZE = 25 * 1024 * 1024

export function validateScheme(form = {}, schemes = [], editingId) {
  const errors = {}

  // Normalize frontend and backend field names
  const mode = String(form.mode ?? form.schemeMode ?? '').trim()
  const model = String(form.model ?? form.pfmsModelType ?? '').trim()
  const type = String(form.type ?? form.schemeType ?? '').trim()
  const name = String(form.name ?? form.schemeName ?? '').trim()
  const code = String(form.code ?? form.schemeCode ?? '').trim()

  const stateValue = form.state ?? form.stateContribution
  const centralValue = form.central ?? form.centralContribution

  // Scheme Mode
  if (!mode) {
    errors.mode = 'Scheme Mode is mandatory.'
  }

  // PFMS fields
  if (mode === 'PFMS' && !model) {
    errors.model = 'Select PFMS Model Type.'
  }

  if (mode === 'PFMS' && model && !type) {
    errors.type = 'Select Scheme Type.'
  }

  // Scheme Name
  if (!name) {
    errors.name = 'Scheme Name is mandatory.'
  } else if (name.length > 250) {
    errors.name = 'Scheme Name cannot exceed 250 characters.'
  } else if (!/^[A-Za-z0-9 .,&()'/-]+$/.test(name)) {
    errors.name = 'Use English characters for Scheme Name.'
  }

  // Scheme Code
  if (!code) {
    errors.code = 'Scheme Code is mandatory.'
  } else if (
    code.length > 20 ||
    !/^[A-Za-z0-9/_-]+$/.test(code)
  ) {
    errors.code =
      'Use up to 20 letters/numbers and only -, _ or /.'
  } else {
    const duplicate = schemes.some(scheme => {
      const existingCode = String(
        scheme.code ?? scheme.schemeCode ?? ''
      ).trim().toLowerCase()

      const existingId = String(
        scheme.id ?? scheme.schemeId ?? ''
      )

      const currentEditingId = String(editingId ?? '')

      return (
        existingCode === code.toLowerCase() &&
        (!currentEditingId || existingId !== currentEditingId)
      )
    })

    if (duplicate) {
      errors.code = 'This Scheme Code already exists.'
    }
  }

  // State Contribution
  const state =
    stateValue === '' || stateValue == null
      ? NaN
      : Number(stateValue)

  if (!Number.isFinite(state) || state < 0 || state > 100) {
    errors.state = 'Enter a value from 0 to 100.'
  }

  // Central Contribution
  const central =
    centralValue === '' || centralValue == null
      ? NaN
      : Number(centralValue)

  if (!Number.isFinite(central) || central < 0 || central > 100) {
    errors.central = 'Enter a value from 0 to 100.'
  }

  // Combined contribution
  if (Number.isFinite(state) && Number.isFinite(central)) {
    if (
      Math.round((state + central) * 100) / 100 !== 100
    ) {
      errors.contribution =
        'State and Central Contribution must total exactly 100%.'
    }
  }

  /*
   * Financial Year and validity dates are currently not displayed
   * in SchemeForm because those fields are unsupported by the
   * current backend integration.
   *
   * Do not block submission based on hidden fields.
   */

  return errors
}

export function validateFiles(files = []) {
  const errors = []

  for (const file of files) {
    const ext = file.name.split('.').pop().toLowerCase()

    if (!allowedExtensions.includes(ext)) {
      errors.push(
        `${file.name}: only PDF, JPG, JPEG and PNG files are accepted.`
      )
    } else if (file.size > MAX_FILE_SIZE) {
      errors.push(`${file.name}: file exceeds 25 MB.`)
    }
  }

  return errors
}
