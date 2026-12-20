"""Generate or check the readable taxonomy from the JSON source files."""
import json
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]


def read(name):
    return json.loads((root / "taxonomy" / (name + ".json")).read_text(encoding="utf-8"))


catalog = read("services")
aliases = read("service_synonyms")["aliases"]
lines = ["# Drug development service catalog", "",
         "Version " + catalog["version"] + ". Generated from [services](taxonomy/services.json) "
         "and [search aliases](taxonomy/service_synonyms.json). "
         "Search terms help discovery. Check the original evidence before assigning a service.", ""]
for stage in catalog["stages"]:
    lines.extend(["## " + stage["label"], ""])
    for category in stage["categories"]:
        lines += ["### " + category["label"], "", "| Service and ID | Scope | Search terms |",
                  "| --- | --- | --- |"]
        for item in category["services"]:
            key = item["id"]
            lines.append(f"| {item['label']} `{key}` | {item['definition']} | "
                         f"{', '.join(aliases[key])} |")
        lines.append("")
path = root / "SERVICE_CATALOG.md"
body = "\n".join(lines)
if sys.argv[1:] == ["--write"]:
    path.write_text(body, encoding="utf-8")
elif path.read_text(encoding="utf-8") != body:
    raise SystemExit("Service catalog is stale. Run catalog.py --write")
else:
    print("OK: readable catalog matches JSON")
