# Research methodology

Use public or authorized business information. Maintain a source for each claim and distinguish the scope of what each source proves. Never copy full third-party directories into the repository. Review usage rights before systematic collection or redistribution. Do not store patient information, private correspondence or customer project data.

## Discovery order

| Priority | Source | Use and limitation |
| --- | --- | --- |
| 1 | Existing CTIS records and current /cros aliases | Reconcile historical organizations and explicit sponsor duties. Neither a duty nor the country list establishes a local business. |
| 1 | Official company and facility pages | Verify current services, identity, locations and inquiry channels. Separate claims from independent evidence. |
| 1 | National CRO associations and GLP registers | Find regional firms and facility scopes. Membership and GLP status alone do not establish commercial availability. |
| 1 | ClinicalTrials.gov | Find candidates and study context. [Collaborator](https://clinicaltrials.gov/policy/protocol-definitions) includes support such as funding. Require an explicit attributable role. |
| 2 | WHO ICTRP, national trial registries, life-sciences associations, conference exhibitors and authorized directories | Broaden local coverage and corroborate records. Resolve duplicates before counting. |
| 3 | Later company registration and corrections | Treat submissions as leads requiring review. |

Examples for initial source discovery include the [Japan CRO Association](https://www.jcroa.or.jp/english/member/), [ACRO](https://www.acrohealth.org/acro-members/), [WHO data providers](https://www.who.int/tools/clinical-trials-registry-platform/network/data-providers) and [Germany's dated GLP facility list](https://www.bfr.bund.de/cm/343/verzeichnis-der-pruefeinrichtungen-im-ueberwachungsprogramm.pdf). Check for newer versions. The catalog is an editorial search vocabulary informed by the CTIS duty list, the existing service tags, and commercial catalogs such as [Charles River](https://www.criver.com/solutions). It is not an official registry classification.

## Workflow

1. Select one country and service, including local-language terms and trade names. Track missing combinations. Run a separate reconciliation queue for existing names. A no-result search describes that search only.
2. Resolve identity and external availability using [qualification](QUALIFICATION.md). Preserve original spelling and legal suffixes. Use normalized names for candidate matching only. Keep distinct facilities separate and avoid automatic merges from generic domains.
3. Map each service to a canonical ID or a defensible parent. Preserve unexplained language in unmapped_terms. Capture source and check date for each fact. Separate provider claims, attributed experience and independent corroboration.
4. Review the project key across registry IDs, protocol identifiers, sponsor, dates and title. Merge counts only when the study match is supported. Preserve both registry IDs and source provenance. Separate multiple assignments even if they share one project key.
5. Collect only published commercial channels. Prefer a relevant business development email or inquiry form, then general contacts. Never guess an email address, test a mailbox, send a message, or repurpose participant, investigator or safety-reporting contacts. Keep named professional channels restricted. Mark obsolete or suppressed channels internal and remove from serving.
6. Validate offline, then review the evidence against the actual source. A valid submission is a proposal. Hold conflicts or stale contacts for review. Keep corrections, superseded claims and their sources in history. A six-month revisit is a pilot suggestion. Recheck earlier on acquisitions, contradictions, corrections or approaching credential expiry.

## Mapping and search behavior

Read [CTIS mappings](taxonomy/ctis_mapping.json) in source context. Use the Engine code list only for the corresponding CTIS field. Split multiple duties, keep original codes and text, and prefer the most specific unambiguous original duty. Codes 4, 9, 11, 12 and 13 are broad. Code 15, unknown codes, conflicts and unclassified free text require review. The old directory's catch-all labels may combine different roles. Recheck originals before attaching service evidence. Never create a new canonical term automatically.

Normalize case, punctuation, whitespace and Unicode for lookup. Resolve an exact ID or label first, then whole synonyms. Present ambiguous or related services as options. Never infer delivery of each linked term. A broad search can find more specific descendants. A broad claim alone cannot satisfy a narrow requirement. Unknown filters return an explicit unresolved term. Treat a GLP toxicology search as a service and a facility qualification requirement. GLP auditing is a different service.

**Scope of evidence.** Count distinct project keys for one provider and matching role. Require all requested experience constraints on the same project and assignment. Never combine Phase II work in one study with a different oncology study to claim Phase II oncology experience. A study country is not automatically a delivery country. Display offers and evidence separately. Unregistered providers remain eligible for capability searches. No trial count implies capacity, quality, completion or a preferred rank.
