"""Prova källbevakningen mot kända och påhittade källändringar. Kräver inget nät."""

from contextlib import redirect_stderr, redirect_stdout
import io
import json
from pathlib import Path
import re
import sys
import unittest

import requests
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "verktyg"))

import bevaka  # noqa: E402
import foreskrifter  # noqa: E402
import underlag  # noqa: E402

__version__ = "2026.12.25"


def load(slug):
    code = (ROOT / "lagar" / (slug + ".js")).read_text(encoding="utf-8")
    return json.loads(code.split(" = ", 1)[1].strip().removesuffix(";"))


def source(data, day=""):
    """Bygg källans text. Ändringar till och med day är införda i lagtexten."""
    parts = []
    for key, title in data["chapters"].items():
        parts.append("" if key == "lag" else title)
        for row in (r for r in data["rows"] if r["chapter"] == key):
            rubric, text, notice = row.get("headings", []), row["text"], ""
            if day and row.get("from", "9999") > day or row.get("until", "9999") > day:
                notice = row.get("notice", "")
            if row.get("until", "9999") <= day:
                if rubric and rubric[0].startswith("/Rubriken upphör"):
                    rubric = rubric[2:]
                parts.extend(rubric)
                if "repeal" in row:
                    text = f"Har upphävts genom lag ({row['repeal']})."
                    parts.append(f"{row['number']} {text}")
                continue
            parts.extend([*rubric, f"{row['number']} {notice} {text}"])
    return "\n\n".join(parts)


class LawText(unittest.TestCase):
    def setUp(self):
        self.data = load("lbf")

    def check(self, text, day):
        return bevaka.compare_text(text, self.data, day)

    def test_unchanged(self):
        for slug in ("lbf", "fl"):
            data = load(slug)
            self.assertIsNone(bevaka.compare_text(source(data), data, "2026-12-23"))

    def test_known_change_may_be_consolidated_on_the_day_or_later(self):
        for day in ("2027-01-01", "2027-01-11", "2030-01-10"):
            text = source(self.data, day)
            self.assertNotEqual(text, source(self.data))
            self.assertIsNone(self.check(text, day))
            # Källan kan ligga efter. Portalens lydelse är ändå rätt.
            self.assertIsNone(self.check(source(self.data), day))

    def test_known_change_is_not_accepted_early(self):
        for day, before, place in (
            ("2027-01-01", "2026-12-31", "12 kap. 8 d §"),
            ("2027-01-11", "2027-01-10", "1 kap. 2 §"),
        ):
            self.assertIn(place, self.check(source(self.data, day), before))

    def test_changed_word(self):
        old = "Revisorsinspektionen om hindret"
        text = source(self.data)
        self.assertEqual(text.count(old), 1)
        fault = self.check(
            text.replace(old, "Revisorsnämnden om hindret"), "2026-12-23"
        )
        self.assertIn("12 kap. 8 d §", fault)

    def test_wrong_text_after_effective_date(self):
        text = source(self.data, "2027-01-01")
        new = "Myndigheten för redovisning och revision om hindret"
        self.assertEqual(text.count(new), 1)
        self.assertIn(
            "8 d §", self.check(text.replace(new, "Någon annan"), "2027-01-02")
        )

    def test_added_and_removed_text(self):
        text = source(self.data)
        first = self.data["rows"][0]["text"]
        added = text.replace(first, first + "\n\nEtt nytt stycke.", 1)
        self.assertIn("Ett nytt stycke.", self.check(added, "2026-12-23"))
        self.assertIsNotNone(self.check(text.replace(first, "", 1), "2026-12-23"))
        self.assertIn("Ny text", self.check(text + " Slutord.", "2026-12-23"))
        self.assertIsNotNone(self.check(text[:5000], "2026-12-23"))

    def test_register_and_version(self):
        known = self.data["records"]
        self.assertEqual(bevaka.compare_register(dict(known), known), [])
        new = dict(known, **{"2027:5": {}})
        self.assertIn("2027:5", bevaka.compare_register(new, known)[0])
        changed = dict(known, **{"2026:2211": dict(known["2026:2211"], start="x")})
        self.assertIn("2026:2211", bevaka.compare_register(changed, known)[0])
        doc = BeautifulSoup("<p>Ändrad: t.o.m. SFS 2027:5</p>", "html.parser")
        self.assertIsNone(bevaka.compare_version(doc, "2027:5"))
        self.assertIn("SFS 2027:5", bevaka.compare_version(doc, "2026:2211"))


class PortalLinks(unittest.TestCase):
    def test_undated_links_never_lead_to_repealed_law(self):
        """Odaterade länkar öppnar dagens lydelse. Den måste finnas alla kända dagar."""
        found = 0
        for path in [ROOT / "index.html", *ROOT.glob("*.js")]:
            code = path.read_text(encoding="utf-8")
            links = re.findall(r"lagar\.html#(lbf|fl)/(K?\w*P\d+[a-z]?)(?![\w@])", code)
            links += [
                (slug, (f"K{chapter}" if chapter else "") + "P" + number)
                for slug, chapter, number in re.findall(
                    r"'(lbf|fl):(?:(\d+[a-z]?):)?(\d+[a-z]?)'", code
                )
            ]
            for slug, key in links:
                rows = [row for row in load(slug)["rows"] if row["id"] == key]
                days = {row.get("from", "") for row in rows}
                days |= {row["until"] for row in rows if "until" in row}
                self.assertTrue(rows, (path.name, key))
                for day in days:
                    active = [
                        row
                        for row in rows
                        if row.get("from", "") <= day < row.get("until", "9999")
                        and not row.get("status")
                    ]
                    self.assertTrue(active, (path.name, key, day))
                found += 1
        self.assertGreater(found, 40)


class Regulations(unittest.TestCase):
    def setUp(self):
        code = foreskrifter.OUT.read_text(encoding="utf-8")
        self.rows = json.loads(
            code.removeprefix(foreskrifter.PREFIX).removesuffix(";\n")
        )["rows"]

    def test_known_effective_date(self):
        self.assertEqual(foreskrifter.compare(self.rows, "2026-12-31"), [])
        rows = {row["id"]: row for row in self.rows}
        rows["2026:38"]["status"], rows["2008:25"]["status"] = "active", "repealed"
        self.assertEqual(foreskrifter.compare(self.rows, "2027-01-01"), [])
        self.assertEqual(len(foreskrifter.compare(self.rows, "2026-12-31")), 2)

    def test_new_missing_and_changed(self):
        row = dict(self.rows.pop(), id="2027:1", title="Ny föreskrift")
        self.rows.append(row)
        self.rows[0]["title"] += " (ändrad)"
        text = "\n".join(foreskrifter.compare(self.rows, "2026-12-23"))
        self.assertRegex(text, r"Ny post hos FI: \w+ 2027:1, Ny föreskrift")
        self.assertIn("Posten saknas hos FI", text)
        self.assertRegex(text, r"title: portalen har .+\(ändrad\)")


class Runner(unittest.TestCase):
    def run_checks(self, checks):
        pauses, log = [], io.StringIO()
        with redirect_stdout(log), redirect_stderr(log):
            result = bevaka.run(
                checks, "2026-12-23", waits=(0, 1, 2), pause=pauses.append
            )
            code = bevaka.report(result, "2026-12-23")
        return result, code, pauses, log.getvalue()

    def test_temporary_fault_recovers(self):
        calls = []

        def flaky(day, fetch):
            calls.append(day)
            if len(calls) < 3:
                raise requests.exceptions.ConnectionError("ur funktion")
            return []

        result, code, pauses, _ = self.run_checks({"A": flaky, "B": lambda *_: []})
        self.assertEqual((result, code, pauses), ({"A": [], "B": []}, 0, [1, 2]))

    def test_faults_do_not_hide_each_other(self):
        def down(day, fetch):
            raise requests.exceptions.Timeout("svarar inte")

        def odd(day, fetch):
            raise ValueError("ny sidmall")

        checks = {"A": down, "B": odd, "C": lambda *_: ["Ny SFS"], "D": lambda *_: []}
        result, code, _, log = self.run_checks(checks)
        self.assertEqual(code, 1)
        self.assertEqual(result["C"], ["Ny SFS"])
        for text in ("svarar inte", "ny sidmall", "Ny SFS", "**D**: stämmer"):
            self.assertIn(text, log)

    def test_every_law_is_watched(self):
        register = (ROOT / "lagar/register.js").read_text(encoding="utf-8")
        names = re.findall(r'^  "name": "(.+)"', register, re.M)
        self.assertGreaterEqual(len(names), 2)
        others = {"FFFS, Bank och kredit", *underlag.checks()}
        self.assertEqual({*names, *others}, set(bevaka.configured()))


class Sources(unittest.TestCase):
    """Källor bakom böcker och översikter."""

    known = {"version": "2026:1", "texts": ["Boken, buffert"]}

    def page(self, text="1 kap. Buffertar 1 § Riksbanken beslutar.", act="2026:1"):
        head = f"Lag (2014:966) om buffertar SFS nr: 2014:966 Ändrad: t.o.m. SFS {act}"
        return f"<div>{head}</div><div>{text}</div>".encode()

    def check(self, page):
        known = self.known | underlag.fingerprint(self.page(), "2014:966")
        return underlag.statute("2014:966", known, lambda url: page)

    def test_statute(self):
        self.assertEqual(self.check(self.page()), [])
        [fault] = self.check(self.page(act="2027:5"))
        self.assertIn("t.o.m. SFS 2027:5", fault)
        self.assertIn("Läs om: Boken, buffert", fault)
        [fault] = self.check(self.page("1 kap. Buffertar 1 § FI beslutar."))
        self.assertIn("utan ny ändringsförfattning", fault)

    def test_first_section_after_heading(self):
        first, second = (
            underlag.fingerprint(self.page(f"Inledning1 § {text} 2 § Mer."), "2014:966")
            for text in ("Lagen gäller banker.", "Lagen gäller alla.")
        )
        self.assertNotEqual(first["sha256"], second["sha256"])

    def test_wrong_page(self):
        for page in (b"<p>Tillf\xc3\xa4lligt fel</p>", self.page("Texten saknas")):
            with self.assertRaises(ValueError):
                self.check(page)

    def test_regulations(self):
        rows, known = underlag.register(), underlag.load()["fffs"]
        self.assertEqual(underlag.regulations(rows, known), [])
        rows.append({"id": "2027:1", "parent": "2014:1", "status": "active"})
        next(r for r in rows if r["id"] == "2018:16")["status"] = "repealed"
        text = "\n".join(underlag.regulations(rows, known))
        self.assertIn("FFFS 2014:1 har ändrats genom FFFS 2027:1. Läs om:", text)
        self.assertIn("FFFS 2018:16 är upphävd", text)


if __name__ == "__main__":
    unittest.main()
