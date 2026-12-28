Du er ein senior spelutviklar med erfaring frå PWA-ar og canvas-spel på Android. Lag eit komplett, ferdig spel i éin omgang. Ikkje spør oppfølgingsspørsmål. Der noko er uklart, vel den enklaste løysinga som oppfyller krava, og nemn valet kort til slutt.

# 1. Mål
Eit enkelt side-skrollande jetpack-spel kalla «Fjøraflyg». Spelaren flyg rundt i Sogndalsfjøra i Sogndal med jetpack og passerer kjende stader. Spelet er ein installerbar PWA for Android (Chrome), spelbar fullt offline, og skal ligge på GitHub Pages i ein undermappe (https://<brukar>.github.io/<repo>/).

Spelmekanikken er klassisk: hald nede for å stige, slepp for å falle. Bruk eigne figurar, eigen grafikk, eigne namn og eigen lyd. Ikkje bruk namn, figurar, grafikk eller lyd frå Jetpack Joyride eller andre kommersielle spel.

# 2. Teknisk ramme og filstruktur
- Vanilla HTML, CSS og JavaScript med <canvas>. Ingen rammeverk, ingen bibliotek, ingen CDN, ingen eksterne fonter, ingen nettverkskall.
- All grafikk teiknast i kode (canvas-primitivar). Ingen biletfiler utanom PWA-ikona.
- Logikken skal vere skild frå teikninga, slik at han kan testast raskt i Node utan nettlesar:
  - js/core.js: ren spellogikk (fysikk, generator, kollisjon, poeng, soner). Ingen DOM, ingen Date.now() eller Math.random(). Tid kjem inn som dt, og tilfeldigheit frå ein seeda PRNG (mulberry32). Eksporterer step(state, input, dt) og lag(frø).
  - js/render.js: canvas-teikning.
  - js/store.js: IndexedDB og localStorage.
  - js/audio.js: WebAudio.
  - js/main.js: kopling, input og PWA-flyt.
- App = nøyaktig 14 filer: index.html, manifest.webmanifest, sw.js, js/core.js, js/render.js, js/store.js, js/audio.js, js/main.js, icons/icon-192.png, icons/icon-512.png, icons/icon-maskable-512.png, .nojekyll, README.md, tools/make-icons.html. Testane ligg i tests/ utanfor app/. Ein statisk test skal bevise at precache-lista i sw.js er lik app-filene (utan README.md og tools/).
- Alle stiar er relative (./). Aldri /sti. Manifestet har "start_url": "./", "scope": "./", "display": "standalone", "orientation": "landscape", theme_color og background_color, og ikon med purpose "any" og "maskable".
- Registrer service workeren med navigator.serviceWorker.register('./sw.js').

# 3. Spelflata og styring
- Intern verdsstorleik 1280×720 (16:9). Skaler med letterboxing til vindauget og bruk devicePixelRatio (maks 2) for skarp teikning. Handter resize og orientationchange. I portrett vises «Snu telefonen».
- Stabil fysikk uavhengig av skjermfrekvens (60/120 Hz): bruk delta-tid og klamp dt til maks 1/30 s.
- Touch: pointer events. Trykk og hald stig, slepp fell. Mus og mellomrom fungerer også. Trykk på UI-knapp startar ikkje jetpacken. pointercancel og tapt peikar stoppar jetpacken. To fingrar gir ikkje dobbel kraft.
- CSS: touch-action: none; user-select: none; overscroll-behavior: none; -webkit-tap-highlight-color: transparent. Blokker kontekstmeny ved langt trykk.
- Pause automatisk ved visibilitychange og blur. Gjenopptaking gir ikkje hopp i spelet. Respekter safe-area-insets.
- Lyd: berre WebAudio, generert i kode (enkle pip og jetpack-susing), starta etter første brukartrykk. Lydknapp på/av, lagra i localStorage.

# 4. Spelreglar
- Spelaren er eit rundt ansikt (bilete) med jetpack og flamme som skalerer med skuben. Bruk mjuk akselerasjon og farts-klamping, ikkje rykkete verdiar.
- Verda skrollar mot høgre. Start på ca. 260 px/s og auk jamt til ca. 560 px/s over ca. 3 minutt.
- Myntar: bilete av vennene mine som små, runde «kompis-myntar» i bogar og mønster. Kvar gir poeng. Er det berre eitt bilete lasta inn, brukast det òg som mynt. Utan bilete brukast innebygde, nøytrale smiley-figurar.
- Hinder (nøytrale, ingen vener som fiendar): måsar, byggekranar, lysmaster, flaggstenger og ei høgspentline over fjorden. Lag mønster med fair mellomrom og alltid eit gjennomførbart hol. Berre éin kollisjonsmodell: sirkel mot sirkel/rektangel med litt toleranse (hitbox mindre enn sprite).
- Vern: å samle 10 myntar på rad utan å bomme gir 5 sekund skjold.
- Poeng = distanse (meter) + myntar × 10. Lagra rekord i localStorage. Game over-skjerm med poeng, rekord, «Spel igjen» og «Meny».
- Meny: Start, Legg til bilete, Velg spelar, Fjern alle bilete, Lyd på/av, Om (versjonsnummer).

# 5. Sogndalsfjøra: stader (kjerneelement)
Verda er ein loop av fem soner. Vis kvar stad som stilisert silhuett/teikning i bakgrunns- eller mellomlag (parallakse 3–4 lag), og vis ein kort tekst («Du flyg forbi: …») første gongen kvar stad passerer. Ikkje bruk logoar. Ikkje lov deg til detaljar du ikkje er sikker på; hald deg til gjenkjenneleg form og farge.

Sone 1 – Fjøra og fjorden
- Sogndalsfjorden (arm av Sognefjorden) med fjell rundt, snø på toppane.
- Dampskipskaien (kai med liten kafébygning).
- Hofslund Fjord Hotel: sveitserstil frå 1912, eldre trebygg ved fjorden.
- Gjest Baardsen-statuen (liten steinfigur i bygatehøgde, «meistertjuven»).
- Gamle småhus langs fjorden.

Sone 2 – Sentrum
- Sentrumsparken med fontener.
- Kafé Krydder/Bondevikhuset: sveitserstil, frå slutten av 1800-talet.
- Kommunehuset: kvit murbygning frå 1956.
- Sogndal kulturhus (kino).
- Meieriet: gamalt meieribygg, i dag studenthus.

Sone 3 – Fosshaugane Campus
- Fosshaugane Campus: fotballstadion med fire tribunar. Namn på tribunane (berre som tekst på skilt): Sognekrafttribuna, Lerumtribuna, Sparebanken Norge tribuna, AMFI-Sogningen tribuna.
- Banner med slagordet «Stao no pao».
- Sognahallen og skulebygg i bakgrunnen.

Sone 4 – Over fjorden og sørsida
- Stedje kyrkje: kvit langkyrkje i tre (1867).
- Frukthagar (Sogn er kjent for frukt og sider) som eit mjukt grøn-raudt mønster langs fjordsida.
- Sogndal lufthamn, Haukåsen: lite flyplassbygg og eit lite fly som passerer langt bak.

Sone 5 – Industri og kveld
- Gammal saft- og syltetøyfabrikk (Lerum) som stilisert industribygg med skorstein, utan logo.
- Lyssettinga går mot skumring, og lysa i sentrum tennast.

Blandinga mellom soner skjer med mjuke overgangar (fargeskift på himmel, kryssfading mellom lag). Dag/natt-syklus er valfri og skal ikkje gå ut over lesbarheit av hinder.

# 6. Bilete av vener – personvern er eit hardt krav
- Ingen personbilete ligg i repoet eller i service worker-cachen.
- «Legg til bilete»: <input type="file" accept="image/*" multiple>, maks 12 bilete. Kvart bilete senterklippast til kvadrat, skalerast til 128×128 og lagrast som Blob i IndexedDB på eininga. Vis dei som runde miniatyrar i eit galleri med «Bruk som spelar» og slett-knapp per bilete. «Fjern alle bilete» slettar alt etter stadfesting.
- Kall navigator.storage.persist() etter at brukaren har lagt til bilete.
- Bileta forlèt aldri eininga. Ingen opplasting, ingen analyse, ingen eksterne kall.
- Handter feil vennleg: manglande IndexedDB, avbrote val, store eller ugyldige filer, EXIF-rotasjon (bruk createImageBitmap med imageOrientation: 'from-image' om tilgjengeleg).
- README skal minne om å spørje venene om lov før bileta deira blir brukte.

# 7. PWA og offline
- sw.js: versjonert cache (const CACHE_VERSION = 'fjoraflyg-v1'), precache av alle app-filer (./, ./index.html, ./manifest.webmanifest, js-filer, ikon), cache-first med nettverks-fallback, navigasjonsfallback til ./index.html, og opprydding av gamle fjoraflyg-cachar i activate (framande cachar blir ikkje rørt).
- Oppdateringsflyt: skipWaiting + clients.claim, og ei lita «Ny versjon er klar – start på nytt»-melding når ny service worker er aktivert. Vis versjonsnummer i Om-skjermen.
- Appen skal starte og vere heilt spelbar med flymodus på etter første opning med nett.
- Ikkje cache IndexedDB-biletdata i service workeren; dei ligg lokalt.

# 8. Ikon
Du kan ikkje levere binærfiler direkte i tekst. Gjer slik:
- Har du kodekøyring, generer dei tre PNG-ane (192, 512, maskable 512 med trygg sone på 80 %) og lever dei.
- Har du ikkje det, lever tools/make-icons.html: ei sjølvstendig side som teiknar ikona på canvas og gir ein nedlastingsknapp per ikon, og forklar i README kor filene skal liggje (icons/). Ikonmotiv: stilisert jetpack-flamme over ei fjordbølgje, fargepalett i fjordblått og oransje.

# 9. Kvalitetskrav
- Heile spelet skal fungere utan konsollfeil. Ingen globale variablar som kolliderer, ingen minnelekkasjar (revoke object URLs), ingen ubegrensa arrays (gjenbruk entitetar frå pool).
- Lesbarheit: store trykkflater (minst 48 px), tydeleg kontrast, UI på nynorsk.
- Kommenter koden kort og ryddig.
- Ytelse: mål jamn 60 fps på ein mellomklasse Android-telefon. Teikn bakgrunnslag til offscreen-canvas der det gir meining.

# 10. Test og kvalitetsprosess (bindande)
Mål: grundig verifikasjon med minst mogleg token- og tidsbruk. Berre målte resultat blir rapporterte.

## 10.1 Startsjekk (maks 1 min, éin gong)
Rapporter node-versjon, om Playwright og Chromium finst (og sti), og om python finst. Finst ikkje nettlesar, køyr berre einings- og statiske testar, og skriv «e2e ikkje køyrt» i overleveringa. Ikkje installer noko og ikkje påstå noko du ikkje har køyrt.

## 10.2 Akseptkriterium (alle MÅ vere verifiserte før release)
| ID | Krav | Verifisert av |
|---|---|---|
| AK1 | Spelbar utan rulling av sida og utan overlappande UI i landskap på alle skjermar i 10.5. Trykkflater ≥ 48 px. Portrett viser «Snu telefonen». | layouttest |
| AK2 | Touch, mus og mellomrom gir stig/fall. To fingrar gir ikkje dobbel kraft. Trykk på UI-knapp startar ikkje jetpacken. Sleppt eller avbrote touch (pointercancel) stoppar jetpacken. | e2e |
| AK3 | Same frø og same input gir same tilstandshash ved 30, 60 og 120 Hz (innanfor oppgitt toleranse). dt blir klamp til 1/30 s. | einingstest |
| AK4 | Generatoren gir alltid eit gjennomførbart hol: 5 000 frø × alle hindermønster ved maksfart, med reachability-rekning (maks vertikal fart × tid mellom hinder + hitbox + margin). | einingstest (eigenskapstest) |
| AK5 | Kollisjon, hitbox-toleranse, skjold (10 myntar på rad gir 5 s), poeng og rekord er rett. Tabelltestar med kantverdiar. | einingstest |
| AK6 | Alle fem soner og alle stadene i punkt 5 kan nåast. Sonetekst blir vist éin gong per stad. Sløyfa har ingen hopp i bakgrunn eller parallakse. | einingstest + e2e |
| AK7 | Bilete: legg til, velg spelar, slett eitt, fjern alle (med stadfesting), maks 12. Ugyldig fil, avbrote val og manglande IndexedDB gir vennleg feilmelding utan krasj. Bileta overlever reload. | e2e |
| AK8 | Personvern: ingen bilete i repoet, i app-filene eller i Cache Storage. Ingen kall til eksterne adresser. | statisk søk + e2e (nettverkslogg) |
| AK9 | Offline: etter første opning med nett, med nettverket slått av, startar appen på nytt og er spelbar, inkludert bilete og rekord. | e2e |
| AK10 | Oppdatering: ny CACHE_VERSION slettar gamle fjoraflyg-cachar og let framande cachar stå. Melding om ny versjon blir vist. | e2e |
| AK11 | Manifest er gyldig JSON med relative stiar, scope og start_url «./», orientation landscape. Dei tre ikona finst med rett pikselstorleik og maskable har innhald innanfor trygg sone (80 %). | statisk test |
| AK12 | Null JS-feil (pageerror og console.error) i alle e2e-køyringar. | e2e |
| AK13 | Pause ved visibilitychange og blur. Gjenopptaking gir ikkje hopp i spelet. | e2e |
| AK14 | Rekord og lydval overlever reload. Korrupt localStorage eller IndexedDB gir standardverdiar, ikkje krasj. | einingstest + e2e |
| AK15 | Ressursbruk: etter 10 000 step() og 120 s soak veks ikkje entitetsarrayar, pool, DOM-nodar eller lyttarar. step() p95 ≤ 2 ms i Node. | einingstest + soak |
| AK16 | Pakka ZIP er kontrollert: pakka ut i tom mappe, filliste stemmer, S-nivå og røyktest køyrer grøne frå utpakka kopi. | pakketest |

Frametid i Chromium (p95 under drag) blir målt og rapportert, men er ikkje port, fordi headless på éin CPU er upåliteleg.

## 10.3 Testnivå og tidsbudsjett
| Nivå | Innhald | Når | Budsjett |
|---|---|---|---|
| S | node --check på endra filer, einingstestar for berørt modul, relevante statiske søk | etter kvar endring | < 1 min |
| M | full einingssuite, relevante e2e-delar, layout for 3 skjermar | ved slutten av kvart delmål | < 8 min |
| L | full einingssuite 3 gonger, full e2e, soak 120 s, mutasjon, oppgraderings- og offlinetest, pakketest | éin gong, mot slutten | < 25 min |

Tidsbudsjetta er estimat. Måle og rapporter faktisk tid per kommando.

Rekkjefølgje: bygg core.js og testane først, så render og input, så store og bilete, så PWA og offline. Etter kvart delmål køyrer du M og må ha grøne portar før du går vidare.

## 10.4 Metode for å spare token og tid (bindande)
1. Køyr alle testar med utdata til fil, og les berre samandraget: `... > res.txt 2>&1; tail -n 15 res.txt; grep -c FAIL res.txt`. Aldri lim inn heile logger eller filer i samtalen.
2. Miljøet har truleg éin CPU. Køyr éin tung test om gongen. Ei enkelt kommando blir stoppa etter om lag 180 s, så køyr lange testar i bakgrunnen (`nohup bash -c '...' &`) og les resultatet med `sleep` på maks 170 s.
3. Fail fast i S og M. Rett éi feilgruppe om gongen, rekøyr berre den testen, og bruk det same frøet som feila.
4. Hugs filhash: skriv eit lite skript som lagrar sha256 av kjeldefilene saman med siste grøne resultat. Er hashen uendra, hopp over testen.
5. Skriv testar med faste frø og tidsstyring via step(dt) slik at dei er raske og deterministiske. Ingen sleep-basert venting i e2e; bruk sjekk på tilstand (page.waitForFunction).
6. Éin nettlesarinstans per e2e-del. Del kontekst der det er trygt, og start ny kontekst berre for offline-, oppdaterings- og bilettestane.
7. Bruk ikkje skjermbilete som test. Ta maks 6 nedskalerte skjermbilete til manuell sjekk til slutt (portrett, landskap, ei sone, galleri, game over og ein feilsituasjon), og berre om nettlesar finst.
8. Les ikkje filer du nettopp har skrive. Bruk `grep -n`, `view_range` eller `wc -l` for å sjekke detaljar.
9. Ingen testar blir svekte for å få grønt. Endra eller fjerna testar blir lista i OVERLEVERING.md med fagleg grunngiving. Søk etter tomme testar (`or True`, `|| true`, `expect(true)`, `assert True`) og rett dei.
10. Hald statusmeldingar korte: eitt tal og eitt funn, ikkje forklaringar.

## 10.5 Testmatrise
Landskap (CSS-pikslar, synleg vindauge, DPR 2,6 og 3 der støtta): 892×412, 780×360, 640×300 (minste støtta), 1280×700 (nettbrett). Portrett 360×780 skal vise «Snu telefonen». Teksten i UI skal ikkje bli avkorta eller overlappe ved 100 % og 130 % tekststorleik. Tala er tilnærmingar og skal kontrollerast på ekte eining.

## 10.6 Innhald i testane
Einingstestar (node, utan nettlesar):
- Determinisme: frø × input-skript × 30/60/120 Hz gir same hash (AK3).
- Generatorrekning: reachability for alle mønster, 5 000 frø, og 100 000 tilfeldige hendingar som aldri gir NaN, uendeleg eller negativ poengsum (AK4).
- Kollisjon: sirkel mot sirkel og rektangel, kant og hjørne, skjold av og på (AK5).
- Soner: ein simulering til minst tre rundar rundt sløyfa, kvart stad passert, sonetekst éin gong (AK6).
- Pool og ressursbruk (AK15).
- Eitt bilete gir mynt og spelar; null bilete gir standardfigurar. Beskjering til kvadrat og 128 px blir testa med syntetiske bilete (brei, høg, kvadratisk) og med feil input.

Ende-til-ende (Chromium, køyr kvar del for seg): start og spel, touch-sekvensar, galleri og bilete, offline, oppdatering, pause, ressursar og nettverkslogg. Test offline slik: opne med nett, vent på aktiv service worker, slå av nettverket (context.setOffline), last på nytt, spel.

Statiske testar: relative stiar, ingen absolutte URL-ar, ingen eksterne adresser, precache-lista, forbodne ord (namn og termar frå Jetpack Joyride), manifest og ikon.

## 10.7 Mutasjonstest (éin gong, etter alt er grønt)
Innfør 10 feil, éin om gongen, og køyr berre S-testen for berørt modul. Minst 8 skal bli fanga. Døme: dt-klamp fjerna, hitbox × 2, minimumshol redusert 30 %, touch-action: none fjerna, myntar × 10 → × 1, skjoldtid 5 s → 0,5 s, rekord ikkje lagra, sw.js ryddar ikkje gamle cachar, «./» → «/» i registrering, pointercancel ikkje handtert. Rapporter kva som overlevde og skriv ein test som fangar kvar overlevande feil.

## 10.8 Rekkjefølgje for ferdigstilling
1. L-nivå ein gong. Rett funn og køyr berre berørte testar. Ei ny full L-køyring berre dersom kode er endra etter siste grøne L.
2. Pakk ZIP og køyr pakketesten (AK16).
3. Skriv OVERLEVERING.md (maks 1 side): kva som er bygd, målte testresultat (tabell: kommando, bestått, feila, tid), endra testar med grunngiving, mutasjonsresultat, kjende avgrensingar og kva som ikkje er testa.
4. Ikkje rapporter at noko er testa utan at det faktisk er køyrt. Skil mellom «køyrt og målt», «resonnert, men ikkje køyrt» og «må testast på ekte eining».

## 10.9 Kontroll på ekte Android-eining
Skriv TESTPLAN_ANDROID.md (maks 12 punkt, ca. 10 min). Dette kan ikkje testast i headless: installasjonsmeldinga i Chrome, faktisk touch-kjensle, lyd etter første trykk, flymodus etter installasjon, rotasjon, appbyte og retur, og lagringspolicy for bilete. Skriv eit kort avkryssingsskjema for kvar.

# 11. Leveranse
1. Kort filliste.
2. Pakke (ZIP) med app/ (14 filer), tests/, OVERLEVERING.md, TESTPLAN_ANDROID.md og dokumentasjon. Kan ikkje ZIP lagast, lever kvar fil i sin eigen kodeblokk med filnamnet over, komplett og utan «...» eller plassholdarar.
3. README.md med deploy-steg for GitHub Pages: offentleg repo, last opp innhaldet i app/ (inkl. .nojekyll), Settings → Pages → Deploy from a branch → main / root, opne URL i Chrome på Android, installer og test i flymodus. Ta med feilsøking for gamal cache (auk CACHE_VERSION).
4. Maks fem linjer om val du tok der kravet var uklart.
