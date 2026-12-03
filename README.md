# TrialAgents Outsource

Vendor selection for biotech sponsors, with ChatGPT and Claude integration. A sponsor runs one project per selection decision, made up of a scope, vendors, requests, assessment and award. Vendors answer requests on a separate page.

- [Scope and interface decisions](docs/SCOPE.md)
- [Request schema](docs/REQUEST_SCHEMA.md) and [emails and notifications](docs/NOTIFICATIONS.md)
- [Production build](docs/PRODUCTION.md): architecture, operations and milestones
- [Interface prototype](prototype/README.md): a clickable sponsor app and vendor page that reuse the Pipeline shell and Intel workspace styles

## Production server

```bash
npm install
npm test
```

`app/server/` holds the schema, the sponsor and vendor stores, the email outbox and billing; `app/shared/emails.js` holds the email templates used by both the prototype and the server.
