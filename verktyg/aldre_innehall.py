"""Kapitel och kapitelrubriker i äldre lydelser, för utdragen i förarbetena.

    python verktyg/aldre_innehall.py --cache MAPP BEHOV.json

Ett förarbete som nämner ett kapitel eller en hel lag avser innehållet vid den tidens
lydelse. BEHOV.json innehåller [SFS, kapitel, dag] och skrivs
av --behov i forarbeten.py och i tillsynslagens granskning/hanvisningar.py. Innehållet
läses ur de äldre konsolideringarna på lagen.nu, som inte är ansvarig utgivare. Bara
kapitlens rubriker, underrubriker och paragrafbeteckningar används, inte paragraftexten.
Resultatet är aldre-innehall.json: {SFS: [{days, sfs, url, kapitel}]}, där kapitel är
{kapitel: [rubrik, innehåll]} och "" ger lagens kapitelrubriker.
"""

import argparse
import html
import json
from pathlib import Path
import re
import time

import requests

from hanvisningar import contents

ROOT = Path(__file__).resolve().parent
SITE = "https://lagen.nu/"
order = lambda sfs: tuple(map(int, sfs.split(":")))


def fetch(path, cache):
    file = cache / "lagennu" / (re.sub(r"[/:]", "_", path) + ".html")
    if not file.exists():
        file.parent.mkdir(parents=True, exist_ok=True)
        answer = requests.get(SITE + path, timeout=60)
        answer.raise_for_status()
        file.write_text(answer.text, "utf-8")
        time.sleep(1)
    return file.read_text("utf-8")


def plain(value):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", value))).strip()


def starts(page):
    """{ändring: ikraftträdande} ur ändringsregistret."""
    found = {}
    for part in page.split('<div class="andring"')[1:]:
        name = re.search(r"<h2>(?:Ändring, )?SFS (\d{4}:\d+)</h2>", part)
        day = re.search(r"<dt>Ikraftträder</dt><dd>(\d{4}-\d\d-\d\d)", part)
        if name:
            found[name[1]] = day[1] if day else None
    return found


MARK = re.compile(r"/[^/<]*(?:Träder i kraft|Upphör att gälla)[^/<]*/")


def valid(body, day):
    """Paragrafen gällde den dagen enligt markeringen i konsolideringen."""
    mark = MARK.search(body[:600])
    if not mark:
        return True
    begin = re.search(r"Träder i kraft[^\d/]*(\d{4}-\d\d-\d\d)", mark[0])
    end = re.search(r"Upphör att gälla[^\d/]*(\d{4}-\d\d-\d\d)", mark[0])
    return (not begin or begin[1] <= day) and (not end or end[1] > day)


def chapters(page, day):
    """{kapitel: [rubrik, ("h", underrubrik) | ("p", namn), ...]} i samma form som i hanvisningar.Law."""
    result, current = {}, None
    pieces = re.finditer(
        r'<h2 id="K(?P<kap>\w+)"[^>]*class="kaprubrik"[^>]*>(?P<title>.*?)</h2>'
        r'|<h[34][^>]*class="rubrik"[^>]*>(?P<sub>.*?)</h[34]>'
        r'|<section class="paragraf"[^>]*id="K(?P<of>\d+[a-z]*)(?P<name>P\w+?)(?:-\d+)?"[^>]*>(?P<body>.*?)</section>',
        page,
        re.S,
    )
    for piece in pieces:
        if piece["kap"]:
            title = plain(MARK.sub("", piece["title"]))
            if not valid(piece["title"], day):
                current = None
                continue
            current = result.setdefault(piece["kap"], [title])
        elif current is None:
            continue
        elif piece["sub"]:
            if valid(piece["sub"], day):
                current.append(("h", plain(MARK.sub("", piece["sub"]))))
        else:
            body = piece["body"].split('class="paragraf-body">', 1)[-1]
            text = plain(MARK.sub("", body))
            name = "K" + piece["of"] + piece["name"]
            gone = re.match(r"Har upphävts|Upphävd|Ny beteckning|Har betecknats", text)
            if valid(body, day) and not gone and ("p", name) not in current:
                current.append(("p", name))
    return {k: v for k, v in result.items() if any(kind == "p" for kind, _ in v[1:])}


def edition(sfs, day, cache):
    """(ändring, sida, kapitel, senare ändringar i sidan) för lydelsen den dagen.

    Den konsolidering väljs som först omfattar den senaste ändring som hade trätt i kraft.
    Saknas en sådan används dagens sida, som markerar kommande lydelser.
    """
    page = fetch(sfs, cache)
    begins = starts(page)
    known = sorted(set(re.findall(re.escape(sfs) + r"/konsolidering/(\d{4}:\d+)", page)), key=order)
    active = [x for x, begin in begins.items() if x != sfs and begin and begin <= day]
    last = max(active, key=order, default=sfs)
    name = next((x for x in known if order(x) >= order(last)), None)
    limit = order(name) if name else (9999, 0)
    later = [x for x, begin in begins.items() if order(last) < order(x) <= limit and (not begin or begin > day)]
    path = f"{sfs}/konsolidering/{name}" if name else sfs
    return last, path, chapters(fetch(path, cache), day), later


def main():
    cli = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    cli.add_argument("--cache", type=Path, required=True)
    cli.add_argument("behov", type=Path)
    options = cli.parse_args()
    wanted = {}
    for sfs, chapter, day in json.loads(options.behov.read_text("utf-8")):
        wanted.setdefault((sfs, day), set()).add(chapter)
    out = {}
    for (sfs, day), names in sorted(wanted.items()):
        if day > "9":
            continue
        last, path, found, later = edition(sfs, day, options.cache)
        rows = {}
        for name in sorted(names):
            if name and name in found:
                rows[name] = [found[name][0], contents(found[name])]
            elif not name:
                rows[""] = [x[0] for x in found.values()]
            else:
                print("Kapitlet fanns inte:", sfs, name, "kap.", day)
        same = next((x for x in out.get(sfs, []) if x["sfs"] == last and x["kapitel"] == rows), None)
        if same:
            same["days"].append(day)
        else:
            out.setdefault(sfs, []).append({"days": [day], "sfs": last, "url": SITE + path, "kapitel": rows})
        if later:
            print("Senare ändringar i sidan:", sfs, day, last, path, *later[:4])
    text = json.dumps(out, ensure_ascii=False, indent=1)
    (ROOT / "aldre-innehall.json").write_text(text + "\n", "utf-8")
    print(len(wanted), "lydelser av", len(out), "författningar")


if __name__ == "__main__":
    main()
