// Fjøraflyg v2 – oppstart, styring, UI, oppdrag, garderobe, selfie, PWA. Les state/hendingar, endrar dei ikkje (utanom testkroken).
import * as C from './core.js';
import { ALLE as ALLE_ORD } from './ord.js';
import { ETAPPAR, OPPDRAG, RANGAR, KOSMETIKK_GRUNN, KRAFT } from './etappar.js';
import * as Rd from './render.js';
import * as St from './store.js';
import * as Lyd from './audio.js';

const VERSJON = 'fjoraflyg-v2'; // skal vere lik CACHE_VERSION i sw.js
const TEST = new URLSearchParams(location.search).get('test') === '1';
const $ = (id) => document.getElementById(id);
const PUBLIKUM_FAKTA = { 3013: '3 013 – like mange som på opningskampen i 2006', 5622: '5 622 – full kapasitet på Fosshaugane',
  6000: 'Over 6 000 – som mot Tottenham i 1977', 7025: '7 025 – publikumsrekorden frå 1976 mot Start!' };
const STADNAMN = Object.fromEntries(C.STADER.map((s) => [s.id, s.namn]));
const KRAFTNAMN = { saft: 'Saft', regnjakke: 'Regnjakke', fruktkorg: 'Fruktkorg', fjordbaot: 'Fjordbaot', supporterbuss: 'Supporterbuss', maonaskin: 'Maonaskin' };

const inst = St.lesInnstillingar();
const lager = St.selfieLager();
const ordbok = new Set(inst.ordbok);
let { oppdrag, stjerner } = St.lesOppdrag();
let kosm = St.lesKosmetikk(stjerner);
const vlogg = []; let vloggI = 0; // berre med ?test=1
function brukKosmetikk() { const o = St.opneKosmetikk(stjerner); for (const t of ['skjerf', 'jetpack', 'flamme']) Rd.kosmetikk[t] = o[t][kosm[t]]; }
brukKosmetikk();
const canvas = $('spel'), scene = $('scene'), ctx = canvas.getContext('2d');
const inp = { hald: false };
let state = C.lag(1, { rekord: inst.rekord, sognaord: inst.sognaord, oppdrag: St.aktiveOppdrag(oppdrag) });
let modus = 'meny', sist = 0, aktivPeikar = null, tast = false, selfieAktiv = false, installHending = null;
let visTal = -1, visKraft = '', bannerTil = 0, visStatus = '', sisteBoble = null, bobleTil = 0, toastTil = 0, tidNo = 0;
let ventande = null; // { blob, bm } før «Bruk»

// ---------- Skjerm: letterboxing, dpr ≤ 2, safe area ----------
function tilpass() {
  const app = $('app'), cs = getComputedStyle(app);
  const vw = app.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const vh = app.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  const k = Math.max(0.1, Math.min(vw / C.VERD.b, vh / C.VERD.h));
  const w = Math.floor(C.VERD.b * k), h = Math.floor(C.VERD.h * k), dpr = Math.min(2, window.devicePixelRatio || 1);
  scene.style.width = w + 'px'; scene.style.height = h + 'px'; scene.style.setProperty('--k', k.toFixed(3));
  canvas.width = Math.max(1, Math.round(w * dpr)); canvas.height = Math.max(1, Math.round(h * dpr));
  ctx.setTransform(canvas.width / C.VERD.b, 0, 0, canvas.height / C.VERD.h, 0, 0);
  if (modus === 'spel' && innerHeight > innerWidth) pause();
}

// ---------- Panel og modus ----------
const PANEL = ['meny', 'pause', 'slutt', 'selfiepanel', 'ordbok', 'om', 'oppdragpanel', 'garderobe'];
function visPanel(id) { for (const p of PANEL) $(p).hidden = p !== id; $('hud').hidden = id !== null && id !== 'pause' && id !== 'slutt'; }
function nyttFrø() { return TEST ? 12345 : ((Date.now() ^ Math.floor(Math.random() * 4294967295)) >>> 0) || 1; }
function slepp() { inp.hald = false; aktivPeikar = null; tast = false; Lyd.jet(false); }
function startSpel() {
  Lyd.init(); state = C.lag(nyttFrø(), { rekord: inst.rekord, sognaord: inst.sognaord, oppdrag: St.aktiveOppdrag(oppdrag) });
  slepp(); sisteBoble = null; vloggI = 0; $('boble').hidden = true; $('toast').hidden = true; $('banner').hidden = true; modus = 'spel'; sist = 0; visPanel(null);
}
function pause() { if (modus !== 'spel') { slepp(); return; } modus = 'pause'; slepp(); visPanel('pause'); }
function haldFram() { modus = 'spel'; sist = 0; slepp(); visPanel(null); }
function tilMeny() { modus = 'meny'; slepp(); oppdaterMeny(); visPanel('meny'); }
function oppdaterMeny() {
  $('menyRekord').textContent = inst.rekord > 0 ? `Rekord: ${inst.rekord} tilskodarar` : 'Ingen rekord enno – Fosshaugane ventar.';
  $('lyd').textContent = `Lyd: ${inst.lyd ? 'på' : 'av'}`; $('lydHud').classList.toggle('av', !inst.lyd);
  $('sognaord').textContent = `Sognaord: ${inst.sognaord ? 'på' : 'av'}`;
}
function toast(t, tid) { const el = $('toast'); el.textContent = t; el.hidden = false; toastTil = tid + 2.5; }

function slutt() {
  modus = 'slutt'; slepp();
  const ny = state.tilskodarar > inst.rekord;
  if (ny) { inst.rekord = state.tilskodarar; St.lagre('rekord', inst.rekord); }
  $('referat').textContent = C.referat(state).tekst;
  $('sluttReplikk').textContent = state.boble && state.boble.t >= state.t - 0.01 ? `«${state.boble.tekst}»` : '';
  $('sluttTal').textContent = state.tilskodarar; $('sluttRekord').textContent = inst.rekord; $('nyRekord').hidden = !ny;
  $('sluttEtappe').textContent = `Nådde etappe ${state.etappe + 1} (${ETAPPAR[state.etappe].namn}), runde ${state.runde + 1}`;
  // Oppdrag: framdrift, fullføring og deterministisk utbyting
  const før = oppdrag.aktive.slice(), ferdig = state.oppdragFerdig.slice();
  const res = St.avsluttTur(oppdrag, stjerner, ferdig, state.oppdragFramdrift);
  oppdrag = res.oppdrag; stjerner = res.stjerner; St.lagreOppdrag(oppdrag, stjerner); kosm = St.lesKosmetikk(stjerner); brukKosmetikk();
  const ul = $('sluttOppdrag'); ul.textContent = '';
  for (const id of før) {
    const p = OPPDRAG.find((x) => x.id === id), li = document.createElement('li'), ok = ferdig.includes(id);
    const fr = Math.min(p.maal, Math.floor(state.oppdragFramdrift[id] || 0));
    li.textContent = `${ok ? '✔' : '○'} ${p.tekst} – ${fr}/${p.maal}${ok ? ` (+${p.stjerner}★)` : ''}`; li.dataset.id = id; ul.appendChild(li);
  }
  for (const id of res.nye) { const li = document.createElement('li'); li.textContent = `Nytt: ${OPPDRAG.find((x) => x.id === id).tekst}`; li.dataset.nytt = id; ul.appendChild(li); }
  $('sluttRang').textContent = St.rangFor(stjerner).namn; $('sluttStjerner').textContent = stjerner;
  $('boble').hidden = true; visPanel('slutt');
}

function handterHendingar(tid) {
  const hs = state.hendingar;
  for (let i = 0; i < hs.length; i++) {
    const e = hs[i];
    Lyd.spel(e); Rd.hending(e, tid, state);
    if (e.type === 'stad') { if (STADNAMN[e.id]) toast(`Du flyg forbi: ${STADNAMN[e.id]}`, tid); }
    else if (e.type === 'etappe') { const b = $('banner'); b.textContent = `Etappe ${e.n + 1}: ${ETAPPAR[e.n].namn}${e.runde ? ` – runde ${e.runde + 1}` : ''}`; b.hidden = false; bannerTil = tid + 2.5; }
    else if (e.type === 'ny_hindertype') toast('Nytt hinder – sjå opp!', tid);
    else if (e.type === 'oppdrag_ferdig') toast(`Oppdrag klart: ${OPPDRAG.find((x) => x.id === e.id)?.tekst || ''}`, tid);
    else if (e.type === 'publikum') toast(PUBLIKUM_FAKTA[e.n], tid);
    else if (e.type === 'rekord') toast('Ny rekord!', tid);
    else if (e.type === 'lag_fell_ut') navigator.vibrate?.(30);
    else if (e.type === 'gameover') { navigator.vibrate?.(30); slutt(); }
  }
  if (state.boble !== sisteBoble) {
    sisteBoble = state.boble;
    if (sisteBoble) {
      const b = $('boble'); b.textContent = sisteBoble.tekst; b.hidden = modus === 'slutt'; bobleTil = tid + 3;
      if (!ordbok.has(sisteBoble.id)) { ordbok.add(sisteBoble.id); St.lagre('ordbok', [...ordbok]); }
    }
  }
}

function oppdaterHud(tid) {
  if (state.tilskodarar !== visTal) {
    visTal = state.tilskodarar; $('tal').textContent = visTal;
    $('tribune').firstChild.style.transform = `scaleX(${Math.min(1, visTal / 7025)})`;
  }
  const kr = state.kraft, kk = kr ? kr.type + Math.ceil(kr.tid * 10) : '';
  if (kk !== visKraft) {
    visKraft = kk; $('kraftbar').hidden = !kr; $('kraftTxt').textContent = kr ? KRAFTNAMN[kr.type] : '';
    if (kr) $('kraftbar').firstChild.style.transform = `scaleX(${Math.max(0, kr.tid / KRAFT[kr.type].tid)})`;
  }
  const st = `${state.etappe}|${state.runde}|${state.kombo}|${state.skjold}`;
  if (st !== visStatus) {
    visStatus = st; $('etappeTxt').textContent = `Etappe ${state.etappe + 1} · runde ${state.runde + 1}`;
    $('kombo').textContent = `×${state.kombo}`; $('skjold').hidden = !state.skjold;
  }
  if (!$('banner').hidden && tid > bannerTil) $('banner').hidden = true;
  if (!$('boble').hidden && tid > bobleTil) $('boble').hidden = true;
  if (!$('toast').hidden && tid > toastTil) $('toast').hidden = true;
}

function etterSteg(tid) {
  handterHendingar(tid);
  if (TEST) { while (vloggI < state.vloggI) { const v = state.vlogg[vloggI % state.vlogg.length]; vlogg.push({ type: v.type, tVarsel: v.tV, tFarleg: v.tF }); vloggI++; } }
}
function ramme(nå) {
  requestAnimationFrame(ramme);
  const tid = nå / 1000; tidNo = tid;
  if (modus === 'spel') {
    const dt = sist ? tid - sist : 0; sist = tid;
    if (!(TEST && state.auto)) { C.step(state, inp, dt); etterSteg(tid); }
    Lyd.jet(inp.hald);
  } else sist = 0;
  Lyd.musikk(state.etappe, modus === 'spel');
  Rd.teikn(state, tid, inp.hald && modus === 'spel');
  oppdaterHud(tid);
}

// ---------- Styring: éin aktiv peikar ----------
canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault(); Lyd.init();
  if (modus !== 'spel' || aktivPeikar !== null) return;
  aktivPeikar = e.pointerId; try { canvas.setPointerCapture(e.pointerId); } catch { /* syntetisk peikar */ }
  inp.hald = true;
});
canvas.addEventListener('pointerup', (e) => { if (e.pointerId === aktivPeikar) { aktivPeikar = null; inp.hald = tast; } });
canvas.addEventListener('pointercancel', (e) => { if (e.pointerId === aktivPeikar) pause(); });
canvas.addEventListener('lostpointercapture', (e) => { if (e.pointerId === aktivPeikar) pause(); });
addEventListener('keydown', (e) => {
  if (e.code === 'Space' && modus === 'spel') { e.preventDefault(); if (!e.repeat) { Lyd.init(); tast = true; inp.hald = true; } }
  else if ((e.code === 'Escape' || e.code === 'KeyP') && modus === 'spel') pause();
});
addEventListener('keyup', (e) => { if (e.code === 'Space') { tast = false; inp.hald = aktivPeikar !== null; } });
addEventListener('blur', () => pause());
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') pause(); });
document.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('resize', tilpass); addEventListener('orientationchange', tilpass);

// ---------- Knappar ----------
const klikk = (id, f) => $(id).addEventListener('click', f);
klikk('start', startSpel); klikk('igjen', startSpel);
klikk('pauseKnapp', pause); klikk('haldFram', haldFram);
klikk('pauseMeny', tilMeny); klikk('sluttMeny', tilMeny);
const vekslLyd = () => { inst.lyd = !inst.lyd; St.lagre('lyd', inst.lyd); Lyd.init(); Lyd.settLyd(inst.lyd); oppdaterMeny(); };
klikk('lyd', vekslLyd); klikk('lydHud', vekslLyd);
klikk('sognaord', () => { inst.sognaord = !inst.sognaord; St.lagre('sognaord', inst.sognaord); oppdaterMeny(); });
klikk('omKnapp', () => { $('versjon').textContent = VERSJON; visPanel('om'); });
for (const b of document.querySelectorAll('.tilbake')) b.addEventListener('click', tilMeny);
klikk('ordbokKnapp', () => {
  const ul = $('ordliste'); ul.textContent = ''; let n = 0;
  for (const r of ALLE_ORD) {
    const li = document.createElement('li'); const open = ordbok.has(r.id); if (open) n++;
    li.textContent = open ? `${r.tekst}${r.sikker ? '' : ' ?'} – ${r.kjelde}${r.stad ? ` (${r.stad})` : ''}` : '???'; ul.appendChild(li);
  }
  $('ordTal').textContent = `${n} av ${ALLE_ORD.length} låst opp. «?» = ikkje stadfesta. Kjelde: trekk, uttrykk eller forslag; stad når det ikkje er Sogndal.`;
  visPanel('ordbok');
});
// ---------- Oppdrag og garderobe ----------
klikk('oppdragKnapp', () => {
  const r = St.rangFor(stjerner); $('rangTxt').textContent = r.namn;
  $('stjerneTxt').textContent = `${stjerner} ★${r.neste !== null ? ` – neste rang ved ${r.neste}` : ''}`;
  const ul = $('oppdragListe'); ul.textContent = '';
  for (const p of St.aktiveOppdrag(oppdrag)) { const li = document.createElement('li'); li.textContent = `${p.tekst} – ${p.einTur ? 'éin tur' : `${Math.floor(p.framdrift)}/${p.maal}`} (${p.stjerner}★)`; ul.appendChild(li); }
  visPanel('oppdragpanel');
});
function teiknGarderobe() {
  const open = St.opneKosmetikk(stjerner);
  for (const [t, el] of [['skjerf', 'gSkjerf'], ['jetpack', 'gJetpack'], ['flamme', 'gFlamme']]) {
    const box = $(el); while (box.children.length > 1) box.lastChild.remove();
    const alle = { ...KOSMETIKK_GRUNN[t] }; for (const r of RANGAR) if (r.laaser.type === t) alle[r.laaser.id] = r.laaser.farge;
    for (const [id, farge] of Object.entries(alle)) {
      const b = document.createElement('button'); b.type = 'button'; b.style.background = farge; b.dataset.type = t; b.dataset.id = id;
      const rang = RANGAR.find((r) => r.laaser.type === t && r.laaser.id === id);
      b.disabled = !open[t][id]; b.setAttribute('aria-label', `${t} ${id}${b.disabled ? ` – låst til ${rang?.namn}` : ''}`);
      if (kosm[t] === id) b.classList.add('valt');
      b.addEventListener('click', () => { kosm[t] = id; St.lagre('kosmetikk', kosm); brukKosmetikk(); teiknGarderobe(); });
      box.appendChild(b);
    }
  }
}
klikk('gardeKnapp', () => { teiknGarderobe(); visPanel('garderobe'); });
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installHending = e; $('installer').hidden = false; });
klikk('installer', async () => { if (!installHending) return; installHending.prompt(); try { await installHending.userChoice; } catch { /* avbrote */ } installHending = null; $('installer').hidden = true; });

// ---------- Selfie ----------
const forhand = $('forhand'), fctx = forhand.getContext('2d');
function teiknForhand(bm) { fctx.clearRect(0, 0, 240, 240); Rd.teiknAndlet(fctx, 120, 120, 112, bm); } // utan bm: aktiv selfie eller smilefigur
function selfieVis(steg) {
  $('selfieVal').hidden = steg !== 'val'; $('selfieBruk').hidden = steg !== 'bruk'; $('selfieStadfest').hidden = steg !== 'stadfest';
  $('fjernSelfie').hidden = !selfieAktiv;
}
const melding = (t) => { $('selfieMelding').textContent = t; };
function forkastVentande() { if (ventande) { ventande.bm.close?.(); ventande = null; } }
function viaImg(fil) {
  return new Promise((ok, feil) => {
    const url = URL.createObjectURL(fil), img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); ok(img); };
    img.onerror = () => { URL.revokeObjectURL(url); feil(new Error('ugyldig')); };
    img.src = url;
  });
}
async function lesBilete(fil) {
  if (fil.size > St.MAKS_BYTE) throw new Error('Biletet er større enn 15 MB. Vel eit mindre bilete.');
  if (fil.type && !fil.type.startsWith('image/')) throw new Error('Fila er ikkje eit bilete. Prøv eit anna.');
  let kj;
  try { kj = await createImageBitmap(fil, { imageOrientation: 'from-image' }); } // EXIF-rotasjon
  catch { try { kj = await viaImg(fil); } catch { throw new Error('Klarte ikkje å lese biletet. Prøv eit anna.'); } }
  const k = St.senterklipp(kj.width, kj.height);
  if (!k) { kj.close?.(); throw new Error('Biletet er tomt eller ugyldig.'); }
  const cv = document.createElement('canvas'); cv.width = cv.height = St.SELFIE_STR;
  cv.getContext('2d').drawImage(kj, k.sx, k.sy, k.s, k.s, 0, 0, St.SELFIE_STR, St.SELFIE_STR); kj.close?.();
  const blob = await new Promise((ok) => cv.toBlob(ok, 'image/png'));
  if (!blob) throw new Error('Klarte ikkje å lage selfien.');
  return { blob, bm: await createImageBitmap(blob) };
}
async function påVal(e) {
  const inp = e.target, fil = inp.files && inp.files[0]; inp.value = '';
  if (!fil) { melding('Ingen bilete vald.'); return; }
  melding('Lagar førehandsvising …');
  try { forkastVentande(); ventande = await lesBilete(fil); teiknForhand(ventande.bm); melding('Ser det bra ut?'); selfieVis('bruk'); }
  catch (err) { melding(err.message || 'Noko gjekk gale med biletet.'); selfieVis('val'); }
}
$('kamera').addEventListener('change', påVal); $('galleri').addEventListener('change', påVal);
klikk('taSelfie', () => $('kamera').click()); klikk('velGalleri', () => $('galleri').click());
klikk('selfieKnapp', () => { forkastVentande(); melding(''); teiknForhand(); selfieVis('val'); visPanel('selfiepanel'); });
klikk('provIgjen', () => { forkastVentande(); teiknForhand(); melding(''); selfieVis('val'); });
klikk('brukSelfie', async () => {
  if (!ventande) return;
  try {
    await lager.lagre(ventande.blob); navigator.storage?.persist?.().catch(() => {});
    Rd.settSelfie(ventande.bm); ventande = null; selfieAktiv = true; teiknForhand(); melding('Selfien er lagra på eininga.'); selfieVis('val');
  } catch { melding('Kan ikkje lagre selfie på denne eininga.'); }
});
klikk('fjernSelfie', () => selfieVis('stadfest'));
klikk('neiFjern', () => selfieVis('val'));
klikk('jaFjern', async () => {
  try { await lager.fjern(); } catch { /* ingenting å fjerne */ }
  Rd.settSelfie(null); selfieAktiv = false; teiknForhand(); melding('Selfien er fjerna.'); selfieVis('val');
});
lager.hent().then((b) => (b ? createImageBitmap(b) : null)).then((bm) => { if (bm) { Rd.settSelfie(bm); selfieAktiv = true; } }).catch(() => {});

// ---------- PWA ----------
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  const sw = navigator.serviceWorker, hadde = !!sw.controller; // banner berre når det fanst ein kontrollør ved lasting
  const spør = () => sw.controller?.postMessage('versjon');
  sw.addEventListener('controllerchange', () => { if (hadde) $('oppdater').hidden = false; });
  // controllerchange kan ha skjedd før denne modulen lytta: samanlikn aktiv versjon med vår eigen
  sw.addEventListener('message', (e) => { if (hadde && e.data?.versjon && e.data.versjon !== VERSJON) $('oppdater').hidden = false; });
  sw.register('./sw.js').then(spør, () => {});
}
klikk('oppdaterKnapp', () => location.reload());

// ---------- Testkrok (berre ?test=1) ----------
if (TEST) {
  window.__fjoraflyg = {
    state: () => state,
    steg(n, hald) { for (let i = 0; i < n && modus === 'spel'; i++) { C.step(state, { hald: !!hald }, 1 / 60); etterSteg(tidNo); } return state.t; },
    sett(felt, verdi) { state[felt] = verdi; },
    selfie: () => selfieAktiv && Rd.harSelfie(),
    etappe(n) { // hopp til starten av etappe n (1–6) i gjeldande runde
      const e = Math.max(1, Math.min(6, n)) - 1, x = state.runde * C.LOOP_LENGD + C.ETAPPE_START[e] + 4;
      for (const o of state.hinder) o.aktiv = false; for (const m of state.mynt) m.aktiv = false;
      for (const p of state.prosjektil) p.aktiv = false; for (const v of state.varsel) v.aktiv = false; for (const r of state.rader) r.aktiv = false;
      state.kraftObj.aktiv = false; state.x = x;
      Object.assign(state.gen, { nesteGx: x + C.VERD.b, forrigeGx: x, forrigeEnde: x + 400, forrigeCy: state.y, koe: [], koeE: -1 });
      const mid = x * C.LAG[2].faktor + C.VERD.b / 2; let k = 0; while (k < C.STADER.length && C.STADER[k].sx <= mid) k++; state.stadNeste = state.runde ? state.stadNeste : k;
      return e;
    },
    teljar: () => ({ ...Rd.teljar }),
    varselLogg: () => vlogg.slice(),
  };
}

Rd.init(canvas); Lyd.settLyd(inst.lyd); oppdaterMeny(); tilpass(); visPanel('meny');
requestAnimationFrame(ramme);
