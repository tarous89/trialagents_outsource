# Decision record

Recorded 20 December 2026. These decisions distinguish agreed product direction from operational defaults used to make the first templates testable. Later changes should identify the decision they replace.

| ID | Agreed direction | Consequence |
| --- | --- | --- |
| D01 | Keep steps 1–5 in an isolated branch of TrialAgents Outsource. | This supersedes creating a separate private providers repository. Keep main unchanged until finalization. Source files live in this folder. |
| D02 | Maintain one global provider catalog for the public CRO directory and Outsource. | Both consume the same qualified provider IDs. Preserve the existing public route and protect historical aliases and links. Future apps can reuse approved interfaces. |
| D03 | Make contracted external work the inclusion test. | Sponsors, internal affiliates, hospitals and universities retain their historical trial roles. Internal work alone cannot qualify them. A distinct external academic unit can qualify in its own right. |
| D04 | Group services by stage, category and individual service. | Use stable IDs, definitions, synonyms, separate organization types and independent geography, modality, indication and phase filters. Include CMC and post-approval now in the catalog even if data collection is phased. |
| D05 | Use CTIS duties and existing TrialAgents labels as clinical evidence. | Preserve source strings and specific roles. ClinicalTrials.gov collaborators, sponsors and sites are leads only. Global discovery must include providers absent from registries. |
| D06 | Separate commercial offerings, documented experience and independent verification. | One claim per basis, scope and source set. Keep assignment separate from completed work. Trial counts alone cannot establish quality, capacity or commercial availability. |
| D07 | Collect business contact channels with provenance and verification dates. | Prioritize official inquiry forms, business development and general commercial channels. Keep detailed contacts and matching in Outsource. Never use recruitment contacts as sales leads. |
| D08 | Keep a master PostgreSQL store and publish a limited export plus an authenticated search interface. | First assess reuse of Render intel-agent-db with isolated providers schema, capacity and access checks. A dedicated instance remains an option. No production data in Git. |
| D09 | Protect existing systems. | Engine retains clinical write ownership. No provider process gets clinical owner credentials. Future provider writers require separate, explicitly scoped rights compatible with Engine policy. Use a separate instance if isolation cannot be guaranteed. |
| D10 | Build private research tools after the data model is approved. | Support structured discovery, qualification, enrichment, verification, resumable jobs, duplicate review and audit history. Assess quality and cost before paid automation. |
| D11 | Pilot 100 varied organizations before full expansion. | Preserve the original records and snapshots. Validate end-to-end before replacing existing reads. Keep rollback available for both consumers. |
| D12 | Maintain evidence over time. | Reverify, discover missing companies, handle corrections and later support reviewed provider claims. Company self-registration supplies leads only. |

## Defaults for pilot review

The exact IDs, English synonyms, type boundaries, confidence labels, contact eligibility rules, sample composition and six-month review suggestion are v1 editorial choices. Public general contacts default to off. Evidence licensing, data retention, correction workflow ownership, ranking weights, release thresholds, database capacity and infrastructure budget remain open before production. An example in this repository grants no publication or outreach permission.
