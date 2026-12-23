# Provider search • 23 December 2026

Scope accepts `serviceIds` with any combination of the 44 categories and 178 services. Six stage headings group the options. A category includes its services. The first selection remains available as `serviceId` for older clients. Omit the selection when editing unrelated fields. Send an empty array to clear it.

## Saving the scope

Save opens Vendors in the web and embedded apps. The same server transaction runs on project creation with a scope and on every explicit scope save. The service selection matches any category or service across the full directory. Free text and geography do not apply extra filters. Empty services mean no automatic matches. Omitting scope on owner or status edits leaves the list alone.

Only vendors created by this process have the internal scopeMatch marker. Existing project vendors, manual additions and explicit directory additions stay. The server preserves matching IDs, entered details and project segments, and skips existing company names. It removes stale automatic matches unless protected by a current or previous request, notice, communication log or award. Partial directory data can add matches but never remove them. A failed save rolls back both scope and vendor changes. No vendor email is sent.

The result includes vendorChanges with added, removed, updated and partial. Search and explicit bulk addition remain available to assistants for extra requests.

ChatGPT uses `search_outsource_directory` and `add_outsource_vendors`. Claude uses `read_outsource` with `what=directory` and `edit_outsource_project` with `action=add_directory_vendors`. Both accept service IDs or labels and return service_options, total, match_id and 1-based positions. Use offset to read later pages. Send the original filters without limit and offset, project, match_id and either positions or all=true. Adding the entire unfiltered directory requires an explicit request and filters.entire_directory=true.

The server recomputes matches before writing, rejects stale results, and skips existing company names across all project segments, ignoring case and whitespace. The project write uses the existing permission checks, transaction, audit log and retry receipt. OAuth, URLs and email permissions are unchanged.

Matching CTIS application roles rank first. Phase, study country, modality and therapeutic area filters require the same trial. For other work use the catalogue without study filters, then check delivery geography separately. A company listing can support a match even without trial data. Missing trial counts are null. A role count in the supplementary index refers to the strongest single matching service, with one example trial. It is never a sum across services.

The checked-in provider-index.json is empty. The private server can load a Brotli-compressed JSON array from OUTSOURCE_PROVIDER_SNAPSHOT_BR (base64). The hosted snapshot omits email addresses and strips query strings from business links. Stage only into a private host that supplies the data. The stage script preserves the host export. Each server-only row contains name, domain, linked public slugs, service ID to [offer strength, source URL], role ID to [distinct trial count, example], inquiry URL and general mailbox. Use only resolved identities. Keep the export out of bundles, public repositories and plugin ZIPs. The public CRO pages receive aggregate coverage and aliases for existing trial services.

ChatGPT 0.1.9 and Claude 0.1.10 include scope synchronization guidance. Run `node --test tests/{provider-directory,scope-services,vendor-selection,scope-sync}.test.mjs` for offline coverage.
