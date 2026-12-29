// Fjøraflyg – lagring. Innstillingar i localStorage, selfie berre i IndexedDB på eininga.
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
    ordbok: Array.isArray(ordbok) ? ordbok.filter((x) => typeof x === 'string') : std.ordbok,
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
