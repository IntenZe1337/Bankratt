"""Bevaka FI:s metoder för pelare 2 och vilka av EBA:s riktlinjer som FI följer.

FI:s sida om kapitalkrav jämförs avsnitt för avsnitt, och metodpromemoriorna som
böckerna länkar till jämförs byte för byte. FI:s besked om riktlinjerna läses i EBA:s
samlade tabell. Kör --skriv först när ändringen är läst och texterna är rättade.
"""

import argparse
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import sys
from urllib.parse import parse_qsl, urlencode, urljoin, urlsplit, urlunsplit
from zipfile import BadZipFile

from bs4 import BeautifulSoup
from openpyxl import load_workbook

import foreskrifter
from importera import compact

__version__ = "2026.12.25"

DATA = Path(__file__).with_name("myndigheter.json")
FI = "https://www.fi.se/sv/regler/hitta-regler/bank/kapitalkrav/"
EBA = (
    "https://www.eba.europa.eu/about-us/legal-and-policy-framework/"
    "compliance-eba-regulatory-products"
)
BOX = "collapsed-section"
# EBA:s egen teckenförklaring. N används även när svar saknas vid tidsfristen.
ANSWERS = {
    "Y": "följer",
    "IC": "avser att följa",
    "N": "följer inte, följer delvis eller har inte svarat i tid",
    "": "inget besked",
}


def load():
    return json.loads(DATA.read_text(encoding="utf-8"))


def soup(url, fetch):
    return BeautifulSoup(fetch(url).decode("utf-8-sig"), "html.parser")


def address(href):
    """FI:s server lägger ibland till sidans eget språk i länkarna. Målet är detsamma."""
    url = urlsplit(urljoin(FI, href))
    query = [pair for pair in parse_qsl(url.query, True) if pair != ("language", "sv")]
    return urlunsplit(url._replace(query=urlencode(query)))


def sections(fetch):
    """Avsnitten på FI:s sida med kontrollsumma för texten och alla länkar."""
    result = {}
    for box in soup(FI, fetch).select(f"main .{BOX}"):
        title, body = box.select_one("a.toggle"), box.select_one("div")
        # Samma rubrik kan stå både under riskbaserade krav och bruttosoliditet.
        above = (
            h for h in box.find_all_previous("h2") if not h.find_parent("div", BOX)
        )
        part = compact(next(above).text)
        links = {
            address(a["href"]): compact(a.text)
            for a in body.select("a[href]")
            if compact(a.text)
        }
        result[f"{part}: {compact(title.text)}"] = {
            "sha256": sha256(compact(body.text).encode()).hexdigest(),
            "links": links,
        }
    if len(result) < 5:
        raise ValueError("Avsnitten hittades inte på FI:s sida om kapitalkrav")
    return result


def review(texts):
    return "Läs om: " + "; ".join(texts)


def capital(known, fetch):
    found, old, faults = sections(fetch), known["sections"], []
    for title in [*old, *(key for key in found if key not in old)]:
        if title not in found:
            faults.append(f"Avsnittet {title} saknas")
        elif title not in old:
            faults.append(f"Nytt avsnitt: {title}")
        elif found[title] != old[title]:
            before, after = old[title]["links"], found[title]["links"]
            new = [f"ny länk {after[u]} ({u})" for u in after if u not in before]
            new += [f"borttagen länk {before[u]}" for u in before if u not in after]
            faults.append(f"Avsnittet {title} har ändrats. " + "; ".join(new))
    return [f"{fault.strip()} {review(known['texts'])}" for fault in faults]


def documents(known, fetch):
    return [
        f"{item['name']} har ändrats hos FI: {url}. {review(item['texts'])}"
        for url, item in known.items()
        if sha256(fetch(url)).hexdigest() != item["sha256"]
    ]


def answers(fetch):
    """FI:s besked för varje riktlinje i EBA:s samlade tabell."""
    links = [
        urljoin(EBA, a["href"])
        for a in soup(EBA, fetch).select("a[href]")
        if "Master%20Summary" in a["href"] and ".xlsx" in a["href"]
    ]
    if len(set(links)) != 1:
        raise ValueError("EBA:s samlade tabell hittades inte")
    try:
        book = load_workbook(BytesIO(fetch(links[0])), read_only=True, data_only=True)
    except BadZipFile as exc:
        raise ValueError("EBA:s samlade tabell gick inte att läsa") from exc
    rows = [
        ["" if cell is None else str(cell).strip() for cell in row]
        for row in book.worksheets[0].iter_rows(values_only=True)
    ]
    head = next((row for row in rows if "GL / Rec No." in row), None)
    if head is None or head.count("SE") != 1:
        raise ValueError("Okänd uppställning i EBA:s samlade tabell")
    number, sweden = head.index("GL / Rec No."), head.index("SE")
    return {row[number]: row[sweden] for row in rows if row[number]}


def guidelines(known, fetch):
    found, faults = answers(fetch), []
    for number, item in known.items():
        if number not in found:
            faults.append(f"{number} saknas i EBA:s tabell. {review(item['texts'])}")
        elif found[number] != item["answer"]:
            old, new = (
                ANSWERS.get(value, value) for value in (item["answer"], found[number])
            )
            faults.append(
                f"FI:s besked om {number} är nu: {new}. Tidigare: {old}. "
                + review(item["texts"])
            )
    return faults


def checks():
    data = load()
    return {
        "FI, sidan om kapitalkrav": lambda day, fetch: capital(data["fi"], fetch),
        "FI, metoder för pelare 2": lambda day, fetch: documents(
            data["documents"], fetch
        ),
        "EBA, riktlinjer som FI följer": lambda day, fetch: guidelines(
            data["eba"], fetch
        ),
    }


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--skriv", action="store_true", help="Spara dagens innehåll")
    args = cli.parse_args()
    faults = [
        fault for check in checks().values() for fault in check("", foreskrifter.fetch)
    ]
    print("\n".join(faults) or "Inget har ändrats")
    if args.skriv:
        data = load()
        data["fi"]["sections"] = sections(foreskrifter.fetch)
        for url, item in data["documents"].items():
            item["sha256"] = sha256(foreskrifter.fetch(url)).hexdigest()
        found = answers(foreskrifter.fetch)
        for number, item in data["eba"].items():
            item["answer"] = found[number]
        text = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
        DATA.write_text(text, encoding="utf-8")
        return 0
    return int(bool(faults))


if __name__ == "__main__":
    sys.exit(main())
