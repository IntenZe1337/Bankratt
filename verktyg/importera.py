"""Bygg läsarens register och källfiler från två oberoende leveranser av SFS-text."""

import argparse
import hashlib
from contextlib import contextmanager
from uuid import uuid4
import json
import re
from pathlib import Path
from datetime import date

import requests
from bs4 import BeautifulSoup

import lagennu
from lydelser import group, merge, verify

__version__ = "2026.12.25"

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "lagar"


def require(condition, message):
    if not condition:
        raise ValueError(message)


def compact(s):
    return re.sub(r"\s+", " ", s).strip()


def normalize(s):
    return re.sub(r"\s", "", s).replace("–", "-")


def source(url, cache, filename):
    if cache:
        raw = (cache / filename).read_bytes()
    else:
        response = requests.get(url, timeout=40)
        response.raise_for_status()
        raw = response.content
    return BeautifulSoup(raw.decode("utf-8-sig"), "html.parser")


def register(doc, sfs):
    def entry(root):
        fields = {
            e.text.strip(): compact(str(e.next_sibling))
            for e in root.select("span.bold")
        }
        return {
            "works": fields.get("Förarbeten:", ""),
            "start": fields.get("Ikraft:", ""),
            "scope": fields.get("Omfattning:", ""),
            "title": fields.get("Rubrik:", ""),
        }

    base = {
        e.text.strip(): compact(str(e.next_sibling))
        for e in doc.select(".result-inner-box > span.bold")
    }
    result = {sfs: {"works": base["Förarbeten:"], "start": base["Ikraft:"]}}
    for box in doc.select(".result-inner-sub-box-container"):
        key = box.select_one(".result-inner-sub-box-header").text.strip().split()[-1]
        require(key not in result and re.fullmatch(r"\d{4}:\d+", key), key)
        result[key] = entry(box)
    return result


def parse(body, official, cfg, records):
    # Riksdagens HTML ger ankare och styckegränser. Behåll Regeringskansliets
    # tankstreck där källorna använder olika streck. Stoppa vid andra avvikelser.
    require(
        normalize(body.text) == normalize(official),
        "Fulltexten skiljer sig mellan källorna",
    )
    raw = iter(re.sub(r"\s", "", official))
    chapters, rows, headings = {}, [], []
    current, chapter = None, None
    # En lag utan kapitel har P-ankare. Gruppnamnet är inte del av SFS-texten.
    if "sectionStarts" in cfg:
        chapter = "lag"
        chapters[chapter] = cfg["name"].split(" (")[0]
    original = []
    for el in body.children:
        text = "".join(c if c.isspace() else next(raw) for c in el.text)
        if el.name == "h3":
            chapter = el.a["name"]
            require(chapter not in chapters, chapter)
            chapters[chapter] = compact(text)
            current, headings = None, []
            original.append(text)
            if chapter == "overgang":
                current = {"text": ""}
        elif (
            el.name == "h4"
            or text.startswith("/Rubriken ")
            or compact(text) in cfg.get("unmarkedHeadings", [])
        ):
            headings.append(compact(text))
            original.append(text)
            current = None
        elif el.name == "a":
            key = el["name"]
            prefix = "" if chapter == "lag" else chapter
            require(key == prefix + "P" + re.sub(r"[\s§]", "", text), key)
            current = {
                "id": key,
                "chapter": chapter,
                "number": compact(text),
                "text": "",
            }
            if headings:
                current["headings"], headings = headings, []
            rows.append(current)
            original.append(text)
        elif el.name in ("br", "p"):
            require(not text.strip(), text)
            if current is not None:
                current["text"] += "\n" if el.name == "br" else "\n\n"
        else:
            require(el.name in (None, "i"), el.name)
            original.append(text)
            if text.strip():
                require(current is not None, text)
                # Endast explicita avstavningar vid radslut i originalet.
                for word in cfg.get("hyphenation", []):
                    left, right = word.split("-")
                    text = re.sub(
                        r"\b" + left + r"-\s*\n\s*" + right + r"\b", left + right, text
                    )
                text = re.sub(
                    r"\b(SCE|SE)-\s*\n\s*förordningen", r"\1-förordningen", text
                )
                current["text"] += re.sub(r"\s+", " ", text)
    require(normalize("".join(original)) == normalize(official), "Ofullständig import")

    if chapter == "overgang":
        chunks = re.split(r"(?m)^[ \t]*(\d{4}:\d+)[ \t]*(?=\n|$)", current["text"])
        require(not chunks[0].strip() and len(chunks) > 1, chunks[0][:80])
        for nr, block in zip(chunks[1::2], chunks[2::2]):
            rows.append(
                {
                    "chapter": chapter,
                    "id": "T" + nr.replace(":", "-"),
                    "number": nr,
                    "text": block,
                    "act": nr,
                }
            )

    dates = {cfg["checked"]}
    for row in rows:
        key = row["id"]
        block = re.sub(r" *\n *", "\n", row["text"]).strip()
        match = re.match(
            r"/(?:Upphör att gälla|Träder i kraft) ([UI]):(\d{4}-\d\d-\d\d)"
            r"(?:/? genom lag \((\d{4}:\d+)\)\.)?/",
            block,
        )
        if match:
            kind, day, repeal = match.groups()
            dates.add(day)
            row["until" if kind == "U" else "from"] = day
            row["notice"] = match[0]
            block = block[match.end() :].strip()
            if repeal:
                row["repeal"] = repeal
                require(repeal in records, repeal)
        require(block and not re.search(r"/(?:Upphör|Träder|Rubriken)", block), key)
        row["text"] = block
        if key.startswith(("K", "P")):
            amended = re.search(r"[Ll]ag \((\d{4}:\d+)\)\.?$", block)
            if amended:
                row["act"] = amended[1]
            if block.startswith("Har upphävts"):
                row["status"] = "Upphävd"
            if block.startswith("Har betecknats"):
                row["status"] = "Ombetecknad"
        if row.get("act"):
            require(row["act"] in records, row["act"])
    verify(rows, dates)
    if "sectionStarts" in cfg:
        starts = [r["id"] for r in rows if len(r.get("headings", [])) == 2]
        require(all(len(r.get("headings", [])) <= 2 for r in rows), "Extra rubrik")
        require(starts == cfg["sectionStarts"], "Granska avsnittsrubrikerna")
    complete = "".join(
        ("" if ch == "lag" else title)
        + "".join(
            "".join(r.get("headings", []))
            + r["number"]
            + r.get("notice", "")
            + r["text"]
            for r in rows
            if r["chapter"] == ch
        )
        for ch, title in chapters.items()
    )
    check = re.sub(r"\s", "", official)
    for word in cfg.get("hyphenation", []):
        check = check.replace(word, word.replace("-", ""))
    require(re.sub(r"\s", "", complete) == check, "Textförlust efter styckeindelning")
    return chapters, rows


def configured(cfg, rows):
    """Angivna definitioner och hänvisningar ska finnas i någon sparad lydelse."""
    groups = group(rows)
    for key in cfg.get("definitions", []):
        require(key in groups, key)
    for key, targets in cfg.get("references", {}).items():
        for phrase, target in targets:
            require(
                target in groups and any(phrase in r["text"] for r in groups[key]),
                (key, phrase),
            )


def levels(row):
    """Indexera bara entydiga led inom källans styckeindelning."""
    if row.get("status"):
        return []
    parts = []
    for n, paragraph in enumerate(re.split(r"\n{2,}", row["text"]), 1):
        parent = point = "s" + str(n)
        parts.append(parent)
        for line in paragraph.splitlines():
            match = re.match(r"^(\d+(?: [a-z])?)\. ", line)
            sub = re.match(r"^([a-z])\) ", line)
            if match:
                point = parent + "p" + match[1].replace(" ", "")
                parts.append(point)
            elif sub:
                parts.append(point + "l" + sub[1])
    for n, term in enumerate(row.get("terms", []), 1):
        parent = f"d{n}"
        parts.append(parent)
        parts.extend(parent + "l" + sub for sub in term["led"])
    return [p for p in parts if parts.count(p) == 1]


def registered():
    """Registret som läsaren använder i dag."""
    code = (OUT / "register.js").read_text("utf8")
    return json.loads(
        code.removeprefix("window.bankrattLagar = ").removesuffix(";\n")
    )


def saved(slug):
    """Senaste importen, eller None för en ny lag."""
    path = OUT / (slug + ".js")
    if not path.exists():
        return None
    prefix = f"window.bankrattData.{slug} = "
    data = json.loads(path.read_text("utf8").removeprefix(prefix).removesuffix(";\n"))
    for row in data["rows"]:
        # Definitionerna räknas fram på nytt i build.
        row.pop("terms", None)
    return dict(data, dates=registered()[slug]["dates"])


def editions(cfg, chapters, rows, records, stored, day):
    """Lägg ihop källans text med sparade lydelser och beräkna datumvyerna."""
    base = cfg.get("base", cfg["checked"])
    require(base <= cfg["checked"], "Grundvyn är senare än kontrollen")
    if stored:
        require(
            base == stored["dates"][0], "Grundvyns datum ligger fast i äldre länkar"
        )
        source = dict(chapters=chapters, rows=rows, records=records)
        chapters, rows, log = merge(stored, source, day, cfg)
        for line in log:
            print(cfg["slug"], line)
    else:
        require(base == cfg["checked"], "En ny lag saknar äldre lydelser")
        require(
            all(r.get("from") or r.get("until", "9999") > base for r in rows),
            "Källan har ännu inte fört in alla ändringar",
        )
    changes = {r[k] for r in rows for k in ("from", "until") if k in r}
    dates = sorted({base} | {d for d in changes if d > base})
    verify(rows, dates)
    if stored:
        lost = {d for d in stored["dates"] if d <= day} - set(dates)
        require(not lost, "Datumvyer som redan har gällt saknas: " + ", ".join(lost))
    return chapters, rows, dates


def build(cfg, cache, stored=None, day=None):
    slug, sfs = cfg["slug"], cfg["sfs"]
    day = day or cfg["checked"]
    data = "https://data.riksdagen.se/dokument/sfs-" + sfs.replace(":", "-") + ".html"
    rk = "https://rkrattsbaser.gov.se/"
    full, index = rk + "sfst?bet=" + sfs, rk + "sfsr?bet=" + sfs
    rd = source(data, cache, "data.html")
    if cfg.get("reserv"):
        # Regeringskansliets databas svarar inte. Riksdagens ankare är desamma
        # i öppna data som på webbplatsen.
        require(cfg["reserv"] == "lagen.nu", "Okänd reservkälla")
        doc = lagennu.load(sfs, cache)
        official, records = lagennu.fulltext(doc), lagennu.register(doc, sfs)
        site, pages = rd, (rd,)
    else:
        govt = source(full, cache, "rk2.html")
        records = register(source(index, cache, "rk.html"), sfs)
        site = source(cfg["url"], cache, "rd.html")
        official, pages = govt.select_one(".body-text").text, (rd, govt, site)
    version = "t.o.m. SFS " + cfg["version"]
    for doc in pages:
        require(version in compact(doc.text), "Kontrollera ny SFS-version")
    require(list(records)[-1] == cfg["version"], "Kontrollera ändringsregistret")
    body = rd.select_one(".sfstoc").find_next_sibling("div")
    # Samma fras kan avse ett helt intervall i en lag utan kapitel.
    references = dict(cfg.get("references", {}))
    for key, ranges in cfg.get("referenceRanges", {}).items():
        require(key not in references, key)
        references[key] = []
        for phrase, first, last in ranges:
            numbers = [int(n) for n in re.findall(r"\d+", phrase)]
            require(numbers == ([first] if first == last else [first, last]), phrase)
            require(1 <= first <= last <= cfg["rows"], phrase)
            references[key].extend((phrase, f"P{n}") for n in range(first, last + 1))
    cfg = dict(cfg, references=references)
    chapters, rows = parse(body, official, cfg, records)
    targets = {a.get("name") for a in site.select("a[name]")} | {
        a["id"] for a in site.select("[id]")
    }
    require(
        all(r["id"] in targets for r in rows if r["id"].startswith(("K", "P"))),
        "Ankare saknas hos riksdagen",
    )
    chapters, rows, dates = editions(cfg, chapters, rows, records, stored, day)
    configured(cfg, rows)
    ids = list(dict.fromkeys(r["id"] for r in rows))
    # Arkivet är knutet till kontrollsumman. Behåll den när bara källans
    # redovisning av kända ändringar skiljer sig.
    unchanged = stored and all(
        stored[key] == value
        for key, value in (("chapters", chapters), ("rows", rows), ("records", records))
    )
    checksum = hashlib.sha256(normalize(official).encode()).hexdigest()
    if unchanged:
        checksum = stored["checksum"]
    require(
        len(chapters) == cfg["chapters"] and len(rows) == cfg["rows"],
        f"Granska ändrad struktur, {len(chapters)} kapitel och {len(rows)} lydelser",
    )
    term_index = {}
    base = dates[0]
    for row in rows:
        key = row["id"]
        if row.get("status"):
            continue
        # Sökningen på uttryck följer den senast kontrollerade lydelsen.
        selected = row.get("from", "") <= cfg["checked"] < row.get("until", "9999")
        if key in cfg.get("definitions", []):
            terms = []
            for line in row["text"].splitlines():
                if m := re.match(r"^([^\W\d_][^\d:()]+):", line):
                    terms.append({"name": m[1], "led": []})
                    if selected:
                        term_index[m[1].lower()] = [key, "d" + str(len(terms))]
                elif terms and (m := re.match(r"^([a-z])\) ", line)):
                    terms[-1]["led"].append(m[1])
            row["terms"] = terms
        elif key in cfg.get("definitionRows", []) and selected:
            for n, block in enumerate(row["text"].split("\n\n"), 1):
                if m := re.match(r"^Med (.+?) avses ", block):
                    term_index[m[1].lower()] = [key, "s" + str(n)]
    for name in cfg.get("forms", {}):
        require(name in term_index, "Okänt definierat uttryck " + name)
    payload = dict(
        definitionScopes=cfg.get("definitionScopes", {}),
        forms=cfg.get("forms", {}),
        definitionRows=cfg.get("definitionRows", []),
        chapters=chapters,
        rows=rows,
        records=records,
        full=full,
        register=index,
        definitions=cfg.get("definitions", []),
        references=cfg.get("references", {}),
        links=cfg["links"],
        related=cfg.get("related", {}),
        checksum=checksum,
    )
    if cfg.get("reserv"):
        # Visas under Källor och FAQ så att läsaren ser varifrån texten kommer.
        payload["reserve"] = cfg["reserv"]
    code = (
        "window.bankrattData."
        + slug
        + " = "
        + json.dumps(payload, ensure_ascii=False, indent=1)
        + ";\n"
    )
    meta = {
        k: cfg[k]
        for k in ("slug", "name", "abbr", "url", "sfs", "checked", "version", "example")
    }
    if "historyOnly" in cfg:
        legacy = cfg["historyOnly"]
        if not isinstance(legacy, list) or any(
            not re.fullmatch(r"K\d+[a-z]?P\d+[a-z]?", item) or item in ids
            for item in legacy
        ):
            raise ValueError("Granska äldre paragrafnummer")
        meta["historyOnly"] = legacy
    meta["acts"] = list(records)
    meta["terms"] = term_index
    meta["forms"] = cfg.get("forms", {})
    meta["parts"] = {
        r["id"]: levels(r)
        for r in rows
        if r.get("from", "") <= base < r.get("until", "9999")
    }
    changed = {r["id"] for r in rows if r.get("from") or r.get("until")}
    meta["changedParts"] = {}
    for day in dates:
        if day == base:
            continue
        selected = {key: [] for key in sorted(changed)}
        for r in rows:
            if r["id"] in changed and r.get("from", "") <= day < r.get("until", "9999"):
                selected[r["id"]] = levels(r)
        meta["changedParts"][day] = selected
    meta.update(
        dates=dates, ids=ids, hash=hashlib.sha256(code.encode()).hexdigest()[:12]
    )
    print(
        slug,
        len(ids),
        "poster,",
        len(rows),
        "lydelser inkl. övergångsbestämmelser,",
        dates,
    )
    return meta, code


@contextmanager
def staging(out):
    # Samma volym och katalogarv även under Python 3.14 på Windows.
    stage = out.parent / (".import-" + uuid4().hex)
    stage.mkdir()
    try:
        yield stage
    finally:
        for path in stage.iterdir():
            path.unlink()
        stage.rmdir()


def install(files, out):
    """Förbered hela utgåvan och återställ redan bytta filer vid skrivfel."""
    changed = {}
    for filename, code in files.items():
        dest = out / filename
        if not dest.exists() or dest.read_text("utf8") != code:
            changed[filename] = code
    if not changed:
        return
    with staging(out) as stage:
        for filename, code in changed.items():
            dest = out / filename
            (stage / filename).write_text(code, encoding="utf8", newline="\n")
            if dest.exists():
                (stage / (filename + ".old")).write_bytes(dest.read_bytes())
        written = []
        try:
            for filename in changed:
                (stage / filename).replace(out / filename)
                written.append(filename)
        except BaseException:
            for filename in reversed(written):
                dest = out / filename
                old = stage / (filename + ".old")
                if old.exists():
                    old.replace(dest)
                else:
                    dest.unlink()
            raise


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument("--cache", type=Path, help="Rotkatalog med källfiler per lag")
    cli.add_argument("--check", action="store_true", help="Kontrollera utan att skriva")
    cli.add_argument("--lag", help="Bara lagen med denna nyckel, till exempel fl")
    args = cli.parse_args()
    today = date.today().isoformat()
    catalog, files = {}, {}
    paths = (ROOT / "verktyg").glob("*.lag.json")
    # Behåll LBF först som läsarens förval.
    for path in sorted(paths, key=lambda p: (p.name != "lbf.lag.json", p.name)):
        config = json.loads(path.read_text(encoding="utf-8"))
        slug = config["slug"]
        require(re.fullmatch("[a-z][a-z0-9]*", slug) and slug not in catalog, slug)
        if args.lag and slug != args.lag:
            catalog[slug] = registered()[slug]
            continue
        catalog[slug], files[slug + ".js"] = build(
            config,
            args.cache / slug if args.cache else None,
            saved(slug),
            # Sparade källsidor visar läget den dag de kontrollerades.
            config["checked"] if args.cache else today,
        )
    files["register.js"] = (
        "window.bankrattLagar = "
        + json.dumps(catalog, ensure_ascii=False, indent=1)
        + ";\n"
    )
    require(len(files) > 1, "Ingen konfiguration hittades")
    if args.check:
        for filename, code in files.items():
            require(
                (OUT / filename).read_text(encoding="utf-8") == code,
                filename + " avviker",
            )
    else:
        install(files, OUT)
