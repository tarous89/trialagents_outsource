# TrialAgents Outsource — production build

Status: milestones 1–3 built and tested, 3 Dec 2026: the server core, the web app and the Intel app integration for `outsource.trialagents.com`. Deployment steps are in [RELEASE.md](RELEASE.md). The prototype in `prototype/` stays the reference for the interface; see [SCOPE.md](SCOPE.md), [REQUEST_SCHEMA.md](REQUEST_SCHEMA.md) and [NOTIFICATIONS.md](NOTIFICATIONS.md).

## Architecture

Outsource follows TrialAgents Pipeline (`intel_agent_app/products/pipeline`). It is a package that the Intel app and the Intel MCP server stage in, not a separate service:

| Part | Where | What |
| --- | --- | --- |
| Server core | `app/server/` | Postgres schema `outsource`, the sponsor store, the vendor store, the email outbox and Stripe billing. Plain ESM, no framework. |
| Email templates | `app/shared/emails.js` | One file for the prototype previews and the production emails, so what a user previews is what is sent. |
| Web app | `app/web/` | The prototype's interface, reading from the server: `client.js` (transport and adapter), `app.js` (screens and actions). `npm run build` writes `dist/`. |
| Intel app integration | `integration/intel-app/` | API routes, the app and vendor page, the worker and the Stripe webhook, staged into `intel_agent_app` by `scripts/stage-app.mjs`. |
| Assistants | `integration/intel-mcp/`, `plugins/` (milestone 4) | MCP tools and the ChatGPT and Claude plugins. |

### Server core (built)

- **`store.mjs`**: `outsource(db, {origin, billing})` returns `execute(user, request, source)`. `request` is `{op, input, workspace, requestId, revision}`; `source` is `web`, `ChatGPT` or `Claude`. One transaction per call.
- **`respond.mjs`**: `respond(db, {origin})` returns `execute(user, request)` for vendors. `request` is `{op, token, input, requestId}`.
- **`mail.mjs`**: `deliverMail(db, send)` sends due outbox rows; `resendSender({apiKey})` is the Resend sender.
- **`billing.mjs`**: `stripeBilling({stripeRequest, stripeMode, priceId})` returns `{checkout, webhook}`.
- **`rules.mjs`**: validation of every input, including the request schema and each answer type.
- **`schema.sql`**: idempotent; applied at start-up under an advisory lock, as Pipeline's is.

The `db` adapter is the same as Pipeline's: `{transaction: fn => ...}` where `fn` receives `(sql, params) => rows`.

### Rules every operation follows

- Membership first: the workspace owner always, other members only on the Team plan (stored as `business`).
- Roles: owners manage settings, team and billing; editors change projects; read-only members read and set their own notification preferences.
- Writes need a UUID `requestId`. A retry with the same ID returns the first result; the same ID with different input is refused (409).
- Scope edits and draft request edits carry the `revision` they were based on; a stale save is refused (409).
- Every change writes an audit row (Settings › Logs). Every sent email adds an `email.sent` row.
- Anything that emails a vendor needs Premium or Team at the time of the action (402 on Free).
- Errors carry an HTTP status (`OutsourceError.status`) for the API route.

### Sponsor operations

| Operation | Who | Notes |
| --- | --- | --- |
| `bootstrap` | Any member | Creates the owner's workspace on first use. Plan, settings, preferences, members, projects with counts. |
| `project.read` | Any member | The whole project in one read: scope, vendors, requests, recipients, responses, questions and follow-ups, ratings, award, file list. The client computes Overview, Latest update, Actions and the status columns, as the prototype does. |
| `project.create`, `project.save`, `project.note`, `project.remove` | Editor | Changing the owner emails the new owner (`teamOwner`). |
| `vendor.save`, `vendor.remove`, `vendor.comment`, `vendor.log`, `vendor.qualify` | Editor | A vendor that received a request cannot be removed, nor can the contacts it went to. |
| `vendor.segment` | Editor | Selected or Not selected can add an opt-in `notice`; nothing is emailed otherwise. |
| `request.save`, `request.remove` | Editor | Drafts only. A sent request is never edited. |
| `request.send` | Editor, paid | The send panel's review step. One request per vendor per project. Queues the invitation per contact, the scheduled reminder and the owner's closing notice. |
| `recipient.remind`, `recipient.deactivate`, `recipient.resend` | Editor, paid | Resend issues a new link and close date and keeps the vendor's draft. |
| `question.answer`, `followup.send` | Editor, paid | One vendor at a time. |
| `rating.save` | Editor | Per scope criterion, plus `overall` for the verdict. Submitted responses only. |
| `award.save`, `award.notice`, `award.onboarding` | Editor | Notices are opt-in per vendor and sent once. |
| `settings.save`, `team.*`, `billing.*` | Owner | Sender name, request defaults, team (Team plan), Stripe. |
| `preferences.save`, `logs`, `file.get` | Any member | |

### Vendor operations

Vendors open `https://outsource.trialagents.com/r/<token>` and sign in with a TrialAgents account using the email the request went to. The token finds the request; the sign-in proves the person is one of its contacts. Neither works alone, and a resend replaces the token so earlier links stop working.

| Operation | When |
| --- | --- |
| `open` | Any time until deactivated. Marks the request opened. Returns the vendor-facing scope only: never assumptions, criteria or internal notes. |
| `save` | While open. Merges answers, comments and files into the draft; each answer is checked against its question type. |
| `submit` | While open, once every required question is answered. Emails a receipt to the submitter and `teamResponse` to the project owner, and cancels scheduled reminders. |
| `decline` | While open, with a reason. Emails `teamDeclined`. |
| `ask` | Before submitting. Emails `teamQuestion`. |
| `reply` | After submitting, once per follow-up. Emails the person who sent it. |
| `file.get` | The vendor's own files, the request's attachments and files the sponsor attached for that vendor. |

### Email delivery

As in [NOTIFICATIONS.md](NOTIFICATIONS.md): rows are written in the transaction that causes them and rendered from `app/shared/emails.js` at delivery. At send time the worker checks:

- that a team recipient is still a member and has not switched that email off;
- that an invitation is still pending on the Team plan;
- that a link-bearing vendor email still matches the vendor's current link and the request is not deactivated;
- for scheduled reminders and closing notices, that the plan is paid and the vendor has not submitted, declined or expired.

Sent rows keep no link or message text. Failed sends retry after `least(3600, 30 × attempts)` seconds, with the outbox row ID as the provider's idempotency key.

## Decisions taken while building

These follow the prototype; say if any should change.

1. **Vendor access** needs both the emailed link and a sign-in with an invited contact's email (the prototype's first sign-in screen).
2. **Resending after a decline keeps the vendor's draft** (open question 3 in SCOPE.md).
3. **One rating per criterion per vendor**, last edit wins, with who and when. This matches "a team member rates each criterion" and keeps the Assessment table simple.
4. **Team notifications go to the project owner**, or to the workspace owner when a project has none. Follow-up replies go to whoever sent the follow-up.
5. **Files are limited to 8 MB each and 20 per message**, stored in Postgres as in Pipeline. Larger files would need object storage.

## Milestones

1. **Server core — done.** Schema, sponsor and vendor stores, outbox, billing, validation; `npm test` (11 tests on PGlite) covers the full flow from planning on Free to award, plus roles, idempotency, rollback, delivery rules and billing.
2. **Web app — done.** The prototype's screens on the server's records; every action calls an operation and rereads the project. The vendor page is `/r/<token>`; "Preview as vendor" shows the same page read-only. `npm test` includes a browser test (`tests/web.test.mjs`) of the whole flow against `scripts/dev-server.mjs`, which runs the real server code on PGlite. `npm run dev` starts it locally.
3. **Intel app integration — done.** `POST /api/outsource` and `/api/outsource/respond` (cookie session, same origin, JSON up to 24 MB, no caching), the page at `/` and `/r/<token>`, the worker (mail every 15 s), the Stripe webhook branch and the sign-in return. Committed to `intel_agent_app` on its own branch; see [RELEASE.md](RELEASE.md). Bearer access for assistants comes with milestone 4.
4. **Assistants.** MCP tools to open and read a project, draft scopes, vendors and requests, and draft ratings that carry the assistant's name; the ChatGPT and Claude plugins and skill. Assistants never send to vendors: sending stays in the app's review step.
5. **Templates and examples.** The four templates from the prototype. **Example project — done:** every new workspace starts with *Phase 2 CRO for EX-204 in NSCLC* (`app/server/example.mjs`), a fictional oncology study part way through selection with seven real CROs. Their Phase 2 solid-tumour trial counts come from the TrialAgents CRO directory (snapshot 9 Oct 2026); contacts (`.example` addresses), responses, prices and ratings are invented. The project is flagged `example`, never emails anyone (the server refuses vendor emails with 409), and is not seeded again. Its call to action is *Delete example project*; with no projects left, *Start your first project* follows.
6. **Later.** Custom views, finding vendors with TrialAgents Intel from the Vendors page, and the weekly summary content.

Open point for the release: Intel accounts are not email-verified, so a vendor's link is what protects its request until they are (RELEASE.md › Known limits).
