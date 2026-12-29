# Fjøraflyg v2

Side-skrollande jetpack-spel gjennom Sogndal i seks etappar: Fjøra, Sentrum, Fosshaugane, Sørsida, Hodlekve og kvelden ved Lerum. Trykk og hald for å stige, slepp for å falle. Samle frukt, skjerf, kakao og lyspærer, få med deg laget og fyll tribunane mot publikumsrekorden på 7 025. Etter etappe 6 startar ein ny og raskare runde, i kveld- og deretter nattlys.

- Installerbar PWA for Android (Chrome), fullt spelbar offline.
- Vanilla HTML/CSS/JS med ES-modular og canvas. All grafikk og lyd er laga i kode. Ingen eksterne kall.
- 16 hindertypar, 7 samleobjekt, 6 kraftobjekt, kombo, oppdrag, 8 rangar og garderobe (berre utsjånad).
- Replikkar på sognamål, med kjelde og stad i ordboka.
- Valfri selfie som ansiktet til figuren din.

## Personvern

Selfien blir lagra berre i IndexedDB på eininga. Han ligg aldri i Cache Storage, i repoet eller i nettverkstrafikken. «Fjern selfie» slettar han. Rekord, oppdrag, stjerner, utsjånad og innstillingar ligg i localStorage.

## Deploy på GitHub Pages

1. Last opp **heile innhaldet i zip-fila** til rota av repoet, slik at `docs/index.html` og `docs/.nojekyll` ligg i mappa `docs/`.
2. Settings → Pages → *Deploy from a branch* → `main` / `/docs` → Save.
3. Opne `https://BRUKAR.github.io/REPO/` i Chrome på Android og installer via «Installer app» eller Chrome-menyen.
4. Test i flymodus: opne appen frå startskjermen og spel.

Oppgradering frå v1: last opp dei nye filene over dei gamle. Selfie, rekord, lyd, Sognaord og ordbok blir verande. Første gong appen blir opna med nett etter opplastinga, kjem banneret «Ny versjon er klar – start på nytt».

## Feilsøking: gamal versjon i cachen

Auk `CACHE_VERSION` i `docs/sw.js` **og** `VERSJON` i `docs/js/main.js` til same verdi, og last opp på nytt. Hjelper ikkje det: Chrome → Innstillingar → Nettstadinnstillingar → Lagring → slett data for sida (då forsvinn òg selfie, rekord og oppdrag).

## Utvikling og testar

```
node --test tests/unit.test.js     # U1–U10 (om lag 25 s)
node tests/e2e.mjs E1 E2 E3 E4 E6 E7
node tests/e2e.mjs E5              # fullt gjennomspel, om lag 60 s
node tests/e2e.mjs E8              # minne og ytelse, om lag 130 s
```

`tests/e2e.mjs` finn `playwright`/`playwright-core` via vanleg import, eller via `PW_CORE` (sti til ein playwright-core-pakke). `CHROME_PATH` kan peike på ein Chromium-binær. `SKJERM_DIR` lagrar skjermbilete.

## Ordliste

`ORDLISTE.md` er generert frå `docs/js/ord.js`. Replikkar merkte `?` er dialektformer som ikkje er stadfesta. **Ordlista bør lesast gjennom av ein lokalkjend før spelet blir delt.**

## Lisens

Fritt og ope. Alt innhald er laga for dette spelet. Ingen namn, figurar, grafikk eller lyd frå kommersielle spel.
