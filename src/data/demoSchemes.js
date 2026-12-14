export const demoSchemes = [
  {
    id: 'SCH-0001', code: 'RHA/2026-27', name: 'Rural Housing Assistance',
    mode: 'PFMS', model: 'SNA Model-II', type: 'DBT',
    state: '40', central: '60', description: 'Financial assistance for rural housing beneficiaries.',
    financialYear: '2026-27', startDate: '2026-04-01', endDate: '2027-03-31',
    componentsApplicable: 'No', budgetControlled: 'Yes', status: 'Active',
    customers: ['SRDD', 'DHB'], documents: [], createdBy: 'A. Sharma',
    createdAt: '01 Dec 2026', approvedBy: 'R. Mehta', approvedAt: '01 Dec 2026',
    history: [{ action: 'Created and approved', by: 'R. Mehta', date: '01 Dec 2026', note: 'Initial setup' }]
  },
  {
    id: 'SCH-0002', code: 'RRP-2026', name: 'Rural Roads Programme',
    mode: 'PFMS', model: 'SNA Model-I (MIS)', type: 'Non-DBT',
    state: '25', central: '75', description: 'Programme for rural road development.',
    financialYear: '2026-27', startDate: '2026-04-01', endDate: '2027-03-31',
    componentsApplicable: 'Yes', budgetControlled: 'Yes', status: 'Active',
    customers: ['SRDD'], documents: [], createdBy: 'A. Sharma',
    createdAt: '28 Nov 2026', approvedBy: 'R. Mehta', approvedAt: '29 Nov 2026',
    history: [{ action: 'Created and approved', by: 'R. Mehta', date: '29 Nov 2026', note: 'Initial setup' }]
  },
  {
    id: 'SCH-0003', code: 'SPS-2026', name: 'Social Pension Scheme',
    mode: 'PFMS', model: 'SNA Model-II', type: 'DBT',
    state: '50', central: '50', description: 'Pension support for eligible citizens.',
    financialYear: '2026-27', startDate: '2026-04-01', endDate: '2027-03-31',
    componentsApplicable: 'No', budgetControlled: 'Yes', status: 'Pending Approval',
    customers: ['SSWD', 'SRDD', 'DHB'], documents: [], createdBy: 'A. Sharma',
    createdAt: '30 Nov 2026', approvedBy: '', approvedAt: '',
    history: [{ action: 'Submitted for approval', by: 'A. Sharma', date: '30 Nov 2026', note: 'Awaiting Checker' }]
  },
  {
    id: 'SCH-0004', code: 'SGS-2026', name: 'State Skill Grant Scheme',
    mode: 'NON-PFMS', model: '', type: '',
    state: '100', central: '0', description: 'State-funded skill development grant.',
    financialYear: '2026-27', startDate: '2026-04-01', endDate: '2027-03-31',
    componentsApplicable: 'No', budgetControlled: 'No', status: 'Inactive',
    customers: ['SSWD', 'DHB'], documents: [], createdBy: 'A. Sharma',
    createdAt: '20 Nov 2026', approvedBy: 'R. Mehta', approvedAt: '21 Nov 2026',
    history: [{ action: 'Deactivated', by: 'R. Mehta', date: '21 Nov 2026', note: 'Programme paused' }]
  }
]