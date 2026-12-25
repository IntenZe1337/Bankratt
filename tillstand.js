// Tillstånd och ägarprövning • Svensk rätt 2026-12-19 • Samtliga fall är fiktiva.
window.bankBooks.tillstand = [
  {
    id: 'rorelse',
    title: 'När krävs tillstånd?',
    question: 'Vilken del av affärsidén gör Åbanken till en bank?',
    scene: 'Du är bolagsjurist hos grundarna till Åbanken. Ett svenskt aktiebolag vill erbjuda företag ett konto för att ta emot kundbetalningar, betala leverantörer och ta ut pengar samma dag. Grundarna vill testa med tio kunder redan på måndag.',
    body: [
      'Börja med att rita två pilar. Den första visar hur betalningarna går. Använder bolaget ett generellt betalsystem, avsett för många fristående betalare och många fristående slutmottagare? Systemets ändamål spelar roll även under ett litet pilotförsök.',
      'Den andra pilen visar vägen tillbaka till kunden. Tar bolaget emot pengar som kunden efter uppsägning kan få ut inom högst 30 dagar? Om rörelsen omfattar båda leden är den bankrörelse enligt lagen om bank- och finansieringsrörelse (LBF). Huvudregeln är tillstånd före start. Pröva också undantagen i 2 kap.',
      'Gör en separat kontroll av finansieringsrörelse. Tar företaget i näringsverksamhet sikte på att ta emot återbetalningspliktiga medel från allmänheten och exempelvis lämna kredit? Kontrollera dessutom särreglerna för själva mottagandet av medel och för att lämna eller förmedla konsumentkrediter.'
    ],
    example: 'Bolaget ansluter till ett generellt betalsystem, tar självt emot pengarna och medger omedelbara uttag. Båda leden är uppfyllda. Inget undantag gäller i fallet. Flytta därför måndagens test till en miljö med påhittade saldon och simulerade betalningar tills bolaget har fått tillstånd.',
    takeaway: 'Följ pengarna genom systemet och tillbaka till kunden. Pröva sedan varje relevant tillståndsregel.',
    sources: [
      ['1 kap. 3–4 §§ LBF', 'lbf:1:3'],
      ['1 kap. 7 och 7 a §§ LBF', 'lbf:1:7'],
      ['2 kap. 1–3 §§ LBF', 'lbf:2:1']
    ],
    recall: ['Vilka två fakta om en kontotjänst behöver du för att känna igen bankrörelse?', 'Hur betalningarna förmedlas och hur snabbt kunden kan få ut mottagna medel efter uppsägning. Leta efter ett generellt betalsystem och en tid på högst 30 dagar.'],
    quiz: [
      'Bolaget förmedlar betalningar via ett generellt betalsystem. Pengarna kan tas ut först 31 dagar efter uppsägning. Vad kan du slå fast?',
      ['Tidsvillkoret för bankrörelse faller. Andra regler behöver prövas.', '31 dagar ligger utanför definitionen. Undersök bland annat mottagande av medel från allmänheten.'],
      ['Båda leden är uppfyllda eftersom en månad kan ha 31 dagar.', 'Lagen anger ett visst antal dagar. En kalendermånad kan vara längre.'],
      ['Bolaget får starta när bankrörelsens tidsvillkor faller.', 'Det finns självständiga regler om bland annat mottagande av återbetalningspliktiga medel.']
    ],
    exam: [
      'Ett bolag lånar enbart ut egna pengar till aktiebolag. Det börjar sedan ta emot återbetalningspliktiga medel från allmänheten för att finansiera lånen. Vilken analys ligger närmast?',
      ['Pröva finansieringsrörelse eftersom finansieringskällan har ändrats.', 'Nu finns både medel från allmänheten och kreditgivning. Kontrollera även undantag och den särskilda regeln om mottagande.'],
      ['Pröva bankrörelse eftersom utlåning ersätter betalningsförmedling.', 'Utlåning fyller ingen sådan funktion i definitionen av bankrörelse.'],
      ['Behåll bedömningen eftersom låntagarna fortfarande är företag.', 'Finansieringsrörelse kan föreligga även när kredittagarna är företag.']
    ]
  },
  {
    id: 'ansokan',
    title: 'Från plan till tillstånd',
    question: 'Vad behöver grundarna visa innan banken öppnar?',
    scene: 'Grundarna har säkrat finansiering. På första sidan i utkastet till ansökan står att startkapitalet motsvarar fem miljoner euro. I verksamhetsplanen står bara att en extern partner ska sköta riskerna. Du ska granska underlaget.',
    body: [
      'En ansökan är en prognos som behöver stöd i konkreta uppgifter. Finansinspektionen (FI) ska kunna bedöma om verksamheten kan drivas enligt reglerna. Beskriv tjänsterna och visa vem som fattar beslut, följer riskerna och får veta när något går fel.',
      'Rita ägarkedjan ända upp till de yttersta ägarna. FI prövar lämpligheten hos den som har eller väntas få ett kvalificerat innehav, alltså ett ägande som ger en viss andel eller möjlighet till väsentligt inflytande. Nära förbindelser får inte hindra effektiv tillsyn. Även ledning, nyckelpersoner och styrelsens samlade kompetens prövas.',
      'För ett bankaktiebolag ska startkapitalet finnas när rörelsen börjar. Miniminivån motsvarar fem miljoner euro beräknat vid tillståndsbeslutet. När banken växer behöver den också klara de löpande kapitalkraven.',
      'FI godkänner bolagsordningen i samband med tillståndet. Om banken senare beslutar att ändra bolagsordningen behövs godkännande av ändringen innan den får registreras.'
    ],
    example: 'Be grundarna beskriva ett avbrott hos partnern. Vem upptäcker avbrottet, vem kan stoppa nya affärer och hur får styrelsen en rapport? Svaren visar om ansvarsfördelningen fungerar. Beloppet på första sidan besvarar bara kapitalfrågan.',
    takeaway: 'Knyt varje del av affärsplanen till en ansvarig person, en kontroll och ett underlag som FI kan granska.',
    sources: [
      ['3 kap. 1–2 §§ LBF', 'lbf:3:1'],
      ['3 kap. 3–5 §§ LBF', 'lbf:3:3'],
      ['3 kap. 8 § LBF', 'lbf:3:8'],
      ['FI om ansökan och EU-förordning 2022/2580', 'https://fi.se/sv/sok-tillstand/hitta-tillstand/bank/bank--eller-finansieringsrorelse/']
    ],
    recall: ['Vilka två tidpunkter har betydelse för startkapitalet i ett bankaktiebolag?', 'Vid tillståndsbeslutet bestäms beloppet som motsvarar minst fem miljoner euro. Banken ska ha kapitalet när den börjar driva rörelsen.'],
    quiz: [
      'Efter öppningen beslutar bolagsstämman att ändra bankens bolagsordning. Vad är nästa steg före registrering?',
      ['Sök FI:s godkännande av ändringen.', '3 kap. 4 § LBF kräver ansökan om godkännande. Först därefter får en godkänd ändring registreras.'],
      ['Anmäl ändringen vid nästa årliga ägarrapport.', 'Ägarrapportering och godkännande av bolagsordningen har olika syften och tidpunkter.'],
      ['Sök ett nytt rörelsetillstånd för varje ändring.', 'Här prövas ändringen av bolagsordningen. En sådan ändring utlöser i sig inget generellt krav på nytt rörelsetillstånd.']
    ],
    exam: [
      'En nystartad bank uppfyller kapitalkravet. Nära förbindelser med ett ägarbolag hindrar effektiv tillsyn. Vilken följd har det för ansökan?',
      ['Tillstånd kan bara ges om tillsynshindret undanröjs.', 'Effektiv tillsyn är ett eget villkor i 3 kap. 2 § LBF, även vid god kapitalstyrka.'],
      ['Ett högre startkapital kan ersätta insynen i ägarstrukturen.', 'Tillsynshindret består även om banken förstärker kapitalet.'],
      ['Frågan uppkommer först vid ett senare ägarbyte.', 'Redan vid starten granskas nuvarande och förväntade nära förbindelser.']
    ]
  },
  {
    id: 'ledning',
    title: 'Ny vd och nya nyckelpersoner',
    question: 'När behöver banken agera före ett tillträde?',
    scene: 'Åbanken har vuxit och räknas nu som ett stort institut enligt EU:s tillsynsförordning (CRR). Banken vill utse en ny vd och en ny chef för riskhanteringsfunktionen. I kalendern har personalchefen satt samma sista anmälningsdag för båda.',
    body: [
      'Börja med bankens egen lämplighetsbedömning. För vd granskar banken bland annat anseende, kunskaper, erfarenhet, integritet och förmåga att tänka självständigt. För en ny styrelseledamot behöver banken också bedöma kompetensen i styrelsen som helhet. Om kraven brister måste banken agera enligt 3 kap. 4 a § LBF.',
      'Skilj sedan på att avse att utse någon och att faktiskt utse någon. Sedan 1 juli 2026 ska stora institut och stora dotterföretag enligt CRR anmäla en tilltänkt styrelseledamot eller vd till FI senast 30 arbetsdagar före tillträdet.',
      'När ett sådant institut utser vissa nyckelpersoner, däribland den som ansvarar för riskhanteringsfunktionen, ska det också göra en anmälan. Just den lagstadgade fristen på 30 arbetsdagar gäller styrelseledamot och vd. FI:s föreskrifter anger vilka uppgifter som krävs. Även mindre banker omfattas av informationskrav vid ledningsändringar.'
    ],
    example: 'Det återstår 22 arbetsdagar till den nya vd:ns tänkta start och anmälan är ännu oskickad. Även om banken anmäler i dag behöver tillträdet flyttas minst åtta arbetsdagar framåt för att ge 30 arbetsdagar. Hantera riskchefens anmälan separat och dokumentera båda lämplighetsbedömningarna.',
    takeaway: 'Identifiera först institutets storlek och personens funktion. Kontrollera sedan vilken händelse som styr anmälan.',
    sources: [
      ['3 kap. 2 § LBF', 'lbf:3:2'],
      ['3 kap. 4 a–4 b §§ LBF', 'lbf:3:4a'],
      ['FFFS 2023:13, 9–9 b §§ (PDF)', 'https://www.fi.se/contentassets/0f3bb34b2c4e485d935a2f7884c1fb26/fffs-2023_13-konsoliderad-version.pdf#page=2'],
      ['FI om stora institut', 'https://fi.se/sv/sok-tillstand/hitta-tillstand/bank/bank--eller-finansieringsrorelse/ledningsprovning--stora-institut/']
    ],
    recall: ['Vilka två grupper av personer skiljer 3 kap. 4 b § LBF mellan?', 'Tilltänkta styrelseledamöter och vd omfattas av förhandsfristen. Vissa nyckelpersoner ska anmälas när de utses. Båda reglerna gäller stora institut och stora dotterföretag enligt CRR.'],
    quiz: [
      'Den nya styrelseledamoten är erfaren. Samtidigt lämnar den enda ledamoten med djup kunskap om bankens största kreditrisk. Vad behöver banken särskilt undersöka?',
      ['Om den nya styrelsen sammantaget kan leda banken.', 'Varje ändring kräver en bedömning av styrelsens samlade förmåga. Identifiera vilken kunskap som faktiskt försvinner.'],
      ['Om den nya ledamoten har lika många yrkesår som den avgående.', 'Antalet år visar inte vilka risker styrelsen kan förstå och bedöma.'],
      ['Om en anmälan i rätt tid kan ersätta kompetensbedömningen.', 'Tidsfristen och kompetenskravet gäller parallellt.']
    ],
    exam: [
      'Ett stort dotterföretag enligt CRR utser en chef för internrevisionen, som är nyckelperson och saknar andra uppdrag. Vad följer av 3 kap. 4 b § LBF?',
      ['Utnämningen ska anmälas. Paragrafens förhandsfrist gäller andra roller.', 'Internrevision ingår i uppräkningen av nyckelfunktioner. Fristen är knuten till första stycket 1.'],
      ['Anmälan krävs bara om personen också blir styrelseledamot.', 'Ansvaret för internrevisionen är i sig en angiven nyckelfunktion.'],
      ['Anmälan ska nå FI senast 30 arbetsdagar före tillträdet.', 'Här är det första stycket 2 som gäller. Andra styckets frist avser styrelseledamot och vd.']
    ]
  },
  {
    id: 'inflytande',
    title: 'Kvalificerat innehav',
    question: 'Kan nio procent ge tillräckligt inflytande?',
    scene: 'Investeraren Mira vill köpa aktier i Åbanken. I mejlet till styrelsen står bara ”9 procent”. Innan du kan svara behöver du veta vad siffran mäter och vad som följer med aktierna.',
    body: [
      'Börja med två separata beräkningar. Hur stor del av hela aktiekapitalet kommer Mira att äga? Hur stor del av samtliga röster kommer hon att förfoga över enligt beräkningsreglerna? Olika aktieslag kan ge olika röststyrka. Det räcker att en av andelarna når 10 procent för att innehavet ska vara kvalificerat.',
      'Kontrollera sedan om innehavet även vid lägre andelar möjliggör ett väsentligt inflytande över ledningen. Läs exempelvis avtal om hur styrelsen utses och vem som kan påverka strategiska beslut. En enskild rättighet är en uppgift att värdera i sitt sammanhang.',
      'Rita också in indirekt ägande genom andra bolag. Börja med det sammanlagda innehavet efter köpet. I 1 kap. 5 a § LBF finns hänvisningar till detaljerade regler om beräkning och undantag. Om köpet medför ett första kvalificerat innehav ska köparen skriftligen söka och få FI:s tillstånd före förvärvet.'
    ],
    example: 'Miras aktier motsvarar 9 av 100 miljoner kronor i aktiekapital men ger 12 av totalt 100 miljoner röster. Kapitalandelen är 9 procent och röstandelen är 12 procent. Redan rösterna gör innehavet kvalificerat. Du behöver därför ingen särskild avtalsrätt för att nå den slutsatsen.',
    takeaway: 'Pröva kapital, röster och möjlighet till väsentligt inflytande var för sig. En träff räcker.',
    sources: [
      ['1 kap. 5 § LBF, kvalificerat innehav', 'lbf:1:5'],
      ['1 kap. 5 a § LBF', 'lbf:1:5a'],
      ['14 kap. 1 § LBF', 'lbf:14:1'],
      ['FI om ägarprövning', 'https://fi.se/sv/sok-tillstand/hitta-tillstand/bank/bank--eller-finansieringsrorelse/agarprovning/']
    ],
    recall: ['Varför räcker det sällan att få ett procenttal från en köpare?', 'Du behöver både kapitalandel och röstandel efter korrekt sammanräkning av direkt och indirekt ägande. Även vid två låga andelar kan innehavet ge möjlighet till väsentligt inflytande över ledningen.'],
    quiz: [
      'Anta nu att Miras första köp skulle ge 8 procent av både kapital och röster. I fallet är det klarlagt att innehavet ger möjlighet till väsentligt inflytande över ledningen. Vad krävs?',
      ['Mira ska ansöka och ha fått tillstånd före köpet.', 'Möjligheten till väsentligt inflytande är en självständig grund för kvalificerat innehav.'],
      ['Mira behöver tillstånd först när hon använder sitt inflytande.', 'Möjligheten räcker redan vid förvärvet. Hur hon sedan röstar avgör inte tillståndsplikten.'],
      ['Mira behöver tillstånd först vid ytterligare två procentenheter.', 'Tio procent är en tillräcklig gräns men ett lägre innehav kan ge väsentligt inflytande.']
    ],
    exam: [
      'En köpare har 6 procent direkt. Efter en affär räknas ytterligare 4 procent av kapitalet som indirekt innehav enligt 1 kap. 5 a § LBF. Röstandelen stannar på 7 procent. Vad gäller vid denna första tröskelpassage?',
      ['Kapitalandelen räcker för tillståndsplikt.', '6 + 4 = 10 procent av kapitalet. Lagen omfattar en andel som precis når gränsen.'],
      ['Röstandelen måste också nå 10 procent.', 'Varje andel prövas självständigt. Båda behöver alltså inte nå gränsen.'],
      ['Varje direkt och indirekt post måste ensam nå 10 procent.', 'De poster som enligt uppgiften ska räknas med prövas tillsammans.']
    ]
  },
  {
    id: 'trosklar',
    title: 'Köp, försäljning och rapportering',
    question: 'Vem ska kontakta FI när aktier byter ägare?',
    scene: 'Mira har efter tillstånd köpt 12 procent i Åbanken. Hon vill köpa ytterligare åtta procentenheter av Leo, som äger 25 procent. Här ger alla aktier samma rösträtt. Leo utgår från att Miras ansökan sköter allt.',
    body: [
      'Gör en rad för varje part. För köparen jämför du innehavet före och efter affären. Den som ökar ett kvalificerat innehav så att det når eller passerar 20, 30 eller 50 procent av kapitalet eller rösterna behöver nytt tillstånd före köpet. Det gäller också när ökningen gör banken till dotterföretag. Så blir det till exempel när ett bolag går från 50 till 51 procent av rösterna, trots att ingen ny procentgräns nås.',
      'På säljarens rad skriver du i stället när beslutet att sälja fattas. En ägare som beslutar att avyttra ett kvalificerat innehav eller minska det så att en relevant gräns underskrids ska skriftligen underrätta FI. Vid en minskning spelar skillnaden mellan att hamna på gränsen och att gå under den roll.',
      'Den tredje raden gäller Åbanken. När banken får kännedom om ett genomfört förvärv eller en avyttring som omfattas av reglerna ska den snarast anmäla händelsen till FI. Bankaktiebolaget ska dessutom årligen anmäla sina kvalificerade ägare och innehavens storlek.'
    ],
    example: 'Mira går från 12 till 20 procent och söker tillstånd i förväg. Leo går från 25 till 17 procent. Hans beslut att gå under 20 procent kräver skriftlig underrättelse. Åbanken anmäler sedan båda förändringarna snarast när den får kännedom om dem.',
    takeaway: 'Köparen söker tillstånd, säljaren underrättar och banken anmäler när respektive villkor är uppfyllda.',
    sources: [
      ['14 kap. 1 § LBF', 'lbf:14:1'],
      ['14 kap. 3 § LBF', 'lbf:14:3'],
      ['14 kap. 4 § LBF', 'lbf:14:4'],
      ['1 kap. 5 § LBF · Koncern', 'lbf:1:5'],
      ['1 kap. 11 § aktiebolagslagen (2005:551) · Dotterföretag', 'https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/aktiebolagslag-2005551_sfs-2005-551/#K1P11'],
      ['CRD art. 25 · Anmälan vid avyttring', 'crd:25']
    ],
    recall: ['Vad betyder det att landa på exakt 30 procent från var sitt håll?', 'Köparen som går från 29 till 30 procent når en tillståndsgräns. Säljaren som går från 31 till 30 procent har ännu inte underskridit den gränsen. Anta att kapital och röster följs åt och att inga andra trösklar berörs.'],
    quiz: [
      'Leo minskar i stället från 25 till exakt 20 procent av både kapital och röster. Han behåller sitt kvalificerade innehav. Vad följer av 20-procentsgränsen för honom?',
      ['Han har ännu inte gått under gränsen.', '20 är lika med gränsen. En minskning till 19 procent hade fört Leo under den.'],
      ['Han måste underrätta FI eftersom han når gränsen.', 'Att nå gränsen vid en ökning är regeln för köparen. Säljarens minskning bedöms i motsatt riktning.'],
      ['Han ska söka tillstånd för att behålla sina 20 procent.', 'Leo minskar sitt innehav. Något nytt köp som behöver tillstånd sker inte på hans sida.']
    ],
    exam: [
      'Miras bolag ökar sitt innehav från 34 till 45 procent. Genom förvärvet blir Åbanken för första gången dotterföretag till Miras bolag. Vad gäller?',
      ['Bolaget behöver tillstånd eftersom ett dotterförhållande uppstår.', 'När ökningen gör banken till dotterföretag finns en självständig tillståndsgrund.'],
      ['Bolaget kan vänta med tillstånd tills det når 50 procent.', 'Enbart siffergränserna fångar inte alla förändringar i kontroll.'],
      ['Bankens årliga ägarrapport fullgör bolagets skyldighet.', 'Årsrapporten är bankens egen uppgift. Förvärvaren måste ha sitt tillstånd före köpet.']
    ]
  },
  {
    id: 'provning',
    title: 'Prövningen och tidsfristen',
    question: 'När börjar de 60 arbetsdagarna räknas?',
    scene: 'Gå tillbaka till tiden före Miras köp från Leo. Hon söker tillstånd att gå från 12 till 20 procent. En uppgift om hur hon finansierar köpet saknas. Säljaren vill boka tillträde 60 arbetsdagar efter den första försändelsen. Du får granska tidplanen.',
    body: [
      'FI prövar dels om Mira är lämplig som ägare, dels om affären kan antas vara ekonomiskt sund. Hennes anseende, kapitalstyrka och sannolika påverkan på banken vägs in. Även risk för penningtvätt och finansiering av terrorism samt planerade ledningsbyten kan få betydelse.',
      'Markera tre händelser på en tidslinje. Först blir den skriftliga ansökan fullständig. Då ska FI enligt 14 kap. 1 § LBF skicka mottagningsbekräftelsen så snart som möjligt, senast inom tio arbetsdagar. Det andra datumet är dagen då FI skickar bekräftelsen. Då börjar bedömningsperioden. Markera till sist när FI ska ha meddelat beslut, normalt inom 60 arbetsdagar efter den skickade bekräftelsen.',
      'Begär FI kompletterande uppgifter kan perioden förlängas. Även parallella prövningar kan flytta slutdagen. Har FI vid den faktiskt tillämpliga periodens utgång inte meddelat beslut anses tillstånd beviljat. Kontrollera därför dokumenten innan du drar slutsatser av tystnad. FI kan också ange en frist för att genomföra ett godkänt köp.'
    ],
    example: 'Mira skickar först ett ofullständigt underlag. Efter komplettering skickar FI en bekräftelse. Flytta startmarkeringen till dagen då bekräftelsen skickades. Om FI sedan meddelar att perioden förlängs behöver du dessutom flytta slutmarkeringen innan du kan bedöma om tillträdet är möjligt.',
    takeaway: 'Håll isär fullständig ansökan, skickad bekräftelse och den slutdag som faktiskt gäller.',
    sources: [
      ['14 kap. 1 § tredje stycket LBF', 'lbf:14:1'],
      ['14 kap. 2 § LBF', 'lbf:14:2'],
      ['14 kap. 2 b–2 c §§ LBF', 'lbf:14:2b'],
      ['1 a kap. 15 § tillsynslagen', 'tl:1a:15']
    ],
    recall: ['Vad utlöser respektive tidsfrist i en vanlig ägarprövning?', 'En fullständig ansökan utlöser FI:s skyldighet att skicka bekräftelse inom högst tio arbetsdagar. När bekräftelsen skickas börjar den normalt 60 arbetsdagar långa bedömningsperioden.'],
    quiz: [
      'Det har gått 60 arbetsdagar sedan FI fick en fullständig ansökan och 55 sedan FI skickade sin bekräftelse. Ingen förlängning har skett. Vilken slutsats håller?',
      ['Fem arbetsdagar återstår av den ordinarie bedömningsperioden.', 'Perioden räknas från den skickade bekräftelsen. 60 minus 55 ger fem arbetsdagar.'],
      ['Tillstånd anses beviljat eftersom ansökan var fullständig för 60 arbetsdagar sedan.', 'Fullständigheten styr när FI senast ska skicka bekräftelsen. Den styr inte direkt slutdagen.'],
      ['Tio arbetsdagar återstår oavsett när bekräftelsen skickades.', 'Tio arbetsdagar är en yttersta frist för bekräftelsen. Den läggs inte automatiskt till perioden.']
    ],
    exam: [
      'Miras syskon ärver ett första kvalificerat innehav i en annan svensk bank. Hur påverkar förvärvssättet tillståndet?',
      ['Arvingen ska inom sex månader söka tillstånd att behålla aktierna.', '14 kap. 1 § LBF har en särskild regel för bland annat arv. Fristen löper från förvärvet.'],
      ['Arvingen ska inom 60 arbetsdagar anmäla innehavet till banken.', '60 arbetsdagar gäller FI:s bedömningsperiod. Här behöver arvingen själv ansöka hos FI.'],
      ['Arvingen kan avvakta tills ett frivilligt tilläggsköp planeras.', 'Även ett ärvt kvalificerat innehav kräver prövning för att få behållas.']
    ]
  },
  {
    id: 'forvarv',
    title: 'En affär, två prövningar',
    question: 'Hur kan ett köp av nio procent kräva tillstånd ändå?',
    scene: 'Nu byter Åbanken roll. Den vill för första gången köpa aktier i Sjöbanken, en svensk bank i en annan grupp. Åbanken får 9 procent av både kapital och röster. Innehavet är värt 160 miljoner kronor.',
    body: [
      'Se först affären från Sjöbankens sida. Hur stort blir Åbankens inflytande där? Vi antar att inga andra rättigheter ger möjlighet till väsentligt inflytande. Då utlöser de 9 procenten ingen ägarprövning enligt 14 kap. LBF.',
      'Byt sedan perspektiv. Hur stort blir åtagandet i förhållande till Åbankens kapital? Sedan 1 juli 2026 finns regler om väsentliga förvärv i 1 a kap. lagen (2014:968) om särskild tillsyn över kreditinstitut och värdepappersbolag, här kallad tillsynslagen. Jämför det sammanlagda innehavets värde efter förvärvet med köparens godtagbara kapital, ett särskilt kapitalmått enligt CRR. Vid minst 15 procent ska banken i förväg skriftligen söka tillstånd hos FI.',
      'En bank ska räkna både individuellt och på gruppnivå. FI bedömer särskilt om banken kan kontrollera riskerna efter köpet. I våra fall blir utfallet detsamma på båda nivåerna och inget undantag gäller.',
      'När båda tillståndsprövningarna pågår samtidigt gäller den bedömningsperiod som löper ut sist för båda. Håll ändå isär vad FI granskar i varje ärende.'
    ],
    example: 'Åbanken har 1 000 miljoner kronor i godtagbart kapital. Kvoten 160 / 1 000 blir 16 procent. Åbanken behöver alltså tillstånd för ett väsentligt förvärv. Om samma innehav i stället gav 11 procent av rösterna skulle även ägarprövning krävas.',
    takeaway: 'Mät inflytandet i målbanken och åtagandet i köparbanken. Skriv bankens namn under varje bråkstreck.',
    sources: [
      ['14 kap. 1–2 §§ LBF', 'lbf:14:1'],
      ['1 a kap. 8–10 §§ tillsynslagen', 'tl:1a:8'],
      ['1 a kap. 11 § tillsynslagen', 'tl:1a:11'],
      ['1 a kap. 14–15 §§ tillsynslagen', 'tl:1a:14'],
      ['FI om väsentliga förvärv', 'https://fi.se/sv/sok-tillstand/hitta-tillstand/bank/bank--eller-finansieringsrorelse/tillstand-for-forvarv-av-ett-vasentligt-innehav/']
    ],
    recall: ['Vilka två helt olika frågor besvarar 10 och 15 procent vid ett första bankköp?', '10 procent av målbankens kapital eller röster räcker för kvalificerat innehav. 15 procent av köparens godtagbara kapital är gränsen för ett väsentligt förvärv. Pröva även inflytande under 10 procent.'],
    quiz: [
      'Åbanken får vid ett första köp 12 procent av rösterna för ett innehav värt 140 miljoner. Godtagbart kapital är 1 000 miljoner. Vilka av de två tillstånden behövs med kapitlets antaganden?',
      ['Enbart tillstånd till kvalificerat innehav.', 'Rösterna når över 10 procent. Kvoten för köparen är 140 / 1 000 = 14 procent, under 15 procent.'],
      ['Enbart tillstånd till väsentligt förvärv.', 'Det är röstandelen i målbanken som passerar sin gräns. Innehavets värde når inte köparens tröskel.'],
      ['Både ägartillstånd och tillstånd till väsentligt förvärv.', '14 procent av köparens godtagbara kapital är för lite för den andra prövningen.']
    ],
    exam: [
      'En svensk bank köper sin första post i en annan svensk bank. Den får exakt 10 procent av rösterna. Innehavet är värt 120 miljoner och köparens godtagbara kapital är 800 miljoner. Samma utfall gäller i gruppen och inget undantag gäller. Vad krävs?',
      ['Båda tillstånden krävs.', '10 procent av rösterna räcker. 120 / 800 = 15 procent, precis den andra gränsen.'],
      ['Bara ägartillstånd krävs.', 'Även ett innehav på exakt 15 procent av köparens godtagbara kapital omfattas.'],
      ['Bara tillstånd till väsentligt förvärv krävs.', 'Ett innehav på exakt 10 procent av rösterna är redan kvalificerat.']
    ]
  },
  {
    id: 'holding',
    title: 'Ett nytt moderföretag',
    question: 'Varför räcker det inte att pröva den nya ägaren?',
    scene: 'Ett svenskt bolag, Ågruppen, ska bli moderföretag till Åbanken. I fallet är Ågruppen ett finansiellt moderholdingföretag som omfattas av 1 a kap. 1 § tillsynslagen. Bolaget planerar att styra bankens dagliga kreditbeslut men vill samtidigt ansöka om undantag.',
    body: [
      'Rita ett streck från Ågruppen ned till banken. Längs strecket finns frågan om ägarens lämplighet enligt LBF. Rita sedan en ram runt hela gruppen. Inom ramen är frågan vem som säkerställer att reglerna följs på gruppnivå och om FI kan granska helheten.',
      'Ett holdingföretag som omfattas av reglerna ska ansöka hos FI om godkännande eller undantag från kravet. Vid godkännande granskas bland annat arbetsfördelningen i gruppen, ledningens lämplighet, ägarbilden och möjligheten till effektiv tillsyn.',
      'För undantag måste alla villkor i 1 a kap. 3 § första stycket vara uppfyllda. Bland annat behöver ett behörigt dotterföretag bära det föreskrivna ansvaret. Holdingföretaget får inte medverka till att påverka driften av gruppen eller de berörda dotterföretagen.',
      'Pågår samtidigt en ägarprövning enligt LBF förlängs dess bedömningsperiod tills beslutet om godkännande eller undantag har meddelats. Markera därför båda ärendena i tidplanen.'
    ],
    example: 'Ågruppen kräver att varje större företagskredit ska godkännas av dess egen kreditchef. Det innebär i fallet att moderbolaget påverkar driften. Ett villkor för undantag faller därmed, även om Åbanken skulle sköta all rapportering för gruppen. Utred i stället ansökan om godkännande.',
    takeaway: 'Rita ägarens förbindelse med banken och sedan hela gruppen. Varje bild har sin egen rättsliga fråga.',
    sources: [
      ['1 a kap. 1–2 §§ tillsynslagen', 'tl:1a:1'],
      ['1 a kap. 3 § tillsynslagen', 'tl:1a:3'],
      ['1 a kap. 4 § tillsynslagen', 'tl:1a:4'],
      ['14 kap. 2 c § LBF', 'lbf:14:2c']
    ],
    recall: ['Varför behöver även ett passivt finansiellt moderholdingföretag som omfattas av 1 a kap. 1 § agera?', 'Företaget måste ansöka om godkännande eller om undantag. Passivitet kan bidra till att villkoren för undantag är uppfyllda, men FI prövar samtliga villkor.'],
    quiz: [
      'Ågruppen har slutat påverka driften. Inget behörigt dotterföretag har dock tagit det föreskrivna ansvaret. Kan FI medge undantag enligt 1 a kap. 3 § första stycket tillsynslagen?',
      ['Nej, villkoret om ansvarsfördelning återstår.', 'Kraven gäller tillsammans. Att ett hinder har undanröjts räcker inte när ett annat villkor fortfarande brister.'],
      ['Ja, om Ågruppen har tillräckligt eget kapital.', 'Kapitalstyrka kan inte ersätta det utpekade dotterföretagets ansvar.'],
      ['Ja, om ägarprövningen redan har avslutats.', 'Ägarprövningen besvarar en annan fråga och uppfyller inget ansvarsvillkor åt gruppen.']
    ],
    exam: [
      'Ett holdingföretag som omfattas av 1 a kap. 1 § tillsynslagen söker godkännande. Vad ska du särskilt kontrollera om FI ännu prövar samma företags förvärv av ett kvalificerat innehav i banken?',
      ['Hur holdingbeslutet påverkar ägarprövningens slutdag.', 'Enligt 14 kap. 2 c § LBF förlängs ägarprövningens period till beslutet i holdingärendet.'],
      ['Om ägarprövningen avslutas automatiskt när holdingansökan lämnas.', 'Ansökan inleder en separat prövning. De båda ärendena kan löpa parallellt.'],
      ['Om bankens rörelsetillstånd ersätter holdingföretagets ansökan.', 'Bankens tillstånd avser bankens verksamhet. Här prövas även moderföretaget.']
    ]
  },
  {
    id: 'ombildning',
    title: 'Överföring, fusion eller delning',
    question: 'Vad är det egentligen som ska flyttas?',
    scene: 'På mötet vill någon ”slå ihop låneaffärerna”. Förslagen på bordet är att sälja en låneportfölj, låta två svenska bankaktiebolag gå samman eller dela ett av bolagen. De tre alternativen kräver olika beslut.',
    body: [
      'En låneportfölj består av fordringar, alltså tillgångar. När Åbanken säljer en portfölj jämför du överföringen med bankens sammanlagda tillgångar. Vid överföring av skulder använder du i stället de sammanlagda skulderna. Gränsen för en väsentlig överföring är 10 procent, eller 15 procent mellan företag i samma grupp. Banken måste då ansöka skriftligen om FI:s tillstånd i förväg.',
      'Vid en fusion mellan två svenska bankaktiebolag ska de deltagande företagen söka FI:s tillstånd att verkställa fusionsplanen när den börjat gälla i samtliga företag. Bildar de genom fusionen en ny svensk bank krävs dessutom en ansökan om rörelsetillstånd och godkännande av bolagsordningen för den nya banken.',
      'Vid en inhemsk delning underrättar det överlåtande bolaget FI när planen börjat gälla i samtliga bolag. Tillståndspliktig verksamhet får bara gå till ett bolag som har rätt tillstånd. Bolagsverket ska inhämta FI:s yttrande vid sin prövning av om delningsplanen får verkställas.'
    ],
    example: 'Åbanken säljer lån värda 12 av totalt 100 miljarder kronor i tillgångar. Till en köpare utanför gruppen blir 12 procent en väsentlig överföring. Inom samma grupp ligger samma andel under gränsen. Att lånen också binder kapital ändrar inte vilken nämnare du ska använda.',
    takeaway: 'Identifiera först om parterna flyttar aktier, tillgångar eller skulder, eller om själva bolagen ombildas.',
    sources: [
      ['1 a kap. 21–23 §§ tillsynslagen', 'tl:1a:21'],
      ['1 a kap. 26–28 §§ tillsynslagen', 'tl:1a:26'],
      ['1 a kap. 38–40 §§ tillsynslagen', 'tl:1a:38'],
      ['3 kap. 2–3 §§ LBF', 'lbf:3:2']
    ],
    recall: ['Hur skiljer sig 15 procent vid en intern portföljförsäljning från 15 procent vid aktieköp?', 'För en portfölj som överförs inom gruppen jämförs värdet med de sammanlagda tillgångarna. Vid väsentligt aktieförvärv jämförs innehavets värde med köparens godtagbara kapital.'],
    quiz: [
      'Åbanken överför 9 av sina 60 miljarder kronor i skulder till ett företag inom samma grupp. Vad gäller enligt reglerna om väsentlig överföring?',
      ['Överföringen når gränsen och kräver tillstånd i förväg.', '9 / 60 = 15 procent. Vid exakt 15 procent omfattas även en överföring inom gruppen.'],
      ['Överföringen är fri eftersom båda ingår i gruppen.', 'Grupptillhörigheten ger en högre tröskel. Den tar inte bort prövningen.'],
      ['Andelen kan beräknas först när tillgångarnas storlek är känd.', 'Det är skulder som överförs. Jämför därför med de sammanlagda skulderna.']
    ],
    exam: [
      'Två svenska bankaktiebolag ska genom fusion bilda ett nytt svenskt bankaktiebolag. Vad tillkommer utöver ansökan om att verkställa fusionsplanen?',
      ['Rörelsetillstånd och godkännande av den nya bankens bolagsordning.', 'Vid fusion genom kombination bildas ett nytt bolag. 1 a kap. 27 § föreskriver de ytterligare ansökningarna.'],
      ['Enbart en underrättelse om att en inhemsk delning ska ske.', 'Här går två företag samman. Delningsreglerna avser en annan transaktion.'],
      ['Enbart en beräkning av om de överförda tillgångarna når 10 procent.', 'En fusion har egna regler om företagen och fusionsplanen. En kvot ger inget rörelsetillstånd åt den nya banken.']
    ]
  },
  {
    id: 'helhet',
    title: 'Styrelsens beslutsunderlag',
    question: 'Hur ger du styrelsen ett användbart besked om hela affären?',
    scene: 'I ett nytt fall äger Skog AB 8 procent av Åbanken och vill köpa 13 procentenheter från Kvarnen AB, som äger 32 procent. Efter köpet ska Skog byta vd. Åbankens styrelse frågar om alla förändringar kan anmälas på en gång.',
    body: [
      'Börja på ett blankt papper. Skriv vem som agerar, vad som förändras, vilken regel som styr och när åtgärden ska vidtas. Lämna en rad per händelse. Försök fylla i raderna innan du läser lösningen.',
      'I fallet är kapitalandel och röstandel lika. Skog saknar tidigare möjlighet till väsentligt inflytande. Inga indirekta innehav tillkommer. Båda ägarbolagen är svenska industriföretag utanför tillsynslagens regler om väsentliga förvärv och holdinggodkännande.',
      'Lägg särskilt märke till vilken juridisk person den nya vd:n ska leda. När en juridisk person har ett kvalificerat innehav i banken ska ägarbolaget snarast anmäla ändringar i sin egen ledning till FI. Detta kallas ägarledningsprövning. Bankens egen ledning kan sitta kvar.',
      'Avsluta med en kontrollfråga till parterna. Har någon redan genomfört förvärvet utan att ansöka? Då kan FI bland annat begränsa möjligheten att företräda aktierna på stämman och besluta om sanktionsavgift.'
    ],
    example: 'Skog går från 8 till 21 procent och behöver tillstånd före köpet. Kvarnen går från 32 till 19 procent och ska skriftligen underrätta FI om sitt beslut. Åbanken anmäler affären snarast när den får kännedom om överlåtelsen. Efter affären anmäler Skog snarast sin egen vd-ändring. Fyra åtgärder fördelas alltså på tre aktörer.',
    takeaway: 'Skriv ut aktör, förändring, regel och tidpunkt. Då syns både det som måste vänta och det som ska anmälas.',
    sources: [
      ['1 kap. 5 § LBF', 'lbf:1:5'],
      ['14 kap. 1 § LBF', 'lbf:14:1'],
      ['14 kap. 3–5 §§ LBF', 'lbf:14:3'],
      ['14 kap. 6–7 a §§ LBF', 'lbf:14:6'],
      ['FFFS 2023:13, 8 § (PDF)', 'https://www.fi.se/contentassets/0f3bb34b2c4e485d935a2f7884c1fb26/fffs-2023_13-konsoliderad-version.pdf#page=2']
    ],
    recall: ['Återge de fyra åtgärderna i fallet utan att titta. Vem ansvarar för varje åtgärd?', 'Skog söker tillstånd före köpet. Kvarnen underrättar FI skriftligen om sitt försäljningsbeslut. Åbanken anmäler överlåtelsen när banken får kännedom om den. Skog anmäler även sin egen ledningsändring efter förvärvet.'],
    quiz: [
      'Efter affären byter Kvarnen också vd. Kvarnen har 19 procent kvar. Vem ska anmäla den ändringen enligt 14 kap. 5 § LBF?',
      ['Kvarnen, eftersom bolaget fortfarande är kvalificerad ägare.', 'Även 19 procent räcker för ett kvalificerat innehav. Varje juridisk person ansvarar för sin egen ledningsändring.'],
      ['Skog, eftersom bolaget nu är den större av de två ägarna.', 'Skogs uppgift gäller Skogs egen ledning. Rangordningen mellan ägarna avgör inget här.'],
      ['Åbanken, eftersom alla vd-byten hör till bankens ledningsprövning.', 'Kvarnens vd leder ägarbolaget. Det är därför en fråga om ägarledningen.']
    ],
    exam: [
      'Ett svenskt industribolag köper 11 procent av rösterna i en bank utan att ansöka. Banken anmäler genast det genomförda köpet. Vilket besked är riktigt?',
      ['Köparen har brustit i sin skyldighet och FI kan begränsa rösträtten.', 'Bankens anmälan fullgör dess egen uppgift. FI kan enligt 14 kap. 6 § LBF besluta att köparen inte får företräda de aktier som tillståndskravet omfattar.'],
      ['Bankens anmälan gör att köparens tillstånd anses beviljat.', 'En händelseanmälan startar ingen bedömningsperiod för köparens tillstånd.'],
      ['Köparen har sex månader på sig att ansöka om att behålla aktierna.', 'Den särskilda fristen gäller exempelvis arv och bodelning. Här skedde ett planerat köp.']
    ]
  }
];
