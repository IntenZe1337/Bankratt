"""Prova att importen behåller äldre lydelser. Bygger på sparad lagtext, utan nät."""

from copy import deepcopy
import json
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "verktyg"))

import bevaka  # noqa: E402
from bevakning import load, source  # noqa: E402
import lagennu  # noqa: E402
from lydelser import active, affected, group, headings, merge, shown  # noqa: E402

__version__ = "2026.12.23"

NOW = "2027-04-01"
ACT = "2027:99"
KEYS = ("chapters", "rows", "records")


def stored(slug="lbf"):
    data = {key: load(slug)[key] for key in KEYS}
    for row in data["rows"]:
        row.pop("terms", None)
    return data


def official(data, day):
    """Raderna som importen läser när källan har fört in ändringar till och med day."""
    result = []
    for rows in group(deepcopy(data["rows"])).values():
        visible = shown(rows, day)
        now = active(rows, day)
        last = rows[-1]
        if now:
            row = {k: v for k, v in now.items() if k not in ("from", "headings")}
            if "until" not in row:
                row.pop("notice", None)
        elif last.get("repeal") and last["until"] <= day:
            text = f"Har upphävts genom lag ({last['repeal']})."
            row = {k: last[k] for k in ("id", "chapter", "number")}
            row.update(text=text, act=last["repeal"], status="Upphävd")
        else:
            row = None
        if row:
            if visible:
                row["headings"] = visible
            result.append(row)
        result.extend(r for r in rows if r.get("from", "") > day)
    return dict(data, rows=result)


def titles(rows, day):
    return [text for text in shown(rows, day) if not text.startswith("/")]


class Editions(unittest.TestCase):
    def setUp(self):
        self.old = stored()
        self.dates = ["2026-12-18", "2027-01-01", "2027-01-11"]

    def later(self, day=NOW):
        return deepcopy(official(self.old, day))

    def law(self, data, scope, start="2027-03-01", act=ACT):
        data["records"] = dict(data["records"], **{act: dict(start=start, scope=scope)})
        return data

    def row(self, data, key):
        return next(r for r in data["rows"] if r["id"] == key)

    def change(self, data, key, text, act=ACT):
        row = self.row(data, key)
        row.update(text=f"{text} Lag ({act}).", act=act)
        return row

    def run_merge(self, data, day=NOW, **cfg):
        chapters, rows, log = merge(self.old, data, day, cfg)
        result = dict(data, chapters=chapters, rows=rows)
        # Ingen lydelse som redan har gällt får försvinna eller ändras.
        new, old = group(rows), group(self.old["rows"])
        skip = set(cfg.get("corrected", []))
        for date in [d for d in self.dates if d <= day]:
            for key in old.keys() - skip:
                before, after = active(old[key], date), active(new[key], date)
                if before and not self.fresh(after, date, data):
                    self.assertEqual(before["text"], after["text"], (key, date))
                    self.assertEqual(titles(old[key], date), titles(new[key], date))
        # Bevakningen ska godta källans text mot det sammanslagna resultatet.
        text = source(dict(result, rows=official(result, day)["rows"]))
        self.assertIsNone(bevaka.compare_text(text, result, day))
        # En ny import av samma källa ändrar ingenting.
        self.assertEqual(merge(result, data, day, {})[1:], (rows, []))
        return group(rows), log

    @staticmethod
    def fresh(row, date, data):
        start = data["records"].get(ACT, {}).get("start", "")
        return row and row.get("from") and row["from"] == start and start <= date

    def test_known_changes_leave_everything_as_it_was(self):
        for slug in ("lbf", "buffertlagen", "fl"):
            old = stored(slug)
            for day in ("2026-12-23", "2027-01-01", "2027-01-12", "2030-01-10"):
                for data in (old, official(old, day)):
                    chapters, rows, log = merge(old, deepcopy(data), day, {})
                    self.assertEqual(
                        (chapters, rows, log), (old["chapters"], old["rows"], [])
                    )

    def test_source_really_drops_older_text(self):
        keys = group(self.later()["rows"])
        self.assertEqual(len(keys["K12P8d"]), 1)
        self.assertNotIn("from", keys["K12P8d"][0])
        self.assertEqual(keys["K4P4"][0]["status"], "Upphävd")

    def test_change_already_in_force(self):
        data = self.law(self.later(), "ändr. 12 kap. 8 d §, 2 kap. 1 §")
        self.change(data, "K12P8d", "Tredje lydelsen.")
        self.change(data, "K2P1", "Andra lydelsen.")
        rows, log = self.run_merge(data)
        spans = [(r.get("from"), r.get("until"), r["act"]) for r in rows["K12P8d"]]
        self.assertEqual(
            spans,
            [
                (None, "2027-01-01", "2024:356"),
                ("2027-01-01", "2027-03-01", "2026:2211"),
                ("2027-03-01", None, ACT),
            ],
        )
        self.assertNotIn("headings", rows["K2P1"][1])
        self.assertEqual(len(log), 2)

    def test_future_change(self):
        data = self.law(self.later(), "ändr. 12 kap. 8 d §", "2028-01-01")
        row = self.row(data, "K12P8d")
        row.update(until="2028-01-01", notice="/Upphör att gälla U:2028-01-01/")
        new = dict(row, text=f"Kommande. Lag ({ACT}).", act=ACT)
        del new["until"]
        new.update({"from": "2028-01-01", "notice": "/Träder i kraft I:2028-01-01/"})
        data["rows"].insert(data["rows"].index(row) + 1, new)
        rows, _ = self.run_merge(data)
        spans = [(r.get("from"), r.get("until")) for r in rows["K12P8d"]]
        self.assertEqual(
            spans,
            [
                (None, "2027-01-01"),
                ("2027-01-01", "2028-01-01"),
                ("2028-01-01", None),
            ],
        )

    def test_repeal_and_reintroduction(self):
        data = self.law(self.later(), "upph. 13 kap. 3 §; ny 4 kap. 5 §")
        text = f"Har upphävts genom lag ({ACT})."
        self.row(data, "K13P3").update(text=text, act=ACT, status="Upphävd")
        self.row(data, "K4P5").pop("status")
        self.change(data, "K4P5", "Ny paragraf på gammal plats.")
        rows, _ = self.run_merge(data)
        self.assertEqual(rows["K13P3"][-1]["repeal"], ACT)
        self.assertEqual(rows["K13P3"][-1]["until"], "2027-03-01")
        self.assertEqual(
            [(r.get("from"), r.get("until")) for r in rows["K4P5"]],
            [(None, "2027-01-11"), ("2027-03-01", None)],
        )

    def test_new_and_renumbered_sections(self):
        data = self.law(
            self.later(),
            "nuvarande 13 kap. 3 § betecknas 13 kap. 3 z §; ny 2 kap. 9 z §",
        )
        moved = self.row(data, "K13P3")
        copy = dict(moved, id="K13P3z", number="3 z §")
        copy.pop("headings", None)
        text = f"Har betecknats 3 z § genom lag ({ACT})."
        moved.update(text=text, act=ACT, status="Ombetecknad")
        new = dict(id="K2P9z", chapter="K2", number="9 z §", act=ACT)
        new["text"] = f"Helt ny. Lag ({ACT})."
        last = [n for n, r in enumerate(data["rows"]) if r["chapter"] == "K2"][-1]
        data["rows"].insert(data["rows"].index(moved) + 1, copy)
        data["rows"].insert(last + 1, new)
        rows, _ = self.run_merge(data)
        self.assertEqual(rows["K2P9z"][0]["from"], "2027-03-01")
        self.assertEqual(rows["K13P3z"][0]["from"], "2027-03-01")
        self.assertEqual(rows["K13P3"][-1]["status"], "Ombetecknad")
        self.assertEqual(rows["K13P3"][0]["until"], "2027-03-01")

    def test_changed_heading(self):
        data = self.law(self.later(), "ändr. rubr. närmast före 2 kap. 3 §")
        self.row(data, "K2P3")["headings"] = ["Ny rubrik"]
        rows, _ = self.run_merge(data)
        self.assertEqual(
            titles(rows["K2P3"], "2027-02-01"), titles(rows["K2P3"], "2026-12-18")
        )
        self.assertEqual(titles(rows["K2P3"], NOW), ["Ny rubrik"])
        self.assertEqual(rows["K2P3"][-1]["change"], ACT)
        self.assertEqual(rows["K2P3"][-1]["act"], "2026:1065")
        self.assertEqual(headings(rows["K2P3"][0], NOW), [])

    def test_new_transitional_provision(self):
        data = self.law(self.later(), "ändr. 2 kap. 1 §")
        self.change(data, "K2P1", "Andra lydelsen.")
        data["rows"].append(
            dict(id="T2027-99", chapter="overgang", number=ACT, text="1. Gäller.")
        )
        rows, _ = self.run_merge(data)
        self.assertNotIn("from", rows["T2027-99"][0])

    def test_pending_change_replaced_or_withdrawn(self):
        data = self.later("2026-12-28")
        row = next(r for r in data["rows"] if r["id"] == "K13P2" and r.get("from"))
        row["text"] = "Ändrad innan den trädde i kraft."
        rows, log = self.run_merge(data, "2026-12-28")
        self.assertEqual(rows["K13P2"][1]["text"], row["text"])
        self.assertEqual(len(rows["K13P2"]), 2)
        self.assertTrue(log)
        data = self.later("2026-12-28")
        data["rows"] = [
            r for r in data["rows"] if not (r["id"] == "K13P2" and r.get("from"))
        ]
        row = self.row(data, "K13P2")
        del row["until"], row["notice"]
        rows, _ = self.run_merge(data, "2026-12-28")
        self.assertEqual(len(rows["K13P2"]), 1)
        self.assertNotIn("until", rows["K13P2"][0])

    def test_unexplained_difference_stops_the_import(self):
        data = self.later()
        self.row(data, "K2P1")["text"] += " Tillägg."
        with self.assertRaisesRegex(ValueError, "K2P1.*utan känt ikraftträdande"):
            self.run_merge(data)
        rows, _ = self.run_merge(data, corrected=["K2P1"])
        self.assertEqual(len(rows["K2P1"]), 1)
        rows, _ = self.run_merge(data, effective={"K2P1": "2027-02-01"})
        self.assertEqual(rows["K2P1"][1]["from"], "2027-02-01")

    def test_layout_and_dashes_are_not_new_editions(self):
        data = self.later()
        row = next(r for r in data["rows"] if "–" in r["text"] and r["id"] != "K2P1")
        row["text"] = row["text"].replace("–", "-").replace(". ", ".\n", 1)
        chapters, rows, log = merge(self.old, data, NOW, {})
        self.assertEqual(rows, self.old["rows"])
        self.assertIn("sparad text behålls", log[0])

    def test_missing_section_stops_the_import(self):
        data = self.later()
        data["rows"].remove(self.row(data, "K2P1"))
        with self.assertRaisesRegex(ValueError, "K2P1"):
            self.run_merge(data)

    def test_lost_intermediate_edition_stops_the_import(self):
        """Två lagar har ändrat samma paragraf. Källan visar bara den senare."""
        data = self.law(self.later(), "ändr. 2 kap. 1 §", "2027-02-01", "2027:50")
        self.law(data, "ändr. 2 kap. 1 §")
        self.change(data, "K2P1", "Den senaste lydelsen.")
        with self.assertRaisesRegex(ValueError, "K2P1.*2027:50.*lydelse kan saknas"):
            self.run_merge(data)
        rows, _ = self.run_merge(data, reviewed={"2027:50": ["K2P1"]})
        self.assertEqual(rows["K2P1"][1]["from"], "2027-03-01")

    def test_register_scope_matches_the_archive(self):
        path = ROOT / "lagar/lbf.kallor.js"
        code = path.read_text(encoding="utf-8")
        archive, _ = json.JSONDecoder().raw_decode(
            code[code.index("{", code.index(".lbf")) :]
        )
        acts = {}
        for key, entries in archive["history"].items():
            for act, entry in entries.items():
                if entry.get("register") and entry.get("event") != "Rubrikändring":
                    acts.setdefault(act, set()).add(key)
        for act, record in self.old["records"].items():
            if record.get("scope"):
                found = affected(record["scope"])
                self.assertEqual(found, acts.get(act, set()), act)


class ReserveSource(unittest.TestCase):
    """lagen.nu används när Regeringskansliets databas inte svarar."""

    def amendment(self, act, start, content=(), **fields):
        properties = {"dcterms:identifier": "SFS " + act}
        properties |= {"rpubl:ikrafttradandedatum": start} | fields
        works = ["rskr. 2025/26:3", "Prop. 2025/26:1", "bet. 2025/26:FiU2"]
        return {"properties": properties, "content": content, "forarbeten": works}

    def law(self):
        def node(sort, text, children=(), **extra):
            return {"type": sort, "text": text, "children": children} | extra

        points = [
            node("punkt", "ett, och", ordinal="1", kind="numrerad"),
            node("punkt", "två.", ordinal="a", kind="bokstav"),
        ]
        section = node("paragraf", "", beteckning="1 §")
        section["children"] = [
            node("stycke", ["Lagen gäller enligt ", {"text": "2 kap."}], points)
        ]
        note = [node("stycke", "Lagen träder i kraft den 1 januari 2027.")]
        return {
            "artifact": {
                "structure": [node("kapitel", "1 kap. Buffertar", [section])],
                "amendments": [
                    self.amendment("2026:1", "2026-08-02"),
                    self.amendment(
                        "2026:9", "2027-01-01", note, **{"rpubl:andrar": "ändr. 1 §"}
                    ),
                ],
            }
        }

    def test_text_in_reading_order(self):
        self.assertEqual(
            " ".join(lagennu.fulltext(self.law()).split()),
            "1 kap. Buffertar 1 § Lagen gäller enligt 2 kap. 1. ett, och a) två. "
            "Övergångsbestämmelser 2026:9 Lagen träder i kraft den 1 januari 2027.",
        )

    def test_register(self):
        works = "Prop. 2025/26:1, bet. 2025/26:FiU2, rskr. 2025/26:3"
        self.assertEqual(
            lagennu.register(self.law(), "2026:1"),
            {
                "2026:1": {"works": works, "start": "2026-08-02"},
                "2026:9": {"works": works, "start": "2027-01-01", "scope": "ändr. 1 §"},
            },
        )
        with self.assertRaises(ValueError):
            lagennu.register(self.law(), "2026:2")


if __name__ == "__main__":
    unittest.main()
