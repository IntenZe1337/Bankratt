"""Behåll äldre lydelser när källorna bara visar den gällande lagtexten.

Källorna tar bort en äldre lydelse när ändringen har trätt i kraft. Portalens
sparade rader är därför facit för det som redan har gällt. Från källan hämtas
nya och kommande lydelser. Oförklarade skillnader stoppar importen.
"""

import re

__version__ = "2026.12.23"

DAY = re.compile(r"\d{4}-\d\d-\d\d")
HEADING = re.compile(r"/Rubriken (upphör att gälla|träder i kraft) [UI]:([\d-]+)[^/]*/")
REPEALED = "Upphävd"


def flat(text):
    """Blanksteg och typ av streck skiljer sig mellan källorna, inte lydelserna."""
    return re.sub(r"\s", "", text).replace("–", "-")


def group(rows):
    result = {}
    for row in rows:
        result.setdefault(row["id"], []).append(row)
    return result


def active(rows, day):
    """Den enda lydelse som gäller en viss dag, eller None."""
    found = [r for r in rows if r.get("from", "") <= day < r.get("until", "9999")]
    if len(found) > 1:
        raise ValueError(f"{rows[0]['id']} har flera lydelser den {day}")
    return found[0] if found else None


def verify(rows, dates):
    """Varje post ska ha en lydelse per dag, om den inte är kommande eller upphävd."""
    for key, items in group(rows).items():
        for day in dates:
            if active(items, day):
                continue
            pending = all(r.get("from", "") > day for r in items)
            if not pending and not any(
                r.get("repeal") and r["until"] <= day for r in items
            ):
                raise ValueError(f"{key} saknar lydelse den {day}")


def headings(row, day):
    """Rubriker före en post när beslutade rubrikändringar har förts in."""
    result, items = [], iter(row.get("headings", []))
    for text in items:
        mark = HEADING.fullmatch(text)
        if not mark or mark[2] > day:
            result.append(text)
        elif mark[1] == "upphör att gälla":
            next(items, None)
    return result


def shown(rows, day):
    """Rubriken står på den lydelse där den infördes och gäller även senare."""
    return [t for r in rows if r.get("from", "") <= day for t in headings(r, day)]


def affected(scope, rubrics=False):
    """Paragrafer som registrets omfattning nämner, med läsarens beteckningar."""
    text = re.sub(r"\d{4}:\d+", "", scope)
    if not rubrics:
        text = re.sub(r"rubr\.[^;]*", "", text)
    result, chapter, waiting = set(), "", []
    # Bara nummer som följs av paragraftecken är paragrafer. Andra är kapitel.
    for number, kap, end in re.findall(r"(\d+(?: [a-z]\b)?)( ?kap\b)?|(§)", text):
        if end:
            result.update(chapter + "P" + n for n in waiting)
        if end or kap:
            waiting = []
        if kap:
            chapter = "K" + number.replace(" ", "")
        elif number:
            waiting.append(number.replace(" ", ""))
    return result


def retire(rows, day):
    """Märk rubriker som upphör på samma sätt som i den officiella texten."""
    for row in rows:
        visible, marked = headings(row, day), []
        for text in row.get("headings", []):
            if text in visible and not text.startswith("/"):
                marked.append(f"/Rubriken upphör att gälla U:{day}/")
            marked.append(text)
        if marked:
            row["headings"] = marked


def end(row, day):
    """Avsluta en lydelse. Släpp en notis som avser ett annat datum."""
    row["until"] = day
    notice = row.get("notice", "")
    if "Upphör" in notice and day not in notice:
        del row["notice"]


class Merge:
    def __init__(self, stored, source, day, cfg):
        """stored och source har chapters, rows och records. day är kontrolldagen."""
        self.stored, self.source, self.day = stored, source, day
        self.effective = cfg.get("effective", {})
        self.corrected = set(cfg.get("corrected", []))
        self.reviewed = cfg.get("reviewed", {})
        self.log = []
        # Ändringslagar som är nya sedan den sparade importen och redan gäller.
        self.fresh = {}
        for act, record in source["records"].items():
            start = DAY.match(record["start"])
            if act not in stored["records"] and start and start[0] <= day:
                self.fresh[act] = start[0]

    def when(self, key, act, reason):
        """Datum och ändringslag för en ändring som källan redan har fört in."""
        cause = act if act in self.fresh else None
        if not cause:
            # En ändrad rubrik eller nytt nummer syns inte i paragrafens sista rad.
            acts = [
                a
                for a in self.fresh
                if key in affected(self.source["records"][a].get("scope", ""), True)
            ]
            cause = acts[0] if len(acts) == 1 else None
        start = self.effective.get(key, self.fresh.get(cause))
        if not start:
            raise ValueError(
                f"{key}: {reason} utan känt ikraftträdande. Kontrollera SFS. Ange "
                "datumet i effective, eller posten i corrected om källan har rättats"
            )
        return start, cause or act

    def note(self, key, text):
        self.log.append(f"{key}: {text}")

    def replace(self, key, rows, current, seen, old_titles, titles):
        """För in en ny lydelse och låt den tidigare gälla till dess."""
        start, act = seen.get("from"), seen.get("act")
        if not start:
            start, act = self.when(key, act, "Ändrad text eller rubrik")
        new = {k: v for k, v in seen.items() if k not in ("headings", "until")}
        new["from"] = start
        if act != seen.get("act"):
            new["change"] = act
        before = current.get("from", "")
        if start < before:
            raise ValueError(f"{key}: {start} är tidigare än gällande lydelse")
        if start == before:
            # Den sparade texten var kommande och ändrades innan den började gälla.
            rows.remove(current)
            if "headings" in current:
                new["headings"] = current["headings"]
        else:
            end(current, start)
            current.pop("repeal", None)
        if titles != old_titles:
            if key.startswith("P"):
                raise ValueError(f"{key}: Rubrikändring i en lag utan kapitel")
            retire(rows, start)
            new["headings"] = titles
        rows.append(new)
        self.note(key, f"ny lydelse från {start}" + (f", SFS {act}" if act else ""))
        return new

    def repeal(self, key, rows, current, seen, gone, old_titles, titles):
        act = seen["act"] if seen else gone.get("repeal")
        start = gone.get("until")
        if not start:
            start, act = self.when(key, act, "Upphävd eller borttagen")
        if not act or start <= current.get("from", ""):
            raise ValueError(f"{key}: Kontrollera upphävandet")
        end(current, start)
        current["repeal"] = act
        if titles != old_titles:
            if titles:
                raise ValueError(f"{key}: Ny rubrik vid en upphävd paragraf")
            retire(rows, start)
        self.note(key, f"upphävd från {start}, SFS {act}")

    def sync(self, key, current, seen):
        """Kommande ändringar av den gällande lydelsen hämtas alltid från källan."""
        fields = {k: seen[k] for k in ("until", "notice", "repeal") if k in seen}
        if fields.get("until"):
            if any(current.get(k) != v for k, v in fields.items()):
                self.note(key, f"gäller till {fields['until']}")
                current.pop("repeal", None)
                current.update(fields)
        elif current.get("until"):
            self.note(key, f"beslutat slutdatum {current['until']} har utgått")
            for field in ("until", "notice", "repeal"):
                current.pop(field, None)

    def item(self, key, was, now):
        day = self.day
        rows = [dict(r) for r in was if r.get("from", "") <= day]
        future = [dict(r) for r in now if r.get("from", "") > day]
        current, seen = active(rows, day), active(now, day)
        old_titles, titles = shown(was, day), shown(now, day)
        if [flat(t) for t in old_titles] == [flat(t) for t in titles]:
            titles = old_titles
        gone = next(
            (r for r in now if r.get("repeal") and r["until"] <= day and not seen), {}
        )
        repealed = seen is None or seen.get("status") == REPEALED
        if current is None:
            if seen and rows and repealed:
                if seen.get("act") != rows[-1].get("repeal"):
                    raise ValueError(f"{key}: Annan upphävandelag än den sparade")
            elif seen:
                new = {
                    k: v for k, v in seen.items() if k != "notice" or "until" in seen
                }
                # Övergångsbestämmelser anger själva vilken lag och tid de avser.
                if not key.startswith("T") and "from" not in new:
                    new["from"], _ = self.when(key, new.get("act"), "Ny paragraf")
                rows.append(new)
                self.note(
                    key, "ny post" + (f" från {new['from']}" if "from" in new else "")
                )
        elif repealed and current.get("status") != REPEALED:
            self.repeal(key, rows, current, seen, gone, old_titles, titles)
        elif seen:
            same = flat(current["text"]) == flat(seen["text"])
            if key in self.corrected:
                if titles != old_titles:
                    raise ValueError(f"{key}: Rubriken skiljer sig också")
                current["text"] = seen["text"]
                self.note(key, "rättad text i befintlig lydelse")
            elif not same or titles != old_titles:
                current = self.replace(key, rows, current, seen, old_titles, titles)
            elif current["text"] != seen["text"]:
                self.note(
                    key, "bara blanksteg eller streck skiljer, sparad text behålls"
                )
            self.sync(key, current, seen)
        else:
            raise ValueError(f"{key}: Posten saknas i källan")
        planned = [r for r in was if r.get("from", "") > day]
        if [(r["from"], r["text"]) for r in planned] != [
            (r["from"], r["text"]) for r in future
        ]:
            self.note(
                key,
                "kommande lydelser: "
                + (", ".join(r["from"] for r in future) or "inga"),
            )
        return rows + future

    def order(self, old, new):
        """Källans ordning. Poster som bara finns sparade står efter sin föregångare."""
        result = list(new)
        for n, key in enumerate(old):
            if key not in new:
                result.insert(result.index(old[n - 1]) + 1 if n else 0, key)
        return result

    def missing(self, rows):
        """Upptäck en lydelse som både började och slutade gälla mellan importerna."""
        for act, start in self.fresh.items():
            scope = self.source["records"][act].get("scope", "")
            for key in sorted(affected(scope) - set(self.reviewed.get(act, []))):
                if not any(
                    start in (r.get("from"), r.get("until"))
                    or act in (r.get("act"), r.get("repeal"))
                    for r in rows.get(key, [])
                ):
                    raise ValueError(
                        f"{key}: Ändringen genom SFS {act} syns inte i källan. En "
                        "lydelse kan saknas. Ange posten i reviewed när den är granskad"
                    )

    def run(self):
        was, now = group(self.stored["rows"]), group(self.source["rows"])
        rows = {
            key: self.item(key, was.get(key, []), now.get(key, []))
            for key in self.order(list(was), list(now))
        }
        self.missing(rows)
        old, new = self.stored["chapters"], self.source["chapters"]
        chapters = {
            key: new.get(key, old.get(key)) for key in self.order(list(old), list(new))
        }
        for key in old.keys() & new.keys():
            if old[key] != new[key]:
                self.note(key, "ändrad kapitelrubrik")
        return chapters, [row for items in rows.values() for row in items]


def merge(stored, source, day, cfg):
    """Returnera kapitel, rader och en logg över det som har ändrats."""
    job = Merge(stored, source, day, cfg)
    chapters, rows = job.run()
    return chapters, rows, job.log
