#!/usr/bin/env python3
"""Validate and integrate the six new Vocvia field glossaries.

Run without arguments to validate seed files. Use --apply-data-only to append
validated terms and rebuild data bundles without changing UI files. Use --apply
to also update static counts and the homepage's bundle references.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "data" / "vocvia-terms.json"
SEED_DIR = ROOT / "data" / "seeds"
MINIMUM_PER_FIELD = 1000
FIELDS = [
    ("Animation", "qualified/animation.jsonl"),
    ("3D Modeling", "qualified/3d-modeling.jsonl"),
    ("Robotics", "qualified/robotics.jsonl"),
    ("Computer Engineering", "qualified/computer-engineering.jsonl"),
    ("Game Development", "qualified/game-development.jsonl"),
    ("Prompt Engineering", "qualified/prompt-engineering.jsonl"),
]
FIELD_PREFERENCE = ["Animation", "Robotics", "Computer Engineering", "3D Modeling", "Game Development", "Prompt Engineering"]
OWNER_OVERRIDES = {"swept volume": "3D Modeling"}
VALID_REVERSED_TITLE_PAIRS = {
    frozenset(("read after write hazard", "write after read hazard")),
    frozenset(("shot tracking", "tracking shot")),
}


def canonical_name(value: str) -> str:
    normalized = unicodedata.normalize("NFKC", value).casefold()
    normalized = normalized.replace("&", " and ")
    return re.sub(r"[^a-z0-9]+", " ", normalized).strip()


def word_count(value: str) -> int:
    return len(re.findall(r"\b[\w’'-]+\b", value))


def inverse_direction_pair(left: str, right: str) -> bool:
    if frozenset((canonical_name(left), canonical_name(right))) in VALID_REVERSED_TITLE_PAIRS:
        return True
    pattern = re.compile(r"^([a-z0-9]+)-to-([a-z0-9]+)(.*)$", re.IGNORECASE)
    a, b = pattern.match(left.strip()), pattern.match(right.strip())
    return bool(a and b and a.group(1).casefold() == b.group(2).casefold()
                and a.group(2).casefold() == b.group(1).casefold()
                and canonical_name(a.group(3)) == canonical_name(b.group(3)))


def read_seed(field: str, path: Path) -> list[dict]:
    if not path.is_file():
        raise FileNotFoundError(f"Missing seed for {field}: {path}")
    entries = []
    names = set()
    token_signatures = defaultdict(list)
    for line_number, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
        if not line.strip():
            continue
        try:
            item = json.loads(line)
        except json.JSONDecodeError as exc:
            raise ValueError(f"{path}:{line_number}: invalid JSON: {exc}") from exc
        if not isinstance(item, dict):
            raise ValueError(f"{path}:{line_number}: expected a JSON object")
        for key in ("name", "topic", "definition", "example"):
            if not isinstance(item.get(key), str) or not item[key].strip():
                raise ValueError(f"{path}:{line_number}: missing non-empty {key!r}")
        name = item["name"].strip()
        key = canonical_name(name)
        if not key:
            raise ValueError(f"{path}:{line_number}: unusable term name")
        if key in names:
            raise ValueError(f"{path}:{line_number}: duplicate term name {name!r} in {field}")
        names.add(key)
        token_signature = tuple(sorted(set(key.split())))
        earlier_titles = token_signatures[token_signature]
        if earlier_titles and not all(inverse_direction_pair(previous, name) for previous in earlier_titles):
            raise ValueError(f"{path}:{line_number}: reordered duplicate term title {name!r} in {field}")
        earlier_titles.append(name)
        if " — " in name or " -- " in name:
            raise ValueError(f"{path}:{line_number}: generated lens-style title is not allowed: {name!r}")
        definition_words = word_count(item["definition"])
        example_words = word_count(item["example"])
        if not 7 <= definition_words <= 52:
            raise ValueError(f"{path}:{line_number}: definition length {definition_words} is out of range")
        if not 4 <= example_words <= 45:
            raise ValueError(f"{path}:{line_number}: example length {example_words} is out of range")
        entries.append({
            "name": name,
            "topic": item["topic"].strip(),
            "definition": item["definition"].strip(),
            "example": item["example"].strip(),
        })
    for content_key in ("definition", "example"):
        content_seen = {}
        template_seen = {}
        for item in entries:
            normalized = re.sub(r"\s+", " ", item[content_key].casefold()).strip()
            if normalized in content_seen:
                raise ValueError(
                    f"{path}: repeated {content_key} for {content_seen[normalized]!r} and {item['name']!r}"
                )
            content_seen[normalized] = item["name"]
            template = re.sub(re.escape(item["name"]), " <term> ", item[content_key], flags=re.IGNORECASE)
            template = re.sub(r"[^a-z0-9]+", " ", template.casefold()).strip()
            if template in template_seen:
                raise ValueError(
                    f"{path}: repeated {content_key} template for {template_seen[template]!r} and {item['name']!r}"
                )
            template_seen[template] = item["name"]
    return entries


def to_catalogue_term(field: str, item: dict) -> dict:
    topic = item["topic"]
    name = item["name"]
    example = item["example"]
    return {
        "name": name,
        "field": field,
        "topic": topic,
        "family": topic,
        "tags": f"{name.lower()} {topic.lower()} {field.lower()}",
        "definition": item["definition"],
        "example": example,
        "fieldExample": example,
        "related": [],
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true", help="append validated entries and rebuild browser bundles")
    parser.add_argument("--apply-data-only", action="store_true", help="append terms and rebuild data bundles without modifying HTML/CSS/app UI")
    args = parser.parse_args()
    if args.apply and args.apply_data_only:
        parser.error("choose either --apply or --apply-data-only")

    original = json.loads(SOURCE.read_text(encoding="utf-8"))
    if not isinstance(original, list):
        raise ValueError("The catalogue root must remain a JSON array")
    existing_keys = {canonical_name(item["name"]) for item in original}
    seeds_by_field = {
        field: read_seed(field, SEED_DIR / filename)
        for field, filename in FIELDS
    }
    owners = {}
    skipped_existing = Counter()
    preference_rank = {field: index for index, field in enumerate(FIELD_PREFERENCE)}
    for field, _ in FIELDS:
        for item in seeds_by_field[field]:
            key = canonical_name(item["name"])
            if key in existing_keys:
                skipped_existing[field] += 1
                continue
            current = owners.get(key)
            if current is None:
                owners[key] = (field, item)
                continue
            current_field, _ = current
            preferred = OWNER_OVERRIDES.get(key)
            if preferred not in {field, current_field}:
                preferred = min((field, current_field), key=lambda value: preference_rank[value])
            if preferred == field:
                owners[key] = (field, item)

    skipped_shared = Counter({
        field: sum(
            1 for item in seeds_by_field[field]
            if canonical_name(item["name"]) not in existing_keys
            and owners[canonical_name(item["name"])][0] != field
        )
        for field, _ in FIELDS
    })

    accepted_by_field = {}
    merged = list(original)
    for field, _ in FIELDS:
        accepted = [
            to_catalogue_term(field, item)
            for item in seeds_by_field[field]
            if owners.get(canonical_name(item["name"]), (None, None))[0] == field
        ]
        if len(accepted) < MINIMUM_PER_FIELD:
            raise ValueError(
                f"{field} has only {len(accepted)} unique new terms after collision checks; "
                f"needs {MINIMUM_PER_FIELD}. Existing-name collisions: {skipped_existing[field]}, "
                f"shared names assigned to another field: {skipped_shared[field]}"
            )
        accepted_by_field[field] = accepted
        merged.extend(accepted)

    print(f"Original records preserved: {len(original):,}")
    print(f"Validated catalogue size: {len(merged):,}")
    for field, _ in FIELDS:
        print(f"{field}: {len(accepted_by_field[field]):,} added; {skipped_existing[field]} existing-name and {skipped_shared[field]} shared-title collisions excluded")

    if args.apply or args.apply_data_only:
        sys.path.insert(0, str(ROOT / "scripts"))
        from build_terms import validate_browser_bundle_references, write_browser_bundles
        if args.apply_data_only:
            validate_browser_bundle_references(len(merged))
        SOURCE.write_text(json.dumps(merged, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        if args.apply:
            index_path = ROOT / "public" / "index.html"
            html = index_path.read_text(encoding="utf-8")
            total = f"{len(merged):,}"
            html = re.sub(r'(<b id="total-stat">)[^<]*(</b>)', rf"\g<1>{total}\g<2>", html, count=1)
            html = re.sub(r'(<b id="terms-page-count">)[^<]*(</b>)', rf"\g<1>{total}\g<2>", html, count=1)
            index_path.write_text(html, encoding="utf-8")
        write_browser_bundles(merged, update_index=not args.apply_data_only)
        if args.apply_data_only:
            print("Updated data/vocvia-terms.json and catalogue data bundles only; HTML/CSS/app UI files were not modified.")
        else:
            print("Updated data/vocvia-terms.json, static counts, and catalogue browser bundles.")
    else:
        print("Validation only; use --apply-data-only to update data without changing UI files, or --apply to also update the homepage.")


if __name__ == "__main__":
    main()
