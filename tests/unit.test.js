// Fjøraflyg v2 – einingstestar (node:test). Køyr: node --test tests/unit.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as C from '../docs/js/core.js';
import { ORD, ALLE, UTTRYKK } from '../docs/js/ord.js';
import * as E from '../docs/js/etappar.js';
import * as St from '../docs/js/store.js';

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { SPELAR_X, HITR, TAK, GOLV, MAKS_VY } = C;
const LL = C.LOOP_LENGD, ALLE_BITS = (1 << E.HINDERTYPAR.length) - 1;

// ---------- Autopilot (PD/bang-bang mot korridorsenter og samleobjekt, unngår varselsoner). Same kode blir injisert i e2e. ----------
// BOT-START
function lagBot(C) {
  const { SPELAR_X, HITR, TYNGDE, OPPDRIFT, TAK, GOLV, R } = C;
  const BAND = { fotball: 46, maaseflokk: 72, fly: 50 };
  return function bot(s) {
    const px = s.x + SPELAR_X;
    let g = null, fokk = 0;
    for (const o of s.hinder) {
      if (!o.aktiv || o.form === 'utlysar') continue;
      if (o.type === 'snoefokk' && px >= o.x - 10 && px <= o.x + o.w) fokk = o.a;
      if (o.gx + o.gw + HITR > px && (!g || o.gx < g.gx)) g = o;
    }
    let T = g ? g.cy : 360;
    if (!(g && px + HITR + 40 > g.gx)) {
      const lx = px + s.fart * 0.06; let a = null, b = null;
      for (const c of s.mynt) if (c.aktiv && (!g || c.x < g.gx)) {
        if (c.x <= lx && c.x > px - 40 && (!a || c.x > a.x)) a = c;
        if (c.x > lx && (!b || c.x < b.x)) b = c;
      }
      const f = s.kraftObj;
      if (f.aktiv && (!g || f.x < g.gx) && f.x > px - 40 && (!b || f.x < b.x)) b = f;
      if (a && b) T = a.y + (b.y - a.y) * (lx - a.x) / (b.x - a.x); else if (b) T = b.y; else if (a) T = a.y;
    }
    const lo = g ? g.cy - g.hol / 2 + HITR + 6 : TAK + R, hi = g ? g.cy + g.hol / 2 - HITR - 6 : GOLV - R;
    const fare = [], VX = { fotball: 520, maaseflokk: 380, fly: 300 };
    for (const v of s.varsel) if (v.aktiv) fare.push([v.y, BAND[v.type], v.tF - s.t + 1000 / (s.fart + VX[v.type])]);
    for (const p of s.prosjektil) if (p.aktiv && p.x > px - 90) fare.push([p.y, BAND[p.type], (p.x - px) / (s.fart + VX[p.type])]);
    for (const [ty, band, ta] of fare) {
      const vilOpp = ta > 0.5 ? ty - lo > hi - ty : s.y < ty;
      if (Math.abs(T - ty) < band || vilOpp !== (T < ty)) {
        const c1 = ty - band, c2 = ty + band;
        if (vilOpp && c1 >= TAK + R) T = c1; else if (!vilOpp && c2 <= GOLV - R) T = c2; else T = vilOpp ? c2 : c1;
      }
    }
    if (s.kraft && s.kraft.type === 'fjordbaot') return T < s.y - 40 && s.y >= GOLV - R - 1;
    const aNed = TYNGDE + fokk, aOpp = OPPDRIFT - TYNGDE - fokk, v = s.vy, y = s.y + v / 60;
    const stopp = v > 0 ? y + v * v / (2 * Math.max(200, aOpp)) : y - v * v / (2 * Math.max(200, aNed));
    return stopp > T;
  };
}
// BOT-SLUTT
const bot = lagBot(C);
function køyrBot(s, maksT, påHending) {
  const t0 = s.t;
  while (!s.ferdig && s.t < t0 + maksT) { C.step(s, { hald: bot(s) }, 1 / 60); if (påHending) for (const e of s.hendingar) påHending(e, s); }
  return s;
}
const holMin = (f) => Math.max(190, 280 - 80 * (Math.max(f, 260) - 260) / 300); // testen sitt eige krav
const fartTest = (r, e) => Math.min(700, (260 + 50 * e) * 1.08 ** r);
const VARSEL_MIN = 0.8;
function utanGenerator(s) { s.gen.nesteGx = 1e12; for (const o of s.hinder) o.aktiv = false; for (const m of s.mynt) m.aktiv = false; s.kraftObj.aktiv = false; }
function plasserHinder(s, type) { const o = s.hinder.find((h) => !h.aktiv); Object.assign(o, { aktiv: true, type, form: 'rekt', x: s.x + SPELAR_X - 10, y: s.y - 10, y0: s.y - 10, a: 0, gx: s.x + SPELAR_X - 55, w: 20, h: 20, nt: false, tF: 0, tOn: 0 }); return o; }
function plasserMynt(s, type = 'eple', rad = -1) { const m = s.mynt.find((c) => !c.aktiv); Object.assign(m, { aktiv: true, x: s.x + SPELAR_X, y: s.y, type, rad }); }
// Plasser tilstanden midt i hovudfasen av etappe e i runde r
function plasser(s, r, e, sett = ALLE_BITS) {
  const x = r * LL + C.ETAPPE_START[e] + E.ETAPPAR[e].lengd * 0.45;
  Object.assign(s, { x, runde: r, etappe: e, fart: C.fartMaal(r, e), fartFra: C.fartMaal(r, e), tInnEtappe: 10, sett, stadNeste: C.STADER.length, meterNeste: 9, y: 360, vy: 0 });
  Object.assign(s.gen, { nesteGx: x + 1500, forrigeGx: x, forrigeEnde: x + 500, forrigeCy: 360, koe: [], koeE: -1 });
  s.startSendt = true;
}
function sjekkGruppe(s, g, før) {
  assert.ok(g.hol >= holMin(g.gf) - 1e-9, `hol ${g.hol} < min ved fart ${g.gf}`);
  assert.ok(g.gd >= g.gf * 1.1 - 1e-9, `avstand ${g.gd}`);
  assert.ok(Math.abs(g.cy - før) <= 0.6 * MAKS_VY * (g.gd / g.gf) + 1e-9, 'Δcy for stor');
  const lo = g.cy - g.hol / 2, hi = g.cy + g.hol / 2;
  assert.ok(lo >= TAK && hi <= GOLV, 'hol utanfor spelområdet');
  for (const o of s.hinder) {
    if (!o.aktiv || o.g !== g.g || o.form === 'utlysar' || o.type === 'snoefokk') continue;
    let y0, y1;
    if (o.type === 'skilt') { y0 = o.y0; y1 = o.y0 + o.a + o.r; }
    else if (o.form === 'sirkel') { y0 = o.y0 - o.r - o.a; y1 = o.y0 + o.r + o.a; }
    else { y0 = o.y; y1 = o.y + o.h; }
    assert.ok(y1 <= lo + 1e-9 || y0 >= hi - 1e-9, `hinder ${o.type} i korridoren (${y0}–${y1} mot ${lo}–${hi})`);
    if (o.type === 'maase') assert.ok(o.a <= 50);
  }
}

// ---------------------------------- U1 ----------------------------------
test('U1 determinisme, Sognaord-uavhengig hash, fast pool, ingen NaN', () => {
  const køyr = (hz) => { const s = C.lag(42); for (let i = 0; i < 20 * hz; i++) C.step(s, { hald: Math.floor((i * 2) / hz) % 2 === 0 }, 1 / hz); return C.hash(s); };
  const h30 = køyr(30); assert.equal(køyr(60), h30); assert.equal(køyr(120), h30);
  for (const frø of [7, 99]) {
    const a = C.lag(frø, { sognaord: true }), b = C.lag(frø, { sognaord: false });
    for (let i = 0; i < 3600; i++) { C.step(a, { hald: bot(a) }, 1 / 60); C.step(b, { hald: bot(b) }, 1 / 60); if (i % 60 === 0) assert.equal(C.hash(a), C.hash(b)); }
    assert.equal(C.hash(a), C.hash(b)); assert.equal(b.boble, null);
  }
  const s = C.lag(5); const ref = ['hinder', 'mynt', 'varsel', 'prosjektil', 'rader', 'vlogg'].map((k) => [k, s[k].slice()]);
  for (let i = 0; i < 10000 && !s.ferdig; i++) C.step(s, { hald: bot(s) }, 1 / 60);
  for (const [k, arr] of ref) { assert.equal(s[k].length, arr.length, k); assert.ok(s[k].every((o, i) => o === arr[i]), k); }
  let r = C.lag(1), frø = 1, x = 123456789;
  const tilf = () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) / 4294967296; };
  for (let i = 0; i < 20000; i++) {
    const dt = tilf() < 0.05 ? [0, -1, NaN, 5][Math.floor(tilf() * 4)] : tilf() * 0.1;
    C.step(r, { hald: tilf() < 0.5 }, dt);
    for (const k of ['t', 'x', 'y', 'vy', 'fart', 'tilskodarar', 'uskadd', 'saftTid', 'poeng']) assert.ok(Number.isFinite(r[k]), `${k} ikkje endeleg`);
    for (const o of r.hinder) if (o.aktiv) assert.ok(Number.isFinite(o.x) && Number.isFinite(o.y));
    if (r.ferdig) r = C.lag(++frø);
  }
});

// ---------------------------------- U2 ----------------------------------
test('U2 korridorinvariantar (1000 frø), overleving ved maksfart og kalibrering', () => {
  for (let frø = 1; frø <= 1000; frø++) {
    const s = C.lag(frø); s.sett = ALLE_BITS;
    for (let k = 0; k < 24; k++) {
      const r = k % 4, e = (k + frø) % 6; plasser(s, r, e); s.gen.forrigeCy = 200 + (k * 37 % 300);
      for (const o of s.hinder) o.aktiv = false; for (const m of s.mynt) m.aktiv = false; s.kraftObj.aktiv = false;
      for (let j = 0; j < 3; j++) { const før = s.gen.forrigeCy; const g = C._nyGruppe(s); sjekkGruppe(s, g, før); }
    }
  }
  const fail = [];
  for (let frø = 1; frø <= 300; frø++) { const s = C.lag(10000 + frø); plasser(s, 3, 5); køyrBot(s, 90); if (s.ferdig) fail.push(`${frø}:${s.arsak}@e${s.etappe}`); }
  assert.deepEqual(fail, [], 'boten døydde ved maksfart');
  const tider = [];
  for (let frø = 1; frø <= 10; frø++) {
    let t7 = null; const s = C.lag(frø);
    køyrBot(s, 400, (e, st) => { if (e.type === 'publikum' && e.n === 7025 && t7 === null) t7 = st.t; });
    assert.ok(t7 !== null, `frø ${frø} nådde ikkje 7025 (${s.arsak})`); tider.push(t7);
  }
  const snitt = tider.reduce((a, b) => a + b) / tider.length;
  console.log(`# kalibrering: 7025 etter ${tider.map((t) => t.toFixed(0)).join(', ')} s (snitt ${snitt.toFixed(1)})`);
  assert.ok(Math.abs(snitt - C.KALIBRERING_MAAL) <= 25, `snitt ${snitt} utanfor ${C.KALIBRERING_MAAL} ± 25`);
  for (const t of tider) assert.ok(Math.abs(t - C.KALIBRERING_MAAL) <= 70, `enkeltfrø ${t} utanfor ± 70`);
});

// ---------------------------------- U3 ----------------------------------
test('U3 kollisjon, tropp, skjold, kraftobjekt, kombo, poeng og milepælar', () => {
  const rekt = { form: 'rekt', x: 100, y: 100, w: 100, h: 100 };
  assert.ok(C._glipe(rekt, 107.5 - 19.9, 150) < 0); assert.ok(C._glipe(rekt, 107.5 - 20.1, 150) > 0);
  assert.ok(C._glipe(rekt, 150, 192.5 + 19.9) < 0); assert.ok(C._glipe(rekt, 150, 192.5 + 20.1) > 0);
  assert.ok(C._glipe({ form: 'sirkel', x: 0, y: 0, r: 24 }, 40.3, 0) < 0); assert.ok(C._glipe({ form: 'sirkel', x: 0, y: 0, r: 24 }, 40.5, 0) > 0);
  const ny = (frø = 3) => { const s = C.lag(frø); C.step(s, { hald: false }, 0); utanGenerator(s); return s; };
  const steg = (s, n = 1, ut = []) => { for (let i = 0; i < n; i++) { C.step(s, { hald: false }, 1 / 120); ut.push(...s.hendingar.map((e) => e.type)); } return ut; };
  // Tropp
  const s = ny(); const h = [];
  for (let i = 0; i < 60; i++) { plasserMynt(s); steg(s, 1, h); }
  assert.equal(s.myntar, 60); assert.equal(s.tropp, 5); assert.equal(h.filter((e) => e === 'lag_blir_med').length, 5); assert.equal(s.poeng, 600);
  plasserHinder(s, 'kran'); steg(s, 1, h);
  assert.equal(s.tropp, 4); assert.ok(Math.abs(s.uskadd - 1.5) < 1e-9); assert.ok(h.includes('lag_fell_ut'));
  steg(s, 60); assert.equal(s.tropp, 4, 'uskadd skal verne');
  for (const type of E.DOEDELEGE.filter((t) => !['fotball', 'maaseflokk', 'fly'].includes(t))) {
    const g = ny(8); plasserHinder(g, type); C.step(g, { hald: false }, 1 / 120);
    assert.equal(g.ferdig, true, type); assert.equal(g.arsak, type);
    assert.match(C.referat(g).tekst, new RegExp(E.HINDER[type].namn));
  }
  // Prosjektil
  for (const type of ['fotball', 'maaseflokk', 'fly']) {
    const g = ny(9); const p = g.prosjektil[0]; Object.assign(p, { aktiv: true, type, x: g.x + SPELAR_X, y: g.y, vx: 0, r: 16, n: 1 });
    C.step(g, { hald: false }, 1 / 120); assert.equal(g.arsak, type);
  }
  // Skjold: regnjakke tåler eitt treff
  const sk = ny(); Object.assign(sk.kraftObj, { aktiv: true, type: 'regnjakke', x: sk.x + SPELAR_X, y: sk.y }); steg(sk);
  assert.equal(sk.skjold, true); assert.equal(sk.kraft, null);
  plasserHinder(sk, 'mast'); const hs = steg(sk); assert.ok(hs.includes('skjold_brote')); assert.equal(sk.skjold, false); assert.equal(sk.ferdig, false); assert.equal(sk.tropp, 0);
  // Varigheit for kraftobjekt
  for (const [type, d] of Object.entries(E.KRAFT)) {
    if (d.tid === null) continue;
    const k = ny(); Object.assign(k.kraftObj, { aktiv: true, type, x: k.x + SPELAR_X, y: k.y }); const ev = steg(k);
    assert.ok(ev.includes('kraft_start')); let n = 0; while (k.kraft && n < 2000) { steg(k); n++; }
    assert.ok(Math.abs(n / 120 - d.tid) <= 2 / 120, `${type} varte ${n / 120}`);
  }
  // Dobbel verdi under saft og kombo
  const d2 = ny(); d2.saftTid = 6; plasserMynt(d2, 'skjerf'); steg(d2); assert.equal(d2.poeng, 40);
  const ko = ny(); const ev = [];
  for (let r = 0; r < 7; r++) {
    const rad = ko.rader.find((x) => !x.aktiv); Object.assign(rad, { aktiv: true, id: 100 + r, n: 2, tekne: 0, verdi: 0, sisteX: ko.x + 1e6 });
    plasserMynt(ko, 'eple', 100 + r); steg(ko, 1, ev); plasserMynt(ko, 'eple', 100 + r); steg(ko, 1, ev);
  }
  assert.equal(ev.filter((e) => e === 'rekkje_full').length, 7); assert.equal(ko.kombo, 3);
  assert.deepEqual(ko.hendingar.length >= 0, true);
  const rad = ko.rader.find((x) => !x.aktiv); Object.assign(rad, { aktiv: true, id: 999, n: 3, tekne: 0, verdi: 0, sisteX: ko.x }); const eb = steg(ko, 2);
  assert.ok(eb.includes('kombo_brot')); assert.equal(ko.kombo, 1);
  // Kraftobjekt i full tur: maks eitt aktivt, minst 25 s mellom
  const ev2 = [], spawn = []; let kraftAktivVedStart = false, sisteKT = 0;
  const b = C.lag(21, { rekord: 1000 });
  køyrBot(b, 300, (e, st) => {
    ev2.push(e);
    if (st.gen.kraftT !== sisteKT) { spawn.push(st.gen.kraftT); sisteKT = st.gen.kraftT; }
    assert.equal(st.tilskodarar, st.meter + st.poeng); assert.equal(st.meter, Math.floor(st.x / 40));
  });
  for (let i = 0; i < ev2.length; i++) if (ev2[i].type === 'kraft_start' && ev2[i].kraft !== 'regnjakke') { const prev = ev2.slice(0, i).reverse().find((e) => (e.type === 'kraft_start' && e.kraft !== 'regnjakke') || e.type === 'kraft_slutt'); if (prev && prev.type === 'kraft_start') kraftAktivVedStart = true; }
  assert.equal(kraftAktivVedStart, false, 'to kraftobjekt aktive samstundes');
  assert.ok(spawn.length >= 4); for (let i = 1; i < spawn.length; i++) assert.ok(spawn[i] - spawn[i - 1] >= 25 - 1e-9);
  assert.deepEqual(ev2.filter((e) => e.type === 'meter').map((e) => e.n), [500, 1000, 2000, 3000, 5000].filter((n) => b.meter >= n));
  assert.deepEqual(ev2.filter((e) => e.type === 'publikum').map((e) => e.n), [3013, 5622, 6000, 7025]);
  assert.equal(ev2.filter((e) => e.type === 'rekord').length, 1);
});

// ---------------------------------- U4 ----------------------------------
test('U4 tre rundar: etappar, stader, fart i trinn, hinderfri pause og sømlause lag', () => {
  for (const l of C.LAG) { assert.ok(Number.isInteger(l.breidd)); assert.ok(Math.abs(l.faktor * LL - l.breidd) < 1e-6); }
  assert.equal(LL, E.ETAPPAR.reduce((a, e) => a + e.lengd, 0));
  for (const e of E.ETAPPAR) assert.ok(e.lengd >= 11000 && e.lengd <= 13000);
  for (const st of C.STADER) { const L0 = C.ETAPPE_START[st.etappe] * 0.6, L1 = L0 + E.ETAPPAR[st.etappe].lengd * 0.6; assert.ok(st.sx - 640 >= L0 && st.sx - 640 < L1, st.id); }
  for (let i = 1; i < C.STADER.length; i++) if (C.STADER[i].etappe === C.STADER[i - 1].etappe) assert.ok(C.STADER[i].sx - C.STADER[i - 1].sx >= 700);
  const s = C.lag(77); const stad = new Map(), etappar = []; const gxSett = new Set();
  while (s.x < 3 * LL + 2000) {
    s.uskadd = 10; C.step(s, { hald: false }, 1 / 30);
    for (const e of s.hendingar) {
      if (e.type === 'stad') { stad.set(e.id, (stad.get(e.id) || 0) + 1); assert.equal(C.STADER.find((x) => x.id === e.id).etappe, s.etappe, e.id); }
      if (e.type === 'etappe') etappar.push(`${e.runde}:${e.n}`);
    }
    if (s.tInnEtappe > 2.01 && !s.ferdig) assert.ok(Math.abs(s.fart - fartTest(s.runde, s.etappe)) < 1e-6, `fart ${s.fart} i etappe ${s.etappe}`);
    for (const o of s.hinder) if (o.aktiv && o.form !== 'utlysar' && !gxSett.has(o.g)) {
      gxSett.add(o.g); const p = C.etappeVed(o.gx);
      assert.ok(E.ETAPPAR[p.e].lengd - p.off >= fartTest(p.r, p.e) * 4 - 1e-6, `hinder i pausefasen (etappe ${p.e}, off ${p.off})`);
    }
  }
  assert.equal(stad.size, C.STADER.length); assert.ok([...stad.values()].every((n) => n === 1));
  const forventa = []; for (let r = 0; r < 3; r++) for (let e = 0; e < 6; e++) forventa.push(`${r}:${e}`); forventa.push('3:0');
  assert.deepEqual(etappar, forventa);
});

// ---------------------------------- U5 ----------------------------------
const FORBODE = ['faen', 'fan', 'helvete', 'helvetes', 'jævla', 'jævel', 'satan', 'dritt', 'fitte', 'kuk', 'pikk', 'homo', 'neger',
  'feit', 'stygg', 'idiot', 'teit', 'fjols', 'dust', 'selfie', 'andlet', 'nase', 'namnet', 'joyride', 'barry'];
test('U5 replikkar, val, bobler og referat', () => {
  const kat = ['start', 'samle', 'lag_blir_med', 'lag_fell_ut', 'nesten_treff', 'saft', 'meter', 'publikum', 'rekord',
    ...E.DOEDELEGE.map((t) => 'go_' + t), 'etappe1', 'etappe2', 'etappe3', 'etappe4', 'etappe5', 'etappe6', 'kraft', 'kombo', 'kombo_brot', 'varsel', 'ny_hinder', 'oppdrag', 'rang'];
  assert.deepEqual(Object.keys(ORD).sort(), [...kat].sort());
  const ider = new Set(), tekstar = new Set();
  for (const k of kat) {
    assert.ok(ORD[k].length >= 7, k);
    ORD[k].forEach((r, i) => {
      assert.equal(r.id, `${k}:${i + 1}`); assert.ok(!ider.has(r.id) && !tekstar.has(r.tekst), r.tekst); ider.add(r.id); tekstar.add(r.tekst);
      assert.ok(r.tekst.length <= 42, r.tekst); assert.equal(typeof r.sikker, 'boolean'); assert.ok(['trekk', 'uttrykk', 'forslag'].includes(r.kjelde));
      const ord = r.tekst.toLowerCase().split(/[^a-zæøåéòôü]+/); for (const f of FORBODE) assert.ok(!ord.includes(f), `forbode «${f}» i ${r.id}`);
    });
  }
  const bobler = (frø, sognaord) => {
    const s = C.lag(frø, { sognaord, rekord: 2000 }); const ut = []; let sist = null;
    køyrBot(s, 200, (e, st) => { if (st.boble && st.boble !== sist) { sist = st.boble; ut.push({ ...st.boble, prio: st.hendingar.some((h) => h.type === 'gameover' || h.type === 'rekord' || h.type === 'ny_hindertype' || (h.type === 'publikum' && h.n === 7025)) }); } });
    return ut;
  };
  const a = bobler(31, true), b = bobler(31, true);
  assert.ok(a.length >= 20, `for få bobler: ${a.length}`); assert.deepEqual(a, b);
  for (let i = 0; i < a.length; i++) {
    for (let j = Math.max(0, i - 6); j < i; j++) assert.notEqual(a[i].id, a[j].id, 'gjentaking innan 6');
    if (i > 0 && !a[i].prio) assert.ok(a[i].t - a[i - 1].t >= 5 - 1e-9, 'meir enn éi boble per 5 s');
  }
  assert.equal(bobler(31, false).length, 0);
  const r = C.lag(1); r.arsak = 'maase'; r.t = 60; r.etappe = 2; r.runde = 1;
  assert.deepEqual(C.referat(r), { tekst: "Fjøraflyg 0–1 Måsane (45') – etappe 3, runde 2", minutt: '45' });
  r.t = 130; r.arsak = 'tkrok'; assert.equal(C.referat(r).minutt, '90+8'); assert.match(C.referat(r).tekst, /^Fjøraflyg 0–1 T-kroken/);
});

// ---------------------------------- U8 (mønster) ----------------------------------
test('U8 mønsterbiblioteket: korridor, varsel, ny hindertype og boten per mønster', () => {
  let køyrt = 0;
  for (let e = 0; e < 6; e++) for (let i = 0; i < E.ETAPPAR[e].moenster.length; i++) for (let r = 0; r < 4; r++) {
    const n = E.ETAPPAR[e].moenster[i].g.length;
    for (let frø = 1; frø <= 100; frø++) {
      const s = C.lag(frø * 7919 + e * 131 + i * 17 + r); plasser(s, r, e); C._nyttMoenster(s, e, i); s.gen.stopp = false;
      let slutt = 0;
      for (let j = 0; j < n; j++) { const før = s.gen.forrigeCy; const g = C._nyGruppe(s); sjekkGruppe(s, g, før); slutt = g.gx + g.gw; }
      s.gen.stopp = true;
      if (frø <= 25) { // boten overlever mønsteret åleine
        while (!s.ferdig && s.x + SPELAR_X < slutt + 400) C.step(s, { hald: bot(s) }, 1 / 60);
        assert.equal(s.ferdig, false, `boten døydde: etappe ${e}, mønster ${i}, runde ${r}, frø ${frø}: ${s.arsak}`);
        for (const v of s.vlogg) if (v.tV >= 0) assert.ok(v.tF - v.tV >= VARSEL_MIN - 1e-9, `varsel for kort for ${v.type}: ${v.tF - v.tV}`);
        køyrt++;
      }
    }
  }
  // Ny hindertype kjem åleine med 30 % ekstra hol
  for (const type of E.HINDERTYPAR) {
    const e = E.ETAPPAR.findIndex((et) => et.moenster.some((m) => m.g.some((g) => g.includes(type))));
    const i = E.ETAPPAR[e].moenster.findIndex((m) => m.g.some((g) => g.includes(type)));
    const s = C.lag(5); plasser(s, 0, e, ALLE_BITS & ~(1 << E.HINDERTYPAR.indexOf(type))); C._nyttMoenster(s, e, i);
    const før = s.hendingar.length; let funne = false;
    for (let j = 0; j < 6 && !funne; j++) {
      const g = C._nyGruppe(s);
      if (g.intro) {
        funne = true;
        const typar = new Set(s.hinder.filter((o) => o.aktiv && o.g === g.g).map((o) => o.type));
        assert.deepEqual([...typar], [type], `${type} ikkje åleine: ${[...typar]}`);
        assert.ok(g.hol >= Math.min(holMin(g.gf) * 1.3, GOLV - TAK - 80) - 1e-9, `${type}: hol ${g.hol}`);
      }
    }
    assert.ok(funne, `ingen intro for ${type}`); assert.ok(s.hendingar.slice(før).some((h) => h.type === 'ny_hindertype' && h.hinder === type));
  }
  // Varsel ved full spel
  const s = C.lag(4); s.uskadd = 0; køyrBot(s, 200);
  const logg = s.vlogg.filter((v) => v.tV >= 0); assert.ok(logg.length > 0);
  for (const v of logg) assert.ok(v.tF - v.tV >= VARSEL_MIN - 1e-9, `varsel ${v.type}`);
  console.log(`# U8: ${køyrt} mønsterkøyringar med boten`);
});

// ---------------------------------- U9 (oppdrag) ----------------------------------
test('U9 oppdrag, stjerner, rangar og kosmetikk', () => {
  assert.ok(E.OPPDRAG.length >= 24); assert.equal(new Set(E.OPPDRAG.map((o) => o.id)).size, E.OPPDRAG.length);
  for (const o of E.OPPDRAG) { assert.ok(o.stjerner >= 1 && o.stjerner <= 3); assert.ok(['etappe', 'samle', 'rekkje', 'utantreff', 'kraft', 'kombo3', 'nesten', 'tilsk'].includes(o.type)); }
  // Framdrift i core
  const opp = [{ id: 'o01', type: 'etappe', maal: 2, einTur: true }, { id: 'o02', type: 'samle', maal: 40, arg: 'eple', einTur: false, framdrift: 35 }, { id: 'o10', type: 'tilsk', maal: 2000, einTur: true }];
  const s = C.lag(3, { oppdrag: opp }); const ferdig = [];
  køyrBot(s, 140, (e) => { if (e.type === 'oppdrag_ferdig') ferdig.push(e.id); });
  assert.ok(ferdig.includes('o01') && ferdig.includes('o02') && ferdig.includes('o10'), `ferdig: ${ferdig}`);
  assert.equal(new Set(ferdig).size, ferdig.length);
  // Deterministisk utbyting, stjerner, rang og lagring
  const st0 = St.oppdragStd(); assert.deepEqual(st0.aktive, ['o01', 'o02', 'o03']);
  const r1 = St.avsluttTur(st0, 0, ['o01'], { o02: 12 });
  assert.deepEqual(r1.oppdrag.aktive, ['o04', 'o02', 'o03']); assert.equal(r1.stjerner, 1); assert.equal(r1.oppdrag.framdrift.o02, 12);
  assert.deepEqual(St.avsluttTur(st0, 0, ['o01'], { o02: 12 }), r1, 'deterministisk');
  let o = st0, st = 0; for (let k = 0; k < 40; k++) { const r = St.avsluttTur(o, st, o.aktive.slice(), {}); o = r.oppdrag; st = r.stjerner; assert.equal(new Set(o.aktive).size, 3); }
  assert.equal(St.rangFor(0).namn, 'Benkevarmar'); assert.equal(St.rangFor(3).namn, 'Ballhentar'); assert.equal(St.rangFor(999).namn, 'Fjøralegende');
  assert.ok(!St.opneKosmetikk(2).jetpack.oransje); assert.ok(St.opneKosmetikk(3).jetpack.oransje);
  const lager = {}; const ls = { getItem: (k) => (k in lager ? lager[k] : null), setItem: (k, v) => { lager[k] = v; } };
  St.lagreOppdrag(r1.oppdrag, r1.stjerner, ls); assert.deepEqual(St.lesOppdrag(ls), { oppdrag: r1.oppdrag, stjerner: 1 });
  lager.oppdrag = '{oops'; lager.stjerner = '"x"'; assert.deepEqual(St.lesOppdrag(ls), { oppdrag: St.oppdragStd(), stjerner: 0 });
  lager.kosmetikk = '{"jetpack":"gull"}'; assert.equal(St.lesKosmetikk(3, ls).jetpack, 'djup', 'låst kosmetikk skal avvisast');
  lager.kosmetikk = '{"jetpack":"oransje"}'; assert.equal(St.lesKosmetikk(3, ls).jetpack, 'oransje');
});

// ---------------------------------- U10 (språk) ----------------------------------
test('U10 sognamaol: trekk, uttrykk og kjelder', () => {
  const MERKE = [/ao/i, /\b(kest|kelais|koffør|kefo)\b/i, /\b\w+(adn|edn)\b/i,
    /\b(bygdi|husi|soli|lufti|greini|jentao|gjedne|kadla\w*|fadla|bjødn)\b/i,
    /\b(vera|fara|finna|kasta|flyga|plukka|ropa|kjøpa|treffa|venta|koma|stiga|taka|gjera|halda)\b/i];
  const med = ALLE.filter((r) => MERKE.some((re) => re.test(r.tekst))).length;
  assert.ok(med / ALLE.length >= 0.6, `berre ${(med / ALLE.length * 100).toFixed(0)} % med dialektmerke`);
  for (const r of ALLE) assert.ok(!(/\bkest\b/i.test(r.tekst) && /\bkelais\b/i.test(r.tekst)), `blandar kest/kelais: ${r.id}`);
  for (const r of ALLE) if (r.kjelde === 'uttrykk' || r.kjelde === 'trekk') assert.ok(!/\b(båt\w*|på)\b/i.test(r.tekst), `normalform i ${r.id}`);
  assert.equal(UTTRYKK.length, 21);
  const tekst = [...ALLE.map((r) => r.tekst), ...E.OPPDRAG.map((o) => o.tekst), ...E.ETAPPAR.map((e) => e.banner)].join('\n');
  const brukte = UTTRYKK.filter((u) => new RegExp(u.re, 'i').test(tekst));
  assert.ok(brukte.length >= 15, `berre ${brukte.length} uttrykk brukte`);
  for (const u of UTTRYKK.filter((x) => x.nr >= 17)) {
    assert.ok(u.stad && u.stad !== 'Sogndal');
    for (const r of ALLE.filter((x) => new RegExp(u.re, 'i').test(x.tekst))) assert.equal(r.stad, u.stad, `${r.id} manglar stad`);
  }
  for (const r of ALLE.filter((x) => /\bkefo\b/i.test(x.tekst))) assert.equal(r.sikker, false);
  console.log(`# U10: ${(med / ALLE.length * 100).toFixed(0)} % med dialektmerke, ${brukte.length}/21 uttrykk`);
});

// ---------------------------------- U6 (lagring) ----------------------------------
function idbStub() { // minimal IndexedDB-stubb: open, onupgradeneeded, transaksjon, put/get/delete
  const dbar = new Map();
  const req = (fn, t) => { const r = { result: undefined, error: null }; queueMicrotask(() => { r.result = fn(); t.n--; if (!t.n) queueMicrotask(() => t.oncomplete && t.oncomplete()); }); t.n++; return r; };
  return {
    open(namn) {
      const r = { result: null };
      queueMicrotask(() => {
        let ny = false; if (!dbar.has(namn)) { dbar.set(namn, new Map()); ny = true; }
        const butikkar = dbar.get(namn);
        r.result = { objectStoreNames: { contains: (b) => butikkar.has(b) }, createObjectStore: (b) => butikkar.set(b, new Map()),
          transaction(b) { const t = { n: 0, objectStore: () => ({ put: (v, k) => req(() => butikkar.get(b).set(k, v), t), get: (k) => req(() => butikkar.get(b).get(k), t), delete: (k) => req(() => butikkar.get(b).delete(k), t) }) }; return t; } };
        if (ny && r.onupgradeneeded) r.onupgradeneeded(); r.onsuccess();
      });
      return r;
    },
    _dbar: dbar,
  };
}
function lsStub(init = {}) { const m = new Map(Object.entries(init)); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), _m: m }; }
test('U6 senterklipp, selfie-lager, korrupt lagring og migrering frå v1', async () => {
  assert.deepEqual(St.senterklipp(400, 300), { sx: 50, sy: 0, s: 300 }); assert.deepEqual(St.senterklipp(300, 500), { sx: 0, sy: 100, s: 300 });
  for (const [b, h] of [[0, 10], [10, -1], [NaN, 5], [Infinity, 5]]) assert.equal(St.senterklipp(b, h), null);
  const idb = idbStub(), l = St.selfieLager(idb);
  assert.equal(await l.hent(), null); await l.lagre('A'); assert.equal(await l.hent(), 'A'); await l.lagre('B'); assert.equal(await l.hent(), 'B');
  assert.equal(St.selfieLager(idb) !== l && (await St.selfieLager(idb).hent()), 'B', 'overlever ny instans (reload)');
  await l.fjern(); assert.equal(await l.hent(), null);
  await assert.rejects(St.selfieLager(null).hent());
  // Korrupt lagring gir standardverdiar
  const kor = lsStub({ rekord: '{x', lyd: '"ja"', sognaord: '7', ordbok: 'null', oppdrag: '{"aktive":[1,2]}', stjerner: '-3', kosmetikk: '[' });
  assert.deepEqual(St.lesInnstillingar(kor), { rekord: 0, lyd: true, sognaord: true, ordbok: [] });
  const o = St.lesOppdrag(kor); assert.deepEqual(o.oppdrag, St.oppdragStd()); assert.equal(o.stjerner, 0);
  assert.deepEqual(St.lesKosmetikk(0, kor), E.KOSMETIKK_STD);
  assert.deepEqual(St.lesKosmetikk(0, lsStub({ kosmetikk: '{"skjerf":"gull-ulovleg","jetpack":"gull"}' })), E.KOSMETIKK_STD, 'låst kosmetikk blir ikkje brukt');
  // Migrering: v1-data (rekord, lyd, sognaord, ordbok, selfie) blir verande
  const v1 = lsStub({ rekord: '4321', lyd: 'false', sognaord: 'false', ordbok: JSON.stringify(['start:1', 'mynt:2', 'publikum:3']) });
  const inn = St.lesInnstillingar(v1);
  assert.equal(inn.rekord, 4321); assert.equal(inn.lyd, false); assert.equal(inn.sognaord, false);
  assert.deepEqual(inn.ordbok, ['start:1', 'samle:2', 'publikum:3']);
  for (const id of inn.ordbok) assert.ok(ALLE.some((r) => r.id === id), `ordbok-id ${id} finst i v2`);
  assert.equal(v1.getItem('rekord'), '4321', 'v1-nøkkelen er ikkje endra');
  assert.deepEqual(St.lesOppdrag(v1).oppdrag, St.oppdragStd(), 'v1 utan oppdrag får standard');
  const idb1 = idbStub(); await St.selfieLager(idb1).lagre('v1-selfie'); assert.equal(await St.selfieLager(idb1).hent(), 'v1-selfie');
});

// ---------------------------------- U7 (statisk) ----------------------------------
test('U7 filer, stiar, precache, manifest, ikon, namn, versjon, kamera og testkrokar', () => {
  const alle = [];
  const gå = (d) => { for (const f of fs.readdirSync(path.join(ROT, d), { withFileTypes: true })) { const r = path.posix.join(d, f.name); if (f.isDirectory()) { if (!['node_modules', '.git'].includes(f.name)) gå(r); } else alle.push(r.replace(/^\.\//, '')); } };
  gå('.');
  const DOCS = ['index.html', 'manifest.webmanifest', 'sw.js', '.nojekyll', 'js/core.js', 'js/ord.js', 'js/etappar.js', 'js/render.js', 'js/store.js', 'js/audio.js', 'js/main.js', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png'];
  const LOV = [...DOCS.map((f) => 'docs/' + f), 'package.json', 'tests/unit.test.js', 'tests/e2e.mjs', 'README.md', 'HANDOVER.md', 'ORDLISTE.md'];
  assert.ok(alle.length <= 20, `${alle.length} filer`);
  for (const f of alle) assert.ok(LOV.includes(f), `ikkje godkjend fil: ${f}`);
  for (const f of DOCS) assert.ok(alle.includes('docs/' + f), `manglar docs/${f}`);
  const les = (f) => fs.readFileSync(path.join(ROT, 'docs', f), 'utf8');
  const tekst = DOCS.filter((f) => !f.endsWith('.png') && f !== '.nojekyll').map((f) => [f, les(f)]);
  for (const [f, t] of tekst) {
    assert.ok(!/https?:\/\//.test(t.replace(/http:\/\/www\.w3\.org\/2000\/svg/g, '')), `ekstern URL i ${f}`);
    assert.ok(!/(src|href)=["']\//.test(t) && !/from ['"]\//.test(t) && !/import\(['"]\//.test(t), `absolutt sti i ${f}`);
    assert.ok(!/jetpack\s*joyride|barry\s*steakfries|halfbrick|zapper|spin\s*token/i.test(t), `forbodne namn i ${f}`);
  }
  const sw = les('sw.js'), pre = [...sw.match(/PRECACHE = \[([\s\S]*?)\]/)[1].matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]).sort();
  assert.deepEqual(pre, DOCS.filter((f) => f !== '.nojekyll' && f !== 'sw.js').sort(), 'precache = filene i docs/');
  const m = JSON.parse(les('manifest.webmanifest'));
  for (const k of ['name', 'short_name', 'start_url', 'scope', 'display', 'icons', 'theme_color', 'background_color']) assert.ok(m[k], `manifest ${k}`);
  assert.equal(m.start_url, './'); assert.equal(m.scope, './'); assert.equal(m.display, 'standalone'); assert.equal(m.orientation, 'landscape');
  const dim = (f) => { const b = fs.readFileSync(path.join(ROT, 'docs', f)); assert.equal(b.toString('ascii', 1, 4), 'PNG'); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
  assert.deepEqual(dim('icons/icon-192.png'), [192, 192]); assert.deepEqual(dim('icons/icon-512.png'), [512, 512]); assert.deepEqual(dim('icons/icon-maskable-512.png'), [512, 512]);
  assert.ok(m.icons.some((i) => i.purpose === 'maskable'));
  const cv = sw.match(/CACHE_VERSION = '([^']+)'/)[1], mv = les('js/main.js').match(/VERSJON = '([^']+)'/)[1];
  assert.equal(cv, 'fjoraflyg-v2'); assert.equal(mv, cv);
  const html = les('index.html');
  assert.match(html, /<input[^>]*id="kamera"[^>]*capture="user"/); assert.doesNotMatch(html.match(/<input[^>]*id="galleri"[^>]*>/)[0], /capture/);
  const main = les('js/main.js'), render = les('js/render.js');
  assert.match(main, /const TEST = new URLSearchParams\(location\.search\)\.get\('test'\) === '1'/);
  assert.match(main, /if \(TEST\) \{\n  window\.__fjoraflyg = \{/); assert.equal((main.match(/__fjoraflyg/g) || []).length, 1);
  assert.match(render, /const tel = TEST \?/);
  for (const [f, t] of tekst) if (f !== 'js/main.js') assert.ok(!t.includes('__fjoraflyg'), `krok utanfor main: ${f}`);
  const core = les('js/core.js').replace(/^\/\/.*$/gm, ''); assert.ok(!/\bDate\b|Math\.random|document\.|window\./.test(core), 'core er rein');
});
