# Outsource in Claude and ChatGPT: plugin scope

Status: scoped and agreed, 3 Dec 2026. Steps 1 (server), 2 (MCP server, `mcp/`, `tests/mcp.test.mjs`) and 3 (Claude panel, `app/web/claude.js` → `dist/outsource-claude.html`, `tests/claude-widget.test.mjs`) and 4 (Intel wiring, the `mcp.trialagents.com` ingress and the plugin package `plugins/claude/`; see `docs/RELEASE.md` › Claude plugin) are built. The private test with a real Claude account is next. Claude end to end first; ChatGPT then reuses the same server.

## What the user gets

Install the plugin, ask Claude about vendor selection, and the Outsource workspace opens beside the chat: the same screens as outsource.trialagents.com (Overview, Scope, Vendors, Requests, Responses, Assessment, Custom views, Settings), rendered natively inside Claude, not a framed website. Everything the user does in the panel and everything Claude does through tools goes through the same server operations, permissions, plan limits and audit log (source `Claude`).

Differences from the web app, and nothing else:

| Web app | In Claude |
| --- | --- |
| Header: *Open in ChatGPT* / *Open in Claude* | Header: **Open app** (opens outsource.trialagents.com at the same project and screen) |
| *Ask ChatGPT* / *Ask Claude* buttons copy a prompt | **Ask Claude** only. It sends the prepared message into the chat, with the project, screen and selection attached, so Claude starts working at once |
| Billing, team invitations, personal account | Same screens; checkout and the billing portal open on the website |

## How it is built (copied from Pipeline and CTIS)

| Part | Pipeline / CTIS today | Outsource |
| --- | --- | --- |
| MCP URLs | `mcp.trialagents.com/pipeline/claude`, `/pipeline/chatgpt`; `/ctis/claude`, `/ctis/chatgpt` | `mcp.trialagents.com/outsource/claude` and `/outsource/chatgpt` |
| Where the MCP server runs | Inside the Intel web service; `intel_mcp` forwards the two paths (`ctis_ingress.py`) | Same: `app/outsource/claude` and `app/outsource/chatgpt` routes in `intel_agent_app`, an `outsource_ingress.py` in `intel_mcp` |
| Sign-in | Intel OAuth with one audience per assistant; consent page worded per product | Two Outsource audiences in `oauth-validation`, consent wording for Outsource, connect/disconnect in Settings › Personal |
| Panel in Claude | MCP App resource `ui://…/claude-workspace-v1.html`: the whole web app bundled, data through an app-only tool `pipeline_workspace_request` on the same connection; no iframe | `ui://trialagents-outsource/claude-workspace-v1.html`, app-only `outsource_workspace_request`, built from `app/web` by `scripts/build.mjs` |
| Context for Claude | App tool `read_current_pipeline_view` + `read_active_pipeline_selection` (signed `panel_instance`) | `read_current_outsource_screen`: project, screen, selected vendor/request/response, filters and draft state |
| Plugin package | `plugins/claude/.claude-plugin/plugin.json`, `.mcp.json`, one skill, README, icon; marketplace install | Same under `plugins/claude`, skill `run-vendor-selection`; `plugins/chatgpt` later |

## Tools (Claude)

Pipeline shows Claude read tools plus two combined write tools, so the user approves each kind of change once. Outsource follows that, and keeps anything that emails a vendor separate so it is approved every time.

| Tool | Does |
| --- | --- |
| `open_outsource` | Show the workspace at a project, screen, vendor, request, response or view |
| `read_outsource` / `read_outsource_followup` | Projects and project details (scope, vendors, requests, responses, ratings, award). The first call shows the panel; follow-ups answer in text |
| `read_current_outsource_screen` | What the user is looking at in the panel. The panel saves its screen (project, screen, selection, open drawer and its draft) per person and panel; Claude reads it with the signed `panel_instance` from the result that showed the panel, so it cannot read another conversation's panel |
| `find_vendors` | Candidate vendors from the TrialAgents CRO directory (below) |
| `prepare_outsource_view`, `read_outsource_view`, `list_outsource_views` | Custom views |
| `edit_outsource_project` | Every project write: create a project, draft the scope, add/update/segment/remove vendors, record qualification checks with sources, notes and logs, draft and edit requests, draft ratings, answer settings |
| `change_outsource_views` | Create, revise, save values of or delete a custom view, then show it. A failed save is retried under the same request ID (the store's receipts make that safe), and the saved view is read back and compared before it is reported |
| `send_outsource_email` | Anything that emails a vendor: send a request, remind, resend, answer a question, send a follow-up, award and non-selection notices. Claude sends; the user approves each call |
| `prepare_outsource_email` | Opens the same email in the panel's send drawer with Claude's draft filled in, for the user to edit and send there |
| `outsource_workspace_request` | App-only: the panel's own reads and writes |

### Editing vendor emails

Every vendor email has editable text (the invitation message, reminder, resend note, answer, follow-up, award or non-selection notice) above the fixed parts the app adds (the vendor's link, the request summary, the sign-off). Claude writes that text and shows it before sending. The user can edit it in two ways:

- **In the chat:** Claude shows the recipients and the full message; the user asks for changes; Claude sends the final version through `send_outsource_email`, which Claude asks the user to approve, showing the same text.
- **In the panel:** `prepare_outsource_email` opens the send drawer with Claude's draft. The user edits it there and clicks Send, or tells Claude to send what is in the drawer (Claude reads it with `read_current_outsource_screen`).

The email preview shows the vendor's view, as on the web.

Every write carries the expected revision and a request UUID, as the web app does; retries never duplicate. Assistant drafts keep the assistant's name (vendors show *Suggested by Claude*, ratings *Drafted by Claude*) until a person accepts or edits them.

## Custom views (borrowed from Pipeline)

Pipeline's guardrails, kept: `prepare_…_view` first, which returns the data bindings, the theme and the save procedure; three renderers: **live** (a saved query, always current), **static** (as-of HTML/SVG snapshot with its date) and **interactive** (HTML with labelled inputs whose state is saved); 200 KB cap; sanitised markup (no scripts, iframes, forms posting out); a content hash verified after saving; version check on revise; retry under the same request ID; an audit entry. Theme: the Outsource tokens (Inter, its colours and spacing) so a view looks like the other tabs.

Outsource additions: a view belongs to a project and lives where the prototype already puts it, in **Assessment › Custom views** (the Table / Custom views toggle); it can read only that project's records; vendor-facing data (what vendors see) is never mixed with internal ratings in a view shared outside the team. Suggested starting views: CDA tracker, bid-defence scorecard, price comparison, response completeness, timeline to award.

## Building the vendor list

**Source 1 — TrialAgents CRO directory (built into `find_vendors`).** The public directory at trialagents.com/cros is served from one snapshot file (`/_snapshot/cros/index.json`, 3,556 companies, 5,950 trials, updated 2026-10-09). Each company lists its trials with service, trial country, therapeutic area, modality and phase. `find_vendors` reads that snapshot on the server (cached, refreshed daily), filters on those five dimensions (all in the same trial, as the website does), ranks by number of matching trials, and returns the top 10–50 with trial counts, the matched services and a link to the company page as evidence. This is the reliable route: the web page filters in the browser and has no filter URLs, so Claude cannot use it directly, and the Intel MCP needs a second connector and a paid account for more than ten results.

**What it does not cover.** The directory records which providers were named on EU/EEA clinical-trial applications in CTIS since 2021. It does not cover the US, APAC or other regions on their own, non-trial work (CMC and manufacturing, non-clinical/tox, most consulting), devices, or providers that are never named in an application. A trial count is recorded experience, not capability, quality or capacity.

**So the procedure the skill gives Claude:**

1. Read the scope (services, geography, phase, therapeutic area, modality, qualifications).
2. If any part is a clinical-trial service with EU/EEA geography, call `find_vendors`. Otherwise skip it.
3. For everything else (other regions, other services, niche specialists) use web search and the user's own suggestions. Never present the directory as complete.
4. Merge and deduplicate, then propose a longlist (default 10–20) with, for each vendor: why it fits, the source of each claim (*TrialAgents CRO directory*, a cited web page, or *you*), and qualifications checked against the scope with gaps left *Unknown*.
5. Add the vendors the user approves to the Longlist as *Suggested by Claude*. Contacts are left empty unless the user gives them; Claude does not research named people.

## Server work this needs

- Views: table, `view.prepare`, `view.save`, `view.list`, `view.read`, state save; renderer in the panel and on the web Custom views tab.
- Suggestions: vendor `suggested` gains `sources`; rating drafts carry `by`; accept/clear actions in the UI.
- Panel screen relay: `screen.save` / `screen.read` in the store (a small table, kept a day), so it works across service instances; `activity.latest` lets the panel refresh after Claude's changes.
- `find_vendors` with the snapshot cache.
- MCP server (`mcp/tools.mjs`, `mcp/http.mjs`), Claude widget entry (`app/web/claude.js`), build of the MCP App resource.
- Intel host: routes, OAuth audiences and consent wording, account connect/disconnect; `intel_mcp` ingress.
- Plugin package, skill, README, icon, marketplace entry; tests on the real server code (tools, permissions, retries, view guardrails) and a widget test.

## Order

1. Server: views, suggestions, selection, `find_vendors`.
2. MCP server and Claude tools, tested against PGlite like the web app.
3. Claude panel (bundled app, Open app, Ask Claude, screen context).
4. Intel host wiring, `intel_mcp` ingress, plugin package; private test with a real Claude account.
5. ChatGPT endpoint, widget and plugin.
