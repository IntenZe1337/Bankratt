"""Vänta tills webbplatsen visar samma filer som arbetskopian. Ändrar ingenting.

Kör från projektroten: python verktyg/publicerad.py
En läsare jämförs med: python verktyg/publicerad.py --rot ../oup-lasare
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

__version__ = "2026.12.25"

ROOT = Path(__file__).resolve().parents[1]
OWNER = "https://intenze1337.github.io/"
# Dokumentation, tester och verktyg används inte av webbläsaren.
KINDS = {".md", ".py", ".yml", ".txt", ".csv", ".gitignore", ".nojekyll"}
FOLDERS = {".github", "dokument", "granskning", "tester", "tests", "tools", "verktyg"}


def files(root):
    """Filer som webbläsaren kan hämta."""
    names = subprocess.run(
        ["git", "ls-files", "-z"], cwd=root, check=True, capture_output=True
    ).stdout.decode("utf8")
    return sorted(
        name
        for name in names.split("\0")
        if name
        and (path := Path(name)).parts[0] not in FOLDERS
        and (path.suffix or path.name) not in KINDS
    )


def differs(root, site, name, mark):
    request = Request(
        f"{site}{quote(name)}?kontroll={mark}", headers={"Cache-Control": "no-cache"}
    )
    try:
        with urlopen(request, timeout=30) as answer:
            return answer.read() != (root / name).read_bytes()
    except (URLError, TimeoutError, ConnectionError):
        return True


def main(root, site, minutes):
    left, stop = files(root), time.monotonic() + minutes * 60
    count = len(left)
    if not count:
        raise ValueError("Inga filer att jämföra")
    while True:
        mark = int(time.time())
        with ThreadPoolExecutor(6) as pool:
            result = list(pool.map(lambda n: differs(root, site, n, mark), left))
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
    cli.add_argument("url", nargs="?", help="Publicerad rotadress")
    cli.add_argument("--rot", type=Path, default=ROOT, help="Kodförrådets mapp")
    cli.add_argument("--minuter", type=float, default=12)
    args = cli.parse_args()
    folder = args.rot.resolve()
    sys.exit(main(folder, args.url or f"{OWNER}{folder.name}/", args.minuter))
