# Bankrätt

[Öppna Bankrätt](https://intenze1337.github.io/finansmarknadsratt/)

## Struktur och navigering

Den 13 december 2026 fick portalen namnet Bankrätt. Webbadressen, modulernas adresser och den sparade temainställningen är oförändrade. Startsidan bygger vidare på den grafiska profilen Norden och har fyra områden.

- **Tillstånd** samlar regler om tillståndsplikt, tillstånd för svenska företag, ägarprövning och godkännande av holdingföretag.
- **Kapitaltäckning** har underavsnitten [IRK](https://intenze1337.github.io/crr-rts-lasare/#start) och [ÖUP](https://intenze1337.github.io/oup-lasare/). Båda har direktlänkar till läroboken.
- **Ingripanden och sanktioner** ger ingångar till lagen om bank- och finansieringsrörelse och tillsynslagen.
- **Förvaltningsrätt** ger ingångar till förvaltningslagen.

[Tillsynslagen](https://intenze1337.github.io/tillsynslagen-lasare/) är en gemensam rättskälla för flera områden. Sidhuvudet ger direktåtkomst till alla tre modulerna även på mobil. Modulerna ansvarar för innehåll och versioner. Portalen länkar till källorna utan att lagra kopior av lagtexterna.

Kapitel och paragrafer i lagen om bank- och finansieringsrörelse och förvaltningslagen öppnas i riksdagens statiska lagtext för att behålla läspositionen. Länkarna till hela lagar öppnar riksdagens vanliga dokumentvy.

## Sökning

Sökningen i portal.js omfattar genvägar, ämnen och 161 kontrollerade paragrafnummer i tillsynslagen. Lagens namn eller förkortning styr uppslag i andra lagar. Urvalet av genvägar behöver ses över vid lagändringar. Sökningen körs lokalt. Endast färgvalet sparas, under nyckeln fmr:v1:theme. Sidan har inga externa skript. Manrope levereras lokalt under licensen i OFL.txt.

## Kontroll vid ändringar

1. Kontrollera aktuella huvudgrenar och provöppna ändrade länkar i en ny webbläsarprofil.
2. Verifiera sidhuvudslänkarna, båda läroböckerna, förarbetsförteckningen och 5 kap. 2 § med författningskommentar. Testa också återgången till portalen.
3. Prova sökning på 5:2, 2:3, 15:1 LBF, 25 § FL, CRR 178, ÖUP 22 b och 73. Det sista uppslaget ska ge två träffar. Ett okänt lagrum ska inte föreslå en annan paragraf.
4. Kontrollera smal mobil och bred skärm, tangentbord, ljust och mörkt läge. Modulernas direktlänkar ska fungera även när JavaScript har stängts av.
5. Kontrollera att main och publiceringsgrenen gh-pages innehåller samma filer. Verifiera de publicerade filerna och följ upp de ändrade målen på GitHub Pages.
