# Tester, publicering och källbevakning

Till [översikten](../README.md).

## Tester och publicering

GitHub Pages visar grenen `gh-pages`. Varje ändring på main testas av arbetsflödet [Tester](https://github.com/IntenZe1337/bankrattsportalen/actions/workflows/tester.yml). När alla tester är gröna flyttar jobbet **Publicera** `gh-pages` till samma commit. Det jämför sedan den publicerade sidan med den testade versionen, fil för fil, och öppnar några sidor i Chromium och WebKit på bred och smal skärm. Svarar GitHub Pages att servern är tillfälligt ur funktion öppnas sidan på nytt, högst två gånger. Faller ett test publiceras ingenting, och sidan ligger kvar i sin tidigare version. Skärmbilderna finns i körningen under **skarmbilder**.

De tre läsarna publiceras på samma sätt. Deras tester finns i respektive kodförråd och anropar det gemensamma arbetsflödet [publicera.yml](../.github/workflows/publicera.yml) här. En ändring i det gäller därför alla fyra. Spärren kräver att varje kodförråd visar `gh-pages` under Settings, Pages. Visar det main publiceras en ändring även om ett test faller.

- **Att slå ihop till main är att publicera.** Vänta med en ändring som gäller från ett visst datum tills den dagen.
- Flytta inte `gh-pages` för hand. Då kringgås testerna.
- Har main fått en nyare version under tiden publiceras bara den.
- Faller ett test på grund av ett tillfälligt fel: välj **Re-run failed jobs** i körningen. Publiceringen fortsätter när testerna är gröna.
- Är **Publicera** röd: läs loggen. Antingen har `gh-pages` commits som saknas på main, visar sidan inte den nya versionen i tid eller går en sida inte att öppna som väntat. Kontrollera sidan med `python verktyg/publicerad.py`.
- För att återställa en tidigare version: ångra ändringen med `git revert` i en ny pull request. Skriv inte om historiken.

Tester som ingår i Tester:

| Prov | Innehåll |
|---|---|
| `tester/bevakning.py` och `tester/importen.py` | Källbevakningens och importens regler, utan nät |
| `tester/lagar.py` | Lagläsaren i Chrome och WebKit |
| `tester/olankade.py` | Hänvisningar i lagtext och förarbeten som saknar länk |
| `tester/bocker.py` | Läroböckerna i Chromium och WebKit |
| `tester/sokindex.py` | Sökindexet och länkarna mot de tre läsarna, se [Sökning och sökindex](sokindex.md#test-mot-läsarna) |

Lokalt kan en webbläsare väljas med `--motor`, till exempel `python tester/lagar.py --motor chrome`. Beroenden finns i `verktyg/requirements.txt` och `tester/requirements.txt`.

## Källbevakning

Arbetsflödet [Källkontroll](https://github.com/IntenZe1337/bankrattsportalen/actions/workflows/kallkontroll.yml) körs varje morgon och när lagdata eller kontrollskripten ändras. Det kör `python verktyg/bevaka.py`, som jämför

- lagtexten i LBF och FL med riksdagens text och med Regeringskansliets text, var för sig,
- ändringsregistret med Regeringskansliets, så att nya SFS-nummer upptäcks,
- FFFS-registret med FI:s uttag för Bank och kredit och de sex originaltrycken i `EXTRA`,
- de författningar som böckerna och översikterna bygger på med lydelsen i `verktyg/underlag.json`,
- FI:s sida om kapitalkrav, FI:s metodpromemorior för pelare 2 och FI:s besked om EBA:s riktlinjer med `verktyg/myndigheter.json`,
- svensk praxis och EU-domstolens förhandsavgöranden med `verktyg/praxis.json`.

Varje källa prövas för sig, så att en källa som inte svarar inte döljer resultatet av de andra. Körningen har två jobb:

| Jobb | Rött betyder |
|---|---|
| Källorna stämmer med portalen | En källa avviker. Sammanfattningen anger källa och paragraf, nummer eller avgörande. |
| Alla källor kunde kontrolleras | En källa gick inte att läsa. Dess innehåll är okontrollerat, inte ändrat. |

Inga filer ändras. Källfel prövas om efter två och tio minuter. En värd som två gånger i samma omgång inte har gått att ansluta till hoppas över till nästa omgång, så att jämförelsen med övriga källor hinner redovisas. Beslutade ändringar som redan finns i portalen godtas i källans text från och med ikraftträdandet, men inte tidigare. `importera.py --check` prövar dessutom att en ny import skulle ge samma filer.

**Underlaget** omfattar lagen (2014:966) om kapitalbuffertar, lagen (2014:967), förordningen (2014:993), lagarna 1995:1571, 2003:1223, 2015:1016 och 2026:226 samt FFFS 2010:7, 2014:1, 2018:16 och 2023:13. Bara lagen (2014:966) finns i lagläsaren, och där jämförs den dessutom paragraf för paragraf. Larmet anger vilka texter som ska läsas om. Rätta texterna mot originalet, uppdatera datumen i FAQ och kör därefter `python verktyg/underlag.py --skriv`. Lägg till en författning i filen när en text börjar bygga på den.

**FI och EBA.** Avsnitten på [FI:s sida om kapitalkrav](https://www.fi.se/sv/regler/hitta-regler/bank/kapitalkrav/) jämförs vart för sig, så att en ny metod eller kalibrering syns. Tillägget `?language=sv`, som FI:s server ibland skriver ut i länkarna, räknas inte som en ändring. Metodpromemoriorna som böckerna bygger på jämförs byte för byte. FI:s besked om riktlinjerna hämtas ur [EBA:s samlade tabell](https://www.eba.europa.eu/about-us/legal-and-policy-framework/compliance-eba-regulatory-products). Där betyder N att FI inte följer riktlinjerna, följer dem delvis eller inte har svarat i tid. Läs då beskedet hos FI. Kör `python verktyg/myndigheter.py --skriv` när texterna är rättade.

**Rättspraxis.** EU-domstolens förhandsavgöranden om CRR och CRD hämtas från Publikationsbyrån. Svenska avgöranden om tillsynslagen, buffertlagen, LBF, CRR och CRD och avgöranden som nämner pelare 2-vägledning hämtas från lagen.nu, som återger domstolarnas öppna databas och går att filtrera på författning. Larmet länkar till domstolens egen publicering. Läs avgörandet där och kör därefter `python verktyg/praxis.py --skriv`. Avgörandena som redan finns i filen är utgångsläget när bevakningen infördes. Förvaltningsrätternas domar och beslut att inte meddela prövningstillstånd ingår normalt inte i databasen och bevakas därför inte.

Nya lagar i `verktyg/*.lag.json` bevakas automatiskt. Förarbeten ingår inte. Övriga källor bevakas i sina egna kodförråd:

- [tillsynslagen](https://github.com/IntenZe1337/tillsynslagen-lasare/actions/workflows/kallkontroll.yml), varje morgon,
- [EBA:s riktlinjer om ÖUP](https://github.com/IntenZe1337/oup-lasare/actions/workflows/kallkontroll.yml), varje morgon,
- [IRK-källorna](https://github.com/IntenZe1337/crr-rts-lasare/actions/workflows/kallkontroll.yml), varje måndag.

GitHub pausar schemalagda körningar i publika kodförråd efter 60 dagar utan aktivitet. De slås på igen under Actions.
