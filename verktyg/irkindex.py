"""Läs sökmålen direkt ur IRK-läsaren. Ersätter de tidigare filerna index-ÅÅÅÅMMDD.json.

Läsaren öppnas i en webbläsare. Varje mål får den beteckning som läsaren själv
använder i citat, till exempel "artikel 178.1 b i förordning (EU) nr 575/2013",
förkortad till "CRR 178.1 b". Används av moduler.py och tester/sokindex.py.
"""

import re

__version__ = "2026.12.25"

READER = "crr-rts-lasare"
# Den lydelse som de andra CRR-lydelserna sparas som skillnader mot.
BASE = "20260626"
READY = '() => window.__rl && !document.querySelector("#loading")'
# ECB:s vägledning och fyra senare tillagda källor slås upp i moduluppslag.js.
NAMES = {
    "crr": "CRR",
    "d529": "529/2014",
    "d439": "2022/439",
    "dcrd": "CRD",
    "gdod": "EBA/GL/2016/07",
    "d930": "2021/930",
    "d171": "2018/171",
    "gpd": "EBA/GL/2017/16",
    "gdt": "EBA/GL/2019/03",
    "hval": "EBA/REP/2023/29",
}
# Alla mål i vald CRR-lydelse. Rubriker och fotnoter är inte egna sökmål.
TARGETS = """async ([version, documents]) => {
  await __rl.setVersion(version);
  const found = [];
  for (const e of document.querySelectorAll('#content [id]')) {
    const edition = e.closest('[data-vn]')?.dataset.vn.split(' ');
    if (edition && !edition.includes(version)) continue;
    if (e.matches('a.fnr, a.fnb, h2.hd, .notes, .notes *') || e.id.includes('-fn-')) continue;
    if (documents.includes(e.id.split('-')[0])) found.push([e.id, __rl.formalRef(e.id)]);
  }
  return found;
}"""
ACT = re.compile(
    r" (?:i|till) (?=(?:genomförande|delegerad |)förordning|direktiv|EBA:s)"
)


def label(key, name):
    document = NAMES[key.split("-")[0]]
    if key.endswith("-top"):
        return document
    # Läsaren går från punkten till rättsakten. Sökningen går åt andra hållet.
    point = re.sub(r"^punkt (.+) i (bilaga .+)$", r"\2 punkt \1", ACT.split(name)[0])
    point = re.sub(r"^(?:artikel|punkt) |(?<=\d) led", "", point, flags=re.I)
    return f"{document} {point}"


def open_reader(page, root):
    page.goto(f"{root}{READER}/?portal=bankratt#crr-top", timeout=90000)
    page.wait_for_function(READY, timeout=90000)
    page.evaluate("() => __rl.ensureEN()")


def read(page, version, documents=tuple(NAMES)):
    """Mål och beteckningar i vald CRR-lydelse, i läsarens ordning."""
    rows = page.evaluate(TARGETS, [version, list(documents)])
    found = {key: label(key, name) for key, name in rows}
    if len(found) != len(rows):
        raise ValueError(f"Samma adress används för flera mål, CRR {version}")
    return found


def editions(page):
    """CRR-lydelserna i läsarens datumväljare utom den som är utgångspunkt."""
    days = page.evaluate(
        "() => [...document.querySelectorAll('#ver option')].map(e => e.value)"
    )
    if BASE not in days:
        raise ValueError(f"CRR-lydelsen {BASE} saknas i läsaren")
    return sorted(day for day in days if day != BASE)


def difference(base, current):
    """Borttagna mål och mål som är nya eller har fått en annan beteckning."""
    return [
        sorted(set(base) - set(current)),
        {key: name for key, name in current.items() if base.get(key) != name},
    ]


def collect(page, root):
    """Alla mål i utgångsläget och skillnaderna i de andra CRR-lydelserna."""
    open_reader(page, root)
    index = read(page, BASE)
    crr = {key: name for key, name in index.items() if key.startswith("crr-")}
    changes = {day: difference(crr, read(page, day, ["crr"])) for day in editions(page)}
    return index, changes
