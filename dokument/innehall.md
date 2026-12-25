# Innehåll och navigering

Hur portalen är ordnad, vad ämnesöversikterna bygger på och när de senast kontrollerades. Till [översikten](../README.md).

## Redaktionell struktur

Den 13 december 2026 fick Bankrätt tre ingångar till samma publicerade innehåll. Den grafiska profilen Norden och de befintliga adresserna behålls.

- Ämnesområden samlar material efter ämne. Kapitaltäckning samlar IRK och ÖUP samt ett urval ur tillsynslagen. Tillstånd samlar frågor om rörelsen, personer och företagsstruktur.
- Rättskällor är startsidan för både rotadressen och `#rattskallor`. Katalogen visas direkt under sökningen. Användarhjälp och uppgifter om förteckningarnas omfattning finns i FAQ. Rättskällorna ordnas efter källtyp. Varje post visar bara namnet som länk. EU-förordningar anges med rättsaktstyp och nummer, till exempel Delegerad förordning (EU) nr 529/2014, och ordnas efter år och nummer. Skriv ”nr” bara när det ingår i rättsaktens titel. Undantaget är tillsynsförordningen (CRR). En kort beskrivning av ämnet står i `data-topic` och visas i sökträffarna. Nummer finns kvar i sökindexet. Lägg inga ämnes- eller paragrafgenvägar under namnen. Tillsynslagen är gemensam för flera ämnen. Lagar, EU-rättsakter och riktlinjer på startsidan har samma grundtypografi och läsfärger som LBF. Länkar till de 15 texter som delas med IRK använder `portal=bankratt`. IRK har kvar sin egen startsida och sina läsinställningar.
- [Kompletterande IRK-källor](https://intenze1337.github.io/bankrattsportalen/#irk-kallor) leder till utgivarna. Här skiljs regler och beslut från myndighetsuttalanden, EBA:s frågesvar och regelförslag. Externa länkar ingår inte i jämförelsevyn. [FAQ om IRK](https://intenze1337.github.io/bankrattsportalen/#faq-irk-status) förklarar källornas rättsliga betydelse.
- Läroböcker samlar fem böcker. IRK (10 avsnitt) och ÖUP (21 avsnitt) förvaltas i sina moduler. De tre böckerna om Åbanken har var sin innehållsförteckning i portalen och en gemensam läsare.
- Lexikon samlar uppslagssidorna [Aktörer](https://intenze1337.github.io/bankrattsportalen/#aktorer) och [Begrepp](https://intenze1337.github.io/bankrattsportalen/#begrepp). Se [Lexikon](#lexikon).
- FAQ samlar vanliga frågor i fem kategorier. Frågorna finns i `index.html` och kan läsas utan JavaScript. Varje fråga har ett stabilt id för sökning och direktlänkar, exempelvis [Var hittar jag regeringens överväganden?](https://intenze1337.github.io/bankrattsportalen/#faq-overvaganden). Lagläsaren har också en egen FAQ med källor för den valda lagen.

ÖUP har tre ingångar. [EBA:s riktlinjer om ÖUP](https://intenze1337.github.io/oup-lasare/#eba-gl-2026-06) ligger under Rättskällor, [processens fyra delar](https://intenze1337.github.io/bankrattsportalen/#oup-delar) under Ämnesområden och [Så fungerar ÖUP](https://intenze1337.github.io/bankrattsportalen/#book-oup) under Läroböcker. Text, läsfunktioner och bok publiceras fortfarande från `oup-lasare`. Behåll adresserna för äldre länkar, punkter, citat och jämförelser.

Ingripanden och sanktioner leder till 15 och 17 kap. LBF. Förvaltningsrätt är fortfarande märkt ”Under uppbyggnad”. Sådana avsnitt innehåller enbart text. Behåll tidigare avsnittsadresser, men skapa inga genvägar, sökträffar eller externa ersättningslänkar till delar som saknar eget innehåll. Publicera en ingång när innehållet finns och länken har kontrollerats.

## Navigering och sökning

Under [Rättskällor](../index.html#rattskallor) ligger de svenska lagarna, förarbetena och [parallelluppställningarna](../index.html#parallelluppstallningar) tillsammans. Välj en lag för att se de rader som hänvisar till lagen eller **Samtliga** för att bläddra i alla sparade svenska tabeller. [Jämför två rättskällor](../jamfor.html) nås via FAQ. Vanliga ankarlänkar ger direktadresser och historik.

Sökningen i portal.js omfattar publicerade källor, utvalda bestämmelser, läroboksavsnitt samt paragrafnummer i tillsynslagen och lagregistret. Uppslag utan lagnamn, exempelvis 2:3, visar samtliga matchande lagar med tillsynslagen först. Skriv LBF 2:3 eller tillsynslagen 2:3 för att gå direkt till en lag. Se över registret vid lagändringar. Använd samma måladress för samma bestämmelse i ämnesvyn, rättskällevyn och sökningen.

Sökningen körs lokalt. Ljust läge är förvalt oavsett systemtema. Startsidan och jämförelsevyn delar färgval via `fmr:v1:theme`. Lagläsarens eget färgval sparas i `fmr:v1:lagar:theme`. I jämförelsevyn styr det gemensamma temat båda rutorna. Lagläsaren sparar valda bokmärken, citat och anteckningar lokalt med lag, nivå och datum eller SFS-nummer och utdragstyp. Flikens läshistorik använder sessionStorage. Lagtext och sökfrågor lämnar inte webbläsaren vid sökning. När en modul öppnas från en ämnesöversikt bevaras utfällda förklaringar, val i exemplen och länkens position i webbläsarens historikpost för sidan. Manrope levereras lokalt under licensen i OFL.txt.

## Lexikon

Varje uppslagssida är en egen vy i `index.html` med klassen `lexikon`. Menyposten Lexikon leder till Aktörer och är markerad i alla vyer med den klassen. Uppgifterna ligger i en `dl` per grupp, med en `div` per post. Växlaren överst leder mellan sidorna. Lägg till en ny sida i växlaren i samtliga vyer.

[Aktörer](https://intenze1337.github.io/bankrattsportalen/#aktorer) omfattar inte banker eller andra företag under tillsyn. Varje aktör har ett beständigt id, till exempel [`aktor-eba`](https://intenze1337.github.io/bankrattsportalen/#aktor-eba). Ändra inte id:t om aktören byter namn. Äldre namn och sökord står i `data-keywords`. Svenska namn på EU-organ och internationella organ följer EU-rättsakternas svenska text. Saknas ett sådant namn anges det engelska.

Kontroll den 25 december 2026. Svenska myndigheters uppgifter är jämförda med deras instruktioner och med lagen (2022:1568) om Sveriges riksbank, konsumentkreditlagen (2026:1011), lagen (2017:630) om åtgärder mot penningtvätt och finansiering av terrorism, förordningen (2024:1367) om en samordningsfunktion och 17 kap. 1 § LBF. EU-myndigheternas är jämförda med förordningarna (EU) nr 1092/2010, 1093/2010, 1094/2010, 1095/2010, 1024/2013 och 806/2014 samt (EU) 2024/1620. Övriga bygger på aktörernas egna webbplatser.

Myndigheten för redovisning och revision ersatte Revisorsinspektionen den 1 januari 2027 enligt förordningen (2026:2215). Bokföringsnämnden är sedan dess ett särskilt beslutsorgan inom myndigheten (6 §). Länken leder till Revisorsinspektionens webbplats. Byt den när den nya myndighetens adress kan beläggas.

[Begrepp](https://intenze1337.github.io/bankrattsportalen/#begrepp) förklarar termer i elva grupper. Varje begrepp har ett beständigt id, till exempel [`begrepp-lcr`](https://intenze1337.github.io/bankrattsportalen/#begrepp-lcr), och minst en källänk. Förklaringen är en kort omskrivning, inte ett citat. Det ska framgå när innehållet kommer från riktlinjer eller praxis och inte från bindande regler. Engelska namn och förkortningar står i `dt span`, övriga sökord i `data-keywords`, åtskilda med komma. Länka till översikterna och till Aktörer i stället för att upprepa deras innehåll.

Kontroll den 25 december 2026 mot CRR i lydelsen den 26 juni 2026 och CRD i lydelsen den 11 juli 2026. De artiklar som nämns har samma text i CRR per den 1 januari 2027 och i CRD per den 11 januari 2027. Svenska lagar är jämförda med riksdagens text samma dag. Övriga källor är bland annat FFFS 2010:7, 2014:1 och 2018:16, EBA/GL/2026/06, delegerad förordning (EU) 2015/61 och förordningarna (EU) nr 1093/2010 och (EU) 2017/2402.

Se över följande begrepp när reglerna ändras:

- Insättningsgaranti: beloppet bestäms i Riksgäldens föreskrifter RGKFS 2025:2. De bevakas inte.
- Kapitalgolv: andelen höjs stegvis till 2030 enligt artikel 465 CRR.
- Tredjelandsfilial: ta bort upplysningen om ikraftträdandet efter den 11 januari 2027.
- Primärkapital: 1 kap. 2 § lagen (2014:966) hänvisar till artikel 4.1.101 CRR, som avser försäkringsföretag. Förklaringen bygger därför på artikel 25 CRR.
- Lagen (2007:528) om värdepappersmarknaden, sparbankslagen (1987:619) och författningssamlingsförordningen (1976:725) bevakas inte.

## Kapitaltäckning

[Ämnesöversikten](https://intenze1337.github.io/bankrattsportalen/#kapitaltackning) skiljer mellan kapitaltäckningsreglernas tre pelare och [de fyra delarna av ÖUP](https://intenze1337.github.io/bankrattsportalen/#oup-delar). IRK hör till riskberäkningen. ÖUP är tillsynsmyndighetens prövning inom pelare 2 och omfattar fler frågor än kapitaltäckning. Ämnessidan ger sammanhanget. Läsaren kan fortfarande gå direkt till modulerna från startsidan.

Kontroll den 13 december 2026. Utgångspunkter är CRR (EU) nr 575/2013 i lydelsen den 26 juni 2026, särskilt artiklarna 92, 107, 143, 429, 431 och 465, CRD 2013/36/EU i lydelsen den 11 juli 2026, särskilt artiklarna 73, 97–98, 100–101, 104–104b, 128 och 141, 2 och 5 kap. tillsynslagen (2014:968) samt 2 och 8 kap. lagen (2014:966) om kapitalbuffertar. Den senare lagen anges i text eftersom den saknar egen modul. Den bevakas genom `verktyg/underlag.json`. Punktnumren 10, 37, 292, 333, 337 och 342 i EBA/GL/2026/06 avser den svenska texten. Riktlinjerna tillämpas huvudsakligen från den 1 januari 2027. Kontrollera punkt 10 och undantagen vid uppdatering. Den 23 december 2026 jämfördes EU-artiklarna med CRR per den 1 januari 2027 och CRD per den 11 januari 2027. Lydelsen var oförändrad. Övriga delar av översikten kontrollerades inte på nytt.

[Räkneexemplet](https://intenze1337.github.io/bankrattsportalen/#kapitalexempel) avser en fiktiv bank med 100 miljarder kronor i totalt riskvägt exponeringsbelopp och en kapitalbas som helt består av kärnprimärkapital. Testa de fyra utfallen med 9, 12, 14 och 15,5 miljarder. De ska visa underskott mot totalt ÖUP-kapitalkrav, underskott i bufferten, uppfyllda krav men underskriden vägledning respektive även uppnådd vägledning. Nivåerna för särskilt kapitalbaskrav, buffertar och vägledning är antaganden. Bruttosoliditeten bedöms separat.

## Tillstånd

[Ämnesöversikten](https://intenze1337.github.io/bankrattsportalen/#tillstand) skiljer mellan rörelsetillstånd, lämplighetsprövningar, godkännanden, anmälningar och tillstånd för enskilda transaktioner eller metoder. Den leder till bestämmelser och förarbeten i de befintliga modulerna. Hänvisningar till lagen (2004:297) om bank- och finansieringsrörelse (LBF) leder till den gemensamma lagläsaren. Hänvisningar till flera paragrafer inom samma kapitel öppnar den första i urvalet.

Kontroll den 13 december 2026. Svenska huvudkällor är 1 kap. 3–5 a, 7 och 7 a §§, 2–4 och 14 kap. LBF samt 1 a kap. tillsynslagen (2014:968). Kontrollera särskilt ändringarna i SFS 2026:1064, 2026:1065 och 2026:1072. Den 23 december 2026 jämfördes översikten med ändringarna i LBF och tillsynslagen den 1 och 11 januari 2027. De berör bara texten om utländska banker, som avser lydelsen den 11 januari 2027. Den får inte publiceras tidigare. Den 25 december 2026 kompletterades texterna om ny vd och om ledningsprövning med 9–9 b §§ FFFS 2023:13, som gäller oavsett företagets storlek. Punkterna 2 och 3 i övergångsbestämmelserna till SFS 2026:1072 styr ansökningar och avtal. EU-hänvisningarna avser samma lydelser av CRD och CRR som i Kapitaltäckning.

[Förvärvsexemplet](https://intenze1337.github.io/bankrattsportalen/#forvarvsexempel) avser ett fiktivt köp. Bank A har 1 000 miljoner kronor i godtagbart kapital. Prova alla kombinationer av 8 eller 10 procent i Bank B och ett innehav värt 120 eller 150 miljoner. Vid 10 procent aktualiseras ägarprövning. Vid 150 miljoner aktualiseras tillstånd för väsentligt förvärv. Även vid lägre ägarandel kan väsentligt inflytande ge ett kvalificerat innehav. I exemplet antas att så inte är fallet.
