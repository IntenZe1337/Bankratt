"""Bygg länkar och utdrag för hänvisningar i lagläsarens lagar.

    python verktyg/hanvisningar.py --cache MAPP

De granskade hänvisningarna i lagar/<lag>.kallor.js behålls oförändrade och har
företräde. Skriptet lägger till det som saknas: andra lagar, hela kapitel, hela
rättsakter och EU-rätt. Lagtexten hämtas ordagrant från riksdagen och EU:s
publikationsbyrå. Ett mål som inte finns i källan länkas inte utan skrivs ut.
Resultatet är lagar/hanvisningar.js.
"""

import argparse
import concurrent.futures
import html
import json
from pathlib import Path
import re
import subprocess
import urllib.request

import eurattsakter

ROOT = Path(__file__).resolve().parents[1]
# Lagläsarens lagar: {nyckel: SFS-nummer}, i registrets ordning.
LAWS = {
    slug: law["sfs"]
    for slug, law in json.loads(
        (ROOT / "lagar" / "register.js")
        .read_text(encoding="utf-8")
        .removeprefix("window.bankrattLagar = ")
        .removesuffix(";\n")
    ).items()
}
RIKSDAGEN = "https://data.riksdagen.se/dokument/sfs-{}.html"
LEVELS = "första|andra|tredje|fjärde|femte|sjätte|sjunde|åttonde"
# Namn som används utan författningsnummer i lagtexten.
NAMED = {
    "aktiebolagslagen": "2005:551",
    "föräldrabalken": "1949:381",
    "brottsbalken": "1962:700",
    "tryckfrihetsförordningen": "1949:105",
    "årsredovisningslagen": "1995:1554",
    "revisionslagen": "1999:1079",
    "konkurslagen": "1987:672",
    "lagen om insättningsgaranti": "1995:1571",
    "lagen om ekonomiska föreningar": "2018:672",
    "lagen om utgivning av säkerställda obligationer": "2003:1223",
    "lagen om särskild tillsyn över kreditinstitut och värdepappersbolag": "2014:968",
    "lagen om handel med finansiella instrument": "1991:980",
    "lagen om värdepappersmarknaden": "2007:528",
    "lagen om europabolag": "2004:575",
    "lagen om europakooperativ": "2006:595",
    "regeringsformen": "1974:152",
}
# Paragrafer vars kapitel anges tidigare i meningen. Granskade mot lagtexten.
REVIEWED = {
    ("K11P1", "31-34 §§"): "10",
    ("K11P1", "35 och 36 §§"): "10",
}
# Övergångsbestämmelser i andra författningar, ordagrant ur utgivarens SFS-tryck:
# (rad, text som länkas): (nyckel, [beteckning, lydelse, text, länk]).
SFS_PRINT = "https://svenskforfattningssamling.se/sites/default/files/sfs/"
TRANSITIONS = {
    ("T2022-804", "punkt 3 eller 4 i övergångsbestämmelserna till lagen (2022:803)"): (
        "2022:803#overgang",
        [
            "Punkterna 3 och 4 i övergångsbestämmelserna till lag (2022:803) om ändring i lagen (2003:1223) om utgivning av säkerställda obligationer",
            "enligt SFS 2022:803",
            "3. Äldre bestämmelser gäller fortfarande för en säkerställd obligation som har getts ut före ikraftträdandet. För en sådan obligation tillämpas dock den nya 3 kap. 16 § första stycket och, för överträdelser som sker efter ikraftträdandet, 5 kap. 3 § i dess nya lydelse.\n"
            "4. Äldre bestämmelser gäller också för en sådan säkerställd obligation som avses i artikel 30.2 i Europaparlamentets och rådets direktiv (EU) 2019/2162 av den 27 november 2019 om utgivning av säkerställda obligationer och offentlig tillsyn över säkerställda obligationer samt om ändring av direktiven 2009/65/EG och 2014/59/EU, i den ursprungliga lydelsen, under förutsättning att utgivningsvolymen inte utökas efter den 8 juli 2024 och den säkerställda obligationen uppfyller kraven i leden a–d i samma artikel. För en sådan obligation tillämpas dock den nya 3 kap. 16 § första stycket och, för överträdelser som sker efter ikraftträdandet, 5 kap. 3 § i dess nya lydelse.",
            SFS_PRINT + "2022-06/SFS2022-803.pdf",
        ],
    ),
    ("T2025-599", "punkt 2 i ikraftträdande- och övergångsbestämmelserna till lagen (2025:596)"): (
        "2025:596#overgang",
        [
            "Punkt 2 i ikraftträdande- och övergångsbestämmelserna till lag (2025:596) om upphävande av lagen (2014:275) om viss verksamhet med konsumentkrediter",
            "enligt SFS 2025:596",
            "2. Den upphävda lagen gäller till utgången av juli 2026 för företag som före ikraftträdandet hade tillstånd eller som undantogs från tillståndsplikt enligt den lagen. Om ett sådant företag före utgången av juli 2026 har gett in en ansökan om tillstånd för bank- eller finansieringsrörelse till Finansinspektionen, gäller dock den upphävda lagen för det företaget till dess att ansökan har prövats slutligt.",
            SFS_PRINT + "2025-05/SFS2025-596.pdf",
        ],
    ),
}
# Beteckningar som LBF själv definierar, och två förordningar som förkortas i 10 och 12 kap.
EU_NAMED = {
    "tillsynsförordningen": "32013R0575",
    "kapitaltäckningsdirektivet": "32013L0036",
    "krishanteringsdirektivet": "32014L0059",
    "SE-förordningen": "32001R2157",
    "SCE-förordningen": "32003R1435",
}
# Inledning som saknas i riksdagens text: (lag, paragraf): (text hos riksdagen, saknad början enligt lagen.nu).
CUT = {
    ("2018:672", "K8P60"): (
        "misk förening vars",
        "I samband med en koncernrevision avseende en ekono",
    ),
}
CUT_NOTE = " · de första orden saknas hos riksdagen och är hämtade från lagen.nu"
# Skrivfel hos utgivaren. Texten visas oförändrad och felet anges efter datumet.
ERRORS = {
    "32013R0575#26.1 d": "utgivaren har skrivit ”ckumulerat” i stället för ”ackumulerat”",
}
NUM = r"\d+(?: [a-z](?![\wåäö]))?"
SEP = r"(?:\s*[-–]\s*|\s*,\s*(?:och |eller |samt )?|\s+(?:och|eller|samt)\s+)"
NUMS = rf"{NUM}(?:{SEP}{NUM})*"
PART = rf"(?:\s+(?:{LEVELS})(?:\s*(?:,|och|eller|samt|[-–])\s*(?:{LEVELS}))*\s+(?:styckena|stycket|meningen|meningarna))"
ITEM = r"(?:\s+\d+(?: ?[a-z](?![\wåäö]))?(?:\s*(?:,|och|eller|[-–])\s*\d+(?: [a-z](?![\wåäö]))?)*(?!\s*(?:§|kap|(?!(?:och|eller|samt|lagen)\b)[a-zåäö]{3,}|:|/))(?![\d.]))"
ATOM = re.compile(
    rf"(?<![\w:/.])(?:(?P<kap>{NUM}) kap\.\s+(?P<list>{NUMS})\s*§§?"
    rf"|(?P<alone>{NUMS})\s*§§?"
    rf"|(?P<kaps>{NUMS}) kap\.(?!\s*\d+(?: [a-z])?(?:{SEP}{NUM})*\s*§))(?P<tail>{PART}?{ITEM}?{PART}{{0,2}})"
)
LAW = re.compile(
    r"(?P<name>(?:[Oo]ffentlighets- och )?[A-Za-zÅÄÖåäö-]*(?:lagen|balken|förordningen|kungörelsen))\s*\((?P<sfs>\d{4}:\d+)(?:\)| om )"
    r"|(?<![\w-])(?P<bare>"
    + "|".join(NAMED)
    + r")(?!\s*\(\d)(?![\w-])"
    r"|(?<![\w-])(?P<back>samma lag|den lagen|nämnda lag)(?![\w-])"
)
EU = re.compile(
    r"(?P<kind>[Ff]örordning(?:en|arna|ar)?|[Dd]irektiv(?:et|en)?)\s+(?:\((?:EU|EG|EEG)\)\s*)?(?:nr\s*)?"
    r"(?P<a>\d+)/(?P<b>\d+)(?:/(?:EU|EG|EEG))?"
    r"|(?<![\w-])(?P<bare>"
    + "|".join(EU_NAMED)
    + r")(?![\w-])"
    r"|(?<![\w-])(?P<back>samma (?:förordning|direktiv)|den förordningen|det direktivet)(?![\w-])"
)
EU_MORE = re.compile(
    r"\s*(?:,|och|samt)\s*(?:\((?:EU|EG|EEG)\)\s*)?(?:nr\s*)?(?P<a>\d+)/(?P<b>\d+)(?:/(?:EU|EG|EEG))?"
)
AMENDED_BY = re.compile(r"lydelsen? enligt (?:Europaparlamentets? och rådets (?:direktiv |förordning )?|rådets )?$")
ART_ITEM = rf"\d+[a-z]{{0,2}}(?:\.\d+[a-z]?)*(?:\s+(?:{LEVELS}) stycket)?(?:\s+(?:led(?:en)? )?[a-hj-z](?![\wåäö]))?"
ART = re.compile(
    rf"(?<![\wåäö])[Aa]rtik(?:el|eln|larna)\s+(?P<list>{ART_ITEM}(?:{SEP}{ART_ITEM})*)"
)
PARTS = re.compile(
    r"(?<![\wåäö])del (?P<prt>två|tre|fyra|fem|sex|sju|åtta)(?:, avdelning(?:en|arna)? (?P<tis>[IVX]+(?:\s*(?:och|[-–])\s*[IVX]+)?))?(?:, kapitel (?P<cpt>\d+))?"
)
# Stycken och punkter mellan paragrafen och lagens namn: "§ första stycket 1, 2 och 4".
DETAIL = rf"(?:[\s,–-]*(?:och\s|eller\s|samt\s)?\s*(?:\d+(?: ?[a-z])?(?![\wåäö])|(?:{LEVELS})(?![\wåäö])|styckena|stycket|meningen|meningarna))*"
JOIN = re.compile(DETAIL + r"\s*(?:i\s+)?")
CHAIN = re.compile(DETAIL + r"\s*(?:,\s*)?(?:(?:och|eller|samt)\s+)?(?:enligt\s+)?")
WORDS = {"två": "II", "tre": "III", "fyra": "IV", "fem": "V", "sex": "VI", "sju": "VII", "åtta": "VIII"}


def key(chapter, number):
    n = number.replace(" ", "")
    return f"K{chapter.replace(' ', '')}P{n}" if chapter else f"P{n}"


def download(sfs, cache):
    path = cache / (sfs.replace(":", "-") + ".html")
    if not path.exists():
        url = RIKSDAGEN.format(sfs.replace(":", "-"))
        request = urllib.request.Request(url, headers={"User-Agent": "curl/8.5"})
        with urllib.request.urlopen(request, timeout=50) as reply:
            path.write_bytes(reply.read())
    return path.read_text(encoding="utf-8")


def plain(fragment):
    fragment = re.sub(r"<h[2-5][^>]*>.*?</h[2-5]>", "", fragment, flags=re.S)
    fragment = re.sub(r"\s+", " ", fragment)
    fragment = re.sub(r"<br ?/?>|</p>", "\n", fragment)
    text = html.unescape(re.sub(r"<[^>]+>", "", fragment))
    lines = [re.sub(r"[ \t\xa0]+", " ", line).strip() for line in text.split("\n")]
    return "\n".join(line for line in lines if line)


MONTHS = "januari februari mars april maj juni juli augusti september oktober november december".split()


def begins(page):
    """{SFS-nummer: dagarna då författningen trädde i kraft} ur övergångsbestämmelserna."""
    text = html.unescape(re.sub(r"<[^>]+>", " ", page.split('name="overgang"')[-1]))
    text = re.sub(r"\s+", " ", text)
    out = {}
    for m in re.finditer(r"(?<![\d(])(\d{4}:\d+) (?:1\. )?(?:Denna|Lagen|Kungörelsen|Förordningen)(?=( .{0,500}))", text):
        first = re.split(r"\. (?=[A-ZÅÄÖ])|\. \d+\. | \d{4}:\d+ ", m[2])[0]
        if " i kraft " not in first:
            continue
        days = [
            f"{d[3]}-{MONTHS.index(d[2]) + 1:02d}-{int(d[1]):02d}"
            for d in re.finditer(r"(\d{1,2}) (\w+) (\d{4})", first.split(" i kraft ", 1)[1])
            if d[2] in MONTHS
        ]
        if days:
            out.setdefault(m[1], days)
    return out


def unhead(body):
    """Riksdagens HTML märker en del meningar i paragraferna som rubriker, så att resten av texten faller bort."""

    def judge(m):
        title = plain("<p>" + m[1])
        rest = re.split(r'<h[2-5]|<a class="paragraf"', body[m.end() :], maxsplit=1)[0]
        following = plain("<p>" + rest)
        sentence = title[:1].islower() or title.endswith(":") or following[:1].islower() or re.search(r" (?:ska|skall|gäller)\b", title)
        return f"<br />{m[1]}<br />" if following and sentence else m[0]

    return re.sub(r"<h4[^>]*>(.*?)</h4>", judge, body, flags=re.S)


def trailing(text):
    """(texten, rubrikerna) när riksdagens HTML har låtit nästa rubrik stå kvar sist i paragrafen."""
    heads = []
    while True:
        text = re.sub(r"\s*/(?:Rubriken|Kapitlet) (?:träder i kraft I|upphör att gälla U):[^/\n]*/?\s*$", "", text)
        m = re.search(r"(?:(?<=[.:]\n)|(?<=\)\. )|(?<=\n))(?P<head>[A-ZÅÄÖ][^\n]{3,200}[^\s.:;,)!?”\"/])$", text)
        inside = m and re.search(r"(?:Lag|Förordning) \(\d{4}:\d+\)\. (?=[A-ZÅÄÖ][^.]*$)", m["head"])
        if inside:
            m = re.compile(r"(?P<head>.+)$", re.S).search(text, m.start("head") + inside.end())
        before = m and text[: m.start()].rstrip()
        stamped = m and re.search(r"\(\d{4}:\d+\)\.?$", before)
        if (
            not m
            or not (stamped or m[0] and text[m.start() - 1] == "\n" and (before.endswith(".") or re.match(r"[IVX]+\. ", m["head"]) or heads))
            or re.search(r" (?:ska|skall|gäller)\b|§.*§|(?:\boch|\beller|\d)$", m["head"])
            and not (stamped and "enligt" in m["head"])
        ):
            return text, heads[::-1]
        heads.append(m["head"])
        text = before


class Law:
    """En författning i riksdagens konsoliderade fulltext."""

    def __init__(self, sfs, page):
        self.sfs = sfs
        self.title = html.unescape(re.search(r"<h2>(.*?)</h2>", page, re.S)[1]).strip()
        latest = re.search(r"t\.o\.m\. SFS (\d{4}:\d+)", page)
        self.latest = latest[1] if latest else sfs
        # En upphävd författning visas i sin sista lydelse och märks ut.
        ended = re.search(r"<b>Upphävd</b>:\s*(\d{4}-\d\d-\d\d)", page)
        self.state = f"upphävd {ended[1]}, sista lydelse" if ended else "lydelse t.o.m. SFS " + self.latest
        self.begins = begins(page)
        body = page
        if '<div class="sfstoc">' in page:
            body = page.split('<div class="sfstoc">')[-1]
            body = body[body.index("</div>") :]
        body = re.split(r'<h3 name="overgang"', body)[0]
        body = unhead(body)
        # I en lag utan kapitel kan ett kapitelnummer i löptexten ha blivit en rubrik.
        chaptered = '<h3 name="K1"' in body
        if not chaptered:
            body = re.sub(r'<h3 name="K\w+">(.*?)</h3>', r"<br />\1<br />", body, flags=re.S)
        self.rows, self.chapters, self.order, self.anchors = {}, {}, [], {}
        marks = list(
            re.finditer(
                r'<a class="paragraf" name="([^"]+)"><b>[^<]*</b></a>|<h3 name="K(\w+)">(.*?)</h3>|<h4[^>]*>(.*?)</h4>',
                body,
                re.S,
            )
        )
        chapter = None
        for i, mark in enumerate(marks):
            if mark[2]:
                chapter = mark[2]
                self.chapters.setdefault(chapter, [plain("<p>" + mark[3])])
                continue
            if mark[4] is not None:
                if chapter:
                    self.chapters[chapter].append(("h", plain("<p>" + mark[4])))
                continue
            end = marks[i + 1].start() if i + 1 < len(marks) else len(body)
            text = plain(body[mark.end() : end])
            begin = re.search(r"/Träder i kraft I:(\d{4}-\d\d-\d\d)/", text)
            stop = re.search(r"/Upphör att gälla U:(\d{4}-\d\d-\d\d)/", text)
            text = re.sub(r"/(?:Träder i kraft I|Upphör att gälla U):[^/]*/\s*", "", text).strip()
            text, heads = trailing(text)
            anchor = mark[1].split("S")[0]
            name = anchor if chaptered else re.sub(r"^K\w+?(?=P)", "", anchor)
            self.anchors.setdefault(name, anchor)
            if name not in self.rows:
                self.order.append(name)
                if chapter:
                    self.chapters[chapter].append(("p", name))
            if chapter:
                self.chapters[chapter] += [("h", head) for head in heads if ("h", head) not in self.chapters[chapter]]
            missing = CUT.get((sfs, name))
            if missing and text.startswith(missing[0]):
                text = missing[1] + text
            self.rows.setdefault(name, []).append(
                (begin and begin[1], stop and stop[1], text)
            )

        self.part()

    def part(self):
        """Dela en paragraf som riksdagens text har fogat ihop med nästa: "… Rubrik 33 § Ett beslut …"."""
        for name in list(self.order):
            m = re.fullmatch(r"(K\w+P|P)(\d+)", name)
            following = m and f"{m[1]}{int(m[2]) + 1}"
            if not m or following in self.rows or len(self.rows[name]) > 1:
                continue
            begin, stop, text = self.rows[name][0]
            joint = re.search(rf"\n[A-ZÅÄÖ][^.\n]{{0,120}} {int(m[2]) + 1} § (?=[A-ZÅÄÖ])", text)
            if not joint:
                continue
            self.rows[name] = [(begin, stop, text[: joint.start()])]
            self.rows[following] = [(begin, stop, text[joint.end() :])]
            self.order.insert(self.order.index(name) + 1, following)
            self.anchors[following] = self.anchors[name]
            for rows in self.chapters.values():
                if ("p", name) in rows:
                    rows.insert(rows.index(("p", name)) + 1, ("p", following))

    def at(self, name, day):
        """Lydelsen en viss dag. En kommande bestämmelse returneras med sitt datum."""
        rows = self.rows.get(name, [])
        for begin, stop, text in rows:
            if (not begin or begin <= day) and (not stop or stop > day):
                return begin, text
        for begin, stop, text in rows:
            if begin and begin > day:
                return begin, text
        return None


def spread(numbers, order, chapter):
    """Paragraferna i en uppräkning, med intervall utskrivna efter lagens ordning."""
    out, last = [], None
    for part in re.finditer(rf"({SEP})?({NUM})", numbers):
        name = key(chapter, part[2])
        if name not in order:
            return None
        if part[1] and re.fullmatch(r"\s*[-–]\s*", part[1]) and last:
            a, b = order.index(last), order.index(name)
            if b <= a:
                return None
            out += order[a + 1 : b + 1]
        else:
            out.append(name)
        last = name
    return out


def number(name):
    """K1aP2b skrivs 1 a kap. 2 b §."""
    chapter, section = re.fullmatch(r"(?:K(\w+?))?P(\w+)", name).groups()
    spaced = lambda x: re.sub(r"(\d)([a-z])", r"\1 \2", x)
    return (spaced(chapter) + " kap. " if chapter else "") + spaced(section) + " §"


def contents(rows):
    """Kapitlets underrubriker med paragraferna under dem, ur [rubrik, ("h", text) | ("p", namn), ...]."""
    lines, pending = [], []
    for kind, value in rows[1:]:
        if kind == "h":
            pending.append(value)
            continue
        number = re.sub(r"(\d)([a-z])", r"\1 \2", value.split("P")[1]) + " §"
        if pending or not lines:
            lines.append([pending[-1] if pending else "", number, number])
            pending = []
        else:
            lines[-1][2] = number
    return "\n".join((title + ": " if title else "") + (a if a == b else a[:-2] + "–" + b + "§") for title, a, b in lines)


class Builder:
    def __init__(self, cache, day, texts):
        self.cache, self.day, self.texts = cache, day, texts
        self.laws, self.external, self.missing = {}, {}, []
        self.short, self.eu, self.editions = {}, {}, {}
        # (lag, paragraf, dag) för den lagtext som läses, None i andra texter.
        self.place = None

    def law(self, sfs):
        if sfs not in self.laws:
            try:
                self.laws[sfs] = Law(sfs, download(sfs, self.cache))
            except (OSError, TypeError, ValueError) as error:
                self.missing.append(f"{sfs}: {error}")
                self.laws[sfs] = None
        return self.laws[sfs]

    def href(self, sfs, name, later=None):
        if sfs == "2014:968":
            return "tillsynslagen-lasare/" + (f"?lydelse={later}" if later else "") + "#" + name
        for slug, own in LAWS.items():
            if sfs == own:
                return f"bankrattsportalen/lagar.html#{slug}/{name}"
        return RIKSDAGEN.format(sfs.replace(":", "-")) + "#" + self.law(sfs).anchors.get(name, name)

    def section(self, sfs, name, day):
        law = self.law(sfs)
        found = law and law.at(name, day)
        if not found or not found[1]:
            return None
        begin, text = found
        later = begin and begin > self.day
        ident = f"{sfs}#{name}" + ("@" + begin if later else "")
        if ident not in self.external:
            state = "träder i kraft " + begin if later else law.state
            if (sfs, name) in CUT and text.startswith(CUT[sfs, name][1]):
                state += CUT_NOTE
            self.external[ident] = [
                f"{number(name)} {self.name(sfs)}",
                state,
                text,
                self.href(sfs, name, begin if later else None),
            ]
        return ident

    def name(self, sfs):
        law = self.law(sfs)
        return re.sub(r"^(\w)", lambda m: m[1].lower(), law.title) if law else sfs

    def chapter(self, sfs, chapter):
        law = self.law(sfs)
        rows = law and law.chapters.get(chapter.replace(" ", ""))
        if not rows:
            return None
        ident = f"{sfs}#K{chapter.replace(' ', '')}"
        if ident not in self.external:
            text = contents(rows)
            first = next(v for k, v in rows[1:] if k == "p")
            self.external[ident] = [
                f"{rows[0]} · {self.name(sfs)}",
                "kapitlets innehåll, " + law.state,
                text,
                self.href(sfs, first),
            ]
        return ident

    def act(self, sfs):
        law = self.law(sfs)
        if not law or not law.order:
            return None
        ident = sfs + "#"
        if ident not in self.external:
            first = law.order[0]
            found = law.at(first, self.day)
            chapters = [rows[0] for rows in law.chapters.values()]
            text = "1 § " + found[1] if found else ""
            if chapters:
                text += "\n\nKapitel\n" + "\n".join(chapters)
            self.external[ident] = [
                law.title,
                law.state,
                text.strip(),
                self.href(sfs, first),
            ]
        return ident

    def edition(self, code, name):
        """Akten i en viss utgåva."""
        if name not in self.editions:
            self.editions[name] = eurattsakter.Texts(self.cache, {code: name})
        return self.editions[name]

    def between(self, code, first, last):
        return self.texts.between(code, first, last)

    def eu_target(self, code, ref):
        name = eurattsakter.locked(self.place[0], code, *self.place[1:]) if self.place else None
        if name and name != self.texts.current(code):
            # Lagen anger själv vilken lydelse av akten som avses.
            card = self.edition(code, name).card(code, ref)
            if not card:
                self.missing.append(f"{name} {ref}")
                return None
            ident = f"{name}#{ref}"
            state = "ursprunglig lydelse" if card[1] == "lydelse enligt EUT" else "lydelse " + card[1]
            self.external[ident] = [card[0], state + ", som lagen hänvisar till", *card[2:]]
            return ident
        ident = f"{code}#{ref}"
        if ident not in self.external:
            card = self.texts.card(code, ref)
            if not card:
                self.missing.append(f"{code} {ref}")
                return None
            if error := ERRORS.get(ident):
                card = [card[0], f"{card[1]} · {error}", *card[2:]]
            self.external[ident] = card
        return ident

    # ---------- en rad ----------
    def line(self, text, row, own, day, context):
        """[(position, text, [mål])] för de hänvisningar som kan beläggas."""
        out, laws = [], []
        for m in LAW.finditer(text):
            if m["sfs"]:
                sfs = m["sfs"]
                if m["name"].lower() != "lagen":
                    NAMED.setdefault(m["name"].lower(), sfs)
            elif m["bare"]:
                sfs = NAMED[m["bare"]]
            else:
                sfs = laws[-1][2] if laws else context.get("law")
            if not sfs:
                continue
            end = m.end("sfs") if m[0].endswith(" om ") else m.end()
            laws.append((m.start(), end, sfs, bool(m["back"])))
        if laws:
            context["law"] = laws[-1][2]
        for start, end, sfs, back in laws:
            if not back and sfs != own.sfs:
                ident = self.act(sfs)
                if ident:
                    out.append((start, text[start:end], [ident]))
        atoms = [m for m in ATOM.finditer(text)]
        owner = {}
        for i in range(len(atoms) - 1, -1, -1):
            m = atoms[i]
            after = text[m.end() :]
            law = next((x for x in laws if x[0] >= m.end()), None)
            if law and JOIN.fullmatch(text[m.end() : law[0]]):
                owner[i] = law[2]
            elif i + 1 < len(atoms) and i + 1 in owner:
                gap = text[m.end() : atoms[i + 1].start()]
                explicit = m["kap"] or m["kaps"] or not (atoms[i + 1]["kap"] or atoms[i + 1]["kaps"])
                if explicit and CHAIN.fullmatch(gap):
                    owner[i] = owner[i + 1]
            if i not in owner and re.match(r"\s*(?:i\s+)?(?:den\s|lagen om|förordningen|[\w-]+(?:lagen|balken|förordningen)\b)", after):
                owner[i] = None
        # "följande bestämmelser i 4 kap. lagen (1991:980) … :" styr de strecksatser som följer.
        intro = re.search(r"(\d+(?: [a-z])?) kap\.\s+(?=.*:$)", text)
        listed = context.get("list") if re.match(r"[-–]\s", text) else None
        if text.endswith(":"):
            follow = intro and next((x for x in laws if x[0] == intro.end()), None)
            context["list"] = (follow[2], intro[1]) if follow else None
        elif not listed:
            context["list"] = None
        chapter = None
        for i, m in enumerate(atoms):
            if i in owner and owner[i] is None:
                self.missing.append(f"{row['id']}: {text[m.start():m.end() + 40]}")
                continue
            sfs = owner.get(i, own.sfs)
            given = REVIEWED.get((row["id"], m[0].strip()))
            if listed and i not in owner and not m["kap"] and not m["kaps"]:
                sfs, given = listed
            source = own if sfs == own.sfs else self.law(sfs)
            if not source:
                continue
            previous = i and re.fullmatch(
                r"\s*(?:,|och|eller|samt)\s*", text[atoms[i - 1].end() : m.start()]
            ) or i and CHAIN.fullmatch(text[atoms[i - 1].end() : m.start()])
            if m["kaps"]:
                order, ids = list(source.chapters), []
                for part in re.finditer(rf"({SEP})?({NUM})", m["kaps"]):
                    name = part[2].replace(" ", "")
                    span = part[1] and re.fullmatch(r"\s*[-–]\s*", part[1])
                    if span and last in order and name in order:
                        ids += [self.chapter(sfs, x) for x in order[order.index(last) + 1 : order.index(name) + 1]]
                    else:
                        ids.append(None if span else self.chapter(sfs, name))
                    last = name
                chapter = None
            else:
                chap = m["kap"] or given or (chapter if previous and owner.get(i, own.sfs) == owner.get(i - 1, own.sfs) else None)
                chapter = chap
                if not chap and source.chapters and sfs == own.sfs and row["chapter"].startswith("K"):
                    chap = row["chapter"][1:]
                found = spread(m["list"] or m["alone"], source.order, chap)
                if not found and not m["kap"] and sfs != own.sfs:
                    found = spread(m["alone"], source.order, None)
                if not found:
                    self.missing.append(f"{row['id']}: {text[m.start():m.end() + 45]!r} ({sfs})")
                    continue
                if sfs == own.sfs:
                    ids = found
                else:
                    ids = [self.section(sfs, name, day) for name in found]
            if ids and all(ids):
                out.append((m.start(), m[0].rstrip(), ids))
        self.eu_line(text, out, context)
        for (name, phrase), (ident, card) in TRANSITIONS.items():
            if row["id"] == name and phrase in text:
                self.external[ident] = card
                start = text.index(phrase)
                out = [x for x in out if not start <= x[0] < start + len(phrase)]
                out.append((start, phrase, [ident]))
        return out

    def eu_line(self, text, out, context):
        acts = []
        for m in EU.finditer(text):
            if m["bare"]:
                code = EU_NAMED[m["bare"]]
            elif m["back"]:
                # "förordning A, i lydelsen enligt förordning B": samma förordning är A.
                named = [x for x in acts if not AMENDED_BY.search(text[: x[0]])]
                code = named[-1][2] if named else context.get("eu")
            else:
                code = eurattsakter.celex(m["kind"], m["a"], m["b"])
            if not code:
                continue
            acts.append((m.start(), m.end(), code, bool(m["back"])))
            at = m.end()
            while not m["bare"] and not m["back"] and (more := EU_MORE.match(text, at)):
                start = more.start("a")
                acts.append((start, more.end(), eurattsakter.celex(m["kind"], more["a"], more["b"]), False))
                at = more.end()
        for start, end, code, back in acts:
            if not back:
                ident = self.eu_target(code, "")
                if ident:
                    out.append((start, text[start:end], [ident]))
        named = [x for x in acts if not AMENDED_BY.search(text[: x[0]])] or acts
        if named:
            context["eu"] = named[-1][2]
        for m in [*ART.finditer(text), *PARTS.finditer(text)]:
            act = next((x for x in acts if x[0] >= m.end()), None)
            gap = act and text[m.end() : act[0]]
            if not act or not re.fullmatch(
                r"\s*(?:(?:i|av|enligt)\s+)?(?:Europaparlamentets och rådets\s+|rådets\s+)?", gap
            ):
                # "artikel 92a eller 92b", "artiklarna 5-10 … eller 45 i"
                if not gap or not re.match(r"[^.;]*?\bi\s+$", gap) or len(gap) > 60 or "enligt" in gap:
                    self.missing.append(f"EU: {text[m.start():m.end() + 60]!r}")
                    continue
            if m.re is PARTS:
                titles = re.findall(r"[IVX]+", m["tis"] or "")
                if m["tis"] and re.search("[-–]", m["tis"]):
                    roman = eurattsakter.ROMAN
                    titles = roman[roman.index(titles[0]) : roman.index(titles[1]) + 1]
                refs = [
                    "h|prt_" + WORDS[m["prt"]] + (".tis_" + t if t else "") + (".cpt_" + m["cpt"] if m["cpt"] else "")
                    for t in titles or [""]
                ]
                ids = [self.eu_target(act[2], ref) for ref in refs]
                if all(ids):
                    out.append((m.start(), m[0], ids))
                continue
            base = m.start("list")
            items, last = [], None
            for part in re.finditer(rf"({SEP})?({ART_ITEM})", m["list"]):
                span = part[1] and re.fullmatch(r"\s*[-–]\s*", part[1])
                items.append((base + part.start(2), base + part.end(2), part[2], span))
            i = 0
            while i < len(items):
                start, end, label, _ = items[i]
                refs = [label]
                while i + 1 < len(items) and items[i + 1][3]:
                    refs += self.between(act[2], refs[-1], items[i + 1][2])
                    end = items[i + 1][1]
                    i += 1
                # "artikel 26.1 b-e" omfattar alla led mellan b och e.
                letters = re.match(r"[-–]([a-z])(?![\wåäö])", text[end:])
                if letters and re.search(r"\d [a-z]$", refs[-1]):
                    first, final = refs[-1][-1], letters[1]
                    stem = refs[-1][:-1]
                    refs += [stem + chr(n) for n in range(ord(first) + 1, ord(final) + 1)]
                    end += letters.end()
                if start == base:
                    start = m.start()
                ids = [self.eu_target(act[2], ref) for ref in refs]
                if ids and all(ids):
                    out.append((start, text[start:end], ids))
                i += 1


DECISION = re.compile(r"beslut (?:nr )?(?:(\d{1,3})/(\d{4})|(\d{4})/(\d+))/E[GU]\b")


def singles(build, text, own):
    """EU-beslut med nummer och den egna lagen med SFS-nummer."""
    for m in DECISION.finditer(text):
        ident = build.eu_target(f"3{m[2] or m[3]}D{int(m[1] or m[4]):04}", "")
        if ident:
            yield m.start(), m[0], [ident]
    for m in re.finditer(rf"lagen \({own.sfs}\)", text):
        yield m.start(), m[0], own.order[:1]


def load():
    """Läs lagarnas data som läsaren gör."""
    code = (
        "global.window={};const fs=require('fs');"
        "for(const f of process.argv.slice(1))eval(fs.readFileSync(f,'utf8'));"
        "process.stdout.write(JSON.stringify([window.bankrattData,window.bankrattKallor]))"
    )
    # En lag utan arkiv över förarbeten har ingen källfil.
    names = [slug + end for slug in LAWS for end in (".js", ".kallor.js")]
    files = [str(path) for name in names if (path := ROOT / "lagar" / name).exists()]
    code = code.replace("global.window={}", "global.window={bankrattData:{}}")
    return json.loads(subprocess.run(["node", "-e", code, *files], check=True, capture_output=True, text=True).stdout)


def main():
    cli = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    cli.add_argument("--cache", type=Path, required=True)
    cli.add_argument("--day", default="2026-12-24")
    cli.add_argument("--lista", action="store_true", help="skriv ut alla nya länkar för granskning")
    options = cli.parse_args()
    options.cache.mkdir(parents=True, exist_ok=True)
    data, sources = load()
    wanted = {m for law in data.values() for row in law["rows"] for m in re.findall(r"(?:lagen|balken|förordningen|kungörelsen)\s*\((\d{4}:\d+)\)", row["text"])}
    wanted |= set(NAMED.values())
    codes = set(EU_NAMED.values())
    for law in data.values():
        for row in law["rows"]:
            for m in EU.finditer(row["text"]):
                if m["a"]:
                    codes.add(eurattsakter.celex(m["kind"], m["a"], m["b"]))
                    at = m.end()
                    while more := EU_MORE.match(row["text"], at):
                        codes.add(eurattsakter.celex(m["kind"], more["a"], more["b"]))
                        at = more.end()
    texts = eurattsakter.Texts(options.cache, day=options.day)
    with concurrent.futures.ThreadPoolExecutor(8) as pool:
        jobs = [pool.submit(download, sfs, options.cache) for sfs in wanted]
        jobs += [pool.submit(texts.load, code) for code in codes if code]
        for job in jobs:
            job.exception()
    build = Builder(options.cache, options.day, texts)
    result, added, seen = {}, 0, set()
    for slug, law in data.items():
        own = Law.__new__(Law)
        own.sfs = LAWS[slug]
        own.order = list(dict.fromkeys(r["id"] for r in law["rows"] if not r["id"].startswith("T")))
        own.chapters = {k[1:]: 1 for k in law["chapters"] if re.fullmatch(r"K\w+", k)}
        old = sources[slug]["refs"]["matches"] if slug in sources else {}
        matches = {}
        for row in law["rows"]:
            name = row["id"] + ("@" + row["from"] if row.get("from") else "")
            day = max(options.day, row.get("from") or "")
            context, rows = {}, []
            build.place = own.sfs, row["id"], day
            for n, text in enumerate(row["text"].split("\n")):
                taken = [(o, o + len(p)) for i, o, p, _ in old.get(name, []) if i == n]
                for start, phrase, ids in sorted(build.line(text, row, own, day, context) + list(singles(build, text, own)), key=lambda x: (x[0], -len(x[1]))):
                    if any(a < start + len(phrase) and start < b for a, b in taken):
                        continue
                    ids = list(dict.fromkeys(ids))
                    if ids == [row["id"]]:
                        continue
                    taken.append((start, start + len(phrase)))
                    rows.append([n, start, phrase, ids])
                    seen.update(ids)
            if rows:
                matches[name] = rows
                added += len(rows)
        result[slug] = matches
    external = {k: v for k, v in sorted(build.external.items()) if k in seen}
    out = {"matches": result, "external": external}
    (ROOT / "lagar" / "hanvisningar.js").write_text(
        "window.bankrattHanvisningar = " + json.dumps(out, ensure_ascii=False, indent=1) + ";\n",
        encoding="utf-8",
    )
    print(added, "nya länkar,", len(external), "utdrag")
    print("\n".join(dict.fromkeys(build.missing)))
    if options.lista:
        for slug, rows in result.items():
            for name, links in rows.items():
                print(*(f"{slug} {name} {n}:{p} {t!r} {' '.join(ids[:3])} {len(ids)}" for n, p, t, ids in links), sep="\n")


if __name__ == "__main__":
    main()
