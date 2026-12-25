# Bankrätt

> **Senaste version:** Ej taggad än.
> Versionshistorik: [CHANGELOG.md](CHANGELOG.md)

Portal för juridiskt arbete och lärande inom svensk och europeisk bankrätt: [intenze1337.github.io/bankrattsportalen](https://intenze1337.github.io/bankrattsportalen/)

[Rättskällor](https://intenze1337.github.io/bankrattsportalen/) · [Ämnesområden](https://intenze1337.github.io/bankrattsportalen/#amnesomraden) · [Läroböcker](https://intenze1337.github.io/bankrattsportalen/#larobocker) · [Lexikon](https://intenze1337.github.io/bankrattsportalen/#aktorer) · [FAQ](https://intenze1337.github.io/bankrattsportalen/#faq)

## Kodförråd

| Kodförråd | Innehåll |
|---|---|
| bankrattsportalen | Startsida, sökning, ämnesområden, lexikon, FAQ, FFFS-register, jämförelsevy, tre läroböcker om Åbanken samt lagläsaren för LBF, buffertlagen och förvaltningslagen |
| [tillsynslagen-lasare](https://github.com/IntenZe1337/tillsynslagen-lasare) | Lag (2014:968), historiska lydelser, förarbeten och parallelluppställningar |
| [crr-rts-lasare](https://github.com/IntenZe1337/crr-rts-lasare) | CRR, CRD, tekniska standarder, EBA:s och ECB:s texter om IRK samt läroboken om IRK |
| [oup-lasare](https://github.com/IntenZe1337/oup-lasare) | EBA:s riktlinjer om ÖUP och läroboken om ÖUP |

Portalen är statisk: HTML, CSS och JavaScript utan ramverk och byggsteg. Nya svenska lagar läggs i den gemensamma lagläsaren.

## Dokumentation

| Dokument | Läs det när du ska |
|---|---|
| [Tester, publicering och källbevakning](dokument/drift.md) | slå ihop och publicera en ändring eller utreda ett larm |
| [Innehåll och navigering](dokument/innehall.md) | ändra startsidan, en ämnesöversikt eller FAQ, eller se när en översikt senast kontrollerades |
| [Lagläsaren](dokument/lagar.md) | uppdatera LBF, buffertlagen eller förvaltningslagen eller lägga till en lag |
| [Föreskrifter och förvaltningslagen](dokument/foreskrifter.md) | uppdatera FFFS-registret eller förvaltningslagens arkiv |
| [Sökning och sökindex](dokument/sokindex.md) | prova uppslag, bygga om indexet eller åtgärda ett fel i testet |
| [Läroböcker](dokument/larobocker.md) | ändra de tre böckerna om Åbanken |

## Ändra och publicera

1. Gör ändringen i en egen gren. Höj versionsnumren på ändrade resurser i HTML-filerna och skriv i CHANGELOG.md om användaren märker ändringen.
2. Öppna en pull request och vänta på arbetsflödet Tester.
3. Slå ihop till main. Då testas och publiceras ändringen automatiskt. Faller ett test publiceras den inte.

## Kontroll vid ändringar

1. Kontrollera aktuella huvudgrenar och publicerade versioner. Bevara parallella ändringar.
2. Prova navigering mellan huvudvyer och ämnesöversikt, direktadresser, omladdning och bakåtknappen. Kontrollera enskilda läroboksavsnitt, båda EU-rättsakterna och en författningskommentar.
3. Prova uppslag på 2:3, 5:2, CRR 178, ÖUP 22 b, Kalibrering och 73. Det sista uppslaget ska ge två träffar. Kontrollera också P2R, P2G, CRR 92, CRD 104a, 2:1 c och ÖUP 37 samt att en direktlänk till riskvägning öppnar förklaringen. Prova även Tillstånd, Ägarprövning, 1a:8, CRD 27a och direktlänken till holdingföretag. Ett okänt lagrum ska inte föreslå en annan paragraf.
4. Kontrollera att markerade avsnitt saknar interaktiva element och att interna mål hör till Bankrätt eller någon av de tre modulerna. Kontrollera originalkällor och propositioner mot utgivaren.
5. Testa tangentbord, pekskärm, smal och bred skärm, ljust och mörkt läge. Kontrollera även att modulerna kan nås utan JavaScript.
6. Kontrollera efter publicering att jobbet **Publicera** är grönt och prova navigeringen på den publicerade sidan.
