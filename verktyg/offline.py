"""Bygg en fristående läskopia av de importerade lagarna, utan webbläsardata."""

import argparse
from base64 import b64encode
from hashlib import sha256
import json
from pathlib import Path
import re

__version__ = "2026.12.22"

ROOT = Path(__file__).resolve().parents[1]
PORTAL = "https://intenze1337.github.io/bankrattsportalen/"


def read(name):
    return (ROOT / name).read_text(encoding="utf-8")


def digest(text):
    return "'sha256-" + b64encode(sha256(text.encode()).digest()).decode() + "'"


def build():
    shell = read("lagar.html")
    shell = re.sub(
        r'<link rel="(?:icon|stylesheet)"[^>]*>\n|'
        r'<script src="[^"]+" defer></script>\n',
        "",
        shell,
    )
    shell = shell.replace('href="./', 'href="' + PORTAL)
    shell = shell.replace("Svenska författningar</p>", "Läskopia</p>")
    css = "\n".join(
        read(name) for name in ["manrope.css", "portal.css", "lagar/lasning.css"]
    )
    css += "\n/*\n" + read("OFL.txt").replace("*/", "* /") + "\n*/"
    register = read("lagar/register.js")
    slugs = json.loads(register.split(" = ", 1)[1].strip()[:-1])
    payload = "\n".join(read("lagar/" + key + ".js") for key in slugs)
    for key in slugs:
        extra = "lagar/" + key + ".kallor.js"
        if (ROOT / extra).is_file():
            payload += "\n" + read(extra)
    payload = payload.replace('"./#', '"' + PORTAL + "#")
    payload += "\n" + read("lagar/overvaganden.js")
    payload += "\n" + read("lagar/hanvisningar.js")
    payload += "\n" + read("lagar/forarbeten.js")
    js = read("lagar/lasning.js")
    start = js.index("  const ready =")
    end = js.index("  function parse(", start)
    js = (
        js[:start] + payload + "\n  const ready = () => Promise.resolve();\n" + js[end:]
    )
    js = js.replace("'./#rattskallor'", "'" + PORTAL + "#rattskallor'")
    js = js.replace("'Svenska författningar · '", "'Läskopia · '")
    js = js.replace("'Svenska · Kontrollerad '", "'Läskopia · Svenska · Kontrollerad '")
    code = "\n".join(
        [read("tema.js"), register, read("lagar/uppslag.js"), read("lagar/word.js"), js]
    )
    if "</script" in code.lower() or "</style" in css.lower():
        raise ValueError("Granska innehållet innan det bäddas in")
    policy = (
        "default-src 'none'; script-src " + digest(code) + "; style-src " + digest(css)
    )
    policy += "; font-src data:; base-uri 'none'; form-action 'none'"
    shell = re.sub(r'default-src [^"]+', policy, shell, count=1)
    shell = shell.replace("</head>", "<style>" + css + "</style>\n</head>")
    return shell.replace("</body>", "<script>" + code + "</script>\n</body>")


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument("output", type=Path)
    target = cli.parse_args().output.resolve()
    if target.is_relative_to(ROOT) or target.suffix.lower() != ".html":
        cli.error("Ange en ny HTML-fil utanför kodförrådet.")
    with target.open("x", encoding="utf-8", newline="\n") as f:
        f.write(build())
