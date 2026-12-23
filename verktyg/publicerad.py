"""Vänta tills webbplatsen visar samma filer som arbetskopian. Ändrar ingenting.

Kör från projektroten: python verktyg/publicerad.py
"""

import argparse
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import subprocess
import sys
import time
from urllib.error import URLError
from urllib.parse import quote
from urllib.request import Request, urlopen

__version__ = "2026.12.23"

ROOT = Path(__file__).resolve().parents[1]
SITE = "https://intenze1337.github.io/bankrattsportalen/"


def files():
    """Filer som webbläsaren hämtar. Dokumentation och verktyg ingår inte."""
    names = subprocess.run(
        ["git", "ls-files", "-z"], cwd=ROOT, check=True, capture_output=True
    ).stdout.decode("utf8")
    kinds = {".html", ".js", ".css", ".svg"}
    return sorted(n for n in names.split("\0") if Path(n).suffix in kinds)


def differs(site, name, mark):
    request = Request(
        f"{site}{quote(name)}?kontroll={mark}", headers={"Cache-Control": "no-cache"}
    )
    try:
        with urlopen(request, timeout=30) as answer:
            return answer.read() != (ROOT / name).read_bytes()
    except (URLError, TimeoutError, ConnectionError):
        return True


def main(site, minutes):
    left, stop = files(), time.monotonic() + minutes * 60
    count = len(left)
    if not count:
        raise ValueError("Inga filer att jämföra")
    while True:
        mark = int(time.time())
        with ThreadPoolExecutor(6) as pool:
            result = list(pool.map(lambda name: differs(site, name, mark), left))
        left = [name for name, wrong in zip(left, result) if wrong]
        if not left:
            print(f"Publicerat: {count} filer stämmer på {site}")
            return 0
        if time.monotonic() > stop:
            print(f"{len(left)} filer avviker eller kunde inte läsas:", *left, sep="\n")
            return 1
        print(f"Väntar på {len(left)} filer.", flush=True)
        time.sleep(15)


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument("url", nargs="?", default=SITE, help="Publicerad rotadress")
    cli.add_argument("--minuter", type=float, default=12)
    args = cli.parse_args()
    sys.exit(main(args.url, args.minuter))
