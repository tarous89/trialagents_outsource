# TrialAgents Outsource interface prototype

A clickable, in-memory prototype of the sponsor app and the vendor page. It is meant for review before the production build. It has no backend; every organization, person and email is fictional.

## Build and view

```sh
node build.mjs
```

Open `dist/index.html` in a browser. *Preview as vendor* on a request opens the vendor page, and *Return to app* comes back. Settings › Billing switches between the Free, Premium and Business plans, so you can see what each allows. Deep links work too:

| Link | Screen |
| --- | --- |
| `#projects` | Projects |
| `#p1/overview` · `#p1/scope` | Overview, Scope |
| `#p1/vendors` · `#p1/vendors/o5` | Vendors, with a vendor's side panel open |
| `#p1/responses/o1` · `#p1/responses/o5` · `#p1/responses/o7` | A response (submitted, in progress, declined), opened from Vendors |
| `#p1/requests` · `#p1/requests/r1` · `#p1/requests/r1/sb` · `#p1/requests/new` | Requests, a request's overview, one section, new request |
| `#p1/assessment` · `#p1/assessment/views` | Assessment table, custom views |
| `#p2/overview` | Awarded project with onboarding |
| `#settings/Personal` … `#settings/Support` | Settings: Personal, App, Team, Logs, Billing, Notifications, Support |
| `#supplier/signin` · `#supplier/respond/overview` · `#supplier/respond/sd` · `#supplier/respond/questions` | Vendor page |

The build also writes every email to `dist/emails/`: one HTML file and one text file (with From, Reply-To and Subject) per template, and `dist/emails/index.html` to review them together. Templates are in `app/shared/emails.js` (shared with the production server); see [docs/NOTIFICATIONS.md](../docs/NOTIFICATIONS.md).

`node capture.mjs <outdir> [width]` screenshots every screen and drawer. It needs Playwright with Chromium, and it reports page errors and horizontal overflow.

## Where the styles come from

| File | Source | Rule |
| --- | --- | --- |
| `vendor/pipeline-shell.css` | `intel_agent_app/products/pipeline/dist/pipeline.html` styles (built from `app/web/shell.html` + `intel/billing.css`) | Verbatim. Do not edit. |
| `vendor/pipeline-header.html` | The same build's header shadow-root template | Verbatim except the product name and logo URL, which the build substitutes. |
| `vendor/account-settings.css`, `vendor/account-personal.html`, `vendor/account-support.html` | Pipeline's shared account page (Settings › Personal and Support), extracted through CSSOM | Selectors scoped to `.acct`; document-level resets removed. Otherwise unchanged. |
| `vendor/intel-workspace.css` | Computed rules from Intel's research workspace (`intel_mcp/src/intel_mcp/ui/workspace-v1.html`), CROs table with Insights open, extracted through CSSOM | Document-level resets removed so Pipeline's base rules apply. Otherwise unchanged. |
| `src/outsourcing.css` | New | Only adds components the two apps lack, such as assessment marks, the compare matrix, follow-up threads and the supplier frame. It uses their colours, radii and type sizes. |

Production should import these styles from the shared source instead of copying them. The prototype vendors them so it renders without the other repositories.
