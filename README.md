# Fjøraflyg

Eit side-skrollande jetpack-spel der du flyg gjennom Sogndalsfjøra – forbi fjorden, sentrum, Fosshaugane, Sørsida og inn i kvelden. Trykk og hald for å stige, slepp for å falle. Plukk eple, få med deg laget og fyll tribunane mot publikumsrekorden på 7 025.

- Installerbar PWA for Android (Chrome), fullt spelbar offline.
- Vanilla HTML/CSS/JS, all grafikk og lyd er laga i kode. Ingen eksterne kall.
- Valfri selfie som ansiktet til figuren din.

## Personvern

Selfien blir lagra berre på eininga og blir aldri lasta opp. Han ligg i IndexedDB i nettlesaren, ikkje i Cache Storage og ikkje i repoet. «Fjern selfie» i menyen slettar han.

## Deploy på GitHub Pages

1. Lag eit **offentleg** repo på GitHub.
2. Last opp **heile prosjektet** (`docs/`, `tests/`, `README.md`, `package.json`, `HANDOVER.md`, `ORDLISTE.md`) til rota av repoet. Spelet ligg i `docs/`, inkludert `docs/.nojekyll`.
3. Settings → Pages → *Deploy from a branch* → `main` / `/docs` → Save.
4. Opne `https://BRUKAR.github.io/REPO/` i Chrome på Android.
5. Installer via «Installer app» i spelet eller Chrome-menyen → «Legg til på startskjermen».
6. Test i flymodus: opne appen frå startskjermen og spel.

## Feilsøking: gamal versjon i cachen

Auk `CACHE_VERSION` i `docs/sw.js` (til dømes `fjoraflyg-v2`) **og** `VERSJON` i `docs/js/main.js` til same verdi, og last opp på nytt. Neste gong appen blir opna med nett, kjem banneret «Ny versjon er klar – start på nytt». Hjelper ikkje det: Chrome → Innstillingar → Nettstadinnstillingar → Lagring → slett data for sida (merk: då forsvinn òg selfie og rekord).

## Utvikling og testar

```
node --test tests/unit.test.js          # U1–U7
node tests/e2e.mjs                      # E1–E3, krev Playwright + Chromium
```

`tests/e2e.mjs` finn `playwright`/`playwright-core` via vanleg import, eller via miljøvariabelen `PW_CORE` (sti til ein playwright-core-pakke). `CHROME_PATH` kan peike på ein Chromium-binær.

## Ordliste

`ORDLISTE.md` er generert frå `docs/js/ord.js`. Replikkar merkte med `?` er dialektformer som ikkje er stadfesta. **Ordlista bør lesast gjennom av ein lokalkjend før spelet blir delt.**
