'use strict';

// Historiska exempel har egna källor. Dagens regler och Åbankens antaganden finns i kapitlen.
{
  const basel = 'https://www.bis.org/committees/bcbs/history';
  const reform = 'https://www.bis.org/publications/201012-standards-basel-iii-global-regulatory-framework-more-resilient-banks-and-banking-systems.pdf';
  const prop2014 = 'https://www.riksdagen.se/sv/dokument-och-lagar/dokument/proposition/forstarkta-kapitaltackningsregler_h103228/html/';
  const riks = 'https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/';
  window.capitalHistory = {
    forlust: {
      title: '1990–1992 · När hyrorna sinade och husen föll i värde',
      text: [
        'När Sverige avreglerade kreditmarknaden under andra halvan av 1980-talet blev det enklare att låna. Köpare av kontorshus räknade med stigande priser vid sidan av hyrorna. Bankerna var ovana vid att bedöma riskerna i en så snabbt växande utlåning.',
        'I oktober 1990 ställde finansbolaget Nyckeln in betalningarna. Priserna på kommersiella fastigheter föll. Tänk på en långivare som räknat med två skydd. Först ska hyrorna räcka till räntan. I andra hand kan huset säljas. När lokaler står tomma vill också nästa köpare betala mindre för huset. Båda skydden kan alltså försvagas samtidigt.',
        'Vid rekonstruktionen av Nordbanken 1992 hamnade en stor del av problemkrediterna hos Securum. Staten fick skjuta till kapital. I Åbankens fall börjar vi ett steg tidigare. Vem bär förlusten när lånefordran sjunker i värde medan bankens skulder ligger kvar?'
      ],
      review: [
        'Varför var en pant i ett kontorshus ett svagare skydd än banken trodde under 1990-talskrisen?',
        'Samma tomma kontor minskade hyrorna och sänkte det pris en ny ägare ville betala. Det blev svårare både att få betalt av låntagaren och att få tillbaka pengarna genom en försäljning.'
      ],
      purpose: 'Eget kapital ska kunna ta den första förlusten så att banken kan stå för sina åtaganden även när säkerheter tappar i värde.',
      links: [
        ['Riksbanken, Slopade regleringar bakom 1990-talets bankkris, s. 41–43', 'https://www.riksbank.se/globalassets/media/riksbanken-350-ar/digital-skrift/sveriges-riksbank-en-resa-under-350-ar.pdf#page=41'],
        ['Regeringens skrivelse 1993/94:61, avsnitt 4.3 om Securum', 'https://www.riksdagen.se/sv/dokument-och-lagar/dokument/regeringens-skrivelse/med-redogorelse-for-vidtagna-atgarder-for-att_gh0361/']
      ]
    },
    kapitalbas: {
      title: '2007–2010 · Vilket kapital bar faktiskt förlusten?',
      text: [
        'Under den globala finanskrisen som började 2007 fick banker skriva ned lån och andra tillgångar. Förlusterna slog mot vinsten och därmed mot det egna kapitalet. Samtidigt kunde bankerna i olika länder räkna in olika slags finansiering i sin rapporterade kapitalbas. Hur stor del av kapitalet kunde bära en förlust medan banken fortsatte sin verksamhet? Det var svårt för en utomstående att avgöra.',
        'I december 2010 lade Baselkommittén fram en ny internationell standard för bankernas kapital som en del av Basel III. Stamaktier och vinster som ägarna låtit stå kvar i banken fick större vikt. Kommittén skärpte också villkoren för andra instrument och gjorde avdragen mer enhetliga.',
        'Pröva finanschefens förslag med en fråga. Om Åbanken förlorar en miljon i morgon, kan de nya pengarna bära den förlusten eller är banken fortfarande skyldig någon hela miljonen?'
      ],
      review: [
        'Två banker redovisar lika mycket kapital. Varför kunde den ena behöva nya pengar från ägarna tidigare under finanskrisen?',
        'Kapitalinstrumenten kunde ha olika villkor för när de tog förluster. Banken med mindre kapital som bar förluster under fortsatt drift hade svagare skydd redan innan en eventuell avveckling.'
      ],
      purpose: 'Reglerna om kapitalkvalitet ska göra det möjligt att jämföra hur mycket förluster banker faktiskt kan bära.',
      links: [
        ['Baselkommittén, Basel III, december 2010, punkterna 4 och 8–9', reform + '#page=10'],
        ['Prop. 2013/14:228, avsnitt 5.2.1 om kapitalbasens sammansättning', prop2014]
      ]
    },
    riskvikt: {
      title: '1988 · Varför fick två hundralappar olika vikt?',
      text: [
        'Skuldkrisen i Latinamerika i början av 1980-talet väckte oro för att stora internationella banker hade allt mindre kapital i förhållande till sina risker. Länderna ställde olika krav. En bank kunde få en konkurrensfördel enbart genom att höra hemma i ett land med lägre krav.',
        'Basel I från 1988 gav länderna ett gemensamt sätt att räkna. Ett lån på 100 med fullgod säkerhet i en bostad kunde under vissa villkor väga 50. En vanlig osäkrad fordran på ett privat företag vägde 100. Båda kunderna var fortfarande skyldiga banken 100. Det här är historiska vikter.',
        'Det blev lättare att jämföra banker. Samtidigt kunde två företag med helt olika förmåga att betala hamna i samma kategori. I Basel II från 2004 öppnade kommittén därför för att banker med tillsynsmyndighetens tillstånd skulle få använda egna bedömningar av kreditrisken.'
      ],
      review: [
        'Vilket problem kunde finnas kvar när två länder väl använde samma riskvikter enligt Basel I?',
        'Två företag med mycket olika förmåga att betala kunde hamna i samma riskklass. Gemensamma regler gjorde jämförelsen enklare men kategorierna var fortfarande grova.'
      ],
      purpose: 'Riskvikten låter en utlånad krona få olika genomslag i kapitalkravet beroende på vilken risk banken tar.',
      links: [
        ['Baselkommitténs historik, The Basel Capital Accord och The New Capital Framework', basel],
        ['Basel I, 1988, punkt 41 och bilaga 2 om riskvikter', 'https://www.bis.org/publications/198807-standards-international-convergence-capital-measurement-and-capital-standards.pdf#page=24'],
        ['BIS årsrapport 2018, kapitel III om schabloner och interna modeller', 'https://www.bis.org/publications/aer-2018/financial-sector-post-crisis-adjustment-pressure-points']
      ]
    },
    golv: {
      title: '2017–2025 · Hur mycket får modellen avgöra?',
      text: [
        'Ge två banker precis samma tillgångar och låt dem använda var sin riskmodell. Hur olika kan resultatet bli? I en studie som Internationella regleringsbanken (BIS) redovisade 2018 kunde skillnaden i kapitalrelation bli upp till fyra procentenheter vid en jämförelsenivå på tio procent. En läsare kunde alltså få intrycket att den ena banken var mycket starkare enbart på grund av modellvalen.',
        'När Baselkommittén slutförde reformpaketet 2017 behöll den möjligheten att använda interna modeller men satte en gräns för hur långt det sammanlagda beräkningsunderlaget får sjunka jämfört med schablonmetoderna. Det gör bankerna lättare att jämföra. Priset är att även en väl underbyggd modell kan få mindre genomslag.',
        'EU beslutade om genomförandet i förordning 2024/1623. Infasningen av golvet började 2025. Det är därför Åbanken måste kontrollera både beräkningsmetoden och kalenderåret.'
      ],
      review: [
        'Vad skulle hända med jämförbarheten om en bank fick sänka kapitalkravet obegränsat genom ett modellbyte?',
        'Två identiska portföljer skulle kunna ge mycket olika kapitalbehov bara på grund av modellvalet. Golvet knyter den lägsta tillåtna nivån för det samlade riskvägda beloppet till en gemensam beräkning.'
      ],
      purpose: 'Kapitalgolvet begränsar hur mycket ett lågt modellresultat kan sänka bankens samlade riskvägda belopp.',
      links: [
        ['BIS årsrapport 2018, kapitel III, diagram III.2 och avsnittet om den andra reformetappen', 'https://www.bis.org/publications/aer-2018/financial-sector-post-crisis-adjustment-pressure-points'],
        ['Baselkommittén, Basel III – Finalising post-crisis reforms, december 2017', 'https://www.bis.org/bcbs/publ/d424.htm'],
        ['EU-förordning 2024/1623, ändringarna av artiklarna 92 och 465 i CRR samt artikel 2 om tillämpning', 'https://eur-lex.europa.eu/legal-content/SV/TXT/?uri=CELEX%3A32024R1623']
      ]
    },
    miniminivaer: {
      title: '2013–2014 · Åtta procent stod kvar men innehållet ändrades',
      text: [
        'Den som jämför Basel I från 1988 med EU:s tillsynsförordning från 2013 kan lätt missa skärpningen. Båda anger åtta procent för det totala kapitalet i förhållande till det riskvägda beloppet. Titta i stället på vad som måste finnas inuti de åtta procenten.',
        'I december 2013 jämförde Finansinspektionen (FI) Basel II och de nya EU-reglerna med två lika höga staplar. I den nya stapeln tog kärnprimärkapitalet mer plats. Det måste nå minst 4,5 procent av det riskvägda beloppet. Räknar man också in övrigt primärkapital ska man nå minst sex procent. Samma kärnprimärkapital ingår i båda jämförelserna.',
        'För en svensk jurist spelar källan roll. Baselkommittén formulerade standarden. EU antog tillsynsförordningen (CRR), som blev direkt tillämplig i medlemsstaterna. Huvuddelen började tillämpas den 1 januari 2014 med vissa övergångsregler.'
      ],
      review: [
        'En styrelseledamot ser 8 procent både före och efter Basel III. Varför är det missvisande att säga att inget har ändrats?',
        'Samma totalsiffra kan rymma olika slags kapital. De separata minimikraven för kärnprimärkapital och primärkapital säkerställer att en del av kapitalet kan ta förluster tidigt.'
      ],
      purpose: 'Tre samtidiga kontroller hindrar banken från att fylla hela minimikravet med kapital som har sämre förmåga att bära löpande förluster.',
      links: [
        ['Baselkommitténs historik, The Basel Capital Accord', basel],
        ['FI-forum, Nya kapitaltäckningsregler, 17 december 2013, bild 13', 'https://www.fi.se/contentassets/87ca839282ee4e028c2fcaa01e093d97/fi-forum-nya-kapitaltackningsregler-20131217.pdf#page=13'],
        ['Prop. 2013/14:228, avsnitt 5.1–5.2.1 om EU:s genomförande av Basel III', prop2014]
      ]
    },
    pelare: {
      title: '2004–2015 · När hundra låntagare är beroende av en enda fabrik',
      text: [
        'Tänk dig två banker med hundra företagslån var och samma minimikrav. Den ena har kunder över hela landet. Den andra har lånat ut till hundra underleverantörer som alla behöver beställningar från samma fabrik. Om fabriken stänger kan många kunder samtidigt få svårt att betala. Det syns dåligt när man granskar en kund i taget.',
        'I Basel II från 2004 fick minimikraven i pelare 1 två komplement. I pelare 2 bedömer banken sitt samlade kapitalbehov och tillsynsmyndigheten granskar bedömningen. I pelare 3 får utomstående insyn genom uppgifter som banken måste offentliggöra.',
        'Delar av EU:s kapitaltäckningsdirektiv införlivades genom den svenska tillsynslagen, som trädde i kraft den 2 augusti 2014. Året därpå beskrev FI hur myndigheten avsåg att bedöma koncentration till enskilda kunder, branscher och geografiska områden. En individuell bedömning kan fånga Åbankens lokala beroenden men kräver att FI förklarar varför just den banken behöver mer kapital.'
      ],
      review: [
        'Vad missar en granskare som bara räknar antalet låntagare i exemplet med fabriken?',
        'Hundra olika kunder kan förlora sin betalningsförmåga samtidigt om deras inkomster är beroende av samma fabrik. Banken och tillsynsmyndigheten måste undersöka detta gemensamma beroende.'
      ],
      purpose: 'Pelare 2 ska fånga väsentliga risker som de gemensamma beräkningarna missar eller underskattar.',
      links: [
        ['Baselkommitténs historik, The New Capital Framework', basel],
        ['Prop. 2013/14:228, s. 1 om genomförandet av direktivet', prop2014],
        ['1 § lagen (2014:969) om införande av tillsynslagen', riks + 'lag-2014969-om-inforande-av-lagen-2014968-om_sfs-2014-969/'],
        ['FI:s metoder för bedömning av enskilda risktyper inom pelare 2, 2015, s. 13 om koncentrationsrisk', 'https://fi.se/contentassets/6e16875f259f4f6780149f258a2e6091/pelare2-metoddokument-2015-05-08.pdf#page=13']
      ]
    },
    buffert: {
      title: 'Mars 2020 · Varför sänkte FI ett kapitalkrav när risken ökade?',
      text: [
        'När pandemin bröt ut förlorade många företag intäkter. Föreställ dig en restaurang som fortfarande behöver betala löner och hyra. Om alla banker samtidigt försöker skydda sina kapitalrelationer genom att dra in krediter kan även företag som skulle klara en kort nedgång tvingas stänga. Då riskerar bankerna ännu större förluster.',
        'Den svenska lagen om kapitalbuffertar trädde i kraft 2014. En av buffertarna, den kontracykliska, låter FI bygga upp en marginal under goda år och frigöra den när ekonomin behöver krediter. FI sänkte det svenska buffertvärdet från 2,5 till 0 procent med verkan från den 16 mars 2020. Bankerna fick större handlingsutrymme med det kapital de redan hade.',
        'I Åbankens utdelningsfråga är det avgörande vad som ändrats. Har FI sänkt ett buffertvärde, eller har en förlust minskat bankens kapital så att den underskrider ett oförändrat buffertkrav? Det senare kan begränsa utdelningen.'
      ],
      review: [
        'Hur kunde en sänkning av buffertkravet i mars 2020 hjälpa ett företag som ännu inte hade fått något banklån?',
        'Med lägre buffertkrav behövde banken inte dra ned utlåningen lika mycket för att bevara sin marginal. Därmed kunde den lättare bevilja ett lån till ett livskraftigt företag. Företaget fick ingen automatisk rätt till kredit.'
      ],
      purpose: 'Den kontracykliska bufferten ska hjälpa banker att fortsätta låna ut när en nedgång annars riskerar att förstärkas.',
      links: [
        ['Prop. 2013/14:228, s. 1 om den nya buffertlagen', prop2014],
        ['1 § lagen (2014:967) om införande av lagen om kapitalbuffertar', riks + 'lag-2014967-om-inforande-av-lagen-2014966-om_sfs-2014-967/'],
        ['FI, Tillämpning av den kontracykliska kapitalbufferten, s. 4 om sänkningen 2020', 'https://fi.se/contentassets/4f41f48b00674f42bbd543461080d09f/principer-tillampning-kontracyklisk-kapitalbuffert.pdf#page=4']
      ]
    },
    vagledning: {
      title: '2020–2021 · Varför slutade FI tala om en kapitalplaneringsbuffert?',
      text: [
        'En bank kan uppfylla alla krav i dag och ändå behöva mer kapital för att klara ett svårt år. FI brukade ange en kapitalplaneringsbuffert för den osäkerheten. Ordet buffert kan få en läsare att vänta sig samma utdelningsbegränsningar som vid ett underskott i det kombinerade buffertkravet.',
        'År 2019 förtydligade EU skillnaden mellan särskilda kapitalbaskrav och vägledning i kapitaltäckningsdirektivet. Svenska lagändringar trädde i kraft den 29 december 2020. I maj 2021 beskrev FI hur pelare 2-vägledningen ersatte kapitalplaneringsbufferten. Med bland annat stresstester som stöd skulle FI bedöma två marginaler, en för riskvägt kapital och en för bruttosoliditet.',
        'Om Åbanken hamnar under vägledningen utlöser det i sig ingen automatisk utdelningsbegränsning. Banken får utrymme att använda marginalen i en kris. Upprepade underskridanden kan däremot ge FI skäl att pröva ett bindande krav.'
      ],
      review: [
        'Varför kunde det gamla ordet kapitalplaneringsbuffert leda styrelsen fel när den diskuterade utdelning?',
        'Ordet kunde förväxlas med det kombinerade buffertkravet. Ett underskridande av enbart den nya vägledningen utlöser i sig ingen automatisk utdelningsbegränsning. Styrelsen behöver ändå analysera sitt kapitalbehov.'
      ],
      purpose: 'Vägledningen visar hur mycket extra kapital banken bör planera för så att den kan klara sina krav även under stress.',
      links: [
        ['Prop. 2020/21:36, avsnitt 11.2.4 om lämpliga kapitalbasnivåer', 'https://www.riksdagen.se/sv/dokument-och-lagar/dokument/proposition/andringar-i-regelverket-om-kapitaltackning_h80336/html/'],
        ['FI, Övergripande ansats för att bedöma pelare 2-vägledningen för svenska banker, 31 maj 2021, avsnitt 1.1–1.2', 'https://fi.se/contentassets/bcc58ad3579a4cdc8ce932ab6ba48cf5/pelare-2-vagledning-besluts-pm.pdf#page=3']
      ]
    },
    bruttosoliditet: {
      title: '2007–2021 · Hur kunde en högt skuldsatt bank se stark ut?',
      text: [
        'Inför finanskrisen 2007 hade många banker byggt upp stora exponeringar både i och utanför balansräkningen. Samtidigt såg deras riskvägda kapitalrelationer starka ut. När förlusterna kom behövde flera banker snabbt minska sina skulder. De sålde tillgångar samtidigt, priserna föll och andra banker fick se värdet på sina innehav sjunka. Även de fick skäl att sälja.',
        'Baselkommittén föreslog därför 2010 ett kompletterande mått som sätter primärkapitalet i relation till exponeringarna utan att använda riskvikter. EU tog steget i etapper. Bankerna skulle rapportera måttet från 2014 och offentliggöra det från 2015. Den 28 juni 2021 blev tre procent ett bindande minimikrav i EU.',
        'Det förklarar varför Åbankens affär kan stöta på en gräns trots att tillgångarna har låg riskvikt. Fördelen med det enklare måttet är också dess svaghet. Det gör mindre skillnad mellan säkra och riskfyllda lån.'
      ],
      review: [
        'Varför kunde en banks försök att snabbt minska sina skulder under finanskrisen försvaga också en annan bank?',
        'När många banker säljer samtidigt kan priserna pressas ned. Även banken som behåller sina tillgångar kan då behöva redovisa förluster. Ett krav som begränsar skuldsättningen i förväg minskar risken för en sådan kedjereaktion.'
      ],
      purpose: 'Bruttosoliditetskravet ska bromsa en skuldfinansierad expansion som de riskvägda kraven kan tillåta.',
      links: [
        ['Baselkommittén, Basel III, december 2010, punkterna 16–17 om skuldsättning', reform + '#page=12'],
        ['Prop. 2013/14:228, avsnitt 5.2.3 om bruttosoliditet', prop2014],
        ['FI, Nya kapitalkrav för svenska banker, dnr 20-20990, avsnitt 1.4.2.1 och 5.3', 'https://www.fi.se/globalassets/media/dokument/diverse/2020/nya-kapitalkrav-svenska-banker-20-20990.pdf#page=53']
      ]
    },
    helhet: {
      title: '2025 · Fem svenska banker möter samma tänkta lågkonjunktur',
      text: [
        'I början av boken föll värdet på ett enda lån. Vad händer om en hel ekonomi drabbas samtidigt? År 2025 lät Europeiska bankmyndigheten (EBA) 64 banker pröva ett treårigt scenario. Handelshinder störde leveranserna, energi blev dyrare och räntorna steg. Det var ett tankeexperiment för åren 2025–2027.',
        'I beräkningen med gradvis infasning av de nya kapitalreglerna sjönk kärnprimärkapitalrelationen för Handelsbanken, SEB och Swedbank med mellan 0,7 och 2,1 procentenheter. Alla fem svenska deltagare klarade FI:s kapitalkrav i scenariot. FI väger in resultaten tillsammans med andra stresstester i sin översyns- och utvärderingsprocess.',
        'Ett gemensamt scenario gör utfallen lättare att jämföra. Nästa kris kan ändå se annorlunda ut. Börja därför med en enklare fråga i Åbankens räkneexempel. Vilken marginal försvinner först när en förlust slår mot det kapital som räknas med i flera olika mått?'
      ],
      review: [
        'Alla svenska deltagare klarade kraven i EBA:s scenario 2025. Vad kunde styrelserna fortfarande behöva ta reda på?',
        'Ett gemensamt scenario visar hur bankerna klarar just den påfrestningen. Styrelsen behöver också pröva händelser som slår särskilt hårt mot den egna banken och bedöma vilka åtgärder den hinner vidta.'
      ],
      purpose: 'Stresstester ska visa vilka krav banken riskerar att underskrida medan det ännu finns tid att stärka kapitalet.',
      links: [
        ['EBA, EU-wide stress test 2025, metod och resultat', 'https://eba.europa.eu/eu-wide-stress-test-2025'],
        ['FI, Svenska storbanker visar motståndskraft i EBA:s stresstest, 4 augusti 2025', 'https://www.fi.se/sv/publicerat/nyheter/2025/svenska-storbanker-visar-motstandskraft-i-ebas-stresstest/']
      ]
    }
  };
}
