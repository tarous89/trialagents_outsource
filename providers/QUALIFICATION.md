# Organization qualification

Classify the operating entity that a sponsor can engage. A project role, membership, corporate name or certification alone never proves that an organization sells services externally. Record a decision even for rejected candidates so the next import does not recreate the same mistake.

## Decision procedure

1. **Resolve identity.** Compare official domain, local legal name, address, parent, historical names and facility. A shared acronym or corporate domain alone is insufficient. Keep the source name, aliases and old public slugs. Flag probable duplicates for review. A parent and its subsidiaries can have distinct capabilities.
2. **Establish external availability.** Find a current official service page, external client invitation, contract research offering, request-for-quote page or equivalent direct evidence for the identified unit. A generic contact page, a trial registration and a publication are insufficient on their own. Retain the URL, section, date and a short factual summary.
3. **Map the scope.** Identify at least one service or category actually offered. Choose the most specific defensible level. Never infer all child services from a label. A certificate applies only to its stated facility, test scope and validity period.
4. **Choose the type.** Use [the controlled list](taxonomy/organization_types.json). Primary type describes the main external business. Add other eligible types only with separate support. Full-service clinical status requires evidence of end-to-end contracted trial delivery across functions. A collection of single tasks does not establish that status.
5. **Record and review.** Store reviewer, date, sources, rationale, confidence and planned recheck. Promote only active, eligible providers with a medium or high confidence review, direct offer and resolved identity. Keep disputes and weak matches pending. Reviewers must check substantive claims even when the file validates.

| Decision | Required evidence | Directory treatment |
| --- | --- | --- |
| include | Identifiable active external provider, direct offer, relevant service scope, eligible type | Candidate for approved product exports |
| pending | Unclear identity, insufficient proof or conflicting sources | Research queue only |
| exclude | Affirmative evidence of exclusively internal work, site-only role, irrelevance, inactivity or confirmed duplicate | Preserve history and reason, omit as an independent vendor |

**Confidence.** High means a precise identity and scope with consistent, current evidence. Medium means the core facts are directly supported but peripheral details remain open. Low means uncertain identity or indirect support only. Missing evidence alone warrants pending. A rejected or superseded entry can be reopened on new evidence.

## Examples and edge cases

| Observation | Action |
| --- | --- |
| A university is listed as a collaborator with no details. | Pending. Seek a separate external service unit. |
| A university trials unit contracts with outside sponsors. | Include the unit as academic_provider. Keep unrelated hospital sites separate. |
| A sponsor affiliate handles safety only for its group. | Exclude as affiliate_internal. Preserve that study assignment. |
| A manufacturer has a separately marketed contract division. | Qualify that division as CMO or CDMO. Do not copy its capabilities to every affiliate. |
| A preclinical laboratory sells toxicology studies and has no clinical registrations. | Include. Verify GLP claims separately at facility level. |
| A vendor sells eTMF software. | Classify as technology. Software availability alone does not establish TMF management services. |
| An acquisition is reported with no detail about the surviving business. | Retain historical entities and attribution. Queue identity review before consolidating records. |
| A hospital is explicitly engaged only as a site. | Retain the site role. Exclude from vendor results when internal or site-only status is confirmed. |
| A CRO is listed as a sponsor on one study. | Evaluate the separate external offering. A sponsor role on that study does not disqualify an external CRO. |
