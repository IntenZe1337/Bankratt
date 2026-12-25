"""Regeringskansliets författningstext och ändringsregister, hämtade via lagen.nu.

Används bara när Regeringskansliets egen databas inte svarar och lagen har
"reserv": "lagen.nu" i sin konfiguration. lagen.nu återger databasen men är inte
ansvarig utgivare. Texten ska därför stämma tecken för tecken med riksdagens, och
lagen importeras om från Regeringskansliet när databasen svarar igen.
"""

import json
from pathlib import Path
import re

import requests

__version__ = "2026.12.25"

API = "https://lagen.nu/api/v1/document"
KINDS = ("prop", "bet", "rskr")


def load(sfs, cache=None):
    if cache:
        return json.loads(Path(cache / "lagennu.json").read_text(encoding="utf-8"))
    response = requests.get(API, params={"uri": f"https://lagen.nu/{sfs}"}, timeout=60)
    response.raise_for_status()
    return response.json()


def plain(node):
    """Texten i en post, även inuti länkar och begrepp."""
    if isinstance(node, str):
        return node
    if isinstance(node, list):
        return "".join(plain(part) for part in node)
    return plain(node.get("text", ""))


def lines(nodes):
    """Texten i läsordning med paragraf- och punktbeteckningar."""
    for node in nodes:
        if node["type"] == "punkt":
            yield node["ordinal"] + (". " if node["kind"] == "numrerad" else ") ")
        elif node.get("beteckning"):
            yield node["beteckning"] + " "
        yield plain(node.get("text", "")) + "\n"
        yield from lines(node.get("children", []))


def number(amendment):
    return amendment["properties"]["dcterms:identifier"].removeprefix("SFS ")


def fulltext(doc):
    law = doc["artifact"]
    parts = list(lines(law["structure"]))
    notes = [a for a in law["amendments"] if a.get("content")]
    if notes:
        parts.append("Övergångsbestämmelser\n")
    for amendment in notes:
        parts.append(number(amendment) + "\n")
        # Själva bestämmelserna ligger under en post med ändringens nummer.
        parts.extend(lines(amendment["content"]))
    return "".join(parts)


def register(doc, sfs):
    """Samma form som importera.register. Rubrik saknas hos lagen.nu."""
    result = {}
    for amendment in doc["artifact"]["amendments"]:
        fields = amendment["properties"]
        works = sorted(
            amendment.get("forarbeten", []),
            key=lambda work: KINDS.index(re.match(r"\w+", work)[0].lower()),
        )
        entry = {
            "works": ", ".join(
                work if not i else work[0].lower() + work[1:]
                for i, work in enumerate(works)
            ),
            "start": fields.get("rpubl:ikrafttradandedatum", ""),
        }
        if number(amendment) != sfs:
            entry["scope"] = fields.get("rpubl:andrar", "")
        result[number(amendment)] = entry
    if next(iter(result), None) != sfs:
        raise ValueError(f"Registret inleds inte med SFS {sfs}")
    return result
