"""Öppna den publicerade webbplatsen i Chromium och WebKit och spara skärmbilder.

python verktyg/oppna.py https://intenze1337.github.io/bankrattsportalen/ BILDER \\
    " main" "lagar.html#lbf/K1P1 #K1P1"

Varje sida anges som adress, mellanslag och väljare för det som ska synas. Provet
faller om innehållet uteblir, om en fil inte kan läsas, om ett skript stannar eller
om sidan är bredare än skärmen. Svarar servern att den är tillfälligt ur funktion
öppnas sidan på nytt, högst två gånger. En fil som saknas ger fel direkt.
"""

import argparse
from pathlib import Path
import sys
import time

from playwright.sync_api import Error, sync_playwright

__version__ = "2026.12.25"

ENGINES = ("chromium", "webkit")
SCREENS = {"bred": (1280, 900), "smal": (390, 844)}
WAITS = (0, 20, 60)
TEMPORARY = (429, 500, 502, 503, 504)


def visit(page, url, selector):
    """Felen på sidan och om servern svarade att den var tillfälligt ur funktion."""
    faults, codes = [], set()
    page.on("pageerror", lambda exc: faults.append(f"Skriptfel: {exc}"))

    def answer(response):
        if response.status >= 400:
            codes.add(response.status)
            faults.append(f"Svar {response.status}: {response.url}")

    page.on("response", answer)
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
    return faults, bool(codes.intersection(TEMPORARY))


def check(browser, url, selector, screen, picture=None, pause=time.sleep):
    faults = []
    for wait in WAITS:
        if wait:
            print(f"{'; '.join(faults)}. Öppnar igen om {wait} sekunder.", flush=True)
            pause(wait)
        width, height = SCREENS[screen]
        # Ny profil varje gång, som ett första besök.
        page = browser.new_page(
            viewport={"width": width, "height": height}, device_scale_factor=2
        )
        faults, temporary = visit(page, url, selector)
        if picture:
            page.screenshot(path=picture)
        page.close()
        if not temporary:
            break
    return faults


def main(site, folder, pages, engines):
    folder.mkdir(parents=True, exist_ok=True)
    bad = 0
    with sync_playwright() as pw:
        for engine in engines:
            browser = getattr(pw, engine).launch()
            for number, entry in enumerate(pages, 1):
                address, _, selector = entry.partition(" ")
                for screen in SCREENS:
                    picture = folder / f"{number}-{engine}-{screen}.png"
                    faults = check(browser, site + address, selector, screen, picture)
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
