"""Rebuild or audit Banglog's curated Korean judicial citations against law.go.kr.

Run python3 scripts/case-kr/verify.py --help. Source pages stay under .local/.
Uses only Python's standard library.
"""

from __future__ import annotations

import argparse
import csv
import json
import re
import time
from collections import Counter
from datetime import date
from hashlib import sha256
from html.parser import HTMLParser
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

BASE = "https://www.law.go.kr/precInfoP.do?precSeq="


def norm(s):
    return re.sub(r"\s+", "", str(s))


def normcourt(s):
    s = norm(s).replace("고등법원", "고법").replace("지방법원", "지법")
    return re.split(r"제\d+부|합의부|전원합의체", s)[0]


def titletext(items):
    return "\n".join(
        " ".join(row.split()) for row in "".join(items).splitlines() if row.strip()
    )


class Opinion(HTMLParser):
    """Use the requested opinion's data fields only, not cases cited inside it."""

    def __init__(self, seq):
        super().__init__()
        self.seq = str(seq)
        self.meta = {}
        self.sections = {key: [] for key in ("header", "issue", "brief", "full")}
        self.mode = self.next = None
        self.done = False

    def handle_starttag(self, tag, attrs):
        if self.done:
            return
        row = dict(attrs)
        key = row.get("id")
        if tag == "input":
            if key in ("precSeq", "precYd", "precNo", "precNm"):
                self.meta[key] = (row.get("value") or "").strip()
            if key == "fPrecSeq":
                self.done = True
                self.mode = None
        elif tag == "div" and "ct_sub" in row.get("class", "").split():
            self.mode = "header"
        elif tag == "h4":
            self.mode = None
            self.next = {
                f"sa-{self.seq}": "issue",
                f"yo-{self.seq}": "brief",
                f"jun-{self.seq}": "full",
            }.get(key)
        elif self.mode and tag in ("br", "p", "div", "li", "h5", "tr"):
            self.sections[self.mode].append("\n")

    def handle_endtag(self, tag):
        if self.done:
            return
        if tag == "div" and self.mode == "header":
            self.mode = None
        if tag == "h4":
            self.mode = self.next
        if self.mode and tag in ("p", "li", "div", "h5", "tr"):
            self.sections[self.mode].append("\n")

    def handle_data(self, data):
        if self.mode and not self.done:
            self.sections[self.mode].append(data)


def verify(item, html):
    seq = str(item["id"])
    p = Opinion(seq)
    p.feed(html)
    p.close()
    plain = {key: titletext(v) for key, v in p.sections.items()}
    meta = p.meta
    official_number = meta.get("precNo", "")
    official_date = meta.get("precYd", "")
    expected_date = str(item["date"]).replace("-", "")
    header = plain["header"]
    court = re.split(r"\s+\d{4}\s*\.", header.lstrip("["), maxsplit=1)[0]
    checks = {
        "seq": meta.get("precSeq") == seq,
        "number": bool(official_number)
        and norm(item["number"]) == norm(official_number),
        "date": bool(official_date) and expected_date == official_date,
        "court": bool(court) and normcourt(court) == normcourt(item["court"]),
        "body": len(plain["full"]) >= 100 and p.done,
    }
    return {
        "url": BASE + seq,
        "valid": all(checks.values()),
        "failed": [k for k, v in checks.items() if not v],
        "court": court,
        "date": official_date,
        "number": official_number,
        "title": meta.get("precNm", ""),
        "hash": sha256(plain["full"].encode()).hexdigest(),
        **plain,
    }


def fetch(seq, folder, offline=False):
    if not re.fullmatch(r"\d{1,12}", seq):
        raise ValueError("Expected numeric precSeq")
    file = folder / f"{seq}.html"
    if not file.exists():
        if offline:
            raise ValueError(f"Missing cached opinion {seq}")
        time.sleep(0.5)
        for n in range(3):
            try:
                with urlopen(
                    Request(
                        BASE + seq,
                        headers={"User-Agent": "BanglogPlus/3.0 SourceLinkValidator"},
                    ),
                    timeout=15,
                ) as resp:
                    if not resp.geturl().startswith("https://www.law.go.kr/"):
                        raise ValueError("Unexpected redirect")
                    raw = resp.read(8_000_000)
                if b"precNo" not in raw or b"fPrecSeq" not in raw:
                    raise ValueError("No judgment metadata")
                file.write_bytes(raw)
                break
            except HTTPError as e:
                if e.code == 429 or e.code == 403:
                    raise
                if n == 2 or e.code < 500:
                    raise
            except (TimeoutError, URLError):
                if n == 2:
                    raise
            time.sleep(2 ** (n + 1))
    return file.read_text(encoding="utf-8")


HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
DEST = ROOT / "server/cases/kr.json"
CACHE = ROOT / ".local/kr-citations"
SECTIONS = {"brief": "판결요지", "issue": "판시사항", "full": "전문"}
# Rejected candidates changed on appeal. This is not an exhaustive citator.
SUPERSEDED = {
    64625: 64997,
    132240: 136519,
    217687: 217655,
    217655: 217335,
    216749: 226883,
    217199: 217189,
    625383: 624943,
    624487: 624307,
    614363: 613167,
    617231: 617233,
    221207: 168106,
    176398: 193193,
    617233: 616543,
    166012: 164196,
}
# For these two cases the original header does not include the appeal result.
# Both appeals were dismissed. The release keeps just the lower opinion.
AFFIRMED = {217083: 216851, 614471: 613261}
IDENTIFIER = re.compile(
    r"(?<!\d)\d{6}[- ]?[1-4]\d{6}(?!\d)|01[013678]-\d{3,4}-\d{4}|[\w.-]+@[\w.-]+\.[a-zA-Z]+"
)


def build_one(item, html):
    seq = item["id"]
    data = verify(item, html)
    if not data["valid"] or not data["title"]:
        raise ValueError(f"{seq}: metadata changed {data['failed']}")
    if int(seq) in SUPERSEDED:
        raise ValueError(f"{seq}: opinion superseded on appeal")
    if (
        not data["court"].startswith("대법원")
        and not re.search("확정|상고기각", data["header"])
        and int(seq) not in AFFIRMED
    ):
        raise ValueError(f"{seq}: review appellate history before use")
    section = item["section"]
    text = " ".join(data[section].split())
    start, length = int(item["start"]), int(item["length"])
    excerpt = text[start : start + length]
    if not 20 <= length <= 600 or IDENTIFIER.search(excerpt):
        raise ValueError(f"{seq}: review selected excerpt")
    if sha256(excerpt.encode()).hexdigest() != item["excerpt_sha256"]:
        raise ValueError(f"{seq}: excerpt changed. Recheck against official judgment")
    return {
        "id": "kr-" + seq,
        "topic": item["topic"],
        "number": data["number"],
        "court": data["court"],
        "date": date.fromisoformat(item["date"]).isoformat(),
        "url": data["url"],
        "title": data["title"],
        "excerpt": excerpt,
        "source": "국가법령정보센터",
        "hash": data["hash"],
        "section": SECTIONS[section],
    }


def check_all(rows):
    counts = Counter(row["topic"] for row in rows)
    if len(counts) != 10 or min(counts.values()) < 20:
        raise ValueError(f"Insufficient topic coverage {counts}")
    for key in ("id", "number", "url", "hash", "excerpt"):
        values = [re.sub(r"[\W_]+", "", row[key]) for row in rows]
        if len(values) != len(set(values)):
            raise ValueError(f"Duplicate {key}")
    numbers = {int(row["id"][3:]) for row in rows}
    for lower, higher in AFFIRMED.items():
        if {lower, higher} <= numbers:
            raise ValueError(f"Multiple stages of the same dispute {lower}")
    print(f"Verified {len(rows)} citations", dict(sorted(counts.items())))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--offline", action="store_true", help="Require previously cached official HTML"
    )
    parser.add_argument(
        "--cache",
        type=Path,
        default=CACHE,
        help="Local HTML cache under .local. Choose a new directory to re-fetch.",
    )
    parser.add_argument(
        "--write",
        action="store_true",
        help="Explicitly rebuild kr.json from verified sources",
    )
    args = parser.parse_args()
    folder = args.cache.resolve()
    if ROOT / ".local" not in folder.parents:
        raise ValueError("Store the private source cache under .local/")
    folder.mkdir(parents=True, exist_ok=True)
    with (HERE / "selection.csv").open(encoding="utf-8", newline="") as f:
        items = list(csv.DictReader(f))
    rows = []
    for item in items:
        html = fetch(item["id"], folder, args.offline)
        rows.append(build_one(item, html))
    check_all(rows)
    if args.write:
        tmp = DEST.with_suffix(".tmp")
        tmp.write_text(
            json.dumps(rows, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
        )
        tmp.replace(DEST)
    elif rows != json.loads(DEST.read_text(encoding="utf-8")):
        raise ValueError(
            "Official or local text changed. Inspect differences before rebuilding."
        )


if __name__ == "__main__":
    main()
