export const allowedExtensions = ['pdf', 'jpg', 'jpeg', 'png']
export const MAX_FILE_SIZE = 25 * 1024 * 1024

export function validateScheme(form, schemes, editingId) {
  const errors = {}
  if (!form.mode) errors.mode = 'Scheme Mode is mandatory.'
  if (form.mode === 'PFMS' && !form.model) errors.model = 'Select PFMS Model Type.'
  if (form.mode === 'PFMS' && form.model && !form.type) errors.type = 'Select Scheme Type.'
  if (!form.name?.trim()) errors.name = 'Scheme Name is mandatory.'
  else if (form.name.length > 250) errors.name = 'Scheme Name cannot exceed 250 characters.'
  else if (!/^[A-Za-z0-9 .,&()'/-]+$/.test(form.name)) errors.name = 'Use English characters for Scheme Name.'
  if (!form.code?.trim()) errors.code = 'Scheme Code is mandatory.'
  else if (form.code.length > 20 || !/^[A-Za-z0-9/_-]+$/.test(form.code)) errors.code = 'Use up to 20 letters/numbers and only -, _ or /.'
  else if (schemes.some(s => s.code.toLowerCase() === form.code.toLowerCase() && s.id !== editingId)) errors.code = 'This Scheme Code already exists.'
  const state = form.state === '' ? NaN : Number(form.state)
  const central = form.central === '' ? NaN : Number(form.central)
  if (!Number.isFinite(state) || state < 0 || state > 100) errors.state = 'Enter a value from 0 to 100.'
  if (!Number.isFinite(central) || central < 0 || central > 100) errors.central = 'Enter a value from 0 to 100.'
  if (Number.isFinite(state) && Number.isFinite(central) && Math.round((state + central) * 100) / 100 !== 100) errors.contribution = 'State and Central Contribution must total exactly 100%.'
  if (!form.startDate) errors.startDate = 'Validity start date is mandatory.'
  if (form.startDate && form.endDate && form.endDate < form.startDate) errors.endDate = 'End date cannot be earlier than start date.'
  if (!form.financialYear) errors.financialYear = 'Financial Year is mandatory.'
  return errors
}

export function validateFiles(files) {
  const errors = []
  for (const file of files) {
    const ext = file.name.split('.').pop().toLowerCase()
    if (!allowedExtensions.includes(ext)) errors.push(`${file.name}: only PDF, JPG, JPEG and PNG files are accepted.`)
    else if (file.size > MAX_FILE_SIZE) errors.push(`${file.name}: file exceeds 25 MB.`)
  }
  return errors
}