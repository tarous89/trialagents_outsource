# Outsourcing interface prototype

A clickable, in-memory prototype of the sponsor app and the vendor page. It is meant for review before the production build. It has no backend; every organization, person and email is fictional.

## Build and view

```sh
node build.mjs
```

Open `dist/index.html` in a browser. The *Prototype* control at the top of the page switches between the sponsor app and the vendor page. Deep links work too:

| Link | Screen |
| --- | --- |
| `#projects` | Projects |
| `#p1/overview` · `#p1/scope` | Overview, Scope |
| `#p1/vendors` · `#p1/vendors/o5` | Vendors, with a vendor's side panel open |
| `#p1/requests` · `#p1/requests/r1` · `#p1/requests/r1/sb` | Requests, a request's overview, one section |
| `#p1/requests/edit:r1` · `#p1/requests/dup:r1` | Edit request, duplicate and edit |
| `#p1/responses` · `#p1/responses/o1` · `#p1/responses/o5` · `#p1/responses/o7` | Responses list, submitted, in progress, declined |
| `#p1/assessment` · `#p1/assessment/views` | Assessment table, custom views |
| `#p2/overview` | Awarded project with onboarding |
| `#settings/Team` | Team plan |
| `#supplier/signin` · `#supplier/respond/overview` · `#supplier/respond/sb` · `#supplier/respond/questions` | Vendor page |

`node capture.mjs <outdir> [width]` screenshots every screen and drawer. It needs Playwright with Chromium, and it reports page errors and horizontal overflow.

## Where the styles come from

| File | Source | Rule |
| --- | --- | --- |
| `vendor/pipeline-shell.css` | `intel_agent_app/products/pipeline/dist/pipeline.html` styles (built from `app/web/shell.html` + `intel/billing.css`) | Verbatim. Do not edit. |
| `vendor/pipeline-header.html` | The same build's header shadow-root template | Verbatim except the product name and logo URL, which the build substitutes. |
| `vendor/intel-workspace.css` | Computed rules from Intel's research workspace (`intel_mcp/src/intel_mcp/ui/workspace-v1.html`), CROs table with Insights open, extracted through CSSOM | Document-level resets removed so Pipeline's base rules apply. Otherwise unchanged. |
| `src/outsourcing.css` | New | Only adds components the two apps lack, such as assessment marks, the compare matrix, follow-up threads and the supplier frame. It uses their colours, radii and type sizes. |

Production should import these styles from the shared source instead of copying them. The prototype vendors them so it renders without the other repositories.
