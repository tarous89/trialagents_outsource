# Outsourcing interface prototype

A clickable, in-memory prototype of the sponsor app and the supplier page. It is meant for review before the production build. It has no backend; every organization, person and email is fictional.

## Build and view

```sh
node build.mjs
```

Open `dist/index.html` in a browser. The *Prototype* control at the top of the page switches between the sponsor app and the supplier page. Deep links work too:

| Link | Screen |
| --- | --- |
| `#projects` | Projects |
| `#project/p1/Brief` | Brief |
| `#project/p1/Vendors/o1:assess` | Vendors with an assessment open |
| `#project/p1/Requests/r2` | Request detail |
| `#project/p1/Requests/edit` | Request editor |
| `#project/p1/Compare/table` · `/cards` | Compare |
| `#project/p2/Compare` | Awarded project with onboarding |
| `#project/p1/Custom views/v1` | A saved custom view |
| `#supplier/signin` · `#supplier/respond/Your response` | Supplier page |

`node capture.mjs <outdir> [width]` screenshots every screen and drawer. It needs Playwright with Chromium, and it reports page errors and horizontal overflow.

## Where the styles come from

| File | Source | Rule |
| --- | --- | --- |
| `vendor/pipeline-shell.css` | `intel_agent_app/products/pipeline/dist/pipeline.html` styles (built from `app/web/shell.html` + `intel/billing.css`) | Verbatim. Do not edit. |
| `vendor/pipeline-header.html` | The same build's header shadow-root template | Verbatim except the product name and logo URL, which the build substitutes. |
| `vendor/intel-workspace.css` | Computed rules from Intel's research workspace (`intel_mcp/src/intel_mcp/ui/workspace-v1.html`), CROs table with Insights open, extracted through CSSOM | Document-level resets removed so Pipeline's base rules apply. Otherwise unchanged. |
| `src/outsourcing.css` | New | Only adds components the two apps lack, such as assessment marks, the compare matrix, follow-up threads and the supplier frame. It uses their colours, radii and type sizes. |

Production should import these styles from the shared source instead of copying them. The prototype vendors them so it renders without the other repositories.
