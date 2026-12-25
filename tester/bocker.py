"""Interaktiva läroböcker. Kör från projektroten, valfritt med portalens URL."""

import argparse
import functools
from pathlib import Path
import threading

from playwright.sync_api import expect, sync_playwright

from lagar import Handler, TestServer

__version__ = "2026.12.23"


def width_ok(page):
    assert page.evaluate("""() => {
        const d = document.documentElement;
        return d.scrollWidth <= d.clientWidth &&
          [...document.querySelectorAll('.lab-value')].every(e =>
            e.clientHeight >= e.scrollHeight - 1);
    }"""), page.url


def catalog(page, url):
    page.goto(url + "#larobocker")
    loc = page.locator
    expect(loc(".manuals .book")).to_have_count(3)
    width_ok(page)
    targets = loc(".manuals li a").evaluate_all(
        "aa=>aa.map(a=>[a.href,a.querySelector('strong').textContent])"
    )
    registry = page.evaluate("""() => ({
        lbf:window.bankrattLagar.lbf.ids, tl:window.bankrattModuler.law,
        buffertlagen:window.bankrattLagar.buffertlagen.ids,
        irk:Object.keys(window.bankrattModuler.irk)
    })""")
    assert len(set(t for t, _ in targets)) == 34
    loc(".manuals h2 a").first.click()
    expect(loc("h1")).to_have_count(1)
    assert page.url == targets[0][0]
    return targets, registry


def chapters(page, targets, registry):
    loc = page.locator
    # Följ varje publicerat mål och varje rättskälla till rätt register.
    for target, title in targets:
        page.goto(target)
        if target.endswith("/test"):
            expect(loc("h1")).to_have_text("Kunskapstest")
            continue
        expect(loc(".toc li [aria-current]")).to_contain_text(title)
        width_ok(page)
        data = page.evaluate("""() => {
            const [k,id] = location.hash.slice(1).split('/');
            return window.bankBooks[k].find(l=>l.id===id);
        }""")
        assert title == data["title"]
        expect(loc("h1")).to_have_text(title)
        expect(loc("h1 + .introduction + .history + .scene + .prose")).to_be_visible()
        assert len(loc(".introduction").inner_text()) > 100
        expect(loc(".history h2")).to_be_visible()
        assert len(loc(".history > p").first.inner_text()) > 100
        assert len(loc(".history .reason p").inner_text()) > 40
        start = loc(
            "#lektion > .eyebrow, h1, .introduction, .history"
        ).all_inner_texts()
        assert "åbank" not in " ".join(start).lower(), target
        loc(".history summary").click()
        assert loc('.history a[href^="https://"]').count() >= 1
        expect(loc(".scene h2")).to_have_text(data["question"])
        expect(loc(".scene p")).to_have_text(data["scene"])
        if "#kapital/" in target:
            assert loc('.history a[href^="https://"]').count() >= 2
            loc(".past-question summary").click()
            expect(loc(".past-question p")).to_be_visible()
            assert len(loc(".past-question p").inner_text()) > 60
            width_ok(page)
        assert len(data["body"]) >= 2 and len(data["recall"]) == 2
        assert data["quiz"][0] != data["exam"][0]
        for question in (data["quiz"], data["exam"]):
            assert len(question) == 4 and len(set(a for a, _ in question[1:])) == 3
            assert all(a.strip() and b.strip() for a, b in question[1:])
        refs = loc(".citations a").evaluate_all(
            "aa=>aa.map(a=>[a.getAttribute('href'),a.hash.slice(1)])"
        )
        assert len(refs) == len(data["sources"]) > 0
        for (addr, fragment), (_, key) in zip(refs, data["sources"]):
            kind, *parts = key.split(":")
            if kind == "https":
                assert addr == key and addr.startswith("https://")
            elif kind in ("lbf", "buffertlagen", "tl"):
                chap, par = parts
                number = f"K{chap}P{par}"
                assert number in registry[kind], (target, key)
                if kind == "tl":
                    assert "tillsynslagen-lasare/" in addr and fragment == number
                else:
                    assert addr == f"lagar.html#{kind}/{number}"
            else:
                code = {"crr": "crr", "crd": "dcrd"}[kind]
                assert fragment == f"{code}-{parts[0]}" and "crr-rts-lasare/" in addr
                assert "?portal=bankratt#" in addr
                assert fragment in registry["irk"]
        # Båda felsvaren ska förklara olika misstag. Rätt svar låser uppgiften.
        for n in (2, 3, 1):
            answer, reason = data["quiz"][n]
            loc(".choice").get_by_text(answer, exact=True).click()
            expect(loc(".feedback")).to_contain_text(reason)
        expect(loc(".choice[aria-disabled=true]")).to_have_count(3)
        loc(".recall summary").click()
        expect(loc(".recall p")).to_have_text(data["recall"][1])
        width_ok(page)
    print("31 kapitel, övningar, minneskort, källmål och 3 prov OK")


def labs(page, base):
    loc = page.locator

    def go(path):
        page.goto(base + path)
        expect(loc(".toc [aria-current]")).to_have_attribute("href", "#" + path)
        expect(loc(".lab")).to_be_visible()
        width_ok(page)

    def inputs(a, b, text):
        for i, v in enumerate([a, b]):
            loc("#lab-" + str(i)).fill(str(v))
        expect(loc(".readout")).to_contain_text(text)
        width_ok(page)

    go("styrning/ansvar")
    for n in range(3):
        loc(f"#lab-{n}").check()
    expect(loc(".readout")).to_contain_text("100 mnkr")
    go("kapital/forlust")
    inputs(3, 0, "97 − 83 = 14")
    inputs(3, 2, "95 − 83 = 12")
    go("tillstand/rorelse")
    loc("#lab-1").check()
    expect(loc(".readout")).to_contain_text("Båda villkoren")
    loc("#lab-0").fill("31")
    expect(loc(".readout")).to_contain_text("för sent")
    go("styrning/riskaptit")
    inputs(5, 0, "passeras")
    inputs(5, 5, "Exakt på gränsen")
    loc(".lab .under").click()
    expect(loc(".readout")).to_contain_text("28 %")
    go("styrning/rapportering")
    loc(".menu-lab button").nth(3).click()
    expect(loc(".readout")).to_contain_text("Internrevision")
    go("tillstand/trosklar")
    inputs(19, 20, "tillstånd")
    inputs(21, 20, "Ingen ny procentgräns")
    inputs(20, 19, "underrätta")
    inputs(50, 51, "dotterföretag. Det kräver tillstånd")
    inputs(49, 50, "Berörda gränser är 50 %")
    expect(loc(".readout")).not_to_contain_text("dotterföretag")
    inputs(51, 50, "upphör att vara dess dotterföretag")
    go("tillstand/forvarv")
    inputs(9, 145, "Inget av")
    loc("#lab-2").check()
    expect(loc(".readout")).to_contain_text("Ett av")
    inputs(9, 150, "Båda")
    loc("#lab-2").uncheck()
    expect(loc(".readout")).to_contain_text("Ett av")
    inputs(10, 150, "Båda")
    inputs(10, 145, "Ett av")
    go("kapital/uppbyggnad")
    assert loc(".capital-overview b").all_text_contents() == [
        "P2R",
        "P2R-LR",
        "P2G",
        "P2G-LR",
    ]
    verdict = loc(".level-conclusion")
    slider = loc(".levels input[type=range]")
    extra = loc(".levels input[type=checkbox]")
    steps = loc(".level-controls").first.locator("button")
    views = loc(".level-controls").last.locator("button")
    expect(verdict.first).to_contain_text("Enbart vägledningsnivån")
    expect(verdict.last).to_contain_text("Alla krav")
    extra.check()
    expect(verdict.last).to_contain_text("Enbart vägledningsnivån")
    slider.fill("12.5")
    expect(verdict.first).to_contain_text("i bufferten")
    expect(verdict.last).to_contain_text("särskilda kravet")
    views.nth(2).click()
    expect(loc(".level-result")).to_have_count(1)
    expect(loc(".level-result h3")).to_contain_text("Bruttosoliditet")
    for step, amount in enumerate([12, 13, 13, 15]):
        steps.nth(step).click()
        expect(loc(".level-result li")).to_have_count(step + 1)
        expect(loc(".level-result")).to_contain_text(f"= {amount} mdkr")
    views.nth(1).click()
    expect(loc(".level-result h3")).to_contain_text("Riskbaserat")
    slider.fill("13.5")
    expect(verdict).to_contain_text("Enbart vägledningsnivån")
    slider.fill("15")
    expect(verdict).to_contain_text("når även vägledningen")
    loc(".levels .under").click()
    expect(slider).to_have_value("14")
    expect(extra).not_to_be_checked()
    expect(verdict).to_have_count(2)
    width_ok(page)
    go("kapital/golv")
    year = page.evaluate(
        "new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Stockholm'})"
    )[:4]
    expect(loc("#lab-0")).to_have_value(min(max(year, "2025"), "2030"))
    for year, rate in enumerate(["50", "55", "60", "65", "70", "72,5"], 2025):
        inputs(year, 40, rate + " % av")
    inputs(2028, 40, "5,2 mdkr")
    loc("#lab-2").check()
    expect(loc(".readout")).to_contain_text("4 mdkr")
    inputs(2030, 40, "5,8 mdkr")
    go("kapital/helhet")
    inputs(0.5, 400, "Banken når")
    inputs(2, 400, "Det klarar banken")
    inputs(2, 500, "Det fattas 3")
    inputs(5, 400, "underskrider 10 %")
    inputs(7, 400, "underskrider pelare 1")
    print("10 experiment inklusive gränsfall OK")


def tests_and_review(page, base):
    loc = page.locator
    for book in ("styrning", "kapital", "tillstand"):
        page.goto(base + book + "/test")
        expect(loc("h1")).to_have_text("Kunskapstest")
        count = 11 if book == "kapital" else 10
        for i in range(count + 1):
            expect(loc(".choice")).to_have_count(3)
            question = loc(".challenge h2").inner_text()
            q = page.evaluate(
                """prompt => Object.values(window.bankBooks).flat()
                .find(l => l.exam[0] === prompt).exam""",
                question,
            )
            text, reason = q[2 if i == 0 else 1]
            loc(".choice").get_by_text(text, exact=True).click()
            expect(loc(".feedback")).to_contain_text(reason)
            expect(loc(".choice[aria-disabled=true]")).to_have_count(3)
            loc(".challenge .primary").click()
            if i == count - 1:
                expect(loc("h1")).to_have_text(f"{count - 1} av {count} rätt")
                loc(".errors + button").click()
        expect(loc("h1")).to_have_text("1 av 1 rätt")
    page.goto(base + "tillstand/repetition")
    expect(loc("#lektion > .primary")).to_contain_text("Repetera nu")
    loc("#lektion > .primary").click()
    loc(".recall summary").click()
    loc(".actions .primary").click()
    page.reload()
    expect(loc("#lektion > .primary")).to_contain_text("30 kort")
    loc("#lektion > .secondary").last.click()
    expect(loc(".eyebrow").first).to_contain_text("1 av 9")
    loc(".recall summary").click()
    loc(".actions .secondary").click()
    expect(loc(".eyebrow").first).to_contain_text("2 av 9")
    print("Samtliga prov, omprov, blandade och schemalagda kort OK")


def schedule(browser, base):
    """Ett känt kort får längre intervall. Ett missat kort går tillbaka till kön."""
    page = browser.new_page()
    page.goto(base + "styrning/ansvar")
    loc = page.locator
    correct = page.evaluate("window.bankBooks.styrning[0].quiz[1][0]")
    loc(".choice").get_by_text(correct, exact=True).click()
    key = "fmr:v1:studier:styrning/ansvar"
    page.goto(base + "styrning/repetition")
    expect(loc(".takeaway")).to_contain_text("Nästa repetition")
    for days in (1, 3, 7, 21, 21):
        delay = page.evaluate(
            """key => {
                const state = JSON.parse(localStorage.getItem(key));
                const delay = state.due - Date.now();
                state.due = 0;
                localStorage.setItem(key,JSON.stringify(state));
                return delay / 86400000;
            }""",
            key,
        )
        assert abs(delay - days) < 0.06, (days, delay)
        page.reload()
        loc("#lektion > .primary").click()
        loc(".recall summary").click()
        loc(".actions .primary").click()
        expect(loc(".takeaway")).to_contain_text("Nästa repetition")
    loc("#lektion > .secondary").first.click()
    loc(".recall summary").click()
    loc(".actions .secondary").click()
    page.reload()
    expect(loc("#lektion > .primary")).to_contain_text("1 kort")
    page.close()
    print("Repetitionsintervall och återgång till kön OK")


def run(browser, url, mobile):
    page = browser.new_page(
        viewport={"width": 375 if mobile else 1370, "height": 844},
        is_mobile=mobile,
        has_touch=mobile,
    )
    page.set_default_timeout(6000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    base = url + "larobok.html#"
    loc = page.locator
    targets, registry = catalog(page, url)
    if mobile:
        loc(".theme").tap()
        expect(loc("html")).to_have_attribute("data-theme", "dark")
    loc(".next a.primary").click()
    expect(loc(".lab")).to_be_visible()
    page.go_back()
    expect(loc(".eyebrow").first).to_contain_text("01 / 10")
    page.reload()
    expect(loc(".prose")).to_be_visible()
    chapters(page, targets, registry)
    labs(page, base)
    tests_and_review(page, base)
    page.goto(url + "#larobocker")
    expect(loc(".resume")).to_have_count(3)
    expect(loc(".rehearse").first).to_contain_text("Repetera nu")
    loc(".manuals .resume").first.click()
    expect(loc(".toc [aria-current]")).to_have_attribute(
        "href", "#styrning/rapportering"
    )
    page.goto(base + "saknas/okand")
    expect(loc("h1")).to_have_text("Kapitlet hittades inte")
    page.goto(base + "styrning/ansvar")
    expect(loc(".score")).to_contain_text("10 av 10")
    page.add_init_script("""Object.defineProperty(window,'localStorage',{
        get(){ throw new Error('test: lagring blockerad'); }
    });""")
    page.reload()
    expect(loc(".storage")).to_contain_text("avstängd")
    loc(".choice").first.press("Enter")
    expect(loc(".feedback")).not_to_be_empty()
    page.close()
    assert not errors, errors
    schedule(browser, base)
    print(browser.browser_type.name, "historik, omladdning och nekad lagring OK")


if __name__ == "__main__":
    server = None
    cli = argparse.ArgumentParser()
    cli.add_argument("url", nargs="?", help="Publicerad rotadress")
    cli.add_argument(
        "--motor", choices=("chromium", "webkit"), help="Kör en webbläsare"
    )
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
        for engine in (pw.chromium, pw.webkit):
            if args.motor and engine.name != args.motor:
                continue
            client = engine.launch()
            run(client, root, engine == pw.webkit)
            client.close()
    if server:
        server.shutdown()
