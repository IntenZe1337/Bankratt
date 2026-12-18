"""Bygg portalens målkatalog ur monterade IRK-mål och de två övriga läsarna."""
import argparse
import json
from pathlib import Path
import re

__version__ = "2026.12.19"
root = Path(__file__).resolve().parents[1]


def read(path, separator):
    return json.JSONDecoder().raw_decode(
        path.read_text("utf8").partition(separator)[2].lstrip()
    )[0]


def build(irk, oup, law):
    result = {"irk": {}, "oup": {}, "law": []}
    index = json.loads(irk.read_text("utf8"))
    if index["duplicate"] or len(index["index"]) < 15000:
        raise ValueError("Granska IRK-indexets unika mål och omfång")
    for key, name in index["index"].items():
        if not re.fullmatch(r"[a-z0-9]+-[A-Za-z0-9_.-]+", key):
            raise ValueError(key)
        result["irk"][key] = name
    data = read(oup, "window.OUP_DATA=")
    for lang in ("sv", "en"):
        for record in data[lang]["records"]:
            if not record.get("n"):
                continue
            main = lang + "-" + record["id"]
            for part in ["", *record.get("parts", [])]:
                key = main + ("-" + part if part else "")
                if key in result["oup"]:
                    raise ValueError(key)
                result["oup"][key] = [
                    str(record["n"]) + (" " + part.replace("-", " ") if part else ""),
                    record.get("section", ""),
                ]
    result["law"] = [r["id"] for r in read(law, "=")["lawrecords"]]
    for k in ("sv", "en"):
        if k + "-p22-b" not in result["oup"]:
            raise ValueError("Kontrollera led i ÖUP, " + k)
    if "K5P2" not in result["law"] or len(set(result["law"])) != len(result["law"]):
        raise ValueError("Kontrollera tillsynslagens register")
    for k, v in result.items():
        print(k, len(v))
    return "window.bankrattModuler = " + json.dumps(
        result, ensure_ascii=False, separators=(",", ":")
    ) + ";\n"


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument("irk", type=Path, help="IRK:s kontrollerade index-20260626.json")
    cli.add_argument("oup", type=Path, help="ÖUP:s index.html med ledregister")
    cli.add_argument("lag", type=Path, help="Tillsynslagens data.js")
    cli.add_argument("--check", action="store_true")
    args = cli.parse_args()
    code = build(args.irk, args.oup, args.lag)
    out = root / "lagar/moduler.js"
    if args.check:
        if out.read_text("utf8") != code:
            raise ValueError("Modulindex avviker")
    else:
        out.write_text(code, encoding="utf8", newline="\n")
