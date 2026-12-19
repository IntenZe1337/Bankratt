"""Bygg läsarens avsnittslänkar ur de båda kontrollerade PDF-arkiven."""

import argparse
from collections import defaultdict
from contextlib import ExitStack
from hashlib import sha256
import json
from pathlib import Path
import re

import pymupdf

__version__ = "2026.12.19"
ROOT = Path(__file__).resolve().parents[1] / "lagar"
TARGET = ROOT / "overvaganden.js"
FL = {"2016/17:180": "H403180", "2018/19:162": "H603162", "2024/25:141": "HC03141"}
NUMBER = r"\d+(?:\.\d+)*"
# Saknat kommatecken i prop. 2015/16:5 s. 905. Behåll källtexten orörd.
JOIN = r"(?:\s*(?:[,–-]|\boch\b|\bsamt\b|\beller\b)\s*|(?<=10\.2\.7) (?=10\.3))"
REF = re.compile(
    rf"\b(?:avsnitt|av- snitt)(?:en|et)?\s*{NUMBER}(?:{JOIN}{NUMBER})*", re.I
)
CONTENTS = re.compile(
    rf"(?m)(?=^ *({NUMBER})\s+((?:(?!\.{{3}})[\s\S]){{1,355}}?)"
    r"\.{3,}\s*(\d{1,4})\s*(?:Prop\.|$))"
)
# Komplettera innehållsförteckningen. Även dessa rubriker måste finnas i brödtexten.
HEADINGS = {
    "2002/03:139": {
        "5.4.4.5": ("Vissa spar- och låneföreningar", 236),
        "9": ("Auktorisation", 363),
    },
    "2018/19:158": {"15.6": ("Följdändringar i annan lagstiftning", 653)},
}
# Nummer som står i kommentaren men inte är avsnitt i den publicerade propositionen.
UNRESOLVED = {("2015/16:5", "12.4.2"), ("2015/16:5", "28.2.1"), ("2025/26:253", "4.1")}


def sections(ref):
    result = []
    for match in re.finditer(NUMBER, ref):
        value = match[0]
        if result and re.search(r"[–-]\s*$", ref[: match.start()]):
            left, _, start = result[-1].rpartition(".")
            right, _, stop = value.rpartition(".")
            if left != right or not 1 <= int(stop) - int(start) <= 30:
                raise ValueError(ref)
            result.extend(
                f"{left}.{i}" if left else str(i)
                for i in range(int(start) + 1, int(stop))
            )
        result.append(value)
    return result


def references():
    refs = {}
    wanted = defaultdict(set)
    for slug in ("lbf", "fl"):
        raw = (ROOT / f"{slug}.kallor.js").read_text("utf8")
        archive = json.JSONDecoder().raw_decode(raw.partition(f"Kallor.{slug} = ")[2])[
            0
        ]
        for key, chain in archive["history"].items():
            for act, event in chain.items():
                for index, c in enumerate(event.get("comments", [])):
                    text = c["text"]
                    spans = []
                    for m in REF.finditer(text):
                        nums = sections(m[0])
                        # JavaScript mäter positionerna i UTF-16.
                        start = len(text[: m.start()].encode("utf-16-le")) // 2
                        spans.append([start, m[0], nums])
                        wanted[c["prop"]].update(nums)
                    if spans:
                        refs[f"{slug}/{key}/{act}/{index}"] = [c["prop"], spans]
    return refs, wanted


def clean(s):
    # Behåll samordnade förled, t.ex. "bank- och finansieringsrörelse".
    hyphen = r"(?<=[a-zåäö])-[ \t]*\n\s*(?!(?:och|eller|samt)\b)(?=[a-zåäö])"
    return " ".join(re.sub(hyphen, "", s).split())


def compact(s):
    return re.sub(r"[\W_]+", "", s).lower()


def contents(doc, prop, wanted):
    table = {}
    for i in range(min(21, len(doc))):
        page = doc[i].get_text()
        if "..." not in page:
            continue
        for match in CONTENTS.finditer(page):
            sec, title, printed = match.groups()
            if sec in wanted and not re.match(r"(?:Prop\. |\d+[.\d]*\s)", title):
                table[sec] = (clean(title), int(printed))
    table.update(HEADINGS.get(prop, {}))
    return table


def excerpt(lines):
    # Visa bara en tydligt attribuerad inledning på samma sida som rubriken.
    text = clean("\n".join(lines))
    if not text.startswith("Regeringens "):
        return ""
    text = re.split(
        r" (?:Prop\. \d{4}/|Remissinstanserna|Skälen för regeringens|"
        r"Promemorians |Utredningens |Kommitténs )",
        text,
    )[0]
    end = re.search(r"(?<=[a-zåäö])\.(?= [A-ZÅÄÖ]|$)", text)
    if not end or end.end() > 560:
        return ""
    # I nyare tryck står rubriken på egen rad utan kolon.
    return re.sub(
        r"^(Regeringens (?:förslag|bedömning)) (?=[A-ZÅÄÖ])", r"\1\n", text[: end.end()]
    )


def reasons(doc, page, lines):
    """Sök i avsnittet, aldrig förbi nästa numrerade rubrik."""
    for n in range(page, min(page + 4, len(doc) + 1)):
        if n != page:
            lines = doc[n - 1].get_text().splitlines()
        body = "\n".join(lines).replace("\xa0", " ")
        body = re.sub(r"(?m)^ *Prop\. +\d+/\d+:\d+ *\n", "", body)
        # Sidnumret i sidhuvudet följer trycket, inte PDF-räknaren.
        if n != page:
            body = re.sub(r"\A\s*\d+ *\n", "", body, count=1)
        stop = re.search(rf"(?m)^ *{NUMBER} *(?:\n| +[A-ZÅÄÖ])", body)
        if stop:
            body = body[: stop.start()]
        match = re.search(
            r"(?m)^ *(Skälen för regeringens (?:förslag|bedömning)(?:ar)?"
            r"(?: och (?:förslag|bedömning)(?:ar)?)?) *(?::|\n)",
            body,
        )
        if match:
            rest = body[match.end() :].strip()
            first, _, tail = rest.partition("\n")
            text = clean(rest)
            if (
                len(first.strip()) < 55
                and (
                    not first.rstrip().endswith((".", "§"))
                    or first.rstrip().endswith("m.m.")
                )
                and tail.lstrip()[:1].isupper()
            ):
                text = first.strip() + "\n" + clean(tail)
            end = re.search(r"(?<=[a-zåäö])\.(?= [A-ZÅÄÖ]|$)", text)
            if end and 28 <= end.end() <= 560:
                return {"heading": match[1], "excerpt": text[: end.end()], "from": n}
            break
        if stop:
            break
    return {}


def section(doc, url, n, sec, title):
    lines = doc[n - 1].get_text().splitlines()
    expected = compact(sec + title)
    for i, line in enumerate(lines):
        if not re.match(rf"^{re.escape(sec)}\.?(?:\s|$)", line.strip()):
            continue
        heading = ""
        for j in range(i, min(i + 10, len(lines))):
            heading += compact(lines[j])
            if heading == expected:
                item = {"title": title, "url": url + "#page=" + str(n), "page": n}
                item.update(reasons(doc, n, lines[j + 1 :]))
                if "excerpt" not in item and (lead := excerpt(lines[j + 1 :])):
                    item["excerpt"] = lead
                return item
            if not expected.startswith(heading):
                break
    raise ValueError((url, n, sec, title))


def load_manifest(folder):
    return [
        json.loads(line)
        for line in (folder / "manifest.jsonl").read_text("utf8").splitlines()
    ]


def build(lbf, fl):
    sources = {name: (lbf, url, digest) for name, url, digest, _ in load_manifest(lbf)}
    sources.update(
        {name: (fl, url, digest) for name, url, _, digest in load_manifest(fl)}
    )
    refs, wanted = references()
    catalog = {}
    for prop, nums in sorted(wanted.items()):
        with ExitStack() as stack:
            docs = []
            stem = prop.replace("/", "_").replace(":", "-")
            names = [FL.get(prop, stem + "_1")]
            if prop == "2002/03:139":
                names.append(stem + "_2")
            for name in names:
                folder, url, digest = sources[name]
                data = (folder / (name + ".pdf")).read_bytes()
                if (
                    not url.startswith("https://data.riksdagen.se/")
                    or sha256(data).hexdigest() != digest
                ):
                    raise ValueError(name)
                doc = stack.enter_context(pymupdf.open(stream=data, filetype="pdf"))
                docs.append((doc, url))
            table = contents(docs[0][0], prop, nums)
            parts = catalog[prop] = {}
            for sec in sorted(nums, key=lambda x: list(map(int, x.split(".")))):
                if (prop, sec) in UNRESOLVED:
                    if sec in table:
                        raise ValueError((prop, sec))
                    parts[sec] = None
                    continue
                title, printed = table[sec]
                # Grundpropositionen har flera filer. FL har ett separat omslag.
                if (prop, sec) == ("2002/03:139", "8.12"):
                    printed = 344  # Innehållsförteckningen anger 343.
                part = int(prop == "2002/03:139" and printed >= 363)
                physical = printed - 362 * part + int(prop == "2016/17:180")
                doc, url = docs[part]
                parts[sec] = section(doc, url, physical, sec, title)
                if (prop, sec) == ("2025/26:253", "5.3"):
                    parts[sec]["note"] = (
                        "Kommentaren hänvisar hit, men avsnittet gäller rapportering "
                        "och kvalitetsbedömning av metoder."
                    )
    payload = json.dumps(
        {"refs": refs, "sections": catalog}, ensure_ascii=False, indent=1
    )
    return "window.bankrattOvervaganden = " + payload + ";\n"


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("lbf", type=Path)
    cli.add_argument("fl", type=Path)
    cli.add_argument("--check", action="store_true")
    args = cli.parse_args()
    output = build(args.lbf, args.fl)
    if args.check:
        if TARGET.read_text("utf8") != output:
            raise SystemExit("Avsnittsindexet avviker från underlaget.")
        print("Avsnitt och PDF-sidor stämmer.")
    else:
        TARGET.write_text(output, encoding="utf8", newline="\n")
