// Fjøraflyg – lagring (v2: + oppdrag, stjerner, kosmetikk og migrering av ordboka frå v1).
import { OPPDRAG, RANGAR, KOSMETIKK_STD, KOSMETIKK_GRUNN } from './etappar.js';
// Innstillingar i localStorage, selfie berre i IndexedDB på eininga.
export const MAKS_BYTE = 15 * 1024 * 1024;
export const SELFIE_STR = 128;
const DB = 'fjoraflyg', BUTIKK = 'selfie', NØKKEL = 'eg';

// Senterklipp til kvadrat: gir kjeldeutsnitt {sx, sy, s} eller null ved ugyldig input
export function senterklipp(b, h) {
  if (!Number.isFinite(b) || !Number.isFinite(h) || b <= 0 || h <= 0) return null;
  const s = Math.min(b, h);
  return { sx: (b - s) / 2, sy: (h - s) / 2, s };
}

// Innstillingar: korrupt eller manglande lagring gir standardverdiar
export function lesInnstillingar(ls = globalThis.localStorage) {
  const std = { rekord: 0, lyd: true, sognaord: true, ordbok: [] };
  const les = (k) => { try { const v = ls?.getItem(k); return v == null ? undefined : JSON.parse(v); } catch { return undefined; } };
  const rekord = les('rekord'), lyd = les('lyd'), sognaord = les('sognaord'), ordbok = les('ordbok');
  return {
    rekord: Number.isFinite(rekord) && rekord >= 0 ? Math.floor(rekord) : std.rekord,
    lyd: typeof lyd === 'boolean' ? lyd : std.lyd,
    sognaord: typeof sognaord === 'boolean' ? sognaord : std.sognaord,
    ordbok: Array.isArray(ordbok) ? [...new Set(ordbok.filter((x) => typeof x === 'string').map((x) => x.replace(/^mynt:/, 'samle:')))] : std.ordbok,
  };
}
export function lagre(k, v, ls = globalThis.localStorage) { try { ls?.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }

// Selfie-lager over IndexedDB (idb kan stubbast i testar)
export function selfieLager(idb = globalThis.indexedDB) {
  let dbP = null;
  const opne = () => dbP || (dbP = new Promise((ok, feil) => {
    if (!idb) { feil(new Error('IndexedDB manglar')); return; }
    let req;
    try { req = idb.open(DB, 1); } catch (e) { feil(e); return; }
    req.onupgradeneeded = () => { const d = req.result; if (!d.objectStoreNames.contains(BUTIKK)) d.createObjectStore(BUTIKK); };
    req.onsuccess = () => ok(req.result);
    req.onerror = () => feil(req.error || new Error('IndexedDB feila'));
  }).catch((e) => { dbP = null; throw e; }));
  const tx = async (modus, fn) => {
    const d = await opne();
    return new Promise((ok, feil) => {
      const t = d.transaction(BUTIKK, modus); const r = fn(t.objectStore(BUTIKK));
      t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => feil(t.error || new Error('transaksjon feila'));
    });
  };
  return {
    lagre: (blob) => tx('readwrite', (st) => st.put(blob, NØKKEL)).then(() => true), // erstattar den gamle
    hent: () => tx('readonly', (st) => st.get(NØKKEL)).then((v) => v || null),
    fjern: () => tx('readwrite', (st) => st.delete(NØKKEL)).then(() => true),
  };
}

// ---------- Oppdrag, stjerner, rangar og kosmetikk (reine funksjonar + lagring) ----------
const POOL_ID = OPPDRAG.map((o) => o.id);
export const oppdragStd = () => ({ aktive: POOL_ID.slice(0, 3), framdrift: {}, ferdige: [], neste: 3 });
export function lesOppdrag(ls = globalThis.localStorage) {
  let o, st;
  try { o = JSON.parse(ls?.getItem('oppdrag') ?? 'null'); } catch { o = null; }
  try { st = JSON.parse(ls?.getItem('stjerner') ?? '0'); } catch { st = 0; }
  const ok = o && Array.isArray(o.aktive) && o.aktive.length === 3 && o.aktive.every((id) => POOL_ID.includes(id)) && new Set(o.aktive).size === 3
    && o.framdrift && typeof o.framdrift === 'object' && Array.isArray(o.ferdige) && Number.isInteger(o.neste);
  const res = ok ? { aktive: o.aktive.slice(), framdrift: { ...o.framdrift }, ferdige: o.ferdige.filter((id) => POOL_ID.includes(id)), neste: o.neste } : oppdragStd();
  for (const k of Object.keys(res.framdrift)) if (!Number.isFinite(res.framdrift[k])) delete res.framdrift[k];
  return { oppdrag: res, stjerner: Number.isInteger(st) && st >= 0 ? st : 0 };
}
export function lagreOppdrag(o, stjerner, ls = globalThis.localStorage) { return lagre('oppdrag', o, ls) && lagre('stjerner', stjerner, ls); }
// Aktive oppdrag som objekt til core.lag()
export const aktiveOppdrag = (o) => o.aktive.map((id) => ({ ...OPPDRAG.find((p) => p.id === id), framdrift: o.framdrift[id] || 0 }));
// Neste ledige oppdrag i poolen (deterministisk). Når alle er fullførte, går poolen rundt att.
function nesteLedig(o) {
  const n = POOL_ID.length;
  for (let k = 0; k < n; k++) { const id = POOL_ID[(o.neste + k) % n]; if (!o.aktive.includes(id) && !o.ferdige.includes(id)) { o.neste = (o.neste + k + 1) % n; return id; } }
  for (let k = 0; k < n; k++) { const id = POOL_ID[(o.neste + k) % n]; if (!o.aktive.includes(id)) { o.neste = (o.neste + k + 1) % n; return id; } }
  return null;
}
// Etter ein tur: fullførte oppdrag gir stjerner og blir bytte ut; samla framdrift blir lagra
export function avsluttTur(oppdrag, stjerner, ferdigIds, framdrift) {
  const o = { aktive: oppdrag.aktive.slice(), framdrift: { ...oppdrag.framdrift }, ferdige: oppdrag.ferdige.slice(), neste: oppdrag.neste };
  let st = stjerner; const nye = [];
  for (let i = 0; i < o.aktive.length; i++) {
    const id = o.aktive[i], p = OPPDRAG.find((x) => x.id === id);
    if (ferdigIds.includes(id)) {
      st += p.stjerner; o.ferdige.push(id); delete o.framdrift[id];
      const ny = nesteLedig(o); o.aktive[i] = ny; nye.push(ny);
    } else if (!p.einTur && !['etappe', 'tilsk', 'utantreff'].includes(p.type) && Number.isFinite(framdrift[id])) o.framdrift[id] = framdrift[id];
  }
  return { oppdrag: o, stjerner: st, nye };
}
export function rangFor(stjerner) {
  let i = 0; for (let k = 0; k < RANGAR.length; k++) if (stjerner >= RANGAR[k].stjerner) i = k;
  return { indeks: i, namn: RANGAR[i].namn, neste: RANGAR[i + 1] ? RANGAR[i + 1].stjerner : null };
}
export function opneKosmetikk(stjerner) {
  const ut = { skjerf: { ...KOSMETIKK_GRUNN.skjerf }, jetpack: { ...KOSMETIKK_GRUNN.jetpack }, flamme: { ...KOSMETIKK_GRUNN.flamme } };
  for (const r of RANGAR) if (stjerner >= r.stjerner) ut[r.laaser.type][r.laaser.id] = r.laaser.farge;
  return ut;
}
export function lesKosmetikk(stjerner, ls = globalThis.localStorage) {
  let k; try { k = JSON.parse(ls?.getItem('kosmetikk') ?? 'null'); } catch { k = null; }
  const open = opneKosmetikk(stjerner), ut = { ...KOSMETIKK_STD };
  if (k && typeof k === 'object') for (const t of ['skjerf', 'jetpack', 'flamme']) if (typeof k[t] === 'string' && open[t][k[t]]) ut[t] = k[t];
  return ut;
}
