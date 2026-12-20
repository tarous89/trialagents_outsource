# Research contracts and field guide

These are exchange formats for review, not database migrations. Use JSON Schema Draft 2020-12. The four schema files use reserved example identifiers and relative references. Register them locally as in [validate.py](tests/validate.py). No network lookup is required.

| File | Purpose |
| --- | --- |
| [Provider draft](templates/provider_draft.json) | Blank starting record. Deliberately incomplete until populated. |
| [Provider profile](templates/provider_profile.json) | Internal organization, locations, evidence, contacts and qualification record. |
| [Service evidence](templates/service_evidence.json) | One specific service, category or stage claim for one evidence basis. |
| [Contact](templates/contact.json) | One professional channel, source, status, scope and visibility ceiling. |
| [Research output](templates/research_output.json) | Research batch, including gaps, duplicates, follow-up and resume information. |
| [Worked example](examples/research_output.json) | Four invented cases. Domains, names, credentials, IDs and study records are fictitious. |

For an empty starting point use the [contact draft](templates/contact_draft.json), [service evidence draft](templates/service_evidence_draft.json) or [batch draft](templates/research_output_draft.json). Fill required fields before validation. Only the four contract files are schemas.

## Field conventions

- Use version 1.0.0, opaque persistent provider IDs and local record IDs with lowercase letters, digits, underscores or hyphens. Keep stable IDs independent of display names and slugs. Use ISO dates and [country codes](taxonomy/countries.json). Unknown nullable scalars use null. Empty arrays mean no recorded values, never proven absence. Avoid fabricated placeholders in submissions.
- Preserve legal and display names, previous brands, parent, existing and former slugs, website, logo reference, business model, status, employee band, founding year and location count when supported. A logo URL does not establish redistribution rights. Record the sources for these details in identity_source_ids and identify supported facts in source summaries.
- Keep headquarters, offices, labs, clinical units, manufacturing sites and depots distinct. A location carries its own source. Explicit markets served use coverage_source_ids. Preserve a broad region as a region. Do not expand it into countries. Track where a study ran and where this provider delivered work separately.
- Use the existing Engine v11 [therapeutic areas](taxonomy/therapeutic_areas.json), [modalities](taxonomy/modalities.json) and [phases](taxonomy/phases.json). Split combined phases into components. Preserve specific indications. Attach provider-level expertise sources separately from trial context. Leave clinical phase empty for nonclinical work.
- Give each source a unique ID, original URL, publisher, type, title, page or section locator, observed date and short factual summary. Each source reference must resolve within the record. Distinguish the date checked from a study year or credential expiry. Record credential issuer, named facility where applicable, actual scope, validity and status. Retain unknown expiry as null.
- One service claim has one scope level and target, one basis, supporting sources, date and confidence. Link a facility when relevant. Do not use a company-wide credential to assert all labs qualify.

| Basis | Evidence required | Limitation |
| --- | --- | --- |
| offered | Direct external offer on official site or service page | No implied past work or certification |
| documented_experience | Sourced assignment or performance record linked by experience_ids | An assignment does not establish completion |
| independently_verified | An independent authority, publication or sponsor document supporting the exact claim | Verify independence and scope manually |

A project_key identifies the underlying study or project across sources. Use external_ids for all known identifiers. Record the raw role, duties including codes, sponsor, year, geography and supported project context. association_only is a lead excluded from service counts. Use assigned for delegated duties and performed only for explicit evidence of work carried out. Preserve links to the original historical provider.

Contacts use international phone format, published email addresses or HTTPS forms. One channel per record. Link service IDs only when explicit. A named professional email needs a published name and role. Visibility sets the most permissive possible audience. Public candidates require a separate release decision. Never export entire profiles. Review decision, audience, freshness, rights and current suppression status again at read time.

## Submitting a batch

Copy the worked structure and replace all synthetic values. Set mode, query, optional country and scope, researcher and completion date. Report unmapped terms, duplicate candidates, gaps and next actions. complete means the requested research was processed, including any pending records. partial requires an actionable checkpoint and gaps. no_results describes a completed empty search. blocked requires a reason and no records. Use a partial batch if some work succeeded. Store no passwords, personal access tokens, session links or credentials in checkpoints.

The validator checks form, IDs, selected evidence constraints and references. Reviewers still own identity resolution, source credibility, contact suitability and release authorization. No file in this folder publishes or changes live records.

## Future storage boundaries

The master store will need providers, aliases, locations, services, service categories, provider-service claims, contacts, experience, credentials, sources, reviews, append-only change history and research jobs. Clinical source observations remain Engine-owned. Use durable external identifiers and versions to link evidence. The public builder should consume an approved versioned subset. Outsource should use restricted, authenticated reads. Customer requests, budgets, scores, bids and private contacts remain in the existing application boundary. Physical schema, indexes, tenancy and migration procedures are step 6.
