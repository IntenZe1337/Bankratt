"""Bygg artikelvägar till äldre original från Publikationsbyråns XHTML och kvitton."""

import argparse
import hashlib
import json
from pathlib import Path
import re
from urllib.parse import urlsplit

__version__ = "2026.12.19"
root = Path(__file__).resolve().parents[1]


def inspect(file, lang, key):
    info = json.loads(file.read_text("utf8"))
    raw = file.with_suffix(".html").read_bytes()
    if (
        info["code"] != key
        or info["lang"] != lang
        or hashlib.sha256(raw).hexdigest() != info["sha256"]
    ):
        raise ValueError(f"{key} {lang} kontrollsumma eller språk")
    url = urlsplit(info["final"])
    if (
        url.scheme != "https"
        or url.netloc != "publications.europa.eu"
        or not url.path.startswith("/resource/cellar/")
    ):
        raise ValueError("Avvikande originaladress")
    source = raw.decode("utf8")
    date = key[-8:]
    day = date[6:] + "." + date[4:6] + "." + date[:4]
    if not any(
        f"{celex} — {lang.upper()} — {day}" in source[:5000]
        for celex in (key[:10], "3" + key[1:10])
    ):
        raise ValueError(f"Granska källhuvud {key}")
    titles = re.findall(r'<p class="title-article-norm"([^>]*)>(.*?)</p>', source, re.S)
    if len(titles) < 100 or len(titles) != source.count('class="title-article-norm"'):
        raise ValueError("Ofullständig artikelserie")
    result = {}
    for attrs, title in titles:
        num = re.sub(r"Artikel|Article|\s|<[^>]+>", "", title).lower()
        if num in result or not re.fullmatch(r"\d+[a-z]*", num):
            raise ValueError(f"Artikelrubrik {key} {num}")
        m = re.fullmatch(r' id="([a-zA-Z0-9._-]+)"', attrs)
        if attrs and not m:
            raise ValueError(attrs)
        result[num] = m[1] if m else ""
    return info["final"], result


def build(folder):
    archive = {"crr": {}, "crd": {}}
    count = anchors = 0
    for name, prefix, expected in [
        ("crr", "02013R0575", 16),
        ("crd", "02013L0036", 13),
    ]:
        for file in sorted(folder.glob(prefix + "-????????-sv.json")):
            key = file.stem[:-3]
            sv, a = inspect(file, "sv", key)
            en, b = inspect(file.with_name(key + "-en.json"), "en", key)
            if list(a) != list(b):
                raise ValueError(f"Språkavvikelse {key}")
            date = key[-8:]
            day = date[:4] + "-" + date[4:6] + "-" + date[6:]
            archive[name][day] = [
                sv,
                en,
                {k: [a[k], b[k]] if a[k] or b[k] else [] for k in a},
            ]
            count += len(a)
            anchors += sum(bool(a[k] and b[k]) for k in a)
        if len(archive[name]) != expected:
            raise ValueError("Granska ändrad versionstäckning")
    print(count, "artikelpar,", anchors, "med målankare i båda språken")
    return (
        "window.bankrattOriginal = "
        + json.dumps(archive, separators=(",", ":"))
        + ";\n"
    )


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("folder", type=Path)
    cli.add_argument("--check", action="store_true")
    args = cli.parse_args()
    code = build(args.folder)
    dest = root / "lagar/euoriginal.js"
    if args.check:
        if code != dest.read_text("utf8"):
            raise ValueError("Fel i originalindex")
    else:
        dest.write_text(code, encoding="utf8", newline="\n")
