# Scope and product boundaries

## Problem

The original October 2026 rollout recorded 3,556 canonical provider pages. This is a historical snapshot size, not a current count of qualified CROs. In the current design the public build reads `content/cros/registry.json` and `content/cros/trials.json.gz`. The [directory builder](https://github.com/tarous89/trialagents-public/blob/main/worker/cro-data.js) requires trial evidence, while the [role classifier](https://github.com/tarous89/trialagents-public/blob/main/static/cro-model.js) can retain unmatched free text. [Outsource](../app/server/directory.mjs) downloads the public index, filters within a trial and ranks by matching trial count. The [rollout notes](https://github.com/tarous89/trialagents-public/blob/main/CRO_ROLLOUT.md) document the historical baseline.

These choices miss non-EU and preclinical specialists, blur internal and external work, and can associate a company with countries where a study ran without evidence of local delivery.

## Desired outcome

A sponsor should be able to find a qualified provider anywhere in the world by service, with or without a registered trial. Cover discovery, nonclinical development, CMC, clinical operations and supporting services, regulatory and quality work, and post-approval services. Distinguish clinical CROs, preclinical CROs and adjacent vendors. Keep a CRO-only filter. Preserve all original source observations for traceability even if a candidate is excluded from discovery.

A search for a German general toxicology laboratory with a documented GLP scope should find a qualified facility without a trial. A search for Phase II oncology monitoring in Japan should distinguish an advertised Japanese offering from a documented assignment on an oncology study that included Japan. A request for confirmed local delivery needs direct evidence of the provider's country-specific role.

## Product access after integration

| Data or function | Public /cros | Outsource | Internal research |
| --- | --- | --- | --- |
| Qualified profiles, types, service scope, locations and website | Published subset | Yes | Yes |
| Trial experience and sources | Approved summary | Detailed permitted evidence | Full provenance |
| General business contact | Optional after review, off by default | Approved channels | Yes |
| Business development and named professional channels | Never | Approved current channels only | Restricted |
| Advanced matching, shortlisting, RFI and RFP | No | Yes | No outreach from research |
| Pending or excluded records, review notes, raw evidence, jobs | Never | Never in vendor results | Restricted |
| Customer projects, ratings, quotes and private contacts | Never | Existing workspace permissions | Outside the directory |

Public delivery uses an explicit field allowlist, including HTML, JSON, downloadable assets, search indexes and structured metadata. A hidden page element offers no protection. An Outsource customer adding a private vendor does not publish that vendor or change the shared catalog. A directory contact never grants permission to send a request.

## Boundaries for this branch

Define the catalog and research workflow only. No imports, scraping, live qualification, schema migration, database provisioning, API, MCP deployment, app edits, public publishing, customer-data processing, ranking changes or email. The pilot and subsequent integration remain future work.
