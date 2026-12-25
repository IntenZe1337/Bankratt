"""Bevaka domstolspraxis om de rättsakter som portalen och böckerna bygger på.

EU-domstolens domar läses hos Publikationsbyrån. Svenska avgöranden läses hos
lagen.nu, som återger domstolarnas öppna databas och kan filtreras på författning.
Varje larm länkar till domstolens egen publicering. Förvaltningsrätternas domar och
beslut om prövningstillstånd ingår normalt inte i databasen. Kör --skriv först när
det nya avgörandet är läst och berörda texter är rättade.
"""

import argparse
import json
from pathlib import Path
import sys
from urllib.parse import urlencode

import foreskrifter

__version__ = "2026.12.25"

DATA = Path(__file__).with_name("praxis.json")
SITE = "https://lagen.nu/"
API = SITE + "api/v1/"
SPARQL = "https://publications.europa.eu/webapi/rdf/sparql"
QUERY = """PREFIX cdm: <http://publications.europa.eu/ontology/cdm#>
SELECT DISTINCT ?celex WHERE {{
  ?act cdm:resource_legal_id_celex "{}"^^<http://www.w3.org/2001/XMLSchema#string> .
  ?case cdm:case-law_interpretes_resource_legal ?act ;
        cdm:resource_legal_id_celex ?celex .
}} ORDER BY ?celex"""


def load():
    return json.loads(DATA.read_text(encoding="utf-8"))


def answer(fetch, url, **query):
    return json.loads(fetch(url + "?" + urlencode(query)))


def citing(act, fetch):
    """Svenska avgöranden som nämner rättsakten."""
    found = answer(
        fetch,
        API + "document/inbound",
        uri=SITE + ("" if ":" in act else "celex/") + act,
        source="dv",
        limit=1000,
    )
    # Ett okänt nummer ger ett tomt svar i stället för ett fel.
    if not found["by_source"] or found["total"] > 1000:
        raise ValueError(f"Oväntat svar om {act}")
    return {row["uri"].removeprefix(SITE) for row in found["citations"]}


def containing(phrase, fetch):
    """Svenska avgöranden med frasen i text eller rubrik."""
    found = answer(fetch, API + "search", q=f'"{phrase}"', source="dv", limit=100)
    if found["total"] > 100:
        raise ValueError(f"För många träffar på {phrase}")
    return {row["uri"].removeprefix(SITE) for row in found["results"]}


def interpreting(act, fetch):
    """EU-domstolens förhandsavgöranden som tolkar rättsakten."""
    form = "application/sparql-results+json"
    found = answer(fetch, SPARQL, query=QUERY.format(act), format=form)
    return {row["celex"]["value"] for row in found["results"]["bindings"]}


def swedish(key, fetch):
    row = answer(fetch, API + "document", uri=SITE + key)
    case = row["artifact"]
    return (
        f"{case['court_namn']}, {row['label']}, {case['avgorandedatum']}, "
        + row["source_url"]
    )


def european(key, fetch):
    return f"{key}, https://eur-lex.europa.eu/legal-content/SV/TXT/?uri=CELEX:{key}"


KINDS = {
    "svenska": (citing, swedish),
    "fraser": (containing, swedish),
    "eu": (interpreting, european),
}


def compare(kind, act, known, fetch):
    read, describe = KINDS[kind]
    found, old = read(act, fetch), set(known["known"])
    if old and not found & old:
        raise ValueError(f"Inget känt avgörande finns i svaret om {known['name']}")
    result = [
        f"Nytt avgörande om {known['name']}: {describe(key, fetch)}. "
        "Läs om: " + "; ".join(known["texts"])
        for key in sorted(found - old)
    ]
    # En dom kan byta adress när den får ett referatnummer.
    if gone := sorted(old - found):
        result.append("Tidigare känt avgörande saknas: " + ", ".join(gone))
    return result


def checks():
    return {
        f"Praxis, {known['name']}{', EU-domstolen' if kind == 'eu' else ''}": (
            lambda day, fetch, args=(kind, act, known): compare(*args, fetch)
        )
        for kind, acts in load().items()
        for act, known in acts.items()
    }


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--skriv", action="store_true", help="Spara dagens avgöranden")
    args = cli.parse_args()
    data, faults = load(), []
    for kind, acts in data.items():
        for act, known in acts.items():
            faults += compare(kind, act, known, foreskrifter.fetch)
            known["known"] = sorted(KINDS[kind][0](act, foreskrifter.fetch))
    print("\n".join(faults) or "Inga nya avgöranden")
    if args.skriv:
        text = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
        DATA.write_text(text, encoding="utf-8")
        return 0
    return int(bool(faults))


if __name__ == "__main__":
    sys.exit(main())
