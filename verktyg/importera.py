"""Bygg läsarens register och källfiler från två oberoende leveranser av SFS-text."""
import argparse
import hashlib
import json
import re
from pathlib import Path
from datetime import date

import requests
from bs4 import BeautifulSoup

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
        fields = {e.text.strip(): compact(str(e.next_sibling)) for e in root.select("span.bold")}
        return {"works": fields.get("Förarbeten:", ""), "start": fields.get("Ikraft:", "")}
    base = {e.text.strip(): compact(str(e.next_sibling)) for e in doc.select(".result-inner-box > span.bold")}
    result = {sfs: {"works": base["Förarbeten:"], "start": base["Ikraft:"]}}
    for box in doc.select(".result-inner-sub-box-container"):
        key = box.select_one(".result-inner-sub-box-header").text.strip().split()[-1]
        require(key not in result and re.fullmatch(r"\d{4}:\d+", key), key)
        result[key] = entry(box)
    return result


def parse(body, official, cfg, records):
    # Riksdagens HTML ger ankare och styckegränser. Behåll Regeringskansliets
    # tankstreck där källorna använder olika streck. Stoppa vid andra avvikelser.
    require(normalize(body.text) == normalize(official), "Fulltexten skiljer sig mellan källorna")
    raw = iter(re.sub(r"\s", "", official))
    chapters, rows, headings = {}, [], []
    current, chapter = None, None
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
        elif el.name == "h4" or text.startswith("/Rubriken "):
            headings.append(compact(text))
            original.append(text)
            current = None
        elif el.name == "a":
            key = el["name"]
            require(key == chapter + "P" + re.sub(r"[\s§]", "", text), key)
            current = {"id": key, "chapter": chapter, "number": compact(text), "text": ""}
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
                    text = re.sub(r"\b" + left + r"-\s*\n\s*" + right + r"\b", left + right, text)
                text = re.sub(r"\b(SCE|SE)-\s*\n\s*förordningen", r"\1-förordningen", text)
                current["text"] += re.sub(r"\s+", " ", text)
    require(normalize("".join(original)) == normalize(official), "Ofullständig import")

    if chapter == "overgang":
        chunks = re.split(r"(?m)^[ \t]*(\d{4}:\d+)[ \t]*(?=\n|$)", current["text"])
        require(not chunks[0].strip() and len(chunks) > 1, chunks[0][:80])
        for nr, block in zip(chunks[1::2], chunks[2::2]):
            rows.append({"chapter": chapter, "id": "T" + nr.replace(":", "-"),
                         "number": nr, "text": block, "act": nr})

    dates = {cfg["checked"]}
    groups = {}
    for row in rows:
        key = row["id"]
        block = re.sub(r" *\n *", "\n", row["text"]).strip()
        match = re.match(r"/(?:Upphör att gälla|Träder i kraft) ([UI]):(\d{4}-\d\d-\d\d)"
                         r"(?:/? genom lag \((\d{4}:\d+)\)\.)?/", block)
        if match:
            kind, day, repeal = match.groups()
            require(date.fromisoformat(day) > date.fromisoformat(cfg["checked"]), day)
            dates.add(day)
            row["until" if kind == "U" else "from"] = day
            row["notice"] = match[0]
            block = block[match.end():].strip()
            if repeal:
                row["repeal"] = repeal
                require(repeal in records, repeal)
        require(block and not re.search(r"/(?:Upphör|Träder|Rubriken)", block), key)
        row["text"] = block
        if key.startswith("K"):
            amended = re.search(r"[Ll]ag \((\d{4}:\d+)\)\.?$", block)
            if amended:
                row["act"] = amended[1]
            if block.startswith("Har upphävts"):
                row["status"] = "Upphävd"
            if block.startswith("Har betecknats"):
                row["status"] = "Ombetecknad"
        if row.get("act"):
            require(row["act"] in records, row["act"])
        groups.setdefault(key, []).append(row)
    for key, group in groups.items():
        for day in dates:
            active = [r for r in group if r.get("from", "") <= day < r.get("until", "9999")]
            require(len(active) == 1 or (not active and group[0].get("repeal")), (key, day))
    for key in cfg.get("definitions", []):
        require(key in groups, key)
    for key, targets in cfg.get("references", {}).items():
        for phrase, target in targets:
            require(target in groups and any(phrase in r["text"] for r in groups[key]), (key, phrase))
    complete = "".join(title + "".join(
        "".join(r.get("headings", [])) + r["number"] + r.get("notice", "") + r["text"]
        for r in rows if r["chapter"] == ch) for ch, title in chapters.items())
    check = re.sub(r"\s", "", official)
    for word in cfg.get("hyphenation", []):
        check = check.replace(word, word.replace("-", ""))
    require(re.sub(r"\s", "", complete) == check, "Textförlust efter styckeindelning")
    return chapters, rows, sorted(dates), list(groups)


def build(cfg, cache):
    slug, sfs = cfg["slug"], cfg["sfs"]
    data = "https://data.riksdagen.se/dokument/sfs-" + sfs.replace(":", "-") + ".html"
    rk = "https://rkrattsbaser.gov.se/"
    full, index = rk + "sfst?bet=" + sfs, rk + "sfsr?bet=" + sfs
    rd = source(data, cache, "data.html")
    govt = source(full, cache, "rk2.html")
    reg = source(index, cache, "rk.html")
    site = source(cfg["url"], cache, "rd.html")
    version = "t.o.m. SFS " + cfg["version"]
    for doc in (rd, govt, site):
        require(version in compact(doc.text), "Kontrollera ny SFS-version")
    records = register(reg, sfs)
    require(list(records)[-1] == cfg["version"], "Kontrollera ändringsregistret")
    body = rd.select_one(".sfstoc").find_next_sibling("div")
    official = govt.select_one(".body-text").text
    chapters, rows, dates, ids = parse(body, official, cfg, records)
    targets = {a.get("name") for a in site.select("a[name]")} | {a["id"] for a in site.select("[id]")}
    require(all(i in targets for i in ids if i.startswith("K")), "Ankare saknas hos riksdagen")
    require(len(chapters) == cfg["chapters"] and len(rows) == cfg["rows"], "Granska ändrad struktur")
    payload = dict(chapters=chapters, rows=rows, records=records, full=full, register=index,
                   definitions=cfg.get("definitions", []), references=cfg.get("references", {}),
                   links=cfg["links"], related=cfg.get("related", {}),
                   checksum=hashlib.sha256(normalize(official).encode()).hexdigest())
    code = "window.bankrattData." + slug + " = " + json.dumps(payload, ensure_ascii=False, indent=1) + ";\n"
    meta = {k: cfg[k] for k in ("slug", "name", "abbr", "url", "sfs", "checked", "version", "example")}
    meta.update(dates=dates, ids=ids, hash=hashlib.sha256(code.encode()).hexdigest()[:12])
    print(slug, len(ids), "poster,", len(rows), "lydelser inkl. övergångsbestämmelser,", dates)
    return meta, code


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument("--cache", type=Path, help="Rotkatalog med källfiler per lag")
    cli.add_argument("--check", action="store_true", help="Kontrollera utan att skriva")
    args = cli.parse_args()
    catalog, files = {}, {}
    for path in sorted((ROOT / "verktyg").glob("*.lag.json")):
        config = json.loads(path.read_text(encoding="utf-8"))
        slug = config["slug"]
        require(re.fullmatch("[a-z][a-z0-9]*", slug) and slug not in catalog, slug)
        catalog[slug], files[slug + ".js"] = build(config, args.cache / slug if args.cache else None)
    files["register.js"] = "window.bankrattLagar = " + json.dumps(catalog, ensure_ascii=False, indent=1) + ";\n"
    for filename, code in files.items():
        if args.check:
            require((OUT / filename).read_text(encoding="utf-8") == code, filename + " avviker")
        else:
            (OUT / filename).write_text(code, encoding="utf-8", newline="\n")
