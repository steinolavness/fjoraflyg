// Fjøraflyg – spelkjerne. DOM-fri og deterministisk: ingen Date, Math.random eller DOM.
// To seeda mulberry32-straumar: rngSpel (speltilstand) og rngOrd (berre replikkval).
import { ORD } from './ord.js';

export const VERD = Object.freeze({ b: 1280, h: 720 });
export const R = 26, HITR = 20, TAK = 60, GOLV = 650, SPELAR_X = 320;
export const TYNGDE = 1500, OPPDRIFT = 2900, MAKS_VY = 560, LOOP_LENGD = 40000;
export const SUB = 1 / 120;
export const FART_START = 260, FART_MAKS = 560, FART_TID = 180;
export const PUBLIKUM = [3013, 5622, 6000, 7025];
export const METER_MERKE = [500, 1000, 2000];
export const SAFT_TID = 6, SAFT_INTERVALL = 40, MYNT_VERDI = 10;
export const MAASE_R = 24, MYNT_R = 16, FLASKE_R = 18;
export const POOL_HINDER = 40, POOL_MYNT = 64;
export const MYNT_RATE = 0.51; // del av glippene som får ei epleri (kalibrert mot boten, sjå HANDOVER)
const SONE_LENGD = 8000;

export const SONER = Object.freeze([
  { id: 0, namn: 'Fjøra og fjorden' }, { id: 1, namn: 'Sentrum' }, { id: 2, namn: 'Fosshaugane Campus' },
  { id: 3, namn: 'Sørsida' }, { id: 4, namn: 'Industri og kveld' },
]);
// Parallakselag: breidd = faktor × LOOP_LENGD (heiltal, sømlaus sløyfe)
export const LAG = Object.freeze([
  { id: 'himmel', faktor: 0.10, breidd: 4000 }, { id: 'fjellrygg', faktor: 0.25, breidd: 10000 },
  { id: 'stad', faktor: 0.60, breidd: 24000 }, { id: 'forgrunn', faktor: 1.00, breidd: 40000 },
]);
const ST = (id, namn, sone, dx) => ({ id, namn, sone, sx: sone * 4800 + dx });
// Stader i stadlag-koordinatar; sx = ankerpunkt (midten av staden)
export const STADER = Object.freeze([
  ST('fjord', 'Sogndalsfjorden', 0, 700), ST('dampskipskaien', 'Dampskipskaien', 0, 1500),
  ST('hofslund', 'Hofslund Fjord Hotel', 0, 2300), ST('baardsen', 'Gjest Baardsen-statuen', 0, 3100),
  ST('smahus', 'Småhus ved Fjøra', 0, 3900),
  ST('sentrumspark', 'Sentrumsparken', 1, 700), ST('krydder', 'Kafé Krydder', 1, 1500),
  ST('kommunehuset', 'Kommunehuset', 1, 2300), ST('kulturhuset', 'Kulturhuset', 1, 3100),
  ST('meieriet', 'Meieriet', 1, 3900),
  ST('fosshaugane', 'Fosshaugane', 2, 1200), ST('staonopao', 'Stao no pao', 2, 2300),
  ST('sognahallen', 'Sognahallen', 2, 3300),
  ST('stedje', 'Stedje kyrkje', 3, 900), ST('frukthagar', 'Frukthagane', 3, 1900),
  ST('haukasen', 'Sogndal lufthamn', 3, 3100),
  ST('lerum', 'Industribygg', 4, 1200), ST('sentrumslys', 'Sentrumslys', 4, 2600),
]);
const ARSAK_NAMN = { maase: 'Måsane', kran: 'Byggekrana', mast: 'Lysmasta', flaggstong: 'Flaggstanga', hogspent: 'Høgspentlina' };

// mulberry32 på eit heiltalsfelt i tilstanden
function rnd(s, k) {
  const a = (s[k] = (s[k] + 0x6D2B79F5) | 0);
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export const fartVed = (t) => FART_START + (FART_MAKS - FART_START) * Math.min(t, FART_TID) / FART_TID;
export const holVed = (fart) => 280 - 80 * (Math.min(Math.max(fart, FART_START), FART_MAKS) - FART_START) / (FART_MAKS - FART_START);

function nyttHinder() {
  return { aktiv: false, type: '', form: 'rekt', x: 0, y: 0, w: 0, h: 0, r: 0, y0: 0, a: 0, om: 0, fa: 0,
    g: 0, gx: 0, gw: 0, cy: 0, hol: 0, gf: 0, gd: 0, nt: false };
}

export function lag(frø = 1, { rekord = 0, sognaord = true } = {}) {
  const f = (frø >>> 0) || 1;
  const s = {
    t: 0, x: 0, fart: FART_START, y: 360, vy: 0, uskadd: 0, tropp: 0, saftTid: 0,
    myntar: 0, myntpoeng: 0, meter: 0, tilskodarar: 0, rekord, ferdig: false, arsak: null,
    hinder: [], mynt: [], flaske: { aktiv: false, x: 0, y: 0 }, hendingar: [], boble: null, sone: 0,
    rngSpel: f | 0, rngOrd: (f ^ 0x9E3779B9) | 0, sognaord: !!sognaord, akk: 0,
    gen: { nesteGx: 1500, forrigeGx: 0, forrigeEnde: 500, forrigeCy: 360, gid: 0, myntAkk: 0.6, flaskeT: 0 },
    stadNeste: 0, publikumNeste: 0, meterNeste: 0, rekordSendt: false, startSendt: false,
    bobleT: -1e9, sisteOrd: [],
  };
  for (let i = 0; i < POOL_HINDER; i++) s.hinder.push(nyttHinder());
  for (let i = 0; i < POOL_MYNT; i++) s.mynt.push({ aktiv: false, x: 0, y: 0 });
  return s;
}

function ledig(pool) { for (let i = 0; i < pool.length; i++) if (!pool[i].aktiv) return pool[i]; return null; }

function settHinder(s, grp, type, form, x, y, w, h) {
  const o = ledig(s.hinder); if (!o) return null;
  o.aktiv = true; o.type = type; o.form = form; o.x = x; o.y = y; o.w = w; o.h = h;
  o.r = 0; o.y0 = y; o.a = 0; o.om = 0; o.fa = 0; o.nt = false;
  o.g = grp.g; o.gx = grp.gx; o.gw = grp.gw; o.cy = grp.cy; o.hol = grp.hol; o.gf = grp.gf; o.gd = grp.gd;
  return o;
}
function settMaase(s, grp, cx, y0, a) {
  const o = settHinder(s, grp, 'maase', 'sirkel', cx, y0, 0, 0); if (!o) return;
  o.r = MAASE_R; o.a = a; o.om = 2 + rnd(s, 'rngSpel') * 1.5; o.fa = rnd(s, 'rngSpel') * 6.283;
}

// Lagar neste hindergruppe med korridor (eksportert for invarianttestar)
export function _nyGruppe(s) {
  const g = s.gen, f = s.fart, hol = holVed(f);
  const gap = f * (1.3 + 0.3 * rnd(s, 'rngSpel'));
  const gx = g.nesteGx, gd = gx - g.forrigeGx;
  const lo = TAK + hol / 2 + 30, hi = GOLV - hol / 2 - 20;
  // |Δcy| ≤ 0,6·MAKS_VY·(avstand/fart) (krav) og strengare: 0,35·MAKS_VY·(glipe/fart)
  const maxD = Math.min(0.6 * MAKS_VY * gd / f, 0.35 * MAKS_VY * (gx - g.forrigeEnde) / f);
  let cy = g.forrigeCy + (2 * rnd(s, 'rngSpel') - 1) * maxD;
  cy = Math.min(hi, Math.max(lo, cy));
  const topp = cy - hol / 2, botn = cy + hol / 2;
  const a = 20 + rnd(s, 'rngSpel') * 30; // måse-amplitude ≤ 50
  const tv = rnd(s, 'rngSpel'), bv = rnd(s, 'rngSpel');
  const toppMaase = tv < 0.3 && topp - TAK >= 2 * (MAASE_R + a) + 4;
  const botnType = bv < 0.3 ? 'mast' : bv < 0.55 ? 'flaggstong' : bv < 0.8 ? 'hogspent' : 'maase';
  const bw = botnType === 'mast' ? 30 : botnType === 'flaggstong' ? 56 : botnType === 'hogspent' ? 200 : 2 * MAASE_R;
  const tw = toppMaase ? 2 * MAASE_R : 70;
  const grp = { g: ++g.gid, gx, gw: Math.max(tw, bw), cy, hol, gf: f, gd };
  // Toppen
  if (toppMaase) {
    for (let y0 = topp - MAASE_R - a - 4; y0 - MAASE_R - a >= TAK - 1; y0 -= 2 * (MAASE_R + a) + 10) settMaase(s, grp, gx + MAASE_R, y0, a);
  } else settHinder(s, grp, 'kran', 'rekt', gx, TAK, 70, topp - TAK);
  // Botnen
  if (botnType === 'maase') {
    for (let y0 = botn + MAASE_R + a + 4; y0 - MAASE_R - a < GOLV; y0 += 2 * (MAASE_R + a) + 10) settMaase(s, grp, gx + MAASE_R, y0, a);
  } else if (botnType === 'hogspent') {
    settHinder(s, grp, 'hogspent', 'rekt', gx, botn, 16, VERD.h - botn);
    settHinder(s, grp, 'hogspent', 'rekt', gx + 184, botn, 16, VERD.h - botn);
    settHinder(s, grp, 'hogspent', 'rekt', gx, botn, 200, 8);
  } else settHinder(s, grp, botnType, 'rekt', gx, botn, bw, VERD.h - botn);
  // Glipa før gruppa: saftflaske eller epleri langs korridorsenteret
  const x0 = g.forrigeEnde + 60, x1 = gx - 60, A = g.forrigeCy, B = cy;
  if (x1 - x0 >= 160) {
    const midX = (x0 + x1) / 2;
    const tPred = s.t + (midX - s.x - SPELAR_X) / f;
    if (tPred - g.flaskeT >= SAFT_INTERVALL + 0.5 && !s.flaske.aktiv) {
      s.flaske.aktiv = true; s.flaske.x = midX; s.flaske.y = (A + B) / 2; g.flaskeT = tPred;
    } else {
      g.myntAkk += MYNT_RATE;
      if (g.myntAkk >= 1) {
        g.myntAkk -= 1;
        const n = 6 + Math.floor(rnd(s, 'rngSpel') * 3), mønster = Math.floor(rnd(s, 'rngSpel') * 4);
        for (let i = 0; i < n; i++) {
          const u = i / (n - 1), sm = u * u * (3 - 2 * u), env = Math.sin(Math.PI * u) * 28;
          const off = mønster === 0 ? -env : mønster === 1 ? 0 : mønster === 2 ? env * Math.sin(4 * Math.PI * u) : (i % 2 ? env : -env) * 0.7;
          const m = ledig(s.mynt); if (!m) break;
          m.aktiv = true; m.x = x0 + (x1 - x0) * u; m.y = A + (B - A) * sm + off;
        }
      }
    }
  }
  g.forrigeGx = gx; g.forrigeEnde = gx + grp.gw; g.forrigeCy = cy; g.nesteGx = gx + grp.gw + gap;
  return grp;
}

const hend = (s, e) => { s.hendingar.push(e); };

function replikk(s, kat, alltid) {
  if (!s.sognaord) return;
  if (!alltid && s.t - s.bobleT < 5) return;
  const liste = ORD[kat]; if (!liste) return;
  let n = 0;
  for (let i = 0; i < liste.length; i++) if (s.sisteOrd.indexOf(liste[i].id) < 0) n++;
  if (!n) return;
  let k = Math.floor(rnd(s, 'rngOrd') * n);
  for (let i = 0; i < liste.length; i++) {
    const r = liste[i];
    if (s.sisteOrd.indexOf(r.id) >= 0) continue;
    if (k-- === 0) {
      s.boble = { id: r.id, tekst: r.tekst, sikker: r.sikker, t: s.t }; s.bobleT = s.t;
      s.sisteOrd.push(r.id); if (s.sisteOrd.length > 6) s.sisteOrd.shift();
      return;
    }
  }
}

// Avstand frå spelarsirkelen sin kant til hitboksen (85 % av sprite). Negativ = treff.
function glipe(o, px, py) {
  if (o.form === 'sirkel') return Math.hypot(o.x - px, o.y - py) - o.r * 0.85 - HITR;
  const hx = o.x + o.w * 0.075, hy = o.y + o.h * 0.075, hw = o.w * 0.85, hh = o.h * 0.85;
  const dx = Math.max(hx - px, 0, px - hx - hw), dy = Math.max(hy - py, 0, py - hy - hh);
  return Math.hypot(dx, dy) - HITR;
}
export const _glipe = glipe;

function substeg(s, hald) {
  s.t += SUB;
  s.fart = fartVed(s.t);
  s.x += s.fart * SUB;
  s.vy += (hald ? TYNGDE - OPPDRIFT : TYNGDE) * SUB;
  if (s.vy > MAKS_VY) s.vy = MAKS_VY; else if (s.vy < -MAKS_VY) s.vy = -MAKS_VY;
  s.y += s.vy * SUB;
  if (s.y < TAK + R) { s.y = TAK + R; s.vy = 0; } else if (s.y > GOLV - R) { s.y = GOLV - R; s.vy = 0; }
  s.uskadd = Math.max(0, s.uskadd - SUB);
  s.saftTid = Math.max(0, s.saftTid - SUB);

  while (s.gen.nesteGx < s.x + VERD.b + 400) _nyGruppe(s);
  const px = s.x + SPELAR_X, py = s.y;

  // Hinder: rørsle, opprydding, kollisjon
  let treff = null;
  for (let i = 0; i < s.hinder.length; i++) {
    const o = s.hinder[i]; if (!o.aktiv) continue;
    if (o.form === 'sirkel') o.y = o.y0 + o.a * Math.sin(o.om * s.t + o.fa);
    const høgre = o.form === 'sirkel' ? o.x + o.r : o.x + o.w;
    if (høgre < s.x - 60) { o.aktiv = false; continue; }
    if (o.x - px > 120 || px - høgre > 120) continue;
    const gl = glipe(o, px, py);
    if (gl < 0) { if (!treff) treff = o; }
    else if (gl <= 14 && !o.nt) { o.nt = true; hend(s, { type: 'nesten_treff' }); if (rnd(s, 'rngOrd') < 0.5) replikk(s, 'nesten_treff', false); }
  }
  if (treff && s.uskadd <= 0) {
    if (s.tropp > 0) {
      s.tropp--; s.uskadd = 1.5; hend(s, { type: 'lag_fell_ut' }); replikk(s, 'lag_fell_ut', false);
    } else {
      s.ferdig = true; s.arsak = treff.type; hend(s, { type: 'gameover', arsak: treff.type });
      replikk(s, 'go_' + treff.type, true);
    }
  }

  // Eple
  for (let i = 0; i < s.mynt.length; i++) {
    const m = s.mynt[i]; if (!m.aktiv) continue;
    if (m.x < s.x - 60) { m.aktiv = false; continue; }
    const dx = m.x - px, dy = m.y - py;
    if (dx * dx + dy * dy < (HITR + MYNT_R) * (HITR + MYNT_R)) {
      m.aktiv = false; s.myntar++; s.myntpoeng += s.saftTid > 0 ? 2 * MYNT_VERDI : MYNT_VERDI;
      hend(s, { type: 'mynt' });
      if (s.myntar % 10 === 0 && s.tropp < 5) { s.tropp++; hend(s, { type: 'lag_blir_med' }); replikk(s, 'lag_blir_med', false); }
      else if (rnd(s, 'rngOrd') < 0.2) replikk(s, 'mynt', false);
    }
  }
  // Saftflaske
  const fl = s.flaske;
  if (fl.aktiv) {
    if (fl.x < s.x - 60) fl.aktiv = false;
    else if (Math.hypot(fl.x - px, fl.y - py) < HITR + FLASKE_R) {
      fl.aktiv = false; s.saftTid = SAFT_TID; hend(s, { type: 'saft' }); replikk(s, 'saft', false);
    }
  }

  // Poeng og milepælar
  s.meter = Math.floor(s.x / 40);
  s.tilskodarar = s.meter + s.myntpoeng;
  while (s.meterNeste < METER_MERKE.length && s.meter >= METER_MERKE[s.meterNeste]) {
    hend(s, { type: 'meter', n: METER_MERKE[s.meterNeste++] }); replikk(s, 'meter', false);
  }
  while (s.publikumNeste < PUBLIKUM.length && s.tilskodarar >= PUBLIKUM[s.publikumNeste]) {
    const n = PUBLIKUM[s.publikumNeste++]; hend(s, { type: 'publikum', n }); replikk(s, 'publikum', n === 7025);
  }
  if (!s.rekordSendt && s.rekord > 0 && s.tilskodarar > s.rekord) {
    s.rekordSendt = true; hend(s, { type: 'rekord' }); replikk(s, 'rekord', true);
  }
  // Soner og stader
  const sone = Math.floor((s.x % LOOP_LENGD) / 8000);
  if (sone !== s.sone) { s.sone = sone; hend(s, { type: 'soneskifte', sone }); replikk(s, 'sone' + (sone + 1), false); }
  const mid = s.x * LAG[2].faktor + VERD.b / 2;
  while (s.stadNeste < STADER.length && mid >= STADER[s.stadNeste].sx) hend(s, { type: 'stad', id: STADER[s.stadNeste++].id });
}

export function step(s, inn, dt) {
  s.hendingar.length = 0;
  if (!s.startSendt) { s.startSendt = true; hend(s, { type: 'start' }); replikk(s, 'start', false); }
  if (s.ferdig) return s;
  if (!(dt > 0)) dt = 0; else if (dt > 1 / 30) dt = 1 / 30;
  s.akk += dt * 120;
  let n = Math.floor(s.akk + 1e-6);
  s.akk = Math.max(0, s.akk - n);
  const hald = !!(inn && inn.hald);
  while (n-- > 0 && !s.ferdig) substeg(s, hald);
  return s;
}

// FNV-1a over speltilstanden (utan replikkar, sognaord og hendingar)
export function hash(s) {
  const del = [s.t, s.x, s.fart, s.y, s.vy, s.uskadd, s.tropp, s.saftTid, s.myntar, s.myntpoeng, s.meter,
    s.tilskodarar, s.ferdig, s.arsak, s.sone, s.rngSpel, s.flaske, s.gen, s.stadNeste,
    s.hinder.map((o) => o.aktiv ? [o.type, o.x, o.y, o.w, o.h, o.nt] : 0), s.mynt.map((m) => m.aktiv ? [m.x, m.y] : 0)];
  const str = JSON.stringify(del);
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function referat(s) {
  const m = Math.round(s.t * 0.75);
  const minutt = m > 90 ? `90+${m - 90}` : String(m);
  const x = ARSAK_NAMN[s.arsak] || 'Fjøra';
  return { tekst: `Fjøraflyg 0–1 ${x} (${minutt}')`, minutt };
}
