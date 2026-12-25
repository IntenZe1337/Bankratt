"""Bevaka källorna. Avvikelser rapporteras, men inga filer ändras.

Lagtexten jämförs med dagens text hos både Regeringskansliet och riksdagen, och
ändringsregistret med Regeringskansliets. De tre redovisas var för sig. Ändringar som
portalen redan känner till får föras in i källans text från och med ikraftträdandet,
men inte tidigare. FFFS jämförs med FI:s register. Författningar, rättspraxis, metoder
och riktlinjer som texterna bygger på jämförs med underlag.json, myndigheter.json och
praxis.json.

Slutkod 1 betyder att något avviker. Slutkod 2 betyder att allt som gick att läsa
stämmer, men att minst en källa inte kunde kontrolleras.
"""

import argparse
import json
import os
from pathlib import Path
import re
import sys
from tempfile import TemporaryDirectory
import time
from datetime import date
from urllib.parse import urlsplit

import requests
from bs4 import BeautifulSoup

import foreskrifter
import myndigheter
import praxis
import underlag
from importera import OUT, ROOT, compact, normalize, register
from lydelser import DAY, headings

__version__ = "2026.12.25"

RK = "https://rkrattsbaser.gov.se/"
# Tillfälliga källfel prövas om efter två och tio minuter.
WAITS = (0, 120, 600)


def variants(row, day):
    """De lydelser av en post som källan kan visa den aktuella dagen."""
    number, notice, text = row["number"], row.get("notice", ""), row["text"]
    result = []
    # En avslutad lydelse utan notis har källan redan tagit bort.
    if row.get("until", "9999") > day or "Upphör" in notice:
        result.append("".join(row.get("headings", [])) + number + notice + text)
    # Rubriken står kvar före en ny lydelse om den inte också upphör.
    title = "".join(headings(row, day))
    if row.get("from", "") <= day < row.get("until", "9999"):
        known = DAY.search(notice)
        result.append(
            title + number + (notice if known and known[0] > day else "") + text
        )
    if row.get("until", "9999") <= day:
        if act := row.get("repeal"):
            result.append(f"{title}{number}Har upphävts genom lag ({act}).")
        result.append(title)
    return sorted((normalize(text) for text in result), key=len, reverse=True)


def label(row, data):
    chapter = re.match(r"\d+(?: [a-z])? kap\.", data["chapters"][row["chapter"]])
    return (chapter[0] + " " if chapter else "") + row["number"]


def compare_text(official, data, day, hyphenation=()):
    """Returnera första avvikelsen mot portalens lagtext, annars None."""
    index = [i for i, char in enumerate(official) if not char.isspace()]
    text = "".join(official[i] for i in index)
    # Importen tar bort uttryckligen angivna avstavningar vid radslut.
    drop = {
        match.start() + word.index("-")
        for word in hyphenation
        for match in re.finditer(re.escape(word), text)
    }
    index = [i for n, i in enumerate(index) if n not in drop]
    text = normalize("".join(official[i] for i in index))
    pos = 0

    def excerpt():
        start = index[pos] if pos < len(index) else len(official)
        return compact(official[start : start + 170]) or "texten tar slut"

    for key, title in data["chapters"].items():
        # En lag utan kapitel har ett gruppnamn som inte är del av SFS-texten.
        title = "" if key == "lag" else normalize(title)
        if not text.startswith(title, pos):
            return f"Vid {data['chapters'][key]}. Källan visar: {excerpt()}"
        pos += len(title)
        for row in (r for r in data["rows"] if r["chapter"] == key):
            for option in variants(row, day):
                if text.startswith(option, pos):
                    pos += len(option)
                    break
            else:
                return f"Vid {label(row, data)}. Källan visar: {excerpt()}"
    if pos != len(text):
        return f"Ny text efter den sista kända posten: {excerpt()}"


def compare_register(records, known):
    result = []
    if new := [key for key in records if key not in known]:
        result.append("Nya ändringar i registret: SFS " + ", ".join(new))
    if gone := [key for key in known if key not in records]:
        result.append("Poster saknas i registret: SFS " + ", ".join(gone))
    if changed := [k for k in records if k in known and records[k] != known[k]]:
        result.append("Ändrade registerposter: SFS " + ", ".join(changed))
    return result


def compare_version(doc, version):
    found = re.search(r"t\.o\.m\. SFS (\d{4}:\d+)", compact(doc.text))
    if not found:
        raise ValueError("Uppgift om senaste ändring saknas")
    if found[1] != version:
        return f"Ändrad t.o.m. SFS {found[1]}, portalen har t.o.m. SFS {version}"


def page(url, fetch):
    return BeautifulSoup(fetch(url).decode("utf-8-sig"), "html.parser")


def portal(cfg):
    prefix = f"window.bankrattData.{cfg['slug']} = "
    code = (OUT / (cfg["slug"] + ".js")).read_text(encoding="utf-8")
    return json.loads(code.removeprefix(prefix).removesuffix(";\n"))


def compare_law(cfg, doc, node, day):
    if fault := compare_version(doc, cfg["version"]):
        return [fault]
    if node is None:
        raise ValueError("Lagtexten hittades inte på sidan")
    fault = compare_text(node.text, portal(cfg), day, cfg.get("hyphenation", ()))
    return [fault] if fault else []


def riksdagen(cfg, day, fetch):
    sfs = cfg["sfs"].replace(":", "-")
    doc = page(f"https://data.riksdagen.se/dokument/sfs-{sfs}.html", fetch)
    toc = doc.select_one(".sfstoc")
    return compare_law(cfg, doc, toc and toc.find_next_sibling("div"), day)


def government(cfg, day, fetch):
    doc = page(f"{RK}sfst?bet={cfg['sfs']}", fetch)
    return compare_law(cfg, doc, doc.select_one(".body-text"), day)


def amendments(cfg, day, fetch):
    records = register(page(f"{RK}sfsr?bet={cfg['sfs']}", fetch), cfg["sfs"])
    known = portal(cfg)["records"]
    if cfg.get("reserv"):
        # Registret är hämtat via reservkällan, som skriver posterna på annat sätt.
        # Ändringarnas nummer och ikraftträdande ska ändå stämma.
        records, known = (
            {act: record["start"] for act, record in posts.items()}
            for posts in (records, known)
        )
    return compare_register(records, known)


# Varje källa prövas för sig. Svarar en inte redovisas de andra ändå.
SOURCES = {
    "riksdagen": riksdagen,
    "Regeringskansliet": government,
    "ändringsregistret": amendments,
}


def regulations(day, fetch):
    with TemporaryDirectory() as folder:
        rows = foreskrifter.collect(Path(folder), date.fromisoformat(day), fetch)
    return foreskrifter.compare(rows, day)


class Unread(list):
    """Källan kunde inte läsas. Det säger inget om huruvida innehållet stämmer."""


def patient(fetch, limit=2):
    """Hoppa över en värd som två gånger inte har gått att ansluta till.

    Annars kan en källa som är ur funktion ta hela körningens tid, så att
    jämförelsen med de övriga aldrig redovisas.
    """
    faults = {}

    def wrapped(url):
        host = urlsplit(url).hostname
        if faults.get(host, 0) >= limit:
            raise requests.exceptions.ConnectionError(
                f"{host} svarade inte på {limit} tidigare försök i samma omgång."
            )
        try:
            return fetch(url)
        except (
            requests.exceptions.ConnectionError,
            requests.exceptions.Timeout,
        ):
            faults[host] = faults.get(host, 0) + 1
            raise

    return wrapped


def run(checks, day, fetch=foreskrifter.fetch, waits=WAITS, pause=time.sleep):
    """Kör varje kontroll för sig. Ett fel döljer inte resultatet av de övriga."""
    result, left = {}, dict(checks)
    for wait in waits:
        if left and wait:
            print(f"Försöker igen om {wait} sekunder.", flush=True)
            pause(wait)
        # Varje omgång börjar om, så att en värd som svarar igen prövas.
        guarded = patient(fetch)
        for name, check in list(left.items()):
            try:
                result[name] = check(day, guarded)
                del left[name]
            except requests.exceptions.RequestException as exc:
                result[name] = Unread([f"Källan kunde inte läsas. {exc}"])
            except (ValueError, KeyError, AttributeError, TypeError) as exc:
                # Kan även vara en tillfällig felsida. Pröva därför om.
                fault = f"Källsidan har ett oväntat innehåll. {exc!r}"
                result[name] = Unread([fault])
            if name in left:
                print(name, *result[name], file=sys.stderr, flush=True)
    return {name: result[name] for name in checks}


def report(result, day):
    unread = [name for name, faults in result.items() if isinstance(faults, Unread)]
    wrong = [name for name, faults in result.items() if faults and name not in unread]
    lines = [f"## Källkontroll {day}", ""]
    for title, names in (
        ("Avviker", wrong),
        ("Kunde inte kontrolleras", unread),
        ("Stämmer", [name for name in result if name not in wrong + unread]),
    ):
        if names:
            lines += [f"### {title}", ""]
        for name in names:
            lines.append(f"- **{name}**")
            lines.extend(f"  - {compact(fault)}" for fault in result[name])
        if names:
            lines.append("")
    if os.environ.get("GITHUB_ACTIONS"):
        for level, names in (("error", wrong), ("warning", unread)):
            for name in names:
                for fault in result[name]:
                    print(f"::{level} title={name}::{compact(fault)}")
    text = "\n".join(lines)
    print(text)
    if path := os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(path, "a", encoding="utf-8") as f:
            f.write(text)
    if path := os.environ.get("GITHUB_OUTPUT"):
        with open(path, "a", encoding="utf-8") as f:
            f.write(f"okontrollerat={'; '.join(unread) or 'inga'}\n")
    return 1 if wrong else 2 if unread else 0


def configured():
    checks = {}
    for path in sorted((ROOT / "verktyg").glob("*.lag.json")):
        cfg = json.loads(path.read_text(encoding="utf-8"))
        for source, check in SOURCES.items():
            checks[f"{cfg['name']}, {source}"] = (
                lambda day, fetch, cfg=cfg, check=check: check(cfg, day, fetch)
            )
    checks["FFFS, Bank och kredit"] = regulations
    return checks | underlag.checks() | myndigheter.checks() | praxis.checks()


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description="Jämför portalen med källorna")
    cli.add_argument(
        "--utan-omprov", action="store_true", help="Vänta inte vid källfel"
    )
    args = cli.parse_args()
    today = date.today().isoformat()
    waits = WAITS[:1] if args.utan_omprov else WAITS
    sys.exit(report(run(configured(), today, waits=waits), today))
