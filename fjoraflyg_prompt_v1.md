# Fjøraflyg – byggeprompt (éin omgang)

## 0. Oppdrag og arbeidsmåte
Bygg og test eit komplett spel i éin samanhengande køyring. Ikkje spør oppfølgingsspørsmål og ikkje stopp for å rapportere framdrift eller be om godkjenning. Arbeidet er ferdig først når alle punkt i sjekklista (§10) er avkryssa. Hald sjekklista i arbeidsmappa (utanfor prosjektmappa) og kryss av etter kvart. Ved uklare krav: vel den enklaste løysinga og nemn valet til slutt (maks 5 linjer). Ikkje lim kode eller logger inn i samtalen.

## 1. Produkt og harde krav
- «Fjøraflyg»: side-skrollande jetpack-spel der spelaren flyg gjennom Sogndalsfjøra i Sogndal og passerer kjende stader. Installerbar PWA for Android (Chrome), fullt spelbar offline, hosta på GitHub Pages i undermappe (`https://BRUKAR.github.io/REPO/`).
- Vanilla HTML/CSS/JS med ES-modular og `canvas`. Ingen rammeverk, bibliotek, CDN, eksterne fonter eller nettverkskall. All grafikk teiknast i kode; ingen biletfiler utanom dei tre PWA-ikona.
- Eigne figurar, namn, grafikk og lyd. Ingenting frå Jetpack Joyride eller andre kommersielle spel.
- **Éin selfie som karakter.** Spelaren kan velje éin personleg selfie som ansiktet til karakteren sin. Det er den einaste bruken av personbilete i spelet. Alt anna (myntar, lagkameratar, hinder) er innebygd grafikk.
- Personvern (hardt krav): selfien ligg berre i IndexedDB på eininga. Aldri i repoet, i `app/` eller i Cache Storage, og aldri sendt ut av eininga.
- UI og replikkar på nynorsk. Landskap; portrett viser «Snu telefonen».
- **Maks 20 filer totalt** (tel alle, òg punktfiler og dokument). Mål: 19.

## 2. Filer
`app/` (13): `index.html`, `manifest.webmanifest`, `sw.js`, `.nojekyll`, `js/core.js`, `js/ord.js`, `js/render.js`, `js/store.js`, `js/audio.js`, `js/main.js`, `icons/icon-192.png`, `icons/icon-512.png`, `icons/icon-maskable-512.png`.
Utanfor `app/` (6): `package.json` (`{"type":"module"}`), `tests/unit.test.js`, `tests/e2e.mjs` (eigen statisk server med `node:http`), `README.md`, `HANDOVER.md`, `ORDLISTE.md` (generert frå `ord.js` med éi `node --input-type=module -e`-kommando, ikkje for hand, ingen skriptfil).
Berre utan kodekøyring: `tools/make-icons.html` (teiknar og lastar ned ikona; då 20 filer). Ingen andre filer. Testutdata, hash-cache og skjermbilete ligg i arbeidsmappa og blir ikkje pakka.

## 3. Kontrakt (felles for alle modular)
`core.js` er DOM-fri og testbar i Node. Ingen `Date`, `Math.random` eller DOM. Seeda mulberry32 i to straumar: `rngSpel` og `rngOrd` (replikkval). Sognaord av/på og replikkval må aldri påverke speltilstand eller `hash`. Selfien er ein ren teikneting i `render.js`; `core.js` veit ikkje om han.
- Eksport: `lag(frø, {rekord=0, sognaord=true})` → `state`; `step(state, {hald}, dt)` (muterer); `hash(state)`; `referat(state)` → `{tekst, minutt}`; konstantane under og `SONER`, `LAG`.
- `step` klamper dt til 1/30 s og køyrer faste substeg på 1/120 s, slik at same frø og same input gir same `hash` ved 30, 60 og 120 Hz.
- Tilstand (JSON-serialiserbar, pool med fast maks, ingen vekst): `t, x` (distanse i px), `fart, y, vy, uskadd, tropp, saftTid, myntar, meter, tilskodarar, rekord, ferdig, arsak, hinder[], mynt[], flaske, hendingar[], boble, sone`. Ingen DOM-referansar i tilstanden.
- `hendingar` blir tømt kvart `step`. Typar: `start`, `mynt`, `lag_blir_med`, `lag_fell_ut`, `nesten_treff` (innan 14 px, maks éin gong per hinder), `saft`, `stad{id}`, `soneskifte{sone}`, `meter{n}`, `publikum{n}`, `rekord`, `gameover{arsak}`. `boble` er `null` eller `{id, tekst, sikker, t}`.
- Konstantar (startverdiar; y peiker nedover): `VERD={b:1280,h:720}`, `R=26` (sprite), `HITR=20`, `TAK=60`, `GOLV=650`, `SPELAR_X=320`, `TYNGDE=1500`, `OPPDRIFT=2900` (akselerasjon = TYNGDE − OPPDRIFT medan `hald`), `MAKS_VY=560`, `LOOP_LENGD=40000`.
- `render.js`, `main.js`, `store.js` og `audio.js` les berre `state` og `hendingar`; dei endrar dei ikkje.

## 4. Spelreglar
- Fart 260 px/s, lineær auke til 560 px/s over 180 s, deretter konstant. Mjuk akselerasjon, `vy` klampa til ±`MAKS_VY`, `y` klampa mellom `TAK+R` og `GOLV−R`.
- **Generator med korridor.** Kvar gruppe har ein korridor med senter `cy` og høgd `hol` (280 px tidleg, lineært ned til 200 px ved maksfart). Resten av kolonnen fyllast med hinder: byggekran (frå taket), lysmast og flaggstong (frå golvet), måse (sirkel, sinusrørsle med amplitude ≤ 50 px som inngår i korridormarginen), høgspentline (tynn line mellom to master). Avstand mellom grupper ≥ fart × 1,1 s. Neste `cy` skal oppfylle |Δcy| ≤ 0,6 × `MAKS_VY` × (avstand / fart). Då finst alltid eit gjennomførbart hol.
- **Myntar er eple** (Sogn er fruktbygd): innebygd flat vektorgrafikk i raudt og grønt, 6–8 i bue, rad, bølgje eller sikksakk langs korridorsenteret mellom grupper.
- Kollisjon: sirkel (`HITR`) mot sirkel eller rektangel, hinder-hitbox 85 % av sprite.
- **Bli med på laget:** kvar 10. mynt gir +1 `tropp` (maks 5). Lagkameratane er innebygde, nøytrale supporterfigurar (rundt hovud, skjerf i fargar frå paletten) som flyg i formasjon bak spelaren. Treff når `uskadd` = 0: er `tropp` > 0, går han ned med 1, `uskadd` blir 1,5 s og `lag_fell_ut` kjem. Elles game over med `arsak` ∈ `maase | kran | mast | flaggstong | hogspent`.
- **Saft-turbo:** flaske maks éi per 40 s, plassert i korridoren. Gir `saftTid` = 6 s med dobbel myntverdi.
- **Publikumsrekord:** `meter` = floor(`x` / 40). `tilskodarar` = `meter` + 10 × myntar (20 under saft). Kalibrer myntdensiteten slik at autopilot-boten (§8), som tek alle myntar, når 7 025 etter 210 ± 20 s. Hendinga `publikum` kjem éin gong ved 3 013, 5 622, 6 000 og 7 025. `rekord` kjem første gongen `tilskodarar` passerer opsjonen `rekord`. `meter`-hendinga kjem ved 500, 1 000 og 2 000 m.
- **Referat:** `referat()` gir «Fjøraflyg 0–1 X» med X ∈ Måsane, Byggekrana, Lysmasta, Flaggstanga, Høgspentlina, og minutt = round(speletid i sekund × 0,75); over 90 vises «90+N».

## 5. Sogndalsfjøra: soner, stader og kunststil
Sløyfa er `LOOP_LENGD` px og har fem soner à 8 000 px (`sone` = floor((`x` mod `LOOP_LENGD`) / 8000)). `LAG` (parallakse; lagbreidd = faktor × `LOOP_LENGD`, sømlaus): himmel/fjell 0,10, fjellrygg 0,25, stadlag 0,60, forgrunn 1,00 (vatn, master). Stadene ligg på stadlaget i lagkoordinatar innanfor [sone × 4 800, (sone+1) × 4 800), minst 700 px frå kvarandre, og `stad`-hendinga kjem første gongen staden passerer skjermmidten. «Du flyg forbi: …» vises ved `stad`. Ingen logoar. Lov ikkje detaljar du ikkje er sikker på; bruk gjenkjenneleg form og farge.
1. **Fjøra og fjorden:** `fjord` (Sogndalsfjorden med snøtoppar), `dampskipskaien` (kai med liten kafé), `hofslund` (Hofslund Fjord Hotel, trebygg i sveitserstil frå 1912), `baardsen` (Gjest Baardsen-statuen, liten steinfigur), `smahus`.
2. **Sentrum:** `sentrumspark` (fontener), `krydder` (Kafé Krydder/Bondevikhuset, sveitserstil), `kommunehuset` (kvit mur, 1956), `kulturhuset` (kino), `meieriet` (gamalt meieribygg).
3. **Fosshaugane Campus:** `fosshaugane` (stadion med fire tribunar, skilt: Sognekrafttribuna, Lerumtribuna, Sparebanken Norge tribuna, AMFI-Sogningen tribuna; fyller seg i takt med `tilskodarar`), `staonopao` (banner «Stao no pao»), `sognahallen`.
4. **Sørsida:** `stedje` (Stedje kyrkje, kvit trekyrkje, 1867), `frukthagar` (grøn-raudt mønster), `haukasen` (Sogndal lufthamn, lite bygg og lite fly langt bak).
5. **Industri og kveld:** `lerum` (stilisert industribygg med skorstein, utan logo), `sentrumslys` (lysa tennast i skumringa).

**Kunststil (bindande, for å unngå generisk resultat):** flat vektor med 2–3 flate fargar per objekt, ingen konturar, himmelen er den einaste gradienten. Palett: fjordblå `#1E6FA8`, djupblå `#0B3C5D`, snøkvit `#F4F8FB`, oransje aksent `#FF8A1F`, fruktraud `#C8372D`, eng `#6FAE4B`, trekrem `#E8D9B0`, skumring `#3A2E5A`. Kvar stad maks ca. 25 linjer teikning via små hjelparar (rect, poly, sirkel). Pre-render kvart lag til offscreen-canvas éin gong. Dag går mot skumring gjennom sløyfa, med mjuke overgangar. Hinder har alltid sterkare kontrast og meir mettar farge enn bakgrunnen. Enkel animert vassflate. Spelar: rundt ansikt (selfie eller innebygd smilefigur) med jetpack og flamme som skalerer med skuben; selfien klippast til sirkel med tynn kvit kant.

## 6. Sognaord (replikkar)
`ord.js` er rein data. Kategoriar: `start`, `mynt`, `lag_blir_med`, `lag_fell_ut`, `nesten_treff`, `saft`, `meter`, `publikum`, `rekord`, `go_maase`, `go_kran`, `go_mast`, `go_flaggstong`, `go_hogspent`, `sone1`–`sone5`. Kvar replikk er `{id, tekst, sikker}` med `id` = `kategori:nr` (rekkjefølgja endrast ikkje). Minst 5 per kategori, minst 4 per sone, maks 42 teikn.
- Core vel replikk med `rngOrd` ved hendingar. Maks éi boble per 5 s (`gameover`, `rekord` og `publikum` 7 025 går alltid att). Ingen gjentaking innan dei siste 6 vala. Ingen replikkar når `sognaord` er av.
- **Tone:** saftig lokal humor og jamnaldrande kjeft. Milde kraftuttrykk er greitt. Ikkje grovt banning, ikkje seksuelt, ikkje nedsetjande om personar, grupper, nabobygder eller utsjånad. Aldri replikkar som siktar til selfien, utsjånaden eller namnet til spelaren.
- **Døme på tone:** «Måsen tok den. Som vanleg.» (go_maase), «Han gjekk heim til mor.» (lag_fell_ut), «Nok ein som vil vere med på laget.» (lag_blir_med), «Stao no pao!» (sone3).
- **Fakta du kan bruke (kjeldebelagde):** Sogndal-rekorden på Fosshaugane er 7 025 tilskodarar (1976 mot Start), opningskampen i 2006 hadde 3 013, kapasiteten er 5 622, og treningskampen mot Tottenham i 1977 hadde over 6 000. «Stao no pao» er slagordet til Sogndal Fotball. Ikkje legg til andre påstandar om stader, personar eller historie.
- **Dialekt:** Berre diftongering av gamalnorsk lang á er dokumentert (til dømes «baot» for båt). A-infinitiv («fara», «finna») kjem frå indre sognemål og kan brukast som forslag. Alt anna dialekt, og alle former du er usikker på, får `sikker:false` eller vanleg nynorsk. Ikkje finn opp dialektord. Har brukaren gitt eigne replikkar i meldinga (ei per linje, valfritt `kategori|tekst`), ta alle med som `sikker:true`.

## 7. UI, styring, selfie, lyd og PWA
- **Skjerm:** verd 1280×720 med letterboxing, `devicePixelRatio` (maks 2), resize/orientationchange, safe-area-insets, ingen sidescroll.
- **Styring:** pointer events; trykk og hald stig, slepp fell. Mus og mellomrom fungerer og. Éin aktiv peikar styrer, andre ignorerast. Trykk på UI-knapp startar ikkje jetpacken. `pointercancel`, tapt peikar, blur og `visibilitychange` stoppar jetpacken og pausar utan hopp ved gjenopptaking. CSS: `touch-action:none; user-select:none; overscroll-behavior:none`, ingen kontekstmeny. Trykkflater ≥ 48 px. `navigator.vibrate?.(30)` ved treff.
- **Testkrok:** `window.__fjoraflyg = {state(), steg(n, hald), sett(felt, verdi), selfie()}` berre med `?test=1`. `selfie()` gir `true` når ein selfie er lagra og brukt.
- **HUD:** «Tilskodarar» med tribunemålar mot 7 025, lagkameratar i formasjon bak spelaren (0,15 s forseinking per figur; ved tap blir siste figur kasta bak ut og spelaren blinkar), saft-tidslinje med raud saftdamp i flamma, boble øvst (`pointer-events:none`, aldri over spelar eller hinder).
- **Meny:** Start, Selfie, Lyd, Sognaord av/på, Ordboka, Installer app (berre når `beforeinstallprompt` har kome), Om (versjon). **Game over:** referat, éi replikk, `tilskodarar`, rekord, «Spel igjen» og «Meny». **Ordboka:** replikk-id blir låst opp første gongen ho vises; «n av N»; låste som «???», `sikker:false` med «?».
- **Selfie-panel (menyval «Selfie»):** rund førehandsvising (innebygd smilefigur når ingen selfie er lagra) og tre knappar: «Ta selfie» (`<input type="file" accept="image/*" capture="user">`, opnar frontkamera), «Vel frå galleriet» (`<input type="file" accept="image/*">` utan `capture`) og «Fjern selfie» (med stadfesting, berre når ein selfie finst). Etter eit val: senterklipp til kvadrat, 128×128, vis førehandsvising med «Bruk» og «Prøv på nytt». «Bruk» lagrar éin Blob i IndexedDB (ein ny selfie erstattar den gamle) og kallar `navigator.storage.persist()`. Selfien blir lasta ved oppstart og teikna som spelaren sitt ansikt. EXIF-rotasjon via `createImageBitmap(…, {imageOrientation:'from-image'})`. `revokeObjectURL` etter bruk. Vennleg melding utan krasj ved manglande IndexedDB, avbrote val, ugyldig fil eller fil over 15 MB. `store.js` eksporterer rein `senterklipp(b, h)`. localStorage-nøklar: `rekord`, `lyd`, `sognaord` (standard på), `ordbok`; korrupt lagring gir standardverdiar. Ingen opplasting, ingen analyse, ingen eksterne kall.
- **Lyd:** WebAudio generert i kode, starta etter første trykk, av/på lagra.
- **PWA:** `sw.js` med `CACHE_VERSION='fjoraflyg-v1'`, precache av alle app-filer (utan `sw.js` og `.nojekyll`), cache-first med nettverks-fallback, navigasjonsfallback til `./index.html`, `activate` slettar berre gamle `fjoraflyg-`-cachar, `skipWaiting` og `clients.claim`. Banneret «Ny versjon er klar – start på nytt» vises berre om det fanst ein kontrollør ved lasting og `controllerchange` skjer. Manifest: `start_url` og `scope` «./», `display` standalone, `orientation` landscape, `theme_color`, `background_color`, ikon med purpose «any» og «maskable». Alle stiar relative; registrer med `navigator.serviceWorker.register('./sw.js')`. Ikon: med kodekøyring, generer PNG (192, 512, maskable 512 med innhald innanfor 80 % trygg sone); motiv jetpack-flamme over fjordbølgje i fjordblått og oransje.
- **Kvalitet:** ingen konsollfeil, ingen globale variablar som kolliderer, ingen minnelekkasjar, ingen allokering per frame i heite løkker, kort kommentert kode.

## 8. Test (verdi per minutt)
**Startsjekk (éin gong):** rapporter node-versjon, om Playwright og Chromium finst, og om python finst. Installer ingenting. Manglar nettlesar: køyr berre unit og statisk, og skriv «e2e ikkje køyrt».

**Autopilot-bot (i testane):** PD-regulator som styrer mot neste korridorsenter og myntar.

**`tests/unit.test.js` (node:test):**
- **U1:** same frø og input gir same `hash` ved 30, 60 og 120 Hz; same `hash` med Sognaord av og på; pool uendra etter 10 000 steg; ingen NaN eller Infinity i 20 000 tilfeldige steg.
- **U2:** 1 000 frø oppfyller korridorinvariantane (min. `hol`, |Δcy|-grensa, avstand). Boten overlever 90 s ved maksfart på 300 frø og når 7 025 etter 210 ± 20 s.
- **U3:** kollisjonskantar; tropp (+1 per 10 myntar, maks 5, treff gir −1 og 1,5 s `uskadd`, utan tropp game over med rett `arsak`); saft (maks éi per 40 s, 6 s, ×2); poeng; `rekord`, `publikum` og `meter` éin gong kvar i rett rekkjefølgje.
- **U4:** tre rundar: alle soner og stader nådde, éi `stad`-hending per stad, `soneskifte` rett, lagbreidd er heiltal (sømlaus).
- **U5:** `ord.js` (alle kategoriar, minimumstal, unike id og tekst, ≤ 42 teikn, `sikker` boolsk, ingen ord frå ei forbodsliste i testen), deterministisk val, ingen repetisjon innan 6, maks éi boble per 5 s, ingen bobler når Sognaord er av, `referat()` inkl. «90+N».
- **U6:** `senterklipp` (brei, høg, kvadrat, ugyldig input); selfie-lagring (lagre, erstatt, fjern, ingenting lagra gir standardfigur) mot ein enkel IndexedDB-stubb; korrupt lagring gir standardverdiar.
- **U7 (statisk):** maks 20 filer og berre godkjende filnamn, `app/` har dei 13 filene, relative stiar, ingen eksterne URL-ar, ingen andre biletfiler enn dei tre ikona, precache-lista er lik filene i `app/`, manifest-felt, ikonstorleik (PNG-header), ingen namn eller termar frå Jetpack Joyride, versjon i Om = `CACHE_VERSION`, kamera-input har `capture="user"` og galleri-input har ikkje `capture`.

**`tests/e2e.mjs` (Playwright, berre om nettlesar finst):**
- **E1 spel og layout:** start, hald 3 s gir auka `x`, canvas ikkje einfarga; to fingrar gir ikkje dobbel kraft; UI-knapp startar ikkje jetpack; `pointercancel` stoppar; `visibilitychange` pausar; ingen sidescroll ved 892×412 og 640×300; 360×780 viser «Snu telefonen»; knappar ≥ 48 px.
- **E2 selfie:** generer ein PNG i sida med `canvas.toBlob` og last han opp med `setInputFiles` på galleri-inputen; førehandsvising vises; «Bruk» lagrar og `selfie()` gir `true`; ein ny selfie erstattar den gamle; reload bevarer selfien; «Fjern selfie» med stadfesting gir smilefigur; ei tekstfil gir vennleg melding utan krasj; Cache Storage inneheld ingen selfie og ingen andre filer enn precache-lista; ingen eksterne førespurnader.
- **E3 PWA:** opne med nett, vent på aktiv service worker, `context.setOffline(true)`, last på nytt og spel (inkl. selfie og rekord); ny `CACHE_VERSION` i temporær kopi slettar gamle `fjoraflyg-`-cachar, lèt framande stå og viser oppdateringsbanner. Null `pageerror` og `console.error` i alle E-testar. Frametid (p95 under drag) blir målt og rapportert, ikkje port.

**Éi sanity-mutasjon:** halver minimumshol i ein temporær kopi; U2 må feile. Rapporter resultatet.

**Portar og rekkjefølgje:** G1: `core.js` + `ord.js` + U1–U5 grøne. G2: `index.html`, `render.js`, `main.js`, `store.js`, `audio.js` + U6 + E1 og E2 grøne. G3: `sw.js`, manifest, ikon, README + U7 + E3 grøne. G4: pakke og pakketest. Gå vidare utan stopp når ein port er grøn.

## 9. Fart og token
1. Testutdata til fil i arbeidsmappa; les berre `tail -n 15` og feiltal. Les ikkje filer du nettopp skreiv; bruk `grep -n` og `wc -l`.
2. Truleg éin CPU: éin tung køyring om gongen. Kommandoar stoppar etter ca. 180 s; køyr lange testar med `nohup … &` og les resultatet med `sleep` (maks 170 s).
3. Etter kvar fil: `node --check` og berre den berørte testen. Full suite éin gong per port. Ny full køyring berre om kode er endra etter siste grøne. Fail fast: rett éi feilgruppe og køyr berre den testen med same frø.
4. Lagre sha256 av kjeldefilene saman med siste grøne resultat; uendra hash gir hopp over testen.
5. Faste frø og `step(dt)`. I e2e: `page.waitForFunction` og testkroken, aldri sleep. Éin nettlesar per E-fil; ny kontekst berre for offline-, oppdaterings- og selfie-testane.
6. Maks 3 nedskalerte skjermbilete til slutt (portrett, landskap i sone 3, selfie-panel), berre om nettlesar finst.
7. Ingen testar blir svekte eller fjerna for å få grønt; endringar og grunn står i `HANDOVER.md`. Søk etter tomme testar (`|| true`, `assert.ok(true)`).
8. Rapporter berre målte tal. Skil «køyrt og målt», «resonnert, ikkje køyrt» og «må testast på ekte eining».
9. Har du underagentar: bygg `core.js` + `ord.js` + unit-testar parallelt med UI-modulane (`render.js`, `main.js`, `store.js`, `audio.js`, `index.html`), basert på kontrakten i §3. Elles sekvensielt.

## 10. Sjekkliste og leveranse
- [ ] `core.js` og `ord.js` ferdige, U1–U5 grøne (G1)
- [ ] UI-modular ferdige, U6, E1 og E2 grøne (G2)
- [ ] `sw.js`, manifest, ikon og README ferdige, U7 og E3 grøne (G3)
- [ ] Sanity-mutasjonen blei fanga
- [ ] `ORDLISTE.md` generert frå `ord.js`
- [ ] `fjoraflyg.zip` (19 filer; 20 ved `tools/make-icons.html`) pakka ut i tom mappe, filtal kontrollert, U1–U7 grøne i utpakka kopi (G4)
- [ ] `HANDOVER.md` skriven

**README.md:** kort om spelet, deploy på GitHub Pages (offentleg repo; last opp *innhaldet* i `app/` inkl. `.nojekyll`; Settings → Pages → Deploy from a branch → main / root; opne URL i Chrome på Android; installer; test i flymodus), feilsøking for gamal cache (auk `CACHE_VERSION`), ei personvernnote («Selfien blir lagra berre på eininga og blir aldri lasta opp»), og at `ORDLISTE.md` bør lesast gjennom av ein lokalkjend før spelet blir delt.
**HANDOVER.md (maks 1 side):** kva som er bygd, målte testresultat (kommando, bestått, feila, tid), kalibreringstal frå boten (tid til 7 025, myntar per minutt), endra testar med grunn, kjende avgrensingar, kva som ikkje er køyrt, og ei avkryssingsliste på maks 8 punkt for ekte Android-eining (ca. 10 min): installeringsmelding, touch-kjensle, lyd etter første trykk, flymodus etter installasjon, rotasjon, appbyte og retur, «Ta selfie» opnar frontkamera og «Vel frå galleriet» fungerer, selfie etter omstart og i flymodus, oppdatering.
**Svaret i samtalen:** filliste, korte testtal og maks 5 linjer om val. Kan ikkje ZIP lagast: kvar fil i eigen kodeblokk med filnamn, komplett.
