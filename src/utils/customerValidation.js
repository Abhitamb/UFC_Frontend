const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function periodsOverlap(existing, proposedFrom, proposedTo) {
  const existingFrom = existing.effectiveFrom || '0000-01-01'
  const existingTo = existing.effectiveTo || '9999-12-31'
  const from = proposedFrom || '0000-01-01'
  const to = proposedTo || '9999-12-31'

  return existingFrom <= to && from <= existingTo
}

function getMappings(values) {
  if (Array.isArray(values.mappings)) return values.mappings

  if (values.schemeId) {
    return [{
      schemeId: values.schemeId,
      schemeName: values.schemeName,
      effectiveFrom: values.effectiveFrom,
      effectiveTo: values.effectiveTo
    }]
  }

  return []
}

function getRequestMappings(request) {
  const proposed = request.proposedValues || {}

  if (Array.isArray(proposed.mappings)) return proposed.mappings

  if (proposed.schemeId) {
    return [{
      schemeId: proposed.schemeId,
      schemeName: proposed.schemeName,
      effectiveFrom: proposed.effectiveFrom,
      effectiveTo: proposed.effectiveTo
    }]
  }

  return []
}

export function validateCustomer(
  values,
  {
    customers = [],
    schemes = [],
    requests = [],
    editingId,
    requestId
  } = {}
) {
  const errors = {}
  const mappings = getMappings(values)

  // Customer profile validation
  const requiredFields = [
    ['customerName', 'Customer Name is mandatory (CUS-V02).'],
    ['customerId', 'Customer ID is mandatory (CUS-V02).'],
    ['address', 'Customer Address is mandatory (CUS-V02).'],
    ['contactPersonName', 'Contact Person Name is mandatory (CUS-V02).'],
    ['mobile', 'Contact Person Mobile Number is mandatory (CUS-V02).'],
    ['email', 'Contact Person Email ID is mandatory (CUS-V02).']
  ]

  requiredFields.forEach(([field, message]) => {
    if (!String(values[field] || '').trim()) {
      errors[field] = message
    }
  })

  const mobile = String(values.mobile || '').replace(/\s+/g, '')

  if (mobile && !/^\d{10}$/.test(mobile)) {
    errors.mobile = 'Enter a valid 10-digit mobile number (CUS-V05).'
  }

  const email = String(values.email || '').trim()

  if (email && !EMAIL_PATTERN.test(email)) {
    errors.email = 'Enter a valid email address (CUS-V06).'
  }

  // At least one Active Scheme must be selected.
  if (mappings.length === 0) {
    errors.schemeId = 'Select at least one Active Scheme (CUS-V01).'
  }

  // Customer ID duplicate validation.
  const customerId = String(values.customerId || '').trim().toLowerCase()
  const existingCustomerId = values.existingCustomerId || ''

  if (customerId) {
    const duplicate = customers.find(customer =>
      customer.id !== editingId &&
      customer.id !== existingCustomerId &&
      String(customer.customerId || '').trim().toLowerCase() === customerId
    )

    if (duplicate && !existingCustomerId) {
      errors.customerId = 'Customer ID already exists (CUS-V03).'
    }

    const pendingCreate = requests.find(request => {
      if (
        request.id === requestId ||
        request.masterType !== 'CUSTOMER' ||
        request.requestType !== 'CREATE' ||
        request.status !== 'PENDING_APPROVAL'
      ) {
        return false
      }

      const pendingId =
        request.customerId || request.proposedValues?.customerId

      return String(pendingId || '').trim().toLowerCase() === customerId &&
        request.customerRecordId !== editingId
    })

    if (pendingCreate && !existingCustomerId) {
      errors.customerId =
        'This Customer ID is already awaiting Checker approval.'
    }
  }

  // Check for duplicate Scheme selections with overlapping validity.
  mappings.forEach((mapping, index) => {
    if (!mapping.schemeId) return

    const duplicateSelection = mappings.some((other, otherIndex) =>
      otherIndex !== index &&
      other.schemeId === mapping.schemeId &&
      periodsOverlap(
        other,
        mapping.effectiveFrom,
        mapping.effectiveTo
      )
    )

    if (duplicateSelection) {
      errors[`mappings.${index}.schemeId`] =
        'The same Scheme has been selected more than once for an overlapping period.'
    }
  })

  const targetCustomer = customers.find(customer =>
    customer.id === existingCustomerId ||
    customer.id === editingId ||
    (
      customerId &&
      String(customer.customerId || '').trim().toLowerCase() === customerId
    )
  )

  mappings.forEach((mapping, index) => {
    const prefix = `mappings.${index}`

    const selectedScheme = schemes.find(
      scheme => scheme.id === mapping.schemeId
    )

    if (!mapping.schemeId) {
      errors[`${prefix}.schemeId`] = 'Select a Scheme.'
    } else if (!selectedScheme || selectedScheme.status !== 'Active') {
      errors[`${prefix}.schemeId`] =
        'Only Active, approved Schemes can be mapped (CUS-V01).'
    }

    if (!mapping.effectiveFrom) {
      errors[`${prefix}.effectiveFrom`] =
        'Effective From date is mandatory.'
    }

    if (
      mapping.effectiveFrom &&
      mapping.effectiveTo &&
      mapping.effectiveTo < mapping.effectiveFrom
    ) {
      errors[`${prefix}.effectiveTo`] =
        'Effective To cannot be earlier than Effective From.'
    }

    // Existing approved mapping overlap.
    // For profile modification, do not compare against the Customer's own mapping.
    if (
      targetCustomer &&
      !editingId &&
      mapping.schemeId
    ) {
      const overlappingMapping = (targetCustomer.mappings || []).some(existing => {
        if (
          existing.schemeId !== mapping.schemeId ||
          ['ENDED', 'DRAFT'].includes(existing.status)
        ) {
          return false
        }

        return periodsOverlap(
          existing,
          mapping.effectiveFrom,
          mapping.effectiveTo
        )
      })

      if (overlappingMapping) {
        errors[`${prefix}.schemeId`] =
          'This Customer already has an overlapping mapping to this Scheme. End-date the existing mapping before creating another (CUS-V04).'
      }
    }

    // Check other pending CREATE / ADD_MAPPING requests for overlapping periods.
    const pendingOverlap = requests.some(request => {
      if (
        request.id === requestId ||
        request.masterType !== 'CUSTOMER' ||
        !['CREATE', 'ADD_MAPPING'].includes(request.requestType) ||
        request.status !== 'PENDING_APPROVAL'
      ) {
        return false
      }

      const pendingCustomerId =
        request.customerId || request.proposedValues?.customerId

      if (
        String(pendingCustomerId || '').trim().toLowerCase() !== customerId
      ) {
        return false
      }

      return getRequestMappings(request).some(pendingMapping =>
        pendingMapping.schemeId === mapping.schemeId &&
        periodsOverlap(
          pendingMapping,
          mapping.effectiveFrom,
          mapping.effectiveTo
        )
      )
    })

    if (pendingOverlap) {
      errors[`${prefix}.schemeId`] =
        'An overlapping mapping for this Customer and Scheme is already awaiting Checker approval.'
    }
  })

  return errors
}

export { periodsOverlap }