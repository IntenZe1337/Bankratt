"""Bygg portalens målkatalog ur monterade IRK-mål och de två övriga läsarna.

tester/sokindex.py använder readers, crd_changes och pdf_pages för att jämföra
det sparade indexet med läsarnas nuvarande innehåll.
"""

import argparse
import base64
import gzip
import json
from pathlib import Path
import re

__version__ = "2026.12.23"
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


def versions(irk, base):
    refs = {k: v for k, v in base.items() if k.startswith("crr-")}
    changes = {}
    for file in sorted(irk.parent.glob("index-????????.json")):
        day = file.stem[6:]
        if not day.isdigit() or file == irk:
            continue
        data = json.loads(file.read_text("utf8"))
        if data["duplicate"] or data["bad"]:
            raise ValueError(f"Oklara CRR-mål {day}")
        current = {k: v for k, v in data["index"].items() if k.startswith("crr-")}
        if len(current) != data["counts"]["crr"] or len(current) < 9000:
            raise ValueError(f"Granska CRR-omfång {day}")
        changes[day] = [
            sorted(set(refs) - set(current)),
            {k: v for k, v in current.items() if refs.get(k) != v},
        ]
    if len(changes) != 6:
        raise ValueError("Kontrollera CRR-årgångar och datum")
    return changes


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


def build(irk, oup, law, crd):
    result = {"irk": {}, "oup": {}, "law": []}
    index = json.loads(irk.read_text("utf8"))
    if index["duplicate"] or len(index["index"]) < 15000:
        raise ValueError("Granska IRK-indexets unika mål och omfång")
    for key, name in index["index"].items():
        if not re.fullmatch(r"[a-z0-9]+-[A-Za-z0-9_.-]+", key):
            raise ValueError(key)
        result["irk"][key] = name
    found, result["same"] = crd_changes(crd, index["index"])
    result["irk"].update(found)
    result["oup"], result["law"], result["units"] = readers(oup, law)
    result["crr"] = versions(irk, index["index"])
    result["pdf"] = pdf_pages(crd.with_name("eba-sidor.json"))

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
    cli = argparse.ArgumentParser()
    cli.add_argument("irk", type=Path, help="IRK:s kontrollerade index-20260626.json")
    cli.add_argument("oup", type=Path, help="ÖUP:s index.html med ledregister")
    cli.add_argument("lag", type=Path, help="Tillsynslagens data.js")
    cli.add_argument("crd", type=Path, help="IRK:s crd-2027-01-11.json")
    cli.add_argument("--check", action="store_true")
    args = cli.parse_args()
    code = build(args.irk, args.oup, args.lag, args.crd)
    out = root / "lagar/moduler.js"
    if args.check:
        if out.read_text("utf8") != code:
            raise ValueError("Modulindex avviker")
    else:
        out.write_text(code, encoding="utf8", newline="\n")
