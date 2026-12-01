# Outsourcing interface prototype

A clickable, in-memory prototype of the sponsor app and the vendor page. It is meant for review before the production build. It has no backend; every organization, person and email is fictional.

## Build and view

```sh
node build.mjs
```

Open `dist/index.html` in a browser. The *Prototype* control at the top of the page switches between the sponsor app and the vendor page. Deep links work too:

| Link | Screen |
| --- | --- |
| `#p1/overview` | Overview |
| `#p1/scope` | Scope |
| `#p1/vendors/o1:assess` | Vendors with an assessment open |
| `#p1/requests` · `#p1/requests/rfp` · `#p1/requests/edit` | Requests, one request set, editor |
| `#p1/responses/List/rs7:answers` · `#p1/responses/List/rs9:qa` | Responses list with answers or questions open |
| `#p1/responses/Table` · `#p1/responses/Custom views/v1` | Comparison table, a saved custom view |
| `#p2/overview` | Awarded project with onboarding |
| `#projects` · `#settings` | All projects, settings |
| `#supplier/signin` · `#supplier/respond/Questions` | Vendor page |

`node capture.mjs <outdir> [width]` screenshots every screen and drawer. It needs Playwright with Chromium, and it reports page errors and horizontal overflow.

## Where the styles come from

| File | Source | Rule |
| --- | --- | --- |
| `vendor/pipeline-shell.css` | `intel_agent_app/products/pipeline/dist/pipeline.html` styles (built from `app/web/shell.html` + `intel/billing.css`) | Verbatim. Do not edit. |
| `vendor/pipeline-header.html` | The same build's header shadow-root template | Verbatim except the product name and logo URL, which the build substitutes. |
| `vendor/intel-workspace.css` | Computed rules from Intel's research workspace (`intel_mcp/src/intel_mcp/ui/workspace-v1.html`), CROs table with Insights open, extracted through CSSOM | Document-level resets removed so Pipeline's base rules apply. Otherwise unchanged. |
| `src/outsourcing.css` | New | Only adds components the two apps lack, such as assessment marks, the compare matrix, follow-up threads and the supplier frame. It uses their colours, radii and type sizes. |

Production should import these styles from the shared source instead of copying them. The prototype vendors them so it renders without the other repositories.
