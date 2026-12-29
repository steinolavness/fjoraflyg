// Fjøraflyg – ende-til-ende-testar med Playwright (Chromium).
// Køyr: node tests/e2e.mjs [E1 E2 E3]. Miljø: PW_CORE (sti til playwright-core), CHROME_PATH, SKJERM_DIR (skjermbilete).
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VAL = process.argv.slice(2).length ? process.argv.slice(2) : ['E1', 'E2', 'E3'];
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
const S = (p) => p.evaluate(() => { const s = window.__fjoraflyg.state(); return { t: s.t, x: s.x, y: s.y, vy: s.vy, ferdig: s.ferdig, sone: s.sone, tilskodarar: s.tilskodarar }; });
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
  const swf = path.join(APPDIR, 'sw.js'); fs.writeFileSync(swf, fs.readFileSync(swf, 'utf8').replace("'fjoraflyg-v1'", "'fjoraflyg-v2'"));
  // Appen blir opna på nytt med nett (registration.update() etter offline-veksling heng i headless Chromium)
  await p.reload();
  await p.locator('#oppdater').waitFor({ state: 'visible' }); logg('banner', await p.evaluate(() => caches.keys()));
  await p.waitForFunction(() => { caches.keys().then((k) => { window.__k = k; }); return window.__k && !window.__k.includes('fjoraflyg-v1'); }, null, { polling: 100 });
  const k = await p.evaluate(() => caches.keys());
  assert.ok(k.includes('fjoraflyg-v2') && k.includes('annan-cache') && !k.includes('fjoraflyg-v1'), `cachar: ${k}`);
  await ctx.close();
}

const TESTAR = { E1, E2, E3 };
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
