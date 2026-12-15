import { ArrowLeft, Pencil, History } from 'lucide-react'
import Badge from './Badge'

export default function CustomerView({ customer, onBack, onEdit, onHistory, onEndMapping }) {
  const details = [
    ['Customer ID', customer.customerId], ['Customer Name', customer.customerName],
    ['Customer Address', customer.address], ['Contact Person Name', customer.contactPersonName],
    ['Contact Person Mobile Number', customer.mobile], ['Contact Person Email ID', customer.email]
  ]
  return <section className="page-section customer-page">
    <div className="page-heading"><div><div className="eyebrow">MASTER MANAGEMENT / CUSTOMER MASTER</div><h1>Customer Details</h1><p>Customer profile and all associated Scheme mappings.</p></div><div className="customer-view-actions"><button className="btn btn-outline" onClick={onBack}><ArrowLeft size={16}/> Back</button><button className="btn btn-outline" onClick={() => onHistory(customer)}><History size={16}/> History</button><button className="btn btn-primary" onClick={() => onEdit(customer)}><Pencil size={16}/> Modify</button></div></div>
    <div className="panel customer-view-panel"><div className="customer-view-head"><div><small>INTERNAL CUSTOMER RECORD</small><h2>{customer.customerName}</h2><span>{customer.id}</span></div><Badge>{customer.status}</Badge></div>
      <div className="customer-view-grid">{details.map(([label, value]) => <div className="customer-view-field" key={label}><label>{label}</label><div>{value || '—'}</div></div>)}</div>
      <div className="customer-form-section"><div className="customer-form-section-head"><div><h2>Mapped Schemes</h2><p>Scheme–Customer mappings and effective dates.</p></div></div>
        <div className="table-wrap"><table><thead><tr><th>SCHEME NAME</th><th>SCHEME ID</th><th>EFFECTIVE FROM</th><th>EFFECTIVE TO</th><th>MAPPING STATUS</th><th>ACTION</th></tr></thead><tbody>{(customer.mappings || []).map(mapping => <tr key={mapping.id || mapping.schemeId}><td><b>{mapping.schemeName}</b></td><td>{mapping.schemeId}</td><td>{mapping.effectiveFrom || '—'}</td><td>{mapping.effectiveTo || 'Open ended'}</td><td><Badge>{mapping.status === 'ENDED' ? 'Inactive' : mapping.status === 'DRAFT' ? 'Draft' : 'Active'}</Badge></td><td>{onEndMapping && !['ENDED', 'DRAFT'].includes(mapping.status) && customer.status === 'Active' ? <button type="button" className="btn btn-outline btn-sm" onClick={() => onEndMapping(customer, mapping)}>Request end-date</button> : '—'}</td></tr>)}{!customer.mappings?.length && <tr><td colSpan="6">No Scheme mappings available.</td></tr>}</tbody></table></div>
      </div>
      <div className="customer-view-audit"><span>Created By: <b>{customer.createdBy || '—'}</b></span><span>Approved By: <b>{customer.approvedBy || '—'}</b></span><span>Approved At: <b>{customer.approvedAt || '—'}</b></span></div>
    </div>
  </section>
}
