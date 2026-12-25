"""Bevaka källor som böcker och översikter bygger på men som saknar egen läsare.

Riksdagens text jämförs med den lydelse som texterna senast kontrollerades mot.
FFFS jämförs med registret i foreskrifter-data.js, som i sin tur bevakas mot FI.
En avvikelse anger vilka texter som ska läsas om. Kör --skriv först när det är gjort.
"""

import argparse
from hashlib import sha256
import json
from pathlib import Path
import re
import sys

from bs4 import BeautifulSoup

import foreskrifter
from importera import compact, normalize

__version__ = "2026.12.25"

DATA = Path(__file__).with_name("underlag.json")
URL = "https://data.riksdagen.se/dokument/sfs-{}.html"


def load():
    return json.loads(DATA.read_text(encoding="utf-8"))


def fingerprint(html, sfs):
    """Senaste ändring och kontrollsumma för författningstexten."""
    text = compact(BeautifulSoup(html.decode("utf-8-sig"), "html.parser").text)
    if f"({sfs})" not in text[:400]:
        raise ValueError(f"Sidan visar inte SFS {sfs}")
    # Rubriken står ibland tätt intill första paragrafen: "bestämmelser1 §".
    start = re.search(r"(?<!\d)1 (?:kap\.|§)", text)
    if not start:
        raise ValueError(f"Författningstexten saknas för SFS {sfs}")
    head, body = text[: start.start()], text[start.start() :]
    version = re.search(r"t\.o\.m\. SFS (\d{4}:\d+)", head)
    return {
        "version": version[1] if version else None,
        "sha256": sha256(normalize(body).encode()).hexdigest(),
    }


def review(texts):
    return "Läs om: " + "; ".join(texts)


def statute(sfs, known, fetch):
    found = fingerprint(fetch(URL.format(sfs.replace(":", "-"))), sfs)
    if found["version"] != known["version"]:
        fault = (
            f"Ändrad t.o.m. SFS {found['version']}, texterna är kontrollerade "
            f"mot SFS {known['version'] or sfs}"
        )
    elif found["sha256"] != known["sha256"]:
        fault = "Riksdagens text har ändrats utan ny ändringsförfattning"
    else:
        return []
    return [f"{fault}. {review(known['texts'])}"]


def amendments(rows, number):
    return sorted(row["id"] for row in rows if row.get("parent") == number)


def regulations(rows, known):
    result = []
    for number, item in known.items():
        base = next((row for row in rows if row["id"] == number), None)
        found = amendments(rows, number)
        if base is None:
            fault = "saknas i registret"
        elif base["status"] != "active":
            fault = "är upphävd"
        elif new := sorted(set(found) - set(item["amendments"])):
            fault = "har ändrats genom FFFS " + ", ".join(new)
        elif gone := sorted(set(item["amendments"]) - set(found)):
            fault = "saknar tidigare känd ändring FFFS " + ", ".join(gone)
        else:
            continue
        result.append(f"FFFS {number} {fault}. {review(item['texts'])}")
    return result


def register():
    code = foreskrifter.OUT.read_text(encoding="utf-8")
    return json.loads(code[code.index("[") : code.rindex("]") + 1])


def checks():
    """Kontroller för bevaka.py. Varje författning redovisas och provas om för sig."""
    data, result = load(), {}
    for sfs, known in data["sfs"].items():
        result[f"Underlag, SFS {sfs}"] = (
            lambda day, fetch, sfs=sfs, known=known: statute(sfs, known, fetch)
        )
    result["Underlag, FFFS"] = lambda day, fetch: regulations(register(), data["fffs"])
    return result


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--skriv", action="store_true", help="Spara dagens lydelser")
    args = cli.parse_args()
    data, rows = load(), register()
    faults = regulations(rows, data["fffs"])
    for sfs, known in data["sfs"].items():
        faults += [f"SFS {sfs}. {f}" for f in statute(sfs, known, foreskrifter.fetch)]
        if args.skriv:
            page = foreskrifter.fetch(URL.format(sfs.replace(":", "-")))
            known.update(fingerprint(page, sfs))
    print("\n".join(faults) or "Underlaget är oförändrat")
    if args.skriv:
        for number, item in data["fffs"].items():
            item["amendments"] = amendments(rows, number)
        text = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
        DATA.write_text(text, encoding="utf-8")
        return 0
    return int(bool(faults))


if __name__ == "__main__":
    sys.exit(main())
