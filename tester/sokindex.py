"""Jämför sökindexet och portalens länkar med läsarnas nuvarande innehåll.

Kör från projektroten: python tester/sokindex.py
Läsarnas kodförråd ska ligga bredvid portalens. Ange annars mappen med --lasare.
"""

import argparse
from collections import defaultdict
import functools
import json
from pathlib import Path
import re
import sys
import threading

from playwright.sync_api import sync_playwright

from lagar import Handler, TestServer

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "verktyg"))

import irkindex  # noqa: E402
import moduler  # noqa: E402

__version__ = "2026.12.23"

IRK, OUP, LAW = irkindex.READER, "oup-lasare", "tillsynslagen-lasare"

# Uppslag som byggs i moduluppslag.js och därför saknas i moduler.js.
DIRECT = """() => {
  const root = {irk:'irk', crr:'irk', oup:'oup', law:'law'}, found = [];
  const ask = q => {
    const rows = window.bankrattModuluppslag(q, root) || [];
    found.push([q, rows.map(row => row[2].split('#')[1])]);
  };
  for (const [act, units, recitals, annexes] of [
    ['2021/598',7,12,['I','II','III','IV']], ['183/2014',7,15,[]],
    ['2016/100',14,16,[]], ['EBA/GL/2020/05',47,0,[]]
  ]) {
    ask(act);
    for (let n=1; n<=units; n++) ask(act + ' ' + n);
    for (let n=1; n<=recitals; n++) ask(act + ' skäl ' + n);
    for (const n of annexes) ask(act + ' bilaga ' + n);
  }
  const chapters = {förord:9, principer:101, kreditrisk:335,
    'marknadsrisk crr2':191, 'marknadsrisk crr3':184, motpartskreditrisk:125};
  for (const [name, last] of Object.entries(chapters)) {
    for (let n=1; n<=last; n++) {
      if (name !== 'kreditrisk' || n < 312 || n > 324) ask('ECB ' + name + ' ' + n);
    }
  }
  for (let n=1; n<=374; n++) ask('ECB sida ' + n);
  for (const led of ['a', 'led a', 'punkt a']) ask('EBA/REP/2023/29 Focus box 6 ' + led);
  return found;
}"""


class Report:
    def __init__(self):
        self.faults = []

    def sets(self, name, index, reader):
        """Samma mål ska finnas i indexet och i läsaren."""
        index, reader = set(index), set(reader)
        for text, keys in (
            ("finns i indexet men inte i läsaren", index - reader),
            ("finns i läsaren men inte i indexet", reader - index),
        ):
            if keys:
                shown = ", ".join(sorted(keys)[:12])
                self.faults.append(f"{name}: {len(keys)} mål {text}: {shown}")

    def equal(self, name, index, reader):
        """Samma mål och samma uppgifter om varje mål."""
        self.sets(name, index, reader)
        if changed := [k for k in index if k in reader and index[k] != reader[k]]:
            key = changed[0]
            self.faults.append(
                f"{name}: {len(changed)} mål har ändrats, först {key}. "
                f"Index: {index[key]!r}. Läsaren: {reader[key]!r}"
            )

    def missing(self, name, keys):
        if keys:
            shown = ", ".join(map(str, keys[:12]))
            self.faults.append(f"{name}: {len(keys)} mål saknas i läsaren: {shown}")


def links():
    """Portalens fasta länkar till läsarna, även de som portal.js bygger."""
    found = defaultdict(set)
    files = [*ROOT.glob("*.html"), *ROOT.glob("*.js"), *(ROOT / "lagar").glob("*.js")]
    address = re.compile(
        r"https://intenze1337\.github\.io/(" + "|".join((IRK, OUP, LAW)) + r")/"
        r"(?:\?[^#\"'\s\\]*)?#([^\"'\s<\\]+)([\"'<\\]|\s)"
    )
    for path in files:
        for reader, key, end in address.findall(path.read_text("utf8")):
            # En adress som slutar med bindestreck fylls på av skriptet.
            if not key.endswith("-"):
                found[reader].add(key)
    names = {"irk": IRK, "crr": IRK, "oup": OUP, "law": LAW}
    code = (ROOT / "portal.js").read_text("utf8")
    for name, key in re.findall(r"\[[^\[\]]*\b(irk|crr|oup|law) \+ '#([^']+)'", code):
        found[names[name]].add(key)
    return found


def book(found, prefix):
    return {key for key in found if key.startswith(prefix)}


def check_irk(page, root, index, fixed, report):
    found, changes = irkindex.collect(page, root)
    current = {k: v for k, v in index["irk"].items() if not k.startswith("crd2027-")}
    report.equal("IRK", current, found)
    report.sets("CRR-lydelser", index["crr"], changes)
    for version in index["crr"].keys() & changes.keys():
        for text, old, new in zip(
            ("borttagna mål", "ändrade mål"), index["crr"][version], changes[version]
        ):
            compare = report.equal if isinstance(old, dict) else report.sets
            compare(f"CRR {version}, {text}", old, new)

    page.evaluate("version => __rl.setVersion(version)", irkindex.BASE)
    present = set(
        page.evaluate("() => [...document.querySelectorAll('[id]')].map(e => e.id)")
    )
    chapters = page.evaluate("() => irkBook.sections().map(s => s.route)")
    keys = fixed[IRK] - {"start"}
    report.missing("Länkar till IRK", sorted(keys - present - set(chapters)))
    report.sets("Läroboken om IRK", book(keys, "larobok-"), chapters)
    return present


def check_direct(page, root, present, report):
    page.goto(root + ROOT.name + "/")
    page.wait_for_function("() => window.bankrattModuluppslag")
    found = page.evaluate(DIRECT)
    report.missing(
        "Direkta uppslag",
        [q for q, keys in found if not keys or not present.issuperset(keys)],
    )
    return len(found)


def check_oup(page, root, index, fixed, report):
    page.goto(root + OUP + "/#larobok-oup-1-start", timeout=90000)
    options = page.locator("#oup-book option")
    options.first.wait_for(state="attached", timeout=90000)
    chapters = options.evaluate_all("rows => rows.map(e => e.value)")
    keys = fixed[OUP]
    known = set(index["oup"]) | set(chapters) | {"eba-gl-2026-06"}
    report.missing("Länkar till ÖUP", sorted(keys - known))
    report.sets("Läroboken om ÖUP", book(keys, "larobok-"), chapters)


def check_law(page, root, index, fixed, report):
    missing = []
    for key in sorted(fixed[LAW]):
        if key.startswith("K"):
            if key.partition("~")[0] not in index["law"]:
                missing.append(key)
            continue
        # Översikterna ska öppnas i läsaren. En okänd adress ger startvyn.
        page.goto("about:blank")
        page.goto(root + LAW + "/#" + key)
        name, _, choice = key.partition("/")
        page.wait_for_function("() => document.readyState === 'complete'")
        opened = page.evaluate(
            """([name, choice]) => {
              const e = document.getElementById(choice ? 'parallel-law' : name);
              return !!e && e.getClientRects().length > 0 &&
                (!choice || e.value === choice);
            }""",
            [name, choice],
        )
        if not opened:
            missing.append(key)
    report.missing("Länkar till tillsynslagen", missing)


def main(folder, engine):
    code = (ROOT / "lagar/moduler.js").read_text("utf8")
    index = json.loads(code.partition(" = ")[2].strip().removesuffix(";"))
    report, fixed = Report(), links()

    points, law, levels = moduler.readers(
        folder / OUP / "index.html", folder / LAW / "data.js"
    )
    report.equal("ÖUP", index["oup"], points)
    report.sets("Tillsynslagen", index["law"], law)
    report.equal("Tillsynslagens nivåer", index["units"], levels)
    crd = folder / IRK / "data/crd-2027-01-11.json"
    found, same = moduler.crd_changes(crd, index["irk"])
    changed = {k: v for k, v in index["irk"].items() if k.startswith("crd2027-")}
    report.equal("CRD 2027-01-11", changed, found)
    report.sets("Oförändrade artiklar i CRD", index["same"], same)
    pages = moduler.pdf_pages(crd.with_name("eba-sidor.json"))
    report.equal("PDF-sidor", index["pdf"], pages)

    # Servern visar läsarna och portalen som på GitHub Pages.
    server = TestServer(
        ("127.0.0.1", 0), functools.partial(Handler, directory=str(folder))
    )
    threading.Thread(target=server.serve_forever, daemon=True).start()
    root = f"http://127.0.0.1:{server.server_port}/"
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=engine)
        page = browser.new_page()
        present = check_irk(page, root, index, fixed, report)
        direct = check_direct(page, root, present, report)
        check_oup(page, root, index, fixed, report)
        check_law(page, root, index, fixed, report)
        browser.close()
    server.shutdown()

    for fault in report.faults:
        print("FEL", fault)
    if report.faults:
        print("Bygg om indexet enligt dokument/sokindex.md eller rätta länken.")
        return 1
    print(
        f"Sökindex OK. IRK {len(index['irk'])}, ÖUP {len(points)}, "
        f"tillsynslagen {len(law)}, direkta uppslag {direct}, "
        f"fasta länkar {sum(map(len, fixed.values()))}"
    )
    return 0


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument(
        "--lasare", type=Path, default=ROOT.parent, help="Mapp med kodförråden"
    )
    cli.add_argument(
        "--motor", default="chromium", choices=("chromium", "chrome"), help="Webbläsare"
    )
    args = cli.parse_args()
    sys.exit(main(args.lasare.resolve(), args.motor))
