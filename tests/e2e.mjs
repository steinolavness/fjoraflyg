// Fjøraflyg – ende-til-ende-testar med Playwright (Chromium).
// Køyr: node tests/e2e.mjs [E1 … E8]. E5 og E8 er lange (køyr kvar for seg med nohup). Miljø: PW_CORE (sti til playwright-core), CHROME_PATH, SKJERM_DIR (skjermbilete).
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VAL = process.argv.slice(2).length ? process.argv.slice(2) : ['E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'E7', 'E8'];
async function lastPw() {
  for (const n of ['playwright', 'playwright-core']) { try { const m = await import(n); return m.default || m; } catch { /* prøv neste */ } }
  if (process.env.PW_CORE) { const m = await import(pathToFileURL(path.join(process.env.PW_CORE, 'index.js')).href); return m.default || m; }
  return null;
}
const pw = await lastPw();
if (!pw) { console.log('e2e ikkje køyrt: Playwright finst ikkje'); process.exit(2); }

// ---------- Statisk server med eiga app-kopi under /fjoraflyg/ (som GitHub Pages-undermappe) ----------
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '': 'text/plain' };
function startServer(dir) {
  const srv = http.createServer((req, res) => {
    const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (!u.startsWith('/fjoraflyg/')) { res.writeHead(404); res.end(); return; }
    let f = path.join(dir, u.slice('/fjoraflyg/'.length) || 'index.html');
    if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = fs.existsSync(path.join(f, 'index.html')) ? path.join(f, 'index.html') : null;
    if (!f) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise((ok) => srv.listen(0, '127.0.0.1', () => ok(srv)));
}
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fjoraflyg-e2e-'));
const APPDIR = path.join(tmp, 'app'); fs.cpSync(path.join(ROT, 'docs'), APPDIR, { recursive: true });
const srv = await startServer(APPDIR);
const BASE = `http://127.0.0.1:${srv.address().port}/fjoraflyg/`;
const browser = await pw.chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const SKJERM = process.env.SKJERM_DIR || null;

// ---------- Hjelparar ----------
const feil = [];
const T0 = Date.now(), logg = (...a) => { if (process.env.E2E_DEBUG) console.log(`  [${((Date.now() - T0) / 1000).toFixed(1)} s]`, ...a); };
function overvak(p, namn) {
  p.on('pageerror', (e) => feil.push(`${namn} pageerror: ${e.message}`));
  p.on('console', (m) => { if (m.type() === 'error') feil.push(`${namn} console.error: ${m.text()}`); });
  p.on('request', (r) => { const u = r.url(); if (!u.startsWith(BASE) && !u.startsWith('blob:') && !u.startsWith('data:')) feil.push(`${namn} ekstern førespurnad: ${u}`); });
  return p;
}
const S = (p) => p.evaluate(() => { const s = window.__fjoraflyg.state(); return { t: s.t, x: s.x, y: s.y, vy: s.vy, ferdig: s.ferdig, etappe: s.etappe, runde: s.runde, tilskodarar: s.tilskodarar }; });
const ventT = (p, dt) => p.evaluate((d) => { const t0 = window.__fjoraflyg.state().t; return new Promise((ok) => { const f = () => (window.__fjoraflyg.state().t >= t0 + d ? ok() : requestAnimationFrame(f)); f(); }); }, dt);
const synleg = (p, sel) => p.locator(sel).isVisible();
async function peikar(p, type, id) {
  await p.evaluate(([type, id]) => {
    const c = document.getElementById('spel'), r = c.getBoundingClientRect();
    c.dispatchEvent(new PointerEvent(type, { pointerId: id, bubbles: true, cancelable: true, pointerType: 'touch', isPrimary: id % 2 === 1, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }));
  }, [type, id]);
}
async function png(p, farge) {
  return Buffer.from(await p.evaluate(async (f) => {
    const c = document.createElement('canvas'); c.width = 300; c.height = 200; const x = c.getContext('2d'); x.fillStyle = f; x.fillRect(0, 0, 300, 200);
    const b = await new Promise((ok) => c.toBlob(ok, 'image/png')); return Array.from(new Uint8Array(await b.arrayBuffer()));
  }, farge));
}
const forhandPiksel = (p) => p.evaluate(() => Array.from(document.getElementById('forhand').getContext('2d').getImageData(120, 120, 1, 1).data.slice(0, 3)));
const precache = () => [...fs.readFileSync(path.join(APPDIR, 'sw.js'), 'utf8').match(/PRECACHE = \[([\s\S]*?)\]/)[1].matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]);
async function lastOppSelfie(p, farge) {
  await p.locator('#galleri').setInputFiles({ name: 'test.png', mimeType: 'image/png', buffer: await png(p, farge) });
  await p.locator('#selfieBruk').waitFor({ state: 'visible' });
  await p.click('#brukSelfie');
  await p.waitForFunction(() => window.__fjoraflyg.selfie() && document.getElementById('selfieMelding').textContent.includes('lagra'));
}

// ---------- E1: spel og layout ----------
async function E1() {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const p = overvak(await ctx.newPage(), 'E1');
  await p.goto(BASE + 'index.html?test=1');
  await p.click('#start');
  await ventT(p, 0.1);
  const a = await S(p), box = await p.locator('#spel').boundingBox();
  await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await p.mouse.down();
  await ventT(p, 3);
  const b = await S(p); await p.mouse.up();
  assert.ok(!b.ferdig && b.x > a.x + 500 && b.y < a.y - 100, `hald 3 s: x ${a.x}→${b.x}, y ${a.y}→${b.y}`);
  const fargar = await p.evaluate(() => { const c = document.getElementById('spel'), x = c.getContext('2d'); const s = new Set(); for (let i = 0; i < 64; i++) { const d = x.getImageData((i * 97) % c.width, (i * 53) % c.height, 1, 1).data; s.add(d.join()); } return s.size; });
  assert.ok(fargar > 5, `canvas einfarga (${fargar})`);
  await p.evaluate(() => window.__fjoraflyg.sett('uskadd', 1e9)); // uskadeleg resten av E1
  // To fingrar gir ikkje dobbel kraft, og éin aktiv peikar styrer
  await p.evaluate(() => { window.__fjoraflyg.sett('y', 624); window.__fjoraflyg.sett('vy', 0); });
  await peikar(p, 'pointerdown', 11); await peikar(p, 'pointerdown', 12);
  const c0 = await S(p); await ventT(p, 0.15); const c1 = await S(p);
  const acc = (c1.vy - c0.vy) / (c1.t - c0.t);
  assert.ok(acc > -1400 * 1.25 && acc < -1400 * 0.6, `akselerasjon med to fingrar: ${acc.toFixed(0)}`);
  await peikar(p, 'pointerup', 12); const d0 = await S(p); await ventT(p, 0.1); const d1 = await S(p);
  assert.ok(d1.vy < d0.vy - 50 || d1.vy <= -559 || d1.y <= 87, 'finger 1 skal framleis styre');
  await peikar(p, 'pointerup', 11); await p.waitForFunction(() => window.__fjoraflyg.state().vy > 0);
  // UI-knapp startar ikkje jetpacken
  await p.evaluate(() => { window.__fjoraflyg.sett('y', 300); window.__fjoraflyg.sett('vy', 0); });
  const lb = await p.locator('#lydHud').boundingBox();
  await p.mouse.move(lb.x + 24, lb.y + 24); await p.mouse.down(); const u0 = await S(p); await ventT(p, 0.3); const u1 = await S(p); await p.mouse.up();
  assert.ok(u1.vy > 0 && u1.y > u0.y, 'UI-knapp skal ikkje gi oppdrift');
  // pointercancel stoppar og pausar; ingen hopp ved gjenopptaking
  await peikar(p, 'pointerdown', 21); await p.waitForFunction(() => window.__fjoraflyg.state().vy < 0);
  await peikar(p, 'pointercancel', 21);
  await p.locator('#pause').waitFor({ state: 'visible' });
  // Mål første tidssteg etter «Hald fram» i sida (ingen rundtur): skal vere eitt vanleg steg, ikkje pausetida
  const hopp = await p.evaluate(() => new Promise((ok) => { const t0 = window.__fjoraflyg.state().t; document.getElementById('haldFram').click(); const f = () => { const t = window.__fjoraflyg.state().t; if (t > t0) ok(t - t0); else requestAnimationFrame(f); }; requestAnimationFrame(f); }));
  assert.ok(hopp <= 1 / 30 + 1e-6, `hopp ved gjenopptaking: ${hopp}`);
  await ventT(p, 0.2); assert.ok((await S(p)).vy > 0, 'jetpack skal vere av etter pointercancel');
  // visibilitychange pausar
  await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await p.locator('#pause').waitFor({ state: 'visible' });
  await p.evaluate(() => { delete document.visibilityState; });
  await p.click('#haldFram');
  // Frametid (p95) under drag
  await p.mouse.move(box.x + 300, box.y + 300); await p.mouse.down();
  const p95 = await p.evaluate(() => new Promise((ok) => { const d = []; let s = 0; const f = (t) => { if (s) d.push(t - s); s = t; if (d.length < 120) requestAnimationFrame(f); else { d.sort((a, b) => a - b); ok(d[Math.floor(d.length * 0.95)]); } }; requestAnimationFrame(f); }));
  await p.mouse.up();
  // Skjermbilete: landskap i sone 3
  if (SKJERM) { await p.evaluate(() => window.__fjoraflyg.sett('x', 16000)); await ventT(p, 3.5); await p.evaluate(() => window.__fjoraflyg.sett('uskadd', 0)); await p.screenshot({ path: path.join(SKJERM, 'landskap-sone3.png'), scale: 'css' }); }
  // Layout
  await p.click('#pauseKnapp'); await p.click('#pauseMeny');
  for (const [w, h] of [[892, 412], [640, 300]]) {
    await p.setViewportSize({ width: w, height: h });
    await p.waitForFunction(([w]) => document.getElementById('scene').getBoundingClientRect().width <= w, [w]);
    const m = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, sx: scrollX }));
    assert.ok(m.sw <= m.cw && m.sx === 0, `sidescroll ved ${w}×${h}`);
    const små = await p.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => b.getBoundingClientRect()).filter((r) => r.width < 48 || r.height < 48).length);
    assert.equal(små, 0, `knappar under 48 px ved ${w}×${h}`);
  }
  await p.setViewportSize({ width: 360, height: 780 });
  await p.locator('#snu').waitFor({ state: 'visible' });
  assert.ok((await p.locator('#snu').innerText()).includes('Snu telefonen'));
  if (SKJERM) await p.screenshot({ path: path.join(SKJERM, 'portrett.png') });
  await ctx.close();
  return `p95 frametid under drag: ${p95.toFixed(1)} ms`;
}

// ---------- E2: selfie ----------
async function E2() {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const p = overvak(await ctx.newPage(), 'E2');
  await p.goto(BASE + 'index.html?test=1');
  await p.evaluate(() => navigator.serviceWorker.ready);
  await p.click('#selfieKnapp');
  assert.ok(await synleg(p, '#taSelfie') && await synleg(p, '#velGalleri') && !(await synleg(p, '#fjernSelfie')));
  const smil = await forhandPiksel(p);
  await p.locator('#galleri').setInputFiles({ name: 'raud.png', mimeType: 'image/png', buffer: await png(p, '#ff0000') });
  await p.locator('#selfieBruk').waitFor({ state: 'visible' });
  const fr = await forhandPiksel(p); assert.ok(fr[0] > 200 && fr[1] < 40, `førehandsvising ${fr}`);
  await p.click('#brukSelfie'); await p.waitForFunction(() => window.__fjoraflyg.selfie());
  await lastOppSelfie(p, '#0000ff');
  const etter = await forhandPiksel(p); assert.ok(etter[2] > 200 && etter[0] < 40, `førehandsvising etter «Bruk»: ${etter}`);
  const lagra = await p.evaluate(() => new Promise((ok, feil) => { const r = indexedDB.open('fjoraflyg'); r.onerror = feil; r.onsuccess = () => { const q = r.result.transaction('selfie').objectStore('selfie').getAll(); q.onsuccess = async () => { const bm = await createImageBitmap(q.result[0]); const c = new OffscreenCanvas(1, 1).getContext('2d'); c.drawImage(bm, 64, 64, 1, 1, 0, 0, 1, 1); ok({ n: q.result.length, px: Array.from(c.getImageData(0, 0, 1, 1).data.slice(0, 3)), str: [bm.width, bm.height] }); }; }; }));
  assert.equal(lagra.n, 1, 'ny selfie skal erstatte den gamle'); assert.ok(lagra.px[2] > 200 && lagra.px[0] < 40, `lagra farge ${lagra.px}`); assert.deepEqual(lagra.str, [128, 128]);
  await p.reload(); await p.waitForFunction(() => window.__fjoraflyg && window.__fjoraflyg.selfie());
  await p.click('#selfieKnapp'); await p.click('#fjernSelfie');
  await p.locator('#selfieStadfest').waitFor({ state: 'visible' }); await p.click('#jaFjern');
  await p.waitForFunction(() => !window.__fjoraflyg.selfie());
  assert.deepEqual(await forhandPiksel(p), smil, 'skal vise smilefigur etter fjerning');
  await p.locator('#galleri').setInputFiles({ name: 'notat.txt', mimeType: 'text/plain', buffer: Buffer.from('hei') });
  await p.waitForFunction(() => document.getElementById('selfieMelding').textContent.includes('ikkje eit bilete'));
  assert.ok(await synleg(p, '#velGalleri'));
  await lastOppSelfie(p, '#00ff00');
  if (SKJERM) await p.screenshot({ path: path.join(SKJERM, 'selfie-panel.png') });
  const cache = await p.evaluate(async () => { const ut = []; for (const k of await caches.keys()) for (const r of await (await caches.open(k)).keys()) ut.push(r.url); return ut; });
  const lov = new Set(precache().map((f) => BASE + f));
  assert.ok(cache.length > 0 && cache.every((u) => lov.has(u)), `uventa i Cache Storage: ${cache.filter((u) => !lov.has(u))}`);
  await ctx.close();
}

// ---------- E3: PWA, offline og oppdatering ----------
async function E3() {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const p = overvak(await ctx.newPage(), 'E3');
  await p.goto(BASE + 'index.html?test=1');
  await p.waitForFunction(() => navigator.serviceWorker.controller && navigator.serviceWorker.controller.state === 'activated');
  await p.click('#selfieKnapp'); await lastOppSelfie(p, '#ff8800'); await p.click('#selfiepanel .tilbake');
  await p.click('#start'); await p.evaluate(() => window.__fjoraflyg.steg(3000, false));
  await p.locator('#slutt').waitFor({ state: 'visible' });
  const rekord = await p.evaluate(() => JSON.parse(localStorage.getItem('rekord'))); logg('rekord', rekord);
  assert.ok(rekord > 0, 'rekord skal lagrast');
  await ctx.setOffline(true);
  await p.reload(); await p.waitForFunction(() => window.__fjoraflyg && window.__fjoraflyg.selfie());
  assert.ok((await p.locator('#menyRekord').innerText()).includes(String(rekord)));
  await p.click('#start'); await ventT(p, 0.5);
  assert.ok((await S(p)).x > 100, 'spel offline'); logg('offline ok', await p.evaluate(() => caches.keys()));
  await ctx.setOffline(false);
  await p.evaluate(() => caches.open('annan-cache').then((c) => c.put('./framand', new Response('x'))));
  const swf = path.join(APPDIR, 'sw.js'); fs.writeFileSync(swf, fs.readFileSync(swf, 'utf8').replace("'fjoraflyg-v2'", "'fjoraflyg-v3'"));
  // Appen blir opna på nytt med nett (registration.update() etter offline-veksling heng i headless Chromium)
  await p.reload();
  await p.locator('#oppdater').waitFor({ state: 'visible' }); logg('banner', await p.evaluate(() => caches.keys()));
  await p.waitForFunction(() => { caches.keys().then((k) => { window.__k = k; }); return window.__k && !window.__k.includes('fjoraflyg-v2'); }, null, { polling: 100 });
  const k = await p.evaluate(() => caches.keys());
  assert.ok(k.includes('fjoraflyg-v3') && k.includes('annan-cache') && !k.includes('fjoraflyg-v2'), `cachar: ${k}`);
  fs.writeFileSync(swf, fs.readFileSync(swf, 'utf8').replace("'fjoraflyg-v3'", "'fjoraflyg-v2'")); // tilbake for seinare testar
  await ctx.close();
}

// ---------- Felles for E4–E8: autopilot frå unit.test.js (same kode), køyrd i sida med verkeleg rAF ----------
const UNIT = fs.readFileSync(path.join(ROT, 'tests', 'unit.test.js'), 'utf8');
const BOT_SRC = UNIT.slice(UNIT.indexOf('// BOT-START'), UNIT.indexOf('// BOT-SLUTT'));
async function injiserBot(p, k = 1) {
  await p.evaluate(async ([src, base, k]) => {
    const C = await import(base + 'js/core.js'); const bot = new Function(src + '\nreturn lagBot;')()(C);
    const f = window.__fjoraflyg; window.__hend = []; window.__stopp = false; f.sett('auto', true);
    const loop = () => {
      if (window.__stopp) return;
      for (let i = 0; i < k; i++) { const s = f.state(); if (s.ferdig) break; f.steg(1, bot(s)); for (const h of f.state().hendingar) window.__hend.push({ ...h, t: f.state().t, e: f.state().etappe }); }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }, [BOT_SRC, BASE, k]);
}
const ventMs = (p, ms) => p.evaluate((ms) => new Promise((ok) => { const t0 = performance.now(); const f = () => (performance.now() - t0 >= ms ? ok() : requestAnimationFrame(f)); f(); }), ms);
const himmelPiksel = (p) => p.evaluate(() => Array.from(document.getElementById('spel').getContext('2d').getImageData(Math.floor(document.getElementById('spel').width / 2), 3, 1, 1).data.slice(0, 3)));
const tilRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const fargeTal = (p) => p.evaluate(() => { const c = document.getElementById('spel'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, s = new Set(); for (let i = 0; i < d.length; i += 4 * 211) s.add((d[i] >> 3) + ',' + (d[i + 1] >> 3) + ',' + (d[i + 2] >> 3)); return s.size; });
const ET = JSON.parse(JSON.stringify((await import(pathToFileURL(path.join(APPDIR, 'js', 'etappar.js')).href)).ETAPPAR.map((e) => ({ namn: e.namn, himmel: e.himmel }))));
const TYPAR_PER_ETAPPE = [['kran', 'maase', 'mast'], ['kran', 'maase', 'flaggstong', 'skilt', 'fontene'], ['mast', 'flomlys', 'fotball'], ['maaseflokk', 'fly'], ['tkrok', 'tre', 'traakkemaskin', 'snoefokk'], ['kran', 'mast', 'hogspent', 'damp']];
const HINDERTYPAR = ['kran', 'maase', 'mast', 'flaggstong', 'skilt', 'fontene', 'flomlys', 'fotball', 'maaseflokk', 'fly', 'tkrok', 'tre', 'traakkemaskin', 'snoefokk', 'hogspent', 'damp'];
const SAMLETYPAR = ['eple', 'plomme', 'skjerf', 'morell', 'kakao', 'snoekrystall', 'lyspaere'];
const skjermDir = SKJERM || fs.mkdtempSync(path.join(os.tmpdir(), 'fjoraflyg-skjerm-'));

// ---------- E4: etappeskifte, HUD, panel og migrering ----------
async function E4() {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const p = overvak(await ctx.newPage(), 'E4');
  await p.goto(BASE + 'index.html?test=1'); await p.click('#start');
  await p.evaluate(() => { window.__fjoraflyg.sett('auto', true); window.__fjoraflyg.sett('uskadd', 1e9); });
  let førre = null;
  for (let n = 1; n <= 5; n++) {
    await p.evaluate((n) => { const f = window.__fjoraflyg; f.etappe(n); f.steg(2, false); }, n);
    await p.waitForFunction((n) => window.__fjoraflyg.state().etappe === n - 1, n);
    if (n > 1) { await p.locator('#banner').waitFor({ state: 'visible' }); assert.ok((await p.locator('#banner').innerText()).includes(`Etappe ${n}: ${ET[n - 1].namn}`)); }
    await ventMs(p, 1700);
    const px = await himmelPiksel(p);
    if (førre) assert.ok(px.some((v, i) => Math.abs(v - førre[i]) > 12), `himmelen endrar seg ikkje ${n - 1}→${n}: ${px}`);
    førre = px;
  }
  // HUD for kraftobjekt, kombo og skjold
  await p.evaluate(() => { const f = window.__fjoraflyg; f.sett('kraft', { type: 'saft', tid: 3 }); f.sett('kombo', 3); f.sett('skjold', true); });
  await p.waitForFunction(() => !document.getElementById('kraftbar').hidden && document.getElementById('kraftTxt').textContent === 'Saft' && document.getElementById('kombo').textContent === '×3' && !document.getElementById('skjold').hidden);
  // Panela «Oppdrag» og «Garderobe»
  await p.click('#pauseKnapp'); await p.click('#pauseMeny');
  await p.click('#oppdragKnapp'); await p.locator('#oppdragpanel').waitFor({ state: 'visible' });
  assert.equal(await p.locator('#oppdragListe li').count(), 3); assert.ok((await p.locator('#rangTxt').innerText()).length > 0);
  await p.click('#oppdragpanel .tilbake'); await p.click('#gardeKnapp'); await p.locator('#garderobe').waitFor({ state: 'visible' });
  assert.ok(await p.locator('#garderobe button[data-type]').count() >= 10); await p.click('#garderobe .tilbake');
  await ctx.close();
  // Migrering: data i v1-format før lasting
  const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const q = await ctx2.newPage(); // overvakinga startar etter førebuinga (biletsida ber om /favicon.ico utanfor appen)
  await q.goto(BASE + 'icons/icon-192.png');
  await q.evaluate(async () => {
    localStorage.setItem('rekord', '4321'); localStorage.setItem('lyd', 'false'); localStorage.setItem('sognaord', 'false'); localStorage.setItem('ordbok', JSON.stringify(['start:1', 'mynt:1']));
    const c = new OffscreenCanvas(128, 128); const x = c.getContext('2d'); x.fillStyle = '#00ff00'; x.fillRect(0, 0, 128, 128); const blob = await c.convertToBlob({ type: 'image/png' });
    await new Promise((ok, feil) => { const r = indexedDB.open('fjoraflyg', 1); r.onupgradeneeded = () => r.result.createObjectStore('selfie'); r.onerror = feil; r.onsuccess = () => { const t = r.result.transaction('selfie', 'readwrite'); t.objectStore('selfie').put(blob, 'eg'); t.oncomplete = () => { r.result.close(); ok(); }; }; });
  });
  overvak(q, 'E4-mig'); await q.goto(BASE + 'index.html?test=1');
  await q.waitForFunction(() => window.__fjoraflyg && window.__fjoraflyg.selfie());
  assert.ok((await q.locator('#menyRekord').innerText()).includes('4321'));
  assert.ok((await q.locator('#lyd').innerText()).includes('av') && (await q.locator('#sognaord').innerText()).includes('av'));
  await q.click('#ordbokKnapp'); assert.ok((await q.locator('#ordTal').innerText()).startsWith('2 av'), 'ordboka frå v1 er bevart');
  assert.equal(await q.evaluate(() => localStorage.getItem('rekord')), '4321');
  await ctx2.close();
}

// ---------- E5: fullt gjennomspel med autopilot (verkeleg rAF, 4 steg per frame) ----------
async function E5() {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const p = overvak(await ctx.newPage(), 'E5');
  await p.goto(BASE + 'index.html?test=1'); await p.click('#start');
  await injiserBot(p, 4); await p.locator('#banner').waitFor({ state: 'visible' });
  const rapport = [];
  for (let n = 0; n < 6; n++) {
    const t0 = await p.evaluate(() => window.__fjoraflyg.teljar());
    if (n > 0) {
      await p.waitForFunction((n) => window.__fjoraflyg.state().etappe === n || window.__fjoraflyg.state().ferdig, n, { timeout: 60000, polling: 50 });
      assert.ok(!(await S(p)).ferdig, `boten døydde før etappe ${n + 1}: ${await p.evaluate(() => window.__fjoraflyg.state().arsak)}`);
      await p.locator('#banner').waitFor({ state: 'visible' });
    }
    if (n === 0) assert.ok((await p.locator('#banner').innerText()).includes('Etappe 1: Fjøra'), 'banner etappe 1'); // hendinga kom før boten vart injisert
    else assert.ok(await p.evaluate((n) => window.__hend.some((h) => h.type === 'etappe' && h.n === n && h.runde === 0), n), `etappe-hending ${n + 1}`);
    await ventMs(p, 1700);
    const px = await himmelPiksel(p), forv = tilRgb(ET[n].himmel[0]);
    assert.ok(px.every((v, i) => Math.abs(v - forv[i]) <= 70), `himmel etappe ${n + 1}: ${px} vs ${forv}`);
    const nf = await fargeTal(p); assert.ok(nf >= 12, `berre ${nf} fargar i etappe ${n + 1}`);
    await p.screenshot({ path: path.join(skjermDir, `etappe${n + 1}.png`) });
    // vent til neste etappe (eller runde 2) før teljing av hinder og stader i denne
    await p.waitForFunction((n) => { const s = window.__fjoraflyg.state(); return s.ferdig || s.etappe !== n; }, n, { timeout: 60000, polling: 50 });
    assert.ok(!(await S(p)).ferdig, `boten døydde i etappe ${n + 1}: ${await p.evaluate(() => window.__fjoraflyg.state().arsak)}`);
    const t1 = await p.evaluate(() => window.__fjoraflyg.teljar());
    const sett = TYPAR_PER_ETAPPE[n].filter((t) => (t1[t] || 0) > (t0[t] || 0)); assert.ok(sett.length > 0, `ingen hindertype for etappe ${n + 1} teikna`);
    const stader = await p.evaluate((n) => window.__hend.filter((h) => h.type === 'stad' && h.e === n).map((h) => h.id), n);
    assert.ok(stader.length > 0, `ingen stad i etappe ${n + 1}`);
    rapport.push(`${n + 1}:${sett.join('/')}`);
  }
  await p.waitForFunction(() => window.__fjoraflyg.state().runde >= 1, null, { timeout: 20000 });
  await p.evaluate(() => { window.__stopp = true; });
  const tel = await p.evaluate(() => window.__fjoraflyg.teljar());
  const manglar = [...HINDERTYPAR, ...SAMLETYPAR].filter((t) => !tel[t]); assert.deepEqual(manglar, [], `ikkje teikna: ${manglar}`);
  const vl = await p.evaluate(() => window.__fjoraflyg.varselLogg());
  assert.ok(vl.length > 10, 'varselloggen er tom'); const korte = vl.filter((v) => v.tVarsel >= 0 && v.tFarleg - v.tVarsel < 0.8 - 1e-9);
  assert.deepEqual(korte, [], `for korte varsel: ${JSON.stringify(korte.slice(0, 3))}`);
  const sett = new Set(vl.map((v) => v.type)); for (const t of ['fontene', 'flomlys', 'fotball', 'maaseflokk', 'fly', 'traakkemaskin', 'damp']) assert.ok(sett.has(t), `varsel for ${t} manglar`);
  const s = await S(p); await ctx.close();
  return `runde ${s.runde + 1} nådd etter ${s.t.toFixed(0)} s speletid, ${vl.length} varsel, ${rapport.join(' ')}`;
}

// ---------- E6: mobilemulering og touch ----------
async function E6() {
  const ctx = await browser.newContext({ viewport: { width: 892, height: 412 }, deviceScaleFactor: 2.75, isMobile: true, hasTouch: true });
  const p = overvak(await ctx.newPage(), 'E6');
  await p.goto(BASE + 'index.html?test=1');
  await p.locator('#start').tap();
  await p.evaluate(() => window.__fjoraflyg.sett('uskadd', 1e9));
  const cdp = await ctx.newCDPSession(p), box = await p.locator('#spel').boundingBox();
  const pkt = (id, dx = 0) => ({ x: box.x + box.width / 2 + dx, y: box.y + box.height / 2, id, radiusX: 4, radiusY: 4, force: 1 });
  await p.touchscreen.tap(box.x + 50, box.y + 50); // kort trykk skal ikkje krasje
  await p.evaluate(() => { window.__fjoraflyg.sett('y', 560); window.__fjoraflyg.sett('vy', 0); });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [pkt(1)] });
  const a = await S(p); await ventT(p, 1.5); const b = await S(p);
  assert.ok(b.y < a.y - 100, `stig ikkje ved touch-hald: ${a.y}→${b.y}`);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await p.waitForFunction(() => window.__fjoraflyg.state().vy > 0); const c0 = await S(p); await ventT(p, 0.3); assert.ok((await S(p)).y > c0.y, 'fell ikkje etter slepp');
  // Fleirfinger: to fingrar gir ikkje dobbel kraft
  await p.evaluate(() => { window.__fjoraflyg.sett('y', 600); window.__fjoraflyg.sett('vy', 0); });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [pkt(1), pkt(2, 80)] });
  const d0 = await S(p); await ventT(p, 0.15); const d1 = await S(p);
  const acc = (d1.vy - d0.vy) / (d1.t - d0.t); assert.ok(acc > -1400 * 1.25 && acc < -1400 * 0.6, `fleirfinger-akselerasjon ${acc.toFixed(0)}`);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  // Canvas-storleik: devicePixelRatio avgrensa til 2
  const cs = await p.evaluate(() => { const c = document.getElementById('spel'), r = document.getElementById('scene').getBoundingClientRect(); return { cw: c.width, sw: r.width, dpr: devicePixelRatio }; });
  assert.ok(cs.dpr > 2 && Math.abs(cs.cw - Math.round(cs.sw * 2)) <= 1, `canvas ${cs.cw} vs scene ${cs.sw} (dpr ${cs.dpr})`);
  // Rotasjon til portrett og tilbake
  await p.setViewportSize({ width: 412, height: 892 });
  await p.locator('#snu').waitFor({ state: 'visible' }); await p.waitForFunction(() => !document.getElementById('pause').hidden);
  await p.setViewportSize({ width: 892, height: 412 });
  await p.locator('#snu').waitFor({ state: 'hidden' });
  const hopp = await p.evaluate(() => new Promise((ok) => { const t0 = window.__fjoraflyg.state().t; document.getElementById('haldFram').click(); const f = () => { const t = window.__fjoraflyg.state().t; if (t > t0) ok(t - t0); else requestAnimationFrame(f); }; requestAnimationFrame(f); }));
  assert.ok(hopp <= 1 / 30 + 1e-6, `hopp etter rotasjon: ${hopp}`);
  await ctx.close();
  return `canvas ${cs.cw} px for scene ${cs.sw} px ved dpr ${cs.dpr}`;
}

// ---------- E7: meta-progresjon ende til ende ----------
async function E7() {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const p = overvak(await ctx.newPage(), 'E7');
  await p.goto(BASE + 'index.html?test=1');
  await p.waitForFunction(() => navigator.serviceWorker.controller);
  await p.evaluate(() => localStorage.setItem('stjerner', '2')); // éin stjerne frå rang Ballhentar (3)
  await p.reload(); await p.waitForFunction(() => window.__fjoraflyg);
  await p.click('#selfieKnapp'); await lastOppSelfie(p, '#00ffff'); await p.click('#selfiepanel .tilbake');
  await p.click('#start'); await injiserBot(p, 4);
  await p.waitForFunction(() => window.__hend.some((h) => h.type === 'oppdrag_ferdig') || window.__fjoraflyg.state().ferdig, null, { timeout: 90000 });
  const fullf = await p.evaluate(() => window.__hend.filter((h) => h.type === 'oppdrag_ferdig').map((h) => h.id)); assert.ok(fullf.length > 0, 'ingen oppdrag_ferdig');
  await p.evaluate(() => { window.__stopp = true; window.__fjoraflyg.sett('uskadd', 0); window.__fjoraflyg.sett('tropp', 0); window.__fjoraflyg.sett('skjold', false); window.__fjoraflyg.sett('kraft', null); });
  await p.evaluate(() => { const f = window.__fjoraflyg; for (let i = 0; i < 200 && !f.state().ferdig; i++) f.steg(60, false); });
  await p.locator('#slutt').waitFor({ state: 'visible' });
  const st = Number(await p.locator('#sluttStjerner').innerText()); assert.ok(st >= 3, `stjerner ${st}`);
  assert.equal(await p.locator('#sluttRang').innerText(), 'Ballhentar');
  assert.ok(await p.locator('#sluttOppdrag li[data-nytt]').count() >= 1, 'neste oppdrag kom ikkje inn');
  const lagra = await p.evaluate(() => JSON.parse(localStorage.getItem('oppdrag'))); for (const id of fullf) assert.ok(!lagra.aktive.includes(id) && lagra.ferdige.includes(id));
  // Garderobe: lås opp og vel
  await p.click('#sluttMeny'); await p.click('#gardeKnapp');
  const knapp = p.locator('#gJetpack button[data-id="oransje"]'); assert.ok(await knapp.isEnabled(), 'oransje jetpack er ikkje låst opp'); await knapp.click();
  await p.reload(); await p.waitForFunction(() => window.__fjoraflyg && window.__fjoraflyg.selfie());
  assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('kosmetikk')).jetpack), 'oransje');
  await p.click('#gardeKnapp'); assert.ok(await p.locator('#gJetpack button[data-id="oransje"].valt').count() === 1); await p.click('#garderobe .tilbake');
  const jp = await p.evaluate(() => { const c = document.getElementById('spel'), k = c.width / 1280, s = window.__fjoraflyg.state(); return Array.from(c.getContext('2d').getImageData(Math.round((320 - 30) * k), Math.round((s.y - 8) * k), 1, 1).data.slice(0, 3)); });
  assert.ok(Math.abs(jp[0] - 255) < 6 && Math.abs(jp[1] - 138) < 6 && Math.abs(jp[2] - 31) < 6, `jetpackfarge teikna: ${jp}`);
  // Offline: alt bevart og etappe 5 spelbar
  const før = await p.evaluate(() => ({ o: localStorage.getItem('oppdrag'), k: localStorage.getItem('kosmetikk'), r: localStorage.getItem('rekord'), s: localStorage.getItem('stjerner') }));
  await ctx.setOffline(true); await p.reload(); await p.waitForFunction(() => window.__fjoraflyg && window.__fjoraflyg.selfie());
  const etter = await p.evaluate(() => ({ o: localStorage.getItem('oppdrag'), k: localStorage.getItem('kosmetikk'), r: localStorage.getItem('rekord'), s: localStorage.getItem('stjerner') }));
  assert.deepEqual(etter, før);
  await p.click('#start'); await p.evaluate(() => { const f = window.__fjoraflyg; f.sett('uskadd', 1e9); f.etappe(5); });
  await ventT(p, 3); const s5 = await S(p); assert.equal(s5.etappe, 4);
  await ctx.close();
  return `oppdrag ${fullf.join(',')} fullført, ${st} stjerner`;
}

// ---------- E8: minne og ytelse ----------
async function E8() {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const p = overvak(await ctx.newPage(), 'E8');
  await p.goto(BASE + 'index.html?test=1'); await p.click('#start');
  const cdp = await ctx.newCDPSession(p); await cdp.send('HeapProfiler.enable');
  const heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); return (await cdp.send('Runtime.getHeapUsage')).usedSize; };
  await injiserBot(p, 1);
  await p.evaluate(() => { window.__ft = {}; let s = 0; const f = (t) => { if (window.__stopp) return; if (s) { const e = window.__fjoraflyg.state().etappe; (window.__ft[e] = window.__ft[e] || []).push(t - s); } s = t; requestAnimationFrame(f); }; requestAnimationFrame(f); });
  await p.waitForFunction(() => window.__fjoraflyg.state().t >= 20 || window.__fjoraflyg.state().ferdig, null, { timeout: 60000 });
  const h20 = await heap();
  await p.waitForFunction(() => window.__fjoraflyg.state().t >= 120 || window.__fjoraflyg.state().ferdig, null, { timeout: 150000 });
  const s = await S(p); const h120 = await heap();
  const ft = await p.evaluate(() => { window.__stopp = true; return window.__ft; });
  const alle = Object.values(ft).flat().sort((a, b) => a - b), med = alle[Math.floor(alle.length / 2)];
  const p95 = Object.fromEntries(Object.entries(ft).filter(([, v]) => v.length > 120).map(([e, v]) => { v.sort((a, b) => a - b); return [Number(e) + 1, v[Math.floor(v.length * 0.95)]]; }));
  await ctx.close();
  assert.ok(!s.ferdig, 'boten døydde i E8');
  const vekst = (h120 - h20) / 1048576; assert.ok(vekst <= 15, `heapen voks ${vekst.toFixed(1)} MB`);
  for (const [e, v] of Object.entries(p95)) assert.ok(v <= 3 * med, `p95 ${v.toFixed(1)} ms i etappe ${e} > 3 × median ${med.toFixed(1)}`);
  return `heap ${(h20 / 1048576).toFixed(1)}→${(h120 / 1048576).toFixed(1)} MB, median ${med.toFixed(1)} ms, p95 per etappe ${Object.entries(p95).map(([e, v]) => `${e}:${v.toFixed(1)}`).join(' ')}`;
}

const TESTAR = { E1, E2, E3, E4, E5, E6, E7, E8 };
let ok = 0, fail = 0;
for (const n of VAL) {
  const t0 = Date.now(), før = feil.length;
  try {
    const info = await TESTAR[n]();
    const nye = feil.slice(før); if (nye.length) throw new Error(nye.join('\n'));
    ok++; console.log(`✔ ${n} (${((Date.now() - t0) / 1000).toFixed(1)} s)${info ? ' – ' + info : ''}`);
  } catch (e) { fail++; console.log(`✖ ${n} (${((Date.now() - t0) / 1000).toFixed(1)} s): ${e.message}`); }
}
await browser.close(); srv.close(); fs.rmSync(tmp, { recursive: true, force: true });
console.log(`e2e: ${ok} bestått, ${fail} feila`);
process.exit(fail ? 1 : 0);
