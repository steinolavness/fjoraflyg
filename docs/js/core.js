// Fjøraflyg v2 – spelkjerne. DOM-fri og deterministisk: ingen Date, Math.random eller DOM.
// To seeda mulberry32-straumar: rngSpel (speltilstand) og rngOrd (berre replikkval).
import { ORD } from './ord.js';
import { ETAPPAR, HINDER, HINDERTYPAR, GRUNNTYPAR, SAMLE, KRAFT, STADER_DATA, LOOP_LENGD as LL } from './etappar.js';

export const VERD = Object.freeze({ b: 1280, h: 720 });
export const R = 26, HITR = 20, TAK = 60, GOLV = 650, SPELAR_X = 320;
export const TYNGDE = 1500, OPPDRIFT = 2900, MAKS_VY = 560, LOOP_LENGD = LL;
export const SUB = 1 / 120;
export const PUBLIKUM = [3013, 5622, 6000, 7025];
export const METER_MERKE = [500, 1000, 2000, 3000, 5000];
export const MAASE_R = 24, MYNT_R = 16, KRAFT_R = 18;
export const POOL_HINDER = 48, POOL_MYNT = 64, POOL_VARSEL = 8, POOL_PROSJ = 8, POOL_RAD = 16, POOL_VLOGG = 48;
export const MYNT_RATE = 0.05, PAUSE_RATE = 0.2; // del av glippene med samlerekkje i hovud- og pausefase (kalibrert mot 240 s)
export const KALIBRERING_MAAL = 240; // s til 7 025 for boten (snitt frø 1–10)
export const KRAFT_INTERVALL = 25, MAGNET_R = 220;
export { ETAPPAR, SAMLE, KRAFT };
// Parallakselag: breidd = faktor × LOOP_LENGD (heiltal)
export const LAG = Object.freeze([
  { id: 'himmel', faktor: 0.10, breidd: 7200 }, { id: 'fjellrygg', faktor: 0.25, breidd: 18000 },
  { id: 'stad', faktor: 0.60, breidd: 43200 }, { id: 'forgrunn', faktor: 1.00, breidd: 72000 },
]);
export const ETAPPE_START = ETAPPAR.reduce((a, e, i) => (a.push(i ? a[i - 1] + ETAPPAR[i - 1].lengd : 0), a), []);
export const STADER = Object.freeze(STADER_DATA.map((s) => ({ ...s, sx: ETAPPE_START[s.etappe] * 0.6 + s.dx })).sort((a, b) => a.sx - b.sx));
const TYPE_BIT = Object.fromEntries(HINDERTYPAR.map((t, i) => [t, 1 << i]));
const PROSJ = { fotball: { r: 14, vx: -520, n: 1 }, maaseflokk: { r: 16, vx: -380, n: 5 }, fly: { r: 20, vx: -300, n: 1 } };
export const FLOKK = [[0, 0], [26, -16], [26, 16], [52, -32], [52, 32]];

function rnd(s, k) {
  const a = (s[k] = (s[k] + 0x6D2B79F5) | 0);
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const fartMaal = (r, e) => Math.min(700, (260 + 50 * e) * Math.pow(1.08, r));
export const holVed = (f) => Math.max(190, 280 - 80 * (Math.max(f, 260) - 260) / 300);
// Kva etappe ein verdsposisjon høyrer til: {r, e, off}
export function etappeVed(x) {
  const r = Math.floor(x / LL), p = x - r * LL;
  let e = 5; for (let i = 1; i < 6; i++) if (p < ETAPPE_START[i]) { e = i - 1; break; }
  return { r, e, off: p - ETAPPE_START[e] };
}

function nyttHinder() {
  return { aktiv: false, type: '', form: 'rekt', x: 0, y: 0, w: 0, h: 0, r: 0, y0: 0, a: 0, om: 0, fa: 0, tOn: 0, tV: -1, tF: -1, vx: 0,
    g: 0, gx: 0, gw: 0, cy: 0, hol: 0, gf: 0, gd: 0, nt: false, intro: false };
}

export function lag(frø = 1, { rekord = 0, sognaord = true, oppdrag = null } = {}) {
  const f = (frø >>> 0) || 1;
  const s = {
    t: 0, x: 0, fart: fartMaal(0, 0), fartFra: fartMaal(0, 0), y: 360, vy: 0, uskadd: 0, tropp: 0, saftTid: 0,
    myntar: 0, poeng: 0, meter: 0, tilskodarar: 0, rekord, ferdig: false, arsak: null,
    runde: 0, etappe: 0, tInnEtappe: 0, fase: 'oppvarming', kombo: 1, komboSerie: 0, kraft: null, skjold: false,
    samla: Object.fromEntries(Object.keys(SAMLE).map((k) => [k, 0])), sett: 0,
    hinder: [], mynt: [], varsel: [], prosjektil: [], rader: [], vlogg: [], vloggI: 0,
    kraftObj: { aktiv: false, type: '', x: 0, y: 0 }, hendingar: [], boble: null,
    rngSpel: f | 0, rngOrd: (f ^ 0x9E3779B9) | 0, sognaord: !!sognaord, akk: 0,
    gen: { nesteGx: 1500, forrigeGx: 0, forrigeEnde: 500, forrigeCy: 360, gid: 0, myntAkk: 0.6, kraftT: 0, koe: [], koeE: -1, radId: 0, stopp: false, pE: -1 },
    stadNeste: 0, publikumNeste: 0, meterNeste: 0, rekordSendt: false, startSendt: false, bobleT: -1e9, sisteOrd: [],
    tur: { etappe: 1, samle: {}, rekkje: 0, streakX: 0, utantreff: 0, kraft: 0, kombo3: 0, nesten: 0 },
    oppdrag: (oppdrag || []).map((o) => ({ id: o.id, type: o.type, maal: o.maal, arg: o.arg || null, einTur: !!o.einTur, framdrift: o.framdrift || 0 })),
    oppdragFramdrift: {}, oppdragFerdig: [],
  };
  for (let i = 0; i < POOL_HINDER; i++) s.hinder.push(nyttHinder());
  for (let i = 0; i < POOL_MYNT; i++) s.mynt.push({ aktiv: false, x: 0, y: 0, type: 'eple', rad: -1 });
  for (let i = 0; i < POOL_VARSEL; i++) s.varsel.push({ aktiv: false, type: '', y: 0, tV: 0, tF: 0 });
  for (let i = 0; i < POOL_PROSJ; i++) s.prosjektil.push({ aktiv: false, type: '', x: 0, y: 0, vx: 0, r: 0, n: 1 });
  for (let i = 0; i < POOL_RAD; i++) s.rader.push({ aktiv: false, id: -1, n: 0, tekne: 0, verdi: 0, sisteX: 0 });
  for (let i = 0; i < POOL_VLOGG; i++) s.vlogg.push({ type: '', tV: -1, tF: -1 });
  for (const o of s.oppdrag) s.oppdragFramdrift[o.id] = o.einTur ? 0 : o.framdrift;
  return s;
}

const ledig = (pool) => { for (let i = 0; i < pool.length; i++) if (!pool[i].aktiv) return pool[i]; return null; };
const hend = (s, e) => { s.hendingar.push(e); };
function loggVarsel(s, type, tV, tF) { const v = s.vlogg[s.vloggI]; v.type = type; v.tV = tV; v.tF = tF; s.vloggI = (s.vloggI + 1) % POOL_VLOGG; }

function settHinder(s, grp, type, form, x, y, w, h) {
  const o = ledig(s.hinder); if (!o) return null;
  o.aktiv = true; o.type = type; o.form = form; o.x = x; o.y = y; o.w = w; o.h = h; o.r = 0; o.y0 = y; o.a = 0; o.om = 0; o.fa = 0;
  o.tOn = 0; o.tV = -1; o.tF = -1; o.vx = 0; o.nt = false; o.intro = grp.intro;
  o.g = grp.g; o.gx = grp.gx; o.gw = grp.gw; o.cy = grp.cy; o.hol = grp.hol; o.gf = grp.gf; o.gd = grp.gd;
  return o;
}
function maaseStabel(s, grp, frå, til, opp, a) {
  if (opp) { for (let y0 = frå - MAASE_R - a - 4; y0 - MAASE_R - a >= til - 1; y0 -= 2 * (MAASE_R + a) + 10) maase(s, grp, y0, a); }
  else { for (let y0 = frå + MAASE_R + a + 4; y0 - MAASE_R - a < til; y0 += 2 * (MAASE_R + a) + 10) maase(s, grp, y0, a); }
}
function maase(s, grp, y0, a) { const o = settHinder(s, grp, 'maase', 'sirkel', grp.gx + MAASE_R, y0, 0, 0); if (!o) return; o.r = MAASE_R; o.a = a; o.om = 2 + rnd(s, 'rngSpel') * 1.5; o.fa = rnd(s, 'rngSpel') * 6.283; }
const BREIDD = { kran: 70, mast: 30, flaggstong: 56, hogspent: 200, maase: 2 * MAASE_R, skilt: 90, tkrok: 180, tre: 60, fontene: 40, damp: 50, traakkemaskin: 110 };

// Tolkar éin gruppestreng frå mønsterbiblioteket
function tolk(str) {
  const m = { t: null, b: null, sp: null, side: null, p: null };
  let s2 = str;
  const pi = s2.indexOf('+'); if (pi >= 0) { m.p = s2.slice(pi + 1); s2 = s2.slice(0, pi); }
  if (s2[0] === '#') { const [sp, side] = s2.slice(1).split(':'); m.sp = sp; m.side = side; return m; }
  const [t, b] = s2.split('/'); m.t = t === '-' ? null : t; m.b = b === '-' ? null : b; return m;
}

// Vel neste mønster (eller tving etappe/indeks i testar) og legg gruppene i køen
export function _nyttMoenster(s, tvingE = -1, tvingI = -1) {
  const g = s.gen, pos = etappeVed(g.nesteGx), e = tvingE >= 0 ? tvingE : pos.e, et = ETAPPAR[e];
  const f = fartMaal(pos.r, e), varm = f * 5, pause = f * 4;
  let niv = 1;
  if (pos.off >= varm) niv = Math.min(5, 2 + Math.floor(3 * Math.min(0.999, (pos.off - varm) / Math.max(1, et.lengd - varm - pause))) + pos.r);
  let i = tvingI;
  if (i < 0) {
    let kand = et.moenster.filter((m) => m.n === niv); if (!kand.length) kand = et.moenster.filter((m) => m.n <= niv);
    const val = kand[Math.floor(rnd(s, 'rngSpel') * kand.length)]; i = et.moenster.indexOf(val);
  }
  g.koe = et.moenster[i].g.slice(); g.koeE = e;
  return { e, i, niv };
}

// Lagar neste hindergruppe med korridor
export function _nyGruppe(s) {
  const g = s.gen, pos = etappeVed(g.nesteGx), et = ETAPPAR[pos.e];
  const f = Math.max(s.fart, fartMaal(pos.r, pos.e));
  const varm = pos.off < f * 5, pause = et.lengd - pos.off < f * 4;
  let spec = { t: null, b: null, sp: null, side: null, p: null }, tom = pause || g.stopp;
  if (!tom) {
    if (!g.koe.length || g.koeE !== pos.e) _nyttMoenster(s);
    spec = tolk(g.koe.shift());
  }
  // Oppvarming: ingen nye hindertypar utover grunntypane
  const ny = (t) => t && !(s.sett & TYPE_BIT[t]);
  if (varm && !tom) {
    if (ny(spec.t) && !GRUNNTYPAR.includes(spec.t)) spec.t = 'kran';
    if (ny(spec.b) && !GRUNNTYPAR.includes(spec.b)) spec.b = 'mast';
    if (ny(spec.sp)) { spec.sp = null; spec.b = spec.b || 'mast'; }
    if (ny(spec.p)) spec.p = null;
  }
  // Ny hindertype kjem åleine, med 30 % ekstra hol
  let intro = null;
  for (const t of [spec.t, spec.b, spec.sp, spec.p]) if (ny(t)) { intro = t; break; }
  if (intro) {
    if (spec.t !== intro) spec.t = null; if (spec.b !== intro) spec.b = null;
    if (spec.sp !== intro) spec.sp = null; if (spec.p !== intro) spec.p = null;
  }
  let hol = holVed(f); if (intro) hol = Math.min(hol * 1.3, GOLV - TAK - 80);
  const gap = f * (1.3 + 0.3 * rnd(s, 'rngSpel'));
  const gx = g.nesteGx, gd = gx - g.forrigeGx;
  const maxD = Math.min(0.6 * MAKS_VY * gd / f, 0.35 * MAKS_VY * (gx - g.forrigeEnde) / f);
  const lo = TAK + hol / 2 + 30; let hi = GOLV - hol / 2 - 20;
  // Tråkkemaskina treng golvplass: trekk korridoren opp når Δcy-garantien tillèt det
  if (spec.b === 'traakkemaskin' && g.forrigeCy - maxD <= 600 - hol / 2) hi = Math.min(hi, 600 - hol / 2);
  let cy = Math.min(hi, Math.max(lo, g.forrigeCy + (2 * rnd(s, 'rngSpel') - 1) * maxD));
  const topp = cy - hol / 2, botn = cy + hol / 2;
  const a = 20 + rnd(s, 'rngSpel') * 30;
  if (spec.t === 'maase' && topp - TAK < 2 * (MAASE_R + a) + 4) spec.t = 'kran';
  if (spec.b === 'traakkemaskin' && botn > 600) { spec.b = 'tre'; if (intro === 'traakkemaskin') intro = ny('tre') ? 'tre' : null; }
  let gw = 0;
  if (spec.t) gw = Math.max(gw, BREIDD[spec.t]); if (spec.b) gw = Math.max(gw, BREIDD[spec.b]);
  if (spec.sp === 'flomlys') gw = Math.max(gw, Math.round(f * 1.4) + 100);
  if (spec.sp === 'snoefokk') gw = Math.max(gw, 260);
  const grp = { g: ++g.gid, gx, gw, cy, hol, gf: f, gd, intro: !!intro, tom };
  // Toppen
  if (spec.t === 'kran') settHinder(s, grp, 'kran', 'rekt', gx, TAK, 70, topp - TAK);
  else if (spec.t === 'maase') maaseStabel(s, grp, topp, TAK, true, a);
  else if (spec.t === 'tkrok') settHinder(s, grp, 'tkrok', 'rekt', gx, TAK, 180, topp - TAK);
  else if (spec.t === 'skilt') {
    const L = topp - TAK - 26; const o = settHinder(s, grp, 'skilt', 'sirkel', gx + 45, TAK + L, 0, 0);
    if (o) { o.r = 22; o.y0 = TAK; o.a = L; o.om = 2.2; o.fa = rnd(s, 'rngSpel') * 6.283; }
  }
  // Botnen
  if (spec.b === 'maase') maaseStabel(s, grp, botn, GOLV, false, a);
  else if (spec.b === 'hogspent') {
    settHinder(s, grp, 'hogspent', 'rekt', gx, botn, 16, VERD.h - botn); settHinder(s, grp, 'hogspent', 'rekt', gx + 184, botn, 16, VERD.h - botn);
    settHinder(s, grp, 'hogspent', 'rekt', gx, botn, 200, 8);
  } else if (spec.b === 'fontene' || spec.b === 'damp') {
    const o = settHinder(s, grp, spec.b, 'rekt', gx, botn, BREIDD[spec.b], VERD.h - botn);
    if (o) { const d = HINDER[spec.b]; o.tOn = s.t + d.av; o.tV = o.tOn - d.varsel; o.tF = o.tOn; loggVarsel(s, spec.b, o.tV, o.tF); }
  } else if (spec.b === 'traakkemaskin') settHinder(s, grp, 'traakkemaskin', 'rekt', gx, 600, 110, 80);
  else if (spec.b) settHinder(s, grp, spec.b, 'rekt', gx, botn, BREIDD[spec.b], VERD.h - botn);
  // Spesial
  if (spec.sp === 'flomlys') {
    const hy = spec.side === 't' ? (TAK + topp) / 2 : (botn + GOLV) / 2;
    settHinder(s, grp, 'flomlys', 'rekt', gx, hy - 8, gw, 16);
  } else if (spec.sp === 'snoefokk') {
    const o = settHinder(s, grp, 'snoefokk', 'rekt', gx, TAK, 260, GOLV - TAK); if (o) o.a = spec.side === 'u' ? -600 : 600;
  }
  if (spec.p) { const o = settHinder(s, grp, spec.p, 'utlysar', gx, 0, 0, 0); if (o) o.a = 1; }
  for (const t of [spec.t, spec.b, spec.sp, spec.p]) if (t) s.sett |= TYPE_BIT[t];
  if (intro) { hend(s, { type: 'ny_hindertype', hinder: intro }); replikk(s, 'ny_hinder', true); }
  // Glipa før gruppa: kraftobjekt eller samlerekkje langs korridorsenteret
  const x0 = g.forrigeEnde + 60, x1 = gx - 60, A = g.forrigeCy, B = cy;
  if (x1 - x0 >= 160) {
    const midX = (x0 + x1) / 2, tPred = s.t + (midX - s.x - SPELAR_X) / f;
    if (!tom && tPred - g.kraftT >= KRAFT_INTERVALL && !s.kraftObj.aktiv && !s.kraft) {
      const kl = et.kraft; const ko = s.kraftObj; ko.aktiv = true; ko.type = kl[Math.floor(rnd(s, 'rngSpel') * kl.length)];
      ko.x = midX; ko.y = (A + B) / 2; g.kraftT = tPred;
    } else {
      // Første rekkje i kvar pausefase er alltid den sjeldnaste typen i etappa (alle typar blir synlege)
      const pk = pos.r * 6 + pos.e, førstePause = tom && !g.stopp && g.pE !== pk;
      g.myntAkk += tom ? PAUSE_RATE : MYNT_RATE;
      if (g.myntAkk >= 1 || førstePause) {
        if (førstePause) g.pE = pk; else g.myntAkk -= 1;
        let type = et.samle[0][0]; const rr = rnd(s, 'rngSpel'); let acc = 0;
        for (const [t2, w] of et.samle) { acc += w; if (rr < acc) { type = t2; break; } }
        if (førstePause) for (const [t2] of et.samle) if (s.samla[t2] <= s.samla[type]) type = t2; // minst samla type i etappa
        const n = 6 + Math.floor(rnd(s, 'rngSpel') * 3), mønster = Math.floor(rnd(s, 'rngSpel') * 4), amp = type === 'morell' ? 55 : 28;
        const rad = ledig(s.rader);
        if (rad) { rad.aktiv = true; rad.id = ++g.radId; rad.n = 0; rad.tekne = 0; rad.verdi = 0; rad.sisteX = x1; }
        for (let i = 0; i < n; i++) {
          const u = i / (n - 1), sm = u * u * (3 - 2 * u), env = Math.sin(Math.PI * u) * amp;
          const off = mønster === 0 ? -env : mønster === 1 ? 0 : mønster === 2 ? env * Math.sin(4 * Math.PI * u) : (i % 2 ? env : -env) * 0.7;
          const m = ledig(s.mynt); if (!m) break;
          m.aktiv = true; m.x = x0 + (x1 - x0) * u; m.y = A + (B - A) * sm + off; m.type = type; m.rad = rad ? rad.id : -1; if (rad) rad.n++;
        }
      }
    }
  }
  g.forrigeGx = gx; g.forrigeEnde = gx + gw; g.forrigeCy = cy; g.nesteGx = gx + gw + gap;
  return grp;
}

function replikk(s, kat, alltid) {
  if (!s.sognaord) return;
  if (!alltid && s.t - s.bobleT < 5) return;
  const liste = ORD[kat]; if (!liste) return;
  let n = 0; for (let i = 0; i < liste.length; i++) if (s.sisteOrd.indexOf(liste[i].id) < 0) n++;
  if (!n) return;
  let k = Math.floor(rnd(s, 'rngOrd') * n);
  for (let i = 0; i < liste.length; i++) {
    const r = liste[i]; if (s.sisteOrd.indexOf(r.id) >= 0) continue;
    if (k-- === 0) {
      s.boble = { id: r.id, tekst: r.tekst, sikker: r.sikker, kjelde: r.kjelde, t: s.t }; s.bobleT = s.t;
      s.sisteOrd.push(r.id); if (s.sisteOrd.length > 6) s.sisteOrd.shift(); return;
    }
  }
}

// Avstand frå kanten av spelarsirkelen til hitboksen (85 % av sprite). Negativ = treff.
function glipe(o, px, py) {
  if (o.form === 'sirkel') return Math.hypot(o.x - px, o.y - py) - o.r * 0.85 - HITR;
  const hx = o.x + o.w * 0.075, hy = o.y + o.h * 0.075, hw = o.w * 0.85, hh = o.h * 0.85;
  const dx = Math.max(hx - px, 0, px - hx - hw), dy = Math.max(hy - py, 0, py - hy - hh);
  return Math.hypot(dx, dy) - HITR;
}
export const _glipe = glipe;
// Er hinderet farleg no? (varsel-typar er ufarlege før tF, pulserande berre i på-fasen)
export function farleg(o, t) {
  const d = HINDER[o.type];
  if (d.ufarleg || o.form === 'utlysar') return false;
  if (o.type === 'fontene' || o.type === 'damp') { if (t < o.tOn) return false; return ((t - o.tOn) % (d.paa + d.av)) < d.paa; }
  if (o.type === 'flomlys') return o.tF >= 0 && t >= o.tF && t < o.tF + d.aktiv;
  if (o.type === 'traakkemaskin') return o.tF >= 0 && t >= o.tF;
  return true;
}
const uskadeleg = (s) => s.kraft && (s.kraft.type === 'supporterbuss' || s.kraft.type === 'maonaskin' || s.kraft.type === 'fjordbaot');

function treff(s, type) {
  if (s.uskadd > 0 || uskadeleg(s)) return;
  if (s.komboSerie > 0) { s.komboSerie = 0; s.kombo = 1; hend(s, { type: 'kombo_brot' }); }
  s.tur.streakX = s.x;
  if (s.skjold) { s.skjold = false; s.uskadd = 1.5; hend(s, { type: 'skjold_brote' }); return; }
  if (s.tropp > 0) { s.tropp--; s.uskadd = 1.5; hend(s, { type: 'lag_fell_ut' }); replikk(s, 'lag_fell_ut', false); return; }
  s.ferdig = true; s.arsak = type; hend(s, { type: 'gameover', arsak: type }); replikk(s, 'go_' + type, true);
}

function taKraft(s, type) {
  const d = KRAFT[type]; s.tur.kraft++;
  // Regnjakka blir eit varig skjold (s.skjold) og opptek ikkje kraftplassen
  if (type === 'regnjakke') s.skjold = true; else s.kraft = { type, tid: d.tid };
  if (type === 'saft') s.saftTid = d.tid;
  const px = s.x + SPELAR_X;
  for (const o of s.hinder) if (o.aktiv && o.form !== 'utlysar' && o.x + (o.w || 0) > px - 60 && o.x < px + 600) o.aktiv = false;
  for (const p of s.prosjektil) p.aktiv = false; for (const v of s.varsel) v.aktiv = false;
  hend(s, { type: 'kraft_start', kraft: type }); if (type === 'saft') hend(s, { type: 'saft' });
  replikk(s, 'kraft', false);
}

function oppdatarOppdrag(s) {
  const tu = s.tur;
  for (let i = 0; i < s.oppdrag.length; i++) {
    const o = s.oppdrag[i]; let v = 0;
    switch (o.type) {
      case 'etappe': v = tu.etappe; break;
      case 'samle': v = tu.samle[o.arg] || 0; break;
      case 'rekkje': v = tu.rekkje; break;
      case 'utantreff': v = tu.utantreff; break;
      case 'kraft': v = tu.kraft; break;
      case 'kombo3': v = tu.kombo3; break;
      case 'nesten': v = tu.nesten; break;
      case 'tilsk': v = s.tilskodarar; break;
    }
    const tot = o.einTur || o.type === 'etappe' || o.type === 'tilsk' || o.type === 'utantreff' ? v : o.framdrift + v;
    s.oppdragFramdrift[o.id] = tot;
    if (tot >= o.maal && s.oppdragFerdig.indexOf(o.id) < 0) {
      s.oppdragFerdig.push(o.id); hend(s, { type: 'oppdrag_ferdig', id: o.id }); replikk(s, 'oppdrag', false);
    }
  }
}

function substeg(s, hald) {
  s.t += SUB; s.tInnEtappe += SUB;
  // Etappe, runde og fart i trinn (glir over 2 s)
  const pos = etappeVed(s.x);
  if (pos.e !== s.etappe || pos.r !== s.runde) {
    s.etappe = pos.e; s.runde = pos.r; s.tInnEtappe = 0; s.fartFra = s.fart;
    hend(s, { type: 'etappe', n: pos.e, runde: pos.r }); replikk(s, 'etappe' + (pos.e + 1), false);
    s.tur.etappe = Math.max(s.tur.etappe, pos.r * 6 + pos.e + 1);
  }
  const maal = fartMaal(s.runde, s.etappe);
  s.fart = s.fartFra + (maal - s.fartFra) * Math.min(1, s.tInnEtappe / 2);
  const fase = s.tInnEtappe < 5 ? 'oppvarming' : ETAPPAR[s.etappe].lengd - pos.off < maal * 4 ? 'pause' : 'hovud';
  if (fase !== s.fase) { s.fase = fase; hend(s, { type: 'fase', fase }); }
  s.x += s.fart * SUB;
  const baot = s.kraft && s.kraft.type === 'fjordbaot';
  let akk = baot ? TYNGDE : (hald ? TYNGDE - OPPDRIFT : TYNGDE);
  const px = s.x + SPELAR_X;
  // Snøfokk skubbar (ikkje dødeleg)
  for (let i = 0; i < s.hinder.length; i++) { const o = s.hinder[i]; if (o.aktiv && o.type === 'snoefokk' && px >= o.x && px <= o.x + o.w) akk += o.a; }
  s.vy += akk * SUB;
  if (baot && hald && s.y >= GOLV - R - 1) s.vy = -650;
  if (s.vy > MAKS_VY) s.vy = MAKS_VY; else if (s.vy < -MAKS_VY) s.vy = -MAKS_VY;
  s.y += s.vy * SUB;
  if (s.y < TAK + R) { s.y = TAK + R; s.vy = 0; } else if (s.y > GOLV - R) { s.y = GOLV - R; s.vy = 0; }
  s.uskadd = Math.max(0, s.uskadd - SUB);
  s.saftTid = Math.max(0, s.saftTid - SUB);
  if (s.kraft && s.kraft.tid !== null) { s.kraft.tid -= SUB; if (s.kraft.tid <= 0) { hend(s, { type: 'kraft_slutt', kraft: s.kraft.type }); s.kraft = null; } }

  while (s.gen.nesteGx < s.x + VERD.b + 400) _nyGruppe(s);
  const py = s.y;

  // Hinder: rørsle, utløysing av varsel, opprydding, kollisjon
  let treffType = null;
  for (let i = 0; i < s.hinder.length; i++) {
    const o = s.hinder[i]; if (!o.aktiv) continue;
    if (o.type === 'maase') o.y = o.y0 + o.a * Math.sin(o.om * s.t + o.fa);
    else if (o.type === 'skilt') { const th = 0.4363 * Math.sin(o.om * s.t + o.fa); o.x = o.gx + 45 + o.a * Math.sin(th); o.y = o.y0 + o.a * Math.cos(th); }
    if (o.form === 'utlysar') {
      if (o.x <= s.x + VERD.b && s.fase !== 'pause') { lysUt(s, o.type); o.aktiv = false; }
      continue;
    }
    if (o.type === 'flomlys' && o.tF < 0 && px >= o.x - s.fart * 1.3) { o.tV = s.t; o.tF = s.t + HINDER.flomlys.varsel; loggVarsel(s, 'flomlys', o.tV, o.tF); hend(s, { type: 'varsel', varsel: 'flomlys' }); }
    if (o.type === 'traakkemaskin') {
      if (o.tF < 0 && px >= o.x - s.fart * 1.6) { o.tV = s.t; o.tF = s.t + HINDER.traakkemaskin.varsel; loggVarsel(s, 'traakkemaskin', o.tV, o.tF); hend(s, { type: 'varsel', varsel: 'traakkemaskin' }); }
      if (o.tF >= 0 && s.t >= o.tF && o.x > o.gx - 100) o.x -= 100 * SUB;
    }
    const høgre = o.form === 'sirkel' ? o.x + o.r : o.x + o.w;
    if (høgre < s.x - 60) { o.aktiv = false; continue; }
    if (o.x - px > 140 || px - høgre > 140) continue;
    if (!farleg(o, s.t)) continue;
    const gl = glipe(o, px, py);
    if (gl < 0) { if (!treffType) treffType = o.type; }
    else if (gl <= 14 && !o.nt) { o.nt = true; s.tur.nesten++; hend(s, { type: 'nesten_treff' }); if (rnd(s, 'rngOrd') < 0.5) replikk(s, 'nesten_treff', false); }
  }
  // Varsel → prosjektil
  for (let i = 0; i < s.varsel.length; i++) {
    const v = s.varsel[i]; if (!v.aktiv || s.t < v.tF) continue;
    v.aktiv = false; const p = ledig(s.prosjektil); if (!p) continue; const d = PROSJ[v.type];
    p.aktiv = true; p.type = v.type; p.x = s.x + VERD.b + 40; p.y = v.y; p.vx = d.vx; p.r = d.r; p.n = d.n;
  }
  for (let i = 0; i < s.prosjektil.length; i++) {
    const p = s.prosjektil[i]; if (!p.aktiv) continue;
    p.x += p.vx * SUB; if (p.x < s.x - 120) { p.aktiv = false; continue; }
    for (let k = 0; k < p.n; k++) {
      const bx = p.x + FLOKK[k][0], by = p.y + FLOKK[k][1];
      if (Math.hypot(bx - px, by - py) < p.r * 0.85 + HITR) { if (!treffType) treffType = p.type; }
    }
  }
  if (treffType) treff(s, treffType);
  if (s.ferdig) return;

  // Samleobjekt (magnet under fruktkorg/supporterbuss)
  const magnet = s.kraft && (s.kraft.type === 'fruktkorg' || s.kraft.type === 'supporterbuss');
  const mult = (s.saftTid > 0 || (s.kraft && s.kraft.type === 'supporterbuss')) ? 2 : 1;
  for (let i = 0; i < s.mynt.length; i++) {
    const m = s.mynt[i]; if (!m.aktiv) continue;
    let dx = m.x - px, dy = m.y - py;
    if (magnet && dx * dx + dy * dy < MAGNET_R * MAGNET_R) { const d = Math.hypot(dx, dy) || 1; m.x -= dx / d * 900 * SUB; m.y -= dy / d * 900 * SUB; dx = m.x - px; dy = m.y - py; }
    if (m.x < s.x - 60) { m.aktiv = false; continue; }
    if (dx * dx + dy * dy < (HITR + MYNT_R) * (HITR + MYNT_R)) {
      m.aktiv = false; s.myntar++; const verdi = SAMLE[m.type] * s.kombo * mult;
      s.poeng += verdi; s.samla[m.type]++; s.tur.samle[m.type] = (s.tur.samle[m.type] || 0) + 1;
      hend(s, { type: 'samle', samle: m.type, verdi });
      for (let k = 0; k < s.rader.length; k++) {
        const r = s.rader[k]; if (!r.aktiv || r.id !== m.rad) continue;
        r.tekne++; r.verdi += verdi;
        if (r.tekne >= r.n) {
          r.aktiv = false; s.poeng += Math.round(r.verdi * 0.5); s.tur.rekkje++; hend(s, { type: 'rekkje_full' });
          s.komboSerie++; const nk = Math.min(3, 1 + Math.floor(s.komboSerie / 3));
          if (nk > s.kombo) { s.kombo = nk; hend(s, { type: 'kombo', n: nk }); replikk(s, 'kombo', false); if (nk === 3) s.tur.kombo3++; }
        }
      }
      if (s.myntar % 10 === 0 && s.tropp < 5) { s.tropp++; hend(s, { type: 'lag_blir_med' }); replikk(s, 'lag_blir_med', false); }
      else if (rnd(s, 'rngOrd') < 0.2) replikk(s, 'samle', false);
    }
  }
  for (let k = 0; k < s.rader.length; k++) {
    const r = s.rader[k];
    if (r.aktiv && r.sisteX < px - 40) {
      r.aktiv = false;
      if (s.komboSerie > 0) { s.komboSerie = 0; s.kombo = 1; hend(s, { type: 'kombo_brot' }); replikk(s, 'kombo_brot', false); }
    }
  }
  const ko = s.kraftObj;
  if (ko.aktiv) {
    if (ko.x < s.x - 60) ko.aktiv = false;
    else if (Math.hypot(ko.x - px, ko.y - py) < HITR + KRAFT_R) { ko.aktiv = false; taKraft(s, ko.type); }
  }

  // Poeng og milepælar
  s.meter = Math.floor(s.x / 40);
  s.tilskodarar = s.meter + s.poeng;
  s.tur.utantreff = Math.max(s.tur.utantreff, Math.floor((s.x - s.tur.streakX) / 40));
  while (s.meterNeste < METER_MERKE.length && s.meter >= METER_MERKE[s.meterNeste]) { hend(s, { type: 'meter', n: METER_MERKE[s.meterNeste++] }); replikk(s, 'meter', false); }
  while (s.publikumNeste < PUBLIKUM.length && s.tilskodarar >= PUBLIKUM[s.publikumNeste]) {
    const n = PUBLIKUM[s.publikumNeste++]; hend(s, { type: 'publikum', n }); replikk(s, 'publikum', n === 7025);
  }
  if (!s.rekordSendt && s.rekord > 0 && s.tilskodarar > s.rekord) { s.rekordSendt = true; hend(s, { type: 'rekord' }); replikk(s, 'rekord', true); }
  const mid = s.x * LAG[2].faktor + VERD.b / 2;
  while (s.stadNeste < STADER.length && mid >= STADER[s.stadNeste].sx) hend(s, { type: 'stad', id: STADER[s.stadNeste++].id });
  if (s.oppdrag.length) oppdatarOppdrag(s);
}

// Prosjektil: varsel no, farleg etter varseltida
function lysUt(s, type) {
  for (const v of s.varsel) if (v.aktiv) return; // aldri to prosjektilvarsel samstundes
  const v = ledig(s.varsel); if (!v) return;
  v.aktiv = true; v.type = type; v.tV = s.t; v.tF = s.t + HINDER[type].varsel;
  v.y = type === 'fly' ? TAK + 24 : Math.min(GOLV - R, Math.max(TAK + R, s.y));
  loggVarsel(s, type, v.tV, v.tF); hend(s, { type: 'varsel', varsel: type }); replikk(s, 'varsel', false);
}

export function step(s, inn, dt) {
  s.hendingar.length = 0;
  if (!s.startSendt) { s.startSendt = true; hend(s, { type: 'start' }); hend(s, { type: 'etappe', n: 0, runde: 0 }); replikk(s, 'start', false); }
  if (s.ferdig) return s;
  if (!(dt > 0)) dt = 0; else if (dt > 1 / 30) dt = 1 / 30;
  s.akk += dt * 120;
  let n = Math.floor(s.akk + 1e-6); s.akk = Math.max(0, s.akk - n);
  const hald = !!(inn && inn.hald);
  while (n-- > 0 && !s.ferdig) substeg(s, hald);
  return s;
}

// FNV-1a over speltilstanden (utan replikkar, sognaord, oppdrag og hendingar)
export function hash(s) {
  const del = [s.t, s.x, s.fart, s.y, s.vy, s.uskadd, s.tropp, s.saftTid, s.myntar, s.poeng, s.meter, s.tilskodarar, s.ferdig, s.arsak,
    s.runde, s.etappe, s.fase, s.kombo, s.komboSerie, s.kraft, s.skjold, s.samla, s.sett, s.rngSpel, s.kraftObj, s.gen, s.stadNeste,
    s.hinder.map((o) => (o.aktiv ? [o.type, o.x, o.y, o.w, o.h, o.nt, o.tF] : 0)), s.mynt.map((m) => (m.aktiv ? [m.x, m.y, m.type] : 0)),
    s.varsel.map((v) => (v.aktiv ? [v.type, v.y, v.tF] : 0)), s.prosjektil.map((p) => (p.aktiv ? [p.type, p.x, p.y] : 0))];
  const str = JSON.stringify(del);
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function referat(s) {
  const m = Math.round(s.t * 0.75), minutt = m > 90 ? `90+${m - 90}` : String(m);
  const x = (HINDER[s.arsak] && HINDER[s.arsak].namn) || 'Fjøra';
  return { tekst: `Fjøraflyg 0–1 ${x} (${minutt}') – etappe ${s.etappe + 1}, runde ${s.runde + 1}`, minutt };
}
