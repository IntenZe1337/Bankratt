// Rättsläge 2026-12-19. Fall, belopp, befattningsnamn och interna gränser är fiktiva.
{
  const styrning = 'https://www.fi.se/contentassets/6137dfb48719461d91ca23f569a14948/fffs-2014_1-konsoliderad-version.pdf';
  const kredit = 'https://www.fi.se/contentassets/2b00a4a8f3834fdb9a4be132d564add1/fffs-2018_16-konsoliderad-version.pdf';
  const fi = (sida, lagrum) => ['FFFS 2014:1, ' + lagrum, styrning + '#page=' + sida];
  const kr = (sida, lagrum) => ['FFFS 2018:16, ' + lagrum, kredit + '#page=' + sida];

  window.bankBooks.styrning = [
    {
      id: 'ansvar',
      title: 'Styrelsen och affären',
      question: 'Vem håller ihop risken när varje kontor gör sitt jobb?',
      scene: 'Tre kontor i den fiktiva Åbanken lånar ut till olika fastighetsbolag. Alla kontor håller sig inom sina befogenheter. Först när en hyresgäst säger upp sina avtal upptäcker styrelsen att samma företag hyr de flesta lokalerna i alla tre husen.',
      body: [
        'Följ pengarna. En hyresgäst kan påverka tre bolags förmåga att betala banken. Därför måste någon se hur lånen hänger ihop. Vi följer företagsutlåningen i ett svenskt bankaktiebolag. För exempelvis värdepappersrörelse och vissa it-risker behöver man kontrollera särskilda regler.',
        'Börja i 6 kap. lagen om bank- och finansieringsrörelse (LBF). Banken ska förstå och mäta sina risker, styra dem, rapportera dem internt och hålla dem under kontroll. Styrelsen ansvarar för att kraven i 1–3 §§ uppfylls. Dit hör också att bankens ställning går att överblicka.',
        'Finansinspektionens föreskrifter ger nästa steg. Affärsenheterna hanterar riskerna i vardagen. Styrelsen beslutar om ramarna. I Åbanken ger vd därför varje kontorschef i uppgift att kartlägga kundernas största intäktskällor. Bankens oberoende funktion för riskkontroll prövar hur väl arbetet fungerar.',
        'Proportionalitet innebär här att organisationen får anpassas till vad banken gör, i vilken omfattning och med vilken komplexitet. Även en liten bank måste upptäcka en gemensam sårbarhet.'
      ],
      example: 'Börja med tre låneakter. Lägg till en kolumn för största hyresgäst och sortera på namnet. Nu ser styrelsen varför tre godkända krediter tillsammans kan kräva en ny riskbedömning. Kolumnen är Åbankens lösning.',
      takeaway: 'Affärsenheten hanterar risken dagligen. Styrelsen ansvarar för att helheten fungerar.',
      sources: [
        ['6 kap. 2 § LBF', 'lbf:6:2'],
        ['6 kap. 4 a och 4 b §§ LBF', 'lbf:6:4a'],
        fi(1, '1 kap. 1–1 a §§'),
        fi(3, '2 kap. 1 och 3–5 §§'),
        fi(8, '5 kap. 2 §'),
        fi(11, '7 kap. 3 § 1–3')
      ],
      recall: [
        'Vad kan gå förlorat om styrelsen bara läser varje kontors kreditbeslut för sig?',
        'Flera kunder kan vara beroende av samma inkomstkälla. Det är ett exempel på koncentrationsrisk. En gemensam störning kan drabba hela portföljen trots att varje beslut ryms inom kontorets mandat.'
      ],
      quiz: [
        'Vilken uppgift ligger kvar hos kontoren när Åbanken inför oberoende riskkontroll?',
        ['Hantera riskerna i den dagliga utlåningen', 'Kontoren måste fortfarande förstå, värdera och följa sina kundrisker. Riskkontroll granskar hur det går.'],
        ['Fastställa bankens samlade riskaptit', 'Kontoren bidrar med underlag. Styrelsen beslutar hur mycket risk banken sammantaget accepterar.'],
        ['Oberoende granska sin egen riskhantering', 'En egen kontroll ingår i det dagliga arbetet. För en oberoende bedömning måste den som granskar stå fri från verksamheten.']
      ],
      exam: [
        'En liten bank har en enda företagskund som svarar för en stor del av utlåningen. Vad innebär proportionalitet när den organiserar riskarbetet?',
        ['Anpassa arbetssättet och fånga ändå koncentrationen', 'Storlek är bara en faktor. En koncentrerad portfölj kan kräva ingående analys även i en liten verksamhet.'],
        ['Avstå från samlad analys så länge kunden betalar', 'Beroendet finns redan innan en betalning uteblir. Banken behöver också bedöma framtida risker.'],
        ['Kopiera organisationen hos landets största bank', 'Det avgörande är om lösningen fungerar för den egna verksamhetens risker och komplexitet.']
      ]
    },
    {
      id: 'riskaptit',
      title: 'Riskaptit och limiter',
      question: 'Hur mycket får fastighetslånen växa?',
      scene: 'Åbanken vill låna ut mer till fastighetsbolag utan att bli alltför beroende av en enda bransch. I dag är 28 av 100 miljarder kronor utlånade till fastighetsbolag. Företagschefen vill låna ut fem miljarder till dem nästa år.',
      body: [
        'Riskaptiten beskriver vilken risk banken accepterar för att nå sina mål. Styrelsen beslutar om den och om riskstrategin, alltså hur banken ska hålla sig inom aptiten. För kreditrisk måste banken bland annat ta ställning till hur lånen ska fördelas och hur koncentrerad portföljen får bli.',
        'Gör ambitionen mätbar. En limit är en gräns för exponeringen. Åbanken har valt högst 30 procent fastighetslån av hela utlåningen. Det är en egen gräns för just det här fallet. Ett mandat anger i stället vilka beslut någon får fatta.',
        'Beräkna andelen efter affären. Räkna först ihop alla fastighetslån. Dela sedan med all utlåning efter förändringen. När banken ger ett nytt fastighetslån växer båda beloppen. Vi antar att inga lån återbetalas under tiden.',
        'Om styrelsen överväger att ändra kreditriskaptiten behöver banken analysera effekterna skriftligt före beslutet. Efteråt ska banken följa upp och utvärdera vad förändringen ledde till.'
      ],
      example: 'Fem miljarder i nya fastighetslån ger 33 av 105 miljarder, ungefär 31,4 procent. Med ytterligare fem miljarder till andra branscher blir det 33 av 110, precis 30 procent. I båda fallen har banken lika många kronor utlånade till fastighetsbolag.',
      takeaway: 'Riskaptiten anger riktningen, limiten sätter gränsen och mandatet anger vem som får besluta.',
      sources: [
        fi(3, '1 kap. 3 § 8–13'),
        fi(4, '2 kap. 3–4 §§'),
        fi(8, '5 kap. 7–9 §§'),
        kr(2, '2 kap. 1–3 §§')
      ],
      recall: [
        'Varför kan en sjunkande andel fastighetslån dölja en växande exponering?',
        'Lånen till fastighetsbolag kan ha ökat i kronor samtidigt som resten av portföljen vuxit snabbare. Följ både beloppet och andelen.'
      ],
      quiz: [
        'Om Åbanken bara ger tre miljarder i nya fastighetslån, hur ligger den till mot sin limit?',
        ['Strax över gränsen med 31 av 103', '31 delat med 103 är ungefär 30,1 procent. Jämför före avrundning till hela procent.'],
        ['Precis på gränsen efter avrundning', '31 av 103 visas som 30 procent utan decimaler. Avrundningen döljer att banken har passerat gränsen.'],
        ['Tydligt över gränsen med 31 av 100', 'Här växte bara täljaren. De nya lånen ingår även i bankens totala utlåning.']
      ],
      exam: [
        'Styrelsen vill ändra kreditriskaptiten så att mer utlåning kan samlas i en bransch. Vad krävs med anledning av just den ändringen?',
        ['Analysera påverkan skriftligt i förväg och utvärdera utfallet efteråt', 'Pröva hur hela kreditrisken, fördelningen och koncentrationen förändras. Jämför sedan effekten med analysen.'],
        ['Höj först gränsen och dokumentera vid nästa ordinarie årsöversyn', 'Den skriftliga analysen ska finnas före beslutet om ändrad kreditriskaptit.'],
        ['Låt varje kontor bedöma sin kundstock och behåll bara lokala analyser', 'Även den sammanlagda effekten på portföljen behöver undersökas. Lokala bedömningar kan missa gemensamma beroenden.']
      ]
    },
    {
      id: 'kreditbeslut',
      title: 'Ett spårbart kreditbeslut',
      question: 'Räcker en värdefull fastighet som skäl för ett lån?',
      scene: 'Hamnmagasinet AB söker ett företagslån hos Åbanken. Fastigheten är värd mer än lånet. Den största hyresgästens avtal löper ut om sex månader. Kreditkommittén får en värdering och förra årets bokslut.',
      body: [
        'Pröva två frågor var för sig. Kan bolaget betala ränta och amortering på avtalade datum? Hur mycket kan banken förlora om den måste ta säkerheten i anspråk? En värdering kan ge stöd för den andra bedömningen samtidigt som underlaget för den första är tunt.',
        'Enligt 8 kap. LBF får banken bevilja krediten först när den har goda grunder att räkna med att avtalet kan fullgöras. Beslutsfattaren behöver tillräcklig information. Historiken ger en utgångspunkt för att bedöma framtiden.',
        'För den här företagskrediten kräver Finansinspektionens (FI:s) föreskrifter en känslighetsanalys. Variera viktiga antaganden och pröva både återbetalningsförmågan och risken för att säkerheten faller i värde. En tom lokal kan samtidigt ge lägre hyra och lägre försäljningspris.',
        'Till sist måste beslutet gå att följa. Dokumentera underlaget, vilka personer och vilken instans som beslutade, vilka villkor som bestämdes och vilka överväganden som bar beslutet.'
      ],
      example: 'Efter drift finns 5,5 miljoner kronor per år för lånebetalningar på 4,8 miljoner. Marginalen är 700 000 kronor. Om det tillgängliga beloppet sjunker med en femtedel återstår 4,4 miljoner. Då saknas 400 000 kronor. Kommittén behöver undersöka hur bolaget kan täcka gapet och hur vakansen påverkar pantens värde.',
      takeaway: 'Följ betalningsflödet, pröva säkerheten och lämna ett beslut som går att återskapa.',
      sources: [
        ['8 kap. 1–3 §§ LBF', 'lbf:8:1'],
        kr(1, '1 kap. 3 §'),
        kr(5, '4 kap. 4–5 §§ och 5 kap. 1–2 §§')
      ],
      recall: [
        'Vilka två delar av kreditrisken kan förändras när en stor hyresgäst flyttar?',
        'Lägre hyra kan göra det svårare att betala lånet. Samtidigt kan lokalen som banken har säkerhet i förlora värde.'
      ],
      quiz: [
        'Banken får en färsk värdering som tar höjd för tomma lokaler. Vilken analys behöver fortfarande synas i kreditprövningen?',
        ['Hur bolagets betalningar klaras när hyror faller bort', 'Värderingen kan hjälpa banken att bedöma säkerheten. Kassaflödet behöver prövas särskilt.'],
        ['Hur kreditbeloppet förhåller sig till kontorets mandat', 'Mandatet avgör vem som får besluta. Kundens förmåga att betala behöver prövas även när rätt person fattar beslutet.'],
        ['Hur stor del av portföljen som ryms under sektorslimiten', 'Det är en annan relevant analys. Den kan inte fylla luckan i prövningen av just bolagets återbetalning.']
      ],
      exam: [
        'Åbanken kan visa fullständiga kalkyler för ett annat lån. I akten står bara ”beviljas”. Vad skulle bäst göra beslutet spårbart?',
        ['Ange beslutsinstans, personer, villkor och avgörande skäl', 'Då kan granskaren knyta underlaget till ett faktiskt beslut och se hur kommittén bedömde det.'],
        ['Bifoga hela delegationsordningen och en aktuell deltagarlista', 'Behörigheterna säger vem som får besluta. Granskaren behöver se vem som faktiskt beslutade och på vilka grunder.'],
        ['Bifoga det påskrivna låneavtalet och kommande betalningsplan', 'Avtalet visar villkoren, men lämnar beslutsfattarna och deras överväganden oklara.']
      ]
    },
    {
      id: 'riskkontroll',
      title: 'Riskkontroll',
      question: 'Hur kan två rapporter visa olika risk för samma lån?',
      scene: 'Åbankens månadsrapport visar 29 procent fastighetslån. En analytiker hittar två miljarder i lån till fastighetsbolag registrerade som handel. Dessa lån ingår redan i totalsumman på 100 miljarder. Företagschefen vill rätta siffran nästa månad.',
      body: [
        'Riskkontroll ger styrelsen en självständig bild av bankens risker. Funktionen ska undersöka både hur riskerna utvecklas och hur väl affärsenheterna övervakar dem. Ett klassificeringsfel kan alltså säga något om hela bankens förmåga att styra sin utlåning. Underliggande data för mätning av kreditrisk ska vara tillförlitliga och fullständiga.',
        'Börja med att avgöra vad som har hänt. Har banken lånat ut mer, ändrat definitionen av fastighetslån eller räknat fel? Samma siffra kan kräva olika åtgärder. Jämför låneakterna med den beslutade definitionen och stäm av totalsumman.',
        'När en limit har överträtts ska riskkontroll utvärdera överträdelsen och ge berörda funktioner resultatet. Bankens interna regler ska beskriva hanteringen. Åbanken kräver att företagschefen får en bedömning samma dag. Den tidsgränsen hör till övningen.',
        'Skilj överträdelsen av en intern gräns från frågan om banken följer bindande regler. En överskriden egen branschlimit avgör inte ensam den rättsliga frågan. Ett varaktigt fel som gör övervakningen otillförlitlig ger däremot skäl att granska om bankens kontroller uppfyller kraven.'
      ],
      example: 'Flytta två miljarder från handel till fastigheter. Andelen blir 31 av 100, alltså 31 procent. Limitöverskridandet är en procentenhet. Den ekonomiska risken fanns redan före rättelsen. Kontrollera därför äldre rapporter för att hitta första dagen då gränsen faktiskt passerades.',
      takeaway: 'Rätta mätningen, bedöm exponeringen och undersök varför kontrollen missade den.',
      sources: [
        ['6 kap. 2 § LBF', 'lbf:6:2'],
        fi(8, '5 kap. 7–9 §§'),
        fi(11, '7 kap. 3 § 1–3 och 7'),
        kr(4, '3 kap. 1–2 §§')
      ],
      recall: [
        'Hur skiljer sig en omklassificering från ett nytt lån när du räknar andelen fastighetslån?',
        'Vid omklassificering mellan branscher ligger totalsumman kvar. Ett nytt fastighetslån ökar både branschbeloppet och totalen.'
      ],
      quiz: [
        'Låneakterna bekräftar överskridandet. Vilken uppgift har riskkontroll enligt reglerna om limiter?',
        ['Utvärdera överträdelsen och informera berörda funktioner', 'De som ska agera enligt bankens regler behöver en oberoende bedömning av utfallet.'],
        ['Besluta om ny riskaptit så att portföljen ryms inom den', 'Beslutet om riskaptit ligger hos styrelsen. En höjd gräns i dag förklarar heller inte felet i går.'],
        ['Överta registreringen av lån från företagsavdelningen', 'Egen handläggning av de lån som ska kontrolleras skulle äventyra funktionens oberoende.']
      ],
      exam: [
        'I en annan bank passerar en egen branschlimit efter att flera kunder i andra branscher har löst sina lån. Vilken slutsats håller?',
        ['Andelen kan stiga utan nyutlåning och överträdelsen behöver utvärderas', 'En mindre nämnare kan räcka. Förklaringen är en del av den bedömning riskkontroll ska göra.'],
        ['Eftersom beloppet är oförändrat kan den relativa limiten lämnas utan åtgärd', 'Banken valde en andelsgräns. Även förändringar i övriga portföljen påverkar koncentrationen.'],
        ['Eftersom andelen steg är det redan klarlagt att banken har överträtt LBF', 'För en sådan slutsats krävs också att man identifierar ett lagkrav och visar på vilket sätt det åsidosatts.']
      ]
    },
    {
      id: 'regelefterlevnad',
      title: 'Regelefterlevnad',
      question: 'Vilken regel behöver banken faktiskt följa?',
      scene: 'En handläggare ber Åbankens funktion för regelefterlevnad, ofta kallad compliance, förklara om en person får besluta om ett lån. På skrivbordet ligger en föreskrift, ett allmänt råd och bankens instruktion. De verkar ge tre olika svar.',
      body: [
        'Läs först vad varje text reglerar. En bindande föreskrift kräver att banken skiljer arbetsuppgifter åt och förebygger intressekonflikter. En person får som utgångspunkt inte ensam sköta hela transaktionen från början till slut. För obetydliga transaktioner finns ett undantag från just det senare kravet.',
        'Ett enmansbeslut gäller däremot ett enskilt steg. FI:s allmänna råd om kreditriskkultur rekommenderar återhållsamhet med sådana beslut. Rådet vägleder hur banken kan uppfylla kraven. Det är viktigt att skilja rekommendationen från den bindande föreskriften.',
        'Läs sedan bankens egen delegationsordning. Där ska det gå att se under vilka förutsättningar en person får bevilja kredit. Åbanken har valt en strängare lösning och kräver två beslutsfattare för alla fastighetslån.',
        'Regelefterlevnad ska ge råd, utbilda vid regeländringar och kontrollera efterlevnaden av både externa regler och relevanta interna regler. När funktionen finner en avvikelse behöver den ange exakt vilken regel i vilket led som berörs.'
      ],
      example: 'En handläggare utreder lånet. En chef beslutar ensam och en kollega sköter utbetalningen. Flera personer deltog alltså i kedjan. Chefen avvek ändå från Åbankens tvåpersonerskrav. Det har också betydelse för prövningen mot FI:s bindande krav att fatta kreditbeslut i enlighet med bankens interna kreditriskregler.',
      takeaway: 'Identifiera källan, läs vilket moment den avser och jämför med vad som faktiskt hände.',
      sources: [
        fi(5, '2 kap. 10 §'),
        fi(12, '8 kap. 1 och 3 §§'),
        kr(3, '2 kap. 3 § 1'),
        kr(4, '2 kap. 4 § med allmänna råd'),
        kr(5, '5 kap. 1 § 3')
      ],
      recall: [
        'Varför kan en bank behöva granska ett enmansbeslut även när tre personer arbetat med lånet?',
        'Krav på arbetsfördelning genom hela processen och krav på vem som får fatta själva beslutet avser olika moment. Kontrollera både föreskrifterna och bankens mandat.'
      ],
      quiz: [
        'En chef tycker att det räcker att kontrollera externa regler. Vad ingår också i regelefterlevnadens uppdrag?',
        ['Granska om relevanta interna regler faktiskt följs', 'Interna regler kan ange hur banken ska uppfylla ett externt krav och måste också omfattas av kontrollen.'],
        ['Själv fatta kreditbeslut när ett mandat är oklart', 'Funktionen kan ge råd om mandatet. Den får inte ta över verksamhet som den själv ska kontrollera.'],
        ['Fastställa bankens interna regler för regelefterlevnad', 'Funktionen kan bidra med kunskap. Styrelsen fattar beslut om dessa interna regler.']
      ],
      exam: [
        'En bank vill tillåta enmansbeslut i vissa fall. Hur bör juristen hantera FI:s allmänna råd om återhållsamhet?',
        ['Pröva hur lösningen möter bindande krav och beakta rådet', 'Identifiera de krav som måste uppfyllas och bedöm om den valda ordningen ger en sund kreditprocess.'],
        ['Behandla rådet som ett bindande förbud mot enmansbeslut', 'Rådet rekommenderar återhållsamhet. Ett absolut förbud följer inte av det.'],
        ['Låt den interna instruktionen gå före en oförenlig föreskrift', 'Interna regler kan vara mer restriktiva. De kan inte sätta en bindande föreskrift ur spel.']
      ]
    },
    {
      id: 'internrevision',
      title: 'Internrevision',
      question: 'Vem undersöker om kontrollerna fungerar?',
      scene: 'Riskkontroll har granskat tjugo lån och hittat rätt branschkod i varje akt. Ändå saknades två miljarder i fastighetsutlåningen. Åbankens styrelse ber internrevisionen undersöka hur en felfri kontroll kunde ge en missvisande bild.',
      body: [
        'Internrevisionen granskar bland annat hur bankens riskhantering och interna kontroll fungerar. I uppdraget ingår att bedöma kvaliteten i de andra kontrollfunktionernas arbete. Här är den viktigaste frågan hur riskkontroll valde sina tjugo lån.',
        'Skilj på kontrollens utformning och dess genomförande. En person kan ha följt instruktionen perfekt trots att metoden omöjligt kan upptäcka den typ av fel banken vill hitta. En väl vald metod kan också brista när någon hoppar över moment.',
        'Internrevisionen lyder direkt under styrelsen och arbetar efter en aktuell, riskbaserad revisionsplan som styrelsen fastställer. Riskbaserad betyder att riskerna styr vad som prioriteras. Den missade koncentrationen ger ett konkret skäl att granska urvalet.',
        'Funktionen får rekommendera förbättringar och ska följa upp genomförandet. Den får däremot varken delta i andra funktioners arbete eller själv utforma och välja bankens verktyg för riskhantering. Den gränsen gör det möjligt att senare pröva lösningen självständigt.'
      ],
      example: 'De tjugo lånen valdes ur listan över fastighetslån. Där kunde riskkontroll upptäcka felaktigt inkluderade lån. Ett fastighetslån registrerat som handel hade däremot ingen chans att komma med. Internrevisionen jämför därför listan med låneakter från andra branscher.',
      takeaway: 'Fråga vilket fel som aldrig skulle kunna synas i det valda urvalet.',
      sources: [
        fi(13, '9 kap. 1–2 §§ och 5 § 1–5, 8–10'),
        fi(11, '7 kap. 3 § 1–3')
      ],
      recall: [
        'Hur kan en kontroll vara rätt utförd och ändå ge ett missvisande resultat?',
        'Metoden kan utesluta de fel som ska upptäckas. Om alla granskade lån redan är märkta som fastighetslån finns inga felaktigt utelämnade lån i urvalet.'
      ],
      quiz: [
        'Vilken uppgift passar internrevisionen när bristen i urvalet är känd?',
        ['Rekommendera bättre täckning och följa upp åtgärden', 'Ange vad som behöver bli bättre och granska sedan om banken har gjort det.'],
        ['Konstruera och välja den nya modellen åt riskkontroll', 'Internrevisionen får inte delta i utformning och val av bankens riskmodeller eller andra riskverktyg.'],
        ['Delta i kreditgruppens löpande kodning av låneärenden', 'Löpande registrering är en operativ uppgift. Internrevisionen behöver kunna granska det arbetet självständigt.']
      ],
      exam: [
        'Banken vill veta om alla kreditbeslut med avvikande villkor har hamnat i ett undantagsregister. Vilket test belyser bäst om något saknas?',
        ['Utgå från besluten och spåra faktiska undantag till registret', 'Ursprungsbesluten kan avslöja undantag som aldrig registrerades.'],
        ['Utgå från registret och kontrollera om varje post har ett beslut', 'Det hittar poster utan stöd i ett beslut. Oregistrerade undantag kommer aldrig med i urvalet.'],
        ['Läs om samtliga registrerade undantag har en tydlig motivering', 'Det prövar kvaliteten i kända poster. Frågan gäller om registret täcker alla relevanta beslut.']
      ]
    },
    {
      id: 'oberoende',
      title: 'Oberoende i praktiken',
      question: 'Kan den som säljer lånet också kontrollera affären?',
      scene: 'Åbanken vill spara pengar. Företagschefen föreslår att riskkontroll flyttar in i hennes avdelning. Hon vill sätta kontrollpersonalens bonus efter utlåningstillväxten. Chefen för riskkontroll skulle fortfarande få tala fritt med styrelsen.',
      body: [
        'Pröva oberoendet med tre frågor. Vad gör kontrollanten själv? Vem kan styra kontrollantens arbete? Vad belönas? Fri tillgång till styrelsen löser bara en del av problemet.',
        'Åbanken måste ha funktioner för riskkontroll, regelefterlevnad och internrevision. Varje kontrollfunktion ska kunna göra självständiga bedömningar i förhållande till styrelse, vd och affärsverksamhet. Personalen får inte arbeta i den verksamhet den ska kontrollera. Även organisationen måste hålla dem åtskilda.',
        'Styrelsen utser och avsätter kontrollfunktionernas chefer. En sådan chef får varken vara styrelseledamot eller lyda under vd eller någon som i sin tur lyder under vd. Chefen rapporterar direkt till styrelsen och ska delta när styrelsen behandlar funktionens frågor eller rapporter.',
        'Kontrollfunktionerna ska som huvudregel vara organisatoriskt åtskilda från varandra. Riskkontroll och regelefterlevnad får kombineras om verksamhetens art, omfattning och komplexitet medger det. I vissa fall får en annan person i ledande ställning ansvara för riskkontroll eller regelefterlevnad. Pröva då också om personen är lämplig, har tillräckligt med tid och om oberoendekraven är uppfyllda.'
      ],
      example: 'Företagschefen lyder i vårt fall under vd. Därför får chefen för riskkontroll inte underställas henne. En bonus som växer med lånevolymen kan dessutom äventyra objektiviteten när kontrollanten måste ifrågasätta just tillväxten. Pröva båda bristerna var för sig.',
      takeaway: 'Pröva arbetsuppgifter, organisatorisk ställning och ersättning var för sig.',
      sources: [
        fi(9, '6 kap. 1 §'),
        fi(10, '6 kap. 2–6 §§'),
        fi(13, '9 kap. 1–2 §§')
      ],
      recall: [
        'Varför räcker det inte att riskkontroll får tala direkt med styrelsen?',
        'Bland annat måste uppgifter och organisation vara åtskilda från det som kontrolleras. Dessutom får ersättningen inte hota objektiviteten.'
      ],
      quiz: [
        'Vilket organisationsförslag kan Åbanken pröva med stöd av undantaget för att kombinera kontrollfunktioner?',
        ['Förena riskkontroll och regelefterlevnad efter prövning av verksamheten', 'Bedöm art, omfattning och komplexitet. Båda uppdragen måste kunna utföras med tillräckliga resurser och oberoende.'],
        ['Förena internrevision och riskkontroll för att få gemensamma stickprov', 'Undantaget omfattar inte internrevision. Den ska också kunna granska riskkontrollens arbete.'],
        ['Förena kreditgivning och riskkontroll under samma försäljningschef', 'Undantaget rör två kontrollfunktioner. Affärsverksamheten som kontrolleras ska vara organisatoriskt skild från kontrollen.']
      ],
      exam: [
        'Styrelsen vill ge chefen för regelefterlevnad en styrelseplats i ett bankaktiebolag som bara driver bankrörelse. Hur kan insynen i stället säkerställas?',
        ['Direktrapportering och närvaro vid behandlingen av funktionens frågor', 'Då får styrelsen information utan att chefen själv blir ledamot. Båda momenten följer av oberoendekraven.'],
        ['Adjungera chefen till ledningsgruppen och rapportera bara genom vd', 'En rapporteringsväg enbart genom vd ersätter inte chefens direkta rapportering till styrelsen.'],
        ['Ge chefen en ordinarie styrelseplats med avstående från vissa beslut', 'Begränsat deltagande i omröstningar undanröjer inte hindret mot själva ledamotskapet.']
      ]
    },
    {
      id: 'nyprodukt',
      title: 'En ny kreditprodukt',
      question: 'Vad måste hända innan banken fattar beslut?',
      scene: 'Åbanken överväger ett nytt lån för energirenoveringar av hyreshus. Lånen löper i tolv år. Kalkylen bygger på att ägarna kan sänka sina kostnader för uppvärmning. Produktgruppen föreslår att styrelsen fattar beslut nu och granskar riskerna före den första utbetalningen.',
      body: [
        'Skilj tidpunkten för beslut från tidpunkten för lansering. Riskkontroll ska före bankens beslut om produkten bedöma både de risker den medför och effekten på bankens samlade risk. En genomgång först före utbetalning skulle komma för sent.',
        'Pröva först det enskilda lånet. Hur klarar kunden betalningarna om besparingen uteblir? Pröva sedan helheten. Om alla projekt bygger på samma antagande om energipriser kan flera kunder få problem samtidigt. Vid en möjlig väsentlig riskökning ska riskkontroll också pröva förenligheten med riskaptiten.',
        'Regelefterlevnad kontrollerar att produkten följer de regler som gäller för bankens tillståndspliktiga verksamhet. Här kan funktionen granska hur banken tänker uppfylla kraven på kreditprövning. Affärsenheten behöver kunna genomföra den i varje enskilt ärende.',
        'För finansiella risker kopplade till miljö, samhällsansvar eller bolagsstyrning ska bankens ramverk omfatta kort, medellång och lång sikt. Det långa perspektivet är minst tio år. Banken ska också pröva sin motståndskraft i ett grundscenario och i negativa scenarier.'
      ],
      example: 'Jämför ett grundscenario med förväntad energibesparing med ett sämre utfall där renoveringen försenas och räntan stiger. Följ kundernas betalningar och Åbankens samlade förluster genom hela lånetiden. Tolv år är vårt val för just denna produkt.',
      takeaway: 'Före beslutet behöver banken förstå både den nya risken och hur den samverkar med gamla risker.',
      sources: [
        fi(8, '5 kap. 2 a och 4 §§'),
        fi(9, '5 kap. 10–11 §§'),
        fi(11, '7 kap. 3 § 5 och 9'),
        fi(12, '8 kap. 3 § 5'),
        kr(5, '4 kap. 4–5 §§')
      ],
      recall: [
        'Vilka två perspektiv måste riskkontroll hinna bedöma före ett nytt produktbeslut?',
        'Riskerna i själva produkten och hur dessa kan påverka bankens sammanvägda risk. Fundera särskilt över gemensamma sårbarheter med befintliga lån.'
      ],
      quiz: [
        'Produkten har fått en positiv bedömning av regelefterlevnad. Vad saknas om riskkontroll hittills bara har granskat ett enskilt projekt?',
        ['Bedömningen av produktens effekt på bankens samlade risk', 'En korrekt kreditprövning i ett projekt kan förenas med stora gemensamma risker i hela portföljen.'],
        ['Internrevisionens beslut om vilka kreditvillkor som ska användas', 'Internrevisionen ska kunna granska arbetet oberoende och ska inte fatta de operativa produktbesluten.'],
        ['En rapport om den nya produktens faktiska förluster första året', 'Utfallet blir värdefullt vid uppföljningen. Före beslutet får banken i stället analysera möjliga utfall för portföljen.']
      ],
      exam: [
        'En annan bank erbjuder enbart femåriga lån. Den analyserar finansiella klimatrisker som kan påverka verksamheten även därefter. Hur långt måste ramverkets långa perspektiv sträcka sig?',
        ['Minst tio år, även med kortare enskilda lån', 'Den angivna minimitiden gäller bankens ramverk för dessa finansiella risker.'],
        ['Fem år eftersom den sista lånebetalningen då förfaller', 'Det enskilda avtalets förfall begränsar inte det tidsperspektiv som ramverket ska omfatta.'],
        ['Den period styrelsen beslutar efter en riskanalys', 'Styrelsen kan välja ett längre perspektiv. En egen riskanalys kan däremot inte förkorta föreskriftens minimitid.']
      ]
    },
    {
      id: 'rapportering',
      title: 'Rapportering till styrelsen',
      question: 'Kan styrelsen vänta till årsrapporten?',
      scene: 'Åbankens styrelse har fått en skriftlig riskbedömning varje kvartal. Chefen för riskkontroll har bara deltagit vid ett möte under året. Vd pekar på en bestämmelse om årlig rapportering. Har styrelsen fått vad den ska?',
      body: [
        'Identifiera avsändare, mottagare, innehåll, form och tid. Här finns flera krav som gäller samtidigt. Börja med den löpande riskrapporteringen. Banken behöver en rutin för att rätt personer ska få en tillförlitlig och fullständig bild i tid. Styrelsen bestämmer vilken riskinformation den behöver och hur den ska få den. Ett eventuellt riskutskott gör motsvarande bedömning.',
        'Läs sedan det gemensamma kravet på kontrollfunktionerna. Minst årligen ska varje funktion rapportera väsentliga brister och risker till styrelsen, vd och riskutskottet om ett sådant finns. Ta med uppföljning av tidigare frågor, nya väsentliga iakttagelser, konsekvenser och rekommenderade åtgärder.',
        'För riskkontroll finns dessutom ett särskilt krav. Funktionen ska lämna sin bedömning till styrelsen minst varje kvartal, både muntligt och skriftligt. Chefens skyldighet att närvara när styrelsen behandlar funktionens frågor eller rapporter är en egen kontrollpunkt.',
        'Leta därför efter både rapporterna och hur de presenterades. En årsrapport kan uppfylla viktiga delar av det gemensamma kravet men säger lite om vad styrelsen fick höra i våras.'
      ],
      example: 'Mötesunderlagen visar fyra skriftliga rapporter men bara en muntlig bedömning. Ingen annan muntlig rapportering har förekommit. Tre kvartal saknar alltså den muntliga delen. Kontrollera därefter när rapporterna faktiskt behandlades och vilka som var med.',
      takeaway: 'Läs rapporteringskraven tillsammans. Kontrollera mottagare, innehåll, tidpunkt och form.',
      sources: [
        fi(8, '5 kap. 5 §'),
        fi(10, '6 kap. 6 § 3 och 7 §'),
        fi(11, '7 kap. 3 § 4')
      ],
      recall: [
        'Hur skiljer sig riskkontrollens särskilda rapportering från den som gäller alla kontrollfunktioner?',
        'Riskkontroll ger styrelsen sin bedömning både muntligt och skriftligt minst kvartalsvis. Varje kontrollfunktion rapporterar också om väsentliga brister och risker minst årligen till styrelse, vd och eventuellt riskutskott.'
      ],
      quiz: [
        'Åbanken saknar riskutskott. Till vilka ska internrevisionen rikta rapporten om väsentliga brister enligt det gemensamma kravet?',
        ['Styrelsen och vd', 'Båda är mottagare. Kravet att även rapportera till riskutskottet förutsätter att ett sådant finns.'],
        ['Enbart styrelsen', 'Internrevisionen lyder direkt under styrelsen. Det tar inte bort vd som mottagare av denna rapport.'],
        ['Vd och chefen för riskkontroll', 'Riskkontroll kan behöva känna till bristen men ersätter inte styrelsen som mottagare.']
      ],
      exam: [
        'Regelefterlevnad har lämnat en lista med nya väsentliga brister till rätt mottagare. Vilken komplettering följer särskilt av det gemensamma rapportkravet?',
        ['Följ upp tidigare brister och risker, analysera följder och rekommendera åtgärder', 'Rapporteringen ska hjälpa mottagarna förstå utvecklingen och fatta beslut om åtgärder. Ta även upp nya väsentliga risker.'],
        ['Bifoga rapportens fullständiga rådata och samtliga kundakter från året', 'Det behövs ett tillförlitligt underlag, men en fullständig aktbilaga ersätter varken konsekvensanalys eller rekommendationer.'],
        ['Lämna samma lista muntligt varje kvartal och spara alla tidigare versioner', 'Det särskilda kravet på en kvartalsvis muntlig och skriftlig bedömning gäller riskkontroll. Här saknas innehåll.']
      ]
    },
    {
      id: 'uppfoljning',
      title: 'Från fynd till åtgärd',
      question: 'När finns det stöd för att avsluta en brist?',
      scene: 'Åbankens företagschef meddelar att felet med branschkoder är löst. Alla handläggare har gått en utbildning. Styrelsen ska i eftermiddag ta ställning till om den kan sluta följa frågan. Vilket underlag skulle övertyga dig?',
      body: [
        'Skilj på aktivitet och effekt. Ett deltagarregister visar att utbildningen blev av. För att avgöra om rapporterna nu går att lita på behöver styrelsen få veta vad som hände med gamla fel och hur ofta nya fel uppstår.',
        'Välj ett test som kan motbevisa påståendet. Åbanken hämtar företagslån från flera branscher och jämför kundernas faktiska verksamhet med registrerade koder. På så sätt kan även en missad fastighetskund komma med. Jämför både antalet fel och deras belopp.',
        'Efter en kontrollfunktions rapport ska styrelsen, vd och ett eventuellt riskutskott så snart som möjligt vidta lämpliga åtgärder. Banken behöver rutiner för återkommande uppföljning. Internrevisionen följer också upp genomförandet av sina rekommendationer.',
        'Avsluta med ett motiverat ställningstagande. Ange vem som gjorde vad, vilket test som användes, vad resultatet visar och vilken osäkerhet som finns kvar. På Åbanken ansvarar företagschefen för rättelserna. Riskkontroll prövar på nytt hur tillförlitlig riskbilden är.'
      ],
      example: 'Före utbildningen var fyra av tjugo granskade lån felkodade. Efteråt var det ett av tjugo. Det enda återstående felet gällde dock bankens största lån och ändrade bedömningen av sektorslimiten. Styrelsen begär en ny analys av varför just detta lån passerade kontrollen.',
      takeaway: 'Fråga vad som har ändrats i risken och hur banken vet det.',
      sources: [
        fi(5, '2 kap. 11 §'),
        fi(6, '3 kap. 3–4 §§'),
        fi(10, '6 kap. 7–8 §§'),
        fi(13, '9 kap. 5 § 9–10')
      ],
      recall: [
        'Hur skulle du pröva påståendet att utbildningen löste branschfelet?',
        'Kontrollera gamla rättelser och gör ett nytt, brett urval från de ursprungliga låneakterna. Jämför felens antal, storlek och betydelse för riskbedömningen. Beskriv vad urvalet inte täcker.'
      ],
      quiz: [
        'Avdelningen har korrigerat alla kända historiska fel. Vilket underlag säger mest om förmågan att fånga nya fel?',
        ['En ny kontroll av nyligen registrerade lån i flera branscher', 'Då prövas dagens process med uppgifter som kan avslöja fler typer av fel.'],
        ['En jämförelse av beslutsdatumen för gamla och nya instruktioner', 'Datumen visar när reglerna ändrades. De säger lite om hur personalen tillämpar dem.'],
        ['En andra avstämning av de poster som redan har blivit rättade', 'Det kan bekräfta gamla rättelser. Nya ärenden behövs för att bedöma om felet återkommer.']
      ],
      exam: [
        'En kontrollfunktion rapporterar en väsentlig brist kort efter styrelsens ordinarie regelöversyn. Vilken tidpunkt är relevant för lämpliga åtgärder?',
        ['Så snart som möjligt med anledning av rapporten', 'Rapporten utlöser ett eget krav på åtgärder. Ansvariga behöver även följa upp vad som faktiskt genomförs.'],
        ['Vid nästa översyn av de interna reglerna om två år', 'Styrelsens interna regler ska utvärderas minst vartannat år. Det intervallet ger inget anstånd med åtgärder vid en rapporterad brist.'],
        ['När nästa års rapport bekräftar att bristen finns kvar', 'Rapporteringen följer upp tidigare brister. Den är ingen förutsättning för att börja vidta lämpliga åtgärder.']
      ]
    }
  ];
}
