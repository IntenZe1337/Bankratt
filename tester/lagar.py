"""Kör från repots rot med lokal HTTP-server eller angiven rotadress."""

import argparse
from datetime import datetime
import functools
import http.server
import json
from pathlib import Path
import re
import sys
import threading
from playwright.sync_api import sync_playwright, expect

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "verktyg"))
import oppna  # noqa: E402


__version__ = "2026.12.23.post1"


class TestServer(http.server.ThreadingHTTPServer):
    # Portalens parallella resursanrop och Playwrights route.fetch delar kön.
    request_queue_size = 64


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def check_opening(browser):
    """Ett tillfälligt serverfel prövas om. En fil som saknas ger fel direkt."""
    asked = []

    class Unsteady(Handler):
        def do_GET(self):
            asked.append(self.path)
            status, body = 200, b""
            if self.path in ("/", "/saknas"):
                script = "/borta.js" if self.path == "/saknas" else "/a.js"
                body = f"<main>Text som syns</main><script src={script}></script>"
                body = body.encode()
            elif self.path == "/borta.js":
                status = 404
            elif self.path == "/a.js" and asked.count("/a.js") <= down:
                status = 503
            self.send_response(status)
            kind = "text/javascript" if self.path.endswith(".js") else "text/html"
            self.send_header("Content-Type", kind)
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

    server = TestServer(("127.0.0.1", 0), Unsteady)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    root = f"http://127.0.0.1:{server.server_port}/"
    for path, down, count, fault in (
        ("", 1, 1, None),
        ("", 9, 2, "Svar 503"),
        ("saknas", 0, 0, "Svar 404"),
    ):
        asked.clear()
        pauses = []
        faults = oppna.check(browser, root + path, "main", "smal", pause=pauses.append)
        assert len(pauses) == count, (path, down, pauses)
        assert any(fault in x for x in faults) if fault else not faults, faults
    server.shutdown()
    print("Kontroll av publicerad sida OK", browser.browser_type.name, flush=True)


def check_theme(browser, url):
    """Startsidan och lagläsaren börjar ljust och minns sina val var för sig."""
    for scheme in ("dark", "light"):
        page = browser.new_page(color_scheme=scheme)
        html = page.locator("html")
        theme = page.locator("button.theme")
        page.goto(url)
        expect(html).to_have_attribute("data-theme", "light")
        expect(theme).to_have_accessible_name("Använd mörkt läge")
        theme.click()
        page.reload()
        expect(html).to_have_attribute("data-theme", "dark")
        page.locator('.catalog a.source[href="lagar.html#lbf"]').click()
        expect(page.locator("article.selected")).to_be_visible()
        expect(html).to_have_attribute("data-theme", "light")
        expect(theme).to_have_accessible_name("Använd mörkt läge")
        expect(page.locator("article.selected")).to_have_css(
            "background-color", "rgb(255, 254, 250)"
        )
        theme.click()
        page.reload()
        expect(html).to_have_attribute("data-theme", "dark")
        expect(theme).to_have_accessible_name("Använd ljust läge")
        theme.click()
        page.goto(url)
        expect(html).to_have_attribute("data-theme", "dark")
        page.goto(url + "lagar.html#lbf/K13P3")
        expect(html).to_have_attribute("data-theme", "light")
        page.close()
        print("Separat ljust förval OK", browser.browser_type.name, scheme, flush=True)


def check_quotes(page, click):
    """En tidigare namnform ska fungera utan att försvaga källkontrollen."""
    loc = page.locator
    identity = "lbf/K13P3@2026-12-18"
    key = "fmr:lagar:v1:" + identity

    def collect():
        click('.selected button:text-is("Citera")')
        click('#detail button:text-is("Lägg i citatsamling")')
        expect(loc("#modalHeading")).to_have_text("Sparat i webbläsaren")
        click("#dismiss")

    def restore(row):
        click("#saved")
        click("#detail summary")
        page.fill("#detail textarea", json.dumps([row]))
        click('#detail button:text-is("Läs in från text")')

    def stored():
        return page.evaluate("k=>JSON.parse(localStorage.getItem(k))", key)

    collect()
    current = stored()
    assert current["star"] and current["note"]
    old = stored()
    source = old["quote"]["source"]
    assert source.startswith("Lagen (2004:297)")
    old["quote"]["source"] = source.replace("Lagen (", "Lag (", 1)
    page.evaluate("([k,v])=>localStorage.setItem(k,JSON.stringify(v))", [key, old])
    collect()
    assert stored() == current
    page.evaluate("k=>localStorage.removeItem(k)", key)
    quote = dict(old["quote"], source=old["quote"]["source"] + "x")
    restore(dict(old, id=identity, quote=quote))
    expect(loc("#modalHeading")).to_have_text("Återläsning avbruten")
    assert stored() is None
    click("#dismiss")
    restore(dict(old, id=identity))
    expect(loc("#detail")).to_contain_text("1 återlästa")
    assert stored() == current
    click("#dismiss")
    # Ett citat från ett tidigare underlag godtas om lagen känner till ändringen.
    for act, accepted in (("2026:1080", True), ("2099:1", False)):
        page.evaluate("k=>localStorage.removeItem(k)", key)
        earlier = source.replace("underlag t.o.m. 2026:2211", "underlag t.o.m. " + act)
        assert earlier != source
        restore(dict(old, id=identity, quote=dict(old["quote"], source=earlier)))
        if accepted:
            expect(loc("#detail")).to_contain_text("1 återlästa")
            assert stored() == current
        else:
            expect(loc("#modalHeading")).to_have_text("Återläsning avbruten")
            assert stored() is None
        click("#dismiss")
    page.evaluate("([k,v])=>localStorage.setItem(k,JSON.stringify(v))", [key, current])


def check_columns(page, click, width):
    """Laglydelsen får aldrig trycka ned nästa kommentar."""
    entry = page.locator(".reading-entry").first
    law = entry.locator(".law-frame")
    comment = entry.locator(".reading-comments")
    expect(comment.locator("h4")).to_have_text("Författningskommentar")
    expect(law.locator("h4")).to_have_text("Laglydelse")
    if width < 600:
        expect(law).to_be_hidden()
    else:
        left, right = law.bounding_box(), comment.bounding_box()
        assert left["x"] + left["width"] < right["x"]
        assert abs(left["y"] - right["y"]) < 2
        # Även en mycket längre lagtext ska bara rulla i den egna spalten.
        assert entry.evaluate("""e=>{
          const box=e.querySelector('.law-frame'), text=box.querySelector('.quote');
          const before=e.offsetHeight, original=text.textContent;
          text.textContent=original.repeat(40);
          const fits=box.scrollHeight>box.clientHeight && e.offsetHeight===before;
          text.textContent=original;
          return fits;
        }""")
    scroll = page.locator(".reading-scroll")
    assert scroll.evaluate("el=>el.scrollWidth<=el.clientWidth+1")
    before = scroll.evaluate("el=>el.scrollTop")
    click(".reading-entry .show-law")
    expanded = page.locator("dialog.law-preview")
    expect(expanded).to_be_visible()
    expect(expanded.locator(".reading-source")).to_contain_text("SFS 2004:297")
    expect(expanded.locator(".quote")).to_contain_text("Ett kreditinstitut")
    if width < 600:
        click(".law-preview button")
    else:
        page.keyboard.press("Escape")
    expect(expanded).to_have_count(0)
    expect(entry.locator(".show-law")).to_be_focused()
    assert abs(scroll.evaluate("el=>el.scrollTop") - before) <= 1


def check_portal_faq(page, click):
    """Prova FAQ från huvudmenyn, sökrutan och en direktlänk."""
    loc = page.locator
    nav = loc("header nav a")
    assert nav.all_text_contents() == [
        "Rättskällor", "Ämnesområden", "Läroböcker", "Lexikon", "FAQ"
    ]
    assert nav.evaluate_all("""aa=>aa.every((a,i)=>{
        const box=a.getBoundingClientRect();
        return box.top===aa[0].getBoundingClientRect().top &&
          (!i || box.left>=aa[i-1].getBoundingClientRect().right) &&
          box.right<=innerWidth && a.scrollWidth<=a.clientWidth+1;
    })""")
    click('nav a[href="#faq"]')
    expect(loc(".view:visible")).to_have_id("faq")
    expect(loc('nav a[aria-current="page"]')).to_have_text("FAQ")
    expect(loc("h1")).to_have_text("Vanliga frågor")
    expect(loc("#faq .readmore")).to_have_count(5)
    expect(loc("#faq details[open]")).to_have_count(0)
    click("#faq-forhandsvisning summary")
    expect(loc("#faq-forhandsvisning p")).to_contain_text("Tabb")
    click("#faq-forhandsvisning summary")
    expect(loc("#faq-forarbeten p")).to_contain_text(
        "Förarbetsförteckningarna är inte fullständiga."
    )
    click("#faq-overvaganden summary")
    expect(loc("#faq-overvaganden p")).to_be_visible()
    loc("#faq-overvaganden summary").press("Enter")
    expect(loc("#faq-overvaganden p")).to_be_hidden()
    page.go_back()
    expect(loc(".view:visible")).to_have_id("rattskallor")
    page.fill("#q", "regeringens överväganden")
    click('#hits a[href="#faq-overvaganden"]')
    expect(loc("#faq-overvaganden p")).to_be_in_viewport()
    page.reload()
    expect(loc("#faq-overvaganden p")).to_be_in_viewport()
    assert loc("#faq a[href^='#']").evaluate_all(
        "aa=>aa.every(a=>document.getElementById(a.hash.slice(1)))"
    )
    click('nav a[href="#rattskallor"]')


def check_actors(page, click):
    """Aktörerna nås från menyn, sökrutan och med direktlänk."""
    loc = page.locator
    click('nav a[href="#aktorer"]')
    expect(loc(".view:visible")).to_have_id("aktorer")
    expect(loc('nav a[aria-current="page"]')).to_have_text("Lexikon")
    expect(loc("h1")).to_have_text("Aktörer")
    expect(loc(".eyebrow")).to_have_text("Lexikon")
    assert loc("#aktorer dl > div").evaluate_all("""rows=>rows.length>40 &&
      new Set(rows.map(r=>r.id)).size===rows.length &&
      rows.every(r=>/^aktor-[a-z-]+$/.test(r.id) && r.querySelector('dd').textContent &&
        r.querySelector('dt a').protocol==='https:')""")
    for query, target in (
        ("Riksbanken", "#aktor-riksbanken"),
        ("EBA", "#aktor-eba"),
        ("Bokföringsnämnden", "#aktor-redovisning-revision"),
        ("Finanstilsynet Norge", "#aktor-norge"),
    ):
        page.fill("#q", query)
        expect(loc("#hits a").first).to_have_attribute("href", target)
    click("#hits a")
    expect(loc("#aktor-norge dd")).to_be_in_viewport()
    page.reload()
    expect(loc("#aktor-norge dd")).to_be_in_viewport()
    click('nav a[href="#rattskallor"]')


def check_concepts(page, click):
    """Begreppen nås från växlaren, sökrutan och med direktlänk och har alltid källa."""
    loc = page.locator
    click('nav a[href="#aktorer"]')
    click('#aktorer .lexikon-switch a[href="#begrepp"]')
    expect(loc(".view:visible")).to_have_id("begrepp")
    expect(loc('nav a[aria-current="page"]')).to_have_text("Lexikon")
    expect(loc('.lexikon-switch:visible [aria-current="page"]')).to_have_text("Begrepp")
    expect(loc("h1")).to_have_text("Begrepp")
    expect(loc(".eyebrow")).to_have_text("Lexikon")
    assert loc("#begrepp dl > div").evaluate_all("""rows=>rows.length>100 &&
      new Set(rows.map(r=>r.id)).size===rows.length &&
      new Set(rows.map(r=>r.querySelector('dt').firstChild.textContent.trim())).size===rows.length &&
      rows.every(r=>/^begrepp-[a-z0-9-]+$/.test(r.id) && r.querySelector('dd p').textContent &&
        r.querySelector('.refs a[href]'))""")
    # Interna länkar ska leda till något som finns på sidan.
    assert loc('#begrepp a[href^="#"]').evaluate_all(
        "aa=>aa.length>20 && aa.every(a=>document.getElementById(a.hash.slice(1)))"
    )
    assert loc(".lexikon-groups a").count() == loc("#begrepp > section").count()
    click(".lexikon-groups li:last-child a")
    expect(loc("#begrepp > section").last).to_be_in_viewport()
    for query, target in (
        ("LCR", "#begrepp-lcr"),
        ("liquidity coverage ratio", "#begrepp-lcr"),
        ("Fallissemang", "#begrepp-fallissemang"),
        ("default", "#begrepp-fallissemang"),
        ("MREL", "#begrepp-mrel"),
    ):
        page.fill("#q", query)
        expect(loc("#hits a").first).to_have_attribute("href", target)
    # Ett avsnitt i översikterna kommer före begreppet med samma namn.
    page.fill("#q", "Kapitalbas")
    expect(loc("#hits a").nth(0)).to_have_attribute("href", "#kapitalbas")
    expect(loc("#hits a").nth(1)).to_have_attribute("href", "#begrepp-kapitalbas")
    page.fill("#q", "MREL")
    click("#hits a")
    expect(loc("#begrepp-mrel dd")).to_be_in_viewport()
    page.reload()
    expect(loc("#begrepp-mrel dd")).to_be_in_viewport()
    click('.lexikon-switch:visible a[href="#aktorer"]')
    expect(loc(".view:visible")).to_have_id("aktorer")
    click('nav a[href="#rattskallor"]')


def check_ecb(page, crr):
    """PDF-sidor, kapitelbundna punkter och ämnen har skilda mål i ECB-guiden."""
    links = page.locator("#hits a")
    targets = {
        "ECB": ["top"],
        "ECB 154": ["p154"],
        "ECB guide to internal models PDF-sida 154": ["p154"],
        "ECB sida 374": ["p374"],
        "ECB sida 375": [],
        "ECB principer": ["find-principles"],
        "ECB övergripande principer": ["find-principles"],
        "ECB granskningsmatris": ["find-matrix"],
        "ECB matris 178": ["find-matrix-178"],
        "ECB kreditrisk": ["find-credit"],
        "ECB credit risk": ["find-credit"],
        "ECB IRK": ["find-credit"],
        "ECB kreditrisk 154": ["credit-154"],
        "ecb  154  KREDITRISK": ["credit-154"],
        "ECB kreditrisk punkt 311": ["credit-311"],
        "ECB kreditrisk 312": [],
        "ECB punkt 324": [],
        "ECB punkt 325": ["credit-325"],
        "ECB credit risk 335": ["credit-335"],
        "ECB punkt 336": [],
        "ECB punkt 0": [],
        "ECB förord 9": ["foreword-9"],
        "ECB principer 101": ["principles-101"],
        "ECB motpartskreditrisk 125": ["counterparty-125"],
        "ECB marknadsrisk 184": ["market2-184", "market3-184"],
        "ECB marknadsrisk 185": ["market2-185"],
        "ECB marknadsrisk CRR3 185": [],
        "ECB punkt 191 marknadsrisk CRR2": ["market2-191"],
        "ECB punkt 154": ["credit-154", "market2-154", "market3-154"],
        "ECB PD calibration": ["find-pd"],
        "ECB PD-kalibrering": ["find-pd"],
        "ECB PD": ["find-pd"],
        "ECB artikel 178": ["find-178"],
        "ECB Article 178 CRR": ["find-178"],
        "ECB artikel 154": [],
        "ECB LGD downturn": ["find-lgd"],
        "ECB downturn LGD": ["find-lgd"],
        "ECB LGD vid ekonomisk nedgång": ["find-lgd"],
        "ECB LGD": ["find-lgd"],
        "ECB försiktighetsmarginal": ["find-moc"],
        "ECB margin of conservatism": ["find-moc"],
        "ECB MoC": ["find-moc"],
        "ECB egna bedömningar": ["find-own"],
        "ECB own assessments": ["find-own"],
        "ECB AI": ["find-own"],
        "ECB AI-bedömningar": ["find-own"],
    }
    for query, suffixes in targets.items():
        page.fill("#q", query)
        actual = links.evaluate_all("aa=>aa.map(a=>a.href)")
        assert actual == [crr + "#ecb-" + s for s in suffixes], (query, actual)
    page.fill("#q", "ECB punkt 154")
    page.press("#q", "Enter")
    expect(links.first).to_be_focused()
    expect(links.locator("strong")).to_have_text([
        "Kreditrisk · punkt 154",
        "Marknadsrisk CRR2 · punkt 154",
        "Marknadsrisk CRR3 · punkt 154",
    ])
    page.keyboard.press("Escape")


def check_faq(page, click):
    """Kontrollera metodförklaringar och originalkällor för den valda lagen."""
    loc = page.locator
    expect(loc("#info")).to_have_text("Källor och FAQ")
    click("#info")
    expect(loc("#modalHeading")).to_have_text("Källor och FAQ")
    expect(loc(".faq details[open]")).to_have_count(0)
    method = loc(".faq details").filter(has_text="Hur kopplas")
    question = method.locator("summary")
    question.press("Enter")
    expect(method.locator("p").first).to_be_visible()
    expect(method).to_contain_text("rubriker")
    expect(method).to_contain_text("proposition")
    question.press("Space")
    expect(method.locator("p").first).to_be_hidden()
    expect(loc(".faq a").first).to_have_attribute(
        "href", page.evaluate("bankrattLagar.lbf.url")
    )
    expect(loc(".faq a")).to_have_count(4)
    click("#dismiss")
    click("#menu")
    click('dialog button:text-is("Källor och FAQ")')
    expect(loc(".faq")).to_be_visible()
    click("#dismiss")


def check_reasons(page, click):
    """Kontrollera citat, avsnittsintervall, osäker hänvisning och sökmarkering."""
    loc = page.locator
    page.fill("#jumpbox", "15:14")
    page.press("#jumpbox", "Enter")
    expect(loc(".selected")).to_have_attribute("data-id", "K15P14")
    click(".selected .all-comments")
    ref = loc(".reading-quote .reason-cite")
    expect(ref).to_have_text("avsnitt 4.8")
    quote = loc(".reading-quote .quote").last
    original = quote.text_content()
    click(".reason-cite")
    expect(ref).to_have_attribute("aria-expanded", "true")
    expect(loc(".reason-preview")).to_contain_text("Preskription och verkställighet")
    expect(loc(".reason-preview a")).to_have_attribute(
        "href",
        "https://data.riksdagen.se/fil/DEA9C05B-CFA0-4940-AE0B-C0171EF91E48#page=63",
    )
    click(".reason-cite")
    expect(quote).to_have_text(original)
    click("#dismiss")
    click('.selected button:text-is("Historik och kommentar")')
    expect(loc("#detail")).not_to_contain_text("Utdrag ur kommentaren")
    expect(loc("#detail")).not_to_contain_text("Radbrytningar har anpassats")
    click(".historyGrid .reason-cite")
    expect(loc(".reason-preview a")).to_contain_text("2014/15:57")
    click("#dismiss")
    page.fill("#query", '"avsnitt 4.8"')
    loc("#scope").select_option("comment")
    click('#list button:has-text("15 kap. 14 §")')
    expect(loc(".reason-cite mark")).to_be_in_viewport()
    click(".reason-cite")
    expect(loc(".reason-preview a")).to_be_visible()
    click('dialog button:text-is("Till träfflistan")')
    loc("#scope").select_option("all")
    page.fill("#query", "")
    page.fill("#jumpbox", "14:1 a")
    page.press("#jumpbox", "Enter")
    expect(loc(".selected")).to_have_attribute("data-id", "K14P1a")
    click(".selected .all-comments")
    click('.reason-cite:has-text("12.4.2")')
    panel = loc(".reason-preview:visible")
    expect(panel).to_contain_text("kunde inte beläggas")
    expect(panel.locator("a").first).to_have_attribute(
        "href",
        loc(".reading-quote:has(.reason-preview:visible) > a").get_attribute("href"),
    )
    expect(panel).to_contain_text("Avsnitt 15.3")
    click("#dismiss")


def run(browser, url, width):
    context = browser.new_context(
        viewport=dict(width=width, height=847),
        is_mobile=width < 600,
        has_touch=width < 600,
        color_scheme="light",
    )
    # Dagens datum styr vilken lydelse som öppnas. Håll provet oberoende av klockan.
    context.clock.set_fixed_time(datetime.fromisoformat("2026-12-22T12:00:00+01:00"))
    page = context.new_page()
    page.set_default_timeout(6500)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    loc = page.locator

    def click(selector):
        item = loc(selector).first
        if width < 600:
            item.tap()
        else:
            item.click()

    def chosen(key):
        expect(loc(".pane.active .selected")).to_have_attribute("data-id", key)
        page.wait_for_timeout(70)
        assert page.evaluate("""() => {
          const rect = document.querySelector('.active .selected')
            .getBoundingClientRect();
          const box = document.querySelector('.active .scroll').getBoundingClientRect();
          return rect.top >= box.top-2 && rect.top < box.bottom;
        }"""), (key, page.url)

    def layout():
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert not page.evaluate("""()=>[...document.querySelectorAll(
            '.pane,.scroll,#desk,.mast,.tools,#comparebar, .reading, .arthead')]
          .filter(e=>e.scrollWidth>e.clientWidth+2)
          .map(e=>[e.className,e.scrollWidth,e.clientWidth])""")

    page.goto(url)
    expect(loc(".view:visible")).to_have_id("rattskallor")
    guidelines = "https://intenze1337.github.io/oup-lasare/#eba-gl-2026-06"
    irk = "https://intenze1337.github.io/crr-rts-lasare/"
    crr = irk + "?portal=bankratt"
    law = "https://intenze1337.github.io/tillsynslagen-lasare/#tillsynslagen"
    expect(loc("[data-module=irk]")).to_have_attribute("href", irk + "#start")
    for selector, href in (("law", law), ("crr", crr + "#crr-top")):
        expect(loc(f"[data-module={selector}]")).to_have_attribute("href", href)
        expect(loc(f'.catalog .source[href="{href}"]')).to_have_count(1)
    assert page.evaluate("""() => [...document.links].every(a =>
      !a.pathname.endsWith('/crr-rts-lasare/') ||
      (new URL(a.href).searchParams.get('portal') === 'bankratt') ===
        /^#(crr|dcrd|d529|d439|gdod|gpd|hval|gdt|d171|d930|d598|d183|i100|ecb|gcrm)-/.test(a.hash))""")
    for selector in ("[data-module=oup]", "#riktlinjer-oup + a", "#oup .related a"):
        expect(loc(selector).first).to_have_attribute("href", guidelines)
    expect(loc("#oup h3 a")).to_have_attribute("href", "#oup-delar")
    expect(loc('[aria-labelledby="book-oup"] li a')).to_have_count(21)
    expect(loc("#faq-oup a")).to_have_count(2)
    expect(loc('nav a[aria-current="page"]')).to_have_attribute("href", "#rattskallor")
    expect(loc("#rattskallor .source-intro")).to_have_count(0)
    expect(loc("#rattskallor .fallback + .catalog")).to_be_visible()
    expect(loc(".quick, .parallel")).to_have_count(0)
    expect(loc("#foreskrifter")).not_to_contain_text("FI:s kategori Bank och kredit")
    assert loc("footer").inner_text().startswith("Version: ")
    assert "Rättskällor och fördjupning" not in loc("footer").inner_text()
    names = ["LBF", "Tillsynslagen", "Förvaltningslagen"]
    # Buffertlagen har inga parallelluppställningar.
    expect(loc("#forarbeten .source")).to_have_text(
        [*names[:2], "Buffertlagen", names[2]]
    )
    tables = loc("#parallelluppstallningar .source")
    expect(tables).to_have_text([*names, "Samtliga"])
    for i, key in enumerate(("lbf", "tillsynslagen", "fl", "alla")):
        expect(tables.nth(i)).to_have_attribute(
            "href", law.split("#")[0] + "#parallelluppstallningar/" + key
        )
    expect(
        loc(".catalog .related, .catalog .longname, .catalog a:not(.source)")
    ).to_have_count(0)
    assert loc(".catalog .source").evaluate_all(
        "aa=>aa.length>0 && aa.every(a=>a.textContent.trim()==="
        "a.querySelector('strong').textContent.trim())"
    )
    # Förordningarna anges med typ och nummer, utom tillsynsförordningen.
    delegated, implementing = (
        "Delegerad förordning (EU) ",
        "Genomförandeförordning (EU) ",
    )
    expect(loc("#eu-forordningar .source")).to_have_text(
        [
            "Tillsynsförordningen (CRR)",
            delegated + "nr 183/2014",
            delegated + "nr 529/2014",
            implementing + "2016/100",
            delegated + "2018/171",
            delegated + "2021/598",
            delegated + "2021/930",
            delegated + "2022/439",
        ]
    )
    assert loc('.catalog .source[href*="CELEX:3"]').evaluate_all(
        "aa=>aa.length===4 && aa.every(a=>a.textContent.endsWith(' '+a.dataset.ref))"
    )
    click('nav a[href="#amnesomraden"]')
    expect(loc(".view:visible")).to_have_id("amnesomraden")
    page.go_back()
    expect(loc(".view:visible")).to_have_id("rattskallor")
    check_portal_faq(page, click)
    check_actors(page, click)
    check_concepts(page, click)
    page.evaluate("""localStorage.setItem('irk-test','test')""")
    for route in [
        "amnesomraden",
        "rattskallor",
        "larobocker",
        "aktorer",
        "begrepp",
        "faq",
        "tillstand",
        "kapitaltackning",
    ]:
        page.goto(url + "#" + route)
        expect(loc("#" + route)).to_be_visible()
        layout()
    # Varje fråga i översikterna ska besvaras direkt under frågan.
    for route in ["kapitaltackning", "tillstand"]:
        assert loc(f"#{route} details").evaluate_all(
            "dd=>dd.every(d=>d.querySelector('summary').nextElementSibling.matches('.short-answer'))"
        )
        # Förbehållen samlas i FAQ och nås från varje översikt.
        expect(loc(f'#{route} .guide-foot a[href="#faq-underlag"]')).to_have_count(1)
        expect(loc(f"#{route}")).not_to_contain_text("AI-genererad")
        assert loc(f"#{route} .refs.grouped > div").evaluate_all(
            "dd=>dd.length>0 && dd.every(d=>d.querySelector('strong') && d.children.length>1)"
        )
    expect(loc("#faq-ai")).to_contain_text("AI-genererade")
    # Förkortningarna ska gå att nå från översikterna.
    page.goto(url + "#kapitaltackning")
    click('#kapitaltackning a[href="#faq-forkortningar"]')
    expect(loc("#faq-forkortningar dt")).to_have_count(16)
    expect(loc("#faq-forkortningar dl")).to_be_visible()
    layout()
    assert not loc(".pending a,.upcoming a,.pending button,.upcoming button").count()
    assert loc(".books:not(.manuals) .book li a").count() == 31
    assert loc(".manuals .book li a").count() == 34
    check_ecb(page, crr)
    checked = {
        "FAQ": ["#faq"],
        "Vanliga frågor": ["#faq"],
        "LBF": ["#lbf"],
        "FL": ["#fl"],
        "Förvaltningslagen": ["#fl"],
        "SFS 2017:900": ["#fl"],
        "FL förarbeten": ["#fl/forarbeten"],
        "FL 25": ["#fl/P25"],
        "25 § i förvaltningslagen": ["#fl/P25"],
        "5 § andra stycket FL": ["#fl/P5!s2"],
        "Buffertlagen": ["#buffertlagen"],
        "SFS 2014:966": ["#buffertlagen"],
        "7 kap. 1 § buffertlagen": ["#buffertlagen/K7P1"],
        "Buffertlagen 7:7 a": ["#buffertlagen/K7P7a"],
        "Buffertlagen 3:3": ["#buffertlagen/K3P3"],
        "Buffertlagen 3:9": [],
        "Buffertlagen förarbeten": ["#buffertlagen/forarbeten"],
        "FL 50 §": [],
        "FL 1:1": [],
        "FFFS": ["#foreskrifter"],
        "FI": ["#aktor-fi", "#foreskrifter"],
        "LBF 13:3": ["#lbf/K13P3"],
        "3 kap. 4 b § LBF": ["#lbf/K3P4b"],
        "LBF 6 b:16": ["#lbf/K6bP16"],
        "15 kap. 7 § i LBF": ["#lbf/K15P7"],
        "LBF 15:999": [],
        "SFS 2004:297": ["#lbf"],
        "575/2013": ["#crr-top"],
        "EBA/GL/2017/16": ["#gpd-top"],
        "EBA/GL/2020/05 punkt 47": ["#gcrm-47"],
        "EBA/GL/2020/05 punkt 48": [],
        "2021/598 bilaga IV": ["#d598-bil4"],
        "2016/100 artikel 13": ["#i100-13"],
        "183/2014 4": ["#d183-4"],
        "Delegerad förordning (EU) nr 529/2014": ["#d529-top"],
        "Genomförandeförordning (EU) 2016/100": ["#i100-top"],
        "Kommissionens delegerade förordning (EU) 2021/598": ["#d598-top"],
        "Riskvikter vid specialutlåning": ["#d598-top"],
        "13:3": ["#lbf/K13P3"],
        "tillsynslagen": ["#tillsynslagen"],
        "tillsynslagen 5:2": ["#K5P2~comment"],
        "2:3": ["#K2P3~comment", "#lbf/K2P3"],
        "5:2": ["#K5P2~comment", "#lbf/K5P2", "#buffertlagen/K5P2"],
        "1a:8": ["#K1aP8~comment"],
        "2:1 c": ["#K2P1c~comment"],
        "CRR 178": ["#crr-178"],
        "ÖUP": ["#eba-gl-2026-06"],
        "SREP": ["#eba-gl-2026-06"],
        "EBA/GL/2026/06": ["#eba-gl-2026-06"],
        "ÖUP 22 b": ["#sv-p22-b"],
        "CRR 92": ["#crr-92"],
        "CRD 104a": ["#dcrd-104a"],
        "ÖUP 37": ["#sv-p37"],
        "P2R": ["#p2r", "#larobok-oup-1-p2r", "#kapital/uppbyggnad"],
        "P2G": ["#p2g", "#larobok-oup-1-p2g", "#kapital/uppbyggnad"],
        "P2R-LR": ["#larobok-oup-1-p2r-lr", "#kapital/uppbyggnad"],
        "P2G LR": ["#larobok-oup-1-p2g-lr", "#kapital/uppbyggnad"],
        "73": ["#sv-p73", "#sv-p73-2"],
        "CRD 27a": ["#dcrd-27a"],
        "Riskaptit och limiter": ["#styrning/riskaptit"],
        "Kapitalkravens uppbyggnad": ["#kapital/uppbyggnad"],
        "Kapitalgolvet år för år": ["#kapital/golv"],
        "En affär, två prövningar": ["#tillstand/forvarv"],
        "Kalibrering": ["#larobok-irk-1-kalibrering"],
        "99:94": [],
        "LBF förarbeten": ["#lbf/forarbeten"],
        "Parallelluppställningar": ["#parallelluppstallningar"],
        "Parallelluppställningar LBF": ["#parallelluppstallningar/lbf"],
        "FL parallelluppställningar": ["#parallelluppstallningar/fl"],
        "Tillsynslagen parallelluppställningar": [
            "#parallelluppstallningar/tillsynslagen"
        ],
    }
    for key, suffix in checked.items():
        page.fill("#q", key)
        actual = loc("#hits a").evaluate_all("aa=>aa.map(a=>a.hash)")
        assert actual == suffix, (key, actual)
    for query, href in (
        ("CRR 178", crr + "&v=20260626#crr-178"),
        ("CRR 2024-07-09 181.1", crr + "&v=20240709#crr-181-1"),
        ("CRD 104a", crr + "#dcrd-104a"),
        ("529/2014", crr + "#d529-top"),
    ):
        page.fill("#q", query)
        expect(loc("#hits a").first).to_have_attribute("href", href)
    assert page.evaluate("""()=>
      window.bankrattLagar.lbf.ids.filter(i=>i[0]==='K').every(id =>
      window.bankrattUppslag('LBF '+id.slice(1).replace('P',':'))[0]?.[3]===id)""")
    assert page.evaluate("""()=>
      [...document.querySelectorAll('a[href^="lagar.html"]')].every(a=>
      a.hash.slice(1).split('~').every(s=>{
        const [slug,ref]=s.split('/'), law=window.bankrattLagar[slug];
        return law && (!ref || ref==='forarbeten' ||
          law.ids.includes(ref.split('@')[0]));
      }))""")
    page.fill("#q", "LBF 13:3")
    page.press("#q", "Enter")
    chosen("K13P3")
    build = loc("#build").text_content()
    assert build.startswith("Byggversion: ") and page.title().endswith(build)
    expect(loc("#lawname")).to_have_text(
        "Lagen (2004:297) om bank- och finansieringsrörelse"
    )
    expect(loc(".mast")).not_to_contain_text("Svenska författningar")
    expect(loc("#jumpbox")).to_have_accessible_name("Paragrafsök")
    expect(loc("#query")).to_have_accessible_name("Fritext i lag och kommentarer")
    page.fill("#jumpbox", "13:999")
    page.press("#jumpbox", "Enter")
    expect(loc("#suggestions")).to_contain_text("Ingen paragraf")
    page.fill("#jumpbox", "3 kap. 4 b § första stycket 2 led b")
    expect(loc("#suggestions button")).to_have_count(1)
    click("#suggestions button")
    expect(loc(".selected")).to_have_attribute("data-id", "K3P4b")
    expect(loc(".selected .targetPart").first).to_be_in_viewport()
    assert "K3P4b!s1p2lb" in page.url
    page.fill("#jumpbox", "13:3")
    click("#jump button")
    chosen("K13P3")
    page.fill("#query", '"Paragrafen motsvarar närmast"')
    loc("#scope").select_option("comment")
    click('#list button:has-text("13 kap. 3 §")')
    expect(loc(".reading-quote mark").first).to_be_in_viewport()
    click('dialog button:text-is("Till träfflistan")')
    expect(loc("#result")).to_be_visible()
    loc("#scope").select_option("all")
    page.fill("#query", "")

    layout()
    assert "om sin verksamhet" in loc(".selected .lawtext").inner_text()
    click(".selected .term")
    expect(loc("dialog")).to_contain_text("bank och kreditmarknadsföretag")
    page.keyboard.press("Escape")
    click(".selected .citations button")
    expect(loc("dialog")).to_contain_text("2013/14:228")
    expect(loc("#detail a").first).to_have_attribute(
        "href", page.evaluate("bankrattLagar.lbf.url") + "#K13P3"
    )
    click("#dismiss")
    check_faq(page, click)
    comments = loc(".selected .all-comments")
    expect(comments).to_have_accessible_name("Alla författningskommentarer")
    click(".selected .all-comments")
    expect(loc("#modalHeading")).to_contain_text("13 kap. 3 §")
    expect(loc(".reading-intro")).to_contain_text("2 kommentarer · äldst först")
    entries = loc(".reading-entry")
    expect(entries).to_have_count(2)
    expect(loc(".reading-quote > .source-note")).to_have_count(0)
    expect(loc(".reading-history")).not_to_contain_text("Maskinellt kopplat")
    check_columns(page, click, width)
    sources = [("2004", "2002/03:139"), ("2014", "2013/14:228")]
    for n, (year, prop) in enumerate(sources):
        expect(entries.nth(n).locator("h3")).to_contain_text(year)
        expect(entries.nth(n)).to_contain_text("Prop. " + prop)
    click(".reading-rail button:last-child")
    expect(entries.last.locator("h3")).to_be_focused()
    assert loc(".reading-scroll").evaluate("el=>el.scrollTop>0")
    top = loc(".reading-scroll").evaluate("el=>el.scrollTop")
    click("#faqShortcut")
    expect(loc(".faq")).to_be_visible()
    page.keyboard.press("Escape")
    expect(loc("#faqShortcut")).to_be_focused()
    # Fokus flyttas innan webbläsaren skickar close, som tar bort rutan.
    expect(loc(".faq-preview")).to_have_count(0)
    assert loc(".reading-scroll").evaluate("el=>el.scrollTop") == top
    page.keyboard.press("Escape")
    expect(loc("dialog")).to_be_hidden()
    expect(loc(".selected")).to_have_attribute("data-id", "K13P3")
    check_reasons(page, click)
    page.fill("#jumpbox", "3:9")
    page.press("#jumpbox", "Enter")
    chosen("K3P9")
    click('.selected button:text-is("Övriga förarbeten")')
    groups = loc(".prep-related section")
    expect(groups).to_have_count(5)
    expect(groups.first.locator("h3")).to_have_text("Vald lydelse · SFS 2018:725")
    expect(groups.first).to_contain_text("Bet. 2017/18:CU25")
    expect(groups.first).to_contain_text("Rskr. 2017/18:306")
    older = groups.filter(has_text="SFS 2005:932")
    expect(older).to_contain_text("Prop. 2004/05:158")
    expect(older).to_contain_text("Prop. 2005/06:25")
    expect(older.locator('a[href$="#page=88"]')).to_contain_text("Avsnitt 7.13")
    click(".prep-related summary")
    expect(loc(".prep-entry[open] a").first).to_be_visible()
    page.keyboard.press("Escape")
    expect(loc("dialog")).to_be_hidden()
    page.fill("#jumpbox", "13:3")
    page.press("#jumpbox", "Enter")
    chosen("K13P3")
    click(".theme")
    assert page.get_attribute("html", "data-theme") == "dark"
    click('.selected button[aria-label^="Bokmärke"]')
    click('.selected button[aria-label^="Anteckning"]')
    page.fill("textarea", "Syntetisk anteckning / test")
    click('dialog button:text-is("Spara")')
    page.reload()
    chosen("K13P3")
    click("#saved")
    expect(loc("dialog")).to_contain_text("Syntetisk anteckning / test")
    click("#dismiss")
    check_quotes(page, click)
    assert page.get_attribute("html", "data-theme") == "dark"
    assert page.evaluate("localStorage.getItem('irk-test')") == "test"
    loc(".versions select").select_option("2027-01-11")
    expect(loc('.selected button[aria-label^="Anteckning"]')).to_have_attribute(
        "aria-pressed", "false"
    )
    page.go_back()
    expect(loc('.selected button[aria-label^="Anteckning"]')).to_have_attribute(
        "aria-pressed", "true"
    )
    page.keyboard.press("/")
    assert page.evaluate("document.activeElement.id") == "query"
    page.fill("#query", '"den samordnande tillsynsmyndigheten"')
    assert loc("#list button").count() >= 2
    page.keyboard.press("F3")
    page.wait_for_timeout(130)
    expect(loc(".selected .term mark").first).to_be_visible()
    assert "".join(loc(".selected mark").all_text_contents()).startswith(
        "den samordnande tillsynsmyndigheten"
    )
    first_url = page.url
    page.keyboard.press("F3")
    page.wait_for_timeout(130)
    assert page.url != first_url
    page.keyboard.press("Shift+F3")
    page.wait_for_timeout(130)
    assert page.url == first_url
    page.fill("#query", "13:999")
    assert loc("#list button").count() == 0
    page.fill("#query", "4:4")
    page.press("#query", "Enter")
    chosen("K4P4")
    click(".selected .dateflag button")
    expect(loc(".pane")).to_have_count(2)
    if width < 746:
        click("#second")
    expect(loc(".pane").nth(1).locator(".selected")).to_contain_text("Upphävd")
    assert not loc(".pane").nth(1).locator(".selected .lawtext").count()
    layout()
    click("#single")
    expect(loc(".pane")).to_have_count(1)
    if width < 881:
        click("#menu")
        click('dialog button:text-is("Ändringar")')
    else:
        click("#changes")
    assert loc("#detail .options button").count() == 11
    click('dialog button:has-text("6 b kap. 16 §")')
    chosen("K6bP16")
    if width < 746:
        click("#second")
        chosen("K6bP16")
    expect(loc(".pane").nth(1).locator(".selected")).to_contain_text(
        "samtidigt lämnas till Finansinspektionen"
    )
    assert (
        "samtidigt lämnas till Finansinspektionen"
        not in loc(".pane").first.locator(".selected").text_content()
    )
    click("#single")
    expect(loc(".pane")).to_have_count(1)
    click("#compare")
    expect(loc(".pane")).to_have_count(2)
    expect(loc("#second")).to_be_visible()
    expect(loc("#second")).to_have_attribute("aria-pressed", "true")
    page.fill("#query", "13:3")
    assert loc("#list button").count() == 2
    click("#list button:nth-child(2)")
    chosen("K13P3")
    assert loc(".pane").first.locator(".selected").get_attribute("data-id") == "K6bP16"
    click("#first")
    chosen("K6bP16")
    click("#single")
    expect(loc(".pane")).to_have_count(1)
    if width < 881:
        click("#toggle")
    page.fill("#filter", "Övergångsbestämmelser")
    click('#chapters a:has-text("2026:1064")')
    chosen("T2026-1064")
    page.goto(url + "lagar.html#lbf/forarbeten")
    expect(loc("dialog")).to_be_visible()
    expect(loc("#detail")).not_to_contain_text("Urval, kontrollera alltid PDF")
    assert loc(".sourceblock").count() == 89
    page.fill("#detail input", "2025/26:253")
    assert loc(".sourceblock").count() == 3
    click("#dismiss")
    page.keyboard.press("Alt+l")
    assert loc("body.focusmode").count()
    page.keyboard.press("Alt+l")
    assert not loc("body.focusmode").count()
    page.goto(url + "lagar.html#lbf/K15P7")
    chosen("K15P7")
    click('.selected button:has-text("Hänvisningar")')
    click('dialog button:text-is("Visa intill")')
    expect(loc(".pane")).to_have_count(2)
    chosen("K15P1")
    page.goto(url + "#ledningsprovning")
    expect(loc("#ledningsprovning")).to_have_attribute("open", "")
    click('#ledningsprovning a[href*="K3P4b"]')
    chosen("K3P4b")
    page.go_back()
    expect(loc("#ledningsprovning")).to_have_attribute("open", "")
    assert not errors, errors
    context.close()
    print("OK", browser.browser_type.name, width, flush=True)


def delayed_law(browser, url):
    """Håll lagtexten i vänteläge tills sökfältens startläge kontrollerats."""
    page = browser.new_page(viewport=dict(width=390, height=847))
    pending = []
    page.route("**/lagar/lbf.js?*", lambda route: pending.append(route))
    page.goto(url + "lagar.html#lbf", wait_until="domcontentloaded")
    expect(page.locator("#panes")).to_contain_text("Hämtar lagtexten")
    for selector in ("#jumpbox", "#query", "#jump button", "#search button"):
        expect(page.locator(selector)).to_be_disabled()
    assert len(pending) == 1
    pending[0].continue_()
    expect(page.locator("#query")).to_be_enabled()
    page.fill("#jumpbox", "6b:16")
    page.press("#jumpbox", "Enter")
    expect(page.locator(".selected")).to_have_attribute("data-id", "K6bP16")
    page.close()
    print(browser.browser_type.name, "fördröjd inläsning OK", flush=True)


def all_chapters(browser, url):
    page = browser.new_page(viewport=dict(width=1160, height=810))
    page.goto(url + "lagar.html#lbf")
    page.wait_for_selector(".selected")
    raw = json.loads(
        (Path(__file__).resolve().parents[1] / "lagar/lbf.js")
        .read_text(encoding="utf-8")
        .split(" = ", 1)[1]
        .strip()[:-1]
    )
    for date in ["2026-12-18", "2027-01-01", "2027-01-11", "2030-01-10"]:
        for chapter in raw["chapters"]:
            rows = [
                r
                for r in raw["rows"]
                if r["chapter"] == chapter
                and r.get("from", "") <= date < r.get("until", "9999")
            ]
            key = rows[0]["id"]
            page.goto(url + "lagar.html#lbf/" + key + "@" + date)
            page.wait_for_function(
                """([id,date])=>document.querySelector('.selected')?.dataset.id===id &&
              document.querySelector('.versions select').value===date""",
                arg=[key, date],
            )
            values = page.locator("article").evaluate_all("""articles=>
              Object.fromEntries(articles.map(a=>[a.dataset.id,
              [...a.querySelectorAll('.lawtext p')]
              .map(p=>p.textContent.trim()).join('\\n\\n')]).filter(([,t])=>t))""")
            assert values == {r["id"]: r["text"] for r in rows}, (date, chapter)
            # Även upphävda paragrafer har kvar sitt nummer och sina kommentarer.
            ids = page.locator("article .all-comments").evaluate_all(
                "buttons=>buttons.map(b=>b.closest('article').dataset.id)"
            )
            expected = {
                r["id"]
                for r in raw["rows"]
                if r["chapter"] == chapter and r["id"].startswith("K")
            }
            assert len(ids) == len(expected) and set(ids) == expected, (date, chapter)
        print("Alla kapitel verifierade", date, flush=True)
    page.goto(url + "lagar.html#lbf/K7P3")
    page.locator('[data-id="K7P3"] .all-comments').click()
    expect(page.locator(".reading-quote > a").first).to_contain_text(
        "Gemensam kommentar · 3–8 §§"
    )
    expect(page.locator(".reading-history")).not_to_contain_text(
        "Kontrollerat textställe"
    )
    page.keyboard.press("Escape")
    # Samma SFS flyttar flera paragrafer ett steg samtidigt.
    page.goto(url + "lagar.html#lbf/K15P1d")
    page.locator('[data-id="K15P1d"] .all-comments').click()
    expect(page.locator(".reading-entry")).to_have_count(2)
    expect(page.locator(".reading-entry h3").first).to_contain_text("då 15 kap. 1 c §")
    expect(page.locator(".reading-quote")).to_have_count(1)
    page.keyboard.press("Escape")
    # Den gamla 3 b § ska inte räknas in när 3 c § får dess nummer.
    page.goto(url + "lagar.html#lbf/K6P3b")
    page.locator('[data-id="K6P3b"] .all-comments').click()
    expect(page.locator(".reading-entry")).to_have_count(2)
    expect(page.locator(".reading-entry h3").first).to_contain_text("då 6 kap. 3 c §")
    page.locator(".reading-intro select").select_option("2016:346")
    expect(page.locator(".reading-entry")).to_have_count(1)
    expect(page.locator(".reading-source")).to_contain_text("2016:346")
    page.close()


def current_edition(browser, url):
    """Läsaren och sökningen följer svensk tid. Daterade länkar ligger fast."""
    old, new = "Revisorsinspektionen", "Myndigheten för redovisning och revision"
    for now, date, agency, branches, hits in (
        ("2026-12-22T12:00:00+01:00", "2026-12-18", old, "Upphör att gälla", 1),
        ("2026-12-31T23:59:00+01:00", "2026-12-18", old, "Upphör att gälla", 1),
        ("2027-01-01T00:00:00+01:00", "2027-01-01", new, "Upphör att gälla", 1),
        ("2027-01-10T23:59:00+01:00", "2027-01-01", new, "Upphör att gälla", 1),
        ("2027-01-11T00:00:00+01:00", "2027-01-11", new, "Upphävd", 0),
        ("2030-01-10T00:00:00+01:00", "2030-01-10", new, "Upphävd", 0),
    ):
        context = browser.new_context(viewport=dict(width=1300, height=900))
        context.clock.set_fixed_time(datetime.fromisoformat(now))
        page = context.new_page()
        page.set_default_timeout(6000)
        edition = page.locator(".versions select")
        selected = page.locator(".selected")
        warning = page.locator(".panehead .warning")
        page.goto(url + "lagar.html#lbf/K12P8d")
        expect(edition).to_have_value(date)
        expect(selected.locator(".lawtext")).to_contain_text(agency)
        expect(warning).to_have_count(0)
        page.goto(url + "lagar.html#lbf/K4P4")
        expect(selected.locator(".dateflag")).to_contain_text(branches)
        # En sparad länk behåller sin lydelse och leder vidare till den gällande.
        page.goto(url + "lagar.html#lbf/K12P8d@2026-12-18")
        expect(edition).to_have_value("2026-12-18")
        expect(selected.locator(".lawtext")).to_contain_text(old)
        if date == "2026-12-18":
            expect(warning).to_have_count(0)
        else:
            expect(warning).to_contain_text("Äldre lydelse")
            expect(selected.locator(".dateflag")).to_contain_text("Upphörde att gälla")
            warning.locator("button").click()
            expect(edition).to_have_value(date)
            expect(selected.locator(".lawtext")).to_contain_text(new)
        if date < "2030-01-10":
            page.goto(url + "lagar.html#lbf/K12P8d@2030-01-10")
            expect(warning).to_contain_text("Beslutade ändringar")
        # Upphävda stycken ska inte föreslås som gällande rätt.
        page.goto(url)
        page.fill("#q", "LBF 15:17 2 st.")
        expect(page.locator("#hits a")).to_have_count(hits)
        # Tillsynslagen har egna brytdatum. Nya paragrafer ska hittas när de gäller.
        page.fill("#q", "tillsynslagen 6:1 1 st.")
        expect(page.locator("#hits a")).to_have_attribute(
            "href",
            "https://intenze1337.github.io/tillsynslagen-lasare/?lydelse="
            + now[:10]
            + "&rad=1#K6P1",
        )
        page.fill("#q", "tillsynslagen 5 b:1 1 st.")
        expect(page.locator("#hits a")).to_have_count(int(now >= "2027-01-11"))
        page.fill("#q", "tillsynslagen 2026-12-18 6:1 1 st.")
        expect(page.locator("#hits a")).to_have_attribute(
            "href", re.compile(r"\?lydelse=2026-12-18&rad=1#K6P1$")
        )
        context.close()
    page = browser.new_page(viewport=dict(width=1300, height=900))
    page.goto(url + "lagar.html#lbf/forarbeten:K12P8d:S2026-2211")
    expect(page.locator("#detail")).to_contain_text("Ikraftträdande 2027-01-01")
    expect(page.locator("#detail")).to_contain_text(new)
    expect(page.locator("#detail")).to_contain_text("Senaste lydelse 2024:356")
    page.close()
    print("Lydelse efter dagens datum OK", browser.browser_type.name, flush=True)


def later_editions(browser, url):
    """Flera lydelser av samma paragraf, även efter upphävande och rubrikbyte."""
    start, act = "2027-03-01", "2027:99"
    root = Path(__file__).resolve().parents[1] / "lagar"
    law, catalog = (
        json.loads(
            (root / name).read_text(encoding="utf-8").split(" = ", 1)[1].strip()[:-1]
        )
        for name in ("lbf.js", "register.js")
    )

    def add(key, text, **fields):
        rows = law["rows"]
        last = [n for n, row in enumerate(rows) if row["id"] == key][-1]
        old = rows[last]
        old.setdefault("until", start)
        new = {k: old[k] for k in ("id", "chapter", "number")}
        new.update(fields, text=text, act=act)
        new["from"] = start
        rows.insert(last + 1, new)

    add("K12P8d", "Tredje lydelsen.")
    add("K4P5", "Ny paragraf på gammal plats.")
    add("K2P3", "Text med ny rubrik.", headings=["Ny rubrik"], change=act)
    first = next(row for row in law["rows"] if row["id"] == "K2P3")
    heading = first["headings"][0]
    first["headings"] = [f"/Rubriken upphör att gälla U:{start}/", heading]
    law["records"][act] = {"start": start, "scope": "", "works": "", "title": ""}
    meta = catalog["lbf"]
    meta["dates"] = sorted([*meta["dates"], start])
    meta["acts"].append(act)
    parts = dict(meta["changedParts"]["2027-01-11"], K12P8d=["s1"], K4P5=["s1"])
    meta["changedParts"][start] = dict(parts, K2P3=["s1"])

    context = browser.new_context(viewport=dict(width=1300, height=900))
    context.clock.set_fixed_time(datetime.fromisoformat("2027-04-01T12:00:00+02:00"))
    files = {
        "lbf": "window.bankrattData.lbf = " + json.dumps(law) + ";",
        "register": "window.bankrattLagar = " + json.dumps(catalog) + ";",
    }

    def serve(route):
        name = re.search(r"/lagar/(\w+)\.js", route.request.url)[1]
        kind = "text/javascript; charset=utf-8"
        route.fulfill(body=files[name], content_type=kind)

    context.route(re.compile(r"/lagar/(lbf|register)\.js"), serve)
    page = context.new_page()
    page.set_default_timeout(6000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    article = page.locator(".selected")
    for key, day, text, title in (
        ("K12P8d", "2026-12-18", "Revisorsinspektionen", None),
        ("K12P8d", "2027-01-01", "Myndigheten för redovisning och revision", None),
        ("K12P8d", "", "Tredje lydelsen.", None),
        ("K4P5", "2026-12-18", "prövas av Finansinspektionen", None),
        ("K4P5", "2027-01-11", "Upphävd den 11 jan. 2027", None),
        ("K4P5", "", "Ny paragraf på gammal plats.", None),
        ("K2P3", "2026-12-18", "utländskt bankföretag", heading),
        ("K2P3", "2027-01-11", "utländskt kreditinstitut", heading),
        ("K2P3", "", "Text med ny rubrik.", "Ny rubrik"),
    ):
        page.goto(f"{url}lagar.html#lbf/{key}" + (f"@{day}" if day else ""))
        expect(page.locator(".versions select")).to_have_value(day or start)
        expect(article).to_have_attribute("data-id", key)
        expect(article).to_contain_text(text)
        expect(page.locator(f'.reading [data-id="{key}"]')).to_have_count(1)
        if title:
            expect(article.locator(".arthead")).to_contain_text(title)
            expect(article.locator(".arthead")).not_to_contain_text("/Rubriken")
    page.click("#changes")
    for text in ("12 kap. 8 d § · Ny lydelse", "4 kap. 5 § · Införs"):
        expect(page.locator("#detail .options")).to_contain_text(text)
    expect(page.locator("#detail .options")).to_contain_text("Ny lydelse · " + act)
    assert not errors, errors
    context.close()
    print("Flera lydelser i följd OK", browser.browser_type.name, flush=True)


def second_law(browser, url):
    """Pröva en andra lag i minnet. Inga extra författningar levereras till läsaren."""
    page = browser.new_page(viewport=dict(width=1300, height=900))
    page.set_default_timeout(6000)
    extra = dict(
        slug="test",
        name="Fiktiv lag",
        abbr="TEST",
        sfs="0000:1",
        example="1:1",
        version="0000:1",
        checked="2026-12-18",
        dates=["2026-12-18"],
        ids=["K1P1"],
        hash="test",
    )
    fixture = dict(
        chapters={"K1": "1 kap. Test"},
        rows=[dict(id="K1P1", chapter="K1", number="1 §", text="Syntetisk söktext.")],
        definitions=[],
        related={},
        references={},
        records={},
        links={},
    )

    def add_entry(route):
        response = route.fetch()
        route.fulfill(
            content_type="text/javascript",
            body=response.text()
            + "\nwindow.bankrattLagar.test="
            + json.dumps(extra)
            + ";",
        )

    page.route("**/lagar/register.js*", add_entry)
    page.route(
        "**/lagar/test.js*",
        lambda route: route.fulfill(
            content_type="text/javascript",
            body="window.bankrattData.test=" + json.dumps(fixture) + ";",
        ),
    )
    page.goto(url)
    assert page.locator('#svenska-forfattningar a[href="lagar.html#test"]').count() == 1
    page.fill("#q", "TEST 1:1")
    assert page.locator("#hits a").get_attribute("href") == "lagar.html#test/K1P1"
    page.goto(url + "lagar.html#lbf/K13P3")
    page.locator(".selected").wait_for()
    page.click("#compare")
    page.locator(".pane").nth(1).locator(".panehead>select").select_option("test")
    expect(page.locator(".pane").nth(1).locator(".selected")).to_contain_text(
        "Syntetisk söktext"
    )
    expect(page.locator(".pane").nth(1).locator(".all-comments")).to_have_count(0)
    expect(page.locator(".pane").first.locator(".selected")).to_contain_text(
        "om sin verksamhet"
    )
    page.fill("#query", "söktext")
    expect(page.locator("#list button")).to_have_count(1)
    page.locator("#list button").click()
    expect(page.locator(".active .selected")).to_contain_text("Syntetisk söktext")
    page.close()
    print("Två separata lagar, gemensam läsare OK", flush=True)


def bank_rules(browser, url):
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True)
    loc = page.locator
    page.goto(url)
    loc("#q").fill("FFFS")
    loc('#hits a[href="#foreskrifter"]').tap()
    expect(loc("#fi-count")).to_be_in_viewport()
    rows = page.evaluate("window.bankrattFFFS.rows")
    assert len(rows) == len({row["url"] for row in rows}) == 404
    assert all(row["url"].startswith("https://www.fi.se/") for row in rows)
    today = page.evaluate(
        "new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Stockholm'})"
    )
    active = sum(row["status"] == "active" for row in rows)
    expect(loc("#fi-count")).to_have_text(f"1–10 av {active} träffar")
    assert loc('input[value="active"]').is_checked()
    for key, start in [
        ("2026:31", "2026-11-20"),
        ("2026:36", "2027-12-01"),
        ("2026:38", "2027-01-01"),
        ("2026:9", "2027-01-11"),
        ("2026:10", "2027-01-11"),
        ("2026:11", "2027-01-11"),
    ]:
        (row,) = [row for row in rows if row["id"] == key]
        assert row["effective"] == start
        assert row["status"] == ("upcoming" if today < start else "active")
        loc("#fi-search").fill(key)
        if today < start:
            expect(loc("#fi-other")).to_have_text("Visa under Kommande")
            loc("#fi-other").tap()
        expect(loc("#fi-list strong")).to_have_text("FFFS " + key)
        expect(loc("#fi-list small")).to_contain_text(start)
        expect(loc("#fi-list .fi-original")).to_have_attribute("href", row["original"])
        loc("#fi-reset").tap()
        loc("#q").fill("FFFS " + key)
        expect(loc("#hits a")).to_have_attribute("href", row["url"])
        expect(loc("#hits small")).to_contain_text(start)
        loc("#q").fill("")
    for key, day in [
        ("2016:29", "2026-11-20"),
        ("2008:25", "2027-01-01"),
        ("2023:18", "2027-01-11"),
    ]:
        (row,) = [row for row in rows if row["id"] == key]
        assert row["status"] == ("active" if today < day else "repealed")
    loc("#fi-next").tap()
    expect(loc("#fi-count")).to_have_text(f"11–20 av {active} träffar")
    loc("#fi-prev").tap()
    expect(loc("#fi-prev")).to_be_disabled()
    for i, status in enumerate(["active", "upcoming", "repealed", "all"]):
        loc(".fi-status label").nth(i).tap()
        for kind in ["", "Grundförfattning", "Ändringsförfattning"]:
            loc("#fi-type").select_option(kind)
            expected = {
                row["url"]: row["title"]
                for row in rows
                if (status == "all" or row["status"] == status)
                and (not kind or row["type"] == kind)
            }
            if len(expected) > 10:
                loc("#fi-expand").tap()
            links = loc("#fi-list li > a:first-child")
            expect(links).to_have_count(len(expected))
            actual = links.evaluate_all(
                "aa=>aa.map(a=>[a.href,a.querySelector('span').textContent])"
            )
            assert dict(actual) == expected
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            if len(expected) > 10:
                loc("#fi-expand").tap()
    loc("#fi-type").select_option("")
    loc("#fi-search").fill("1991:16")
    assert sorted(loc("#fi-list strong").all_text_contents()) == [
        "BFFS 1991:16",
        "FFFS 1991:16",
    ]
    loc("#fi-search").fill("FFFS 2024:11")
    expect(loc("#fi-list small")).to_contain_text("2014:5 är upphävd")
    loc("#fi-search").fill("kapitalbuffertar")
    assert loc("#fi-list a").count() > 0
    loc("#fi-search").fill("FFFS 2026:39")
    expect(loc("#fi-count")).to_contain_text("Inga träffar")
    loc("#fi-reset").tap()
    expect(loc("#fi-count")).to_have_text(f"1–10 av {active} träffar")
    loc("#q").fill("FFFS 2014:1")
    expect(loc("#hits a")).to_have_attribute(
        "href", next(row["url"] for row in rows if row["id"] == "2014:1")
    )
    page.close()
    page = browser.new_page(java_script_enabled=False)
    page.goto(url)
    expect(page.locator("#fi-fallback a")).to_have_count(2)
    expect(page.locator('#svenska-forfattningar a[href$="#fl"]')).to_be_visible()
    page.close()
    print("Bank och kredit, alla status- och typval OK", browser.browser_type.name)


def references(browser, url):
    """Alla hänvisningar i lagtexten har ett mål med innehåll och kan förhandsvisas."""
    page = browser.new_page(viewport={"width": 1390, "height": 900})
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    loc = page.locator
    tip = loc("#quickpeek")
    for slug, section, phrase, title, text in (
        ("lbf", "K1P5a", "2 § första stycket 1", "4 kap. 2 § lag (1991:980)", "depåbevis"),
        ("lbf", "K12P7", "6 kap. 29 §", "6 kap. 29 § lag (2018:672)", ""),
        ("lbf", "K13P6b", "20.7", "Artikel 20.7 i direktiv 2014/59/EU", ""),
        ("lbf", "K11P1", "31-34 §§", "10 kap. 31 § LBF", ""),
        ("fl", "P10", "10 kap. 3 §", "10 kap. 3 § offentlighets- och sekretesslag", ""),
    ):
        page.goto(url + f"lagar.html#{slug}/{section}")
        link = loc(".selected .cross").get_by_text(phrase, exact=True)
        link.focus()
        expect(tip.locator("strong")).to_contain_text(title)
        expect(tip.locator("p")).to_contain_text(text)
        link.press("Enter")
        expect(loc("#detail h3").first).to_contain_text(title)
        loc("#dismiss").click()
    page.goto(url + "lagar.html#fl/P10")
    loc(".selected .cross").get_by_text("10 kap. 3 §", exact=True).click()
    original = loc("#detail .options a")
    expect(original).to_have_count(1)
    expect(original).to_have_text("Läs hos riksdagen ↗")
    assert original.get_attribute("href").startswith("https://data.riksdagen.se/")
    broken = page.evaluate(r"""async () => {
      for (const slug of ['lbf','buffertlagen','fl']) for (const f of bankrattLagar[slug].historyOnly?['.js','.kallor.js']:['.js']) {
        if (f==='.js' ? bankrattData[slug] : bankrattKallor?.[slug]) continue;
        const el=document.createElement('script'); el.src='lagar/'+slug+f;
        await new Promise((ok,no)=>{el.onload=ok;el.onerror=no;document.head.append(el);});
      }
      const {matches,external}=bankrattHanvisningar, bad=[];
      // En lag utan arkiv har alla sina länkar i den gemensamma tabellen.
      const cited=slug=>bankrattKallor[slug]?.refs.matches||{};
      for (const slug of Object.keys(matches)) {
        const doc=bankrattData[slug], own=cited(slug);
        for (const [key,rows] of Object.entries(matches[slug])) {
          const [id,from]=key.split('@');
          const row=doc.rows.find(r=>r.id===id&&(r.from||'')===(from||''));
          if (!row) { bad.push(key); continue; }
          const lines=row.text.split('\n');
          for (const [n,at,phrase,ids] of rows) {
            if (!lines[n]?.startsWith(phrase,at)) bad.push(key+' '+phrase);
            if (own[key]?.some(([m,o,p])=>m===n&&o<at+phrase.length&&o+p.length>at))
              bad.push('dubbel '+key+' '+phrase);
            for (const t of ids) if (!external[t]?.[2]?.trim() && !doc.rows.some(r=>r.id===t))
              bad.push(key+' '+t);
          }
        }
      }
      const linked=(slug,key,n,at)=>[...matches[slug][key]||[],...cited(slug)[key]||[]]
        .some(([m,o,p])=>m===n&&o<=at&&at<o+p.length);
      for (const slug of Object.keys(matches)) for (const r of bankrattData[slug].rows) {
        const key=r.id+(r.from?'@'+r.from:'');
        r.text.split('\n').forEach((line,n)=>{
          // Ändringsbeteckningen och noten om upphävande är inga hänvisningar.
          for (const m of line.matchAll(/§|[Aa]rtik(?:el|larna) \d|\(\d{4}:\d+\)/g))
            // Införandebestämmelsen nämner den egna lagen vid namn.
            if (!(r.id==='T2004-297'&&m[0]==='(2004:297)') && !linked(slug,key,n,m.index) && !/(?:^|\s)(?:Lag|genom lag) $/.test(line.slice(0,m.index)))
              bad.push('olänkad '+key+' '+line.slice(Math.max(0,m.index-30),m.index+20));
        });
      }
      return bad;
    }""")
    assert not broken, broken
    assert not errors, errors
    page.close()
    print("Hänvisningar i LBF och FL OK", browser.browser_type.name, flush=True)


def cited_preparations(browser, url):
    """Hänvisningar i författningskommentarer och SFS-utdrag har ett innehåll och bevarar läspositionen."""
    page = browser.new_page(viewport={"width": 1390, "height": 900})
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    loc = page.locator
    tip = loc("#quickpeek")
    for slug, section, phrase, title in (
        ("lbf", "K15P1", "7 kap. 15 §", "7 kap. 15 § bankrörelselag (1987:617) · upphävd 2004-07-01"),
        ("lbf", "K1P5a", "2 § första stycket 1", "4 kap. 2 § lag (1991:980)"),
        ("lbf", "K10P19", "24 och 25 §§", "10 kap. 24 § LBF · SFS"),
        ("lbf", "K11P1", "31–34 §§", "10 kap. 31 § LBF · SFS"),
        ("lbf", "K15P2b", "artikel 81.2", "Artikel 81.2 i direktiv 2014/59/EU"),
        ("lbf", "K6P4c", "artikel 92.2", "Artikel 92.2 i direktiv 2013/36/EU · lydelse 2014-03-20"),
        ("lbf", "K15P8", "artikel 59.3 a", "Artikel 59.3 a i direktiv (EU) 2015/849"),
        ("lbf", "K12P12a", "17 kap. 11 § första stycket 2 och 3", "17 kap. 11 § lag (2018:672) om ekonomiska föreningar · lydelse från 2018-07-01"),
        ("fl", "P1", "1 § FL", ""),
        ("fl", "P13", "10 § första stycket", "10 § språklag (2009:600)"),
    ):
        page.goto(url + f"lagar.html#{slug}/{section}")
        loc(".selected .all-comments").first.click()
        phrase, title = ("1 §", "1 § förvaltningslag (1986:223)") if not title else (phrase, title)
        links = loc("#detail .cross").get_by_text(phrase, exact=True)
        for n in range(links.count()):
            # Rullning döljer rutan, så länken ska vara synlig innan den får fokus.
            links.nth(n).evaluate("b=>b.scrollIntoView({block:'center'})")
            page.wait_for_timeout(250)
            links.nth(n).evaluate("b=>{b.blur();b.focus({preventScroll:true})}")
            if title.replace(" LBF", "") in tip.locator("strong").inner_text().replace(" LBF", ""):
                break
        expect(tip).to_be_visible()
        assert title.replace(" LBF", "") in tip.locator("strong").inner_text().replace(" LBF", ""), (section, title)
        links.nth(n).press("Enter")
        layer = loc(".ref-preview")
        expect(layer.locator("h3").first).to_contain_text(title.replace(" LBF", ""))
        layer.get_by_role("button", name="Tillbaka").click()
        expect(layer).to_have_count(0)
        expect(links.nth(n)).to_be_focused()
        expect(loc("#modal")).to_be_visible()
        loc("#dismiss").click()
    broken = page.evaluate(r"""async () => {
      if (!bankrattKallor.lbf) {
        const el=document.createElement('script'); el.src='lagar/lbf.kallor.js';
        await new Promise((ok,no)=>{el.onload=ok;el.onerror=no;document.head.append(el);});
      }
      const {rader,utdrag}=bankrattForarbeten, bad=[], used=new Set(), open=[];
      const mark=text=>{let h=2166136261;
        for (let n=0;n<text.length;n++) h=Math.imul(h^text.charCodeAt(n),16777619);
        return text.length+'-'+(h>>>0);};
      for (const slug of ['lbf','fl']) {
        const history=bankrattKallor[slug].history, texts=[];
        for (const acts of Object.values(history)) for (const info of Object.values(acts))
          texts.push(info.extract,...(info.comments||[]).map(c=>c.text));
        const own=new Set(texts);
        for (const prop of Object.values(bankrattOvervaganden.sections)) for (const part of Object.values(prop))
          texts.push(part?.excerpt);
        for (const text of new Set(texts)) {
          if (!text) continue;
          const key=slug+'/'+mark(text); let end=0;
          // Varje paragraf, artikel och författning är en länk. Lagen (2004:297) är läsarens egen lag.
          if (rader[key]||own.has(text)) for (const m of text.matchAll(/§§?|\b[Aa]rtik(?:el|larna) \d|\(\d{4}:\d+\)/g))
            if (m[0]!=='(2004:297)'&&!(rader[key]||[]).some(([at,p])=>at<=m.index&&m.index<at+p.length))
              open.push(text.slice(Math.max(0,m.index-30),m.index+30));
          // Samma text kan stå i flera förarbeten. Då har varje dag sina egna mål: nyckel@dag.
          for (const row of Object.keys(rader).filter(x=>x===key||x.startsWith(key+'@'))) {
            used.add(row); end=0;
            for (const [at,phrase,ids] of rader[row]) {
              if (at<end||!text.startsWith(phrase,at)) bad.push(row+' '+phrase);
              end=at+phrase.length;
              for (const id of ids) {
                const [name,act]=id.includes('#')?[id]:id.split('@');
                if (!(act?history[name]?.[act]?.extract:utdrag[id]?.[2]||history[name])) bad.push(row+' '+id);
              }
            }
          }
        }
      }
      for (const key of Object.keys(rader)) if (!used.has(key)) bad.push('utan text '+key);
      // 2 kap. 5 a § i lagen (1998:1479) är upphävd och lydelsen från 2014 går inte att hämta.
      const left=open.filter(x=>!x.includes('2 kap. 5 a §'));
      return left.length?[...bad,left.length+' olänkade',...left]:bad;
    }""")
    assert not broken, broken[:20]
    assert not errors, errors
    page.close()
    print("Hänvisningar i förarbeten och SFS-utdrag OK", browser.browser_type.name, flush=True)


def administration(browser, url):
    page = browser.new_page(viewport={"width": 1390, "height": 900})
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    loc = page.locator
    page.goto(url)
    loc('#svenska-forfattningar a[href="lagar.html#fl"]').click()
    expect(loc(".selected")).to_have_attribute("data-id", "P1")
    expect(loc(".selected .all-comments")).to_be_visible()
    loc("#info").click()
    expect(loc(".faq a").first).to_have_attribute(
        "href", page.evaluate("bankrattLagar.fl.url")
    )
    loc("#dismiss").click()
    expect(loc("#chapters details")).to_have_count(9)
    expect(loc("#chapters a")).to_have_count(50)
    expect(loc(".selected .cross")).to_have_text("5–8 §§")
    loc(".selected .cross").click()
    expect(loc("#detail h3")).to_have_count(4)
    loc("#dismiss").click()
    assert page.evaluate("""() => {
      const doc=bankrattData.fl, archive=bankrattKallor.fl;
      return doc.checksum===archive.checksum && doc.rows.length===50 &&
        doc.rows.slice(0,49).every((r,i)=>{
          const history=archive.history[r.id], act=r.act||'2017:900';
          return r.id==='P'+(i+1) && history[act].comments[0].text &&
            bankrattUppslag('FL '+r.number)[0]?.[3]===r.id;
        });
    }""")
    seen = []
    for nr in [1, 5, 9, 19, 23, 28, 36, 40]:
        page.goto(url + "lagar.html#fl/P" + str(nr))
        expect(loc(".selected")).to_have_attribute("data-id", "P" + str(nr))
        seen.extend(loc(".reading article").evaluate_all(r"""articles=>{
          const compact = s=>s.replace(/\s+/g,'');
          return articles.map(a=>{
            const r=bankrattData.fl.rows.find(r=>r.id===a.dataset.id);
            return compact(a.querySelector('.lawtext').textContent)===compact(r.text)
              && a.getAttribute('aria-label')===r.number+' FL' ? r.id : null;
          });
        }"""))
    assert seen == [f"P{i}" for i in range(1, 50)]
    loc("#jumpbox").fill("25 § första stycket 2 p.")
    loc("#jumpbox").press("Enter")
    expect(loc(".selected .targetPart")).to_contain_text("svårare")
    loc("#jumpbox").fill("22 §")
    loc("#jumpbox").press("Enter")
    expect(loc(".selected")).to_have_attribute("data-id", "P22")
    loc(".selected .all-comments").click()
    loc(".reason-cite").click()
    links = loc(".reason-section > a")
    expect(links).to_have_count(3)
    assert [a.get_attribute("href") for a in links.all()] == [
        f"https://data.riksdagen.se/dokument/H403180.pdf#page={n}"
        for n in (140, 143, 147)
    ]
    expect(loc(".reason-section").first.locator(".source-note a")).to_have_attribute(
        "href", "https://data.riksdagen.se/dokument/H403180.pdf#page=141"
    )
    loc("#dismiss").click()
    loc("#jumpbox").fill("33 §")
    loc("#jumpbox").press("Enter")
    expect(loc(".selected")).to_have_attribute("data-id", "P33")
    loc(".selected .all-comments").click()
    expect(loc(".reading-entry")).to_have_count(2)
    expect(loc(".reading-entry").last).to_contain_text("2024/25:141")
    loc("#dismiss").click()
    loc("#changes").click()
    loc('#detail button:has-text("33 §")').click()
    loc('#detail button:has-text("Jämför med SFS 2017:900")').click()
    expect(loc(".historyGrid section").last).to_contain_text("SFS 2017:900")
    loc("#dismiss").click()
    loc("#compare").click()
    loc('select[aria-label="Lag i ruta 2"]').select_option("lbf")
    expect(loc(".pane").nth(1)).to_have_attribute("aria-label", "Ruta 2 · LBF")
    expect(loc(".pane").first.locator(".selected")).to_have_attribute("data-id", "P33")
    page.goto(url + "lagar.html#fl/forarbeten:P2:D2019-01-01")
    expect(loc(".steps [aria-pressed=true]")).to_contain_text("2017:900")
    expect(loc(".historyGrid section").first).to_contain_text("landsting")
    page.goto(url + "lagar.html#fl/forarbeten")
    expect(loc(".sourceblock")).to_have_count(3)
    page.goto(url + "lagar.html#fl/T2017-900")
    expect(loc(".selected .lawtext")).to_contain_text("den 1 juli 2018")
    page.goto(url + "lagar.html#fl/P50")
    expect(loc("#panes")).to_contain_text("Lagrum saknas")
    assert not errors, errors
    page.close()
    print("FL, 49 §§, arkiv och jämförelse OK", browser.browser_type.name)


def capital_buffers(browser, url):
    """Buffertlagen saknar arkiv med kommentarer. Inget i läsaren ska lova ett sådant."""
    for width in (1390, 390):
        page = browser.new_page(viewport={"width": width, "height": 900})
        errors = []
        page.on("pageerror", lambda exc, errors=errors: errors.append(str(exc)))
        loc = page.locator
        page.goto(url)
        loc('#svenska-forfattningar a[href="lagar.html#buffertlagen"]').click()
        expect(loc(".selected")).to_have_attribute("data-id", "K1P1")
        expect(loc(".all-comments")).to_have_count(0)
        expect(loc('button:has-text("Historik och kommentar")')).to_have_count(0)
        expect(loc(".warning")).to_have_count(0)
        assert "kommentar" not in loc(".versions button, .versions span").first.evaluate(
            "e=>e.parentElement.innerHTML.toLowerCase()"
        )
        loc("#info").click()
        faq = loc(".faq")
        expect(faq.locator("details")).to_have_count(3)
        expect(faq).not_to_contain_text("kommentar")
        expect(faq).to_contain_text("lagen.nu")
        expect(faq.locator("a").first).to_have_attribute(
            "href", page.evaluate("bankrattLagar.buffertlagen.url")
        )
        loc("#dismiss").click()
        page.goto(url + "lagar.html#buffertlagen/forarbeten")
        expect(loc(".sourceblock")).to_have_count(9)
        expect(loc("#detail")).to_contain_text("Prop. 2013/14:228")
        expect(loc("#detail")).to_contain_text("ingår inte för den här lagen")
        expect(loc("#detail select")).to_have_count(0)
        loc("#dismiss").click()
        page.goto(url + "lagar.html#buffertlagen/K7P2")
        links = loc(".selected .cross")
        expect(links).to_have_text(["artikel 136.2", "136.3", "kapitaltäckningsdirektivet"])
        links.first.click()
        expect(loc("#detail h3").first).to_contain_text("Artikel 136.2")
        loc("#dismiss").click()
        # Ett intervall av led visar alla led. Ett skrivfel hos utgivaren anges.
        page.goto(url + "lagar.html#buffertlagen/K1P2")
        loc(".selected .cross").get_by_text("artikel 26.1 b-e", exact=True).click()
        expect(loc("#detail h3")).to_have_count(4)
        expect(loc("#detail")).to_contain_text("i stället för ”ackumulerat”")
        loc("#dismiss").click()
        page.fill("#query", "buffertriktvärde")
        expect(loc('#list button:has-text("7 kap. 1 §")')).to_be_visible()
        expect(loc('#scope option[value="comment"]')).to_be_disabled()
        page.fill("#query", "")
        page.goto(url + "lagar.html#buffertlagen/K3P3")
        expect(loc(".selected")).to_contain_text("Har upphävts genom lag (2021:482).")
        page.goto(url + "lagar.html#buffertlagen/T2026-228")
        expect(loc(".selected .lawtext")).to_contain_text("den 1 april 2026")
        assert page.evaluate(
            "document.documentElement.scrollWidth<=document.documentElement.clientWidth"
        )
        seen = []
        for chapter in range(1, 12):
            page.goto(url + f"lagar.html#buffertlagen/K{chapter}P1")
            expect(loc(".selected")).to_have_attribute("data-id", f"K{chapter}P1")
            seen.extend(
                loc(".reading article").evaluate_all(r"""articles=>{
              const compact = s=>s.replace(/\s+/g,'');
              return articles.map(a=>{
                const r=bankrattData.buffertlagen.rows.find(r=>r.id===a.dataset.id);
                return compact(a.querySelector('.lawtext').textContent)===compact(r.text) ? r.id : null;
              });
            }""")
            )
        assert seen == page.evaluate(
            "bankrattData.buffertlagen.rows.map(r=>r.id).filter(id=>id[0]==='K')"
        )
        assert not errors, errors
        page.close()
    print("Buffertlagen, 11 kapitel utan arkiv OK", browser.browser_type.name)


if __name__ == "__main__":
    server = None
    cli = argparse.ArgumentParser()
    cli.add_argument("url", nargs="?", help="Publicerad rotadress")
    cli.add_argument("--motor", choices=("chrome", "webkit"), help="Kör en webbläsare")
    args = cli.parse_args()
    if args.url:
        root = args.url
    else:
        server = TestServer(
            ("127.0.0.1", 0),
            functools.partial(
                Handler, directory=str(Path(__file__).resolve().parents[1])
            ),
        )
        threading.Thread(target=server.serve_forever, daemon=True).start()
        root = "http://127.0.0.1:" + str(server.server_port) + "/"
    with sync_playwright() as pw:
        for engine in (args.motor,) if args.motor else ("chrome", "webkit"):
            b = (
                pw.chromium.launch(channel="chrome")
                if engine == "chrome"
                else pw.webkit.launch()
            )
            check_opening(b)
            check_theme(b, root)
            bank_rules(b, root)
            references(b, root)
            cited_preparations(b, root)
            administration(b, root)
            capital_buffers(b, root)
            delayed_law(b, root)
            current_edition(b, root)
            later_editions(b, root)
            if engine == "chrome":
                all_chapters(b, root)
                second_law(b, root)
            for w in [1390, 390]:
                run(b, root, w)
            b.close()
    if server:
        server.shutdown()
