"""Sök efter hänvisningar som står utan länk i lagläsaren.

Sökningen i olankade.js är fristående från koden som skapar länkarna. Träffar som inte
kan länkas står i UNDANTAG med skälet. Ett undantag som inte längre behövs ger också fel.
"""

import argparse
import functools
from pathlib import Path
import re
import sys
import threading

from lagar import Handler, TestServer
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
# (del av läsaren, sammanhang med träffen inom ⟦ ⟧, skäl)
UNDANTAG = [
    (r"fl avsnitt 2016/17:180/5\.2", r"⟦SOU 1972:15⟧", "Utredningen finns inte hos riksdagen"),
]
# Läsarens egna funktioner används för texten. Bara testets kopia av skriptet öppnas.
KROK = "window.prov={edition,article,citedText,commentText,set:(s,e)=>{states=[s];editions=[e]}};\n"
SAMLA = r"""slug=>{
  const out=[],errors=[],seen=new Set();let units=0;
  const {edition,article,citedText,commentText}=prov;
  const add=(name,node)=>{units++;for(const x of olankade(node,'sv'))out.push([name,x.c])};
  const scan=(name,make)=>{try{const d=document.createElement('div');d.append(make());add(name,d)}catch(e){errors.push(name+': '+e.message)}};
  let ed;
  for(const date of bankrattLagar[slug].dates){
    const state={slug,date,id:bankrattLagar[slug].ids[0],level:''};
    ed=edition(state);prov.set(state,ed);
    for(const r of ed.rows)if(r.text&&!r.status){
      const key=r.id+' '+(r.from||'')+' '+r.text;
      if(seen.has(key))continue;seen.add(key);
      scan('lagtext '+r.id+' '+date,()=>article(r,0).querySelector('.lawtext'));
    }
  }
  const history=ed.archive?.history||{};
  for(const [id,events] of Object.entries(history))for(const [act,info] of Object.entries(events)){
    if(info.extract)scan('sfs '+id+' '+act,()=>citedText(document.createElement('p'),info.extract,ed,id,0,info.extract.length,act));
    (info.comments||[]).forEach((c,n)=>scan('kommentar '+id+' '+act+' '+n,()=>commentText([slug,id,act,n].join('/'),c,ed,id)));
    if(info.comments)for(const c of info.comments){
      const part=window.bankrattOvervaganden?.sections[c.prop];
      for(const [sec,item] of Object.entries(part||{}))if(item?.excerpt&&!seen.has(item)){
        seen.add(item);scan('avsnitt '+c.prop+'/'+sec,()=>citedText(document.createElement('p'),item.excerpt,ed,id));
      }
    }
  }
  return {units,out,errors};
}"""


def main(engine):
    server = TestServer(
        ("127.0.0.1", 0), functools.partial(Handler, directory=str(ROOT))
    )
    threading.Thread(target=server.serve_forever, daemon=True).start()
    faults, used = [], set()
    source = (ROOT / "lagar/lasning.js").read_text("utf-8")
    head, tail = source.rsplit("  render();\n", 1)
    with sync_playwright() as pw:
        browser = (
            pw.webkit.launch()
            if engine == "webkit"
            else pw.chromium.launch(channel=engine)
        )
        for slug in ("lbf", "fl"):
            page = browser.new_page()
            page.route(
                "**/lagar/lasning.js*",
                lambda route: route.fulfill(
                    content_type="text/javascript",
                    body=head + "  " + KROK + "  render();\n" + tail,
                ),
            )
            page.goto(f"http://127.0.0.1:{server.server_port}/lagar.html#{slug}")
            page.locator("article.selected").wait_for()
            # Sidans säkerhetspolicy tillåter inte ett extra skript.
            search = (ROOT / "tester/olankade.js").read_text("utf-8")
            page.evaluate("()=>{" + search + "}")
            result = page.evaluate(SAMLA, slug)
            faults += [f"{slug} {x}" for x in result["errors"]]
            assert result["units"] > (400 if slug == "lbf" else 50), result["units"]
            for unit, around in result["out"]:
                name = slug + " " + unit
                hit = next(
                    (
                        i
                        for i, (part, words, _) in enumerate(UNDANTAG)
                        if re.fullmatch(part, name) and re.search(words, around)
                    ),
                    None,
                )
                if hit is None:
                    faults.append(f"{name}: {around.strip()}")
                else:
                    used.add(hit)
            print(slug, result["units"], "texter", flush=True)
            page.close()
        browser.close()
    server.shutdown()
    faults += [
        f"Undantaget behövs inte: {row[:2]}"
        for i, row in enumerate(UNDANTAG)
        if i not in used
    ]
    for fault in faults:
        print("FEL", fault)
    if faults:
        print(len(faults), "hänvisningar utan länk")
        return 1
    print("Alla hänvisningar har länk OK", engine)
    return 0


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument(
        "--motor",
        default="chromium",
        choices=("chromium", "chrome", "webkit"),
        help="Webbläsare",
    )
    sys.exit(main(cli.parse_args().motor))
