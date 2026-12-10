"""Shared author watchlist for arXiv collection and Paper Radar."""
from __future__ import annotations

import json
import re
import unicodedata
from pathlib import Path

from . import REPO_ROOT

WATCHLIST_PATH = REPO_ROOT / "config" / "paper_watchlist.json"
LOOKBACK_DAYS = 14


def normalize_author(name: str) -> str:
    name = unicodedata.normalize("NFKC", name).casefold()
    name = re.sub(r"\s+\d{4}$", "", name.strip())
    return " ".join(re.findall(r"[^\W_]+", name))


def load_watched_authors(path: Path = WATCHLIST_PATH) -> dict[str, list[str]]:
    authors = json.loads(path.read_text(encoding="utf-8"))["authors"]
    if not isinstance(authors, dict) or any(
        not label.strip() or not isinstance(aliases, list) or not aliases
        or any(not isinstance(alias, str) or not normalize_author(alias) for alias in aliases)
        for label, aliases in authors.items()
    ):
        raise ValueError(f"{path}: authors must map each name to a non-empty list of aliases.")
    return authors


def matching_authors(names, watchlist) -> list[str]:
    fingerprints = {normalize_author(name) for name in names}
    return [
        label for label, aliases in watchlist.items()
        if any(normalize_author(alias) in fingerprints for alias in aliases)
    ]
