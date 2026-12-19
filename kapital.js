// Så fungerar kapitaltäckning. Rättsläge kontrollerat 2026-12-19.
// Första alternativet är rätt före blandning. Åbankens belopp är fiktiva.
window.bankBooks.kapital = [
  {
    id: 'forlust',
    title: 'När ett lån tappar värde',
    question: 'Hur kan banken förlora kapital utan att en krona lämnar kontot?',
    scene: 'Åbanken är ett fiktivt svenskt bankaktiebolag. Ett byggföretag som lånat pengar av banken förlorar sitt största kontrakt. På fredagen bedömer banken att en del av lånet aldrig kommer att betalas tillbaka. Kassan är oförändrad. Vad har hänt med ägarnas pengar?',
    body: [
      'Börja på bankens sida av låneavtalet. Lånet är en tillgång eftersom banken har en fordran på byggföretaget. Pengar som kunder har satt in på sparkonton är skulder eftersom banken är skyldig att betala tillbaka dem.',
      'Dra skulderna från värdet av tillgångarna. Det som återstår är eget kapital. När banken skriver ned fordran blir tillgångarna mindre. Insättarna har fortfarande lika mycket att fordra. Det egna kapitalet minskar genom förlusten.',
      'Kapitaltäckning handlar om hur mycket kapital som får räknas för att bära risker och hur mycket som krävs. EU:s tillsynsförordning (CRR) anger vilka poster som får räknas med. Vi börjar med det enklaste fallet där hela det egna kapitalet får räknas och inga andra kapitalinstrument finns.',
      'Likviditet gäller förmågan att betala i tid. Även en bank med värdefulla lånefordringar kan behöva ordna pengar snabbt om många sparare vill göra uttag samma morgon.'
    ],
    example: 'Räkna i miljarder kronor. Med tillgångar på 100 och skulder på 86 har Åbanken 14 i eget kapital. En nedskrivning på 2 utan skatteeffekt ger 98 − 86 = 12. Om en kund sedan tar ut 1 minskar både kassan och skulden till kunden. Då återstår 97 − 85 = 12.',
    takeaway: 'En kreditförlust minskar det egna kapitalet. En utbetalning kan i stället minska en skuld.',
    sources: [
      ['CRR art. 26 · Kärnprimärkapitalposter', 'crr:26'],
      ['CRR art. 36.1 a · Årets förluster', 'crr:36'],
      ['CRR art. 412 · Likviditetstäckning', 'crr:412']
    ],
    recall: [
      'Förklara varför ett uttag och en nedskrivning på samma belopp ger olika resultat i balansräkningen.',
      'Vid uttaget minskar en tillgång och en skuld lika mycket. Vid nedskrivningen minskar tillgången medan skulderna ligger kvar. Skillnaden tas av eget kapital.'
    ],
    quiz: [
      'En kund betalar tillbaka 5 miljoner på ett lån från ett konto i en annan bank. Åbanken får hela beloppet. Bortse från ränta och avgifter. Vad händer?',
      ['Kassan ökar och lånefordran minskar.', 'Två tillgångar byter plats. Eget kapital är oförändrat.'],
      ['Kassan ökar och vinsten stiger.', 'Amorteringen ersätter en fordran som redan hade samma värde. Själva amorteringen ger ingen intäkt.'],
      ['Kassan ökar och en skuld till kunden ökar.', 'Kunden löser sin skuld till banken. Ingen insättning uppstår på ett konto hos Åbanken.']
    ],
    exam: [
      'Tillgångarna är 80 och skulderna 73. Banken skriver ned ett lån med 2 och betalar ut 3 till sparare som gör uttag. Hur stort blir eget kapital utan skatteeffekter?',
      ['5 miljarder', 'Tillgångarna blir 75 och skulderna 70. Det egna kapitalet minskar bara med förlusten på 2.'],
      ['2 miljarder', 'Uttaget sänker även skulderna med 3. Att bara minska tillgångarna ger ett för lågt svar.'],
      ['7 miljarder', 'Uttaget lämnar eget kapital oförändrat, men nedskrivningen minskar det från 7 till 5.']
    ]
  },
  {
    id: 'uppbyggnad',
    title: 'Kapitalkravens uppbyggnad',
    question: 'Hur kan 14 miljarder både räcka och vara för lite?',
    scene: 'Åbankens styrelse får två besked. Banken uppfyller kapitalkraven men ligger en miljard under den nivå som Finansinspektionen bedömer lämplig. En ledamot undrar om banken har brutit mot en regel. Vad behöver du veta för att kunna svara?',
    history: {
      lead: 'Hur mycket kapital en bank behöver beror både på vilka risker den tar och på hur stora åtaganden den har. De två frågorna växte fram ur olika erfarenheter av bankkriser. De förklarar varför tillsynen i dag använder två mått sida vid sida.',
      title: '1988–2021 · När en stark kvot dolde en växande skuld',
      text: [
        'Baselkommittén ville 1988 att internationella banker skulle möta ett gemensamt golv för kapitalet. En krona i en riskfylld fordran skulle väga tyngre än en krona i en säkrare. Det gav utrymme för stor upplåning till köp av tillgångar med låg riskvikt. Balansräkningen kunde då växa snabbt medan den riskvägda kapitalrelationen knappt rörde sig.',
        'Inför finanskrisen 2007–2009 byggde många banker upp stora exponeringar trots till synes goda riskbaserade kapitalrelationer. När de tvingades minska sina skulder genom att sälja tillgångar pressades priserna. Det skadade även andra banker som ägde liknande tillgångar.',
        'Basel III kompletterade därför riskvägningen med ett mått på bankens primärkapital i förhållande till de totala exponeringarna. I EU började minimikravet på 3 procent i bruttosoliditet tillämpas den 28 juni 2021. Ett krav som bara tog hänsyn till storleken skulle å andra sidan behandla många olika risker lika. Därför används båda måtten.',
        'En annan fråga återstod. Om banken klarar kraven i dag men kan få problem under en kris, ska hela den extra marginalen då vara bindande? EU förtydligade 2019 skillnaden mellan särskilda krav och vägledning. När Sverige genomförde reglerna 2020–2021 fick FI ange en lämplig marginal för vart och ett av de två måtten.'
      ],
      review: [
        'Hur kunde en bank växa snabbt före finanskrisen utan att den riskvägda kapitalrelationen avslöjade det?',
        'Banken kunde låna för att köpa tillgångar med låg riskvikt. Då växte det riskvägda beloppet långsamt medan de totala exponeringarna ökade snabbt. Ett separat bruttosoliditetsmått gör den utvecklingen synlig.'
      ],
      purpose: 'Riskvägningen skiljer mellan risker. Bruttosoliditeten begränsar även exponeringar med låg riskvikt. Vägledningen hjälper banken planera för en nedgång i båda måtten.',
      links: [
        ['Baselkommittén · 1988 års överenskommelse', 'https://www.bis.org/committees/bcbs/history'],
        ['BIS · Skuldsättningen före finanskrisen och Basel III', 'https://www.bis.org/publications/fsi-summary-basel-iii-leverage-ratio-framework-executive-summary'],
        ['Prop. 2020/21:36, avsnitt 11.2.4 · Varför vägledning infördes', 'https://www.riksdagen.se/sv/dokument-och-lagar/dokument/proposition/andringar-i-regelverket-om-kapitaltackning_h80336/html/'],
        ['FI · Kapitalkrav andra kvartalet 2021, s. 3', 'https://www.fi.se/contentassets/41d3e2773cbb4fc2a5883cacd198b378/svenska-bankerns-kapitalkrav-2021-kv2n2.pdf#page=3']
      ]
    },
    body: [
      'Börja med två frågor. Vilket mått gäller? Har Finansinspektionen (FI) beslutat om ett bindande krav eller underrättat banken om vägledning? Båda frågorna uppkommer i översyns- och utvärderingsprocessen (ÖUP), där FI prövar hur väl de gemensamma reglerna fångar just den här bankens risker.',
      'I pelare 1 finns gemensamma minimikrav. I pelare 2 kan FI besluta om ett särskilt kapitalbaskrav för andra risker än alltför låg bruttosoliditet (P2R) och ett separat krav för risken för alltför låg bruttosoliditet (P2R-LR). LR kommer från engelskans leverage ratio, bruttosoliditetsgrad. Kraven är bindande.',
      'Buffertarna skapar marginal för förluster. Att gå in i en buffert kan bland annat begränsa utdelningar. Därutöver kan FI ange hur mycket extra kapital banken bör hålla för att möta påfrestningar. Den riskbaserade vägledningen kallas P2G och vägledningen för bruttosoliditet P2G-LR. Det är tillsynsförväntningar. En avvikelse behöver följas upp men innebär i sig ingen överträdelse av ett särskilt krav.',
      'En tredje fråga är om banken kan betala i tid. FI kan besluta om ett särskilt likviditetskrav. Det prövas för sig, i stället för att läggas ovanpå kapitalkraven.'
    ],
    example: 'Åbanken har 14 miljarder kronor, allt i kärnprimärkapital (CET1), den del av kapitalet som först bär förluster. Dela 14 med bankens totala riskvägda exponeringsbelopp (TREA) på 100 och du får 14 procent. Dela samma 14 med bruttosoliditetens exponeringsmått 400 och du får 3,5 procent. De båda beloppen är antaganden. Exponeringsmåttet kan även omfatta åtaganden utanför balansräkningen. Banken prövar samma kapital mot två gränser. Inom varje beräkning måste varje nytt lager täckas av ytterligare kapital.',
    takeaway: 'Pröva båda måtten var för sig. Skilj minimikrav, särskilt krav, buffert och vägledning innan du bedömer vad en avvikelse betyder.',
    sources: [
      ['CRR art. 92 · Minimikrav och bruttosoliditetsbuffert','crr:92'],
      ['CRD art. 104a · Särskilda krav','crd:104a'],
      ['CRD art. 104b · Vägledning','crd:104b'],
      ['2 kap. 1–1 d §§ tillsynslagen · Kapital','tl:2:1'],
      ['2 kap. 2–3 §§ tillsynslagen · Likviditet och ingripande','tl:2:2'],
      ['FI · De två beräkningarna','https://www.fi.se/sv/regler/hitta-regler/bank/kapitalkrav/'],
      ['FI · Vägledning, metod 2023, tabell 1 och 2','https://www.fi.se/contentassets/f0c66baa139849afbf41953d0eca752b/beslutspm-uppdaterad-p2g-metod.pdf#page=13']
    ],
    recall: ['Varför kan en bank med hög riskbaserad kapitalrelation ändå behöva mer kapital?', 'Exponeringar med låga riskvikter kan bli stora i förhållande till primärkapitalet. Då kan bruttosoliditetskravet bli avgörande. Kontrollera också om FI:s besked gäller ett beslutat krav eller vägledning.'],
    quiz: [
      'Åbanken har 14 miljarder. Riskbaserade krav inklusive buffert är 13,5 och nivån med vägledning 15. Bruttosoliditeten kräver 12. Hur tolkar du styrelsens två besked?',
      ['Båda stämmer. Det fattas 1 till vägledningsnivån.', '14 räcker både till 13,5 och till 12. Underskottet uppstår först vid jämförelsen med 15.'],
      ['Banken behöver minst 25,5 för att uppfylla kraven.', 'Du har adderat två parallella beräkningar. Pröva samma 14 i båda.'],
      ['Banken har tagit 1 av bufferten i anspråk.', 'Hela bufferten ryms redan vid 13,5. Avståndet till 15 gäller vägledningen.']
    ],
    exam: [
      'Kapitalet och det riskvägda beloppet är oförändrade. Bruttosoliditetens exponeringsmått stiger från 400 till 500 miljarder. Varför behövs en ny kontroll?',
      ['Bruttosoliditeten sjunker trots oförändrad riskbaserad kvot.', 'Med 14 i primärkapital blir graden 14/500 = 2,8 procent. Banken klarar inte längre 3 procent.'],
      ['Det riskvägda beloppet stiger med exakt 100 miljarder.', 'Det riskvägda beloppet är oförändrat i frågan. Måtten har olika nämnare.'],
      ['P2G omvandlas till ett bindande krav när banken växer.', 'Bankens storlek ändrar inte i sig rättsverkan av FI:s underrättelse.']
    ]
  },
  {
    id: 'kapitalbas',
    title: 'Kapitalets kvalitet',
    question: 'Vilka pengar får Åbanken räkna som kapital?',
    scene: 'Åbankens finanschef kan ta emot nya insättningar eller be ägarna teckna nya aktier. Båda förslagen ger pengar på kontot. Styrelsen vill veta vilket som hjälper om banken drabbas av ännu en kreditförlust.',
    body: [
      'Kapitalbasen är det kapital som räknas enligt CRR efter föreskrivna justeringar och avdrag. Läs den i tre delar. Ställ samma fråga varje gång. När kan pengarna bära en förlust, och på vilka villkor?',
      'Kärnprimärkapital (CET1) har högst kvalitet. Här ingår bland annat kvalificerade aktier och balanserade vinstmedel, alltså tidigare vinster som stannat i banken. Årets förluster ska dras av. En vanlig insättning ger spararen en fordran och tillför inget kärnprimärkapital.',
      'Övrigt primärkapital (AT1) kan till exempel bestå av instrument som enligt villkoren ska skrivas ned eller omvandlas till kärnprimärkapitalinstrument vid en utlösande händelse. CET1 och AT1 bildar tillsammans primärkapitalet.',
      'Supplementärkapital (T2) kan bland annat bestå av efterställda lån. Efterställning betyder att långivaren får vänta tills bättre prioriterade fordringar har betalats vid insolvens. Instrumentet måste uppfylla flera villkor, däribland minst fem års ursprunglig löptid. Lägg T2 till primärkapitalet för att få hela kapitalbasen.'
    ],
    example: 'Anta att Åbanken efter alla avdrag har 9 miljarder i CET1, 2 i AT1 och 3 i T2. Primärkapitalet blir 9 + 2 = 11. Kapitalbasen blir 11 + 3 = 14. Om nya insättningar på 4 kommer in står kapitalbasen fortfarande på 14.',
    takeaway: 'Primärkapital = CET1 + AT1. Kapitalbas = primärkapital + T2.',
    sources: [
      ['CRR art. 25–26 · Primärkapital och CET1', 'crr:25'],
      ['CRR art. 36 · Avdrag', 'crr:36'],
      ['CRR art. 52–54 · AT1', 'crr:52'],
      ['CRR art. 63 · Villkor för T2', 'crr:63'],
      ['CRR art. 72 · Kapitalbasen', 'crr:72']
    ],
    recall: [
      'Rita tre rutor för CET1, AT1 och T2. Vilka rutor behövs för primärkapital respektive kapitalbas?',
      'De första två för primärkapital. Alla tre för kapitalbas. En krona CET1 ingår redan i primärkapitalet.'
    ],
    quiz: [
      'Åbanken byter 1 miljard i T2 mot lika mycket godkänt CET1. Vilka belopp ökar när allt annat är lika?',
      ['CET1 och primärkapitalet', 'En miljard flyttar in i primärkapitalet. Hela kapitalbasen är lika stor som tidigare.'],
      ['CET1 och hela kapitalbasen', 'Det nya kapitalet ersätter T2 som redan fanns i kapitalbasen.'],
      ['Enbart kärnprimärkapitalet', 'Varje ökning av CET1 höjer också primärkapitalet om AT1 ligger kvar.']
    ],
    exam: [
      'Kapitalbasen är 18 miljarder, varav 4 i T2. CET1 är 11. Hur stort är AT1-beloppet?',
      ['3 miljarder', 'Primärkapitalet är 18 − 4 = 14. Dra av CET1 för att få AT1, alltså 14 − 11 = 3.'],
      ['7 miljarder', '18 − 11 ger både AT1 och T2. Räkna bort de 4 i T2.'],
      ['14 miljarder', '14 är hela primärkapitalet. Av detta utgör CET1 redan 11.']
    ]
  },
  {
    id: 'riskvikt',
    title: 'Från lån till riskvägt belopp',
    question: 'Varför kan lika stora lån få olika betydelse för kapitalkravet?',
    scene: 'Åbanken jämför två låneportföljer på vardera 100 miljoner kronor. I kreditkommitténs underlag står det 20 miljoner på ena raden och 100 på den andra. Har 80 miljoner försvunnit?',
    body: [
      'En kapitalrelation är en kvot. Överst i bråket står det kapital som får räknas med. Under bråkstrecket står ett mått på riskerna. En större nämnare gör kvoten mindre om kapitalet är oförändrat.',
      'Gå tillbaka till Basel I för att se hur vikten fungerade. Ett bostadslån på 100 med fullgod säkerhet kunde under vissa villkor räknas som 50, medan en vanlig osäkrad fordran på ett privat företag på 100 räknades som 100. Båda låntagarna var fortfarande skyldiga banken lika mycket. Vikterna hör till 1988 års regler.',
      'Hur gör banken i dag? Börja med kreditrisk enligt schablonmetoden. Bestäm exponeringsvärdet, alltså det belopp reglerna utgår från. Det kan avvika från lånets ursprungliga storlek. Klassificera sedan exponeringen och pröva bland annat hur eventuella säkerheter får beaktas.',
      'Multiplicera exponeringsvärdet med tillämplig riskvikt. Vikten styr hur mycket exponeringen bidrar till det riskvägda beloppet. En vikt på 20 procent betyder alltså varken att var femte kund kommer att få problem eller att banken ska hålla 20 procent i kapital.',
      'Med tillstånd kan banken använda intern riskklassificering (IRK) för berörda exponeringar. Då används bland annat egna skattningar av sannolikheten för fallissemang. I det totala riskvägda exponeringsbeloppet, TREA, ingår också bidrag från exempelvis marknadsrisk och operativ risk.'
    ],
    example: 'Anta att rätt riskvikter i två enkla schablonberäkningar är 20 och 100 procent. Då blir bidragen 100 × 0,20 = 20 respektive 100 × 1,00 = 100 miljoner. Åbanken har lånat ut 200 miljoner. Portföljerna bidrar med 120 miljoner före ett eventuellt golv för banken som helhet.',
    takeaway: 'Exponeringsvärde × riskvikt ger ett riskvägt belopp i schablonmetoden. Först därefter räknar du kapitalbehovet.',
    sources: [
      ['CRR art. 92.2–5 · Riskmåttet', 'crr:92'],
      ['CRR art. 107 · Val av metod', 'crr:107'],
      ['CRR art. 111 · Exponeringsvärde', 'crr:111'],
      ['CRR art. 113.2 · Riskviktning', 'crr:113'],
      ['CRR art. 143 · Tillstånd för IRK', 'crr:143']
    ],
    recall: [
      'Förklara varför en riskvikt på 50 procent inte säger hur ofta kunder hamnar i fallissemang.',
      'Vikten omvandlar en exponering till ett belopp för kapitalberäkningen. Sannolikhet för fallissemang är en separat riskuppgift.'
    ],
    quiz: [
      'Ett lån var från början 120 miljoner. Exponeringsvärdet är nu 80 miljoner och riskvikten är 50 procent. Vad är det riskvägda beloppet?',
      ['40 miljoner', 'Utgå från dagens exponeringsvärde och multiplicera 80 med 0,50.'],
      ['60 miljoner', 'Detta använder ursprungligt lånebelopp. Här är exponeringsvärdet redan beräknat till 80.'],
      ['80 miljoner', 'Det är beloppet före riskviktningen. Applicera även vikten på 50 procent.']
    ],
    exam: [
      'En portfölj på 60 miljoner med vikten 100 procent ersätts av en på 100 miljoner med vikten 50 procent. Använd beloppen som exponeringsvärden. Hur ändras bidraget före golv?',
      ['Det minskar med 10 miljoner.', 'Det tidigare bidraget var 60 och det nya är 50. En lägre vikt mer än uppväger den högre volymen.'],
      ['Det ökar med 40 miljoner.', 'Volymen ökar med 40. Jämför i stället 60 × 1 med 100 × 0,5.'],
      ['Det minskar med 30 miljoner.', 'Det hade stämt vid oförändrad volym. Den nya vikten gäller för 100 miljoner.']
    ]
  },
  {
    id: 'golv',
    title: 'Kapitalgolvet år för år',
    question: 'Hur kan kravet öka när banken har exakt samma lån?',
    scene: 'Åbanken vill veta vad som händer om lånen och modellernas riskbedömningar ligger stilla mellan två årsskiften. Banken är fristående. Juristen föreslår att kollegorna slår upp två artiklar i CRR innan de gör en prognos.',
    body: [
      'Börja i artikel 92.3. Beräkna två belopp för hela banken. U-TREA är det riskvägda beloppet utan golv. S-TREA är jämförelsebeloppet beräknat enligt föreskrivna schablonmetoder. Golvet begränsar hur mycket interna metoder kan minska det totala beloppet.',
      'Multiplicera S-TREA med årets faktor. Välj sedan det högre av resultatet och U-TREA. Den ordinarie faktorn är 72,5 procent. Den avser alltså andelen av jämförelsebeloppet som sätter en lägsta nivå på nämnaren i kapitalrelationen.',
      'Läs nu artikel 465. Faktorn fasas in med 50 procent 2025, 55 procent 2026, 60 procent 2027, 65 procent 2028 och 70 procent 2029. Från 2030 gäller 72,5 procent enligt denna tidsplan. Till och med 2029 får banken dessutom begränsa resultatet till 125 procent av U-TREA.',
      'Kontrollera också beräkningsnivån. För ett svenskt bankaktiebolag vars moderinstitut är etablerat i Sverige och gör beräkningen på gruppnivå gäller den svenska regeln om beräkning utan golv för institutet. Här räknar vi på fristående Åbanken med fasta underlag och utan den valfria begränsningen.'
    ],
    example: 'Med U-TREA på 50 och S-TREA på 100 miljarder blir golvet 55 år 2026. Eftersom 55 är större än 50 blir TREA 55. År 2027 blir det 60. Om U-TREA i stället vore 68 skulle det högre beloppet 68 gälla båda åren.',
    takeaway: 'Pröva beräkningsnivån, välj årets faktor och jämför två belopp för hela banken.',
    sources: [
      ['CRR art. 92.3–5 · Golv och beräkningsnivå', 'crr:92'],
      ['CRR art. 465.1–2 · Infasning och valfri begränsning', 'crr:465'],
      ['8 a § förordningen (2014:993) · Svenskt gruppundantag', 'https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/forordning-2014993-om-sarskild-tillsyn-och_sfs-2014-993/']
    ],
    recall: [
      'Vilka två belopp jämför du innan du prövar den valfria begränsningen?',
      'U-TREA och årets faktor gånger S-TREA. Välj det högre beloppet. Om begränsningen används får resultatet högst bli 1,25 gånger U-TREA till och med 2029.'
    ],
    quiz: [
      'År 2026 är U-TREA 70 och S-TREA 120 miljarder. Golvet gäller. Vilket TREA får banken utan den valfria begränsningen?',
      ['70 miljarder', 'Golvet är 120 × 0,55 = 66. Beloppet utan golv är redan högre.'],
      ['66 miljarder', 'Detta är golvnivån. Att välja den skulle sänka TREA från 70, vilket golvet inte gör.'],
      ['87 miljarder', 'Detta motsvarar 72,5 procent av 120. År 2026 gäller infasningsfaktorn 55 procent.']
    ],
    exam: [
      'År 2028 är U-TREA 40 och S-TREA 100 miljarder. Golvet gäller och banken använder begränsningen i artikel 465.2. Vad blir TREA?',
      ['50 miljarder', 'Det högre av 40 och 65 är 65. Begränsningen ger sedan högst 1,25 × 40 = 50.'],
      ['65 miljarder', 'Det är resultatet före den valfria begränsningen. Här har banken valt att använda den.'],
      ['40 miljarder', 'Begränsningen medger att TREA stiger med upp till en fjärdedel av 40. Golvet får fortfarande effekt.']
    ]
  },
  {
    id: 'miniminivaer',
    title: 'Tre samtidiga minimikrav',
    question: 'Kan 9 procent i kapital vara för lite när minimikravet är 8?',
    scene: 'Åbanken granskar ett kapitalförslag. Underlaget visar en total kapitalrelation på 9 procent. En ledamot är redo att gå vidare. En annan ber att få se hur de nio procenten är sammansatta. Vem har ställt den avgörande frågan?',
    body: [
      'Nu ska du använda både kapitalets kvalitet och riskmåttet. Anta i denna och följande övningar att Åbankens totala riskvägda exponeringsbelopp, TREA, är 100 miljarder kronor efter en eventuell golvberäkning, om inget annat anges.',
      'Artikel 92.1 a–c i CRR innehåller tre riskvägda minimikrav i pelare 1. Minst 4,5 procent av TREA ska täckas av kärnprimärkapital. Minst 6 procent ska täckas av primärkapital. För hela kapitalbasen gäller minst 8 procent.',
      'Pröva kraven samtidigt. Varje krona i kärnprimärkapital ingår också i primärkapitalet och i hela kapitalbasen. Att addera 4,5, 6 och 8 skulle därför räkna samma kapital flera gånger. Tänk i stället på tre frågor om samma kapitalbas, från den snävaste till den bredaste.',
      'Om det saknas kärnprimärkapital hjälper det inte att ta upp ett större supplementärkapitallån. Ett tillskott av kvalificerat kärnprimärkapital kan däremot förbättra alla tre relationerna. Kontrollera därefter ytterligare krav, buffertar och bruttosoliditet.'
    ],
    example: 'Förslaget innehåller 4 miljarder i CET1, 2 i AT1 och 3 i T2. De tre relationerna blir 4/100, 6/100 och 9/100. De två sista når sina gränser. För den första saknas 0,5 miljarder. Om banken byter 0,5 från T2 till CET1 blir relationerna 4,5, 6,5 och 9 procent.',
    takeaway: 'Kontrollera 4,5 procent CET1, 6 procent primärkapital och 8 procent totalt mot samma TREA.',
    sources: [
      ['CRR art. 92.1–2 · Minimikrav och kvoter', 'crr:92'],
      ['CRR art. 25 · Primärkapital', 'crr:25'],
      ['CRR art. 72 · Kapitalbas', 'crr:72']
    ],
    recall: [
      'Skriv de tre riskvägda minimikraven ur minnet. Varför kan du inte summera procentsatserna?',
      '4,5 procent CET1, 6 procent primärkapital och 8 procent kapitalbas. Beloppen är överlappande eftersom en snävare kapitaltyp ingår i nästa.'
    ],
    quiz: [
      'TREA är 200 miljarder. Banken har 10 miljarder i CET1, 1 i AT1 och 6 i T2. Vilket riskvägt minimikrav missar den?',
      ['Primärkapitalrelationen', '11/200 ger 5,5 procent. CET1 når 5 procent och totalen 8,5 procent.'],
      ['Kärnprimärkapitalrelationen', '10/200 är 5 procent, vilket överstiger 4,5 procent. Kontrollera i stället summan av CET1 och AT1.'],
      ['Den totala kapitalrelationen', '17/200 är 8,5 procent. De 6 i T2 lyfter totalen men ingår inte i primärkapitalet.']
    ],
    exam: [
      'Banken har bara CET1. Vilket lägsta belopp uppfyller alla tre riskvägda minimikrav i pelare 1 när TREA är 150 miljarder?',
      ['12 miljarder', '150 × 0,08 = 12. När allt är CET1 blir även de båda andra kvoterna 8 procent.'],
      ['9 miljarder', '9 räcker till gränsen på 6 procent. Kapitalbasen måste också nå 8 procent.'],
      ['27,75 miljarder', 'Det beloppet bygger på att lägga ihop procentsatserna. Samma CET1 ingår redan i alla tre täljarna.']
    ]
  },
  {
    id: 'pelare',
    title: 'Bankens särskilda krav',
    question: 'Varför kan två banker med samma riskvägda belopp få olika krav?',
    scene: 'Åbanken och en annan bank har lika stora riskvägda belopp. Många av Åbankens kunder lever på beställningar från samma verkstad. Om verkstaden stänger kan många lån försämras samtidigt. Hur syns den koncentrationen i kapitalkravet?',
    body: [
      'Pelare 1 ger gemensamma beräkningsregler och minimikrav. I pelare 2 ingår bankens egen bedömning av kapitalbehovet och tillsynsmyndighetens prövning. Här finns viktiga regler i EU:s kapitaltäckningsdirektiv (CRD) och i svensk lag. I översyns- och utvärderingsprocessen (ÖUP) bedömer Finansinspektionen (FI) hur väl reglerna och bankens åtgärder fångar dess risker.',
      'Om koncentrationsrisken är otillräckligt täckt kan FI behöva besluta om ett särskilt kapitalbaskrav, ofta kallat P2R. Beslutet ska vara skriftligt och vila på översynen och utvärderingen. Läs vilka risker beslutet avser. Här räknar vi på ett bindande krav för andra risker än alltför låg bruttosoliditet.',
      'Enligt 2 kap. 1 b § tillsynslagen ska minst tre fjärdedelar av det riskbaserade tillägget vara primärkapital och minst tre fjärdedelar av den delen ska vara CET1. FI kan kräva högre andelar i det enskilda fallet. Kapital som behövs för det här tillägget måste finnas utöver det som täcker motsvarande minimikrav.',
      'Pelare 3 gäller offentliggörande. Investerare och andra kan läsa uppgifter om bankens risker och kapital. Där kan du hitta siffrorna för prövningen du just gjorde.'
    ],
    example: 'Anta att Åbanken får ett P2R på 2 procent av TREA på 100 miljarder. Då behövs 2 miljarder utöver minimikravet på 8. Med lägsta tillåtna andelar blir minst 2 × 0,75 = 1,5 i primärkapital, varav minst 1,5 × 0,75 = 1,125 i CET1.',
    takeaway: 'Pelare 1 ger grunden, pelare 2 prövar den enskilda banken och pelare 3 gör riskerna synliga.',
    sources: [
      ['CRD art. 73 · Bankens egen bedömning', 'crd:73'],
      ['CRD art. 97 · Översyn och utvärdering', 'crd:97'],
      ['CRD art. 104a · Ytterligare kapitalbas', 'crd:104a'],
      ['2 kap. 1 § tillsynslagen · Beslut', 'tl:2:1'],
      ['2 kap. 1 b § tillsynslagen · Kapitalkvalitet', 'tl:2:1b'],
      ['CRR art. 431 · Offentliggörande', 'crr:431'],
      ['FI · Kapitalkrav och de tre pelarna', 'https://www.fi.se/sv/regler/hitta-regler/bank/kapitalkrav/']
    ],
    recall: [
      'Vilka frågor skulle du ställa innan du räknar på ett brev från FI som nämner pelare 2?',
      'Är det ett beslut om ett särskilt krav eller en underrättelse om vägledning? Vilken risk, vilket underlag, vilken nivå och vilken kapitalkvalitet gäller?'
    ],
    quiz: [
      'Ett riskbaserat P2R motsvarar 4 miljarder. FI kräver lägsta tillåtna andelar. Hur mycket CET1 måste minst ingå i själva tillägget?',
      ['2,25 miljarder', 'Primärkapitalet ska vara minst 4 × 0,75 = 3. Minst 3 × 0,75 = 2,25 ska vara CET1.'],
      ['3 miljarder', 'Detta är det lägsta primärkapitalet. Av den delen ska minst tre fjärdedelar vara CET1.'],
      ['4 miljarder', 'Hela tillägget får bestå av CET1. Här har FI inte höjt minimiandelarna.']
    ],
    exam: [
      'TREA är 120 miljarder. FI har beslutat om ett riskbaserat P2R på 1,5 procent av TREA. Hur stor kapitalbas behövs totalt i pelare 1 och 2 före buffertar?',
      ['11,4 miljarder', 'Minimikravet är 9,6 och tillägget 1,8. Båda beräknas på 120.'],
      ['11,1 miljarder', '1,5 är en procentsats. Omvandla den till 1,8 miljarder innan du summerar.'],
      ['9,6 miljarder', 'Detta täcker bara pelare 1. Det särskilda kapitalbaskravet är bindande.']
    ]
  },
  {
    id: 'buffert',
    title: 'När bufferten tas i anspråk',
    question: 'Vad måste banken göra om den klarar pelare 1 och 2 men saknar buffert?',
    scene: 'Åbanken har 12 miljarder i kapital, allt i CET1. Det täcker de 10 miljarder som krävs i pelare 1 och 2. Styrelsen överväger en utdelning. Hur mycket av de återstående två miljarderna kan den betrakta som fritt utrymme?',
    body: [
      'Börja med det kombinerade buffertkravet. Det ska täckas av kärnprimärkapital utöver vad banken behöver för de riskbaserade kraven i pelare 1 och 2. En krona som redan behövs för att nå minimikravet får alltså inte också fylla bufferten.',
      'Kapitalkonserveringsbufferten motsvarar 2,5 procent av TREA. Till den kommer den institutspecifika kontracykliska bufferten. Den beror på vilka länder banken har relevanta kreditexponeringar i och deras buffertvärden. Även en systemriskbuffert och en tillämplig buffert för systemviktiga institut kan ingå.',
      'När ett underskott konstateras ska banken rapportera högsta förfogandebelopp till FI och som huvudregel lämna en kapitalkonserveringsplan inom fem arbetsdagar. FI kan under vissa förutsättningar medge upp till tio arbetsdagar. Planen ska visa hur banken återställer bufferten.',
      'Pröva utdelningen särskilt. Ett underskott begränsar bland annat utdelningar och viss rörlig ersättning. Ett undantag kan gälla om åtgärden ryms inom beräknat högsta förfogandebelopp. Då ska banken först underrätta FI. Läs samtliga villkor i 8 kap. lagen om kapitalbuffertar.'
    ],
    example: 'Anta ett kombinerat buffertkrav på 3,5 procent, alltså 3,5 miljarder vid TREA 100. Det är ett räkneantagande för Åbanken. Av kapitalet återstår 12 − 10 = 2 till bufferten. Underskottet är 1,5. De två miljarderna behövs alltså redan för bufferten.',
    takeaway: 'Dra först bort kapitalet som pelare 1 och 2 kräver. Pröva sedan om kvarvarande CET1 räcker till bufferten.',
    sources: [
      ['2–3, 6 och 8 kap. lagen (2014:966) om kapitalbuffertar', 'https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/lag-2014966-om-kapitalbuffertar_sfs-2014-966/'],
      ['2 kap. 3 § tillsynslagen · Vid buffertunderskott', 'tl:2:3'],
      ['CRD art. 141 · Utdelningsrestriktioner', 'crd:141'],
      ['CRR art. 92.1 · Kapitalkvalitet i pelare 1', 'crr:92']
    ],
    recall: [
      'Nämn tre saker Åbanken behöver hantera när den konstaterat att det kombinerade buffertkravet underskrids.',
      'Rapportera högsta förfogandebelopp, lämna en kapitalkonserveringsplan inom rätt tid och pröva planerade värdeöverföringar och ersättningar mot restriktionerna.'
    ],
    quiz: [
      'Åbanken har 12 miljarder i CET1 och inga andra kapitalinstrument. Banken behöver 10 före bufferten. Den tar upp ett godkänt T2-lån på 1. Hur påverkas ett buffertunderskott på 1,5 om hela lånet ersätter CET1 i pelare 1?',
      ['Det minskar till 0,5 genom frigjort CET1.', 'När T2 täcker 1 i pelare 1 behövs bara 9 i CET1 före bufferten. Till bufferten återstår 3 av 12. Det saknas 0,5.'],
      ['Det minskar till 0,5 genom T2 i bufferten.', 'Bufferten måste täckas med CET1. T2 räknas bara där kapitalkvaliteten är tillåten.'],
      ['Det blir kvar på 1,5 eftersom T2 saknar betydelse.', 'T2 ingår i kapitalbasen och kan bland annat bidra till den totala kapitalrelationen.']
    ],
    exam: [
      'Efter en förlust uppfylls pelare 1 och 2 men det kombinerade buffertkravet underskrids. Vilken tidsfrist gäller normalt för att ge in planen?',
      ['Fem arbetsdagar från konstaterat underskott', 'Fristen räknas från den dag det konstaterades att kravet inte var uppfyllt.'],
      ['Tio arbetsdagar från konstaterat underskott', 'Upp till tio arbetsdagar förutsätter att FI medger en längre frist.'],
      ['Fem arbetsdagar från nästa rapportdag', 'Att avvakta en rapportdag kan göra att fristen löper ut. Räkna från konstaterandet.']
    ]
  },
  {
    id: 'vagledning',
    title: 'Krav eller vägledning?',
    question: 'Åbanken når 14 procent och FI anger 15. Vad kan styrelsen dra för slutsats?',
    scene: 'Två meningar i styrelseunderlaget verkar säga emot varandra. Den ena säger att banken uppfyller de riskbaserade kapitalkraven. Den andra säger att det saknas en miljard till den nivå som FI bedömer lämplig. Kan båda vara sanna?',
    body: [
      'Läs först vad FI faktiskt har gjort. Ett beslut om särskilt kapitalbaskrav (P2R) binder banken. En underrättelse om pelare 2-vägledning (P2G) uttrycker FI:s bedömning av vilket ytterligare kapital som är lämpligt. Vägledningen är en tillsynsförväntan.',
      'FI använder stresstester för att uppskatta hur bankens kapitalrelationer kan försämras vid svåra påfrestningar. Den riskbaserade vägledningen avser CET1 ovanför de bindande kraven inklusive buffertar. För risker som redan omfattas av P2R får vägledningen bara täcka aspekter som kravet lämnar öppna.',
      'Så länge övriga relevanta krav är uppfyllda utlöser en avvikelse från vägledningen i sig inga utdelningsrestriktioner enligt buffertreglerna. En planerad utdelning behöver ändå prövas utifrån vad som skulle finnas kvar efteråt och vilka andra regler som gäller.',
      'Håll isär bindande verkan och möjligheten att få saken prövad. Förvaltningsrätten i Stockholm prövade 2026 tre bolags invändningar mot FI:s vägledningar från 2024. Att domstolen prövade just dessa fall gör inte en underrättelse till ett bindande kapitalbaskrav.',
      'En upprepad underlåtenhet att följa underrättelsen kan få betydelse för ett senare beslut om särskilt kapitalbaskrav enligt tillsynslagen. Styrelsen bör därför undersöka orsaken, bedöma kommande förluster och ta ställning till hur mycket kapital banken behöver behålla.'
    ],
    example: 'Vid TREA på 100 miljarder behöver Åbanken 8 i pelare 1, 2 i P2R och 3,5 i buffert. Med 14 i CET1 har den 0,5 i marginal till kravet på 13,5. Anta P2G på 1,5 som i kapitel 2. Den fiktiva nivån är inget standardsteg i FI:s metodtabell från 2023. Då blir nivån 15 och avståndet dit 1 miljard. Styrelsen kan alltså få två korrekta besked om olika marginaler.',
    takeaway: 'Ange två avstånd i styrelseunderlaget. Hur långt är det till kraven inklusive buffert och hur långt till nivån med vägledning?',
    sources: [
      ['2 kap. 1 c–1 d §§ tillsynslagen · Underrättelsen', 'tl:2:1c'],
      ['2 kap. 1 § andra stycket 4 tillsynslagen · Upprepade avvikelser', 'tl:2:1'],
      ['CRD art. 104b.3–6 · Vägledning och följder', 'crd:104b'],
      ['Förvaltningsrätten i Stockholm · mål 25279-24, 6315-24 och 18005-24', 'https://www.domstol.se/nyheter/2026/06/finansinspektionen-har-haft-fog-for-sina-pelare-2-vagledningar/'],
      ['FI · Pelare 2-vägledning och stresstest', 'https://www.fi.se/sv/regler/hitta-regler/bank/kapitalkrav/']
    ],
    recall: [
      'Beskriv skillnaden mellan P2R och P2G utan att använda förkortningarna.',
      'Det särskilda kapitalbaskravet är bindande. Vägledningen anger det ytterligare kapital som FI bedömer lämpligt. En avvikelse kan följas upp i tillsynen.'
    ],
    quiz: [
      'Åbanken har enbart CET1, totalt 14 miljarder. Kraven inklusive buffert är 13,5 och nivån med vägledning 15. Vad visar en isolerad förlust på 0,75 vid oförändrade krav?',
      ['Banken saknar 0,25 till bufferten.', '14 − 0,75 = 13,25. Förlusten förbrukar marginalen på 0,5 och ytterligare 0,25.'],
      ['Banken ligger bara under vägledningen.', 'Det var läget före förlusten. Nu är 13,25 även lägre än 13,5.'],
      ['Banken saknar 1,75 till bufferten.', 'Det är avståndet till 15. Jämför först med nivån 13,5 för att pröva bufferten.']
    ],
    exam: [
      'En bank underskrider bara sin riskbaserade P2G. Vilken slutsats om den avvikelsen har stöd i reglerna?',
      ['Upprepade avvikelser kan få betydelse för ett nytt P2R.', 'Enligt 2 kap. 1 § tillsynslagen kan ett sådant beslut grundas på att banken upprepade gånger låtit bli att följa underrättelsen.'],
      ['Första avvikelsen utlöser buffertens utdelningsrestriktioner.', 'Enbart en missad vägledning utlöser inte dessa restriktioner när övriga relevanta krav uppfylls.'],
      ['Avvikelsen innebär att det nuvarande P2R redan underskrids.', 'Kravet och vägledningen har olika rättsverkan. Här är kravet uppfyllt.']
    ]
  },
  {
    id: 'bruttosoliditet',
    title: 'Ett andra mått på storlek',
    question: 'Hur kan fler lågrisklån göra att banken missar ett kapitalkrav?',
    scene: 'Åbanken vill växa genom att köpa tillgångar med låg riskvikt. Affärschefen räknar med att det riskvägda beloppet bara ökar lite. Finanschefen ber ändå att få veta exakt hur stora exponeringarna blir. Varför?',
    body: [
      'Riskvikter låter olika risker påverka kapitalkravet olika mycket. Om en bank samlar på sig mycket stora exponeringar med låga vikter kan den riskvägda kapitalrelationen fortfarande se stark ut. Bruttosoliditeten fångar hur stor verksamheten är i förhållande till primärkapitalet.',
      'Byt både täljare och nämnare när du går från total kapitalrelation till bruttosoliditetsgrad. Överst står primärkapitalet, alltså CET1 och AT1. Under bråkstrecket står det totala exponeringsmåttet för bruttosoliditet. Här används inga vanliga kreditriskvikter.',
      'Exponeringsmåttet följer särskilda regler. Utöver vanliga tillgångar behöver banken beakta exempelvis derivat och åtaganden utanför balansräkningen. Att bara kopiera balansomslutningen kan ge fel svar.',
      'Grundkravet är 3 procent. Pröva det för sig. FI kan också besluta om ett särskilt krav för risken för alltför låg bruttosoliditet och lämna separat vägledning. Globalt systemviktiga institut har dessutom ett särskilt buffertkrav. I Åbankens exempel antar vi att enbart grundkravet gäller i denna beräkning.'
    ],
    example: 'Med primärkapital på 14 miljarder och exponeringsmått på 400 blir graden 14/400 = 3,5 procent. Ökar exponeringsmåttet till 500 medan primärkapitalet är kvar blir graden 2,8 procent. Banken behöver nu 500 × 0,03 = 15 miljarder i primärkapital. Det saknas 1 miljard.',
    takeaway: 'Pröva bruttosoliditeten parallellt. Använd primärkapitalet och det särskilda exponeringsmåttet.',
    sources: [
      ['CRR art. 429 · Bruttosoliditetsgrad', 'crr:429'],
      ['CRR art. 92.1 d och 92.1a · Grundkrav och buffert', 'crr:92'],
      ['2 kap. 1 a § tillsynslagen · Primärkapital för tilläggskravet', 'tl:2:1a'],
      ['FI · Bruttosoliditetskravet', 'https://www.fi.se/sv/regler/hitta-regler/bank/kapitalkrav/']
    ],
    recall: [
      'Byt från total kapitalrelation till bruttosoliditetsgrad. Vad tar du bort ur täljaren och vad byter du till i nämnaren?',
      'Ta bort T2 så att bara primärkapital återstår. Byt TREA mot det totala exponeringsmåttet för bruttosoliditet.'
    ],
    quiz: [
      'Åbanken har 10 miljarder i CET1, 2 i AT1 och 3 i T2. Exponeringsmåttet är 400. Vad blir bruttosoliditetsgraden?',
      ['3 procent', 'Primärkapitalet är 10 + 2 = 12. Dividera med 400. Banken når precis grundkravet.'],
      ['2,5 procent', 'Du får 2,5 om du använder enbart CET1. Även AT1 ingår i primärkapitalet.'],
      ['3,75 procent', 'Du får 3,75 om du använder hela kapitalbasen. Ta först bort T2.']
    ],
    exam: [
      'En bank har 9 miljarder i primärkapital. Hur stort får exponeringsmåttet högst vara om banken precis ska nå grundkravet på bruttosoliditet?',
      ['300 miljarder', 'Lös 9 delat med exponeringsmåttet = 0,03. Då blir måttet 9/0,03 = 300.'],
      ['112,5 miljarder', 'Detta ger 8 procent. För bruttosoliditetens grundkrav ska du använda 3 procent.'],
      ['900 miljarder', '9/900 är bara 1 procent. Banken skulle behöva 27 miljarder i primärkapital.']
    ]
  },
  {
    id: 'helhet',
    title: 'Styrelsens beslut',
    question: 'Hur stor förlust kan Åbanken bära innan den passerar en gräns?',
    scene: 'Du presenterar Åbankens kapitalplan för styrelsen. Ordföranden vill ha ett enda tal för hur stor förlust banken klarar. Innan du svarar måste du avgöra vilken gräns hon menar. Jämför dagens läge med en förlust på 2 miljarder.',
    body: [
      'Börja med antagandena. Kapitalbasen är 14 miljarder, allt i CET1. TREA är 100 miljarder efter eventuell golvberäkning. Exponeringsmåttet för bruttosoliditet är 400 miljarder. Förlusten minskar CET1 krona för krona. Vi håller båda nämnarna fasta för att isolera effekten.',
      'Kontrollera först de tre riskvägda minimikraven. Eftersom allt kapital är CET1 räcker 8 miljarder till alla tre. Lägg till ett antaget P2R på 2 procent och ett kombinerat buffertkrav på 3,5 procent. Då behövs 13,5 miljarder. Med en antagen P2G på 1,5 procent blir nivån 15.',
      'Räkna sedan på bruttosoliditeten. Grundkravet är här det enda kravet i den beräkningen. Det kräver 3 procent av 400, alltså 12 miljarder i primärkapital. Samma primärkapital prövas i båda beräkningarna. Att addera 12 till 13,5 skulle därför ge ett missvisande kapitalbehov.',
      'Beskriv vad som skulle ändra slutsatsen. I verkligheten kan förluster påverka riskvikter, exponeringar och avdrag samtidigt. Kontrollera också vilka ytterligare krav som gäller för just banken innan du uttalar dig om utdelningsutrymme.'
    ],
    example: 'I dag är marginalen 0,5 till kraven inklusive buffert och 2 till bruttosoliditetskravet. Till nivån med vägledning saknas redan 1. Efter förlusten finns 12 kvar. Då saknas 1,5 i bufferten, medan bruttosoliditetsgraden precis når 3 procent. En ytterligare förlust skulle även föra banken under den gränsen.',
    takeaway: 'Säg alltid vilken gräns du mäter mot, hur stor marginalen är och vad som hålls konstant.',
    sources: [
      ['CRR art. 92 · Parallella minimikrav', 'crr:92'],
      ['CRR art. 429 · Exponeringsmåttet', 'crr:429'],
      ['2 kap. 1–1 d §§ tillsynslagen · Krav och vägledning', 'tl:2:1'],
      ['2 och 8 kap. lagen (2014:966) om kapitalbuffertar', 'https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/lag-2014966-om-kapitalbuffertar_sfs-2014-966/'],
      ['FI · Faktiskt kärnprimärkapitalutrymme', 'https://www.fi.se/sv/regler/hitta-regler/bank/kapitalkrav/']
    ],
    recall: [
      'Återskapa Åbankens beslutsunderlag från minnet. Vilka fyra nivåer behöver du hålla isär när allt kapital är CET1?',
      '10 miljarder för riskvägda pelare 1 och 2, 13,5 inklusive buffert, 15 med vägledning och parallellt 12 för bruttosoliditeten. Det gäller just övningens antaganden.'
    ],
    quiz: [
      'Åbanken har efter en förlust 11 miljarder kvar, allt i CET1. Pelare 1 och 2 kräver 10, bufferten ytterligare 3,5 och bruttosoliditeten 12. Vilket besked är korrekt?',
      ['Bufferten och bruttosoliditetskravet underskrids.', '11 täcker 10. Till bufferten saknas 2,5 och till bruttosoliditetskravet 1.'],
      ['Endast det kombinerade buffertkravet underskrids.', '11 räcker inte heller till 12. Kravet underskrids med 1 miljard.'],
      ['Även de riskvägda kraven före buffert underskrids.', '11 är mer än 10. Det går att uppfylla dessa krav samtidigt som två andra gränser underskrids.']
    ],
    exam: [
      'En annan bank har 16 miljarder i CET1 och inget annat kapital. Riskvägda krav inklusive buffert är 14, nivån med vägledning 15 och bruttosoliditetens exponeringsmått 600. Enbart grundkravet gäller där. Vilket besked ger du?',
      ['Det saknas 2 miljarder till bruttosoliditetskravet.', '600 × 0,03 = 18. Banken når den riskvägda nivån med vägledning men behöver mer primärkapital vid denna storlek.'],
      ['Banken har 1 miljard till godo mot alla nivåer.', '16 − 15 ger 1 i den riskvägda beräkningen. Pröva även 16 mot 3 procent av 600.'],
      ['Det saknas 2 miljarder till den riskvägda bufferten.', '16 ligger 2 över den riskvägda nivån på 14. Underskottet uppstår i den andra beräkningen.']
    ]
  }
];
