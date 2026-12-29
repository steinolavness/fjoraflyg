# Fjøraflyg – byggeprompt frå scratch (éin omgang)

## 0. Oppdrag og arbeidsmåte
Bygg, test og pakk det komplette spelet «Fjøraflyg» i éi samanhengande køyring. Ikkje still oppfølgingsspørsmål, og ikkje stopp for å rapportere framdrift eller be om godkjenning. Arbeidet er ferdig når alle punkta i sjekklista (§11) er kryssa av. Hald sjekklista i ei arbeidsmappe utanfor prosjektmappa, og kryss av etter kvart. Er eit krav uklart, vel du den enklaste løysinga som held kontrakten, og nemner valet til slutt (maks 6 linjer). Ikkje lim kode eller loggar inn i samtalen.

**Avgjorde val**
- Målgruppa er ungdom og vaksne.
- Språket blandar tradisjonell og yngre sogndalsform (§6).
- Etappe 5 viser Sogndal Skisenter Hodlekve. Bruk berre fakta frå §5.
- Uttrykk blir berre tekne frå lista i §6.3.

**Startsjekk (éin gong)**
1. Rapporter Node-versjonen, og om Playwright, Chromium og Python finst. Installer ingenting.
2. Finst ikkje Playwright som npm-pakke, prøv `PW_CORE` (playwright-core frå Python-pakka, til dømes `…/site-packages/playwright/driver/package`) og `CHROME_PATH` (til dømes `/opt/pw-browsers/chromium-*/chrome-linux64/chrome`).
3. Manglar nettlesar heilt: køyr berre unit-testar og statisk kontroll, og skriv «e2e ikkje køyrt».

## 1. Produkt og harde krav
- «Fjøraflyg» er eit side-skrollande jetpack-spel gjennom Sogndal i seks etappar. Når etappe 6 er ferdig, startar ein ny og raskare runde.
- Spelet er ein installerbar PWA for Android (Chrome), fullt spelbar offline og hosta på GitHub Pages frå `main` / `/docs` (`https://BRUKAR.github.io/REPO/`).
- Bruk vanilla HTML/CSS/JS med ES-modular og `canvas`. Ingen rammeverk, bibliotek, CDN, eksterne fonter eller nettverkskall.
- All grafikk og lyd blir laga i kode. Dei tre PWA-ikona er dei einaste biletfilene.
- Alt innhald er eige. Ingen namn, figurar, hinder, grafikk eller lyd frå Jetpack Joyride eller andre kommersielle spel. Bruk berre generelle sjangerprinsipp.
- **Selfie:** Spelaren kan velje éin personleg selfie som ansiktet til figuren. Det er den einaste bruken av personbilete. Selfien ligg berre i IndexedDB og er aldri i repoet, i Cache Storage eller i nettverkstrafikken. Replikkar viser aldri til selfien, utsjånaden eller namnet til spelaren.
- **Styring:** Trykk og hald for å stige, slepp for å falle. Éin aktiv peikar gjeld. Spelet pausar ved `pointercancel`, `lostpointercapture`, `blur` og `visibilitychange`, og det kjem ikkje noko hopp etter pause. Mellomrom og mus fungerer òg. Escape og P pausar. Alle trykkflater er minst 48 px.
- Spelet går i landskapsmodus. I portrett viser det «Snu telefonen» og pausar.
- UI og replikkar er på nynorsk med sognamål (§6).
- **Maks 20 filer totalt**, punktfiler og dokument medrekna. Mål: nøyaktig 20.

## 2. Filer
`docs/` (14 filer):
- `index.html`, `manifest.webmanifest`, `sw.js`, `.nojekyll`
- `js/core.js`, `js/etappar.js`, `js/ord.js`, `js/render.js`, `js/store.js`, `js/audio.js`, `js/main.js`
- `icons/icon-192.png`, `icons/icon-512.png`, `icons/icon-maskable-512.png`

Utanfor `docs/` (6 filer):
- `package.json` (`{"type":"module"}`)
- `tests/unit.test.js`
- `tests/e2e.mjs`, med eigen statisk server bygd på `node:http`
- `README.md`, ein publikumsvenleg tekst om spelopplevinga (§10)
- `HANDOVER.md`
- `ORDLISTE.md`, generert frå `ord.js` med éin `node --input-type=module -e`-kommando, utan eiga skriptfil

Ikona blir laga med kode (til dømes Python/PIL eller node-canvas) i arbeidsmappa. Skriptet blir ikkje pakka. `etappar.js` inneheld berre reine data. Testutdata, skjermbilete og mellomfiler ligg i arbeidsmappa.

## 3. Kontrakt
`core.js` er fri for DOM, `Date` og `Math.random` og kan testast i Node. Speltilstanden er JSON-serialiserbar og har ingen DOM-referansar. `render.js`, `main.js`, `store.js` og `audio.js` les berre tilstand og hendingar. Einaste unntak er testkroken med `?test=1`.

**Eksport frå `core.js`**
- `lag(frø, {rekord=0, sognaord=true, oppdrag=null})` → tilstand
- `step(s, {hald}, dt)` (muterer tilstanden)
- `hash(s)`
- `referat(s)` → `{tekst, minutt}`
- `fartMaal(runde, etappe)`, `holVed(fart)`, `etappeVed(x)` og `farleg(o, t)`
- `_nyttMoenster(s, e?, i?)` og `_nyGruppe(s)` (for testar)
- konstantane under, samt `ETAPPAR`, `SAMLE`, `KRAFT`, `LAG`, `STADER`, `ETAPPE_START` og `FLOKK`

**Determinisme**
- Bruk seeda mulberry32 i to straumar: `rngSpel` og `rngOrd` (replikkval).
- `step` klampar dt til 1/30 og køyrer faste substeg på 1/120 s. Same frø og same input gir same `hash` ved 30, 60 og 120 Hz.
- Sognaord av eller på og replikkval påverkar aldri speltilstanden eller `hash`.
- Alle objekt ligg i pool med fast storleik. Det er ingen vekst og ingen allokering per frame i dei heite løkkene.

**Konstantar** (y peikar nedover)
- `VERD={b:1280,h:720}`, `R=26`, `HITR=20`, `TAK=60`, `GOLV=650`, `SPELAR_X=320`
- `TYNGDE=1500`, `OPPDRIFT=2900` (akselerasjonen er `TYNGDE−OPPDRIFT` medan spelaren held), `MAKS_VY=560`
- `LOOP_LENGD` er summen av etappelengdene. `MAKS_VY` kan aukast til 600 berre dersom boten krev det, og det skal grunngivast i HANDOVER.

**Tilstand**
- `t, x, fart, y, vy, uskadd, tropp, saftTid, myntar, poeng, meter, tilskodarar, rekord, ferdig, arsak`
- `runde, etappe (0–5), tInnEtappe, fase (oppvarming|hovud|pause)`
- `kombo (1–3), komboSerie, kraft (null|{type,tid}), skjold`
- `samla{type}, sett` (bitmaske over viste hindertypar)
- `hinder[], mynt[], rader[], varsel[], prosjektil[], kraftObj`
- `hendingar[], boble, oppdragFramdrift, oppdragFerdig, vlogg` (ringbuffer for varsel)

**Hendingar** (blir tømde kvart `step`)
- `start`, `etappe{n,runde}`, `fase{fase}`, `stad{id}`
- `samle{samle,verdi}`, `rekkje_full`, `kombo{n}`, `kombo_brot`
- `lag_blir_med`, `lag_fell_ut`, `nesten_treff` (innan 14 px, maks éin gong per hinder)
- `saft`, `kraft_start{kraft}`, `kraft_slutt{kraft}`, `skjold_brote`
- `varsel{varsel}`, `ny_hindertype{hinder}`, `oppdrag_ferdig{id}`
- `meter{n}`, `publikum{n}`, `rekord`, `gameover{arsak}`

`boble` er `null` eller `{id, tekst, sikker, kjelde, t}`.

## 4. Spelreglar
### 4.1 Etappar og tempo
- Sløyfa har seks etappar (§5). Kvar etappe er 11 000–13 000 px lang, med ein fast verdi per etappe i `etappar.js`.
- Måltempo: `fartMaal(r,e) = min(700, (260+50·e)·1,08^r)`. Farten glir over 2 s ved etappeskifte, slik at han aukar i trinn.
- Holet i korridoren: `holVed(f)` er 280 px ved 260 px/s og fell lineært til 200 px ved 560 px/s, med minimum 190 px.
- Fasar per etappe:
  - oppvarming: første 5 s, berre grunntypane kran, mast og måse
  - hovud: mønsternivået stig frå 2 til 5 gjennom etappa
  - pause: siste 4 s, ingen hinder og tett med samleobjekt
- Runde 2 får kveldsfilter og runde 3 og seinare nattfilter. Mønsternivået blir `min(5, nivå + runde)`.

### 4.2 Mønster og hinder
- Lag 10 handlaga mønster per etappe i `etappar.js`. Kvart mønster er ei liste av hindergrupper med nivå 1–5. Grupper blir skrivne som `topp/botn`, med `+prosjektil` og `#spesial:side`. Parametrar som cy, amplitude og fase blir varierte med `rngSpel`.
- **Korridorgaranti** for kvar gruppe:
  - hol ≥ `holVed(fart)`
  - avstand ≥ fart × 1,1 s
  - `|Δcy| ≤ 0,6·MAKS_VY·(avstand/fart)` og `≤ 0,35·MAKS_VY·(glipe/fart)`
- Kollisjon: sirkel (`HITR`) mot sirkel eller rektangel. Hinderet sin hitboks er 85 % av spriten.
- **Ny hindertype:** første gong ein type dukkar opp i eit spel, kjem han åleine, med 30 % ekstra hol (maks `GOLV−TAK−80`) og hendinga `ny_hindertype`. Tråkkemaskina treng golvplass. Korridoren skal trekkjast opp når Δcy-garantien tillèt det. Elles blir ho erstatta med `tre`, og intro-statusen følgjer med.
- **Varsel** kjem alltid minst 0,8 s før hinderet blir farleg. Logg `{type, tV, tF}` i `vlogg`.

| Type | Etappe | Åtferd | Varsel |
|---|---|---|---|
| kran | 1, 2, 6 | heng frå taket | – |
| maase | 1, 2 | sinusrørsle, amplitude ≤ 50 px | – |
| mast | 1, 3, 6 | står frå golvet | – |
| flaggstong | 2 | står frå golvet | – |
| skilt | 2 | pendel frå taket, maks ±25° | – |
| fontene | 2 | pulserande stråle, 1,2 s på / 1,2 s av | blinkar 0,8 s før |
| flomlys | 3 | horisontal stråle over heile skjermen, aktiv i 1,2 s | stipla line i 1,0 s |
| fotball | 3 | prosjektil mot høgda spelaren hadde ved varselet | merke i høgre kant i 1,0 s |
| maaseflokk | 4 | 5 måsar i tett V-form (±32 px) frå høgre | merke i 0,9 s |
| fly | 4 | lite fly som kryssar høgt oppe | ljos i 1,0 s |
| tkrok | 5 | trekkline med T-krokar | – |
| tre | 5 | bjørk eller gran frå golvet | – |
| traakkemaskin | 5 | køyrer på golvet mot spelaren | lys i 0,8 s |
| snoefokk | 5 | skubbar ±600 px/s² vertikalt, ikkje dødeleg, med synlege partiklar | – |
| hogspent | 6 | line mellom to master | – |
| damp | 6 | dampsøyle, 1,5 s på / 1,5 s av | blinkar 0,8 s før |

Typar utanfor eiga etappe kan brukast som fyllhinder i mønstra. Hovudtypane i tabellen skal alltid vere med i si etappe. Det må aldri vere to prosjektilvarsel samstundes.

**Treff:** Med skjold forsvinn skjoldet, spelaren får 1,5 s uskadd, og `skjold_brote` kjem. Med `tropp > 0` går `tropp` ned med 1, spelaren får 1,5 s uskadd, og `lag_fell_ut` kjem. Elles er spelet over, og `arsak` blir hindertypen. Kombo-serien går tilbake til 0 ved treff.

### 4.3 Samleobjekt, kombo og poeng
| Type | Verdi | Etappe |
|---|---|---|
| eple (raudt eller grønt) | 10 | alle, mest i 1 |
| plomme | 15 | 2 |
| skjerf | 20 | 3 |
| morell (sjeldan, vanskeleg boge) | 50 | 4 |
| kakao (kopp frå Dalalåven) | 25 | 5 |
| snoekrystall | 20 | 5 |
| lyspaere | 20 | 6 |

- Samleobjekta kjem i rekkjer på 6–8 i boge, rad, bølgje eller sikksakk langs korridorsenteret i glipa mellom grupper.
- **Tettleik:** I hovudfasen får `MYNT_RATE` (startverdi 0,05) av glipene ei rekkje. I pausefasen er tilsvarande del `PAUSE_RATE` (startverdi 0,2). Den første rekkja i kvar pausefase er alltid den minst samla typen i etappa, slik at alle sju typane blir synlege i eit gjennomspel.
- Når heile rekkja er teken, kjem `rekkje_full`, og rekkja sin verdi aukar med 50 %.
- **Kombo:** `kombo = min(3, 1 + floor(komboSerie/3))`. `komboSerie` tel heile rekkjer og går tilbake til 0 ved treff eller når ei rekkje blir passert utan at alt er teke. Då kjem `kombo_brot`.
- **Poeng:**
  - `poeng += verdi × kombo × (2 under saft eller supporterbuss)`
  - `meter = floor(x/40)`
  - `tilskodarar = meter + poeng`
- **Milepælar** (kvar kjem éin gong):
  - `publikum` ved 3 013, 5 622, 6 000 og 7 025
  - `meter` ved 500, 1 000, 2 000, 3 000 og 5 000
  - `rekord` første gong førre rekord (> 0) blir passert
- Kvart 10. samleobjekt gir +1 `tropp`, maks 5.
- **Kalibrering:** Autopiloten skal nå 7 025 etter 240 ± 25 s i snitt over frø 1–10, og kvart frø skal liggje innanfor ± 70 s. Juster berre `MYNT_RATE` og `PAUSE_RATE`, og dokumenter måleserien i HANDOVER.

### 4.4 Kraftobjekt
- Maks eitt tidsavgrensa kraftobjekt er aktivt om gongen. Det går minst 25 s mellom kvar gong eit kraftobjekt dukkar opp.
- Kraftobjekt ligg alltid i korridoren. Når spelaren tek eit, forsvinn hinder, prosjektil og varsel innan 600 px.

| Type | Etappe | Effekt | Tid |
|---|---|---|---|
| saft | alle | dobbel verdi | 6 s |
| regnjakke | alle | set `skjold = true` (varig til treff); tek ikkje kraftplassen | – |
| fruktkorg | 1, 2, 4 | magnet innan 220 px | 8 s |
| fjordbaot | 1, 2 | glir langs vassflata, hald = hopp, uskadeleg | 8 s |
| supporterbuss | 3 | uskadeleg, magnet og ×2 | 5 s |
| maonaskin | 5 | natteffekt, glir i skispor, uskadeleg | 6 s |

### 4.5 Referat
`referat()` gir «Fjøraflyg 0–1 X (min') – etappe E, runde R». Minuttet er `round(t×0,75)`, og over 90 minutt blir det skrive «90+N».

X per type: Måsane, Byggekrana, Lysmasta, Flaggstanga, Skiltet, Fontena, Flomlyset, Ballen, Måseflokken, Flyet, T-kroken, Treet, Tråkkemaskina, Høgspentlina og Dampen.

## 5. Etappar, stader og kunststil
**Lag og parallakse**
- Spelet har fire lag: himmel og fjell (0,10), fjellrygg (0,25), stadlag (0,60) og forgrunn (1,00). Lagbreiddene er heiltal.
- Himmel, fjell og fjellrygg blir førehandsrendra som fliser (2048 px) for gjeldande etappe. Neste etappe blir rendra **midt i etappa**, ikkje ved skiftet, for å unngå hakk. Andre lag blir frigjorde.
- Stader blir teikna som vektor kvar frame, med maks om lag 25 linjer teikning per stad.

**Stilreglar**
- Flat vektorgrafikk med 2–3 flate fargar per objekt og ingen konturar. Himmelen er einaste gradient.
- Hinder har alltid sterkare kontrast enn bakgrunnen.
- Stader ligg minst 700 px frå kvarandre i stadlaget, med namneskilt. `stad` kjem første gong ein stad passerer midten av skjermen.
- Ved etappeskifte blir bileta krysstona over 1,5 s, og eit banner viser «Etappe n: namn».
- Kvar etappe har sin eigen himmel, med tydeleg ulik toppfarge.

**Etappar** (topp- og botnfarge på himmelen)
1. **Fjøra** (morgon, `#7FB8DE`→`#F4D9B0`): fjord, Dampskipskaien, Hofslund, Baardsen-statuen og småhus
2. **Sentrum** (føremiddag, `#1E6FA8`→`#BFE3F2`): sentrumsparken, Krydder, kommunehuset, kulturhuset og meieriet
3. **Fosshaugane** (kampdag, `#3F8FD0`→`#F4F8FB`): fire tribunar som fyller seg etter tilskodarar, flomlysmaster, «Stao no pao»-banner og Sognahallen
4. **Sørsida** (ettermiddag, `#6E8FC4`→`#FF8A1F`): Stedje kyrkje, frukthagar og Haukåsen
5. **Hodlekve** (vinter, dag til skumring, `#9CC9E6`→`#F4F8FB`; skumringsfilteret aukar gjennom etappa). Bruk berre desse stadfesta fakta:
   - Rindabotn: parkering og heishus, med webkamera og snømålar
   - Holentrekket: T-krok-trekk på 1 200 m frå om lag 600 til 941 moh.
   - Neumantrekket og Hodlekvetrekket
   - Dalalåven: kafé
   - Slalombakkar: fem skitrekk og 14 nedfartar, vist som stiliserte bakkar med løypestikker
   - Langrennsstadion: om lag 10 km løyper og lysløype
   - Turløypa «E6» til Høgehaug (980 moh.): om lag 4 km kvar veg, forbi Ryssete ved tregrensa og vidare om Haugane eller Stilledalen
   - Kalvavatni: frose vatn som bakgrunn, utan namneskilt
   - Ingen logoar eller sponsornamn
6. **Industri og kveld** (`#3A2E5A`→`#FF8A1F`): Lerum (stilisert, utan logo) og sentrumslys som blir tende gradvis

**Palett**
- Basis: `#1E6FA8` fjordblå, `#0B3C5D` djupblå, `#F4F8FB` snøkvit, `#FF8A1F` oransje, `#C8372D` fruktraud, `#6FAE4B` eng, `#E8D9B0` trekrem, `#3A2E5A` skumring
- Tillegg: `#BFE3F2` isblå, `#1F4D3A` granmørk, `#8E1B2E` morellraud, `#FFD45A` gul, `#5B6670` grå

**Spelaren og laget**
- Spelaren har kropp, jetpack, skjerf og flamme i kosmetikkfargane, og ansiktet er selfien klipt i sirkel eller ein smilefigur.
- Når spelaren er uskadd, blinkar figuren. Skjold og uskadelege kraftobjekt viser ein halvgjennomsiktig sirkel.
- Lagkameratane er nøytrale supporterfigurar (rundt hovud og skjerf) som flyg i formasjon bak spelaren. Ein lagkamerat som fell ut, blir kasta bakover.

## 6. Språk: sognamål
### 6.1 Dokumenterte trekk
Bruk desse trekka systematisk:
1. Gamal lang á blir *ao*: baot, pao, stao, aor.
2. a-infinitiv: fara, finna, kasta. Bruk *flyga* berre med `sikker:false`.
3. -i i bunden form av sterke hokjønnsord og bunden fleirtal av inkjekjønnsord: bygdi, husi, soli, lufti.
4. -adn/-edn i bunden fleirtal: stoladn, bøkedn. Utvidingar som gutadn og måsadn får `sikker:false`.
5. *dl* for *ll*: kadla. *fadla* får `sikker:false`.
6. *dn* for *rn*: gjedne. *bjødn* får `sikker:false`.
7. Spørjeord: tradisjonelt *kest*, yngre *kelais*, *koffør* og *kefo*. Same replikk skal aldri blande kest og kelais.
8. Svake hokjønnsord i tradisjonell form: jentao.

Blanda om lag 50 % tradisjonell form, 30 % yngre form og 20 % vanleg nynorsk.

### 6.2 Format, kategoriar og tone
**Format:** Kvar replikk er `{id, tekst, sikker, kjelde, stad?}`.
- `id` er `kategori:nr`.
- `kjelde` er `trekk`, `uttrykk` eller `forslag`.
- `stad` er med når kjelda ikkje er Sogndal.
- Ein replikk er maks 42 teikn.

**Kategoriar** (minst 7 replikkar i kvar):
- `start`, `samle`, `lag_blir_med`, `lag_fell_ut`, `nesten_treff`, `saft`, `meter`, `publikum`, `rekord`
- `go_<type>` for kvar av dei 15 dødelege typane
- `etappe1`–`etappe6`, `kraft`, `kombo`, `kombo_brot`, `varsel`, `ny_hinder`, `oppdrag`, `rang`

**Val og bobler**
- Replikkane blir valde deterministisk med `rngOrd`, utan gjentaking innan dei siste 6.
- Det kjem maks éi boble per 5 s, men gameover, rekord, publikum 7025 og ny_hinder går alltid att. Når Sognaord er av, kjem det ingen bobler.

**Tone:** saftig lokal humor og jamnaldrande kjeft. Milde kraftuttrykk er greitt. Ikkje grov banning, ikkje seksuelt innhald, og ikkje nedsetjande om personar, grupper, nabobygder eller utsjånad. Lag ei forbodsliste i testen.

### 6.3 Dokumenterte uttrykk
Berre desse kan ha `kjelde:"uttrykk"`. Minst 15 av dei 21 skal brukast i replikkar, oppdragstekstar eller etappebanner. `ord.js` eksporterer `UTTRYKK` med `{nr, tekst, tyding, stad, kjelde, re}`.

| # | Uttrykk | Tyding | Stad | Kjelde |
|---|---|---|---|---|
| 1 | Stao no pao | slagordet til Sogndal Fotball | Sogndal | Sogndal Fotball |
| 2 | kest | kva | Sogndal | NRK, «Sognedialekta forsvinn» (2008) |
| 3 | kelais | korleis (yngre) | Sogndal | same |
| 4 | koffør | kvifor (yngre) | Sogndal | same |
| 5 | kefo | spørjeord (yngre), tydinga er ikkje stadfesta, `sikker:false` | Sogndal | same |
| 6 | baot | båt | Sogn | Wikipedia «Sognemål», Dialektbasen |
| 7 | pao | på | Sogn | same |
| 8 | jentao | jenta (tradisjonelt) | Sogndal | NRK 2008 |
| 9 | soli | sola (tradisjonelt) | Sogndal | NRK 2008 |
| 10 | bygdi / husi | bygda / husa | Sogndal | Dialektbasen for Sogndal (UiB) |
| 11 | stoladn / bøkedn | stolane / bøkene | Sogndal | same |
| 12 | kadla | kalla | Sogndal | same |
| 13 | gjedne | gjerne | Sogndal | same |
| 14 | finna / fara | finne / fare | Indre Sogn | SNL, «dialekter i Sogn og Fjordane» |
| 15 | maonaskinstur | skitur i måneskin | Sogndal | Sogndal Skisenter, «Fjellski» |
| 16 | «E6» | kallenamn på turløypa til Høgehaug | Sogndal | same |
| 17 | tjo-hei, hælane i taket og tennene i veggen | full fest | Hafslo, Luster | NRK Vestland (2013) |
| 18 | De tinga og me bringa | de bestiller, vi kjem med det | Hafslo, Luster | same |
| 19 | hi sio | den andre sida (av vatnet) | Hafslo, Luster | same |
| 20 | bjaongsa | gå skeivt og tungt | Vik | Vikjavev |
| 21 | spraong | sprang | Vik | same |

- Uttrykk 17–21 er frå nabobygder. Dei skal ha `stad` og må ikkje presenterast som sogndalsk.
- Ikkje lag andre «ordtak». Kreative blandingar som går ut over trekka i §6.1, får `kjelde:"forslag"`.
- Gjer eit faktisk nettsøk for å kontrollere fakta om Hodlekve og uttrykk 1–5, 8–9 og 15–16. Skriv i HANDOVER kva som er kontrollert, og kva som ikkje er det.

## 7. UI, meta-progresjon og lyd
### 7.1 Skjerm og HUD
- Scena er 1280×720 med letterboxing og safe area. Canvas blir skalert med `devicePixelRatio` avgrensa til 2. Det er ingen sidescroll ved 892×412 eller 640×300.
- HUD-en viser:
  - tilskodarar med tribunemålar mot 7 025
  - eit statusfelt med eigen bakgrunn: «Etappe n · runde r», kombo (×1/×2/×3), namnet på kraftobjektet og skjoldikon
  - ei tidslinje for kraftobjektet
  - pause- og lydknappar
- Varselmerke blir teikna i høgre kant på canvas. Bobla ligg øvst og dekkjer aldri spelaren eller hinder.
- Toast-meldingar kjem for stad, publikum, rekord, nytt hinder og fullført oppdrag. Etappebanneret syner i 2,5 s.

### 7.2 Oppdrag
- `etappar.js` har ein pool med minst 24 oppdrag, kvart med `{id, tekst, type, maal, stjerner (1–3), einTur, arg}`. Oppdragstekstane er på sognamål.
- Typar: `etappe`, `samle`, `rekkje`, `utantreff`, `kraft`, `kombo3`, `nesten` og `tilsk`.
- Tre oppdrag er aktive om gongen. Fullførte oppdrag blir bytte ut deterministisk med det neste ledige i poolen.
- Framdrift som ikkje gjeld éin tur, blir summert over turar.
- Oppdraga blir lagra i localStorage (`oppdrag`, `stjerner`). Korrupt lagring gir standardverdiar.
- `store.js` har reine funksjonar: `oppdragStd`, `lesOppdrag`, `lagreOppdrag`, `aktiveOppdrag`, `avsluttTur`, `rangFor`, `opneKosmetikk` og `lesKosmetikk`.

### 7.3 Rangar og kosmetikk
- Det finst 8 rangar etter talet på stjerner: Benkevarmar (0), Ballhentar (3), Supporter (7), Trommeslagar (12), Tribunesjef (18), Kaptein (26), Heimehelt (36) og Fjøralegende (50).
- Kvar rang låser opp eit skjerf, ein jetpackfarge eller ein flammefarge. Det er berre utsjånad.
- Menyen «Garderobe» viser fargeknappar per kategori. Låste knappar er deaktiverte. Valet blir lagra i `kosmetikk`, og låste val blir ignorerte.

### 7.4 Skjerm etter spelet
Skjermen viser referat, éin replikk, tilskodarar, rekord, etappe og runde spelaren nådde, oppdrag med framdrift (✔/○), nye oppdrag (`data-nytt`), rang og stjerner, og knappane «Spel igjen» og «Meny».

### 7.5 Meny, selfie, ordbok og PWA
- **Meny:** Start, Selfie, Lyd, Sognaord, Oppdrag, Garderobe, Ordboka, Installer app (ved `beforeinstallprompt`) og Om (med versjon).
- **Selfie:**
  - Spelaren kan velje kamera (`capture="user"`) eller galleri (utan capture).
  - EXIF-rotasjon blir handtert, biletet blir senterklipt til 128×128 PNG og vist i førehandsvisning.
  - Knappane er «Bruk», «Prøv på nytt» og «Fjern selfie» med stadfesting.
  - Ei fil som ikkje er eit bilete, eller som er over 15 MB, gir ei venleg melding.
- **Ordboka** viser opplåste replikkar med `?`, kjelde og stad.
- **PWA:**
  - `sw.js` precachar alle filene i `docs/` utanom `sw.js` og `.nojekyll`, med cache-first og offline-navigasjon.
  - Ved ny versjon blir gamle `fjoraflyg-`-cachar sletta, medan framande cachar blir ståande.
  - Oppdateringsbanneret syner når ein eldre kontrollør fanst.
  - Manifestet har `start_url` og `scope` lik `./`, `standalone`, `landscape` og ein maskerbar ikon.
- `VERSJON` (main) og `CACHE_VERSION` (sw) er `fjoraflyg-v2`.

### 7.6 Lyd
- All lyd blir generert med WebAudio etter første trykk. Av/på blir hugsa.
- Jetpacken har sus av filtrert støy.
- Kvar etappe har ein enkel musikkloop med tempo 100, 108, 116, 124, 132 og 140 BPM, planlagd med lookahead.
- Eigne lydar finst for samle, rekkje, kombo, kombo_brot, kraft start/slutt, skjold, varsel, etappeskifte, laget, nesten-treff, oppdrag, publikum/rekord og gameover.

## 8. Testkrok og autopilot
**Testkrok** (berre med `?test=1`, definert éin stad i `main.js`):
```
window.__fjoraflyg = { state(), steg(n, hald), sett(felt, verdi), selfie(), etappe(n), teljar(), varselLogg() }
```
- Når `state.auto` er sett, steg ikkje hovudløkka sjølv. Då styrer testen stega.
- `etappe(n)` hoppar til starten av etappe n i gjeldande runde. Funksjonen tømer pools, nullstiller generatoren og hoppar over stad-hendingar som ligg bak.
- `teljar()` gir talet på teikningar per hindertype, per samleobjekt og per `kraft:<type>`. Det blir talt i `render.js` berre med `?test=1`.
- `varselLogg()` gir `[{type, tVarsel, tFarleg}]` for heile turen, kopiert frå `vlogg`.
- Utan `?test=1` skal ingen av krokane finnast.

**Autopilot** (mellom `// BOT-START` og `// BOT-SLUTT` i `unit.test.js`; E-testane hentar same kode og injiserer han i sida):
- Boten styrer med bang-bang/PD og bremselengd mot neste korridorsenter, eller mot interpolert neste samleobjekt eller kraftobjekt når det ikkje er hinder like framfor.
- Han kompenserer for snøfokk.
- For varsel og prosjektil held han seg utanfor eit band rundt farehøgda: fotball 46, maaseflokk 72 og fly 50.
- **Unnvikingsside:** Er det meir enn 0,5 s til faren kjem, vel boten sida med mest plass i korridoren. Elles held han seg på sida han alt er på, og kryssar aldri banen.
- Prosjektil blir rekna som farlege til `p.x > px − 90`.
- Under fjordbaot hoppar boten berre når han ligg på vassflata.

## 9. Testar
### 9.1 `tests/unit.test.js` (node:test)
- **U1:**
  - same hash ved 30, 60 og 120 Hz
  - same hash med Sognaord av og på
  - poolane er uendra etter 10 000 steg
  - ingen NaN eller Infinity i 20 000 tilfeldige steg
- **U2:**
  - korridorinvariantane for 1 000 frø
  - boten overlever 90 s ved `fartMaal(3,5)` for 300 frø
  - kalibrering for frø 1–10: snitt 240 ± 25 og kvart frø ± 70 (skriv måletala i loggen)
- **U3:**
  - kollisjonskantar, tropp og skjold
  - kraftobjekt: maks eitt aktivt, minst 25 s mellom dei og rett varigheit
  - kombo og rekkje_full
  - poengformelen
  - rekord, publikum og meter éin gong kvar i rett rekkjefølgje
  - Testhjelparen som plasserer hinder, må setje `y0`, `a` og `gx`, slik at rørsla ikkje flyttar dei.
- **U4:**
  - tre rundar: alle etappar og stader blir nådde, med éi stad-hending per stad
  - etappe-hendingane kjem i rett rekkjefølgje
  - farten aukar i trinn
  - pausefasen er hinderfri
  - lagbreiddene er heiltal
- **U5:**
  - ord.js har alle kategoriar, minst 7 replikkar per kategori, unike id-ar og tekstar, og maks 42 teikn
  - `sikker` er boolsk, og `kjelde` er gyldig
  - forbodslista held
  - vala er deterministiske, utan gjentaking innan 6, med maks éi boble per 5 s og ingen bobler når Sognaord er av
  - `referat()` gir «90+N» og etappe
- **U6:**
  - senterklipp
  - selfie-lager mot ein IndexedDB-stubb: lagre, erstatte, ny instans og fjerne
  - korrupt lagring gir standardverdiar
  - migrering frå v1-format: rekord, lyd, sognaord og ordbok blir bevarte, og `mynt:` blir til `samle:`
- **U7 (statisk):**
  - maks 20 filer, berre godkjende filnamn, og `docs/` har dei 14 filene
  - relative stiar og ingen eksterne URL-ar i `docs/`
  - precache-lista er lik filene i `docs/`
  - manifestfelt og ikonstorleik (les PNG-hovudet)
  - ingen kommersielle namn
  - versjonen i Om er lik `CACHE_VERSION`
  - kamerainputen har `capture="user"`, galleriinputen har det ikkje
  - testkrokane er bundne til `?test=1`
  - core.js er rein (sjå bort frå kommentarar)
- **U8 (mønster):** For kvart mønster i kvar etappe, runde 0–3 og 100 frø:
  - korridorgarantien held
  - varsel kjem minst 0,8 s før
  - for 25 frø overlever boten mønsteret åleine
  - kvar hindertype får ein intro der han kjem åleine med ekstra hol
- **U9:** oppdrag: framdrift, fullføring, deterministisk utbyting, stjerner, rang, kosmetikk som blir låst opp, og lagring
- **U10:**
  - minst 60 % av replikkane har dialektmerke (`MERKE`-regex i ord.js)
  - ingen replikk blandar kest og kelais
  - minst 15 uttrykk er brukte
  - uttrykk 17–21 har `stad`
  - «båt» og «på» står ikkje i replikkar med `trekk` eller `uttrykk`

### 9.2 `tests/e2e.mjs` (Playwright, berre om nettlesar finst)
**Felles for alle E-testar**
- Eigen statisk server serverer ein kopi av `docs/` under `/fjoraflyg/`. Testane blir valde med argument, til dømes `node tests/e2e.mjs E5`.
- Null `pageerror`, `console.error` eller eksterne førespurnader. Overvakinga startar etter eventuell førebuing på ei biletside (som ber om `/favicon.ico`).
- Bruk `waitForFunction` og testkroken, aldri sleep. Ventetid blir målt med rAF i sida.
- Éin nettlesar per køyring, med ny kontekst per test.

**Testane**
- **E1 – spel og layout:**
  - Hald i 3 s gir auka x, og canvas er ikkje einfarga.
  - To peikarar gir ikkje dobbel kraft, og første peikar styrer.
  - Ein UI-knapp gir ikkje oppdrift.
  - `pointercancel` pausar, og første steg etter gjenopptaking er ≤ 1/30, målt i sida.
  - `visibilitychange` pausar.
  - Ingen sidescroll ved 892×412 og 640×300, knappar er minst 48 px, og 360×780 viser «Snu telefonen».
- **E2 – selfie:**
  - Lag ein PNG i sida, last han opp med `setInputFiles`, og kontroller pikselen i førehandsvisinga.
  - «Bruk» lagrar, og ein ny selfie erstattar den gamle (éin post, 128×128).
  - Selfien er der etter reload.
  - Fjerning gir smilefigur, og ei tekstfil gir ei venleg melding.
  - Cache Storage inneheld berre precache-filene.
- **E3 – PWA:**
  - Vent på aktiv service worker, lagra selfie og rekord.
  - Gå offline, last inn på nytt og spel.
  - Endre `CACHE_VERSION` i den temporære kopien og last inn på nytt med nett: banneret syner, gamle `fjoraflyg-`-cachar er sletta og framande blir ståande. Set versjonen tilbake etterpå.
- **E4 – etappeskifte og migrering:**
  - Etappe 1 → 5 via `etappe(n)`: banneret syner, og himmelpikselen endrar seg etter 1,7 s.
  - HUD for kraft, kombo og skjold.
  - Panela Oppdrag (3 oppdrag) og Garderobe (minst 10 fargeknappar).
  - Migrering: fyll localStorage og IndexedDB med v1-data på ei biletside under same origin, opne spelet og kontroller at alt er bevart.
- **E5 – fullt gjennomspel:**
  - Køyr autopiloten i sida med verkeleg rAF og **4 spelsteg per frame**, utan `etappe(n)`, inn i runde 2. Det tek om lag 60 s.
  - `sett('uskadd')` er berre lov om testen elles ikkje blir ferdig innan tidsgrensa, og det skal noterast i HANDOVER.
  - For kvar etappe:
    - hendinga og banneret kjem (for etappe 1 er det nok med banneret)
    - himmelpikselen etter 1,7 s ligg innanfor ±70 per kanal frå toppfargen
    - canvas har minst 12 fargar
    - skjermbilete
    - minst éin av hovudtypane i etappa er teikna
    - minst éin stad
  - For heile køyringa:
    - alle 16 hindertypar og alle 7 samleobjekt er teikna
    - alle varsel er ≥ 0,8 s, og varsel for fontene, flomlys, fotball, maaseflokk, fly, traakkemaskin og damp finst
- **E6 – mobil:**
  - Viewport 892×412, deviceScaleFactor 2.75, `isMobile` og `hasTouch`.
  - `touchscreen.tap` og CDP `Input.dispatchTouchEvent`: hald i 1,5 s gir stigning, og spelaren fell etter slepp.
  - To touchpunkt gir ikkje dobbel kraft.
  - Canvas er lik scene × 2.
  - Portrett gir «Snu telefonen» og pause, og etter retur går spelet vidare utan hopp.
- **E7 – meta-progresjon:**
  - Set `stjerner` til 2 og last opp ein selfie.
  - Autopiloten spelar til `oppdrag_ferdig` kjem, så blir spelet avslutta gjennom core.
  - Sluttskjermen viser minst 3 stjerner, rangen Ballhentar og eit nytt oppdrag. Lagringa er oppdatert.
  - I Garderobe: vel oransje jetpack, last inn på nytt, og kontroller at valet er lagra, markert og teikna (pikselen ved `(SPELAR_X−30, y−8)`).
  - Offline: alt er bevart, og etappe 5 kan spelast via `etappe(5)`.
- **E8 – minne og ytelse:**
  - Køyr autopiloten i 120 s speletid med 1 steg per frame.
  - Mål heapen med CDP `HeapProfiler.collectGarbage` og `Runtime.getHeapUsage` etter 20 s og 120 s. Testen feilar om heapen veks meir enn 15 MB.
  - Rapporter frametid p95 per etappe (berre etappar med minst 120 frames). Testen feilar om p95 er over 3 × medianen i same køyring.

### 9.3 Testmutasjonar
Køyr dei i temporære kopiar og rapporter resultatet:
1. Halver `holVed` → U2 eller U8 skal feile.
2. Set alle varseltider til 0 → U8 og E5 skal feile.

### 9.4 Portar og rekkjefølgje
- **G1:** `etappar.js`, `ord.js`, `core.js` og `store.js` med U1–U5 og U8–U10 grøne. Kalibrer her.
- **G2:** `index.html`, `render.js`, `main.js` og `audio.js` med U6, E1, E2, E4 og E6 grøne. Sjå skjermbilete av alle seks etappane som mosaikk, og rett visuelle feil.
- **G3:** `sw.js`, manifest, ikon og dokument med U7, E3, E5, E7, E8 og mutasjonane grøne.
- **G4:** Pakk `fjoraflyg-github.zip`, pakk ho ut i ei tom mappe, kontroller at det er 20 filer, og køyr U1–U10 i den utpakka kopien.

Gå vidare utan stopp når ein port er grøn.

## 10. Dokument
- **README.md** er for publikum og handlar om spelopplevinga:
  - korleis ein spelar
  - ein tur gjennom dei seks etappane (tabell)
  - samleobjekt, kombo, laget og kraftobjekt
  - jakta på 7 025 og referatet
  - oppdrag, rangar og garderobe
  - sognamålet og ordboka
  - selfie og personvern
  - installering på telefonen
  - kort om spelet og lisensen («fritt og ope»)
  - ein lenkeplasshaldar `https://BRUKAR.github.io/REPO/`
  - lite teknikk
- **HANDOVER.md** dekkjer:
  - arkitektur og kontrakt
  - kalibreringsmåling (alle 10 tider og snittet)
  - avvik og val
  - teststatus med tal
  - kva kjelder som er kontrollerte og når
  - opne punkt, til dømes gjennomlesing av ordlista ved ein lokalkjend
  - utviklarkommandoar (unit, e2e, `PW_CORE`, `CHROME_PATH`, `SKJERM_DIR`)
- **ORDLISTE.md** blir generert: uttrykkstabell og alle replikkar per kategori med id, tekst, sikker, kjelde og stad.

## 11. Fart, token og sjekkliste
**Arbeidsreglar**
1. Testutdata går til fil i arbeidsmappa. Les berre `tail -n 15` og talet på feil. Les ikkje filer du nettopp har skrive. Bruk `grep -n` og `wc -l`.
2. Køyr éi tung køyring om gongen. Kommandoar stoppar etter om lag 180 s. Køyr lange testar (U2, U8, E5, E8) med `nohup … &` og les resultatet etter `sleep` (maks 170 s).
3. Rett feil i koden eller i testhjelparane, aldri ved å svekkje testane. Endrar du ein toleranse, skal det grunngivast i HANDOVER.

**Sjekkliste**
- [ ] Startsjekk rapportert
- [ ] G1 grøn og kalibrering dokumentert
- [ ] G2 grøn og mosaikk av dei seks etappane kontrollert
- [ ] G3 grøn, inkludert E5 utan `uskadd`-juks og E8
- [ ] Testmutasjonar fanga
- [ ] Nettsøk etter kjelder gjort og dokumentert
- [ ] ORDLISTE.md generert
- [ ] README.md (publikum) og HANDOVER.md skrivne
- [ ] G4: zip, 20 filer, U1–U10 grøne i den utpakka kopien

**Sluttrapport** (kort):
- startsjekk
- resultat per port og per test
- kalibreringstal
- mutasjonar
- kjeldestatus
- val (maks 6 linjer)
- lenke til zip-fila
