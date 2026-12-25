"""Bygg portalens målkatalog, lagar/moduler.js, ur de tre läsarnas innehåll.

python verktyg/moduler.py --check jämför utan att skriva. Läsarnas kodförråd ska ligga
bredvid portalens. IRK-läsaren öppnas i Chromium genom Playwright. tester/sokindex.py
använder samma funktioner för att jämföra det sparade indexet med läsarna.
"""

import argparse
import base64
import functools
import gzip
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import re
import threading

from playwright.sync_api import sync_playwright

import irkindex

__version__ = "2026.12.25"
root = Path(__file__).resolve().parents[1]


def read(path, separator):
    return json.JSONDecoder().raw_decode(
        path.read_text("utf8").partition(separator)[2].lstrip()
    )[0]


def title(r, lang):
    if r.get("n"):
        return str(r["n"])
    key = r["id"]
    if m := re.fullmatch(r"h-p(\d+)", key):
        anchor = "före punkt" if lang == "sv" else "before paragraph"
        return f"{r['title']} · {anchor} {m[1]}"
    for pattern, sv, en in (
        (r"^t(\d+)$", "Avdelning", "Title"),
        (r"^s(\d+(?:-\d+)+)$", "Avsnitt", "Section"),
        (r"^a([ivx]+)$", "Bilaga", "Annex"),
        (r"^tab(\d+)$", "Tabell", "Table"),
        (r"^fig(\d+)$", "Figur", "Figure"),
    ):
        if m := re.match(pattern, key):
            return (sv if lang == "sv" else en) + " " + m[1].upper().replace("-", ".")
    if key == "intro":
        return "Inledning" if lang == "sv" else "Introduction"
    return r["title"]


def units(version):
    """Samma tryckta nivåer som lineUnits i tillsynslagens läsare."""
    section = 0
    point = letter = ""
    found = {}
    if not version.get("text"):
        return found
    for i, line in enumerate(version["text"].split("\n"), 1):
        if i == 1 or re.match("[A-ZÅÄÖ]", line):
            section += 1
            point = letter = ""
        if num := re.match(r"^(\d+(?: [a-z])?)\. ", line):
            point = num[1].replace(" ", "")
            letter = ""
        if item := re.match(r"^([a-z])\) ", line):
            letter = item[1]
        key = (
            "s"
            + str(section)
            + ("p" + point if point else "")
            + ("l" + letter if letter else "")
        )
        # Strecksatser i samma stycke delar första radens adress.
        found.setdefault(key, i)
    return found


def crd_changes(crd, known):
    """CRD per 2027-01-11: nya mål och artiklar som är oförändrade sedan tidigare."""
    changes = json.loads(crd.read_text("utf8"))
    if changes["celex"] != "02013L0036-20270111":
        raise ValueError("Fel CRD-version i tillägget")
    if len(changes["order"]) != 208 or len(changes["changed"]) != 19:
        raise ValueError("Granska ändrad artikelförteckning i CRD")
    found, same = {}, []
    for article in changes["order"]:
        if changes["sv"][article].get("reuse"):
            if not changes["en"][article].get("reuse"):
                raise ValueError(f"Olika CRD-språk för {article}")
            prefix = "dcrd-" + article
            if prefix not in known:
                raise ValueError(f"Saknar tidigare CRD-artikel {article}")
            same.append(article)
            continue
        keys = {k for k, _ in changes["sv"][article]["rows"]}
        if keys != {k for k, _ in changes["en"][article]["rows"]}:
            raise ValueError("Skilda ID i CRD " + article)
        for key in sorted(keys):
            if not re.fullmatch(r"[0-9]+[a-z]?(?:-[0-9a-z]+)*", key):
                raise ValueError(key)
            parts = key.split("-")
            label = "CRD " + parts[0]
            for part in parts[1:]:
                label += ("." if part.isdigit() else " ") + part
            found["crd2027-" + key] = label
    return found, same


def readers(oup, law):
    """Mål i ÖUP-läsaren samt paragrafer och nivåer i tillsynslagens läsare."""
    points = {}
    data = read(oup, "window.OUP_DATA=")
    for lang in ("sv", "en"):
        for entry in data[lang].get("definitions", []):
            points[lang + "-" + entry["id"]] = [
                entry["term"],
                "Definition · 9",
                entry["aliases"],
            ]
        for record in data[lang]["records"]:
            main = lang + "-" + record["id"]
            for part in ["", *record.get("parts", [])]:
                key = main + ("-" + part if part else "")
                if key in points:
                    raise ValueError(key)
                points[key] = [
                    title(record, lang)
                    + (" " + part.replace("-", " ") if part else ""),
                    record.get("section", ""),
                ]
    records = read(law, "=")["lawrecords"]
    levels = {
        r["id"]: [[v["from"], v.get("until"), units(v)] for v in r["versions"]]
        for r in records
    }
    return points, [r["id"] for r in records], levels


def pdf_pages(path):
    pages = json.loads(path.read_bytes())
    original = json.loads(gzip.decompress(base64.b64decode(pages["body"])))
    labels = {
        "hval": "eba/rep/2023/29",
        "gdod2016": "eba/gl/2016/07",
        "gdod2026": "eba/gl/2026/05",
        "gpd": "eba/gl/2017/16",
        "gdt": "eba/gl/2019/03",
    }
    result = {}
    for code, info in original.items():
        doc, lang = code.split("-")
        nums = sorted(map(int, info["pages"]))
        if lang not in ("sv", "en") or nums != list(range(nums[0], nums[-1] + 1)):
            raise ValueError("Granska PDF-sidor " + code)
        result[code] = [labels[doc], lang, nums[0], nums[-1]]
    if sum(hi - lo + 1 for _, _, lo, hi in result.values()) != 311:
        raise ValueError("Ändrad omfattning av EBA-utgåvor")
    return result


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def irk_targets(folder):
    server = ThreadingHTTPServer(
        ("127.0.0.1", 0), functools.partial(Quiet, directory=str(folder))
    )
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as pw:
            page = pw.chromium.launch().new_page()
            return irkindex.collect(page, f"http://127.0.0.1:{server.server_port}/")
    finally:
        server.shutdown()


def build(folder):
    index, changes = irk_targets(folder)
    if len(index) < 15000 or len(changes) != 6:
        raise ValueError("Granska IRK-läsarens omfång och CRR-lydelser")
    for key in index:
        if not re.fullmatch(r"[a-z0-9]+-[A-Za-z0-9_.-]+", key):
            raise ValueError(key)
    data = folder / irkindex.READER / "data"
    found, same = crd_changes(data / "crd-2027-01-11.json", index)
    oup, law, levels = readers(
        folder / "oup-lasare/index.html", folder / "tillsynslagen-lasare/data.js"
    )
    result = {
        "irk": index | found,
        "oup": oup,
        "law": law,
        "same": same,
        "units": levels,
        "crr": changes,
        "pdf": pdf_pages(data / "eba-sidor.json"),
    }
    for k in ("sv", "en"):
        if k + "-p22-b" not in result["oup"]:
            raise ValueError("Kontrollera led i ÖUP, " + k)
    if "K5P2" not in result["law"] or len(set(result["law"])) != len(result["law"]):
        raise ValueError("Kontrollera tillsynslagens register")
    for k, v in result.items():
        print(k, len(v))
    return (
        "window.bankrattModuler = "
        + json.dumps(result, ensure_ascii=False, separators=(",", ":"))
        + ";\n"
    )


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument(
        "--lasare", type=Path, default=root.parent, help="Mapp med kodförråden"
    )
    cli.add_argument("--check", action="store_true", help="Jämför utan att skriva")
    args = cli.parse_args()
    code = build(args.lasare.resolve())
    out = root / "lagar/moduler.js"
    if args.check:
        if out.read_text("utf8") != code:
            raise ValueError("Modulindex avviker")
        print("Modulindex stämmer")
    else:
        out.write_text(code, encoding="utf8", newline="\n")
