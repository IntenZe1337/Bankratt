# Föreskrifter och förvaltningslagen

Till [översikten](../README.md).

## Föreskrifter och förvaltningslagen · 2026-12-19

[Föreskrifter](../index.html#foreskrifter) visar Finansinspektionens kategori **Bank och kredit** med kontrollerade tillägg. Rättskällornas sökfält tar också ett exakt nummer som `FFFS 2014:1`. I listan söker du på nummer eller ord i rubriken. Välj mellan gällande, kommande, upphävda och alla poster samt mellan grund- och ändringsförfattningar.

Urval och status utgår från [FI:s register](https://www.fi.se/sv/regler/fis-forfattningssamling-fffs/sok-fffs/). Kategorin kan omfatta flera verksamhetsområden och utelämna andra regler som berör banker. Den omfattar även allmänna råd och två äldre BFFS-tryck. FI kan lista en ändringsförfattning som gällande trots att grundförfattningen är upphävd. När detta gäller en kopplad grundförfattning visas en upplysning på raden.

De sex tilläggen saknades i bankfiltret 2026-12-19 respektive 2026-12-23. Läsaren använder datumen i originaltrycken och växlar status vid sidladdning enligt svensk tid.

- [FFFS 2026:31, s. 21](https://www.fi.se/contentassets/a68a09ad9a074ede81a5483e6e759999/fs2631.pdf#page=21) upphäver 2016:29 från 2026-11-20.
- [FFFS 2026:38, s. 29](https://www.fi.se/contentassets/6d0e58a2a6d64a0d954c1ef50d96bb45/fs2638.pdf#page=29) ersätter 2008:25 från 2027-01-01. Se även övergångsreglerna.
- [FFFS 2026:36, s. 1](https://www.fi.se/contentassets/e4b9d24ad14243c69bebacc2e0dfeabd/fs2636.pdf#page=1) träder i kraft 2027-12-01. FI:s registerrad angav 2026-12-01 vid kontrollen.
- [FFFS 2026:9, s. 3](https://www.fi.se/contentassets/a9719ddce4c3406b8ee87d5abe5db244/fs2609.pdf#page=3) om tredjelandsfilialer i Sverige upphäver 2023:18 från 2027-01-11.
- [FFFS 2026:10, s. 3](https://www.fi.se/contentassets/83f6ac75c1174fd3a2708adaf1fd8405/fs2610.pdf#page=3) om krav för tredjelandsfilialer träder i kraft 2027-01-11.
- [FFFS 2026:11, s. 2](https://www.fi.se/contentassets/c319bf810af04dfe8502a085474434cf/fs2611.pdf#page=2) om svenska kreditinstituts filialer utanför EES träder i kraft 2027-01-11.

Registret är en daterad kopia. Kontrollera båda uttagen, de sex detaljsidorna och originaltryckens kontrollsummor med `python verktyg/foreskrifter.py --check`. Om ett tryck ändras måste ikraftträdandet, upphävandet och sidan granskas på nytt innan kontrollsumman ändras i `EXTRA`. Kör utan `--check` för att uppdatera, granska förändringarna och höj versionsnumret för `foreskrifter-data.js` i startsidan. Källsidor sparas utanför projektet. Med `--cache <katalog>` kan ett sparat uttag kontrolleras igen. Efter komplettering fanns 215 gällande, 5 kommande och 184 upphävda poster 2026-12-23.

[Förvaltningslagen (2017:900)](../lagar.html#fl) omfattar 49 paragrafer och övergångsbestämmelser i [riksdagens lydelse](https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/forvaltningslag-2017900_sfs-2017-900/) till och med SFS 2025:582. Sök exempelvis `25 § FL` eller `FL 25 § första stycket 2 p.`. Innehållet följer lagens åtta avsnitt. För jämförelse med tidigare lydelser av [2 §](../lagar.html#fl/P2) och [33 §](../lagar.html#fl/P33) finns **Historik och kommentar**. Grundvyn är daterad 2026-12-19. Äldre texter visas som utdrag ur SFS-trycken.

Det separata arkivet `lagar/fl.kallor.js` innehåller 51 författningskommentarer ur prop. 2016/17:180, 2018/19:162 och 2024/25:141. Kontrollera utdrag, sidnummer och kopplingar mot originalen vid en ny import. [Förarbetsförteckningen](../lagar.html#fl/forarbeten) länkar även till betänkanden och riksdagsskrivelser.
