"""Offline v1 contract checks. Run without arguments for the bundled tests."""
import json
import re
import sys
import unicodedata
from copy import deepcopy
from pathlib import Path

from jsonschema import Draft202012Validator, FormatChecker, ValidationError
from referencing import Registry, Resource

ROOT = Path(__file__).resolve().parents[1]


def check(ok, message):
    if not ok:
        raise ValueError(message)


def distinct(pairs):
    check(len(dict(pairs)) == len(pairs), "Duplicate JSON property")
    return dict(pairs)


def load(path):
    return json.loads(path.read_text(encoding="utf-8"), object_pairs_hook=distinct)


def indexed(records, field="id"):
    result = {x[field]: x for x in records}
    check(len(result) == len(records), "Duplicate " + field)
    return result


def normalized(term):
    return " ".join(re.findall(r"\w+", unicodedata.normalize("NFKC", term).casefold()))


tax = {p.stem: load(p) for p in (ROOT / "taxonomy").glob("*.json")}
check(all(t["version"] == "1.0.0" for t in tax.values()), "Version mismatch")
stages = indexed(tax["services"]["stages"])
categories = indexed([c for s in stages.values() for c in s["categories"]])
services = indexed([x for c in categories.values() for x in c["services"]])
levels = dict(stage=stages, category=categories, service=services)
check((len(stages), len(categories), len(services)) == (6, 44, 178), "Review catalog counts")
check(all(s["categories"] for s in stages.values()), "Empty stage")
check(all(c["services"] for c in categories.values()), "Empty category")
check(all(x["definition"].strip() for x in services.values()), "Missing definition")
terms = {}
syn = tax["service_synonyms"]
check(set(syn["aliases"]) == set(services), "Incomplete alias coverage")
for level, entries in levels.items():
    for key, entry in entries.items():
        check(re.fullmatch("[a-z][a-z0-9_]*", key), "Invalid ID")
        aliases = syn["aliases"].get(key, []) if level == "service" else []
        if level == "category":
            aliases = syn["category_aliases"].get(key, [])
        if level == "service":
            check(aliases, "Missing alias for " + key)
        for label in [entry["label"], *aliases]:
            term = normalized(label)
            check(term and terms.setdefault(term, (level, key)) == (level, key),
                  "Ambiguous term " + term)
check(set(syn["category_aliases"]) <= categories.keys(), "Unknown category alias")
for parent, children in syn["related"].items():
    check(parent in services and parent not in children and set(children) <= services.keys(),
          "Invalid related service")


def scope(item):
    check(item["target"] in levels[item["level"]], "Unknown taxonomy target")


mapping = tax["ctis_mapping"]
duties = indexed(mapping["duties"], "code")
check(set(duties) == {str(n) for n in range(1, 16)}, "Incomplete CTIS duties")
check(len(mapping["legacy_labels"]) == 22, "Legacy labels")
for item in [*duties.values(), *mapping["legacy_labels"].values()]:
    if item["level"] == "review":
        check(item["target"] is None, "Unmapped duty has a target")
    else:
        scope(item)
check(duties["15"]["level"] == "review" and duties["4"]["level"] == "category",
      "Do not infer specialties")
types = indexed(tax["organization_types"]["types"])
schema = {}
drafts = {}
registry = Registry()
for path in sorted((ROOT / "templates").glob("*.json")):
    doc = load(path)
    if path.stem.endswith("_draft"):
        drafts[path.stem.removesuffix("_draft")] = doc
        continue
    Draft202012Validator.check_schema(doc)
    registry = registry.with_resource(doc["$id"], Resource.from_contents(doc))
    schema[path.stem] = doc
fields = schema["provider_profile"]["properties"]
check(set(fields["primary_type"]["enum"]) == set(types), "Type drift")
check(set(fields["additional_types"]["items"]["enum"]) ==
      {k for k, v in types.items() if v["eligibility"] == "eligible"}, "Eligibility drift")
for name, contract in schema.items():
    draft = drafts["provider" if name == "provider_profile" else name]
    check(set(contract["properties"]) == set(draft), "Draft drift in " + name)
validator = Draft202012Validator(schema["research_output"], registry=registry,
                                 format_checker=FormatChecker())


def validate(batch):
    validator.validate(batch)
    records = indexed(batch["records"], "provider_id")
    for pair in batch["duplicate_candidates"]:
        check(pair["candidate_id"] in records and pair["candidate_id"] != pair["existing_id"],
              "Invalid duplicate candidate")
    if batch["scope"]:
        scope(batch["scope"])
    countries = set(tax["countries"]["values"])
    check(batch["country"] is None or batch["country"] in countries, "Unknown country")
    for p in records.values():
        review = p["review"]
        sources = indexed(p["sources"])
        places = indexed(p["locations"])
        history = indexed(p["experience"])
        for field in ("contacts", "certifications", "services"):
            indexed(p[field])
        for item in [p, review, *places.values(), *history.values(), *p["services"],
                     *p["certifications"], *p["contacts"]]:
            for field, value in item.items():
                if field.endswith("source_ids"):
                    check(set(value) <= sources.keys(), "Unknown source in " + field)
                if field in ("therapeutic_areas", "modalities", "phases"):
                    check(set(value) <= set(tax[field]["values"]), "Unknown " + field)
                if field in ("countries_served", "trial_countries", "delivery_countries"):
                    check(set(value) <= countries, "Unknown country")
            if item.get("country"):
                check(item["country"] in countries, "Unknown country")
            if item.get("facility_id"):
                check(item["facility_id"] in places, "Unknown facility")
        if p["countries_served"] or p["regions_served"]:
            check(p["coverage_source_ids"], "Missing coverage source")
        if any(p[k] for k in ("modalities", "therapeutic_areas", "indications", "phases")):
            check(p["expertise_source_ids"], "Missing expertise source")
        if review["next_review_on"]:
            check(review["next_review_on"] > review["reviewed_on"], "Invalid review interval")
        check(p["primary_type"] not in p["additional_types"], "Repeated primary type")
        if review["decision"] == "include":
            check(types[p["primary_type"]]["eligibility"] == "eligible", "Ineligible type")
        else:
            check(all(c["visibility"] == "internal" for c in p["contacts"]), "Unapproved contact")
        for claim in p["services"]:
            scope(claim["scope"])
            kinds = {sources[i]["kind"] for i in claim["source_ids"]}
            if claim["basis"] == "offered":
                check(kinds & {"official_site", "service_page"}, "Missing direct offer")
            if claim["basis"] == "independently_verified":
                check(kinds & {"authority", "publication", "sponsor_document"},
                      "Missing independent source")
            for ref in claim["experience_ids"]:
                check(ref in history and history[ref]["status"] != "association_only",
                      "Experience missing or association only")
                check(set(history[ref]["source_ids"]) & set(claim["source_ids"]),
                      "No shared experience source")
        for c in p["contacts"]:
            check(set(c["service_ids"]) <= services.keys(), "Unknown contact service")
            check(any(sources[i]["kind"] in {"official_site", "service_page"}
                      for i in c["source_ids"]), "Missing official contact source")


def self_test():
    sample = load(ROOT / "examples/research_output.json")
    validate(sample)
    cases = [
        (0, "primary_type", "site_only"),
        (0, "services", []),
        (0, "services.0.scope.target", "invented"),
        (0, "services.0.source_ids", ["authority"]),
        (0, "services.1.source_ids", ["lab"]),
        (0, "services.1.facility_id", "missing"),
        (0, "contacts.0.visibility", "public_candidate"),
        (0, "contacts.0.source_ids", ["missing"]),
        (0, "contacts.0.status", "suppressed"),
        (0, "contacts.0.value", "invalid"),
        (0, "locations.0.country", "ZZ"),
        (0, "review.reviewed_on", "2026-02-30"),
        (1, "experience.0.status", "association_only"),
        (1, "experience.0.phases", [7]),
        (1, "services.1.experience_ids", ["missing"]),
        (1, "coverage_source_ids", []),
        (2, "review.decision", "include"),
        (3, "review.decision", "include"),
    ]
    for index, field, value in cases:
        candidate = deepcopy(sample)
        target = candidate["records"][index]
        *parts, last = field.split(".")
        for part in parts:
            target = target[int(part) if part.isdigit() else part]
        target[last] = value
        try:
            validate(candidate)
        except (ValueError, ValidationError):
            continue
        raise AssertionError("Invalid fixture accepted: " + field)
    print(f"OK: {len(services)} services, {len(duties)} duties, {len(types)} types, "
          f"{len(sample['records'])} examples, {len(cases)} rejection cases")


if __name__ == "__main__":
    self_test()
    for arg in sys.argv[1:]:
        validate(load(Path(arg)))
        print("Valid batch:", arg)
