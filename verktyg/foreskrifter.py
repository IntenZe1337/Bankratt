"""Uppdatera Bank och kredit från FI:s sökregister. Använd --check för jämförelse."""

import argparse
from datetime import date
from hashlib import sha256
import json
from pathlib import Path
import re
import sys
import time
from uuid import uuid4

import requests
from bs4 import BeautifulSoup

__version__ = "2026.12.25"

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
# Bankrelevanta grundförfattningar som saknades i FI:s kategori 2026-12-19
# respektive 2026-12-23 (2026:9–2026:11).
# Ikraftträdande, sida och upphävande kontrollerade i respektive originaltryck.
# För 2026:36 anges fel årtal i registerraden. Stoppa om ett tryck byts ut.
EXTRA = {
    "2026:31": (
        "2026-11-20",
        21,
        "2016:29",
        "42d79fa65fe4e46b68eac8c1dac85dd58e361af0b4f45c32bd051202c9779e27",
    ),
    "2026:36": (
        "2027-12-01",
        1,
        None,
        "30eb20ecf3f8ba1771168c1c90bd6e542d338d1cf4d39bb88cab68257aa6bc71",
    ),
    "2026:38": (
        "2027-01-01",
        29,
        "2008:25",
        "b9dc6af18155687b8b65ba702a6278a5fdede309e5684b05045c4fad2983b284",
    ),
    # 2026:9 upphäver hela 2023:18. De allmänna råden om svenska instituts
    # filialer utanför EES finns från samma dag i 2026:11.
    "2026:9": (
        "2027-01-11",
        3,
        "2023:18",
        "5c4c5e10b8a81141fd7d59b880c3ed30bb67749c19191d156f4e29afe8997fe2",
    ),
    "2026:10": (
        "2027-01-11",
        3,
        None,
        "e9a4480e20a86796f88bc27e11d1481170a24c4397a76c3311cda94de81b19d1",
    ),
    "2026:11": (
        "2027-01-11",
        2,
        None,
        "37f203eac262a17d39bc3198774ef30784316d8fda13146dc220533dc79311f5",
    ),
}


# EBA avvisar bibliotekets förvalda namn. Namnet är allmänt och röjer inget projekt.
HEADERS = {"User-Agent": "kallkontroll/1.0"}


def fetch(url):
    for attempt in range(3):
        try:
            response = requests.get(url, timeout=20, headers=HEADERS)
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


def supplement(rows, cache, day, fetch):
    bases = {r["id"]: r for r in rows if r["series"] == "FFFS"}
    for key, (start, page, old, digest) in EXTRA.items():
        number = key.replace(":", "")
        url = f"{HOST}{SEARCH}{key[:4]}/{number}/"
        path = cache / (key.replace(":", "-") + ".html")
        raw = path.read_bytes() if path.exists() else fetch(url)
        doc = BeautifulSoup(raw.decode("utf-8-sig"), "html.parser")
        heading, title = doc.select_one("main h1"), doc.select_one("main h2")
        # Filnamnet har minst två siffror i löpnumret, t.ex. fs2609.pdf för 2026:9.
        file = f"fs{key[2:4]}{key[5:]:0>2}.pdf"
        link = doc.select_one(f'main a[href$="/{file}"]')
        if (
            not heading
            or heading.get_text(strip=True) != "FFFS " + key
            or not title
            or not title.get_text(strip=True)
            or not link
            or not link["href"].startswith("/contentassets/")
        ):
            raise ValueError(f"Granska FI:s detaljsida för {key}")
        lead = title.find_next_sibling().get_text(" ", strip=True)
        if lead != "Gäller från " + start and not (
            key == "2026:36" and lead == "Gäller från 2026-12-01"
        ):
            raise ValueError(f"Kontrollera status för {key} hos FI, {lead}")
        save(path, raw)
        pdf = HOST + link["href"]
        path = path.with_suffix(".pdf")
        raw = path.read_bytes() if path.exists() else fetch(pdf)
        if sha256(raw).hexdigest() != digest:
            raise ValueError(f"Ändrat originaltryck för {key}, granska datum och sida")
        save(path, raw)
        # Om FI senare lägger till posten i bankfiltret används samma rad.
        row = bases.get(key)
        if row is None:
            row = dict(id=key, series="FFFS", type="Grundförfattning", url=url)
            rows.append(row)
        if (
            row["type"] != "Grundförfattning"
            or row["url"] != url
            or row.get("status") == "repealed"
        ):
            raise ValueError(f"Kontrollera ändrad registerpost för {key}")
        row.update(
            title=" ".join(title.text.split()),
            status="active" if day >= start else "upcoming",
            effective=start,
            original=f"{pdf}#page={page}",
        )
        if lead != "Gäller från " + start:
            row["registerDate"] = lead.split()[-1]
        if old:
            prior = bases.get(old)
            if not prior or prior["type"] != "Grundförfattning":
                raise ValueError(f"Kontrollera grundförfattning {old}")
            row["replaces"] = old
            prior.update(repealedOn=start, repealedBy=key)
            if day >= start:
                prior["status"] = "repealed"
        print(f"FFFS {key}, ikraftträdande {start} enligt originaltryck s. {page}")


def collect(cache, day, fetch=fetch):
    rows = []
    for status, url in SOURCES.items():
        page = cache / f"{status}.html"
        raw = page.read_bytes() if page.exists() else fetch(url)
        result = parse(raw, status)
        save(page, raw)
        print(f"Bank och kredit ({status}), {len(result)} bekräftade träffar")
        rows.extend(result)
    supplement(rows, cache, day.isoformat(), fetch)
    keys = {(row["series"], row["id"]) for row in rows}
    links = {row["url"] for row in rows}
    if len(keys) != len(rows) or len(links) != len(rows):
        raise ValueError("Samma författning eller webbadress förekommer flera gånger")
    return rows


def compare(rows, day):
    """Beskriv skillnader mot det sparade registret.

    Webbsidan räknar själv fram status vid kända ikraftträdanden. Gör likadant här,
    så att bara verkliga registerändringar rapporteras.
    """
    saved = json.loads(OUT.read_text("utf8").removeprefix(PREFIX).removesuffix(";\n"))
    old = {}
    for row in saved["rows"]:
        if row["status"] == "upcoming" and day >= row["effective"]:
            row["status"] = "active"
        if day >= row.get("repealedOn", "9999"):
            row["status"] = "repealed"
        old[row["series"] + " " + row["id"]] = row
    new = {row["series"] + " " + row["id"]: row for row in rows}
    result = [
        f"Ny post hos FI: {k}, {new[k]['title']}" for k in new.keys() - old.keys()
    ]
    result += [f"Posten saknas hos FI: {k}" for k in old.keys() - new.keys()]
    for key in new.keys() & old.keys():
        fields = sorted(new[key].keys() | old[key].keys())
        result += [
            f"{key}, {field}: portalen har {old[key].get(field)!r}, "
            f"FI har {new[key].get(field)!r}"
            for field in fields
            if old[key].get(field) != new[key].get(field)
        ]
    if saved["sources"] != SOURCES:
        result.append("Källadresserna i registret avviker")
    return sorted(result)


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
    pages.extend(
        cache / (key.replace(":", "-") + suffix)
        for key in EXTRA
        for suffix in (".html", ".pdf")
    )
    if not stamp.exists():
        if any(page.exists() for page in pages):
            parser.error("Källsidor saknar uttagsdatum. Välj en ny katalog.")
        save(stamp, date.today().isoformat().encode())
    day = date.fromisoformat(stamp.read_text().strip())
    if day != date.today() and not all(page.exists() for page in pages):
        parser.error("Ofullständigt äldre uttag. Välj en ny katalog.")
    rows = collect(cache, day)
    if args.check:
        if faults := compare(rows, day.isoformat()):
            raise SystemExit("\n".join(["FI:s register avviker", *faults]))
        return
    data = {"checked": day.isoformat(), "sources": SOURCES, "rows": rows}
    code = PREFIX + json.dumps(data, ensure_ascii=False, indent=1) + ";\n"
    save(OUT, code.encode("utf8"))


if __name__ == "__main__":
    main()
