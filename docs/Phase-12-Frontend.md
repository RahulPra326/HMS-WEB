# Phase 12: Angular frontend

The HMS-WEB repository (formerly `Frontend/hospital-management-ui`) uses **Angular 22** with Angular Material 3. Angular 20, named in the original brief, reached end of life, so the frontend moved to the current major.

The app is standalone, zoneless and built on signals. Every feature is lazy-loaded.

## Run it

```bash
cd HMS-WEB
npm ci
npm start            # http://localhost:4200, proxies /api to the gateway on :5000
npm test             # Vitest unit tests
npm run build        # production build in dist/hospital-management-ui/browser
```

`public/config.json` holds the runtime settings: `apiBaseUrl`, `hospitalName` and `idleTimeoutMinutes`. Deployments rewrite this file, so the same build serves every environment.

## Security in the browser

- **Tokens.** The access token lives only in memory. The rotating refresh token is in `sessionStorage`, so it is gone when the tab closes. Parallel 401s share one refresh call, and the original call is retried once.
- **Idle sign-out.** The app signs out after `idleTimeoutMinutes` of inactivity.
- **Guards.** Guards check sign-in and permissions (`data.permissions`). `*appCan` hides any action the user may not perform. The server enforces the same permissions.
- **No third-party requests.** Fonts and icons are self-hosted, so the app makes no calls to external CDNs.

## Generated API client

Typed models and clients in `src/app/api` are generated from each service's OpenAPI document:

```bash
python3 tools/generate-api.py      # reads tools/openapi/*.json
```

To regenerate after an API change, first refresh the JSON from `http://localhost:<port>/openapi/v1.json` (Development).

## Modules

| Module | What it covers |
| --- | --- |
| Dashboard and reports | Dashboard; revenue, appointments, doctor performance, patients, pharmacy stock, occupancy and lab turnaround, each with a CSV download |
| Patients | Patient records, with tabs for emergency contacts, allergies, medical history and documents (upload and download) |
| Doctors | Doctors, departments and specializations |
| Appointments | Booking, the queue and status actions |
| OPD | The visit console: vitals, diagnosis, prescriptions, lab orders; the follow-up list |
| IPD | Admissions, transfers, discharge, rooms and the bed board |
| Pharmacy | Dispensing with first-expiry-first-out (FEFO) batch picking; medicine categories |
| Laboratory | Orders, sample collection and results |
| Billing | Invoices (printable), payments and refunds |
| Inventory | Items, vendors, purchase orders and goods receipt; equipment and its service history |
| Notifications | Inbox, templates and delivery log |
| Admin | Users, roles with a permission matrix, and the audit trail with sign-ins |
| Settings | Hospital details (used on screen and on printed invoices and reports), specializations, medicine categories |
| Patient portal | The patient's own appointments, visits, bills and reports |

Account pages cover sign-in with two-factor authentication, registration, email confirmation, forgotten and reset passwords, changing the password and authenticator setup with recovery codes.

Unhandled browser errors are reported to the gateway without personal data (`core/http/client-error-handler.ts`).

Currency is INR and the locale is `en-IN`.
