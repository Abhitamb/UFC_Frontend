# UFC Scheme Master – React Frontend Demo

## Requirements
- Node.js 18+
- npm

## Run locally
```bash
npm install
npm run dev
```

## Build
```bash
npm run build
```

## Demo login
This is a frontend-only demonstration. Demo credentials are defined in `src/App.jsx`.
Do not use these credentials or localStorage authentication in production.

## Routes
- `/login` – sign in
- `/dashboard` – redirects to the role's landing page
- `/schemes` – Maker Scheme Master list
- `/schemes/new` – create a scheme
- `/schemes/:id` – view a scheme
- `/schemes/:id/edit` – edit a scheme
- `/checker/queue` – Checker approval queue
- `/checker/review/:requestId` – Checker request review

Customer Master, Account Master, Reports and Settings navigation entries were removed because those screens are not implemented in this working demo yet. Add their routes when those modules are ready.

## Local demo storage
- Schemes: `ufc-scheme-master-demo-v1`
- Approval requests: `ufc-scheme-master-requests-v1`
- Login session: `ufc-scheme-master-session-v1`

Data is stored in the browser's localStorage. Clearing site storage resets the demo data to its initial sample state.

## Future Spring Boot integration
Copy `.env.example` to `.env` and set `VITE_API_BASE_URL` to your backend base URL.
The `src/services` folder contains a small API client and starter Scheme/Approval service methods. The current screens still use local demo data; API services are scaffolding and are not called yet.

For production, implement authentication, role checks, validation, workflow decisions and audit history in Spring Boot. Frontend route guards are only a user-interface convenience, not a security boundary.

## Customer Master (FSD Chapter 8)

The Customer Master module is implemented as a frontend demo using the Customer Master requirements in Chapter 8 of the UFC PRD/FSD.

### Screens and routes
- `/customers` – Customer list, filters, paging, CSV export, view/edit/history and status request actions.
- `/customers/new` – Scheme-first Customer creation.
- `/customers/:id` – Customer profile and all Scheme mappings.
- `/customers/:id/edit` – Modify the Customer profile.
- `/checker/queue` – Shared Scheme and Customer approval queue.
- `/checker/customer-review/:requestId` – Customer request review and Approve/Reject.

### FSD validations implemented
- CUS-V01: Select an Active Scheme before enabling Customer fields.
- CUS-V02: Customer Name, Customer ID, Address, Contact Person Name, Mobile and Email are mandatory.
- CUS-V03: Existing Customer ID reuses the existing Customer; differing details warn and block the mapping submission until a separate Modify action is used.
- CUS-V04: Reject overlapping Scheme–Customer mappings; effective-dated non-overlapping mappings are allowed.
- CUS-V05: Mobile number is checked as 10 digits (illustrative rule in the FSD).
- CUS-V06: Email format validation.
- CUS-V07: Inactive Customers cannot be reused for a new Scheme mapping.
- CUS-V08: Deactivation is blocked when open Account or pending-item counts are non-zero.

### Workflow
- Maker can save an incomplete draft or submit a validated request.
- A new Customer is created only after Checker approval.
- Existing Customer IDs create an additional Scheme mapping, not a duplicate Customer profile.
- Profile modifications, mapping additions, mapping end-dates, activation and deactivation require Checker approval.
- Maker cannot approve their own request. Reject requires Checker remarks.
- Approved mapping changes and Customer decisions are appended to the local audit history.

### Local demo storage
- Customer records: `ufc-customer-master-demo-v1`
- Scheme records: `ufc-scheme-master-demo-v1`
- Shared approval requests: `ufc-scheme-master-requests-v1`

The UI stores demo data in browser localStorage. Open Account and pending-item blocker counts default to zero because Account Master and transaction workflows are not yet connected. Replace these with backend dependency checks when those modules are integrated.

### API preparation
`src/services/customerService.js` contains proposed API method examples. The screen currently uses local state/localStorage; endpoint paths and payloads must be aligned with the actual Spring Boot API contract before connecting it.

FSD does not define a Customer ID format/length or maximum lengths for Customer Name/Address. Those limits have deliberately not been invented in this demo. The 10-digit mobile rule is illustrative, as labelled in the FSD.
