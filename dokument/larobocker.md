# Läroböcker

Till [översikten](../README.md). Läroboken om IRK förvaltas i crr-rts-lasare och läroboken om ÖUP i oup-lasare.

## Tre läroböcker om Åbanken · 2026-12-19

- [Styrning, riskhantering och intern kontroll](https://intenze1337.github.io/bankrattsportalen/larobok.html#styrning/ansvar) följer företagsutlåningen från ett lokalt kreditbeslut till styrelsens uppföljning. Pröva gemensamma beroenden, en intern limit och kontrollfunktionernas ansvar.
- [Så fungerar kapitaltäckning](https://intenze1337.github.io/bankrattsportalen/larobok.html#kapital/forlust) går från bankens balansräkning till samtidiga kapitalkrav. Experimenten visar hur uttag, förluster, infasningen av kapitalgolvet och olika exponeringsmått påverkar banken.
- [Tillstånd och ägarprövning](https://intenze1337.github.io/bankrattsportalen/larobok.html#tillstand/rorelse) följer en bank från starten till förändringar i ägande och koncern. Undersök definitionen av bankrörelse, ökningar och minskningar av ägandet samt ett köp med två separata tillståndsfrågor.

I [Kapitalkravens uppbyggnad](https://intenze1337.github.io/bankrattsportalen/larobok.html#kapital/uppbyggnad) kan du bygga upp båda kapitalmåtten i fyra steg. Jämför samma 14 miljarder med riskvägda krav inklusive buffert på 13,5 och med ett bruttosoliditetskrav på 12. Den riskbaserade nivån med vägledning blir 15. Tillägget 1,5 är ett övningsvärde utanför standardstegen i FI:s metodtabell från 2023. Följ [ÖUP:s möjliga utfall](https://intenze1337.github.io/oup-lasare/#larobok-oup-1-utfall) för att pröva syftet med olika besked från FI.

Kapitaltäckningsboken har elva kapitel med historiska exempel, källor, syfte och återblickar. Styrningsboken och tillståndsboken har tio kapitel vardera. Alla 31 kapitel börjar med en förklaring av problemet, dess bakgrund och syftet med regleringen. Läs sedan fallet om Åbanken och formulera ett svar. Jämför med förklaringen och exemplet, lös övningen och försök sedan återge regeln med egna ord innan du visar modellsvaret. Kunskapstestet blandar en ny fråga per kapitel och räknar första svaret på varje fråga. Efteråt går det att göra om missade frågor. I innehållsförteckningen visas senaste utfallet per fråga, inklusive omprov.

Fel lägger kortet i repetitionskön direkt. Rätt svar på en ny fråga schemalägger kortet till nästa dag. Fortsatt lyckad återkallning ger 3, 7 och sedan 21 dagars intervall. Intervallen är redaktionella val. På repetitionssidan går det också att öva hela boken eller blanda tre kort från varje bok. Åbanken, parterna och övningsbeloppen är fiktiva. Kontrollera tillämplig lydelse, beräkningsnivå och undantag i de länkade källorna.

Läsaren kräver JavaScript. Läge, lösta övningar, testutfall och repetitionsdatum sparas bara i webbläsaren under `fmr:v1:laslage:` och `fmr:v1:studier:`. Om lagring blockeras fungerar övningarna i minnet tills dokumentet lämnas eller laddas om. Ingen inloggning behövs.

Manusen i `styrning.js`, `kapital.js` och `tillstand.js` använder stabila avsnitts-id. Behåll id vid redigering och synka rubrikerna i `index.html`. I manusets `quiz` och `exam` ligger det korrekta svaret först. Läsaren blandar ordningen. Källor med prefixen `lbf`, `tl`, `crr` och `crd` öppnas i befintliga lagläsare. Övriga länkar går till utgivaren. Kontrollera även antagandena i `ovningar.js` och `kapitalkrav.js` när en regel ändras. Källkontrollen anger vilka kapitel som bygger på en ändrad författning, se [Källbevakning](drift.md#källbevakning). Bakgrunden till styrning och tillstånd finns i `bakgrund.js` och till kapitaltäckning i `kapitalhistoria.js` samt det andra kapitlets manus. Håll fiktiva exempel i `scene` och `example`. Frågan i `question` visas först i fallet.

Kör `python tester/bocker.py` från roten med Playwright för Chromium och WebKit. Ange vid behov den publicerade rotadressen med avslutande snedstreck som argument. Provet kontrollerar bland annat kapitellänkar, källmål mot registren, övningar, gränsvärden, omprov, repetition och nekad webbläsarlagring.
