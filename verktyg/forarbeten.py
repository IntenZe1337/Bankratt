"""Bygg länkar och utdrag för hänvisningar i LBF:s och förvaltningslagens förarbeten och äldre SFS-tryck.

    python verktyg/forarbeten.py --cache MAPP [--lista]

Texterna i lagar/<lag>.kallor.js och lagar/overvaganden.js ändras inte. En hänvisning till
den egna lagen leder till SFS-utdraget som gällde när ändringen trädde i kraft. Andra
författningar hämtas ordagrant från riksdagen och EU:s publikationsbyrå och märks med lydelse.
Ett mål som inte säkert kan fastställas länkas inte. Resultatet är lagar/forarbeten.js.
"""

import argparse
from datetime import date, timedelta
import json
from pathlib import Path
import re
import sys

import eurattsakter
import hanvisningar as h

OWN = {"lbf": "2004:297", "fl": "2017:900"}
LONG = "9999"
# Kortnamn, författning och den tid då namnet avsåg den.
SHORT = [
    ("BRL", "1987:617", "", LONG),
    ("bankrörelselagen", "1987:617", "", LONG),
    ("LFV", "1992:1610", "", LONG),
    ("lagen om finansieringsverksamhet", "1992:1610", "", LONG),
    ("lagen om medlemsbanker", "1995:1570", "", LONG),
    ("aktiebolagslagen", "1975:1385", "", "2006-01-01"),
    ("aktiebolagslagen", "2005:551", "2006-01-01", LONG),
    ("ABL", "1975:1385", "", "2006-01-01"),
    ("ABL", "2005:551", "2006-01-01", LONG),
    ("lagen om ekonomiska föreningar", "1987:667", "", "2018-07-01"),
    ("lagen om ekonomiska föreningar", "2018:672", "2018-07-01", LONG),
    ("föreningslagen", "1987:667", "", "2018-07-01"),
    ("föreningslagen", "2018:672", "2018-07-01", LONG),
    ("sparbankslagen", "1987:619", "", LONG),
    ("kapitaltäckningslagen", "2006:1371", "2007-01-01", LONG),
    ("buffertlagen", "2014:966", "2014-08-01", LONG),
    ("lagen om kapitalbuffertar", "2014:966", "2014-08-01", LONG),
    ("tillsynslagen", "2014:968", "2014-08-01", LONG),
    ("lagen om särskild tillsyn över kreditinstitut och värdepappersbolag", "2014:968", "2014-08-01", LONG),
    ("lagen om resolution", "2015:1016", "2016-01-01", LONG),
    ("lagen om värdepappersmarknaden", "2007:528", "2007-06-01", LONG),
    ("lagen om värdepappersfonder", "2004:46", "2004-04-01", LONG),
    ("lagen om handel med finansiella instrument", "1991:980", "", LONG),
    ("lagen om betaltjänster", "2010:751", "2010-08-01", LONG),
    ("lagen om insättningsgaranti", "1995:1571", "", LONG),
    ("lagen om utgivning av säkerställda obligationer", "2003:1223", "2004-07-01", LONG),
    ("lagen om europabolag", "2004:575", "2004-10-01", LONG),
    ("lagen om europakooperativ", "2006:595", "2006-08-01", LONG),
    ("lagen om bank- och finansieringsrörelse", "2004:297", "", LONG),
    ("penningtvättslagen", "2017:630", "2017-08-01", LONG),
    ("terroristbrottslagen", "2022:666", "2022-07-01", LONG),
    ("regeringsformen", "1974:152", "", LONG),
    ("RF", "1974:152", "", LONG),
    ("lagen om understödsföreningar", "1972:262", "", LONG),
    ("lagen om allmänna förvaltningsdomstolar", "1971:289", "", LONG),
    ("lagen om värdepappersrörelse", "1991:981", "", "2007-11-01"),
    ("lagen om finansiella konglomerat", "2006:531", "2006-07-01", LONG),
    ("lagen om elektroniska pengar", "2002:149", "", "2011-07-01"),
    ("lagen om inlåningsverksamhet", "2004:299", "", LONG),
    ("marknadsföringslagen", "1995:450", "", "2008-07-01"),
    ("KKrL", "2010:1846", "2011-01-01", LONG),
    ("språklagen", "2009:600", "2009-07-01", LONG),
    ("polislagen", "1984:387", "", LONG),
    ("lagen om domstolsärenden", "1996:242", "", LONG),
    ("1975 års aktiebolagslag", "1975:1385", "", LONG),
    ("OSL", "2009:400", "2009-06-30", LONG),
    ("FPL", "1971:291", "", LONG),
    ("förvaltningsprocesslagen", "1971:291", "", LONG),
    ("RB", "1942:740", "", LONG),
    ("rättegångsbalken", "1942:740", "", LONG),
    ("RF", "1974:152", "", LONG),
    ("TF", "1949:105", "", LONG),
    ("tryckfrihetsförordningen", "1949:105", "", LONG),
    ("brottsbalken", "1962:700", "", LONG),
    ("föräldrabalken", "1949:381", "", LONG),
    ("konkurslagen", "1987:672", "", LONG),
    ("utsökningsbalken", "1981:774", "", LONG),
    ("årsredovisningslagen", "1995:1554", "", LONG),
    ("revisionslagen", "1999:1079", "", LONG),
    ("revisorslagen", "2001:883", "", LONG),
    ("kommunallagen", "2017:725", "2018-01-01", LONG),
    ("myndighetsförordningen", "2007:515", "2008-01-01", LONG),
    ("delgivningslagen", "2010:1932", "2011-04-01", LONG),
    ("konsumentkreditlagen", "2010:1846", "2011-01-01", LONG),
]
EU_SHORT = [
    ("tillsynsförordningen", "32013R0575", "2014-01-01", LONG),
    ("kapitaltäckningsdirektivet", "32013L0036", "2014-01-01", LONG),
    ("krishanteringsdirektivet", "32014L0059", "2015-01-01", LONG),
    ("insättningsgarantidirektivet", "31994L0019", "", "2014-07-01"),
    ("insättningsgarantidirektivet", "32014L0049", "2014-07-01", LONG),
    ("värdepappersbolagsförordningen", "32019R2033", "2020-01-01", LONG),
    ("värdepappersbolagsdirektivet", "32019L2034", "2020-01-01", LONG),
    ("direktivet om företagens hållbarhetsrapportering", "32022L2464", "2023-01-01", LONG),
    ("SE-förordningen", "32001R2157", "", LONG),
    ("SCE-förordningen", "32003R1435", "", LONG),
    ("DORA", "32022R2554", "2023-01-01", LONG),
    ("DORA-förordningen", "32022R2554", "2023-01-01", LONG),
    ("kreditinstitutsdirektivet", "32006L0048", "2007-01-01", "2014-01-01"),
    ("2006 års kreditinstitutsdirektiv", "32006L0048", "", LONG),
    ("omnibusdirektivet", "32010L0078", "2011-01-01", "2013-01-01"),
    ("auktioneringsförordningen", "32010R1031", "2011-01-01", "2014-01-01"),
    ("revisorsdirektivet", "32006L0043", "2016-01-01", LONG),
    ("revisorsförordningen", "32014R0537", "2016-01-01", LONG),
    ("taxonomiförordningen", "32020R0852", "2020-07-01", LONG),
    ("direktivet om en europeisk utredningsorder", "32014L0041", "2017-01-01", LONG),
]
# "10 kap." står tidigare i samma paragraf i alla lydelser av 11 kap. 1 §.
for phrase in ("16–19 §§", "18 §", "20 §", "29 och 30 §§", "31–34 §§", "22 eller 27 §", "22, 27 eller 33 §",
               "20, 25 eller 40 §", "20, 25, 30 b, 30 h eller 40 §"):
    h.REVIEWED["K11P1", phrase] = "10"
LAW, EU = h.LAW.pattern, h.EU.pattern
NAMED, EU_NAMED = "|".join(h.NAMED), "|".join(h.EU_NAMED)


def names(slug, day):
    """Ställ in vilka kortnamn som gäller i en text från den dagen."""
    pick = lambda rows: {name: act for name, act, low, high in rows if low <= day < high}
    laws, acts = pick(SHORT), pick(EU_SHORT)
    # FL är den äldre förvaltningslagen i prop. 2016/17:180 och föreningslagen i prop. 2008/09:180.
    laws["FL"] = "1986:223" if slug == "fl" else "1987:667"
    longest = lambda rows: "|".join(sorted(map(re.escape, rows), key=len, reverse=True))
    h.NAMED.clear()
    h.NAMED.update(laws)
    h.EU_NAMED.clear()
    h.EU_NAMED.update(acts)
    h.LAW = re.compile(LAW.replace(NAMED, longest(laws)))
    h.EU = re.compile(EU.replace(EU_NAMED, longest(acts)))


# Hänvisningar vars mål framgår av sammanhanget men inte av orden intill. Varje rad är läst mot
# propositionen och mot bestämmelsen den leder till: (textställe, mål för varje ⟦led⟧, not).
# Egna paragrafer visas i lydelsen den dagen, eller i den angivna. En rad som inte används är ett fel.
CRD, CRD_2006, BRRD, CSRD = "32013L0036", "32006L0048", "32014L0059", "32022L2464"
GIVEN = [
    ("(prop. 1973:90 s. 233, jfr ⟦SOU 1972:15 s. 123⟧)", [["förslag", "SOU 1972:15#s. 123"]], ""),
    ("startkapital: det kapital som definieras i ⟦artikel 57 a⟧ och ⟦b⟧ i Europaparlamentets", [[CRD_2006, "57 a"], [CRD_2006, "57 b"]], ""),
    ("och ⟦lagen (2014:000) om särskild tillsyn över kreditinstitut och värdepappersbolag⟧", [["2014:968", ""]], "propositionen skriver 2014:000"),
    ("20, 24–26 samt ⟦avsnitt A i bilagan⟧ till krishanteringsdirektivet", [["32014L0059", "b A"]], ""),
    ("räknas upp i ⟦avsnitt A i bilagan⟧ till direktivet", [["32014L0059", "b A"]], ""),
    ("enligt ⟦punkt 11 i avsnitt C i bilaga I⟧ till MiFID II", [["32014L0065", "bI C"]], ""),
    ("I ⟦artikel 71.2 d⟧ ställs krav på medlemsstaterna att införa regler", [[CRD, "71.2 d"]], ""),
    ("lagen om bank- och finansieringsrörelse (⟦1 kap. 10 §⟧) finns bestämmelser", [["", "K1P10"]], ""),
    ("Enligt ⟦artikel 26⟧ i direktivet kan en utredningsorder", [["32014L0041", "26"]], ""),
    ("framgår av ⟦1 kap. 3 § 5⟧ i den nya kapitaltäckningslagen", [["2006:1371", "K1P3"]], ""),
    ("Enligt ⟦artikel 1.3c)⟧ i ändringsdirektivet ska", [["32009L0014", "1.3 c"]], ""),
    ("som finns i ⟦artiklarna 97–101⟧ i direktivet. Nivåer ska fastställas", [[CRD, "97", "98", "99", "100", "101"]], ""),
    ("blir tillämpliga (⟦8 kap. 5 § första stycket 2 och 3 och tredje stycket⟧ LBF)", [["", "K8P5"]], ""),
    ("tillämpningen av aktiebolagslagens ⟦23 kap. 21 a §⟧.", [["2005:551", "K23P21a"]], ""),
    ("flyttas till den nya ⟦24 §⟧ i det kapitlet", [["2005:551", "K10P24"]], ""),
    ("Ändringen i ⟦10 kap. 25 §⟧ är en följdändring", [["", "K10P25"]], ""),
    ("ansvaret för olika kategorier av revisorer. Eftersom ⟦2 §⟧ hänvisar till ⟦1 §⟧ samma lag", [["1975:1385", "K15P2"], ["1975:1385", "K15P1"]], ""),
    ("gentemot aktieägare och annan som för de personkategorier som nämns i ⟦1 §⟧", [["1975:1385", "K15P1"]], ""),
    ("behandlas ansvaret för revisor. Eftersom ⟦2 §⟧ hänvisar till ⟦1 §⟧ samma lag", [["1987:667", "K13P2"], ["1987:667", "K13P1"]], ""),
    ("gentemot föreningsmedlem och annan som för de personkategorier som nämns i ⟦1 §⟧", [["1987:667", "K13P1"]], ""),
    ("med en hänvisning till ⟦41 b §⟧ i samma kapitel", [["2018:672", "K16P41b"]], ""),
    ("genomför delvis ⟦artikel 3.25⟧ i direktivet om företagens", [[CSRD, "3.25"]], ""),
    ("genomför delvis ⟦artikel 3.27⟧ i direktivet om företagens", [[CSRD, "3.27"]], ""),
    ("genomför delvis ⟦artikel 1.11⟧ i direktivet om företagens", [[CSRD, "1.11"]], ""),
    ("genomför delvis ⟦artikel 3.15⟧ i direktivet om företagens", [[CSRD, "3.15"]], ""),
    ("genomför delvis ⟦artikel 3.16⟧ i direktivet om företagens", [[CSRD, "3.16"]], ""),
    ("genomför delvis ⟦artiklarna 1.13⟧ och ⟦3.18⟧ i direktivet om företagens", [[CSRD, "1.13"], [CSRD, "3.18"]], ""),
    ("genomför delvis ⟦artikel 3.18⟧ i direktivet om företagens", [[CSRD, "3.18"]], ""),
    ("utifrån vissa kriterier (⟦artikel 91⟧)", [[CRD, "91"]], ""),
    ("innehav i ett kreditinstitut (⟦artiklarna 22–24⟧)", [[CRD, "22", "23", "24"]], ""),
    ("som räknas upp i nuvarande ⟦7 kap. 16 § första stycket 1–4 och 8⟧ och i förekommande", [["1987:617", "K7P16"]], ""),
    ("(se i det följande under ⟦2 och 3 §§⟧)", [["", "K15P2", "K15P3"]], ""),
    ("Paragrafen motsvarar närmast ⟦7 kap. 16 § tredje stycket⟧ och 5 kap. 17 §", [["1987:617", "K7P16"]], ""),
    ("Genom bestämmelsen genomförs ⟦artikel 12⟧ bankdirektivet", [["32001L0024", "12"]], ""),
    ("Enligt ⟦artikel 13.1⟧ försäkringsdirektivet skall ett tillstånd", [["32001L0017", "13.1"]], ""),
    ("Ändringen innebär att ⟦artikel 59.3 a⟧ i direktivet delvis genomförs", [["32015L0849", "59.3 a"]], ""),
    ("genomför delar av ⟦artiklarna 4⟧, ⟦5⟧, ⟦7⟧, ⟦9⟧, ⟦20⟧, ⟦24–26⟧ samt avsnitt A i bilagan till krishanteringsdirektivet",
     [[BRRD, "4"], [BRRD, "5"], [BRRD, "7"], [BRRD, "9"], [BRRD, "20"], [BRRD, "24", "25", "26"]], ""),
    ("som det hänvisas till i ⟦artikel 1 c⟧ och ⟦d⟧ i direktivet", [[BRRD, "1.1 c"], [BRRD, "1.1 d"]], ""),
    ("som avses i ⟦artikel 74.1⟧ i direktivet och deras åligganden", [[CRD, "74.1"]], ""),
    ("motsvarande beslut (se ⟦31 kap. 1 §⟧ i den nya aktiebolagslagen)", [["2005:551", "K31P1"]], ""),
    ("ändras till ⟦18 § tredje stycket⟧, vilket endast är en följdändring", [["", "K15P18"]], ""),
    ("en bestämmelse (⟦41 §⟧) som reglerar vilka beslut som får överklagas", [["2017:900", "P41"]], ""),
    ("som avses i ⟦artikel 8.3⟧ i SE-förordningen", [["32001R2157", "8.3"]], ""),
    ("som avses i ⟦artikel 8.3⟧ i SE- förordningen", [["32001R2157", "8.3"]], ""),
    ("Enligt ⟦artikel 28.1⟧ i den s.k. SCE-förordningen", [["32003R1435", "28.1"]], ""),
    ("för finansiell tillsyn (⟦artikel 6⟧). Bestämmelsen motsvaras", [[CRD, "6"]], ""),
    ("genomför delvis ⟦artiklarna 47.2a⟧, ⟦56 första stycket g⟧ och ⟦h⟧, ⟦58a.1–58a.3⟧, ⟦115.3⟧, ⟦116.1a⟧ och ⟦116.6⟧ i kapitaltäckningsdirektivet",
     [[CRD, "47.2a"], [CRD, "56 g"], [CRD, "56 h"], [CRD, "58a.1", "58a.2", "58a.3"], [CRD, "115.3"], [CRD, "116.1a"], [CRD, "116.6"]], ""),
    ("i lydelsen enligt ⟦artikel 4.2⟧ i ändringsdirektivet", [["32022L2556", "4.2"]], ""),
    ("värdepappersbolag som avses i ⟦1 kap. 2 § första stycket 7 c–g⟧ lagen (2014:968)", [["2014:968", "K1P2"]], ""),
    ("som utövar kontrollfunktioner, jfr ⟦artikel 92.2⟧.", [[CRD, "92.2"]], ""),
    ("riskprofil i enlighet med ⟦artikel 92.2⟧ (se ⟦artikel 94.2⟧)", [[CRD, "92.2"], [CRD, "94.2"]], ""),
    ("medling i enlighet med ⟦artiklarna 41.2⟧, ⟦43.5⟧, ⟦50.4⟧ och ⟦51.2⟧ i direktivet", [[CRD, "41.2"], [CRD, "43.5"], [CRD, "50.4"], [CRD, "51.2"]], ""),
    ("ska i stället ⟦artiklarna 152–159⟧ tillämpas", [[CRD, "152", "153", "154", "155", "156", "157", "158", "159"]], ""),
    ("endast har en motsvarighet i ⟦artikel 50⟧, som ska börja tillämpas", [[CRD, "50"]], ""),
    ("gränsöverskridande verksamhet (⟦artiklarna 50⟧ och ⟦51⟧)", [[CRD, "50"], [CRD, "51"]], ""),
    ("motsvaras av ⟦artikel 133a⟧ i 2006 års kreditinstitutsdirektiv", [[CRD_2006, "131a"]],
     "propositionen skriver artikel 133a, som inte finns; enligt jämförelsetabellen i direktiv 2013/36/EU motsvaras artikel 116 av artikel 131a"),
    ("Nuvarande ⟦1 a §⟧ får en ny beteckning, 1 b §", [["", "K15P1a@2014:982"]], ""),
    ("ersätter nuvarande ⟦1 b §⟧ som nu betecknas 1 c §", [["", "K15P1b@2014:982"]], ""),
    ("ersätter nuvarande ⟦1 c §⟧ som nu betecknas 1 d §", [["", "K15P1c@2014:982"]], ""),
    ("Genom ändringarna genomförs ⟦artikel 23.5⟧ i direktivet", [["32019L2162", "23.5"]], ""),
    ("andra administrativa åtgärder (⟦artiklarna 22.2 d⟧ och ⟦23⟧)", [["32019L2162", "22.2 d"], ["32019L2162", "23"]], ""),
    ("ansvariga för överträdelsen (⟦artikel 50.5⟧)", [["32022R2554", "50.5"]], ""),
    ("genomför delvis ⟦artiklarna 66.1 g–j⟧ och ⟦67.1 j⟧, ⟦r⟧ och ⟦u–ab⟧",
     [[CRD, *(f"66.1 {x}" for x in "ghij")], [CRD, "67.1 j"], [CRD, "67.1 r"], [CRD, *(f"67.1 {x}" for x in "u v w x y z aa ab".split())]], ""),
    ("som får fastställas (jfr ⟦9, 19 och 19 a §§⟧ och prop. 2015/16:26 s. 148 f.", [["2007:528", "K25P9", "K25P19", "K25P19a"]],
     "lagen och kapitlet framgår av prop. 2015/16:26 s. 148"),
    ("sanktionsföreläggande i ⟦15 kap. 9 a–9 d §§⟧ lagen om bank- och finansieringsrörelse (⟦17 § första stycket⟧ valutaväxlingslagen)",
     [["", "K15P9a", "K15P9b", "K15P9c", "K15P9d"], ["1996:1006", "P17"]], ""),
    ("som avses i ⟦1 kap. 1 § första stycket 2⟧ lagen resolution om företaget", [["2015:1016", "K1P1"]], ""),
    ("krishanteringsdirektivets definition i ⟦artikel 19.5 b⟧", [[BRRD, "19.5 b"]], ""),
    ("omfattas av resolution enligt ⟦lagen (2016:000) om resolution⟧", [["2015:1016", ""]], "propositionen skriver 2016:000"),
    ("i krishanteringsdirektivet ska enligt ⟦artikel 24⟧ fattas av ledningsorganet", [[BRRD, "24"]], ""),
    ("författningskommentaren till ⟦15 kap. 2 b §⟧ vad gäller överträdelsernas art", [["", "K15P2b"]], ""),
    ("meddelas enligt ⟦8 kap. 2 § första stycket 1⟧ regeringsformen", [["1974:152", "K8P2"]], ""),
    ("ska enligt UCITS-direktivet (⟦artikel 99d.4⟧)", [["32009L0065", "99d.4"]], ""),
    ("Hänvisningarna i ⟦17 kap. 11 § första stycket 2 och 3⟧ i den nya föreningslagen", [["2018:672", "K17P11"]], ""),
    ("förenklad avveckling (⟦18 kap. 1–7 §§⟧ i den lagen)", [["2018:672", *(f"K18P{x}" for x in range(1, 8))]], ""),
    ("motsvarar ⟦2 kap. 5 a § lagen (1998:1479)⟧ om kontoföring", [["förslag", "prop 2013/14:86#1998:1479 K2P5a"]], ""),
    ("Punkten 14 (⟦punkten 15⟧ i lagrådsremissen)", [["förslag", "remiss 2015/16:5#K16P1p15"]], ""),
    ("(jfr ⟦prop. 1997/98:186 s. 193 och 194⟧, prop.", [["Prop. 1997/98:166", 193, 194]], "propositionen skriver 1997/98:186, som inte har den sidan; paragraferna om fusion kommenteras i prop. 1997/98:166"),
    ("s. 215–217 och ⟦prop. 1997/98:186 s. 194⟧)", [["Prop. 1997/98:166", 194]], "propositionen skriver 1997/98:186, som inte har den sidan; paragraferna om fusion kommenteras i prop. 1997/98:166"),
    ("s. 215–217, ⟦prop. 1997/98:186 s. 194⟧, prop.", [["Prop. 1997/98:166", 194]], "propositionen skriver 1997/98:186, som inte har den sidan; paragraferna om fusion kommenteras i prop. 1997/98:166"),
    ("har ändrats (se prop. 2013/14:228, ⟦SFS 2014:982⟧)", [["", "K1P5@2014:982"]], ""),
    ("ändring av ⟦förordning (EU) nr 648/2012⟧5", [["32012R0648", ""]], ""),
    ("fungerande inre marknad (⟦skäl 3⟧ i ändringsdirektivet)", [["32022L2556", "s3"]], ""),
    ("som liksom övriga delar av ⟦kapitel 15 b⟧ är nya", [["", *(f"K15bP{n}@2015:1029" for n in range(1, 6))]], ""),
    ("kreditinstitut och värdepappersbolag (⟦8 kap. 5 och 8 §§⟧) i stället för", [["1995:1559", "K8P5", "K8P8"]], ""),
    ("riktmärkning av interna metoder (⟦artiklarna 77⟧ och ⟦78⟧)", [[CRD, "77"], [CRD, "78"]], ""),
    ("I ⟦2 §⟧ görs en ändring med anledning av att beteckningen", [["", "P2"]], ""),
    ("som har fattat beslutet (jfr ⟦31 och 33 §§⟧)", [["", "P31", "P33"]], ""),
]


# Texter ur propositionernas lagförslag, lästa mot riksdagens PDF.
PROPOSALS = {
    "SOU 1972:15#s. 123": [
        "SOU 1972:15 s. 123",
        "utdrag ur Grundlagberedningens kommentar till 1 kap. 7 § i förslaget till regeringsform, inte gällande rätt, hämtat från lagen.nu",
        "Ordet ”myndighet” begagnas i förslaget så att det inte omfattar riksdagen eller de kommunala beslutande församlingarna "
        "(landstingen och kommunfullmäktige) men väl övriga statliga och kommunala organ. Regeringen är således en myndighet. "
        "Även domstolarna betraktas som myndigheter i denna vidsträckta mening av ordet. Andra myndigheter än domstolarna "
        "betecknas förvaltningsmyndigheter. Ehuru regeringen förestår den statliga förvaltningen och själv i viss mån fullgör "
        "förvaltningsuppgifter, betecknas den i förslaget, närmast av tekniska skäl, inte som förvaltningsmyndighet. Även "
        "domstolarna fullgör i vissa hänseenden förvaltningsuppgifter.\nGrundlagberedningen avser inte att från begreppet "
        "myndighet utesluta sådana organ som utövar offentlig makt utan att formellt vara organiserade i offentligrättsliga "
        "former. Principiellt är varje organ som utövar offentlig makt en myndighet. Då det gäller att dra gränsen kring "
        "begreppet myndighet torde man kunna hämta ledning i begreppet ”myndighetsutövning”, som har blivit definierat i 3 § "
        "första stycket förvaltningslagen (1971:290) och motiven till denna föreskrift (prop. 1971:30 del 2 s. 331). Med "
        "myndighetsutövning menas i föreskriften ”utövning av befogenhet att för enskild bestämma om förmån, rättighet, "
        "skyldighet, disciplinär bestraffning eller annat jämförbart förhållande”. Innebörden av begreppet har också diskuterats "
        "i motiven till ett förslag till skadeståndslag som nyligen har lagts fram för riksdagen (prop. 1972:5 s. 311, 498, "
        "622).\nSom myndighet kan alltså enligt förslaget betraktas också organ med en formellt privaträttslig status men med "
        "uppgifter att i ett eller annat hänseende ombesörja myndighetsutövning i den angivna meningen. Ingenting hindrar att "
        "ett och samma organ i ett hänseende kan vara myndighet i denna mening och i övrigt ett privat organ. Det måste betonas "
        "att gränserna härvidlag är oklara.\nDen här angivna innebörden av begreppet myndighet är naturlig med tanke på att RF är "
        "en grundlag. En av grundlagens uppgifter är att ge grundläggande regler om formerna för utövning av statlig makt. Bleve "
        "det möjligt att anförtro utövningen av statlig makt åt organ som inte betraktades som myndigheter, så skulle de "
        "garantier och de kontrollmedel som grundlagen anvisar kunna förlora i räckvidd. Man kan här jämföra med tolkningen av "
        "begreppet myndighet i 2 kap. TF om allmänna handlingars offentlighet (se t. ex. RÅ 1968 nr 42).",
        "https://lagen.nu/sou/1972:15#sid126",
    ],
    "prop 2013/14:86#1998:1479 K2P5a": [
        "2 kap. 5 a § lagen (1998:1479) om kontoföring av finansiella instrument",
        "ny den 1 augusti 2014, text enligt prop. 2013/14:86 s. 114 som riksdagen antog utan ändring (bet. 2013/14:CU26)",
        "Skyldigheten enligt 8 kap. 46 a § aktiebolagslagen (2005:551) för styrelsen i ett publikt aktiebolag att årligen fastställa en skriftlig "
        "arbetsordning för sitt arbete gäller även för styrelsen i en central värdepappersförvarare som är ett privat aktiebolag. Detsamma gäller "
        "skyldigheten enligt 8 kap. 46 b § samma lag för styrelsen i ett publikt aktiebolag att i skriftliga instruktioner ange arbetsfördelningen "
        "mellan bolagsorganen.\nStyrelsens ordförande ska bevaka att styrelsen fullgör de uppgifter som anges i denna paragraf.",
        "https://data.riksdagen.se/dokument/H10386.pdf#page=114",
    ],
    "remiss 2015/16:5#K16P1p15": [
        "16 kap. 1 § 15 LBF enligt lagrådsremissen",
        "förslag i lagrådsremissen, inte gällande rätt · prop. 2015/16:5, bilaga 5, s. 1342",
        "Regeringen eller den myndighet som regeringen bestämmer får meddela föreskrifter om\n15. sådana avgifter som avses i 13 kap. 16 §.",
        "https://data.riksdagen.se/dokument/H3035.pdf#page=1342",
    ],
}


def given(build, flat, used, pages):
    """Träffarna ur GIVEN i en text. Mål utan författning är paragrafer i den egna lagen."""
    for place, targets, note in GIVEN:
        at = flat.find(re.sub("[⟦⟧]", "", place))
        if at < 0:
            continue
        used.add(place)
        parts = re.split("[⟦⟧]", place)
        for n, (act, *names) in enumerate(targets):
            start = at + sum(map(len, parts[: 2 * n + 1]))
            if not act:
                ids = names
            elif act == "förslag":
                ids = names
                build.external.update({x: list(PROPOSALS[x]) for x in names})
            elif act.startswith("Prop. "):
                ids = [pages.page(act, pages.files(act[6:]), x) for x in names]
            elif ":" in act:
                ids = [build.section(act, name, build.day) if name else build.act(act) for name in names]
            else:
                ids = [build.eu_target(act, name) for name in names]
            if not all(ids):
                raise ValueError(f"mål saknas: {place}")
            if note:
                for i, ident in enumerate(ids):
                    row = build.external[ident]
                    ids[i] = "not " + ident
                    build.external[ids[i]] = [row[0], f"{row[1]} · {note}", *row[2:]]
            yield start, parts[2 * n + 1], ids


def joined(text):
    """Texten utan avstavning vid radbyten, och varje teckens plats i originalet."""
    skip = set()
    for m in re.finditer(r"(?<=[a-zåäö])- (?!(?:och|eller|samt|respektive|till|resp)\b)(?=[a-zåäö])", text):
        skip.update((m.start(), m.start() + 1))
    for m in re.finditer("\xad ?", text):
        skip.update(range(m.start(), m.end()))
    places = [i for i in range(len(text)) if i not in skip]
    return "".join(text[i] for i in places), places + [len(text)]


def fingerprint(text):
    number = 2166136261
    raw = text.encode("utf-16-le")
    for i in range(0, len(raw), 2):
        number = (number ^ int.from_bytes(raw[i : i + 2], "little")) * 16777619 & 0xFFFFFFFF
    return f"{len(raw) // 2}-{number}"


def foreign(text, start, stop, comment):
    """Paragrafen hör till en annan författning eller ett annat kapitel än den egna texten."""
    if re.match(
        r"(?:[–-]\w+)?" + h.DETAIL + r"\s*(?:i\s+|enligt\s+)?(?:\d{4} års|den (?!lagen)|nämnda|(?:samma|det) (?:kapitlet|kapitel|förordning|direktiv)"
        r"|[a-zåäö]*(?:lag|lagen|balken|förordning|förordningen|direktivet)\b(?! \(2004:297| om bank- och f)|[A-ZÅÄÖ]\w*[A-ZÅÄÖ]\b)",
        text[stop:],
    ):
        return True
    before = re.split(r"(?<=[a-zåäö)])\.\s+(?=[A-ZÅÄÖ])", text[:start])[-1]
    sentence = before + re.split(r"\.\s+(?=[A-ZÅÄÖ])", text[start:])[0]
    return bool(
        comment and re.search(r"\bsamma lag\b", sentence)
        or re.search(r"lagen om [^(]*\([^()]*$", before)
        or re.search(r"^I [^,.]*lagen\b[^,.]*finns motsvarande", before)
    )


def bracketed(build, text, own, day):
    """Paragrafer inom parentes hör till den lag som samma mening nämner före parentesen."""
    for group in re.finditer(r"\(([^()]*§[^()]*)\)", text):
        inner = group[1]
        before = re.split(r"(?<=[a-zåäö)])\.\s+(?=[A-ZÅÄÖ])|\n", text[: group.start()])[-1]
        laws = [m for m in h.LAW.finditer(before) if m["sfs"] or m["bare"]]
        if not laws or h.LAW.search(inner) or h.EU.search(inner) or re.search("prop|avsnitt|SFS|se även", inner):
            continue
        sfs = laws[-1]["sfs"] or h.NAMED[laws[-1]["bare"]]
        law = sfs != own.sfs and build.law(sfs)
        if not law:
            continue
        hits = []
        for m in h.ATOM.finditer(inner):
            found = not m["kaps"] and h.spread(m["list"] or m["alone"], law.order, m["kap"])
            ids = [build.section(sfs, name, day) for name in found or []]
            if ids and all(ids):
                hits.append((group.start(1) + m.start(), m[0].rstrip(), ids))
        yield group.start(), group.end(), hits


def lone(build, text):
    """Artiklar i en mening som nämner en enda EU-akt: "genomför delar av artikel 27.2, delar av artikel 81.2 och … i direktivet"."""
    at = 0
    for sentence in re.split(r"(\.\s+(?=[A-ZÅÄÖ])|\n)", text):
        acts = [m for m in h.EU.finditer(sentence) if not m["back"]]
        others = h.EU.sub("", sentence)
        if len(acts) == 1 and not re.search(r"direktiv|förordning|stadga|fördrag", others):
            code = h.EU_NAMED[acts[0]["bare"]] if acts[0]["bare"] else eurattsakter.celex(acts[0]["kind"], acts[0]["a"], acts[0]["b"])
            for m in h.ART.finditer(sentence[: acts[0].start()]) if code else ():
                parts = [m["list"]] if re.search(r"\d\s*[-–]\s*\d", m["list"]) else re.findall(h.ART_ITEM, m["list"])
                if len(parts) == 1 and not re.search("[-–]", parts[0]):
                    ident = build.eu_target(code, parts[0])
                    if ident:
                        yield at + m.start(), m[0], [ident]
        at += len(sentence)


def wording(history, name, day, current):
    """SFS-utdraget med paragrafens lydelse den dagen, None om den saknas."""
    rows = sorted(
        (info["effective"], tuple(map(int, act.split(":"))), act)
        for act, info in history.get(name, {}).items()
        if info.get("effective") and info["effective"] <= day and not info.get("superseded")
    )
    while rows:
        begin, _, act = rows.pop()
        info = history[name][act]
        if info.get("extract"):
            return f"{name}@{act}"
        if info.get("from"):
            # Paragrafen har fått en ny beteckning. Den nuvarande texten används om den inte har ändrats sedan dess.
            later = [x for x in history[name].values() if (x.get("effective") or "") > begin]
            return name if name in current and not later else None
        if (info.get("repeal") or info.get("to")) and begin < day:
            return None
        # Rubrikändring, eller en paragraf som upphävs samma dag: den tidigare lydelsen gäller.
    return None


def squeeze(text):
    """Texten utan blanksteg, skiftläge och ändringsnummer, för jämförelse mellan lydelser."""
    return re.sub(r"[\s\W]", "", re.sub(r"(?:Lag|Förordning) \(\d{4}:\d+\)\.", "", text)).lower()


def note_wanted(build, path):
    """Lägg till de kapitel och dagar som behövs i filen som aldre_innehall.py läser."""
    known = {tuple(x) for x in json.loads(path.read_text("utf-8"))} if path.exists() else set()
    path.write_text(json.dumps(sorted(known | build.wanted)), "utf-8")


class Builder(h.Builder):
    """Hänvisningarna leder till lydelsen den dag då ändringen trädde i kraft (self.then)."""

    then = LONG
    ready = {}
    # Dagen då ändringen trädde i kraft. I propositionens skäl är self.then dagen före den.
    since = LONG

    # Lydelser före april 2018, jämförda med propositionerna, och paragrafer som infördes senare.
    quoted = json.loads((h.ROOT / "verktyg" / "propositionslydelser.json").read_text("utf-8"))

    # Kapitel och kapitelrubriker de dagar som förarbetena avser, se aldre_innehall.py.
    contents = json.loads((h.ROOT / "verktyg" / "aldre-innehall.json").read_text("utf-8"))
    wanted = set()

    def moment(self, day, reasons):
        """Skälen beskriver rätten före ändringen, kommentarerna den nya."""
        self.since = day
        self.then = str(date.fromisoformat(day) - timedelta(days=1)) if reasons else day

    def known(self, code, ref):
        """Bestämmelsen finns i någon utgåva av akten."""
        return bool(self.texts.card(code, ref)) or any(self.edition(code, x).card(code, ref) for x in [code, *eurattsakter.editions(code, self.cache)])

    def dates(self, code):
        """Utgåvorna som kan läsas, äldst först: den publicerade lydelsen och därefter konsolideringarna."""
        if code not in self.ready:
            self.ready[code] = [x for x in [code, *eurattsakter.editions(code, self.cache)] if eurattsakter.readable_edition(x, self.cache)]
        return self.ready[code]

    def at(self, code, day):
        """Utgåvan som gällde den dagen."""
        if self.place:
            name = eurattsakter.locked(self.place[0], code, *self.place[1:])
            if name:
                return name
        day = min(day, self.day).replace("-", "")
        return next((x for x in reversed(self.dates(code)) if x == code or x[-8:] <= day), code)

    def between(self, code, first, last):
        """Ett intervall omfattar de artiklar som fanns då."""
        if not self.dates(code):
            return self.texts.between(code, first, last)
        for name in dict.fromkeys((self.at(code, self.then), self.at(code, self.since))):
            units = self.edition(code, name).load(code)[1]
            if first.split(".")[0] in units and last.split(".")[0] in units:
                return self.edition(code, name).between(code, first, last)
        return self.texts.between(code, first, last)

    def eu_target(self, code, ref):
        """Bestämmelsen i den utgåva av akten som gällde self.then.

        Finns den inte där visas den första senare eller den sista tidigare lydelsen, med besked
        om det. Finns ledet inte i någon utgåva visas närmast överordnade punkt eller artikel.
        """
        whole = re.sub(r"^(\d+) ([a-z]{1,2})(?=$|\.)", r"\1\2", ref)
        if whole != ref and not self.known(code, ref) and self.known(code, whole):
            # "artikel 160 b" är en egen artikel och inte ett led i artikel 160.
            ref = whole
        ref = re.sub(r"^(\d+[a-z]?\.\d+)([a-z])$", lambda m: m[0] if self.known(code, m[0]) else f"{m[1]} {m[2]}", ref)
        names = self.dates(code)
        if not names:
            return super().eu_target(code, ref)
        then, since = self.at(code, self.then), self.at(code, self.since)
        place = names.index(then) if then in names else 0
        chosen = eurattsakter.meant(code, ref, self.then, self.place and self.place[1])
        order = [*([(chosen, "")] if chosen else []), (then, ""), (since, ""), *((x, "*") for x in names[place + 1 :]), *((x, "-") for x in names[:place][::-1])]
        part = ref
        while True:
            for name, sign in order:
                card = self.edition(code, name).card(code, part)
                if card:
                    return self.dated(code, part, name, sign, card)
            if not part or part.startswith("h|"):
                break
            shorter = (re.sub(r"(?: \w+ stycket)?(?: (?:led(?:en)? )?[a-z])?$", "", part), re.sub(r"\.\d+[a-z]?$", "", part))
            part = next((x for x in shorter if x != part), "")
            if not part:
                break
        self.missing.append(f"{code} {ref}")
        return None

    def dated(self, code, ref, name, sign, card):
        """Utdraget med uppgift om vilken lydelse som visas."""
        shown = self.texts.current(code)
        now = self.texts.card(code, ref)
        stamp = "" if name == code else "-".join((name[-8:-4], name[-4:-2], name[-2:]))
        if self.place and eurattsakter.locked(self.place[0], code, *self.place[1:]) == name:
            ident = f"{name}!#{ref}"
            state = ("lydelse " + stamp if stamp else "ursprunglig lydelse") + ", som lagen hänvisar till"
        elif sign:
            ident = f"{name}{sign}#{ref}"
            state = f"finns först i lydelsen {stamp}" if sign == "*" else "har utgått, sista lydelse " + (stamp or "enligt EUT")
        elif now and "".join(now[2].split()) == "".join(card[2].split()):
            if len(self.dates(code)) < 2 or name == shown:
                ident, state, card = f"{code}#{ref}", now[1], now
            else:
                ident, state, card = f"{code}=#{ref}", now[1] + ", samma lydelse då", now
        else:
            ident = f"{name}#{ref}"
            state = ("kommande lydelse " if stamp > self.day else "lydelse ") + stamp if stamp else "ursprunglig lydelse"
        self.external[ident] = [card[0], state, *card[2:]]
        return ident

    def section(self, sfs, name, day):
        ident = super().section(sfs, name, day)
        # En bestämmelse som är ny genom ändringen visas i sin första lydelse.
        quoted = next((x for x in self.quoted.get(sfs, {}).get(name, []) if self.then in x["days"]), None)
        old = self.older(sfs, name, self.then) or not quoted and self.older(sfs, name, self.since)
        gone = ident and re.fullmatch(r"Har upphävts genom \w+ \((\d{4}:\d+)\)\.", self.external[ident][2])
        ended = f", upphävd genom SFS {gone[1]}" if gone else ""
        if gone and not old:
            # Paragrafen upphörde den dagen. Den sista lydelsen visas.
            old = self.older(sfs, name, str(date.fromisoformat(self.then) - timedelta(days=1)))
        if old:
            begin, act, text, url, _ = old
            if ident and "".join(text.split()) == "".join(self.external[ident][2].split()):
                return ident
            label = self.external[ident][0] if ident else f"{h.number(name)} {self.name(sfs)}"
            dated = f"{sfs}@{act}#{name}"
            self.external[dated] = [label, (f"träder i kraft {begin}" if begin > self.day else f"lydelse från {begin}") + f" enligt SFS {act}{ended}", text, url]
            return dated
        plain = re.sub(r"\s*Lag \(\d{4}:\d+\)\.$", "", self.external[ident][2]) if ident else ""
        if quoted and "@" not in (ident or "") and "".join(quoted["text"].split()) != "".join(plain.split()):
            label = self.external[ident][0] if ident else f"{h.number(name)} {self.name(sfs)}"
            source = "ursprunglig lydelse" if quoted["sfs"] == sfs else f"lydelse enligt SFS {quoted['sfs']}"
            dated = f"{sfs}@{quoted['sfs']}#{name}"
            record = quoted["prop"] if quoted["prop"].startswith("bet. ") else "prop. " + quoted["prop"]
            shown = f"återgiven i {record}" if quoted["prop"] else "hämtad från lagen.nu"
            self.external[dated] = [label, f"{source}, {shown}{ended}", quoted["text"], quoted["url"]]
            return dated
        if not ident or "@" in ident:
            return ident
        row, law = self.external[ident], self.laws[sfs]
        acts = re.findall(r"(?:Lag|Förordning|Kungörelse) \((\d{4}:\d+)\)", row[2])
        added = self.quoted["nya"].get(sfs, {}).get(name)
        known = self.quoted["ikraft"].get(sfs, {})
        days = (known.get(f"{acts[-1]} {name}") or law.begins.get(acts[-1]) or known.get(acts[-1])) if acts else [""]
        moved = re.match(r"Ny beteckning genom lag \((\d{4}:\d+)\)", row[2])
        if moved:
            sign, note = "-", f"ny beteckning genom SFS {moved[1]}, den äldre lydelsen visas inte"
        elif gone and added and int(added[:4]) > int(self.then[:4]):
            sign, note = "*", f"infördes senare, genom SFS {added}"
        elif gone:
            sign, note = "-", f"upphävd genom SFS {gone[1]}, den äldre lydelsen visas inte"
        elif days and max(days) <= self.then or not days and int(acts[-1][:4]) <= int(self.then[:4]) - 5:
            sign, note = "=", "inte ändrad därefter"
        elif added and int(added[:4]) >= int(self.then[:4]):
            sign, note = "*", f"infördes senare, genom SFS {added}"
        elif min(days or [acts[-1]]) > (self.then if days else str(int(self.then[:4]) + 1)):
            sign, note = "+", f"ändrad därefter genom SFS {acts[-1]}"
        else:
            sign, note = ".", f"senast ändrad genom SFS {acts[-1]}"
        dated = f"{sfs}{sign}#{name}"
        state, cut, _ = row[1].partition(h.CUT_NOTE)
        self.external[dated] = [row[0], f"{state}, {note}{cut}", *row[2:]]
        return dated

    def content(self, sfs, chapter):
        """Kapitlet, eller lagens kapitelrubriker, den dagen enligt aldre-innehall.json."""
        self.wanted.add((sfs, chapter, self.then))
        self.wanted.add((sfs, chapter, self.since))
        rows = lambda day: next((x["kapitel"].get(chapter) for x in self.contents.get(sfs, []) if day in x["days"]), None)
        # Ett kapitel som är nytt genom ändringen visas i sin första lydelse.
        return (self.then, rows(self.then)) if rows(self.then) or not rows(self.since) else (self.since, rows(self.since))

    def chapter(self, sfs, chapter):
        chapter = chapter.replace(" ", "")
        ident = super().chapter(sfs, chapter)
        day, rows = self.content(sfs, chapter)
        if not rows:
            return ident
        title, text = rows
        now = self.external[ident] if ident else None
        same = now and squeeze(now[0].split(" · ")[0] + now[2]) == squeeze(title + text)
        if same:
            dated, row = f"{sfs}=#K{chapter}", [now[0], now[1] + ", samma innehåll då", *now[2:]]
        else:
            dated = f"{sfs}@{day}#K{chapter}"
            row = [f"{title} · {self.name(sfs)}", f"kapitlets innehåll den {day}, hämtat från lagen.nu", text, now[3] if now else f"https://lagen.nu/{sfs}"]
        self.external[dated] = row
        return dated

    def act(self, sfs):
        ident = super().act(sfs)
        if not ident:
            return ident
        now, law = self.external[ident], self.law(sfs)
        first = self.section(sfs, law.order[0], self.day)
        day, titles = self.content(sfs, "")
        text = "1 § " + self.external[first][2] if first else ""
        chapters = [rows[0] for rows in law.chapters.values()] if titles is None else titles
        if chapters:
            text += "\n\nKapitel\n" + "\n".join(chapters)
        text = text.strip()
        if squeeze(text) == squeeze(now[2]):
            note = "1 § och kapitelrubrikerna löd likadant då" if chapters else "1 § löd likadant då"
            dated, row = f"{sfs}=#", [now[0], f"{now[1]}, {note}", *now[2:]]
        else:
            state = re.sub(r"^lydelse t\.o\.m\. SFS [\d:]+, ", "", self.external[first][1]) if first else ""
            state = ", ".join(x for x in (state and "1 §: " + state, chapters and f"kapitelrubriker den {day}") if x)
            dated, row = f"{sfs}@{self.then}#", [now[0], state, text, now[3]]
        self.external[dated] = row
        return dated

    def line(self, text, row, own, day, context):
        """Ett intervall omfattar inte paragrafer och kapitel som infördes senare."""
        out = []
        for start, words, ids in super().line(text, row, own, day, context):
            later = lambda x: "*#" in x or re.fullmatch(r"\d+:\d+#K\w+", x) and "P" not in x and x[: x.index("#")] in self.contents
            then = [x for x in ids if not later(x)] if len(ids) > 1 and re.search(r"\d(?: ?[a-z])?\s*[-–]\s*\d", words) else ids
            out.append((start, words, then or ids))
        return out

    def older(self, sfs, name, day):
        """(från, SFS, text, länk, till) för paragrafens lydelse den dagen, ur de egna arkiven."""
        fit = [x for x in self.archive.get(sfs, {}).get(name, []) if x[0] <= day < x[4]]
        return max(fit) if fit else None


def passages(slug, archive, reasons):
    """(text, rad, dag, slag, proposition, nyckel) där slag är kommentar, lagtext eller skäl."""
    for name, acts in archive["history"].items():
        for act, info in acts.items():
            day = info.get("effective")
            if not day:
                continue
            if info.get("extract"):
                yield info["extract"], name, day, "lagtext", None, act
            for n, x in enumerate(info.get("comments") or []):
                where = f"{slug}/{name}/{act}/{n}"
                yield x["text"], name, day, "kommentar", x["prop"], where
                ref = reasons["refs"].get(where)
                for _, _, numbers in ref[1] if ref else []:
                    for number in numbers:
                        part = reasons["sections"].get(ref[0], {}).get(number)
                        if part and part.get("excerpt"):
                            yield part["excerpt"], name, day, "skäl", ref[0], None


def archives(tillsyn, sources):
    """{lag: {paragraf: [(från, SFS, text, länk, till)]}} för de lagar vars äldre lydelser finns i läsarna eller i SFS-tryck."""
    source = (tillsyn / "data.js").read_text("utf-8")
    data = json.JSONDecoder().raw_decode(source[source.index("{") :])[0]
    out = {"2014:968": {}, "2004:297": {}}
    for record in data["lawrecords"]:
        out["2014:968"][record["id"]] = [
            (x["from"], x["sfs"], x["text"], f"tillsynslagen-lasare/?lydelse={x['from']}#{x['id']}", x.get("until") or LONG)
            for x in record["versions"]
            if x.get("text")
        ]
    for name, acts in sources["lbf"]["history"].items():
        out["2004:297"][name] = [
            (x["effective"], act, joined(x["extract"])[0], "bankrattsportalen/lagar.html#lbf/" + name, LONG)
            for act, x in acts.items()
            if x.get("extract") and x.get("effective") and not x.get("superseded")
        ]
    printed = json.loads((h.ROOT / "verktyg" / "aldre-lydelser.json").read_text("utf-8"))
    for sfs, sections in printed.items():
        if sfs != "om":
            out[sfs] = {
                name: [(x["from"], x["sfs"], x["text"], x["url"], x["until"]) for x in rows]
                for name, rows in sections.items()
            }
    return out


def main():
    cli = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    cli.add_argument("--cache", type=Path, required=True)
    cli.add_argument("--day", default="2026-12-24")
    cli.add_argument("--tillsyn", type=Path, default=h.ROOT.parent / "tillsynslagen-lasare")
    cli.add_argument("--lista", action="store_true", help="skriv ut alla länkar för granskning")
    cli.add_argument("--behov", type=Path, help="samla kapitel och dagar till aldre_innehall.py")
    options = cli.parse_args()
    options.cache.mkdir(parents=True, exist_ok=True)
    data, sources = h.load()
    source = (h.ROOT / "lagar" / "overvaganden.js").read_text("utf-8")
    reasons = json.JSONDecoder().raw_decode(source[source.index("{") :])[0]
    build = Builder(options.cache, options.day, eurattsakter.Texts(options.cache, day=options.day))
    build.archive = archives(options.tillsyn, sources)
    # Sidor och avsnitt i propositioner läses med samma verktyg som i tillsynslagens läsare.
    sys.path.insert(0, str(options.tillsyn / "granskning"))
    import forarbetssidor

    pages = forarbetssidor.Sources(options.cache)
    pages.external = build.external
    # Avsnitt som läsaren redan återger visas med samma utdrag.
    for prop, parts in reasons["sections"].items():
        for number, x in parts.items():
            if x and x.get("excerpt"):
                build.external[f"avsnitt {prop}/{number}"] = [f"Prop. {prop} avsnitt {number} · {x['title']}", "utdrag", x["excerpt"], x["url"]]
    rows, days, seen, shown, used = {}, {}, set(), [], set()
    for slug, archive in sources.items():
        history = archive["history"]
        for acts in history.values():
            for info in acts.values():
                # Ändringar före ikraftträdandet gällde från samma dag som lagen.
                if info.get("effective") == "" and "ikraftträdande" in info.get("event", ""):
                    info["effective"] = min(x["effective"] for x in acts.values() if x.get("effective"))
        own = h.Law.__new__(h.Law)
        own.sfs = OWN[slug]
        chapter_of = {r["id"]: r["chapter"] for r in data[slug]["rows"]}
        # Upphävda paragrafer finns kvar i arkivet och behåller sin plats.
        own.order = list(dict.fromkeys(r["id"] for r in data[slug]["rows"] if not r["id"].startswith("T")))
        for name in history:
            # En upphävd paragraf som inte längre står i lagen läggs efter den som har närmast lägre bokstav.
            if name not in own.order and name[-1] > "a" and name[:-1] + chr(ord(name[-1]) - 1) in own.order:
                own.order.insert(own.order.index(name[:-1] + chr(ord(name[-1]) - 1)) + 1, name)
        own.chapters = {k[1:]: 1 for k in data[slug]["chapters"] if re.fullmatch(r"K\w+", k)}
        everything = list(passages(slug, archive, reasons))
        # Ett avsnitt ur en proposition som nämns vid flera ändringar avser rätten före den första.
        earliest = {}
        for text, _, day, kind, *_ in everything:
            if kind == "skäl":
                earliest[text] = min(day, earliest.get(text, day))
        for text, name, day, kind, prop, where in everything:
            mark = f"{slug}/{fingerprint(text)}"
            if kind == "skäl" and day != earliest[text]:
                continue
            if mark in rows:
                if days[mark] == (day, kind == "skäl"):
                    continue
                if kind != "lagtext":
                    print("SAMMA TEXT", slug, name, days[mark], day, kind, text[:80].replace("\n", " "))
                    continue
                # Samma lagtext gällde från flera dagar. Länkarna följer den dag som läsaren visar.
                mark += "@" + day
                if mark in rows:
                    continue
            days[mark] = day, kind == "skäl"
            names(slug, day)
            build.moment(day, kind == "skäl")
            # Lagtexten kan låsa en EU-akt till en viss lydelse. Förarbetena avser akten som den löd då.
            build.place = (own.sfs, f"{name}@{where}", day) if kind == "lagtext" else None
            links, context, named, at = [], {}, set(), 0
            for part in re.split(r"(\n+|(?<=:) +(?=– )|(?<=[,;a-zåäö]) (?=– ))" if ": – " in text else r"(\n+)", text):
                if not part.strip():
                    at += len(part)
                    continue
                flat, places = joined(part)
                flat = flat.replace("[", "(").replace("]", ")")
                place = {"id": name, "chapter": chapter_of.get(name) or (re.match(r"K\w+?(?=P)", name) or [""])[0], "text": flat}
                hits = build.line(flat, place, own, options.day, context)
                for low, high, better in bracketed(build, flat, own, options.day):
                    hits = [x for x in hits if not low < x[0] < high] + better
                if kind == "kommentar":
                    spans = [(x[0], x[0] + len(x[1])) for x in hits]
                    hits += [x for x in lone(build, flat) if not any(a < x[0] + len(x[1]) and x[0] < b for a, b in spans)]
                fixed = list(h.singles(build, flat, own))
                if prop:
                    # Avsnitt som läsaren själv öppnar i kommentaren behöver ingen länk till.
                    opened = {a for a, _, _ in reasons["refs"].get(where, [0, []])[1]}
                    fixed += [x for x in pages.links(flat, prop, set(), {}) if at + places[x[0]] not in opened]
                own_rows = list(given(build, flat, used, pages))
                fixed = [x for x in fixed if not any(a < x[0] + len(x[1]) and x[0] < a + len(p) for a, p, _ in own_rows)] + own_rows
                hits = [x for x in hits if not any(a < x[0] + len(x[1]) and x[0] < a + len(p) for a, p, _ in fixed)]
                hits += fixed
                sure = {a for a, _, _ in fixed}
                end = 0
                for start, phrase, ids in sorted(hits, key=lambda x: (x[0], -len(x[1]))):
                    stop = start + len(phrase)
                    if start < end:
                        continue
                    ids = list(dict.fromkeys(ids))
                    if any(re.fullmatch(r"(?:K\w+?)?P\w+(?:@.*)?", i) for i in ids):
                        # I propositionens skäl är det inte säkert vilken lag en ensam paragraf avser.
                        if start not in sure and (
                            kind == "skäl" or ids == [name] or foreign(flat, start, stop, kind == "kommentar")
                        ):
                            continue
                        dated = [
                            i if "@" in i else wording(history, i, build.then, own.order) or wording(history, i, day, own.order)
                            for i in ids
                        ]
                        if re.search(r"\d(?: ?[a-z])?\s*[-–]\s*\d", phrase) and dated[0] and dated[-1]:
                            # Paragrafer som inte fanns inom intervallet den dagen utelämnas.
                            dated = [i for i in dated if i]
                        ids = dated
                        if not all(ids):
                            continue
                    elif ids[0].endswith("#") and not re.search(r"\d", phrase):
                        # Ett kortnamn som återkommer länkas en gång per text.
                        if ids[0] in named:
                            continue
                        named.add(ids[0])
                    low, high = at + places[start], at + places[stop - 1] + 1
                    links.append([low, text[low:high], ids])
                    seen.update(ids)
                    end = stop
                at += len(part)
            rows[mark] = links
            shown.append((slug, name, day, kind, links))
    unused = [place for place, _, _ in GIVEN if place not in used]
    if unused:
        raise ValueError("oanvända rader i GIVEN: " + "; ".join(unused))
    for mark in [x for x in rows if "@" in x and rows[x] == rows[x.partition("@")[0]]]:
        del rows[mark]
    # Tecken utanför BMP förekommer inte, så positionerna är desamma i JavaScript.
    external = {k: v for k, v in sorted(build.external.items()) if k in seen}
    out = {"rader": {k: v for k, v in rows.items() if v}, "utdrag": external}
    (h.ROOT / "lagar" / "forarbeten.js").write_text(
        "window.bankrattForarbeten = " + json.dumps(out, ensure_ascii=False, separators=(",", ":")).replace('],"', '],\n"') + ";\n",
        encoding="utf-8",
    )
    if options.behov:
        note_wanted(build, options.behov)
    print(sum(map(len, rows.values())), "länkar i", len(out["rader"]), "texter,", len(external), "utdrag")
    print("\n".join(dict.fromkeys(build.missing + pages.missing)))
    if options.lista:
        for slug, name, day, kind, links in shown:
            for start, phrase, ids in links:
                print("LÄNK", slug, name, day, kind, start, repr(phrase), *ids[:4], len(ids))


if __name__ == "__main__":
    main()
