// Fjøraflyg – einingstestar (node:test). Køyr: node --test tests/unit.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as C from '../docs/js/core.js';
import { ORD } from '../docs/js/ord.js';

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { SPELAR_X, HITR, TYNGDE, OPPDRIFT, TAK, GOLV, MAKS_VY } = C;

// ---------- Autopilot: PD-/bang-bang-regulator mot neste korridorsenter og eple ----------
function bot(s) {
  const px = s.x + SPELAR_X;
  let g = null;
  for (const o of s.hinder) if (o.aktiv && o.gx + o.gw + HITR > px && (!g || o.gx < g.gx)) g = o;
  let T = g ? g.cy : 360;
  if (!(g && px + HITR + 40 > g.gx)) {
    const lx = px + s.fart * 0.06; let a = null, b = null;
    for (const c of s.mynt) if (c.aktiv && (!g || c.x < g.gx)) {
      if (c.x <= lx && c.x > px - 40 && (!a || c.x > a.x)) a = c;
      if (c.x > lx && (!b || c.x < b.x)) b = c;
    }
    const f = s.flaske;
    if (f.aktiv && (!g || f.x < g.gx) && f.x > px - 40 && (!b || f.x < b.x)) b = f;
    if (a && b) T = a.y + (b.y - a.y) * (lx - a.x) / (b.x - a.x); else if (b) T = b.y; else if (a) T = a.y;
  }
  const v = s.vy, y = s.y + v / 60; // P: posisjon, D: bremselengd ut frå fart
  const stopp = v > 0 ? y + v * v / (2 * (OPPDRIFT - TYNGDE)) : y - v * v / (2 * TYNGDE);
  return stopp > T;
}
function køyrBot(s, maksT, påHending) {
  while (!s.ferdig && s.t < maksT) {
    C.step(s, { hald: bot(s) }, 1 / 60);
    if (påHending) for (const e of s.hendingar) påHending(e, s);
  }
  return s;
}
const holMin = (f) => 280 - 80 * (Math.min(f, 560) - 260) / 300; // testen sitt eige krav, uavhengig av core
function utanGenerator(s) { s.gen.nesteGx = 1e12; for (const o of s.hinder) o.aktiv = false; for (const m of s.mynt) m.aktiv = false; s.flaske.aktiv = false; }
function plasserHinder(s, type) {
  const o = s.hinder.find((h) => !h.aktiv);
  Object.assign(o, { aktiv: true, type, form: 'rekt', x: s.x + SPELAR_X - 10, y: s.y - 10, w: 20, h: 20, nt: false });
  return o;
}
function plasserMynt(s) { const m = s.mynt.find((c) => !c.aktiv); Object.assign(m, { aktiv: true, x: s.x + SPELAR_X, y: s.y }); }

// ---------------------------------- U1 ----------------------------------
test('U1 determinisme, Sognaord-uavhengig hash, fast pool, ingen NaN', () => {
  const køyr = (hz) => {
    const s = C.lag(42); const n = 20 * hz;
    for (let i = 0; i < n; i++) C.step(s, { hald: Math.floor((i * 2) / hz) % 2 === 0 }, 1 / hz); // vekslar kvart 0,5 s (heiltalsjustert)
    return C.hash(s);
  };
  const h30 = køyr(30); assert.equal(køyr(60), h30); assert.equal(køyr(120), h30);

  for (const frø of [7, 99]) {
    const a = C.lag(frø, { sognaord: true }), b = C.lag(frø, { sognaord: false });
    for (let i = 0; i < 3600; i++) { C.step(a, { hald: bot(a) }, 1 / 60); C.step(b, { hald: bot(b) }, 1 / 60); if (i % 60 === 0) assert.equal(C.hash(a), C.hash(b)); }
    assert.equal(C.hash(a), C.hash(b));
    assert.equal(b.boble, null);
  }
  const s = C.lag(5); const hRef = s.hinder.slice(), mRef = s.mynt.slice(), fRef = s.flaske;
  for (let i = 0; i < 10000 && !s.ferdig; i++) C.step(s, { hald: bot(s) }, 1 / 60);
  assert.equal(s.hinder.length, C.POOL_HINDER); assert.equal(s.mynt.length, C.POOL_MYNT);
  assert.ok(s.hinder.every((o, i) => o === hRef[i]) && s.mynt.every((m, i) => m === mRef[i]) && s.flaske === fRef);

  let r = C.lag(1), frø = 1, x = 123456789;
  const tilf = () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) / 4294967296; };
  for (let i = 0; i < 20000; i++) {
    const dt = tilf() < 0.05 ? [0, -1, NaN, 5][Math.floor(tilf() * 4)] : tilf() * 0.1;
    C.step(r, { hald: tilf() < 0.5 }, dt);
    for (const k of ['t', 'x', 'y', 'vy', 'fart', 'tilskodarar', 'uskadd', 'saftTid']) assert.ok(Number.isFinite(r[k]), `${k} ikkje endeleg`);
    for (const o of r.hinder) if (o.aktiv) assert.ok(Number.isFinite(o.x) && Number.isFinite(o.y));
    if (r.ferdig) r = C.lag(++frø);
  }
});

// ---------------------------------- U2 ----------------------------------
test('U2 korridorinvariantar (1000 frø) og autopilot', () => {
  for (let frø = 1; frø <= 1000; frø++) {
    const s = C.lag(frø);
    for (let k = 0; k <= 30; k++) {
      s.t = k * 6; s.fart = C.fartVed(s.t);
      const før = s.gen.forrigeCy;
      for (const o of s.hinder) o.aktiv = false; for (const m of s.mynt) m.aktiv = false;
      const g = C._nyGruppe(s);
      assert.ok(g.hol >= holMin(g.gf) - 1e-9, `hol ${g.hol} < min ved fart ${g.gf} (frø ${frø})`);
      assert.ok(g.hol >= 2 * HITR + 100);
      assert.ok(g.gd >= g.gf * 1.1 - 1e-9, `avstand ${g.gd}`);
      assert.ok(Math.abs(g.cy - før) <= 0.6 * MAKS_VY * (g.gd / g.gf) + 1e-9, 'Δcy for stor');
      const lo = g.cy - g.hol / 2, hi = g.cy + g.hol / 2;
      assert.ok(lo >= TAK && hi <= GOLV, 'hol utanfor spelområdet');
      let n = 0;
      for (const o of s.hinder) {
        if (!o.aktiv || o.g !== g.g) continue; n++;
        const [y0, y1] = o.form === 'sirkel' ? [o.y0 - o.r - o.a, o.y0 + o.r + o.a] : [o.y, o.y + o.h];
        assert.ok(y1 <= lo + 1e-9 || y0 >= hi - 1e-9, `hinder ${o.type} i korridoren`);
        assert.ok(o.form !== 'sirkel' || o.a <= 50);
      }
      assert.ok(n >= 2, 'kolonna skal fyllast over og under holet');
    }
  }
  let fail = [];
  for (let frø = 1; frø <= 300; frø++) {
    const s = C.lag(10000 + frø); s.t = 180; const t0 = s.t;
    køyrBot(s, t0 + 90);
    if (s.ferdig) fail.push(frø);
  }
  assert.deepEqual(fail, [], 'boten døydde ved maksfart');
  const tider = [];
  for (let frø = 1; frø <= 10; frø++) {
    let t7025 = null; const s = C.lag(frø);
    køyrBot(s, 260, (e, st) => { if (e.type === 'publikum' && e.n === 7025 && t7025 === null) t7025 = st.t; });
    assert.ok(t7025 !== null && Math.abs(t7025 - 210) <= 20, `frø ${frø}: 7025 ved ${t7025}`);
    tider.push(t7025);
  }
  console.log(`# kalibrering: 7025 etter ${tider.map((t) => t.toFixed(1)).join(', ')} s (snitt ${(tider.reduce((a, b) => a + b) / tider.length).toFixed(1)})`);
});

// ---------------------------------- U3 ----------------------------------
test('U3 kollisjon, tropp, saft, poeng og milepælar', () => {
  const rekt = { form: 'rekt', x: 100, y: 100, w: 100, h: 100 };
  assert.ok(C._glipe(rekt, 107.5 - 19.9, 150) < 0); assert.ok(C._glipe(rekt, 107.5 - 20.1, 150) > 0);
  assert.ok(C._glipe(rekt, 150, 192.5 + 19.9) < 0); assert.ok(C._glipe(rekt, 150, 192.5 + 20.1) > 0);
  const d = 20 / Math.SQRT2; assert.ok(C._glipe(rekt, 107.5 - d + 0.1, 107.5 - d + 0.1) < 0); assert.ok(C._glipe(rekt, 107.5 - d - 0.1, 107.5 - d - 0.1) > 0);
  const sirk = { form: 'sirkel', x: 0, y: 0, r: 24 };
  assert.ok(C._glipe(sirk, 40.3, 0) < 0); assert.ok(C._glipe(sirk, 40.5, 0) > 0);

  // Tropp
  const s = C.lag(3); C.step(s, { hald: false }, 0); utanGenerator(s);
  const hend = [];
  const steg = (n = 1) => { for (let i = 0; i < n; i++) { C.step(s, { hald: false }, 1 / 120); hend.push(...s.hendingar.map((e) => e.type)); } };
  for (let i = 0; i < 60; i++) { plasserMynt(s); steg(); }
  assert.equal(s.myntar, 60); assert.equal(s.tropp, 5);
  assert.equal(hend.filter((e) => e === 'lag_blir_med').length, 5);
  assert.equal(s.myntpoeng, 600);
  plasserHinder(s, 'kran'); steg();
  assert.equal(s.tropp, 4); assert.ok(Math.abs(s.uskadd - 1.5) < 1e-9); assert.ok(hend.includes('lag_fell_ut'));
  steg(60); assert.equal(s.tropp, 4, 'uskadd skal verne');
  for (const o of s.hinder) o.aktiv = false;
  for (const type of ['maase', 'kran', 'mast', 'flaggstong', 'hogspent']) {
    const g = C.lag(8); C.step(g, { hald: false }, 0); utanGenerator(g); plasserHinder(g, type);
    C.step(g, { hald: false }, 1 / 120);
    assert.equal(g.ferdig, true); assert.equal(g.arsak, type);
    assert.deepEqual(g.hendingar.find((e) => e.type === 'gameover'), { type: 'gameover', arsak: type });
  }
  // Nesten-treff: éin gong per hinder
  const n = C.lag(4); C.step(n, { hald: false }, 0); utanGenerator(n);
  const o = plasserHinder(n, 'mast'); o.x = n.x + SPELAR_X + HITR + 5 - 1.5; o.y = n.y - 200; o.w = 20; o.h = 400; o.x -= 0; // glipe ≈ 5 px
  let nt = 0; for (let i = 0; i < 5; i++) { C.step(n, { hald: false }, 1 / 120); o.x += n.fart / 120; nt += n.hendingar.filter((e) => e.type === 'nesten_treff').length; }
  assert.equal(nt, 1); assert.equal(n.ferdig, false);

  // Saft, poeng og milepælar
  const saft = [], ev = [];
  const b = C.lag(21, { rekord: 1000 });
  køyrBot(b, 235, (e, st) => {
    ev.push(e);
    if (e.type === 'saft') { saft.push(st.t); assert.ok(Math.abs(st.saftTid - 6) < 1e-6 + 1 / 60); }
    assert.equal(st.tilskodarar, st.meter + st.myntpoeng); assert.equal(st.meter, Math.floor(st.x / 40));
  });
  assert.equal(b.ferdig, false);
  assert.ok(saft.length >= 3, 'for få saftflasker');
  for (let i = 1; i < saft.length; i++) assert.ok(saft[i] - saft[i - 1] >= 40, `saft for tett: ${saft[i] - saft[i - 1]}`);
  assert.deepEqual(ev.filter((e) => e.type === 'meter').map((e) => e.n), [500, 1000, 2000]);
  assert.deepEqual(ev.filter((e) => e.type === 'publikum').map((e) => e.n), [3013, 5622, 6000, 7025]);
  assert.equal(ev.filter((e) => e.type === 'rekord').length, 1);
  // dobbel verdi under saft
  const d2 = C.lag(5); C.step(d2, { hald: false }, 0); utanGenerator(d2); d2.saftTid = 6; plasserMynt(d2); C.step(d2, { hald: false }, 1 / 120);
  assert.equal(d2.myntpoeng, 20);
  const fl = C.lag(5); C.step(fl, { hald: false }, 0); utanGenerator(fl); Object.assign(fl.flaske, { aktiv: true, x: fl.x + SPELAR_X, y: fl.y });
  C.step(fl, { hald: false }, 1 / 120); assert.ok(fl.saftTid > 5.99); C.step(fl, { hald: false }, 1); assert.ok(Math.abs(fl.saftTid - (6 - 1 / 30)) < 1e-6);
});

// ---------------------------------- U4 ----------------------------------
test('U4 tre rundar: soner, stader og sømlause lag', () => {
  for (const l of C.LAG) { assert.ok(Number.isInteger(l.breidd)); assert.ok(Math.abs(l.faktor * C.LOOP_LENGD - l.breidd) < 1e-6); }
  assert.equal(C.SONER.length, 5);
  for (const st of C.STADER) { assert.ok(st.sx >= st.sone * 4800 && st.sx < (st.sone + 1) * 4800, st.id); }
  for (let i = 1; i < C.STADER.length; i++) if (C.STADER[i].sone === C.STADER[i - 1].sone) assert.ok(C.STADER[i].sx - C.STADER[i - 1].sx >= 700);
  const s = C.lag(77); const stad = new Map(), soner = [];
  while (s.x < 3 * C.LOOP_LENGD) {
    s.uskadd = 10; C.step(s, { hald: false }, 1 / 30);
    for (const e of s.hendingar) {
      if (e.type === 'stad') { stad.set(e.id, (stad.get(e.id) || 0) + 1); assert.equal(C.STADER.find((x) => x.id === e.id).sone, s.sone, e.id); }
      if (e.type === 'soneskifte') { soner.push(e.sone); assert.equal(e.sone, Math.floor((s.x % C.LOOP_LENGD) / 8000)); }
    }
  }
  assert.equal(stad.size, C.STADER.length); assert.ok([...stad.values()].every((n) => n === 1));
  assert.equal(soner.length, 15); // 3 rundar + inngang til runde 4 soner.forEach((z, i) => assert.equal(z, (i + 1) % 5));
});

// ---------------------------------- U5 ----------------------------------
const FORBODE = ['faen', 'fan', 'helvete', 'helvetes', 'jævla', 'jævel', 'satan', 'dritt', 'fitte', 'kuk', 'pikk', 'homo', 'neger',
  'feit', 'stygg', 'idiot', 'teit', 'fjols', 'dust', 'selfie', 'andlet', 'nase', 'namnet', 'joyride', 'barry'];
test('U5 replikkar, val, bobler og referat', () => {
  const kat = ['start', 'mynt', 'lag_blir_med', 'lag_fell_ut', 'nesten_treff', 'saft', 'meter', 'publikum', 'rekord',
    'go_maase', 'go_kran', 'go_mast', 'go_flaggstong', 'go_hogspent', 'sone1', 'sone2', 'sone3', 'sone4', 'sone5'];
  assert.deepEqual(Object.keys(ORD).sort(), [...kat].sort());
  const ider = new Set(), tekstar = new Set();
  for (const k of kat) {
    assert.ok(ORD[k].length >= (k.startsWith('sone') ? 4 : 5), k);
    ORD[k].forEach((r, i) => {
      assert.equal(r.id, `${k}:${i + 1}`); assert.ok(!ider.has(r.id) && !tekstar.has(r.tekst), r.tekst);
      ider.add(r.id); tekstar.add(r.tekst);
      assert.ok(r.tekst.length <= 42, r.tekst); assert.equal(typeof r.sikker, 'boolean');
      const ord = r.tekst.toLowerCase().split(/[^a-zæøåéòôü]+/);
      for (const f of FORBODE) assert.ok(!ord.includes(f), `forbode ord «${f}» i ${r.id}`);
    });
  }
  const bobler = (frø, sognaord) => {
    const s = C.lag(frø, { sognaord, rekord: 2000 }); const ut = []; let sist = null;
    køyrBot(s, 240, (e, st) => { if (st.boble && st.boble !== sist) { sist = st.boble; ut.push({ ...st.boble, prio: st.hendingar.some((h) => h.type === 'gameover' || h.type === 'rekord' || (h.type === 'publikum' && h.n === 7025)) }); } });
    return ut;
  };
  const a = bobler(31, true), b = bobler(31, true);
  assert.ok(a.length >= 20, `for få bobler: ${a.length}`);
  assert.deepEqual(a, b);
  for (let i = 0; i < a.length; i++) {
    for (let j = Math.max(0, i - 6); j < i; j++) assert.notEqual(a[i].id, a[j].id, 'gjentaking innan 6');
    if (i > 0 && !a[i].prio) assert.ok(a[i].t - a[i - 1].t >= 5 - 1e-9, 'meir enn éi boble per 5 s');
  }
  assert.equal(bobler(31, false).length, 0);
  const r = C.lag(1); r.arsak = 'maase'; r.t = 60;
  assert.deepEqual(C.referat(r), { tekst: "Fjøraflyg 0–1 Måsane (45')", minutt: '45' });
  r.t = 130; r.arsak = 'hogspent'; assert.equal(C.referat(r).minutt, '90+8'); assert.match(C.referat(r).tekst, /^Fjøraflyg 0–1 Høgspentlina/);
  r.arsak = 'kran'; assert.match(C.referat(r).tekst, /Byggekrana/); r.arsak = 'mast'; assert.match(C.referat(r).tekst, /Lysmasta/);
  r.arsak = 'flaggstong'; assert.match(C.referat(r).tekst, /Flaggstanga/);
});

// ---------------------------------- U6 ----------------------------------
// Enkel IndexedDB-stubb (berre det store.js brukar)
function idbStubb() {
  const dbar = new Map();
  return {
    open(namn) {
      const req = {};
      queueMicrotask(() => {
        let ny = false; if (!dbar.has(namn)) { dbar.set(namn, new Map()); ny = true; }
        const butikkar = dbar.get(namn);
        req.result = {
          objectStoreNames: { contains: (n) => butikkar.has(n) },
          createObjectStore: (n) => butikkar.set(n, new Map()),
          transaction(n) {
            const data = butikkar.get(n), tx = {};
            tx.objectStore = () => ({
              put: (v, k) => { data.set(k, v); return { result: k }; },
              get: (k) => ({ result: data.get(k) }),
              delete: (k) => { data.delete(k); return { result: undefined }; },
            });
            queueMicrotask(() => tx.oncomplete && tx.oncomplete());
            return tx;
          },
        };
        if (ny) req.onupgradeneeded?.();
        req.onsuccess?.();
      });
      return req;
    },
    _dbar: dbar,
  };
}
test('U6 senterklipp, selfie-lager og innstillingar', async () => {
  const St = await import('../docs/js/store.js');
  const Rd = await import('../docs/js/render.js');
  assert.deepEqual(St.senterklipp(400, 300), { sx: 50, sy: 0, s: 300 });
  assert.deepEqual(St.senterklipp(300, 400), { sx: 0, sy: 50, s: 300 });
  assert.deepEqual(St.senterklipp(128, 128), { sx: 0, sy: 0, s: 128 });
  for (const [b, h] of [[0, 10], [-1, 5], [NaN, 5], ['a', 5], [Infinity, 3], [10, undefined]]) assert.equal(St.senterklipp(b, h), null);

  const idb = idbStubb(), lager = St.selfieLager(idb);
  assert.equal(await lager.hent(), null, 'ingenting lagra → standardfigur');
  assert.equal(Rd.harSelfie(), false);
  const a = { namn: 'a' }, b = { namn: 'b' };
  await lager.lagre(a); assert.equal(await lager.hent(), a);
  await lager.lagre(b); assert.equal(await lager.hent(), b);
  assert.equal(idb._dbar.get('fjoraflyg').get('selfie').size, 1, 'ny selfie erstattar den gamle');
  await lager.fjern(); assert.equal(await lager.hent(), null);
  await assert.rejects(St.selfieLager(undefined).hent());
  Rd.settSelfie({ fake: 1 }); assert.equal(Rd.harSelfie(), true); Rd.settSelfie(null); assert.equal(Rd.harSelfie(), false);

  const ls = (o) => ({ getItem: (k) => (k in o ? o[k] : null), setItem: (k, v) => { o[k] = v; } });
  assert.deepEqual(St.lesInnstillingar(ls({})), { rekord: 0, lyd: true, sognaord: true, ordbok: [] });
  assert.deepEqual(St.lesInnstillingar(ls({ rekord: '{oops', lyd: '"ja"', sognaord: 'null', ordbok: '5' })), { rekord: 0, lyd: true, sognaord: true, ordbok: [] });
  assert.deepEqual(St.lesInnstillingar(ls({ rekord: '-4', ordbok: '[1,"start:1"]' })), { rekord: 0, lyd: true, sognaord: true, ordbok: ['start:1'] });
  assert.deepEqual(St.lesInnstillingar({ getItem() { throw new Error('x'); } }), { rekord: 0, lyd: true, sognaord: true, ordbok: [] });
  assert.deepEqual(St.lesInnstillingar(undefined), { rekord: 0, lyd: true, sognaord: true, ordbok: [] });
  const o = {}; St.lagre('rekord', 812, ls(o)); St.lagre('sognaord', false, ls(o));
  assert.deepEqual(St.lesInnstillingar(ls(o)), { rekord: 812, lyd: true, sognaord: false, ordbok: [] });
  assert.equal(St.lagre('x', 1, { setItem() { throw new Error('full'); } }), false);
});

// ---------------------------------- U7 (statisk) ----------------------------------
const APP = ['index.html', 'manifest.webmanifest', 'sw.js', '.nojekyll', 'js/core.js', 'js/ord.js', 'js/render.js', 'js/store.js',
  'js/audio.js', 'js/main.js', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png'];
const GODKJENT = new Set([...APP.map((f) => 'docs/' + f), 'package.json', 'tests/unit.test.js', 'tests/e2e.mjs', 'README.md', 'HANDOVER.md', 'ORDLISTE.md', 'tools/make-icons.html']);
function filer(dir, rot = dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? filer(p, rot) : [path.relative(rot, p).split(path.sep).join('/')];
  });
}
test('U7 statisk kontroll av pakka', () => {
  const alle = filer(ROT);
  assert.ok(alle.length <= 20, `for mange filer: ${alle.length}`);
  for (const f of alle) assert.ok(GODKJENT.has(f), `ikkje godkjent fil: ${f}`);
  const app = filer(path.join(ROT, 'docs')).sort();
  assert.deepEqual(app, [...APP].sort());
  const les = (f) => fs.readFileSync(path.join(ROT, 'docs', f), 'utf8');
  const tekst = APP.filter((f) => !f.endsWith('.png')).map((f) => [f, les(f)]);
  for (const [f, t] of tekst) {
    assert.ok(!/https?:\/\//i.test(t), `ekstern URL i ${f}`);
    assert.ok(!/(src|href)\s*=\s*["']\//i.test(t) && !/register\(\s*["']\//.test(t), `absolutt sti i ${f}`);
    assert.ok(!/joyride|halfbrick|barry|steakfries|zapper/i.test(t), `forbode term i ${f}`);
  }
  assert.ok(!alle.some((f) => /\.(png|jpe?g|gif|webp|svg|ico|avif)$/i.test(f) && !APP.includes(f.replace(/^docs\//, ''))), 'framande biletfiler');
  const sw = les('sw.js');
  const pre = [...sw.match(/PRECACHE = \[([\s\S]*?)\]/)[1].matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]).sort();
  assert.deepEqual(pre, APP.filter((f) => f !== 'sw.js' && f !== '.nojekyll').sort());
  const ver = sw.match(/CACHE_VERSION = '([^']+)'/)[1];
  assert.match(ver, /^fjoraflyg-/);
  assert.equal(les('js/main.js').match(/const VERSJON = '([^']+)'/)[1], ver, 'versjon i Om ≠ CACHE_VERSION');
  const m = JSON.parse(les('manifest.webmanifest'));
  assert.equal(m.start_url, './'); assert.equal(m.scope, './'); assert.equal(m.display, 'standalone'); assert.equal(m.orientation, 'landscape');
  assert.ok(m.theme_color && m.background_color && m.name);
  assert.ok(m.icons.some((i) => i.purpose === 'any') && m.icons.some((i) => i.purpose === 'maskable'));
  for (const [f, s] of [['icons/icon-192.png', 192], ['icons/icon-512.png', 512], ['icons/icon-maskable-512.png', 512]]) {
    const b = fs.readFileSync(path.join(ROT, 'docs', f));
    assert.equal(b.toString('latin1', 1, 4), 'PNG'); assert.equal(b.readUInt32BE(16), s); assert.equal(b.readUInt32BE(20), s);
    assert.ok(m.icons.some((i) => i.src === f && i.sizes === `${s}x${s}`));
  }
  const html = les('index.html');
  assert.match(html, /<input[^>]*id="kamera"[^>]*capture="user"/);
  const gal = html.match(/<input[^>]*id="galleri"[^>]*>/)[0]; assert.ok(!/capture/.test(gal));
  assert.match(html, /src="js\/main\.js"/); assert.match(html, /href="manifest\.webmanifest"/);
  assert.match(les('js/main.js'), /register\('\.\/sw\.js'\)/);
  const core = les('js/core.js');
  assert.ok(!/Math\.random|Date\b|document|window/.test(core.replace(/\/\/.*$/gm, '')), 'core.js skal vere DOM-fri og utan Date/Math.random');
});
