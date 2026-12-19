"""Bygg EUT-förteckningen med bekräftelse från båda sidor av relationen."""

from argparse import ArgumentParser
from hashlib import sha256
from datetime import date
import html
from urllib.parse import urlsplit
import json
from pathlib import Path
import re
from urllib.parse import unquote
from xml.etree import ElementTree as ET

__version__ = "2026.12.19"
root = Path(__file__).resolve().parents[1]
acts = {
    "crr": ("32013R0575", 21, 11),
    "crd": ("32013L0036", 12, 10),
    "d529": ("32014R0529", 1, 0),
    "d171": ("32018R0171", 0, 0),
    "d930": ("32021R0930", 0, 0),
    "d439": ("32022R0439", 0, 0),
}
prefix = "http://publications.europa.eu/resource/celex/"


def values(n, tag):
    return [
        unquote(e.text or next(iter(e.attrib.values())))
        for e in n
        if e.tag.endswith("}" + tag)
    ]


def find(doc, url):
    return next(
        n for n in doc if n.attrib and unquote(next(iter(n.attrib.values()))) == url
    )


def doc(path, checksum):
    raw = path.read_bytes()
    if sha256(raw).hexdigest() != checksum:
        raise ValueError(f"Granska ändrad fil {path.name}")
    return ET.fromstring(raw)


def printed(folder, code, lang):
    path = folder / "tryck" / (code + "-" + lang + ".html")
    raw = path.read_bytes()
    receipt = json.loads(path.with_suffix(".json").read_text("utf8"))
    address = receipt["final"]
    uri = urlsplit(address)
    if (
        sha256(raw).hexdigest() != receipt["sha256"]
        or receipt["code"] != code
        or receipt["lang"] != lang
        or uri.scheme != "https"
        or uri.netloc != "publications.europa.eu"
        or not uri.path.startswith("/resource/cellar/")
    ):
        raise ValueError(f"Granska tryck {path.name}")
    start = raw[:15000].decode("utf8", errors="ignore")
    head = " ".join(html.unescape(re.sub(r"<[^>]*>", " ", start)).split())
    day, month, year = map(
        int, re.search(r"\b(\d{1,2})\.(\d{1,2})\.(\d{4})\b", head[:140]).groups()
    )
    number = (
        ("2013/36" if "L0036" in code else "575/2013")
        if "(" in code
        else code[1:5] + "/" + str(int(code[6:]))
    )
    if number not in head[:410] or " " + lang.upper() + " " not in head[:140]:
        raise ValueError("Avvikande EUT-rubrik " + code)
    return date(year, month, day).isoformat(), address


def register(folder):
    files = {}
    for path in (folder / "eut").glob("*.json"):
        receipt = json.loads(path.read_text("utf8"))
        files[receipt["url"].replace("https:", "http:")] = (
            path.with_suffix(".rdf"),
            receipt["sha256"],
        )
    known = {
        row[0]: row[3]
        for row in map(
            json.loads, (folder / "manifest.jsonl").read_text("utf8").splitlines()
        )
    }
    registry = {}
    for title, (base, total, errors) in acts.items():
        main = prefix + base
        n = find(doc(folder / (base + ".rdf"), known[base]), main)
        rows = []
        for kind, count in [("amend", total), ("correct", errors)]:
            refs = set(values(n, "resource_legal_" + kind + "ed_by_resource_legal"))
            if len(refs) != count:
                raise ValueError((base, kind, len(refs)))
            for ref in sorted(refs):
                rdf = doc(*files[ref])
                record = find(rdf, ref)
                reverse = "resource_legal_" + kind + "s_resource_legal"
                if main not in values(record, reverse):
                    raise ValueError("Ingen omvänd hänvisning " + ref)
                if ref.startswith(prefix) and not values(record, "work_has_expression"):
                    record = next(
                        e
                        for e in rdf
                        if ref[len(prefix) :] in values(e, "resource_legal_id_celex")
                    )
                (celex,) = [
                    v[6:]
                    for v in values(record, "identifier")
                    if v.startswith("celex:")
                ]
                if not re.fullmatch(
                    r"3[0-9]{4}[LR][0-9]{4}(R\([0-9]{2}\))?", celex
                ) or (kind == "correct") != celex.startswith(base + "R("):
                    raise ValueError(celex)
                langs = sorted(
                    u.rsplit(".", 1)[-1] for u in values(record, "work_has_expression")
                )
                if not langs or not all(re.fullmatch("[A-Z]{3}", t) for t in langs):
                    raise ValueError((celex, langs[:2]))
                if kind == "amend" and not {"SWE", "ENG"}.issubset(langs):
                    raise ValueError((celex, langs))
                issued = set()
                texts = {}
                for lang, iso in (("sv", "SWE"), ("en", "ENG")):
                    if iso in langs:
                        day, url = printed(folder, celex, lang)
                        issued.add(day)
                        texts[lang] = url
                if len(issued) > 1:
                    raise ValueError("Utgåvorna har olika publiceringsdag " + celex)
                rows.append(
                    [
                        celex,
                        sorted(issued)[0] if issued else "",
                        texts,
                        langs if kind == "correct" else [],
                    ]
                )
        rows.sort(key=lambda t: ("(" in t[0], t[1], t[0]))
        if len({r[0] for r in rows}) != len(rows):
            raise ValueError(base)
        registry[title] = rows
        print(
            title,
            len(rows),
            sum("sv" in r[2] for r in rows),
            sum("en" in r[2] for r in rows),
        )
    return registry


if __name__ == "__main__":
    cli = ArgumentParser(description=__doc__)
    cli.add_argument("folder", type=Path)
    cli.add_argument("--check", action="store_true")
    args = cli.parse_args()
    output = (
        "window.bankrattEut = "
        + json.dumps(register(args.folder), separators=(",", ":"))
        + ";\n"
    )
    dest = root / "lagar/eut.js"
    if args.check:
        if dest.read_text("utf8") != output:
            raise ValueError("EUT-förteckningen avviker")
    else:
        dest.write_text(output, encoding="utf8", newline="\n")
