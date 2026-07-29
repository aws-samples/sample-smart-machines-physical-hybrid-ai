# Frontend

React application for the Smart Machines demo.

## Views

- **Operator View** — Field technician interface: machine status, alerts, "Talk to an Engineer" button
- **Fleet Manager View** — Fleet overview, machine health dashboard, alert management
- **Call Center View** — Agent workspace with guided workflows, context panel, WebRTC video

## Development

```bash
cd frontend/app
npm install
npm run dev
```

## Infrastructure

CDK stack: `infra/cdk/lib/stacks/frontend/`

Deploy only this stack:

```bash
cd infra/cdk
npx cdk deploy "dev/smart-mach-v3-frontend" -c pipeline="" --method=direct
```
