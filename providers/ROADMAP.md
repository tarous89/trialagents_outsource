# Roadmap

| Step | Outcome | Status |
| --- | --- | --- |
| 1 | Isolated branch and providers folder in the existing Outsource repository | Included |
| 2 | Scope, decisions, ownership, access and transition rules | Included |
| 3 | Complete v1 service hierarchy, definitions, aliases and CTIS mapping | Included |
| 4 | Organization types, eligibility and review procedure | Included |
| 5 | Structured contracts, draft, research instructions, examples and checks | Included |
| 6 | Check Render capacity, ownership and least privilege. Design versioned tables, migration, backup and recovery. | Future |
| 7 | Implement a private research MCP with bounded batches, idempotent submissions, review history, safe retries and checkpoints. | Future |
| 8 | Run and review a 100-organization pilot. | Future |
| 9 | Reconcile the original directory, then expand by country and service. | Future |
| 10 | Integrate the public directory and Outsource after validation. | Future |

## Pilot proposal

Select 60 existing entries (20 frequent, 20 long-tail, 20 likely internal or ambiguous) and 40 discoveries (20 preclinical or discovery providers, 10 regional clinical CROs outside Europe, 10 CMC, technology or specialist firms). Include acquisitions, local names, academic units and providers with no trial evidence. Use overlapping checks for the Americas, Europe, Asia-Pacific, Africa and the Middle East. Report gaps in regional coverage. These are suggested sampling quotas.

Independently review each decision. Count false inclusions and false exclusions against adjudicated labels, duplicate merges and splits, unmapped duties, source-backed service accuracy, usable official business channels, stale records, source conflicts, geographic gaps and effort per approved record. Keep missing and uncertain cases in denominators. Decide thresholds after reviewing the pilot. No public release with unresolved private-data exposure.

## Transition and maintenance

Rebuild from preserved evidence and stable IDs. Retain all original labels and aliases, reconcile slug collisions, map eligible renamed providers to canonical URLs, and explicitly review exclusions for removal from search, sitemaps and old pages. Do not silently redirect an internal sponsor to a different vendor. Keep historic trial attribution with the original entity.

Produce a versioned public candidate export and a separate authenticated read interface. Compare representative searches and legacy counts against the current snapshot, including zero-trial providers, multiregistry duplicates and restricted contacts. Test a failed refresh, rollback, access controls, URL continuity and the deployed Intel app copy of Outsource. Switch consumers only after review. Keep the last known good versions until both are verified.

Track the last successful verification, revisit stale or disputed claims, queue newly observed CTIS parties, and monitor under-covered service-country pairs. Review future provider edits before promotion.
