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
| `mcp.trialagents.com` | In `intel_mcp`, `OutsourceIngress` forwards `/outsource/...` and its discovery paths to the web service, as `CtisIngress` does | `integration/shared-mcp/` |

Memory: the service has 512 MiB for the web app (V8 old space capped at 160 MB), the report worker and the background loops. Outsource adds no process of its own: its email loop is a thread of the shared background process (about 100 MiB idle for the three loops, against about 150 MiB as three processes; the CTIS catalog briefly adds about 140 MiB at each start). The web app holds the parsed CRO directory (about 15 MB) only for 10 minutes after the last vendor search.

Outsource is on by default, as CTIS is; `OUTSOURCE_ENABLED=false` turns off the page, the API, the worker, the webhook branch, the Claude endpoint and its OAuth audience.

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
2. Create a project, add a vendor with your own second email as its contact and save a draft request. Sending opens "Sending needs a paid plan".
3. Upgrade in Settings › Billing (test mode first). After Stripe returns, Billing shows the plan.
4. Send the request. The invitation arrives from `… via TrialAgents` at the `AUTH_FROM_EMAIL` address; its link opens `/r/<token>`, asks the vendor to create an account, then shows the request.
5. As the vendor, ask a question, answer and submit. The sponsor gets "New question" and "responded" emails; the vendor gets a receipt.
6. As the sponsor, answer the question, rate, and record the award with a notice ticked. Settings › Logs lists each step and every email sent.
7. Resend the request from Vendors. The old link stops working.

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

## Known limits of this release

- **Vendor sign-in does not prove the email yet.** Intel accounts are not email-verified today, so anyone who has a vendor's link could create an account with that vendor's address. Until Intel verifies email, the 192-bit link is what protects a request. Requiring `users.email_verified` for vendors is a small change once Intel sends verification emails.
- **Files** are stored in Postgres, up to 8 MB each and 24 MB per call.
- **ChatGPT** is not connected yet (step 5 in `docs/ASSISTANTS.md`). On the website, "Open in ChatGPT / Claude" prepares a prompt to copy.
- **Disconnecting Claude** is done in Claude's connector settings; Outsource Settings has no connect or disconnect button yet.
- **The weekly summary email** is milestone 6.
