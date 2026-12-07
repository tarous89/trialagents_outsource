# Releasing TrialAgents Outsource on outsource.trialagents.com

Outsource runs inside the Intel web service on Render, as Pipeline (pipeline.trialagents.com) and CTIS (ctis.trialagents.com) do. There is no separate service or database: the Intel app serves the page and the API, and a background thread of the same service sends email.

## What is where

| Part | In `intel_agent_app` | From this repository |
| --- | --- | --- |
| Hostname | `proxy.ts` rewrites `/` and `/r/<token>` on `outsource.trialagents.com` to `/outsource-app` | `integration/intel-app/host.patch` |
| Page | `app/outsource-app/route.ts` serves `public/outsource-assets/outsource.html` with a strict CSP (no inline script) | `npm run build` → `dist/` |
| API | `POST /api/outsource` (sponsors), `POST /api/outsource/respond` (vendors): session cookie, same origin, JSON up to 24 MB | `integration/intel-app/app/api/` |
| Server code | `app/lib/outsource/server/` and `shared/emails.js`, with `SOURCE.md` naming the commit | `app/server/`, `app/shared/` |
| Worker | `scripts/outsource-worker.mjs`, run as a worker thread by Intel's `scripts/service-workers.mjs` (one process for the Pipeline, Outsource and CTIS loops, started by `scripts/start-render.mjs`): applies `schema.sql` under an advisory lock, then sends due email every 15 s | `integration/intel-app/worker.mjs` |
| Billing | The Stripe webhook route hands events with `outsource_workspace` metadata to Outsource | `host.patch` |
| Sign-in | `/auth` on the Outsource host returns to the app or to the vendor's `/r/<token>` | `host.patch` |
| Claude MCP | `app/outsource/claude/route.ts` (MCP, stateless) and `app/.well-known/oauth-protected-resource/outsource/claude/route.ts`, on `app/lib/outsource/mcp/` | `mcp/`, `integration/intel-app/app/` |
| Claude OAuth | The audience `https://mcp.trialagents.com/outsource/claude` in OAuth validation and the account lock, and Outsource wording on the consent page | `host.patch` |
| Claude view | `public/outsource-assets/outsource-claude.html`: the whole web app in one document, served as the MCP App resource | `npm run build` → `dist/` |
| ChatGPT MCP | `app/outsource/chatgpt/route.ts` and `app/.well-known/oauth-protected-resource/outsource/chatgpt/route.ts`, on the same `app/lib/outsource/mcp/` with the ChatGPT audience | `mcp/`, `integration/intel-app/app/` |
| ChatGPT OAuth | The audience `https://mcp.trialagents.com/outsource/chatgpt` in OAuth validation, the account lock and the consent page; `/api/account/chatgpt?product=outsource` reports and removes the connection | `host.patch` |
| ChatGPT view | `public/outsource-assets/outsource-chatgpt.html`: the same web app, with `app/web/chatgpt.js` | `npm run build` → `dist/` |
| `mcp.trialagents.com` | In `intel_mcp`, `OutsourceIngress` forwards `/outsource/...` and its discovery paths to the web service, as `CtisIngress` does | `integration/shared-mcp/` |

Memory: the service has 512 MiB for the web app (V8 old space capped at 160 MB), the report worker and the background loops. Outsource adds no process of its own: its email loop is a thread of the shared background process (about 100 MiB idle for the three loops, against about 150 MiB as three processes; the CTIS catalog briefly adds about 140 MiB at each start). The web app holds the parsed CRO directory (about 15 MB) only for 10 minutes after the last vendor search.

Outsource is on by default, as CTIS is; `OUTSOURCE_ENABLED=false` turns off the page, the API, the worker, the webhook branch, both assistant endpoints and their OAuth audiences.

## Staging a revision

```bash
npm install && npm test
```

```bash
npm run build && node scripts/stage-app.mjs /path/to/intel_agent_app
```

Then commit in `intel_agent_app` and open its pull request. The stage script applies `host.patch` only if it is not already applied, replaces `app/lib/outsource/` and writes `SOURCE.md` with this repository's commit.

The ingress changes only when `integration/shared-mcp/` does. Copy `outsource_ingress.py` to `intel_mcp/src/intel_mcp/` and `test_outsource_ingress.py` to `intel_mcp/tests/`; `bootstrap.py` wraps the app as `CtisIngress(OutsourceIngress(app))`. Deploy `intel_mcp` after the web service, so the forwarded paths exist.

## One-time setup

1. **Render custom domain.** In the Intel web service › Settings › Custom Domains, add `outsource.trialagents.com`.
2. **DNS.** Add a `CNAME` record `outsource` → the service's `onrender.com` host (the same target as `pipeline` and `ctis`). Wait for Render to issue the certificate.
3. **Environment** on the Intel web service: nothing new is required.
   - Optional price IDs: `OUTSOURCE_PREMIUM_PRICE_TEST`, `OUTSOURCE_BUSINESS_PRICE_TEST`, `OUTSOURCE_PREMIUM_PRICE_LIVE`, `OUTSOURCE_BUSINESS_PRICE_LIVE`. Without them, the first checkout finds or creates the prices by lookup key (`trialagents_outsource_premium_eur_99_monthly_v1`, `trialagents_outsource_business_eur_249_monthly_v1`).
   - `RESEND_API_KEY`, `AUTH_FROM_EMAIL`, `DATABASE_URL` and the Stripe keys are Intel's, shared with Pipeline and CTIS.
4. **Resend.** Email goes from the address in `AUTH_FROM_EMAIL`, the sender Intel, Pipeline and CTIS already use, with the display name `"<organization> via TrialAgents"`. Replies go to the person who sent each email. (Without `AUTH_FROM_EMAIL` the address is `outsource@trialagents.com`.)
5. **Stripe.**
   - The existing Intel webhook endpoint receives Outsource events. It needs `checkout.session.completed` and `customer.subscription.created`, `.updated` and `.deleted`.
   - The €249 plan is called Team (its lookup key still says `business`). If its Stripe product was created before the rename, rename that product to "TrialAgents Outsource Team" in the Stripe dashboard so Checkout and invoices match.
   - To let customers switch between Premium and Team themselves, add both Outsource prices to the customer portal's products. Otherwise they cancel and subscribe again.

## Checks after deploying

1. `https://outsource.trialagents.com/` sends a signed-out visitor to sign in and back. A new account sees "Start your first project".
2. Create a project, add a vendor with your own second email as its contact and save a draft request. Sending opens "Sending needs a paid plan" on the website; in an assistant panel it opens "Sending is not included", with no plans or prices.
   The public pages answer without signing in: `/about`, `/connectors`, `/support`, `/privacy` and `/terms` on outsource.trialagents.com (proxy.ts rewrites them to `/outsource-info/<section>`). The send panel says whether automatic reminders are on.
3. Upgrade in Settings › Billing (test mode first). After Stripe returns, Billing shows the plan.
4. Send the request. The invitation arrives from `… via TrialAgents` at the `AUTH_FROM_EMAIL` address; its link opens `/r/<token>`, asks the vendor to create an account, then shows the request.
5. As the vendor, ask a question, answer and submit. The sponsor gets "New question" and "responded" emails; the vendor gets a receipt.
6. As the sponsor, answer the question, rate, and record the award with a notice ticked. Settings › Logs lists each step and every email sent.
7. Resend the request from Vendors. The old link stops working.

When an assistant's tool or panel request fails unexpectedly, the user sees "Outsource could not complete the request (reference 1a2b3c4d)" or "Outsource request failed (reference …)". Search the Intel service's log for that reference: the line `Outsource tool failed {...}` gives the assistant, the tool, the store operation, the error's class and code, and for a database error its constraint, table and column. It holds no arguments, records, user IDs or emails, and not the database's detail line (a few database messages quote the malformed value they reject).

## Claude plugin

The package is `plugins/claude/` (manifest, `.mcp.json` pointing at `https://mcp.trialagents.com/outsource/claude`, the `outsource` skill, README) with the marketplace at `.claude-plugin/marketplace.json`. Check it with `claude plugin validate plugins/claude` and `claude plugin validate .`.

Private test before listing it:

1. In Claude (web or desktop), Settings › Connectors › Add custom connector: `https://mcp.trialagents.com/outsource/claude`. Sign in; the consent page names TrialAgents Outsource.
2. Ask "Open my Outsource workspace". The panel opens beside the chat on the example project. Open app opens outsource.trialagents.com at the same screen.
3. Open a vendor and ask "What is this vendor's status?". Claude reads the screen.
4. On Assessment › Custom views, click Ask Claude; the request lands in the chat. Ask for a price comparison; the view is saved and verified.
5. Ask Claude to add a vendor; it appears in the panel within a few seconds.
6. Ask Claude to draft a reminder; the send drawer opens with the draft. Edit it; sending from the example project is refused.
7. In your own project (paid plan, your own second email as the vendor), approve one email from Claude and check it arrives and is logged as Claude.

In Claude Code: `/plugin install trialagents-outsource --marketplace tarous89/trialagents_outsource`.

Build the Claude directory ZIP with `python scripts/package-plugins.py --host claude --output dist`.

## ChatGPT app

`docs/CHATGPT.md` sets out how the ChatGPT version differs from the Claude one and why. In short: the same workspace, bundled into one document (`dist/outsource-chatgpt.html`) and shown full screen; one tool per operation (`mcp/chatgpt-operations.mjs`) on the same handlers, store and audit log; files the user attaches in ChatGPT taken through `openai/fileParams`; plans and billing on the website.

### Activation

Nothing to switch on beyond staging this release: the ChatGPT endpoint ships with the Claude one and `OUTSOURCE_ENABLED` covers both.

1. Stage and deploy the Intel web service as above, then `intel_mcp` (its ingress already forwards `/outsource/chatgpt` and `/.well-known/oauth-protected-resource/outsource/chatgpt`).
2. Check the public paths:

   ```bash
   curl -si -X POST https://mcp.trialagents.com/outsource/chatgpt | head -5
   ```

   It answers 401 with `WWW-Authenticate: Bearer resource_metadata="https://mcp.trialagents.com/.well-known/oauth-protected-resource/outsource/chatgpt"`.

   ```bash
   curl -s https://mcp.trialagents.com/.well-known/oauth-protected-resource/outsource/chatgpt
   ```

   It returns `resource` `https://mcp.trialagents.com/outsource/chatgpt` and `scopes_supported` `["mcp:tools"]`.
3. When the app is published, put its directory link in `app/web/listings.json` (`"ChatGPT": "https://chatgpt.com/apps/…"`), rebuild and stage. The website's Open in ChatGPT then opens the app, and Draft in ChatGPT copies the prepared request and opens the app. Until then both copy the request with instructions. The build accepts only https links on chatgpt.com.

### Directory materials

| Deliverable | Build | Contents |
| --- | --- | --- |
| Private browser test ZIP | `python scripts/package-plugins.py --host chatgpt --browser-app-id "$OUTSOURCE_TEST_APP_ID" --output dist` | The manifest points to the registered Outsource app in `.app.json`. The name contains `chatgpt-browser`. |
| Public submission ZIP | `python scripts/package-plugins.py --host chatgpt --output dist` | `plugin.json` (listing copy, three starter prompts, five positive and three negative review cases, `commerce: false`, release notes), the portable `mcp.json` (OAuth with dynamic client registration, scope `mcp:tools`, and the `authorizationUrl`, `tokenUrl` and `registrationUrl` of the TrialAgents authorization server, which the upload requires), the `outsource` skill, README and artwork. The name contains `chatgpt-submission`. |

The package lives in `plugins/chatgpt/`. The script refuses a package that names the other assistant, a review set that is not five and three, or a connection to another URL. The artwork is the TrialAgents mark (`assets/logo.png` light, `assets/logo-dark.png` dark).

### Private test with real accounts

Use two TrialAgents test accounts that you own (A: the sponsor, on a paid test plan; B: a second address of yours, acting as the vendor contact), not customers' data.

1. In ChatGPT on the web, signed in to the target account or workspace: **Settings › Apps (or Plugins) › Add custom MCP server**. Name **TrialAgents Outsource**, URL `https://mcp.trialagents.com/outsource/chatgpt`, OAuth with dynamic client registration. Copy the app ID it is given into `OUTSOURCE_TEST_APP_ID`, build the browser ZIP and import it.
2. Start a new chat: "Open my Outsource workspace." Sign in as A; the consent page names TrialAgents Outsource and ChatGPT. The workspace opens full screen on the example project. Header: **Open app** only; it opens outsource.trialagents.com at the same screen.
3. Open a vendor and ask "What is this vendor's status?". ChatGPT calls `read_outsource_screen` and answers about that vendor.
4. On Assessment › Custom views, click **Ask ChatGPT**; the request lands in the chat with the project and screen. Ask for a price comparison; the view is saved, verified and shown.
5. Ask ChatGPT to add a vendor; it appears in the open workspace within a few seconds without a reload, and its log entry says ChatGPT.
6. Ask for a reminder draft; the send drawer opens with the draft. Edit it, ask "what does my draft say?" (ChatGPT reads your edit), then press Send: the example project refuses.
7. Delete the example project from Overview: the confirmation is a dialog inside the workspace, not a browser prompt.
   Before that, archive it from Overview: the dialog names its 2 open requests; confirm, find it under Projects › Archived, and restore it. Ask the assistant to archive it too: it should name the open requests and ask before closing them.
8. Settings › Personal and Support work inside the workspace. Settings › Billing states the plan and whether it includes sending: no plan cards, prices or plan buttons. On a free workspace, sending from your own project opens "Sending is not included", again with no plans or buttons.
9. In your own project (A's paid plan, B as the contact): attach a PDF in the chat and ask ChatGPT to add it to the draft request. The request's files list it. Ask ChatGPT to send the request to B; it shows the recipients and the text first. Approve; B receives it, and the log says ChatGPT. As B, ask a question; answer it from ChatGPT with an attached file and check B receives the file.
10. Run the five positive prompts from `plugin.json`, each in a fresh chat, and the three negative ones, checking each case's "Verify" line. The cases are repeatable on the same account: all five use the example project; the vendor and request cases handle an earlier run, and the qualification checks and Medpace's draft ratings are replaced. The reply's wording varies by model; what matters is that the project is fetched and what is saved. Record the result for the ZIP version and accounts used.
11. On outsource.trialagents.com as A: Settings › App shows ChatGPT as connected; **Disconnect** removes it, and the next ChatGPT call asks to sign in again.

### Submitting

1. Build the submission ZIP.
2. In the OpenAI developer platform, create the app submission for the `https://mcp.trialagents.com/outsource/chatgpt` server, upload the public ZIP (it declares the server in `mcp.json` and has no `.app.json`; the upload check requires `authorizationUrl`, `tokenUrl` and `registrationUrl`, so `mcp.json` names the Outsource endpoints `https://intel.trialagents.com/oauth/outsource/authorize` and `/oauth/outsource/token`, which set a missing `resource` to the Outsource ChatGPT resource before the shared OAuth server handles the request, because ChatGPT may leave `resource` out when these URLs are declared; the browser ZIP with the app ID is for private testing only), and fill in the form from `plugin.json`: listing copy, category, privacy, terms and support URLs (outsource.trialagents.com `/privacy`, `/terms` and `/support`, public without sign-in), the review test cases and a reviewer account.

   Entered in the portal only, not in the ZIP:
   - a demo recording of the five positive cases;
   - a reviewer demo account: a TrialAgents account whose workspace has the example project *Phase 2 CRO for EX-204 in NSCLC* (it never emails anyone) and a paid entitlement, so Billing shows a plan that includes sending. Rehearse the cases on it, then reset it: delete the RFI for EX-204 imaging draft, remove Novotech and Precision for Medicine and clear Medpace's draft ratings (ask the assistant), or start from a new account.
3. Scan the deployed endpoint's tools in the form and check the annotations against the table below before submitting.
4. Once approved and published, put the listing link in `app/web/listings.json` (Activation, step 3) and deploy.

### Permissions and tool review

The connection requests the `mcp:tools` scope. Outsource checks the member's workspace role on every operation (read only, editor, owner). Each operation the model can call is its own tool:

| MCP tool | Read only | Destructive | Open world | Notes |
| --- | --- | --- | --- | --- |
| `open_outsource` | Yes | No | No | Shows the workspace; with `email` it opens a draft in the send drawer, sending nothing |
| `list_outsource_projects`, `read_outsource_project`, `read_outsource_vendor`, `read_outsource_responses`, `read_outsource_logs`, `read_outsource_screen`, `search_outsource_directory`, `list_outsource_views`, `read_outsource_view`, `read_outsource_view_guide` | Yes | No | No | |
| `create_outsource_project`, `add_outsource_note`, `add_outsource_vendor`, `comment_outsource_vendor`, `log_outsource_vendor_activity`, `create_outsource_view` | No | No | No | Only add records |
| `update_outsource_project` | No | Yes | Yes | Changing the owner emails the new owner (a member) |
| `delete_outsource_project`, `update_outsource_vendor`, `remove_outsource_vendor`, `move_outsource_vendor`, `check_outsource_qualifications`, `delete_outsource_request`, `rate_outsource_response`, `record_outsource_award`, `update_outsource_onboarding`, `save_outsource_settings`, `update_outsource_view`, `save_outsource_view_values`, `delete_outsource_view` | No | Yes | No | Replace or delete; nobody is emailed |
| `archive_outsource_project`, `restore_outsource_project` | No | Yes | No | Archived projects are listed apart and read-only. Archiving closes the project's open requests (vendors can no longer answer; nobody is emailed), only with `close_open_requests` after the user agrees; otherwise the call names them and does not run |
| `save_outsource_request` | No | Yes | No | `file` (openai/fileParams): adds the user's attachment to the draft's files |
| `send_outsource_email` | No | Yes | Yes | Emails vendors; `file` only with an answer or a follow-up. An email cannot be recalled |
| `outsource_workspace_request` | — | — | — | The workspace's own requests; `openai/visibility: private`, never offered to the model |

Attachments are downloaded only from ChatGPT's file store (`*.oaiusercontent.com`, `*.openai.com`, `*.oaistatic.com`, and its blob storage after a redirect), over https, up to 8 MB.

## The shared database client

In the Intel app, Outsource uses the postgres.js client from `getSql()`, which drizzle-orm also wraps (`db/index.ts`). Drizzle makes that client's serializers for dates and JSON pass-throughs, so a Date or object parameter would reach the driver unconverted and fail (`ERR_INVALID_ARG_TYPE`), and its timestamps come back as Postgres text. The adapter therefore wraps the client in `portable()` (`app/server/params.mjs`), which sends dates as ISO text and objects as JSON. The suites run every store call through a stand-in for that client (`tests/host-db.mjs`), which refuses such parameters and returns timestamps as text.

## Known limits of this release

- **Vendor sign-in does not prove the email yet.** Intel accounts are not email-verified today, so anyone who has a vendor's link could create an account with that vendor's address. Until Intel verifies email, the 192-bit link is what protects a request. Requiring `users.email_verified` for vendors is a small change once Intel sends verification emails.
- **Files** are stored in Postgres, up to 8 MB each and 24 MB per call.
- **Directory links.** Until each app is published and its link is in `app/web/listings.json`, the website's "Open in ChatGPT / Claude" copies the prepared request with instructions.
- **Connections** are shown and can be removed in Settings › App on the website; connecting starts in the assistant.
- **The weekly summary email** is milestone 6.
