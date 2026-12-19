'use strict';

// Läsaren visar bakgrunden och syftet före den fiktiva situationen i varje kapitel.
{
  const prop = 'https://www.riksdagen.se/sv/dokument-och-lagar/dokument/proposition/';
  const reform = ['Prop. 2002/03:139 · Reformerade regler för bank- och finansieringsrörelse', prop + 'reformerade-regler-for-bank-och_gq03139/html/'];
  const kredit = ['Prop. 2002/03:139 · Kreditprövning och beslutsunderlag', prop + 'reformerade-regler-for-bank-och_gq03139d2/html/'];
  const kontroll = ['FI:s beslutspromemoria 2014 · Styrning, riskhantering och kontroll i kreditinstitut', 'https://www.fi.se/contentassets/6137dfb48719461d91ca23f569a14948/beslutspm-fffs-2014-1.pdf'];
  const agare = ['Prop. 2008/09:155 · Förvärv av kvalificerade innehav i finansiella företag', prop + 'forvarv-av-kvalificerade-innehav-i-finansiella_GW03155/html/'];
  const grupp = ['Prop. 2020/21:36 · Ändringar i regelverket om kapitaltäckning', prop + 'andringar-i-regelverket-om-kapitaltackning_h80336/html/'];
  const paket = ['Prop. 2025/26:253 · EU:s bankpaket', prop + 'eus-bankpaket_hd03253/html/'];

  window.bankBackground = {
    kapital: window.capitalHistory,
    styrning: {
      ansvar: {
        lead: 'En bank fattar många beslut nära sina kunder. Där finns kunskapen om varje låntagare. Men ingen enskild handläggare ser automatiskt vilka risker som växer när alla besluten läggs ihop. Det är därför en bank också behöver styrning på en övergripande nivå.',
        title: 'Från enskilda affärer till bankens samlade risk',
        text: [
          'I den svenska bankreformen 2004 fick bankens förmåga att överblicka sin verksamhet en central plats. Efter finanskrisen 2007–2009 blev ansvarsfördelningen en viktig internationell fråga. Finansinspektionen (FI) förtydligade 2014 hur styrelsen, ledningen och de som granskar verksamheten ska arbeta tillsammans.'
        ],
        purpose: 'Styrelsen ska kunna upptäcka när många var för sig rimliga beslut tillsammans gör banken sårbar.',
        links: [reform, kontroll]
      },
      riskaptit: {
        lead: 'Utlåning är både en källa till intäkter och en risk för förluster. Att helt undvika risk skulle göra det svårt att bedriva bank. Styrelsen behöver därför bestämma vilka risker banken är beredd att ta för att nå sina mål. Den avvägningen kallas riskaptit.',
        title: 'Från styrelsens avsikt till en gräns i vardagen',
        text: [
          'Efter finanskrisen fick sambandet mellan affärsstrategi och risktagande större uppmärksamhet. I FI:s regler från 2014 knöts styrelsens beslut om riskaptit till gränser för verksamheten. En sådan gräns kallas limit och gör det möjligt att se när utvecklingen avviker från planen.'
        ],
        purpose: 'Den som fattar ett nytt beslut ska kunna bedöma hur det påverkar bankens samlade risktagande.',
        links: [kontroll]
      },
      kreditbeslut: {
        lead: 'Ett lån ska normalt betalas med de pengar låntagaren får in under lånetiden. Banken kan också ha rätt att sälja en pantsatt tillgång om betalningarna uteblir. De båda sätten att få betalt kan försvagas samtidigt i en lågkonjunktur.',
        title: 'Varför kreditbeslutet måste gå att följa',
        text: [
          'Vid reformen av banklagstiftningen 2004 betonades låntagarens förmåga att fullgöra avtalet. Det räcker inte att samla in information. Den som beslutar måste få ett användbart underlag och den som granskar i efterhand behöver förstå varför banken beviljade krediten.'
        ],
        purpose: 'Kreditprövningen ska förebygga förluster. Dokumentationen gör det möjligt att upptäcka om samma fel återkommer i flera beslut.',
        links: [kredit]
      },
      riskkontroll: {
        lead: 'En bank kan ha korrekta uppgifter om varje lån och ändå få en missvisande bild av helheten. Det beror på hur lånen sorteras, vilka som räknas med och vilka beroenden som syns. Därför behöver någon kunna granska hur banken mäter sina risker.',
        title: 'En egen bedömning av bankens risker',
        text: [
          'Före 2014 beskrev FI arbetet med riskkontroll i allmänna råd. I föreskrifterna från 2014 preciserades funktionens uppgifter. En självständig riskkontroll kan ifrågasätta affärsenheternas beräkningar och lyfta betydande avvikelser till ledningen.'
        ],
        purpose: 'Ledningen ska få veta både hur stor risken är och hur tillförlitligt underlaget är innan den beslutar om en åtgärd.',
        links: [kontroll]
      },
      regelefterlevnad: {
        lead: 'Bankens medarbetare möter regler från flera håll. Lagar och föreskrifter kan ange skyldigheter, allmänna råd beskriver hur regler kan följas och banken bestämmer själv hur arbetet fördelas internt. Texterna kan därför besvara olika frågor om samma arbetsmoment.',
        title: 'Varför bankerna fick en särskild kontrollfunktion',
        text: [
          'I reglerna från 2014 gav FI funktionen för regelefterlevnad en tydlig roll vid sidan av riskkontroll och internrevision. Funktionen behöver både förklara vad reglerna innebär för verksamheten och kontrollera hur banken följer dem.'
        ],
        purpose: 'De som utför arbetet ska kunna tillämpa rätt regel. Ledningen behöver få veta var det finns risk att banken bryter mot den.',
        links: [kontroll]
      },
      internrevision: {
        lead: 'En kontroll kan ha utförts varje dag och ändå aldrig fånga det fel som den skulle upptäcka. Någon behöver därför granska själva kontrollen. Den uppgiften är en viktig del av internrevisionens arbete.',
        title: 'Vem granskar den som kontrollerar?',
        text: [
          'FI:s föreskrifter från 2014 gav internrevisionen en särskild ställning direkt under styrelsen. Avståndet till den dagliga verksamheten gör det möjligt att granska både affärsenheterna och de funktioner som redan kontrollerar dem.'
        ],
        purpose: 'Styrelsen ska kunna bedöma om bankens sätt att upptäcka och hantera risker faktiskt fungerar och var det behöver ändras.',
        links: [kontroll]
      },
      oberoende: {
        lead: 'Det kan vara svårt att ifrågasätta ett beslut om den som fattat det också bestämmer över granskarens lön eller resurser. En sådan intressekonflikt kan påverka vilka frågor som ställs långt innan en rapport skrivs.',
        title: 'Varför organisationen spelar roll',
        text: [
          'När FI preciserade kontrollfunktionernas ställning 2014 behandlade myndigheten bland annat rapportering, resurser och ersättning. Att granskaren får tala med styrelsen löser bara en del av problemet. Granskaren behöver också tid, kunskap och möjlighet att välja vad som ska undersökas.'
        ],
        purpose: 'Även uppgifter som går emot en lönsam affär ska kunna granskas och nå fram till styrelsen.',
        links: [kontroll]
      },
      nyprodukt: {
        lead: 'En ny banktjänst innebär ofta nya åtaganden under lång tid. Priset kan redan vara bestämt när kostnaderna blir kända. Och när avtal väl har ingåtts kan banken ha svårt att ändra villkoren. Därför spelar tidpunkten för riskbedömningen stor roll.',
        title: 'Riskbedömningen flyttar in i beslutsprocessen',
        text: [
          'I 2014 års föreskrifter tog FI särskilt upp risker vid nya produkter och andra större förändringar. Myndigheten lyfte bland annat behovet av rätt kompetens och system som klarar uppgiften. En bedömning före beslut ger fortfarande möjlighet att ändra utformningen.'
        ],
        purpose: 'Banken ska förstå de nya riskerna och kunna hantera dem under hela den tid som åtagandena löper.',
        links: [kontroll]
      },
      rapportering: {
        lead: 'Styrelsen ansvarar för frågor som den sällan kan följa i det dagliga arbetet. Dess möjlighet att agera beror därför på vem som rapporterar, vad rapporten berättar och hur snabbt den når fram.',
        title: 'Olika behov av information',
        text: [
          'FI:s regler från 2014 skiljer mellan gemensamma rapporteringskrav och särskilda uppgifter för de olika kontrollfunktionerna. En återkommande sammanställning visar utvecklingen över tid. En akut varning kan kräva ett beslut långt före nästa sammanställning.'
        ],
        purpose: 'Styrelsen ska få både en överblick och tillräckligt tidiga varningar för att kunna ingripa medan det finns handlingsutrymme.',
        links: [kontroll]
      },
      uppfoljning: {
        lead: 'När en brist upptäcks vet banken att något har gått fel. Sedan återstår två skilda frågor. Har någon genomfört den planerade ändringen? Har ändringen minskat risken för att felet upprepas?',
        title: 'Från rapportering till uppföljning',
        text: [
          'I FI:s regler om styrning och kontroll från 2014 ingår också vad som händer efter att kontrollfunktionerna rapporterat. En tydlig ansvarsfördelning gör det möjligt att följa en brist från den första iakttagelsen till ett beslut och vidare till hur arbetet fungerar i praktiken.'
        ],
        purpose: 'Styrelsen behöver kunna avgöra när risken är tillräckligt hanterad och när den behöver kräva ytterligare åtgärder.',
        links: [kontroll]
      }
    },
    tillstand: {
      rorelse: {
        lead: 'De flesta av oss använder pengar på ett bankkonto för att betala och räknar med att få tillgång till dem snabbt. Samtidigt lånar banken ut en stor del av pengarna på längre tid. Om många förlorar förtroendet för banken kan även betalningar mellan andra människor och företag störas.',
        title: 'Varför samhället prövar verksamheten i förväg',
        text: [
          'När Sverige reformerade banklagstiftningen 2004 stod ett fungerande betalningssystem i centrum. Därför fick kopplingen mellan att förmedla betalningar och att ta emot pengar som kan tas ut med kort varsel betydelse för vad lagen räknar som bankrörelse.'
        ],
        purpose: 'En förhandsprövning ska fånga brister innan kunder och andra företag har hunnit bli beroende av tjänsten.',
        links: [reform]
      },
      ansokan: {
        lead: 'Före starten finns inga årsredovisningar eller kundhistorik som visar hur en ny bank fungerar. Ändå behöver samhället bedöma om banken kommer att kunna sköta sina åtaganden. Prövningen måste därför bygga på vad grundarna har ordnat inför starten.',
        title: 'Från affärsidé till prövbar plan',
        text: [
          'Den svenska bankreformen 2004 knöt tillståndet till förutsättningarna att följa de regler som gäller för verksamheten. En plan för hur banken ska tjäna pengar behöver därför hänga ihop med vilka som leder den, vilka resurser den har och hur riskerna ska kontrolleras.'
        ],
        purpose: 'Finansinspektionen ska kunna bedöma om banken kan driva verksamheten på ett sunt sätt redan från början.',
        links: [reform]
      },
      ledning: {
        lead: 'En bank får sitt tillstånd som företag. Men det är människor som väljer vilka risker banken tar, fördelar resurser och avgör vilka varningar som ska leda till handling. Ett byte i ledningen kan därför förändra bankens sätt att arbeta även när affärsplanen ligger fast.',
        title: 'Lämplighet under hela uppdraget',
        text: [
          'Med EU:s bankpaket från 2024 utvecklades reglerna om hur banker och tillsynsmyndigheter bedömer ledningspersoner och personer i centrala funktioner. I det svenska genomförandet 2026 blev det särskilt viktigt att skilja mellan olika befattningar och tidpunkter i en tillsättning.'
        ],
        purpose: 'Banken ska upptäcka brister i kompetens eller lämplighet i tid och ge tillsynsmyndigheten underlag för dess egen prövning.',
        links: [paket]
      },
      inflytande: {
        lead: 'Att äga en del av en bank kan ge rätt till en del av vinsten och möjlighet att påverka hur banken styrs. De två rättigheterna behöver inte vara lika stora. Det är möjligheten att påverka bankens beslut som gör ägandet till en tillsynsfråga.',
        title: 'Varför prövas även ägare utan majoritet?',
        text: [
          'EU samordnade 2007 reglerna om förvärv i finansiella företag. I den svenska reformen 2009 behandlades hur både ägarandel, röster och andra möjligheter till inflytande ska bedömas. Ett ägande som ger tillräckligt stor möjlighet att påverka banken kallas ett kvalificerat innehav.'
        ],
        purpose: 'Den som kan påverka banken på ett väsentligt sätt ska kunna granskas även om någon annan äger fler aktier.',
        links: [agare]
      },
      trosklar: {
        lead: 'Ägandet i en bank kan ändras i små steg. Ett inflytande som först var begränsat kan med tiden bli avgörande. Samtidigt kan en annan ägare förlora sin möjlighet att påverka banken. Myndigheten behöver kunna följa båda förändringarna.',
        title: 'Varför vissa ägarförändringar blir särskilt viktiga',
        text: [
          'När EU samordnade ägarprövningen 2007 var ett mål att göra det lättare att förutse när myndigheterna får pröva ett förvärv. De svenska reglerna anger därför flera gränser under vägen från mindre innehav till kontroll. Vilken gräns som passeras och i vilken riktning spelar roll.'
        ],
        purpose: 'Den som köper, den som säljer och banken behöver var för sig veta när de ska agera för att ägarbilden ska kunna följas.',
        links: [agare]
      },
      provning: {
        lead: 'Ett planerat ägarbyte behöver utredas tillräckligt noggrant. Samtidigt måste både köpare och säljare kunna planera när affären får genomföras. Därför behövs en tydlig ordning för när prövningen börjar, vad den gäller och hur länge den får ta.',
        title: 'En gemensam tidsram växer fram',
        text: [
          'Inom EU fanns en oro för att olika nationella bedömningar och oklara tidsramar kunde försvåra förvärv över gränserna. Direktivet från 2007 samordnade bedömningsgrunder och tidsfrister. I Sverige behandlades de nya reglerna i 2009 års reform av ägarprövningen.'
        ],
        purpose: 'En bestämd startpunkt gör väntetiden förutsebar. En gemensam bedömningsram gör det tydligare vilka uppgifter myndigheten behöver.',
        links: [agare]
      },
      forvarv: {
        lead: 'När en bank köper aktier i ett annat företag förändras två saker. Det köpta företaget får en ny ägare och den köpande banken binder en del av sina resurser i en investering. Samma affär kan därför väcka två helt olika tillsynsfrågor.',
        title: 'Två perspektiv på ett förvärv',
        text: [
          'Ägarprövningen har länge skyddat det finansiella företag som får en ny ägare. EU:s bankpaket från 2024 utvecklade också tillsynen över betydande investeringar som bankerna själva gör. I det svenska genomförandet 2026 fick sådana förvärv en särskild prövning.'
        ],
        purpose: 'Granskningen behöver fånga både vem som kan påverka det köpta företaget och vilken risk köpet innebär för bankens egen ekonomi.',
        links: [agare, paket]
      },
      holding: {
        lead: 'En bank kan vara dotterbolag i en större grupp. Då kan viktiga beslut om finansiering och risk fattas i ett moderföretag som självt saknar bankkunder. För att förstå vem som faktiskt kan styra riskerna behöver man se hur hela gruppen är organiserad.',
        title: 'Ansvar ovanför banken',
        text: [
          'EU:s bankpaket från 2019 förtydligade ansvaret i grupper där ett holdingföretag står överst. Ett sådant företag har som central uppgift att äga andra företag. I Sverige infördes regler om godkännande av vissa holdingföretag och om när undantag kan godtas.'
        ],
        purpose: 'Det ska gå att fastställa vilket företag som ansvarar för att kraven på gruppen som helhet följs och om det har möjlighet att göra det.',
        links: [grupp]
      },
      ombildning: {
        lead: 'Bankverksamhet kan byta ägare utan att aktier säljs. Det går att flytta tillgångar eller skulder mellan företag. Det går också att föra samman företag eller dela upp ett företag. Skillnaden avgör vilka åtaganden som blir kvar och vem som ansvarar för dem.',
        title: 'Varför formen för förändringen spelar roll',
        text: [
          'Genom EU:s bankpaket från 2024 fick tillsynsmyndigheterna mer enhetliga möjligheter att granska större strukturförändringar. I Sverige behandlades betydande överföringar, fusioner och delningar i 2026 års reform. Varje förfarande behöver bedömas utifrån vad som rättsligt förändras.'
        ],
        purpose: 'Myndigheten ska kunna bedöma om företagen kan klara sina åtaganden även efter att verksamheten har flyttats eller delats upp.',
        links: [paket]
      },
      helhet: {
        lead: 'För en styrelse kan en omorganisation framstå som ett enda projekt. För tillsynen spelar det roll vem som får inflytande, vilka risker banken tar och vem som får ansvar för verksamheten. De frågorna kan behöva besvaras vid olika tidpunkter.',
        title: 'Varför en affär kan kräva flera besked',
        text: [
          'Reglerna har vuxit fram i etapper. Ägarprövningen samordnades inom EU 2007. Senare reformer tog upp ansvaret i företagsgrupper och tillsynen över större förvärv och överföringar. Skyddsintressena finns kvar sida vid sida även när flera förändringar genomförs samtidigt.'
        ],
        purpose: 'Styrelsen behöver kunna se vilka delar av en plan som får genomföras, vilka som måste vänta och vem som ska ta nästa steg.',
        links: [agare, grupp, paket]
      }
    }
  };
}
