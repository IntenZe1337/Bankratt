# Sökning och sökindex

Exempel på uppslag, hur indexet byggs och hur det testas mot läsarna. Till [översikten](../README.md).

## Uppslag och källunderlag 2026-12-20

- Sök på `ECB principer` för de 101 övergripande principerna. `ECB matris` jämför källor från både principer och kreditrisk. `ECB matris 178` utgår från artikel 178 i CRR.
- Sök på `ECB kreditrisk` eller `ECB IRK` för att gå till översikten med 319 punkter. Där kan du filtrera på avsnitt, fotnoter, egna bedömningar och källfrågor.
- I ECB-guiden öppnar `ECB kreditrisk 154` och `ECB 154 kreditrisk` samma punkt. Med `ECB punkt 154` väljer du mellan kreditrisk, marknadsrisk CRR2 och marknadsrisk CRR3. `ECB 154` och `ECB sida 154` öppnar PDF-sidan. Numreringen är kapitelvis och saknar punkterna 312–324 i kapitlet om kreditrisk.
- Sök i guiden med `ECB PD calibration`, `ECB LGD downturn`, `ECB artikel 178`, `ECB försiktighetsmarginal` eller `ECB egna bedömningar`. Även `ECB PD-kalibrering`, `ECB MoC` och `ECB own assessments` fungerar.

- Prova även `ECB sida 374`, `2021/598 bilaga IV`, `183/2014 4`, `2016/100 artikel 13` och `EBA/GL/2020/05 punkt 47`. Sidhänvisningen avser den fysiska sidan i ECB:s engelska original från juni 2026. Hela guiden finns i läsaren och i offlinefilen.
- Sök efter `LBF 2027-01-11 2:3 1 st.`, `tillsynslagen 2027-01-11 6:1 1 st. 6 p.`, `CRR 2024-07-09 181.1`, `CRD 2027-01-11 104a.1` eller `EBA/GL/2026/05 EN s. 25`. Fysisk PDF-sida är en separat ingång. Samma sidnummer i två dokument garanterar ingen språkparning.
- Skriv `CRR`, `CRD` eller `529/2014` för att öppna EUT-förteckningen. Där framgår publiceringsdag när ett svenskt eller engelskt original finns. Kontrollera tillämpningsbestämmelser, rättelser och undantag i varje akt. Äldre utgåvor som `CRR 2020-12-28 178` öppnas hos Publikationsbyrån. Tio äldre originalpar saknar beständiga artikelankare.
- Jämför två rättskällor på startsidan. Den gemensamma lagläsaren jämför även två datum och lagrum, exempelvis [led b i 3 kap. 4 b §](../lagar.html#lbf/K3P4b!s1p2lb@2026-12-18). Välj Historik och kommentar för att jämföra utfärdade texter, eller sök `LBF 2009-07-01 2:3` och välj den senaste belagda ändringen. Tre fullständiga datumvyer kompletteras med historiska utdrag. De äldre utdragen är inte en konsolidering. Kontrollera alltid omnumreringar och övergångsregler.
- Förarbetena kan filtreras på nummer och sökas med ord eller fras inom citationstecken i kommentaren eller SFS-utdraget. Kommentarer till förslag hålls åtskilda från antagen rätt. Vid saknad koppling ger förteckningen vägen till hela dokumentet. Noter i SFS-utdrag hör till trycket. Källskillnader visas utanför lagcitatet.
- Spara citat och anteckningar via respektive lagrum eller utdrag. Sparat har Word-export samt säkerhetskopia i JSON. Vid spärrad lokal filåtkomst går det att klistra in säkerhetskopian. Exporten av citat tar inte med egna anteckningar. Spara inga skyddade uppgifter.

## Bygg om och kontrollera index

Kör från portalroten. De tre läsarnas kodförråd ska ligga bredvid portalens, eller anges med `--lasare MAPP`. Med `--check` jämförs indexet utan att skrivas om.

```text
python verktyg/moduler.py --check
python verktyg/euoriginal.py ../kallor/eur --check
python verktyg/eut.py ../kallor/eur --check
```

`moduler.py` läser allt ur läsarna. `verktyg/irkindex.py` öppnar IRK-läsaren i Chromium, byter mellan de sju CRR-lydelserna och hämtar varje mål med den beteckning som läsaren använder i citat. Inget annat underlag behövs. De två andra kommandona använder granskade originalfiler utanför den publika katalogen.

`lagar/lbf.kallor.js` är ett separat underlag som kontrolleras mot lagens kontrollsumma. Efter ny import ska SFS-tryck, hänvisningar, utdrag och motivkopplingar stämmas av igen. `historyOnly` anger historiska paragrafnummer utanför aktuell förteckning. När fältet finns läser webbversionen automatiskt in `lagar/<nyckel>.kallor.js`. En tom lista är tillåten. Utelämna fältet på lagar som saknar ett eget kontrollerat arkiv.

## Test mot läsarna

`python tester/sokindex.py` jämför portalen med läsarnas nuvarande innehåll. Kodförråden ska ligga bredvid varandra, eller anges med `--lasare MAPP`. Provet larmar när

- ett mål i `lagar/moduler.js` saknas i en läsare, eller när läsaren har ett mål som inte går att söka fram,
- en beteckning, till exempel artikel, punkt eller led, skiljer sig från läsarens,
- en CRR-lydelse, en paragrafs lydelsedatum eller nivåer, en definition eller ett sidintervall har ändrats,
- ett direkt uppslag i `moduluppslag.js` eller en fast länk från portalen saknar mål,
- läroböckerna om IRK och ÖUP har andra kapitel än portalens förteckning.

Provet spärrar publiceringen och körs dessutom [varje morgon](https://github.com/IntenZe1337/bankrattsportalen/actions/workflows/sokindex.yml), eftersom läsarna kan ändras utan att portalen gör det. Det jämför mål och beteckningar, inte lagtextens ordalydelse. Den kontrolleras av källbevakningen.

Vid en avvikelse: utred först om läsaren eller indexet är rätt. Bygg sedan om indexet med `python verktyg/moduler.py` och höj versionsnumret för `lagar/moduler.js` i `index.html`.
