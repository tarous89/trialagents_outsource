# TrialAgents provider directory

Version 1.0.0 · Working branch · 20 December 2026

A shared catalog for sponsors searching for drug development partners through [the public CRO directory](https://trialagents.com/cros) and TrialAgents Outsource. This folder contains the agreed design, classifications and research contracts for steps 1–5. It runs independently of the app. It has no production records, credentials, migrations, deployment steps or changes to vendor search.

| Task | Start here |
| --- | --- |
| Review the scope, product boundaries and rollout | [Scope](SCOPE.md) · [Decision record](DECISIONS.md) · [Roadmap](ROADMAP.md) |
| Browse the six stages, 44 categories and 178 services | [Service catalog](SERVICE_CATALOG.md) |
| Determine which organizations qualify | [Qualification rules](QUALIFICATION.md) · [Types](taxonomy/organization_types.json) |
| Plan a search and evaluate evidence | [Research methodology](RESEARCH_METHODOLOGY.md) · [Research instructions](prompts/) |
| Prepare a provider or a research batch | [Field guide](DATA_MODEL.md) · [Blank draft](templates/provider_draft.json) · [Fictional examples](examples/research_output.json) |
| Check a submission | [Offline validator](tests/validate.py) |

## Working with the catalog

The source of truth is [services.json](taxonomy/services.json). Every service has one persistent ID, one parent and a definition. Search [aliases](taxonomy/service_synonyms.json) and [CTIS mappings](taxonomy/ctis_mapping.json) reference those IDs. A service can be relevant at several stages. For example, bioanalysis lives under nonclinical development but can be linked to clinical experience. Store the service once and capture the project context separately.

Use the readable catalog for review. After edits run `python providers/tests/catalog.py --write` and commit the regenerated file with the JSON. Keep IDs stable when correcting labels. Record replacements and migrations before retiring IDs. Additions need definitions, aliases, a mapping review, a version update and fixture checks. Never reuse retired IDs. Unreviewed terms go to the research queue.

## Local checks

From the repository root with Python 3.10+ and the test dependencies installed in an isolated environment, run

```sh
python -m pip install -r providers/tests/requirements.txt
python providers/tests/catalog.py
python providers/tests/validate.py
python providers/tests/validate.py providers/examples/research_output.json
```

The last command also accepts private local batch paths. Keep real records outside Git. Tests read local files only. Structural checks cannot verify websites, actual external availability, ownership, independence, legal rights or commercial suitability. A reviewer must check those.

## Ownership

The canonical working folder is `providers/` in `tarous89/trialagents_outsource`, branch `providers/foundation-v1`. The branch stays separate until finalization. A future release must explicitly address both consumers. The [existing Outsource reader](../app/server/directory.mjs) and the existing public directory continue to operate unchanged.
