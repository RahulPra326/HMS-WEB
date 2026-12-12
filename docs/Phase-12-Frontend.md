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
| Dashboard and reports | Dashboard and reports |
| Patients | Patient records, with detail tabs |
| Doctors | Doctors and departments |
| Appointments | Booking, the queue and status actions |
| OPD | The visit console: vitals, diagnosis, prescriptions, lab orders |
| IPD | Admissions, transfers, discharge and the bed board |
| Pharmacy | Dispensing with first-expiry-first-out (FEFO) batch picking |
| Laboratory | Orders, sample collection and results |
| Billing | Invoices (printable), payments and refunds |
| Inventory | Items, vendors, purchase orders and goods receipt |
| Notifications | Inbox, templates and delivery log |
| Admin | Users, and roles with a permission matrix |
| Patient portal | The patient's own appointments, visits, bills and reports |

Account pages cover sign-in with two-factor authentication, registration, email confirmation, forgotten and reset passwords, changing the password and authenticator setup with recovery codes.

Currency is INR and the locale is `en-IN`.
