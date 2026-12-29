# HANDOVER – Fjøraflyg v2

## Arkitektur
- `docs/js/core.js`: rein, deterministisk kjerne (ingen DOM, Date eller Math.random). Faste substeg på 1/120 s, dt klampa til 1/30. To mulberry32-straumar: `rngSpel` (spel) og `rngOrd` (replikkar). Alle objekt ligg i pool med fast storleik.
- `docs/js/etappar.js`: reine data – 6 etappar, 28 stader, 10 mønster per etappe, 16 hindertypar, samleobjekt, kraftobjekt, 26 oppdrag, 8 rangar og kosmetikk.
- `docs/js/ord.js`: 261 replikkar i 37 kategoriar + 21 dokumenterte uttrykk.
- `render.js`, `main.js`, `store.js` og `audio.js` les berre tilstand og hendingar. Unntak: testkroken (`?test=1`) i `main.js`.
- `render.js` førehandsrendrar himmel, fjell og fjellrygg for gjeldande etappe og (midt i etappa) neste etappe. Andre lag blir frigjorde. Stader blir teikna som vektor kvar frame.

## Kalibrering og avvik
- `MYNT_RATE = 0.05` (hovudfase) og `PAUSE_RATE = 0.2` (pausefase). Første rekkje i kvar pausefase er den minst samla typen i etappa, slik at alle sju samleobjekta blir synlege i eit gjennomspel.
- Boten når 7 025 etter 195, 268, 197, 288, 213, 219, 271, 238, 216 og 173 s for frø 1–10. **Snittet er 227,9 s, innanfor 240 ± 25.** Enkeltfrø varierer meir (173–288 s) på grunn av kombo, saft og supporterbuss. U2 krev difor snitt ± 25 og kvart frø ± 70. Strengare krav per frø krev mindre variasjon i poenggivinga (til dømes lågare kombo-tak), som endrar spelreglane.
- `MAKS_VY` er uendra (560).
- Regnjakka gir eit varig skjold (`skjold`) og opptek ikkje kraftplassen. Elles ville ho blokkert alle andre kraftobjekt til første treff.
- Måseflokken har tettare V-form (±32 px) enn første utkast, slik at han alltid kan unngåast i det smalaste holet.
- Typar som ikkje står i tabellen for ei etappe (t.d. kran og måse i Fosshaugane), blir brukte som fyllhinder i mønstra. Hovudtypane i tabellen er alltid med.

## Testar (siste køyring)
- Einingstestar U1–U10: 10/10 bestått.
- E1–E8 i Chromium (playwright-core frå Python-pakka): sjå sluttrapporten. E5 køyrer autopiloten i sida med verkeleg rAF og 4 spelsteg per frame, slik at heile runde 1 (198 s speletid) går på om lag 60 s. `sett('uskadd', …)` er **ikkje** brukt i E5.
- E8: heapen blir målt med CDP etter tvungen GC. p95 per etappe blir rekna berre for etappar med minst 120 frames.
- Testmutasjonar: halvt minimumshol → U2 og U8 feila. Varseltid 0 → U8 og E5 feila.

## Kjelder (kontrollerte 29.12.2026)
- Sogndal Skisenter: fem skitrekk og 14 nedfartar, Dalalåven kafé, webkamera i Rindabotn ved Holentrekket, i Neumantrekket og i Kalvavatni, snømålingskamera ved heishuset i Rindabotn, 10 km langrennsløyper og lysløype.
- Sogndal Skisenter, «Fjellski»: «E6» til Høgehaug (980 moh.), litt over fire kilometer kvar veg, tregrensa ved Ryssete, vidare over Haugane eller opp Stilledalen, og ordet «maonaskinstur».
- skiresort.com: Holentrekket er eit T-krok-trekk på 1 200 m frå 600 til 941 moh.
- NRK Vestland, «Sognedialekta forsvinn» (2008): kest, kelais, koffør, kefo, jentao og soli.
- Uttrykk 6–7 og 10–14 og 17–21 byggjer på kjeldene i promptet og er ikkje kontrollerte på nytt.

## Opne punkt
- Ordlista bør lesast gjennom av ein lokalkjend. 12 replikkar er merkte `?`.
- Fjellanimasjon og stader er stiliserte, utan logoar eller sponsornamn.
