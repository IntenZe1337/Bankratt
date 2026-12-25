"""Öppna den publicerade webbplatsen i Chromium och WebKit och spara skärmbilder.

python verktyg/oppna.py https://intenze1337.github.io/bankrattsportalen/ BILDER \\
    " main" "lagar.html#lbf/K1P1 #K1P1"

Varje sida anges som adress, mellanslag och väljare för det som ska synas. Provet
faller om innehållet uteblir, om en fil inte kan läsas, om ett skript stannar eller
om sidan är bredare än skärmen.
"""

import argparse
from pathlib import Path
import sys

from playwright.sync_api import Error, sync_playwright

__version__ = "2026.12.25"

ENGINES = ("chromium", "webkit")
SCREENS = {"bred": (1280, 900), "smal": (390, 844)}


def visit(page, url, selector):
    faults = []
    page.on("pageerror", lambda exc: faults.append(f"Skriptfel: {exc}"))
    page.on(
        "response",
        lambda r: r.status >= 400 and faults.append(f"Svar {r.status}: {r.url}"),
    )
    try:
        page.goto(url, timeout=90000)
        target = page.locator(selector).first
        target.wait_for(state="visible", timeout=90000)
        page.wait_for_load_state("networkidle", timeout=90000)
        if len(target.inner_text().strip()) < 10:
            faults.append(f"{selector} saknar text")
        root = "document.documentElement"
        wide = page.evaluate(f"{root}.scrollWidth - {root}.clientWidth")
        if wide > 1:
            faults.append(f"Sidan är {wide} bildpunkter bredare än skärmen")
    except Error as exc:
        faults.append(str(exc).splitlines()[0])
    return faults


def main(site, folder, pages, engines):
    folder.mkdir(parents=True, exist_ok=True)
    bad = 0
    with sync_playwright() as pw:
        for engine in engines:
            browser = getattr(pw, engine).launch()
            for number, entry in enumerate(pages, 1):
                address, _, selector = entry.partition(" ")
                for screen, (width, height) in SCREENS.items():
                    # Ny profil varje gång, som ett första besök.
                    page = browser.new_page(
                        viewport={"width": width, "height": height},
                        device_scale_factor=2,
                    )
                    faults = visit(page, site + address, selector)
                    page.screenshot(path=folder / f"{number}-{engine}-{screen}.png")
                    page.close()
                    bad += bool(faults)
                    state = "; ".join(faults) or "OK"
                    print(f"{engine}, {screen}, /{address}: {state}", flush=True)
            browser.close()
    return int(bool(bad))


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("url", help="Webbplatsens rotadress")
    cli.add_argument("mapp", type=Path, help="Mapp för skärmbilder")
    cli.add_argument("sidor", nargs="+", help="Adress, mellanslag, väljare")
    cli.add_argument("--motor", choices=ENGINES, help="Bara en webbläsare")
    args = cli.parse_args()
    engines = [args.motor] if args.motor else ENGINES
    sys.exit(main(args.url, args.mapp, args.sidor, engines))
