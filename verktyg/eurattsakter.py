"""Läs EU-rättsakter i publikationsbyråns HTML och ta fram enskilda bestämmelser."""

import json
import re
import urllib.parse
import urllib.request

from lxml import etree, html

BASE = "https://publications.europa.eu/resource/celex/"
# Konsoliderad utgåva som visas. Övriga akter visas i den publicerade lydelsen.
SOURCE = {
    "32013R0575": "02013R0575-20260626",
    "32013L0036": "02013L0036-20260711",
    "32014L0059": "02014L0059-20260511",
    "32010R1093": "02010R1093-20251231",
    "32012R0648": "02012R0648-20250117",
    "32006L0043": "02006L0043-20260318",
    "32009L0065": "02009L0065-20260416",
    "32015L0849": "02015L0849-20210630",
    "32002L0087": "02002L0087-20240109",
    "32001L0024": "02001L0024-20140702",
}
ROMAN=['','I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV']
WORD={'ETT':'I','EN':'I','FÖRSTA':'I','ONE':'I','TVÅ':'II','ANDRA':'II','TWO':'II','TRE':'III','THREE':'III','FYRA':'IV','FOUR':'IV',
 'FEM':'V','FIVE':'V','SEX':'VI','SIX':'VI','SJU':'VII','SEVEN':'VII','ÅTTA':'VIII','EIGHT':'VIII','NIO':'IX','NINE':'IX','TIO':'X','TEN':'X'}
LEVELS=['prt','tis','cpt','sct','sbs']
HEAD=re.compile(r'^(DEL|PART|AVDELNING|TITLE|KAPITEL|CHAPTER|AVSNITT|SECTION|UNDERAVSNITT|SUB-?SECTION)\s+([IVX]+[A-Z]?|\d+[A-Z]?|[A-ZÅÄÖ]+)\b\.?\s*(.*)$',re.I)
KIND={'DEL':'prt','PART':'prt','AVDELNING':'tis','TITLE':'tis','KAPITEL':'cpt','CHAPTER':'cpt','AVSNITT':'sct','SECTION':'sct','UNDERAVSNITT':'sbs','SUBSECTION':'sbs','SUB-SECTION':'sbs'}

# Utgåvor som inte gick att hämta i den här körningen.
ABSENT = set()

def fetch(celex,cache):
    path=cache/f'{celex}.html'
    if not path.exists():
        req=urllib.request.Request(BASE+celex,headers={'Accept':'application/xhtml+xml, text/html;q=0.8','Accept-Language':'swe','User-Agent':'curl/8.5'})
        with urllib.request.urlopen(req,timeout=50) as r:path.write_bytes(r.read())
    return path

def clean(node):
    text=''.join(node.itertext())
    text=re.sub(r'[►▼◄][A-Z]?\d*','',text)
    return re.sub(r'\s+',' ',text.replace('\u00a0',' ')).strip()

def lines(path):
    """[(djup, klass, text)] i läsordning. En tabellrad med nummer och text blir en rad."""
    raw=path.read_bytes()
    old=not b'xhtml' in raw[:600].lower()
    root=html.fromstring(raw.decode('utf-8')) if old else etree.fromstring(raw,etree.XMLParser(recover=True,huge_tree=True,load_dtd=False,no_network=True))
    out=[]
    def flow(cell,depth,prefix):
        # En cell kan blanda löpande text med stycken och tabeller.
        run=(cell.text or '')
        def flush(prefix,run):
            t=re.sub(r'\s+',' ',re.sub(r'[►▼◄][A-Z]?\d*','',run).replace('\u00a0',' ')).strip()
            if t:out.append((depth,'',(prefix+t).strip()));return ''
            return prefix
        for c in cell:
            if isinstance(c.tag,str):
                if etree.QName(c).localname in('p','div','table','ul','ol'):
                    prefix=flush(prefix,run);run='';prefix=walk(c,depth,prefix)
                else:run+=''.join(c.itertext())
            run+=(c.tail or '')
        return flush(prefix,run)
    def walk(el,depth,prefix):
        if not isinstance(el.tag,str):return prefix
        tag=etree.QName(el).localname;cls=el.get('class') or ''
        if tag in('head','script','style','hr','img') or 'modref' in cls or 'arrow' in cls or 'disclaimer' in cls or 'reference' in cls:return prefix
        if tag=='span' and 'no-parag' in cls:return prefix+clean(el)+' '
        if tag=='tr':
            cells=[c for c in el if isinstance(c.tag,str) and etree.QName(c).localname in('td','th')]
            while len(cells)>2 and not clean(cells[0]):cells=cells[1:]
            if len(cells)==2 and len(clean(cells[0]))<=9:
                lead=clean(cells[0]);flow(cells[1],depth+1,prefix+(lead+' ' if lead else ''))
                return ''
            row=' | '.join(t for t in map(clean,cells) if t)
            if len(cells)>1:
                if row:out.append((depth+1,'row',prefix+row))
                return ''
        if tag in('p','h1','h2','h3','h4','li'):
            text=clean(el)
            if text:out.append((depth,cls,(prefix+text).strip()));return ''
            return prefix
        deeper=depth+(1 if tag=='div' and 'margin-left' in (el.get('style') or '') or 'grid-container' in cls else 0)
        if 'grid-list-column-1' in cls:return prefix+clean(el)+' '
        block=[c for c in el if isinstance(c.tag,str)]
        inline=(el.text or '').strip() or any((c.tail or '').strip() for c in block)
        if tag=='div' and inline:
            text=clean(el)
            if text:out.append((deeper,cls,(prefix+text).strip()));return ''
        for c in block:prefix=walk(c,deeper,prefix)
        return prefix
    if old:
        for p in root.iter('p'):
            if clean(p):out.append((0,'',clean(p)))
        return out
    walk(root,0,'')
    return out

def segment(rows):
    # Äldre akter saknar klasser i publikationsbyråns HTML.
    if not any('ti-art' in c or 'title-article' in c for _,c,_ in rows):
        plain=rows;rows=[]
        for d,c,t in plain:
            m=re.fullmatch(r'((?:Artikel|Article)\s+\d+\s?[a-z]?)\.?(?:\s+([A-ZÅÄÖ][^.;:]{2,110}))?',t)
            if m:
                rows.append((d,'ti-art',m[1]))
                if m[2]:rows.append((d,'sti-art',m[2]))
            else:rows.append((d,'doc-ti' if re.fullmatch(r'(?:BILAGA|ANNEX)(?:\s+[IVX]+)?',t) else c,t))
    """Dela akten i titel, skäl, artiklar, bilagor och rubriker."""
    units={};titles=[];path={};heads=[];cur=None;title=[];annex=False
    for depth,cls,text in rows:
        text=re.sub(r'^DEL SJU A\b','DEL VIIA',text)
        art=re.fullmatch(r'(?:Artikel|Article)\s+(\d+\s?[a-z]{0,2})',text)
        if art and ('ti-art' in cls or 'title-article' in cls):
            cur=art[1].replace(' ','')
            if annex or cur in units:cur=None;continue
            units[cur]=[];heads.append((dict(path),cur));continue
        ann=re.fullmatch(r'(?:BILAGA|ANNEX)(?:[.\s]+([IVX]+|\d+))?',text,re.I)
        if ann and re.search(r'doc-ti|title-annex|title-doc|ti-annex',cls):
            nr=ann[1] or '0';cur='b'+(ROMAN[int(nr)] if nr.isdigit() and int(nr)<len(ROMAN) else nr);annex=True
            if cur in units:cur=None;continue
            units[cur]=[];continue
        h=HEAD.match(text)
        if h and not annex and re.search(r'ti-section|title-division|ti-grseq|title-gr',cls):
            key=h[1].upper().replace('SUB SECTION','SUB-SECTION');k=KIND[key];n=h[2].upper();n=WORD.get(n,n)
            for lower in LEVELS[LEVELS.index(k):]:path.pop(lower,None)
            path[k]=n;titles.append((dict(path),[text]));cur=None;continue
        if cur is None:
            if titles and not annex and re.search(r'ti-section|title-division|ti-grseq|title-gr',cls):titles[-1][1].append(text)
            elif all(k[0]=='s' for k in units):
                if re.search(r'doc-ti|title-doc',cls):title.append(text)
                s=re.match(r'\((\d+)\)\s*(.+)',text)
                if s:units.setdefault('s'+s[1],[]).append([0,text])
            continue
        units[cur].append([-1 if re.search(r'sti-art|stitle|title-gr|ti-grseq|ti-section',cls) else depth,text])
    title=list(dict.fromkeys(title))
    return ' '.join(title),units,titles,heads

def number(v):
    m=re.fullmatch(r'([IVX]+|\d+)([A-Z]?)',str(v).upper())
    if not m:return str(v).upper()
    return (ROMAN[int(m[1])] if m[1].isdigit() and int(m[1])<len(ROMAN) else m[1])+m[2]

def heading(key,titles,heads,units,word):
    want={k:number(v) for k,v in (x.split('_',1) for x in key[2:].split('.'))}
    fit=[(p,t) for p,t in titles if all(number(p.get(k,''))==v for k,v in want.items()) and not any(k in p for k in LEVELS[max(LEVELS.index(k) for k in want)+1:])]
    if len(fit)!=1:return None
    p,t=fit[0];body=[[0,'. '.join(t)]]
    for q,art in heads:
        if all(q.get(k)==v for k,v in p.items()):
            first=units.get(art) or [[0,'']]
            body.append([1,word+' '+art+(' · '+first[0][1] if first[0][0]==-1 else '')])
    return body


def celex(kind, a, b):
    """Celexnummer ur slag av akt och de två talen i beteckningen."""
    regulation = kind.lower().startswith("förord")
    if len(a) == 4 and 1950 < int(a) < 2100 and (int(a) >= 2015 or not regulation):
        year, number = a, b
    elif len(b) == 4:
        number, year = a, b
    elif len(a) == 2 and not regulation:
        year, number = "19" + a, b
    else:
        return None
    return f"3{year}{'R' if regulation else 'L'}{number.zfill(4)}"


def readable(rows):
    return "\n".join(text for _, text in rows)


EDITIONS = """PREFIX cdm: <http://publications.europa.eu/ontology/cdm#>
SELECT DISTINCT ?c WHERE {
  ?a cdm:resource_legal_id_celex "%s"^^<http://www.w3.org/2001/XMLSchema#string> .
  ?w cdm:act_consolidated_consolidates_resource_legal ?a .
  ?w cdm:resource_legal_id_celex ?c
} ORDER BY ?c"""


def editions(code, cache):
    """Publikationsbyråns konsoliderade utgåvor av en akt, äldst först."""
    path = cache / f"{code}.utgavor.json"
    if not path.exists():
        query = urllib.parse.urlencode({"query": EDITIONS % code, "format": "application/sparql-results+json"})
        request = urllib.request.Request(
            "https://publications.europa.eu/webapi/rdf/sparql?" + query, headers={"User-Agent": "curl/8.5"}
        )
        with urllib.request.urlopen(request, timeout=60) as reply:
            rows = json.load(reply)["results"]["bindings"]
        names = [row["c"]["value"] for row in rows]
        path.write_text(json.dumps([x for x in names if x.startswith("0" + code[1:] + "-")]), "utf-8")
    return json.loads(path.read_text("utf-8"))


class Texts:
    def __init__(self, cache, source=None):
        """source anger vilken utgåva som visas av en akt, om den inte är den i SOURCE."""
        self.cache, self.acts = cache, {}
        self.source = SOURCE if source is None else source

    def load(self, code):
        if code not in self.acts:
            source = self.source.get(code, code)
            if source in ABSENT:
                raise OSError(source)
            try:
                path = fetch(source, self.cache)
            except OSError:
                ABSENT.add(source)
                raise
            title, units, titles, heads = segment(lines(path))
            if not title:
                meta = re.search(r'<meta name="DC.description" content="([^"]*)', path.read_text("utf-8", "replace"))
                title = html.fromstring("<p>" + meta[1] + "</p>").text_content().strip() if meta else ""
            self.acts[code] = title, units, titles, heads
        return self.acts[code]

    def state(self, code):
        source = self.source.get(code, code)
        if source[0] == "0":
            return f"{source[-8:-4]}-{source[-4:-2]}-{source[-2:]}"
        return "lydelse enligt EUT"

    def short(self, code):
        year, kind, number = code[1:5], code[5], str(int(code[6:]))
        if kind == "R":
            if int(year) >= 2015:
                return f"förordning (EU) {year}/{number}"
            return f"förordning ({'EU' if int(year) > 2009 else 'EG'}) nr {number}/{year}"
        if int(year) >= 2015:
            return f"direktiv (EU) {year}/{number}"
        year = year[2:] if int(year) < 1999 else year
        return f"direktiv {year}/{number}/{'EU' if int(code[1:5]) > 2009 else 'EG' if int(code[1:5]) > 1993 else 'EEG'}"

    def between(self, code, first, last):
        """Bestämmelserna efter first till och med last."""
        a, b = first.split("."), last.split(".")
        try:
            units = self.load(code)[1]
        except OSError:
            return [last]
        if len(a) == len(b) == 1:
            order = [u for u in units if u[0].isdigit()]
            if a[0] in order and b[0] in order:
                return order[order.index(a[0]) + 1 : order.index(b[0]) + 1]
        elif a[:-1] == b[:-1] and a[-1].isdigit() and b[-1].isdigit():
            return [".".join([*a[:-1], str(n)]) for n in range(int(a[-1]) + 1, int(b[-1]) + 1)]
        return [last]

    def amendment(self, code, article, point):
        """En numrerad ändringspunkt i en ändringsakt, där citerade artiklar bryter upp indelningen."""
        if not article.isdigit() or not point.isdigit():
            return None
        rows = lines(fetch(self.source.get(code, code), self.cache))
        at, wanted, out = 0, 1, []
        while at < len(rows) and not (wanted > int(article)):
            if re.fullmatch(rf"Artikel {wanted}", rows[at][2]) and re.search("ti-art|title-article", rows[at][1]):
                wanted += 1
            at += 1
        number = 1
        for depth, cls, text in rows[at:]:
            if text == f"Artikel {wanted}" and re.search("ti-art|title-article", cls):
                break
            if re.match(rf"{number}\. (?:I |Artik|Följande|Punkt|Bilag|Rubrik|Kapitel|Avdelning)", text):
                number += 1
            if number - 1 == int(point):
                out.append([depth, text])
        return out or None

    def card(self, code, ref):
        """[beteckning, lydelse, text, länk] eller None när målet inte finns."""
        try:
            title, units, titles, heads = self.load(code)
        except OSError:
            return None
        source = self.source.get(code, code)
        url = "https://eur-lex.europa.eu/legal-content/SV/TXT/?uri=CELEX:" + source
        reader = {"32013R0575": "crr", "32013L0036": "dcrd"}.get(code) if source == SOURCE.get(code) else None
        if not ref:
            text = opening(readable(units.get("1", [])))
            if not title:
                return None
            if reader:
                url = f"crr-rts-lasare/#{reader}-1"
            return [title, self.state(code), "Artikel 1\n" + text if text else title, url]
        if ref.startswith("h|"):
            body = heading(ref, titles, heads, units, "Artikel")
            if not body:
                return None
            if reader:
                url = f"crr-rts-lasare/#{reader}-h-" + ref[2:]
            return [f"{body[0][1]} · {self.short(code)}", self.state(code), readable(body[1:]), url]
        part = re.fullmatch(r"b([IVX]*) ([A-Z])", ref)
        if part:
            body = annex(units.get("b" + part[1], []), part[2])
            name = f"Bilaga {part[1]}".strip()
            return body and [f"{name}, avsnitt {part[2]}, till {self.short(code)}", self.state(code), "\n".join(body), url]
        whole = re.fullmatch(r"s(\d+)|b([IVX]+|0)", ref)
        if whole:
            # Skäl N eller en hel bilaga.
            if ref not in units:
                return None
            name = f"Skäl {whole[1]}" if whole[1] else f"Bilaga {whole[2]}".replace(" 0", "")
            return [f"{name} {'i' if whole[1] else 'till'} {self.short(code)}", self.state(code), opening(readable(units[ref]), 6000), url]
        parts = re.match(r"(\d+[a-z]*)((?:\.\d+[a-z]?)*)(?: (\w+) stycket)?(?: (?:led(?:en)? )?([a-z]{1,2}))?$", ref)
        if not parts or parts[1] not in units:
            return None
        rows, path = units[parts[1]], [p for p in parts[2].split(".") if p]
        for level in path:
            rows = cut(rows, level) or level == path[0] and self.amendment(code, parts[1], level)
            if not rows:
                return None
        if parts[4]:
            rows = cut(rows, parts[4]) or None
            if not rows:
                return None
        if reader:
            # Definitionerna skrivs "artikel 4.51" men står i artikelns första punkt.
            if parts[1] == {"crr": "4", "dcrd": "3"}[reader] and path and int(re.match(r"\d+", path[0])[0]) > 2:
                path = ["1", *path]
            url = f"crr-rts-lasare/#{reader}-" + "-".join([parts[1], *path])
        return [f"Artikel {ref} i {self.short(code)}", self.state(code), readable(rows), url]


def annex(rows, section):
    """Raderna i ett avsnitt av en bilaga, eller None."""
    heads = [(i, m[1].upper()) for i, (_, t) in enumerate(rows) if (m := re.fullmatch(r"(?i)avsnitt ([A-Z])", t.strip()))]
    start = next((i for i, x in heads if x == section), None)
    if start is None:
        return None
    end = next((i for i, _ in heads if i > start), len(rows))
    return [t for _, t in rows[start + 1 : end]]


def opening(text, limit=2500):
    """Början av en lång artikel, avkortad vid ett radslut och tydligt markerad."""
    if len(text) <= limit:
        return text
    return text[: text.rindex("\n", 0, limit)] + "\n[…]"


def cut(rows, mark):
    """Punkten eller ledet med en viss beteckning, med underliggande nivåer."""
    start = next((i for i, (_, t) in enumerate(rows) if re.match(rf"\(?{mark}[.)]\s", t)), None)
    if start is None:
        return None
    depth, first = rows[start]
    style = re.match(r"\(?\w+([.)])", first)[1]
    out = [rows[start]]
    for d, t in rows[start + 1 :]:
        m = re.match(r"\(?(\w{1,4})([.)])\s", t)
        if d <= depth and (d < depth or m and m[2] == style and m[1].isdigit() == mark[0].isdigit()):
            break
        out.append([d, t])
    return out
