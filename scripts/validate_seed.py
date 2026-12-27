#!/usr/bin/env python3
"""Validate one Vocvia JSONL glossary seed without modifying project data."""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from integrate_trending import MINIMUM_PER_FIELD, read_seed  # noqa: E402


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("field", help="Exact catalogue field name")
    parser.add_argument("path", type=Path, help="JSONL seed file to validate")
    parser.add_argument("--minimum", type=int, default=MINIMUM_PER_FIELD)
    args = parser.parse_args()

    entries = read_seed(args.field, args.path)
    if len(entries) < args.minimum:
        raise ValueError(f"{args.field} has {len(entries)} entries; needs at least {args.minimum}")
    topics = len({item["topic"] for item in entries})
    print(f"PASS: {args.field} — {len(entries)} valid entries across {topics} topics; names and content pass duplicate/template checks.")


if __name__ == "__main__":
    main()
