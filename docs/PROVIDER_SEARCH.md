# Provider search • 22 December 2026

Scope accepts one optional serviceId from app/server/catalogue.json. The picker groups 178 services under 44 selectable categories and six stage headings. Select a broad category to search its services. Omit the field to retain a previous selection on older clients or send an empty string to clear it.

Vendors → Find vendors opens with that selection. Review a vendor to prefill the editable form. Adding to the longlist and emailing remain separate actions. General contacts require review.

ChatGPT uses search_outsource_directory. Claude uses read_outsource with what set to directory. Both accept services as a list of IDs or labels and return service_options. Existing project create and update tools accept scope.serviceId. The endpoints, OAuth scopes, tool names and send permissions stay the same.

Matching CTIS application roles rank first. Phase, study country, modality and therapeutic area filters require the same trial. For other work use the catalogue without study filters, then check delivery geography separately. A company listing can support a match even without trial data. Missing trial counts are null. A role count in the supplementary index refers to the strongest single matching service, with one example trial. It is never a sum across services.

The checked-in provider-index.json is empty. The private server can load a Brotli-compressed JSON array from OUTSOURCE_PROVIDER_SNAPSHOT_BR (base64). The hosted snapshot omits email addresses and strips query strings from business links. Stage only into a private host that supplies the data. The stage script preserves the host export. Each server-only row contains name, domain, linked public slugs, service ID to [offer strength, source URL], role ID to [distinct trial count, example], inquiry URL and general mailbox. Use only resolved identities. Keep the export out of bundles, public repositories and plugin ZIPs. The public CRO pages receive aggregate coverage and aliases for existing trial services.

Release ChatGPT 0.1.7 and Claude 0.1.8 together with the hosted search update. Test a service or category, a trial filter combination, an unknown service and a nonclinical listing. The tests in tests/provider-directory.test.mjs and tests/scope-services.test.mjs run offline.
