# Lagläsaren

Läsarens funktioner, import av lagtext och nya lagar. Till [översikten](../README.md).

## Gemensam lagläsare · 18 december 2026

Skriv exempelvis `13:3` eller `13 kap. 3 §` i **Paragrafsök**. **Fritext i lag och kommentarer** söker också i historiska kommentarutdrag. Filtrera på exempelvis lagtext eller författningskommentarer. Med F3 och Skift+F3 bläddrar du mellan träffarna. Läsarens och sökträffarnas lagnamn anges i bestämd form i lagens konfigurationsfil.

Välj **Alla författningskommentarer** under exempelvis [13 kap. 3 § LBF](../lagar.html#lbf/K13P3). Läs från den äldsta kommentaren eller hoppa med datumknapparna. Utdragen länkar till originalen. Där en ny bestämmelse har fått ett äldre nummer går det att växla mellan bestämmelserna i läsvyn. Saknade kommentarer markeras.

Öppna **FAQ** i rubrikraden för att läsa hur kommentarerna kopplas till paragraferna, vad datumen avser och vilka förarbeten som ingår. **Tillbaka** eller Escape tar dig till samma läsposition. Frågorna och länkarna till originalkällorna finns också under **Källor och FAQ** i sidfoten och läsmenyn.

På bred skärm läser du kommentarerna i den blå högerspalten. Den gröna vänsterspalten visar laglydelsen för samma datum. Långa lagutdrag kan rullas separat. På smal skärm visas kommentarerna i en spalt. Välj **Visa laglydelse** vid ett datum för att läsa utdraget i ett eget fönster på båda skärmstorlekarna. **Tillbaka** eller Escape tar dig till samma plats i kommentarerna.

Välj en understruken avsnittshänvisning i **Alla författningskommentarer** eller **Historik och kommentar**. Prova **avsnitt 4.8** i [15 kap. 14 § LBF](../lagar.html#lbf/K15P14) eller **avsnitten 11.2–11.4** i [22 § förvaltningslagen](../lagar.html#fl/P22). Varje avsnitt har en egen länk till rubriken i propositionen. Där det finns ett kort utdrag ur skälen på en annan sida länkas också den sidan. Välj hänvisningen igen för att fälla ihop den. Utdragen ingår inte i sparade citat av kommentaren.

### Kontroll av överväganden

Efter en arkivuppdatering kör du `python verktyg/overvaganden.py <LBF-mapp> <FL-mapp> --check` med PyMuPDF och de två PDF-mapparna med tillhörande `manifest.jsonl`. Utelämna `--check` för att bygga om `lagar/overvaganden.js` och uppdatera resursversionen i lagar.html. Kontrollera ändrade hänvisningar, avstavningar, rubriker och utdrag mot originalen. Länkarna använder fysisk PDF-sida. Prop. 2002/03:139 har flera delar och prop. 2016/17:180 har ett omslag före första numrerade sidan.

I underlaget 2026-12-19 finns 328 numrerade hänvisningar i 321 kommentarer. Av 390 avsnittsnummer leder 387 till 232 olika avsnitt i 61 propositioner. Tre nummer har inte kunnat beläggas som rubriker i respektive proposition. Det gäller 12.4.2 och 28.2.1 i prop. 2015/16:5 samt 4.1 i prop. 2025/26:253. Läsaren visar då en upplysning och länkar till den hänvisande kommentaren. En hänvisning kan vara missvisande även om avsnittsnumret finns. Kopplingen följer det tryckta numret.

Välj **Övriga förarbeten** under [3 kap. 9 § LBF](../lagar.html#lbf/K3P9) för att öppna propositionerna, utskottsbetänkandena och riksdagsskrivelserna för varje lydelse. Vald lydelse visas först. Från **Historik och kommentar** kan du utgå från en tidigare ändring. Länkarna gäller hela författningen. Där arkivet anger ett bakgrundsavsnitt finns en direktlänk till det.

Säkerhetskopior av LBF-citat med den tidigare namnformen ”Lag (2004:297) …” går att läsa in via **Sparat**. Befintliga poster behålls. När samma citat sparas på nytt får det lagens nuvarande visningsnamn och behåller bokmärket och anteckningen.

Nya svenska lagar ska kunna läggas till direkt i Bankrätt. Samma sida, sökning, innehållsförteckning och jämförelse används för alla lagar. De tre fristående läsarna behåller sina adresser. Inga ändringar behövs i IRK för att lägga till en svensk författning.

- [13 kap. 3 § LBF](../lagar.html#lbf/K13P3) öppnar gällande lydelse. [Jämför 4 kap. 4 §](../lagar.html#lbf/K4P4@2026-12-18~lbf/K4P4@2027-01-11). [Förarbetsförteckningen](../lagar.html#lbf/forarbeten) bygger på SFS-registret.
- Varje läsruta anges med lagens stabila nyckel, en paragraf eller övergångsbestämmelse och ett valfritt utgåvedatum. Ett utelämnat datum ger den lydelse som gäller i dag enligt underlaget, räknat i svensk tid. Ett okänt datum ger ett felmeddelande. Bevara daterade länkar och äldre utgåvor när grundvyn uppdateras. Migrera aldrig en äldre anteckning till en ny lydelse automatiskt.
- Den 18 december 2026 omfattade LBF 22 kapitel, 334 paragrafnummer inklusive 34 upphävda och en ombetecknad paragraf samt 27 poster med övergångsbestämmelser. Underlaget sträcker sig till SFS 2026:1080. Sex paragrafer har två lydelser och fyra andra har ett framtida upphävande. Datumvyerna 11 januari 2027 och 10 januari 2030 visar beslutade ändringar enligt detta underlag. Äldre lydelser före kontrollen ingår inte. Kontrollera gällande underlag vid varje uppdatering.
- [Riksdagens öppna data](https://data.riksdagen.se/dokument/sfs-2004-297.html) ger styckegränser och ankare. [Regeringskansliets fulltext](https://rkrattsbaser.gov.se/sfst?bet=2004:297) styr tecknen. Importen stannar om texterna skiljer sig efter normalisering av blanktecken och tankstreck. Efter struktureringen jämförs hela den återmonterade texten, även rubriker, ändringsnoter och övergångsbestämmelser, med fulltexten. Daterade noter visas som status och i källvyn. Tillåtna avstavningar vid radslut finns i lagens konfiguration.
- [Ändringsregistret](https://rkrattsbaser.gov.se/sfsr?bet=2004:297) ger 88 poster inklusive grundförfattningen. Länkarna till 83 propositioner kontrollerades mot respektive dokumenttitel och 27 länkar till Svensk författningssamling mot SFS-numret. Kopplingen följer författningsnumret i lagtextens ändringsnot. Den avser förarbeten till hela författningen. Saknas en not visas grundförfattningens förarbeten som bakgrund. Hänvisningar inom lagen är ett kontrollerat urval. Definitionerna hämtas ur 1 kap. 5 § LBF.

### Datum och nya ändringar

- `checked` i lagens konfiguration är dagen då källorna kontrollerades. `base` är grundvyns datum. Det används i länkar, bokmärken och citat och ska inte ändras efter den första importen.
- Underlaget för LBF kontrollerades den 22 december 2026 och omfattar 89 poster till och med SFS 2026:2211. Den ändrar 12 kap. 8 d § från den 1 januari 2027. Övrig lagtext är oförändrad sedan kontrollen den 18 december. Datumvyerna är 2026-12-18, 2027-01-01, 2027-01-11 och 2030-01-10.
- Läsaren byter lydelse vid midnatt svensk tid. Daterade länkar behåller sin lydelse och får en länk till den gällande. Sparade bokmärken och anteckningar flyttas inte. De finns kvar under **Sparat**.
- Källorna tar bort en äldre lydelse när ändringen har trätt i kraft. Importen behåller den från den sparade filen och lägger till nya lydelser med datum från ändringsregistret. Varje tillägg skrivs ut och ska granskas mot SFS.
- Importen stannar om en skillnad inte kan förklaras. Tre fält i konfigurationen löser det efter granskning. `effective` anger ett ikraftträdande per post, till exempel `{"K5P1": "2027-03-01"}`. `corrected` listar poster där källan bara har rättat texten. `reviewed` listar poster per ändringslag när en mellanliggande lydelse saknas i källan, till exempel `{"2027:50": ["K5P1"]}`. En sådan lydelse måste läggas in från SFS-trycket för att visas.
- Ta bort fälten när nästa import är klar. Återställ `lagar/` med Git före ett nytt försök om en import har skrivit fel datum.
- En ny ändring kräver också en post i `lagar/lbf.kallor.js` med SFS-utdrag, förarbeten och uppdaterade antal. Kontrollsumman där ska vara densamma som i `lagar/lbf.js`. Annars stängs arkivet av i läsaren.

### Hänvisningar till andra rättskällor

`lagar/hanvisningar.js` kompletterar de granskade hänvisningarna i `lagar/<lag>.kallor.js`, som alltid har företräde. Filen byggs med `python verktyg/hanvisningar.py --cache <mapp>`. Skriptet hämtar svenska författningar från riksdagen och EU-rättsakter från EU:s publikationsbyrå, i konsoliderad lydelse när en sådan är vald i `verktyg/eurattsakter.py`. Lagtexten ändras inte.

- En hänvisning länkas bara när målet finns i källan. Övriga skrivs ut. `--lista` visar alla nya länkar för granskning mot lagtexten.
- En uppräkning som ”29 § andra stycket och 33 § lagen (2014:968)” knyts till den lag som anges sist. Paragrafer vars kapitel framgår tidigare i meningen anges i `REVIEWED` efter kontroll mot lagtexten.
- En länk till ett helt kapitel visar kapitlets innehåll. En länk till en hel författning visar första paragrafen eller artikeln och kapitelrubrikerna. En lång artikel i en hel rättsakt avkortas med […].
- Kontrollen 2026-12-24 omfattar 586 nya länkar och 473 utdrag. Övergångsbestämmelser som finns bara i SFS-trycket anges ordagrant i `TRANSITIONS`. Riksdagen saknar fulltext för ändringslagarna 2022:803 och 2025:596.
- Kör skriptet igen efter en ny import av lagtext och höj versionen på `lagar/hanvisningar.js` i `lagar/lasning.js`. `tester/lagar.py` stoppar en hänvisning utan mål eller länk.

Stycken och punkter länkas av `withParts` i `lagar/lasning.js` när texten visas. ”4 § första stycket 2” blir en länk. Ett stycke utan paragraf leder till den egna paragrafen om inte orden runt om anger en annan bestämmelse. `tester/olankade.py` söker med en fristående sökning efter hänvisningar utan länk och ska köras efter varje ny import. Ett undantag i testet anger skälet.

`lagar/forarbeten.js` ger samma länkar i författningskommentarer, propositionsutdrag och äldre SFS-utdrag. Filen byggs med `python verktyg/forarbeten.py --cache <mapp>` och söks på textens kontrollsumma, så en ändrad text visas utan länkar tills skriptet har körts igen.

- En författningskommentar visar lydelsen den dag ändringen trädde i kraft. Propositionens skäl visar lydelsen dagen före, eller den första lydelsen om bestämmelsen var ny.
- Sidor och avsnitt i propositioner hämtas ur riksdagens PDF med `granskning/forarbetssidor.py` i tillsynslagens kodförråd, som ska ligga bredvid portalens. Inskannade propositioner visas ur riksdagens webbtext och märks så. Texter ur lagförslag står i `PROPOSALS`.
- Det gäller även andra lagar och EU-rättsakter när lydelsen finns hos utgivaren. `verktyg/aldre-lydelser.json` anger SFS-trycken. Annars visas riksdagens lydelse, och rutan anger om paragrafen har ändrats sedan dess. SFS-tryck från tiden före april 2018 har inte hämtats. I stället används `verktyg/propositionslydelser.json` med 301 lydelser. De är jämförda med en proposition eller ett betänkande, och rutan länkar till sidan. Fem paragrafer i förordningar kommer från lagen.nu utan sådan jämförelse, och det står i rutan. En post gäller bara de dagar som står i `days`. En upphävd paragraf visas i den lydelse som gällde, med uppgift om upphävandet. `ikraft` anger ikraftträdandet när riksdagens text saknar det, och kan gälla en enda paragraf. `nya` anger när en paragraf infördes, om den inte fanns vid den tid som texten handlar om.
- En hänvisning avser bestämmelsen som gällde när texten skrevs. En hänvisning i lagtext följer i stället den dag läsaren visar, om lagen inte anger en viss lydelse. Sådana låsta EU-akter står i `LOCKED` i `verktyg/eurattsakter.py`.
- `MEANT` i samma fil anger när ett förarbete avser en senare utgåva än den som gällde på dagen, till exempel när direktivet som genomförs har egna tillämpningsdagar. Varje rad ska vara kontrollerad mot ändringsakten.
- Hela lagar och kapitel visas med dåtidens kapitelrubriker och paragrafer ur `verktyg/aldre-innehall.json`. `forarbeten.py --behov FIL` skriver vad som behövs, och `aldre_innehall.py --cache MAPP FIL` hämtar det från lagen.nu.
- `CUT` i `hanvisningar.py` anger text som saknar sin början hos riksdagen. Rutan talar om att orden är hämtade från lagen.nu.
- Hänvisningar som bara kan förstås i sitt sammanhang och skrivfel i källan står i `GIVEN` efter läsning mot originalet. En rad som inte längre används stoppar skriptet.
- Kortnamn som BRL, LFV, ABL och FL tolkas efter propositionens tid i `SHORT` och `EU_SHORT`.
- Kontrollen 2026-12-25 omfattar 4 824 länkar i 1 139 texter. Ingen hänvisning saknar länk. SOU 1972:15 är hämtad från lagen.nu, eftersom riksdagen inte har den.
- Höj versionen på `lagar/forarbeten.js` i `lagar/lasning.js` när filen har byggts om.

### Buffertlagen och reservkällan · 25 december 2026

Lagen (2014:966) om kapitalbuffertar har 11 kapitel med 50 paragrafnummer, varav fyra upphävda, och två övergångsbestämmelser. Arkiv med författningskommentarer och äldre lydelser saknas. Därför har `buffertlagen.lag.json` inget fält `historyOnly`, och läsaren döljer det som bygger på arkivet.

Regeringskansliets databas svarade inte vid importen. Raden `"reserv": "lagen.nu"` gör att `importera.py` hämtar text och ändringsregister från lagen.nu, som återger databasen, med `verktyg/lagennu.py`. Texten ska stämma tecken för tecken med riksdagens. Dessutom är varje gällande paragraf och övergångsbestämmelse jämförd med den tryckta ändringen i Svensk författningssamling (SFS 2018:855, 2020:1212, 2021:482, 2024:390, 2026:228 och 2026:1071) eller med lagförslaget i prop. 2013/14:228 när paragrafen är oförändrad. SFS 2017:1150 och 2018:1957 kunde inte hämtas, men de paragrafer som de ändrade har ändrats igen.

När databasen svarar igen: ta bort raden `reserv`, kör `python verktyg/importera.py --lag buffertlagen`, granska skillnaderna och ta bort meningen om lagen.nu i FAQ. Använd bara en reservkälla när ansvarig utgivare inte svarar.

1 kap. 2 § 10 hänvisar till artikel 4.1.101 i tillsynsförordningen, som avser försäkringsföretagens primärkapital. Avvikelsen anges under paragrafen genom `related`.

### Lägga till en lag

1. Kontrollera ansvarig utgivares fulltext, ändringsregister, kommande lydelser och ankare. Skapa en fil med suffixet `.lag.json` i `verktyg` med samma fält som för LBF. Ange en stabil unik nyckel, en verifierad grunddag, källa, antal kapitel och antal textposter inklusive dubbla lydelser och övergångsbestämmelser. Granska ord som delats vid radslut. Lägg bara in kontrollerade länkar.
2. Kör `python verktyg/importera.py` från projektroten med Python 3, requests och beautifulsoup4. Skriptet hämtar källorna och skriver det gemensamma registret och lagfilerna. Med `--lag <nyckel>` hämtas bara en lag och de övriga lämnas orörda. För lagar utan kapitel anger `sectionStarts` de paragrafer där två rubriknivåer inleder ett avsnitt. Se `fl.lag.json` för en källrubrik utan egen HTML-tagg vid 40 § samt kontrollerade hänvisningar till paragrafintervall. Granska ändringarna och kontrollera att tidigare data inte försvinner.
3. En ny registerpost ger automatiskt en ingång under Rättskällor, paragrafuppslag, lagval i båda läsrutorna och förarbetsförteckning. Lägg till motsvarande namnlänkar i index.html för besökare utan JavaScript. Höj versionsnumren på ändrade resurser i båda HTML-filerna.
4. Kör `python verktyg/importera.py --check` för att jämföra källorna med de sparade filerna utan att skriva om dem. Kör sedan `python tester/lagar.py` med Playwright, Chrome och WebKit. Testet startar en tillfällig lokal webbserver, jämför alla LBF-kapitel och prövar även en syntetisk andra lag i minnet. För kontroll på nätet anges portalens fullständiga rotadress med avslutande snedstreck som argument.
5. För en fristående läskopia kan `python verktyg/offline.py ../Bankratt-LBF.html` bygga en ny fil utanför kodförrådet. Den innehåller lagdata och läsfunktioner. Portalen, originalkällorna och propositionerna nås via nätet. Inga sparade uppgifter följer med.
