"""Uppdatera Bank och kredit från FI:s sökregister. Använd --check för jämförelse."""

import argparse
from datetime import date
import json
from pathlib import Path
import re
import sys
import time
from uuid import uuid4

import requests
from bs4 import BeautifulSoup

__version__ = "2026.12.19"

OUT = Path(__file__).resolve().parents[1] / "foreskrifter-data.js"
HOST = "https://www.fi.se"
SEARCH = "/sv/regler/fis-forfattningssamling-fffs/sok-fffs/"
TYPES = {"grundforfattning", "andringsforfattning"}
STATUS = {"active": "active", "repealed": "canceled"}
# Två separata sökningar. Med båda statusrutorna ikryssade gav FI noll träffar.
SOURCES = {
    key: f"{HOST}{SEARCH}index?grundforfattning=true&andringsforfattning=true"
    f"&{field}=true&categoryId=94"
    for key, field in STATUS.items()
}
# FI:s söklista saknar serie. Dessa två originaltryck är utgivna i BFFS.
BFFS = {"1991/b199116/": "1991:16", "198722/": "1987:22"}
PREFIX = "window.bankrattFFFS = "


def fetch(url):
    for attempt in range(3):
        try:
            response = requests.get(url, timeout=20)
            response.raise_for_status()
            return response.content
        except requests.exceptions.RequestException as exc:
            if attempt == 2 or (
                exc.response is not None
                and exc.response.status_code < 500
                and exc.response.status_code not in (408, 429)
            ):
                raise
            print(f"{exc}. Försöker igen.", file=sys.stderr)
            time.sleep(2**attempt)


def parse_row(item, status):
    if [tag.text.strip() for tag in item.select("dt")] != ["Nummer", "Rubrik", "Typ"]:
        raise ValueError("Okänd fältordning")
    number, title, kind = item.select("dd")
    key = number.text.strip()
    text = " ".join(title.text.split())
    path = title.select_one("a[href]")["href"]
    slug = path.removeprefix(SEARCH)
    category = kind.text.split("|")[0].strip()
    if (
        not re.fullmatch(r"\d{4}:\d+", key)
        or not text
        or category not in ("Grundförfattning", "Ändringsförfattning")
        or not path.startswith(SEARCH)
        or not re.fullmatch(r"(?:[a-z0-9-]+/)+", slug)
        or key.replace(":", "") not in re.findall(r"\d+", slug.split("/")[-2])
        or BFFS.get(slug, key) != key
        or (key < "1991:" and slug not in BFFS)
    ):
        raise ValueError("Kontrollera nummer, rubrik, typ och länk")
    row = {
        "id": key,
        "series": "BFFS" if slug in BFFS else "FFFS",
        "title": text,
        "url": HOST + path,
        "status": status,
        "type": category,
    }
    # Endast uttryckliga länkar. FI visar t.ex. ett årtal för 2021:32.
    if kind.a:
        parent = kind.a.text.strip()
        if not re.fullmatch(r"\d{4}:\d+", parent):
            raise ValueError(f"Okänd författningshänvisning {parent}")
        row["parent"] = parent
    return row


def parse(raw, status):
    doc = BeautifulSoup(raw.decode("utf-8-sig"), "html.parser")
    form = doc.select_one("form.searchForm")
    if form is None:
        raise ValueError("Sökformuläret saknas")
    checked = {field["name"] for field in form.select("input[checked]")}
    bank = form.select_one("select[name=categoryId] option[value='94'][selected]")
    if (
        checked != TYPES | {STATUS[status]}
        or not bank
        or bank.text.strip() != "Bank och kredit"
        or form.select_one("select[name=year] option[selected][value!='']")
        or form.select_one("input[type=search][value!='']")
    ):
        raise ValueError(f"FI har inte bekräftat urvalet Bank och kredit ({status})")
    count = doc.select_one("h3.font_fffs_search_h3")
    total = count and re.fullmatch(r"(\d+) träffar", count.text.strip())
    items = doc.select("ul.fffs.searchresults > li")
    if not items or not total or len(items) != int(total[1]):
        raise ValueError(f"Avvikande träffantal, {len(items)} rader för {status}")
    rows = []
    for pos, item in enumerate(items, 1):
        try:
            rows.append(parse_row(item, status))
        except (ValueError, KeyError, TypeError) as exc:
            hint = item.get_text(" ", strip=True)[:120]
            raise ValueError(f"{status}, rad {pos} ({hint}) — {exc}") from exc
    return rows


def save(path, raw):
    if path.exists() and path.read_bytes() == raw:
        return
    temp = path.with_name(f".{path.name}-{uuid4().hex}")
    try:
        temp.write_bytes(raw)
        temp.replace(path)
    finally:
        temp.unlink(missing_ok=True)


def collect(cache):
    rows = []
    for status, url in SOURCES.items():
        page = cache / f"{status}.html"
        raw = page.read_bytes() if page.exists() else fetch(url)
        result = parse(raw, status)
        save(page, raw)
        print(f"Bank och kredit ({status}), {len(result)} bekräftade träffar")
        rows.extend(result)
    keys = {(row["series"], row["id"]) for row in rows}
    links = {row["url"] for row in rows}
    if len(keys) != len(rows) or len(links) != len(rows):
        raise ValueError("Samma författning eller webbadress förekommer flera gånger")
    return rows


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Skriv inte om indexet")
    parser.add_argument(
        "--cache", type=Path, help="Återanvänd ett sparat uttag utanför projektet"
    )
    args = parser.parse_args()
    # Nytt uttag som standard. Återuppta med samma katalog vid nätverksfel.
    cache = args.cache or OUT.parent.parent / f"fi-{date.today()}-{uuid4().hex[:8]}"
    if cache.resolve().is_relative_to(OUT.parent):
        parser.error("Spara FI:s källsidor utanför den publika katalogen")
    cache.mkdir(parents=True, exist_ok=True)
    print(f"Källsidor i {cache.resolve()}", flush=True)
    stamp = cache / "datum.txt"
    pages = [cache / f"{status}.html" for status in SOURCES]
    if not stamp.exists():
        if any(page.exists() for page in pages):
            parser.error("Källsidor saknar uttagsdatum. Välj en ny katalog.")
        save(stamp, date.today().isoformat().encode())
    day = date.fromisoformat(stamp.read_text().strip())
    if day != date.today() and not all(page.exists() for page in pages):
        parser.error("Ofullständigt äldre uttag. Välj en ny katalog.")
    rows = collect(cache)
    if args.check:
        # Jämför innehållet även när kontrollen görs efter publiceringsdagen.
        old = OUT.read_text("utf8")
        saved = json.loads(old.removeprefix(PREFIX).removesuffix(";\n"))
        day = date.fromisoformat(saved["checked"])
    data = {"checked": day.isoformat(), "sources": SOURCES, "rows": rows}
    code = PREFIX + json.dumps(data, ensure_ascii=False, indent=1) + ";\n"
    if args.check:
        if old != code:
            raise SystemExit("FI:s sökresultat avviker från foreskrifter-data.js")
    else:
        save(OUT, code.encode("utf8"))


if __name__ == "__main__":
    main()
