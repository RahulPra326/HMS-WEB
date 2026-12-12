# HMS-WEB: Hospital Management System web app

The Angular 22 + Angular Material 3 client for the Hospital Management System. The APIs live in the
**HMS-Backend** repository (12 .NET 9 services behind a YARP gateway on port 5000). Clone both side by side:

```
Project_27/
  HMS-Backend/   services, gateway, database, Docker, deployment
  HMS-WEB/       this repo
```

## Run it

Start the backend first (`HMS-Backend\Tools\Start-HmsLocal.ps1 -NoFrontend`, or Docker Compose), then:

```bash
npm ci
npm start            # http://localhost:4200, proxies /api to the gateway on :5000 (proxy.conf.json)
npm test             # Vitest unit tests
npm run build        # production build in dist/hospital-management-ui/browser
npm audit
```

`public/config.json` holds the runtime settings (`apiBaseUrl`, `hospitalName`, `idleTimeoutMinutes`); deployments rewrite it,
so one build serves every environment.

## Generated API client

`src/app/api` is generated from the services' OpenAPI documents in `tools/openapi/*.json`:

```bash
python3 tools/generate-api.py
```

Refresh a JSON file from `http://localhost:<port>/openapi/v1.json` on the running service before regenerating.

## Docker and deployment

- `Dockerfile` + `docker/` build an nginx image. HMS-Backend's `Docker/docker-compose.yml` builds it from `../../HMS-WEB`.
- `Deployment/AzureDevOps/pipelines/frontend.yml` is the Azure DevOps pipeline (test, audit, build, Staging, OWASP ZAP, Production).
  It uses the templates in `Deployment/AzureDevOps/templates` and `Deployment/IIS` (copies of the shared ones in HMS-Backend).

More detail: `docs/Phase-12-Frontend.md`. Angular CLI notes: `docs/Angular-CLI.md`.
