"""Build reviewed California opinion references. Requires Python 3.10+ and curl.
Run from the project root: python3 scripts/case-ca/build.py
"""
import argparse
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from datetime import date
from hashlib import sha256
import html
import json
from pathlib import Path
import re
import subprocess
import zipfile

from download import ROOT, HOST, CACHE, download

SOURCE = "Harvard University · Caselaw Access Project (CC0)"
HERE = Path(__file__).resolve().parent
OUTPUT = ROOT / "server/cases/ca.json"
SELECTION = json.loads((HERE / "selection.json").read_text(encoding="utf-8"))


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


def quote(body, selection):
    start, length, *masks = selection
    original = body[start:start + length]
    result = original
    limit = len(original)
    for a, b in reversed(masks):
        require(0 <= a < b <= limit, "Invalid omission")
        result = result[:a] + "[…]" + result[b:]
        limit = a
    require(20 <= len(result) <= 600 and "\n" not in result, "Check excerpt bounds")
    return original, result


def clean(s):
    s = re.sub(r'<a [^>]*class="(?:page-label|footnotemark)"[^>]*>.*?</a>', '', s, flags=re.S)
    return re.sub(r'\s+', '', html.unescape(re.sub(r'<[^>]+>', '', s)))


def convert(item, refresh=False):
    cap_id, topic, reporter, volume, page, expected, excerpt, locality, geo = item
    key = f"{reporter}-{volume}"
    with zipfile.ZipFile(CACHE / f"{key}.zip") as book:
        opinion = json.loads(book.read(f"json/{page}.json"))
    require(opinion["id"] == cap_id and opinion["jurisdiction"]["name_long"] == "California", cap_id)
    text = next(x["text"] for x in opinion["casebody"]["opinions"] if x["type"] == "majority")
    digest = sha256(text.encode("utf-8")).hexdigest()
    require(digest == expected, f"Different source text for {cap_id}. Recheck against original.")
    original, passage = quote(text, excerpt)
    cite = next(x["cite"] for x in opinion["citations"] if x["type"] == "official")
    series = reporter.split('-')[-1]
    appeal = '-app-' in reporter
    series_title = "Cal. App." if appeal else "Cal."
    require(reporter in {"cal-app-3d","cal-app-4th","cal-app-5th","cal-3d","cal-4th","cal-5th"}, reporter)
    require(cite == f"{volume} {series_title} {series} {opinion['first_page']}", f"Reporter mismatch for {cap_id}")
    url = f"{HOST}{reporter}/{volume}/html/{page}.html"
    target = CACHE / "online" / f"{cap_id}.html"
    if refresh or not target.exists():
        raw = subprocess.check_output(["curl", "--proto", "=https", "-sfS", "--max-time", "30", "--retry", "2", url])
        target.write_bytes(raw)
    rendered = target.read_text(encoding="utf-8")
    flat = clean(rendered)
    require(clean(original) in flat, f"Source passage not found on {url}")
    require(f'data-firstpage="{opinion["first_page"]}"' in rendered, f"Wrong first page for {cap_id}")
    record = {
        "id": f"ca-cap-{cap_id}", "topic": topic,
        "number": cite,
        "court": opinion["court"]["name"],
        "date": date.fromisoformat(opinion["decision_date"]).isoformat(),
        "title": opinion["name_abbreviation"], "source": SOURCE,
        "url": url, "excerpt": passage,
        "hash": digest,
        "locality": locality,
    }
    if geo:
        evidence, evidence_redacted = quote(text, geo)
        require(locality in ("santa-clara", "san-mateo") and clean(evidence) in flat, f"Geography mismatch for {cap_id}")
        record["supports"] = evidence_redacted
    elif locality == "sixth-district":
        require("Sixth Dist" in opinion["casebody"]["head_matter"][:160] or
                re.match(r'^\[No\. H0\d{5}', opinion["casebody"]["head_matter"]), cap_id)
    else:
        require(locality == "california", cap_id)
    return record


if __name__ == "__main__":
    flags = argparse.ArgumentParser(description=__doc__)
    flags.add_argument("--refresh-html", action="store_true", help="Refresh cached CAP opinion pages")
    flags.add_argument("--check", action="store_true", help="Compare to backend without updating it")
    args = flags.parse_args()
    (CACHE / "online").mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(download, sorted({(s, v) for _, _, s, v, *_ in SELECTION})))
        records = list(pool.map(lambda x: convert(x, args.refresh_html), SELECTION))
    for k in ["id", "number", "url", "hash"]:
        require(len(set(row[k] for row in records)) == len(records), f"Duplicate {k}")
    totals = Counter(r["topic"] for r in records)
    require(len(totals) == 10 and min(totals.values()) >= 20, "Insufficient coverage")
    data = json.dumps(records, indent=2, ensure_ascii=False) + "\n"
    if args.check:
        require(data == OUTPUT.read_text(encoding="utf-8"), "Stored records do not match rebuilt records")
    else:
        OUTPUT.parent.mkdir(parents=True, exist_ok=True)
        OUTPUT.write_text(data, encoding="utf-8")
    print("Verified", len(records), totals, Counter(r["locality"] for r in records))
