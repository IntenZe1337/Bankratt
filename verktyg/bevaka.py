"""Bevaka källorna. Avvikelser rapporteras, men inga filer ändras.

Lagtexten jämförs med dagens text hos både Regeringskansliet och riksdagen.
Ändringar som portalen redan känner till får föras in i källans text från och med
ikraftträdandet, men inte tidigare. FFFS jämförs med FI:s register.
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

import requests
from bs4 import BeautifulSoup

import foreskrifter
from importera import OUT, ROOT, compact, normalize, register

__version__ = "2026.12.23"

RK = "https://rkrattsbaser.gov.se/"
# Tillfälliga källfel prövas om efter två och tio minuter.
WAITS = (0, 120, 600)
HEADING = re.compile(r"/Rubriken (upphör att gälla|träder i kraft) [UI]:([\d-]+)[^/]*/")


def headings(row, day):
    """Rubriker före paragrafen när beslutade rubrikändringar har förts in."""
    result, rows = [], iter(row.get("headings", []))
    for text in rows:
        mark = HEADING.fullmatch(text)
        if not mark or mark[2] > day:
            result.append(text)
        elif mark[1] == "upphör att gälla":
            next(rows, None)
    return "".join(result)


def variants(row, data, day):
    """De lydelser av en post som källan kan visa den aktuella dagen."""
    full = "".join(row.get("headings", [])) + row["number"]
    result = [full + row.get("notice", "") + row["text"]]
    if row.get("from", "9999") <= day:
        result.append(headings(row, day) + row["number"] + row["text"])
    if row.get("until", "9999") <= day:
        # Rubriken står kvar före den nya lydelsen om den inte också upphör.
        title = headings(row, day)
        if act := row.get("repeal"):
            result.append(f"{title}{row['number']}Har upphävts genom lag ({act}).")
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
            for option in variants(row, data, day):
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


def law(cfg, day, fetch):
    prefix = f"window.bankrattData.{cfg['slug']} = "
    code = (OUT / (cfg["slug"] + ".js")).read_text(encoding="utf-8")
    data = json.loads(code.removeprefix(prefix).removesuffix(";\n"))

    def page(url):
        return BeautifulSoup(fetch(url).decode("utf-8-sig"), "html.parser")

    sfs = cfg["sfs"]
    riksdagen = page(
        f"https://data.riksdagen.se/dokument/sfs-{sfs.replace(':', '-')}.html"
    )
    government = page(f"{RK}sfst?bet={sfs}")
    toc, body = riksdagen.select_one(".sfstoc"), government.select_one(".body-text")
    texts = {
        "Riksdagen": (riksdagen, toc and toc.find_next_sibling("div")),
        "Regeringskansliet": (government, body),
    }
    result = []
    for name, (doc, node) in texts.items():
        if fault := compare_version(doc, cfg["version"]):
            result.append(f"{name}: {fault}")
        elif node is None:
            result.append(f"{name}: Lagtexten hittades inte på sidan")
        elif fault := compare_text(node.text, data, day, cfg.get("hyphenation", ())):
            result.append(f"{name}: {fault}")
    records = register(page(f"{RK}sfsr?bet={sfs}"), sfs)
    return result + compare_register(records, data["records"])


def regulations(day, fetch):
    with TemporaryDirectory() as folder:
        rows = foreskrifter.collect(Path(folder), date.fromisoformat(day), fetch)
    return foreskrifter.compare(rows, day)


def run(checks, day, fetch=foreskrifter.fetch, waits=WAITS, pause=time.sleep):
    """Kör varje kontroll för sig. Ett fel döljer inte resultatet av de övriga."""
    result, left = {}, dict(checks)
    for wait in waits:
        if left and wait:
            print(f"Försöker igen om {wait} sekunder.", flush=True)
            pause(wait)
        for name, check in list(left.items()):
            try:
                result[name] = check(day, fetch)
                del left[name]
            except requests.exceptions.RequestException as exc:
                result[name] = [f"Källan kunde inte läsas. {exc}"]
            except (ValueError, KeyError, AttributeError, TypeError) as exc:
                # Kan även vara en tillfällig felsida. Pröva därför om.
                result[name] = [f"Källsidan har ett oväntat innehåll. {exc!r}"]
            if name in left:
                print(name, *result[name], file=sys.stderr, flush=True)
    return {name: result[name] for name in checks}


def report(result, day):
    lines = [f"## Källkontroll {day}", ""]
    for name, faults in result.items():
        lines.append(f"- **{name}**: " + ("avvikelse" if faults else "stämmer"))
        lines.extend(f"  - {compact(fault)}" for fault in faults)
        for fault in faults:
            if os.environ.get("GITHUB_ACTIONS"):
                print(f"::error title={name}::{compact(fault)}")
    text = "\n".join(lines) + "\n"
    print(text)
    if path := os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(path, "a", encoding="utf-8") as f:
            f.write(text)
    return int(any(result.values()))


def configured():
    checks = {}
    for path in sorted((ROOT / "verktyg").glob("*.lag.json")):
        cfg = json.loads(path.read_text(encoding="utf-8"))
        checks[cfg["name"]] = lambda day, fetch, cfg=cfg: law(cfg, day, fetch)
    checks["FFFS, Bank och kredit"] = regulations
    return checks


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description="Jämför portalen med källorna")
    cli.add_argument(
        "--utan-omprov", action="store_true", help="Vänta inte vid källfel"
    )
    args = cli.parse_args()
    today = date.today().isoformat()
    waits = WAITS[:1] if args.utan_omprov else WAITS
    sys.exit(report(run(configured(), today, waits=waits), today))
