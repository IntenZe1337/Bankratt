"""Bygg länkar och utdrag för hänvisningar i LBF:s och förvaltningslagens förarbeten och äldre SFS-tryck.

    python verktyg/forarbeten.py --cache MAPP [--lista]

Texterna i lagar/<lag>.kallor.js och lagar/overvaganden.js ändras inte. En hänvisning till
den egna lagen leder till SFS-utdraget som gällde när ändringen trädde i kraft. Andra
författningar hämtas ordagrant från riksdagen och EU:s publikationsbyrå och märks med lydelse.
Ett mål som inte säkert kan fastställas länkas inte. Resultatet är lagar/forarbeten.js.
"""

import argparse
import json
from pathlib import Path
import re

import eurattsakter
import hanvisningar as h

OWN = {"lbf": "2004:297", "fl": "2017:900"}
LONG = "9999"
# Kortnamn, författning och den tid då namnet avsåg den.
SHORT = [
    ("BRL", "1987:617", "", LONG),
    ("bankrörelselagen", "1987:617", "", LONG),
    ("LFV", "1992:1610", "", LONG),
    ("lagen om finansieringsverksamhet", "1992:1610", "", LONG),
    ("lagen om medlemsbanker", "1995:1570", "", LONG),
    ("aktiebolagslagen", "1975:1385", "", "2006-01-01"),
    ("aktiebolagslagen", "2005:551", "2006-01-01", LONG),
    ("ABL", "1975:1385", "", "2006-01-01"),
    ("ABL", "2005:551", "2006-01-01", LONG),
    ("lagen om ekonomiska föreningar", "1987:667", "", "2018-07-01"),
    ("lagen om ekonomiska föreningar", "2018:672", "2018-07-01", LONG),
    ("föreningslagen", "1987:667", "", "2018-07-01"),
    ("föreningslagen", "2018:672", "2018-07-01", LONG),
    ("sparbankslagen", "1987:619", "", LONG),
    ("kapitaltäckningslagen", "2006:1371", "2007-01-01", LONG),
    ("buffertlagen", "2014:966", "2014-08-01", LONG),
    ("lagen om kapitalbuffertar", "2014:966", "2014-08-01", LONG),
    ("tillsynslagen", "2014:968", "2014-08-01", LONG),
    ("lagen om särskild tillsyn över kreditinstitut och värdepappersbolag", "2014:968", "2014-08-01", LONG),
    ("lagen om resolution", "2015:1016", "2016-01-01", LONG),
    ("lagen om värdepappersmarknaden", "2007:528", "2007-06-01", LONG),
    ("lagen om värdepappersfonder", "2004:46", "2004-04-01", LONG),
    ("lagen om handel med finansiella instrument", "1991:980", "", LONG),
    ("lagen om betaltjänster", "2010:751", "2010-08-01", LONG),
    ("lagen om insättningsgaranti", "1995:1571", "", LONG),
    ("lagen om utgivning av säkerställda obligationer", "2003:1223", "2004-07-01", LONG),
    ("lagen om europabolag", "2004:575", "2004-10-01", LONG),
    ("lagen om europakooperativ", "2006:595", "2006-08-01", LONG),
    ("lagen om bank- och finansieringsrörelse", "2004:297", "", LONG),
    ("penningtvättslagen", "2017:630", "2017-08-01", LONG),
    ("terroristbrottslagen", "2022:666", "2022-07-01", LONG),
    ("lagen om understödsföreningar", "1972:262", "", LONG),
    ("lagen om allmänna förvaltningsdomstolar", "1971:289", "", LONG),
    ("lagen om värdepappersrörelse", "1991:981", "", "2007-11-01"),
    ("lagen om finansiella konglomerat", "2006:531", "2006-07-01", LONG),
    ("lagen om elektroniska pengar", "2002:149", "", "2011-07-01"),
    ("lagen om inlåningsverksamhet", "2004:299", "", LONG),
    ("marknadsföringslagen", "1995:450", "", "2008-07-01"),
    ("KKrL", "2010:1846", "2011-01-01", LONG),
    ("språklagen", "2009:600", "2009-07-01", LONG),
    ("polislagen", "1984:387", "", LONG),
    ("lagen om domstolsärenden", "1996:242", "", LONG),
    ("1975 års aktiebolagslag", "1975:1385", "", LONG),
    ("OSL", "2009:400", "2009-06-30", LONG),
    ("FPL", "1971:291", "", LONG),
    ("förvaltningsprocesslagen", "1971:291", "", LONG),
    ("RB", "1942:740", "", LONG),
    ("rättegångsbalken", "1942:740", "", LONG),
    ("RF", "1974:152", "", LONG),
    ("TF", "1949:105", "", LONG),
    ("tryckfrihetsförordningen", "1949:105", "", LONG),
    ("brottsbalken", "1962:700", "", LONG),
    ("föräldrabalken", "1949:381", "", LONG),
    ("konkurslagen", "1987:672", "", LONG),
    ("utsökningsbalken", "1981:774", "", LONG),
    ("årsredovisningslagen", "1995:1554", "", LONG),
    ("revisionslagen", "1999:1079", "", LONG),
    ("revisorslagen", "2001:883", "", LONG),
    ("kommunallagen", "2017:725", "2018-01-01", LONG),
    ("myndighetsförordningen", "2007:515", "2008-01-01", LONG),
    ("delgivningslagen", "2010:1932", "2011-04-01", LONG),
    ("konsumentkreditlagen", "2010:1846", "2011-01-01", LONG),
]
EU_SHORT = [
    ("tillsynsförordningen", "32013R0575", "2014-01-01", LONG),
    ("kapitaltäckningsdirektivet", "32013L0036", "2014-01-01", LONG),
    ("krishanteringsdirektivet", "32014L0059", "2015-01-01", LONG),
    ("insättningsgarantidirektivet", "31994L0019", "", "2014-07-01"),
    ("insättningsgarantidirektivet", "32014L0049", "2014-07-01", LONG),
    ("värdepappersbolagsförordningen", "32019R2033", "2020-01-01", LONG),
    ("värdepappersbolagsdirektivet", "32019L2034", "2020-01-01", LONG),
    ("direktivet om företagens hållbarhetsrapportering", "32022L2464", "2023-01-01", LONG),
    ("SE-förordningen", "32001R2157", "", LONG),
    ("SCE-förordningen", "32003R1435", "", LONG),
    ("DORA", "32022R2554", "2023-01-01", LONG),
    ("DORA-förordningen", "32022R2554", "2023-01-01", LONG),
    ("kreditinstitutsdirektivet", "32006L0048", "2007-01-01", "2014-01-01"),
    ("2006 års kreditinstitutsdirektiv", "32006L0048", "", LONG),
    ("omnibusdirektivet", "32010L0078", "2011-01-01", "2013-01-01"),
    ("auktioneringsförordningen", "32010R1031", "2011-01-01", "2014-01-01"),
    ("revisorsdirektivet", "32006L0043", "2016-01-01", LONG),
    ("revisorsförordningen", "32014R0537", "2016-01-01", LONG),
    ("taxonomiförordningen", "32020R0852", "2020-07-01", LONG),
    ("direktivet om en europeisk utredningsorder", "32014L0041", "2017-01-01", LONG),
]
# "10 kap." står tidigare i samma paragraf i alla lydelser av 11 kap. 1 §.
for phrase in ("16–19 §§", "18 §", "20 §", "29 och 30 §§", "31–34 §§", "22 eller 27 §", "22, 27 eller 33 §",
               "20, 25 eller 40 §", "20, 25, 30 b, 30 h eller 40 §"):
    h.REVIEWED["K11P1", phrase] = "10"
LAW, EU = h.LAW.pattern, h.EU.pattern
NAMED, EU_NAMED = "|".join(h.NAMED), "|".join(h.EU_NAMED)


def names(slug, day):
    """Ställ in vilka kortnamn som gäller i en text från den dagen."""
    pick = lambda rows: {name: act for name, act, low, high in rows if low <= day < high}
    laws, acts = pick(SHORT), pick(EU_SHORT)
    # FL är den äldre förvaltningslagen i prop. 2016/17:180 och föreningslagen i prop. 2008/09:180.
    laws["FL"] = "1986:223" if slug == "fl" else "1987:667"
    longest = lambda rows: "|".join(sorted(map(re.escape, rows), key=len, reverse=True))
    h.NAMED.clear()
    h.NAMED.update(laws)
    h.EU_NAMED.clear()
    h.EU_NAMED.update(acts)
    h.LAW = re.compile(LAW.replace(NAMED, longest(laws)))
    h.EU = re.compile(EU.replace(EU_NAMED, longest(acts)))


def joined(text):
    """Texten utan avstavning vid radbyten, och varje teckens plats i originalet."""
    skip = set()
    for m in re.finditer(r"(?<=[a-zåäö])- (?!(?:och|eller|samt|respektive|till|resp)\b)(?=[a-zåäö])", text):
        skip.update((m.start(), m.start() + 1))
    for m in re.finditer("\xad ?", text):
        skip.update(range(m.start(), m.end()))
    places = [i for i in range(len(text)) if i not in skip]
    return "".join(text[i] for i in places), places + [len(text)]


def fingerprint(text):
    number = 2166136261
    raw = text.encode("utf-16-le")
    for i in range(0, len(raw), 2):
        number = (number ^ int.from_bytes(raw[i : i + 2], "little")) * 16777619 & 0xFFFFFFFF
    return f"{len(raw) // 2}-{number}"


def foreign(text, start, stop, comment):
    """Paragrafen hör till en annan författning eller ett annat kapitel än den egna texten."""
    if re.match(
        r"(?:[–-]\w+)?" + h.DETAIL + r"\s*(?:i\s+|enligt\s+)?(?:\d{4} års|den (?!lagen)|nämnda|(?:samma|det) (?:kapitlet|kapitel|förordning|direktiv)"
        r"|[a-zåäö]*(?:lag|lagen|balken|förordning|förordningen|direktivet)\b(?! \(2004:297| om bank- och f)|[A-ZÅÄÖ]\w*[A-ZÅÄÖ]\b)",
        text[stop:],
    ):
        return True
    before = re.split(r"(?<=[a-zåäö)])\.\s+(?=[A-ZÅÄÖ])", text[:start])[-1]
    sentence = before + re.split(r"\.\s+(?=[A-ZÅÄÖ])", text[start:])[0]
    return bool(
        comment and re.search(r"\bsamma lag\b", sentence)
        or re.search(r"lagen om [^(]*\([^()]*$", before)
        or re.search(r"^I [^,.]*lagen\b[^,.]*finns motsvarande", before)
    )


def bracketed(build, text, own, day):
    """Paragrafer inom parentes hör till den lag som samma mening nämner före parentesen."""
    for group in re.finditer(r"\(([^()]*§[^()]*)\)", text):
        inner = group[1]
        before = re.split(r"(?<=[a-zåäö)])\.\s+(?=[A-ZÅÄÖ])|\n", text[: group.start()])[-1]
        laws = [m for m in h.LAW.finditer(before) if m["sfs"] or m["bare"]]
        if not laws or h.LAW.search(inner) or h.EU.search(inner) or re.search("prop|avsnitt|SFS|se även", inner):
            continue
        sfs = laws[-1]["sfs"] or h.NAMED[laws[-1]["bare"]]
        law = sfs != own.sfs and build.law(sfs)
        if not law:
            continue
        hits = []
        for m in h.ATOM.finditer(inner):
            found = not m["kaps"] and h.spread(m["list"] or m["alone"], law.order, m["kap"])
            ids = [build.section(sfs, name, day) for name in found or []]
            if ids and all(ids):
                hits.append((group.start(1) + m.start(), m[0].rstrip(), ids))
        yield group.start(), group.end(), hits


def lone(build, text):
    """Artiklar i en mening som nämner en enda EU-akt: "genomför delar av artikel 27.2, delar av artikel 81.2 och … i direktivet"."""
    at = 0
    for sentence in re.split(r"(\.\s+(?=[A-ZÅÄÖ])|\n)", text):
        acts = [m for m in h.EU.finditer(sentence) if not m["back"]]
        others = h.EU.sub("", sentence)
        if len(acts) == 1 and not re.search(r"direktiv|förordning|stadga|fördrag", others):
            code = h.EU_NAMED[acts[0]["bare"]] if acts[0]["bare"] else eurattsakter.celex(acts[0]["kind"], acts[0]["a"], acts[0]["b"])
            for m in h.ART.finditer(sentence[: acts[0].start()]) if code else ():
                parts = [m["list"]] if re.search(r"\d\s*[-–]\s*\d", m["list"]) else re.findall(h.ART_ITEM, m["list"])
                if len(parts) == 1 and not re.search("[-–]", parts[0]):
                    ident = build.eu_target(code, parts[0])
                    if ident:
                        yield at + m.start(), m[0], [ident]
        at += len(sentence)


def wording(history, name, day, current):
    """SFS-utdraget med paragrafens lydelse den dagen, None om den saknas."""
    rows = sorted(
        (info["effective"], tuple(map(int, act.split(":"))), act)
        for act, info in history.get(name, {}).items()
        if info.get("effective") and info["effective"] <= day and not info.get("superseded")
    )
    while rows:
        begin, _, act = rows.pop()
        info = history[name][act]
        if info.get("extract"):
            return f"{name}@{act}"
        if info.get("from"):
            # Paragrafen har fått en ny beteckning. Den nuvarande texten används om den inte har ändrats sedan dess.
            later = [x for x in history[name].values() if (x.get("effective") or "") > begin]
            return name if name in current and not later else None
        if (info.get("repeal") or info.get("to")) and begin < day:
            return None
        # Rubrikändring, eller en paragraf som upphävs samma dag: den tidigare lydelsen gäller.
    return None


class Original(eurattsakter.Texts):
    """Rättsakterna som de först publicerades."""

    def load(self, code):
        if code not in self.acts:
            path = eurattsakter.fetch(code, self.cache)
            self.acts[code] = eurattsakter.segment(eurattsakter.lines(path))
        return self.acts[code]


class Builder(h.Builder):
    def eu_target(self, code, ref):
        """En bestämmelse som har upphävts eller skrivits om visas i den ursprungliga lydelsen.

        Finns ledet inte heller där visas närmast överordnade punkt eller artikel.
        """
        ident = super().eu_target(code, ref)
        if not ident and ref and code in eurattsakter.SOURCE:
            card = self.original.card(code, ref)
            if card and len(card[2]) < 6000:
                self.missing.pop()
                ident = f"{code}~#{ref}"
                url = "https://eur-lex.europa.eu/legal-content/SV/TXT/?uri=CELEX:" + code
                self.external[ident] = [card[0], "ursprunglig lydelse", card[2], url]
        while not ident and ref and not ref.startswith("h|"):
            ref = next((x for x in (re.sub(r"(?: \w+ stycket)?(?: (?:led(?:en)? )?[a-z])?$", "", ref), re.sub(r"\.\d+[a-z]?$", "", ref)) if x != ref), "")
            card = ref and self.texts.card(code, ref)
            if card and len(card[2]) < 6000:
                ident = f"{code}#{ref}"
                self.external[ident] = card
        return ident


def passages(slug, archive, reasons):
    """(text, rad, dag, slag) där slag är kommentar, lagtext eller skäl."""
    for name, acts in archive["history"].items():
        for act, info in acts.items():
            day = info.get("effective")
            if not day:
                continue
            if info.get("extract"):
                yield info["extract"], name, day, "lagtext"
            for n, x in enumerate(info.get("comments") or []):
                yield x["text"], name, day, "kommentar"
                ref = reasons["refs"].get(f"{slug}/{name}/{act}/{n}")
                for _, _, numbers in ref[1] if ref else []:
                    for number in numbers:
                        part = reasons["sections"].get(ref[0], {}).get(number)
                        if part and part.get("excerpt"):
                            yield part["excerpt"], name, day, "skäl"


def main():
    cli = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    cli.add_argument("--cache", type=Path, required=True)
    cli.add_argument("--day", default="2026-12-24")
    cli.add_argument("--lista", action="store_true", help="skriv ut alla länkar för granskning")
    options = cli.parse_args()
    options.cache.mkdir(parents=True, exist_ok=True)
    data, sources = h.load()
    source = (h.ROOT / "lagar" / "overvaganden.js").read_text("utf-8")
    reasons = json.JSONDecoder().raw_decode(source[source.index("{") :])[0]
    build = Builder(options.cache, options.day, eurattsakter.Texts(options.cache))
    build.original = Original(options.cache)
    rows, seen, shown = {}, set(), []
    for slug, archive in sources.items():
        history = archive["history"]
        for acts in history.values():
            for info in acts.values():
                # Ändringar före ikraftträdandet gällde från samma dag som lagen.
                if info.get("effective") == "" and "ikraftträdande" in info.get("event", ""):
                    info["effective"] = min(x["effective"] for x in acts.values() if x.get("effective"))
        own = h.Law.__new__(h.Law)
        own.sfs = OWN[slug]
        chapter_of = {r["id"]: r["chapter"] for r in data[slug]["rows"]}
        # Upphävda paragrafer finns kvar i arkivet och behåller sin plats.
        own.order = list(dict.fromkeys(r["id"] for r in data[slug]["rows"] if not r["id"].startswith("T")))
        for name in history:
            # En upphävd paragraf som inte längre står i lagen läggs efter den som har närmast lägre bokstav.
            if name not in own.order and name[-1] > "a" and name[:-1] + chr(ord(name[-1]) - 1) in own.order:
                own.order.insert(own.order.index(name[:-1] + chr(ord(name[-1]) - 1)) + 1, name)
        own.chapters = {k[1:]: 1 for k in data[slug]["chapters"] if re.fullmatch(r"K\w+", k)}
        for text, name, day, kind in passages(slug, archive, reasons):
            mark = f"{slug}/{fingerprint(text)}"
            if mark in rows:
                continue
            names(slug, day)
            links, context, named, at = [], {}, set(), 0
            for part in re.split(r"(\n+|(?<=:) +(?=– )|(?<=[,;a-zåäö]) (?=– ))" if ": – " in text else r"(\n+)", text):
                if not part.strip():
                    at += len(part)
                    continue
                flat, places = joined(part)
                flat = flat.replace("[", "(").replace("]", ")")
                place = {"id": name, "chapter": chapter_of.get(name) or (re.match(r"K\w+?(?=P)", name) or [""])[0], "text": flat}
                hits = build.line(flat, place, own, options.day, context)
                for low, high, better in bracketed(build, flat, own, options.day):
                    hits = [x for x in hits if not low < x[0] < high] + better
                if kind == "kommentar":
                    spans = [(x[0], x[0] + len(x[1])) for x in hits]
                    hits += [x for x in lone(build, flat) if not any(a < x[0] + len(x[1]) and x[0] < b for a, b in spans)]
                end = 0
                for start, phrase, ids in sorted(hits, key=lambda x: (x[0], -len(x[1]))):
                    stop = start + len(phrase)
                    if start < end:
                        continue
                    ids = list(dict.fromkeys(ids))
                    if any("#" not in i for i in ids):
                        # I propositionens skäl är det inte säkert vilken lag en ensam paragraf avser.
                        if kind == "skäl" or ids == [name] or foreign(flat, start, stop, kind == "kommentar"):
                            continue
                        dated = [wording(history, i, day, own.order) for i in ids]
                        if re.search(r"\d(?: ?[a-z])?\s*[-–]\s*\d", phrase) and dated[0] and dated[-1]:
                            # Paragrafer som inte fanns inom intervallet den dagen utelämnas.
                            dated = [i for i in dated if i]
                        ids = dated
                        if not all(ids):
                            continue
                    elif ids[0].endswith("#") and not re.search(r"\d", phrase):
                        # Ett kortnamn som återkommer länkas en gång per text.
                        if ids[0] in named:
                            continue
                        named.add(ids[0])
                    low, high = at + places[start], at + places[stop - 1] + 1
                    links.append([low, text[low:high], ids])
                    seen.update(ids)
                    end = stop
                at += len(part)
            rows[mark] = links
            shown.append((slug, name, day, kind, links))
    # Tecken utanför BMP förekommer inte, så positionerna är desamma i JavaScript.
    external = {k: v for k, v in sorted(build.external.items()) if k in seen}
    out = {"rader": {k: v for k, v in rows.items() if v}, "utdrag": external}
    (h.ROOT / "lagar" / "forarbeten.js").write_text(
        "window.bankrattForarbeten = " + json.dumps(out, ensure_ascii=False, separators=(",", ":")).replace('],"', '],\n"') + ";\n",
        encoding="utf-8",
    )
    print(sum(map(len, rows.values())), "länkar i", len(out["rader"]), "texter,", len(external), "utdrag")
    print("\n".join(dict.fromkeys(build.missing)))
    if options.lista:
        for slug, name, day, kind, links in shown:
            for start, phrase, ids in links:
                print("LÄNK", slug, name, day, kind, start, repr(phrase), *ids[:4], len(ids))


if __name__ == "__main__":
    main()
