#!/usr/bin/env python3
"""Refresh data/publications.json from OpenAlex.

Reads the OpenAlex author IDs of lab members from data/members.json (the
"openalex" field of each member) and writes every work found for them to
data/publications.json.

Hand edits (hiding a wrong record, adding a missing paper, fixing a type or
venue, tagging topics) belong in data/publications-extra.json, which the
website merges in when it displays the list. This file can therefore be
regenerated at any time without losing anything.

Usage:  python scripts/update_publications.py
Needs only the Python standard library.
"""
import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MEMBERS = ROOT / "data" / "members.json"
OUT = ROOT / "data" / "publications.json"
API = "https://api.openalex.org/works"
UA = "swelab-website (+https://swinilab.github.io/swelab/)"
FIELDS = ",".join([
    "id", "doi", "title", "publication_year", "publication_date", "type",
    "primary_location", "best_oa_location", "authorships", "biblio",
])
SKIP_TYPES = {"paratext", "erratum", "retraction", "editorial", "letter", "peer-review"}


def get_json(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=30) as resp:
                return json.load(resp)
        except urllib.error.HTTPError as err:
            if err.code not in (429, 500, 502, 503, 504) or attempt == 3:
                raise
        except urllib.error.URLError:
            if attempt == 3:
                raise
        time.sleep(2 * 2 ** attempt)


def works_for(author_id):
    cursor = "*"
    while cursor:
        query = urllib.parse.urlencode({
            "filter": f"author.id:{author_id}",
            "per-page": 200,
            "cursor": cursor,
            "select": FIELDS,
        })
        page = get_json(f"{API}?{query}")
        yield from page.get("results", [])
        cursor = page.get("meta", {}).get("next_cursor")
        time.sleep(0.2)


def short_id(url):
    return (url or "").rstrip("/").split("/")[-1]


def pub_type(work):
    kind = work.get("type") or ""
    source = ((work.get("primary_location") or {}).get("source") or {})
    source_type = source.get("type") or ""
    if kind in ("preprint", "posted-content") or source_type == "repository":
        return "preprint"
    if kind in ("conference-paper", "proceedings-article") or source_type in ("conference", "book series"):
        return "conference"
    if kind == "book-chapter":
        return "chapter"
    if kind == "book":
        return "book"
    if kind == "dissertation":
        return "thesis"
    if kind in ("article", "review") and source_type == "journal":
        return "journal"
    if kind in ("article", "review"):
        return "journal" if source_type == "" and source.get("display_name") else "other"
    return "other"


def convert(work):
    loc = work.get("primary_location") or {}
    source = loc.get("source") or {}
    biblio = work.get("biblio") or {}
    first, last = biblio.get("first_page"), biblio.get("last_page")
    pages = f"{first}-{last}" if first and last and first != last else (first or "")
    clean = lambda v: "" if v in (None, "", "0") else str(v)  # OpenAlex sometimes reports volume "0"
    doi = (work.get("doi") or "").replace("https://doi.org/", "")
    return {
        "id": short_id(work.get("id")),
        "title": re.sub(r"\s+", " ", work.get("title") or "").strip().rstrip("."),
        "authors": [
            {"name": a["author"].get("display_name", ""), "openalex": short_id(a["author"].get("id"))}
            for a in work.get("authorships", []) if a.get("author")
        ],
        "year": str(work.get("publication_year") or ""),
        "date": work.get("publication_date") or "",
        "type": pub_type(work),
        "venue": source.get("display_name") or "",
        "volume": clean(biblio.get("volume")),
        "issue": clean(biblio.get("issue")),
        "pages": pages,
        "doi": doi,
        "url": loc.get("landing_page_url") or (f"https://doi.org/{doi}" if doi else ""),
        "pdf": (work.get("best_oa_location") or {}).get("pdf_url") or "",
    }


def norm_title(title):
    return re.sub(r"[^a-z0-9]", "", title.lower())[:80]


def better(a, b):
    """Return the record to keep when a and b are the same paper."""
    def score(p):
        return (p["type"] != "preprint", bool(p["doi"]), p["year"])
    return a if score(a) >= score(b) else b


def main():
    members = json.loads(MEMBERS.read_text(encoding="utf-8"))
    authors = [
        {"name": m["name"], "openalex": m["openalex"]}
        for g in members.get("groups", []) for m in g.get("members", []) if m.get("openalex")
    ]
    if not authors:
        print("No member has an \"openalex\" ID in data/members.json; nothing to do.")
        return 0

    by_title = {}
    for author in authors:
        count = 0
        for work in works_for(author["openalex"]):
            if (work.get("type") or "") in SKIP_TYPES or not work.get("title"):
                continue
            pub = convert(work)
            key = norm_title(pub["title"])
            by_title[key] = better(pub, by_title[key]) if key in by_title else pub
            count += 1
        print(f"{author['name']} ({author['openalex']}): {count} works")

    items = sorted(by_title.values(), key=lambda p: (p["year"], p["date"]), reverse=True)
    if not items:
        print("OpenAlex returned no works; keeping the existing file.", file=sys.stderr)
        return 1
    OUT.write_text(json.dumps({
        "generated": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "source": "OpenAlex",
        "authors": authors,
        "items": items,
    }, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"Wrote {len(items)} publications to {OUT.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
