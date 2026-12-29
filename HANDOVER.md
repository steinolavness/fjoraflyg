# HANDOVER – Fjøraflyg (fjoraflyg-v1)

**Bygd:** komplett PWA i `docs/` (13 filer): deterministisk kjerne (`core.js`, seeda mulberry32 `rngSpel`/`rngOrd`, faste substeg på 1/120 s), 135 replikkar i 19 kategoriar (`ord.js`), flat vektorgrafikk med 18 stader i 5 soner (`render.js`), selfie i IndexedDB (`store.js`), WebAudio-lyd (`audio.js`), UI/styring/PWA (`main.js`), service worker med precache og oppdateringsbanner. Ikona er genererte med Python/PIL.

## Målte testresultat (køyrt og målt i byggemiljøet)
| Kommando | Bestått | Feila | Tid |
|---|---|---|---|
| `node --test tests/unit.test.js` (U1–U7) | 7 | 0 | ca. 4,5 s |
| `node tests/e2e.mjs` (E1–E3, headless Chromium 149) | 3 | 0 | 22 s (E1 12,5 · E2 2,5 · E3 6,5) |
| Sanity-mutasjon: minimumshol halvert i temporær kopi, U2 | 0 | 1 | fanga: «hol 140 < min ved fart 260» |

- Miljø: Node 24.22.1, Python 3.12. Playwright finst ikkje som npm-pakke; e2e brukte `playwright-core` 1.57 frå Python-pakka via `PW_CORE` og Chromium via `CHROME_PATH`.
- Frametid p95 under drag: 16,8 ms (headless, programvarerendring – ikkje representativt for telefon).
- **Kalibrering (boten, frø 1–10):** 7 025 tilskodarar etter 207,9–213,3 s (snitt 210,4 s). 121 eple per minutt, fangstrate ≥ 98,8 %. `MYNT_RATE = 0,51` (del av glippene med epleri).
- Boten overlevde 90 s ved maksfart på 300 av 300 frø.

## Endra testar (ingen svekte)
- E3: oppdatering blir utløyst med `reload()` i staden for `registration.update()`, som hang i headless Chromium etter offline-veksling. Same krav blir kontrollerte: banner, gamal cache sletta, framand cache står.
- E1: «ingen hopp ved gjenopptaking» blir målt i sida (første steg ≤ 1/30 s). Første versjon målte via rundtur og var ustabil.
- U4: forventa 15 soneskifte (3 rundar + inngang til runde 4), ikkje 14. Feilen låg i mi første forventning. U1: inputmønsteret er justert til 0,5 s slik at det er likt ved 30/60/120 Hz.

## Kjende avgrensingar og val
- `rekord`-hendinga kjem berre når førre rekord > 0, slik at første spel ikkje får «ny rekord» etter første meter.
- Replikkar: eple 20 % sjanse, nesten-treff 50 %, maks éi boble per 5 s (gameover, rekord og 7 025 går alltid att). `publikum`-replikkane er generelle; fakta (3 013 / 5 622 / 6 000 / 7 025) står i eigen melding.
- Oppdateringsbanneret spør òg den aktive service workeren om versjon, fordi `controllerchange` kan kome før `main.js` lyttar.
- Stadene er stiliserte (form og farge). Detaljar er ikkje verifiserte mot bilete. 4 replikkar er merkte `sikker:false`.

## Ikkje køyrt (resonnert eller må testast på ekte eining)
Kamera-input med `capture="user"` (berre galleri via `setInputFiles`), EXIF-rotasjon, grensa på 15 MB i e2e (berre logikk), manglande IndexedDB i nettlesar (berre stubb i U6), lyd og vibrasjon, installering og `beforeinstallprompt`, ekte touch og ytelse på telefon.

## Sjekkliste for ekte Android-eining (ca. 10 min)
- [ ] Installeringsmelding eller «Installer app» kjem i Chrome, og appen startar frå heimeskjermen
- [ ] Touch: hald = stig, slepp = fall; to fingrar gir ikkje ekstra kraft; spelet føles responsivt
- [ ] Lyd startar etter første trykk; av/på blir hugsa
- [ ] Flymodus etter installasjon: appen opnar og kan spelast
- [ ] Rotasjon: portrett viser «Snu telefonen» og pausar; landskap held fram utan hopp
- [ ] Appbyte og retur pausar spelet
- [ ] «Ta selfie» opnar frontkamera; «Vel frå galleriet» fungerer; biletet står rett (EXIF)
- [ ] Selfien er der etter omstart og i flymodus; auk `CACHE_VERSION` + `VERSJON` → oppdateringsbanner
