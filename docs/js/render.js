// Fjøraflyg v2 – teikning. Les berre tilstanden; endrar han aldri. Flat vektor, 2–3 fargar per objekt, ingen konturar.
import { VERD, R, TAK, GOLV, SPELAR_X, LAG, STADER, ETAPPAR, LOOP_LENGD, MYNT_R, KRAFT_R, FLOKK, farleg, etappeVed } from './core.js';
import { HINDER } from './etappar.js';

export const P = { fjord: '#1E6FA8', djup: '#0B3C5D', sno: '#F4F8FB', oransje: '#FF8A1F', raud: '#C8372D', eng: '#6FAE4B', krem: '#E8D9B0',
  skum: '#3A2E5A', is: '#BFE3F2', gran: '#1F4D3A', morell: '#8E1B2E', gul: '#FFD45A', graa: '#5B6670' };
const BAKKE = 612;
const TEST = typeof location !== 'undefined' && new URLSearchParams(location.search).get('test') === '1';
let c = null, selfie = null, flamme = 0;
const lagCache = new Map(); // berre gjeldande og neste etappe
const kast = { t0: -9, y: 0 }, fade = { fra: -1, t0: -9 };
let bannerE = -1, sisteE = 0;
export const teljar = {}; // berre fylt med ?test=1
const tel = TEST ? (k) => { teljar[k] = (teljar[k] || 0) + 1; } : () => {};
export const kosmetikk = { skjerf: P.raud, jetpack: P.djup, flamme: P.oransje };

const rect = (f, x, y, w, h) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
const sirk = (f, x, y, r) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill(); };
function poly(f, ...p) { c.fillStyle = f; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); }
function tekst(f, t, x, y, px) { c.fillStyle = f; c.font = `bold ${px}px system-ui, sans-serif`; c.textAlign = 'center'; c.fillText(t, x, y); }
function lerret(w, h) { const k = document.createElement('canvas'); k.width = w; k.height = h; return k; }
const vind = (f, x0, y0, nx, ny, dx, dy, w, h) => { for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) rect(f, x0 + i * dx, y0 + j * dy, w, h); };
function hus(x, w, h, vegg, tak) { rect(vegg, x, BAKKE - h, w, h); poly(tak, x - 6, BAKKE - h, x + w / 2, BAKKE - h - w * 0.35, x + w + 6, BAKKE - h); }
function skilt(namn, x, y) { if (!namn) return; c.font = 'bold 15px system-ui, sans-serif'; const w = c.measureText(namn).width + 14; rect(P.djup, x - w / 2, y - 18, w, 24); tekst(P.sno, namn, x, y, 15); }

// ---------- Stader (maks ~25 linjer kvar) ----------
const STAD = {
  fjord(x) { rect(P.fjord, x - 300, BAKKE - 20, 600, 20); poly(P.sno, x - 60, BAKKE - 22, x - 20, BAKKE - 60, x - 20, BAKKE - 22); rect(P.djup, x - 80, BAKKE - 22, 90, 8); },
  dampskipskaien(x) { rect(P.krem, x - 140, BAKKE - 30, 280, 30); rect(P.djup, x - 140, BAKKE - 8, 280, 8); for (let i = 0; i < 6; i++) rect(P.djup, x - 130 + i * 50, BAKKE - 46, 8, 20);
    rect(P.raud, x + 40, BAKKE - 110, 80, 60); poly(P.djup, x + 34, BAKKE - 110, x + 80, BAKKE - 140, x + 126, BAKKE - 110); },
  hofslund(x) { hus(x - 90, 180, 150, P.sno, P.djup); vind(P.fjord, x - 76, BAKKE - 136, 7, 4, 24, 32, 14, 18); rect(P.oransje, x - 20, BAKKE - 40, 40, 40); },
  baardsen(x) { rect(P.graa, x - 30, BAKKE - 40, 60, 40); sirk(P.djup, x, BAKKE - 98, 14); rect(P.djup, x - 12, BAKKE - 86, 24, 46); rect(P.djup, x + 12, BAKKE - 80, 22, 8); },
  smahus(x) { hus(x - 160, 80, 70, P.raud, P.djup); hus(x - 50, 70, 60, P.krem, P.raud); hus(x + 50, 90, 80, P.sno, P.djup); vind(P.djup, x + 62, BAKKE - 60, 3, 1, 26, 0, 12, 16); },
  sentrumspark(x) { rect(P.eng, x - 150, BAKKE - 14, 300, 14); for (let i = 0; i < 4; i++) { rect(P.djup, x - 120 + i * 80, BAKKE - 60, 8, 46); sirk(P.eng, x - 116 + i * 80, BAKKE - 76, 28); } },
  krydder(x) { hus(x - 70, 140, 90, P.krem, P.raud); rect(P.oransje, x - 50, BAKKE - 70, 100, 18); vind(P.djup, x - 56, BAKKE - 44, 4, 1, 32, 0, 18, 24); },
  kommunehuset(x) { rect(P.sno, x - 120, BAKKE - 170, 240, 170); vind(P.fjord, x - 104, BAKKE - 156, 8, 5, 28, 30, 16, 18); rect(P.djup, x - 120, BAKKE - 178, 240, 10); },
  kulturhuset(x) { rect(P.krem, x - 130, BAKKE - 140, 260, 140); poly(P.raud, x - 140, BAKKE - 140, x + 140, BAKKE - 140, x + 90, BAKKE - 190, x - 60, BAKKE - 190); rect(P.djup, x - 30, BAKKE - 60, 60, 60); },
  meieriet(x) { hus(x - 110, 220, 110, P.sno, P.graa); rect(P.graa, x + 60, BAKKE - 200, 30, 90); vind(P.djup, x - 96, BAKKE - 90, 6, 2, 34, 36, 18, 18); },
  fosshaugane(x, s) { // fire tribunar som fyller seg etter tilskodarar
    const fyll = Math.min(1, s.tilskodarar / 7025), pos = [[-360, 220], [-120, 240], [140, 240], [400, 220]];
    rect(P.eng, x - 480, BAKKE - 16, 1000, 16);
    for (let k = 0; k < 4; k++) { const tx = x + pos[k][0], w = pos[k][1]; rect(P.djup, tx - w / 2, BAKKE - 130, w, 114); rect(P.raud, tx - w / 2, BAKKE - 140, w, 12);
      const n = Math.floor(fyll * 40); for (let i = 0; i < n; i++) sirk(i % 3 ? P.sno : P.oransje, tx - w / 2 + 12 + (i % 10) * (w - 24) / 9, BAKKE - 112 + Math.floor(i / 10) * 24, 6); }
    for (const dx of [-500, 520]) { rect(P.graa, x + dx, BAKKE - 260, 10, 244); rect(P.krem, x + dx - 20, BAKKE - 276, 50, 20); }
  },
  staonopao(x) { rect(P.raud, x - 150, BAKKE - 70, 300, 46); tekst(P.sno, 'Stao no pao', x, BAKKE - 37, 28); rect(P.djup, x - 140, BAKKE - 24, 8, 24); rect(P.djup, x + 132, BAKKE - 24, 8, 24); },
  sognahallen(x) { rect(P.fjord, x - 150, BAKKE - 120, 300, 120); poly(P.djup, x - 160, BAKKE - 120, x, BAKKE - 170, x + 160, BAKKE - 120); rect(P.sno, x - 30, BAKKE - 60, 60, 60); },
  stedje(x) { hus(x - 60, 120, 80, P.sno, P.raud); rect(P.sno, x - 18, BAKKE - 150, 36, 70); poly(P.djup, x - 24, BAKKE - 150, x, BAKKE - 210, x + 24, BAKKE - 150); },
  frukthagar(x) { for (let i = 0; i < 6; i++) { const tx = x - 250 + i * 100; rect(P.djup, tx - 4, BAKKE - 50, 8, 50); sirk(P.eng, tx, BAKKE - 74, 34); sirk(i % 2 ? P.raud : P.morell, tx - 12, BAKKE - 70, 6); sirk(P.raud, tx + 10, BAKKE - 84, 6); } },
  haukasen(x) { rect(P.graa, x - 260, BAKKE - 10, 520, 10); rect(P.sno, x - 40, BAKKE - 90, 80, 80); rect(P.fjord, x - 30, BAKKE - 110, 60, 20); rect(P.raud, x + 120, BAKKE - 60, 6, 50); poly(P.oransje, x + 126, BAKKE - 60, x + 160, BAKKE - 52, x + 126, BAKKE - 44); },
  rindabotn(x) { rect(P.graa, x - 160, BAKKE - 8, 320, 8); hus(x - 40, 100, 70, P.raud, P.djup); rect(P.djup, x + 90, BAKKE - 100, 6, 100); rect(P.djup, x + 80, BAKKE - 110, 26, 16); rect(P.sno, x - 120, BAKKE - 80, 6, 80); for (let i = 0; i < 5; i++) rect(P.djup, x - 124, BAKKE - 76 + i * 14, 14, 3); },
  holentrekket(x) { c.fillStyle = P.djup; c.save(); c.translate(x - 220, BAKKE); c.rotate(-0.42); c.fillRect(0, -4, 520, 4); for (let i = 1; i < 6; i++) c.fillRect(i * 85, -4, 4, 40); c.restore(); rect(P.graa, x - 230, BAKKE - 60, 14, 60); },
  neumantrekket(x) { c.fillStyle = P.graa; c.save(); c.translate(x - 160, BAKKE); c.rotate(-0.33); c.fillRect(0, -3, 380, 3); for (let i = 1; i < 5; i++) c.fillRect(i * 80, -3, 3, 30); c.restore(); },
  hodlekvetrekket(x) { c.fillStyle = P.djup; c.save(); c.translate(x - 200, BAKKE); c.rotate(-0.28); c.fillRect(0, -3, 440, 3); for (let i = 1; i < 6; i++) c.fillRect(i * 75, -3, 3, 32); c.restore(); rect(P.raud, x - 214, BAKKE - 40, 26, 40); },
  dalalaaven(x) { hus(x - 80, 160, 90, P.morell, P.djup); rect(P.krem, x - 30, BAKKE - 54, 60, 54); rect(P.oransje, x - 60, BAKKE - 82, 40, 20); rect(P.oransje, x + 20, BAKKE - 82, 40, 20); },
  slalombakkar(x) { poly(P.sno, x - 300, BAKKE, x - 40, BAKKE - 220, x + 300, BAKKE); for (let i = 0; i < 6; i++) { rect(i % 2 ? P.raud : P.fjord, x - 200 + i * 60, BAKKE - 40 - (i < 4 ? i : 6 - i) * 40, 4, 22); } },
  langrennsstadion(x) { rect(P.sno, x - 260, BAKKE - 12, 520, 12); for (let i = 0; i < 5; i++) { rect(P.graa, x - 220 + i * 110, BAKKE - 120, 6, 108); rect(P.gul, x - 228 + i * 110, BAKKE - 128, 22, 10); } rect(P.djup, x - 60, BAKKE - 60, 120, 48); },
  ryssete(x) { for (let i = 0; i < 5; i++) { const tx = x - 160 + i * 80, h = 80 - i * 12; poly(P.gran, tx - 24, BAKKE, tx, BAKKE - h, tx + 24, BAKKE); } },
  hoegehaug(x) { poly(P.sno, x - 260, BAKKE, x, BAKKE - 200, x + 260, BAKKE); poly(P.is, x - 60, BAKKE - 154, x, BAKKE - 200, x + 60, BAKKE - 154); rect(P.djup, x - 3, BAKKE - 236, 6, 36); rect(P.raud, x + 3, BAKKE - 236, 22, 12); },
  kalvavatni(x) { c.fillStyle = P.is; c.beginPath(); c.ellipse(x, BAKKE - 8, 220, 16, 0, 0, 6.2832); c.fill(); rect(P.sno, x - 120, BAKKE - 12, 80, 3); },
  lerum(x) { rect(P.graa, x - 200, BAKKE - 150, 400, 150); rect(P.djup, x - 120, BAKKE - 260, 34, 110); rect(P.djup, x + 60, BAKKE - 230, 30, 80); vind(P.gul, x - 180, BAKKE - 130, 9, 3, 42, 40, 20, 14); },
  sentrumslys(x, s, lys) { for (let i = 0; i < 6; i++) { const hx = x - 300 + i * 110, h = 70 + (i % 3) * 30; rect(i % 2 ? P.djup : P.skum, hx, BAKKE - h, 90, h);
    for (let j = 0; j < 4; j++) rect(lys > (i * 4 + j) / 24 ? P.gul : P.graa, hx + 10 + (j % 2) * 44, BAKKE - h + 14 + Math.floor(j / 2) * 26, 18, 14); } },
};

// ---------- Førehandsrenderte lag (himmel + fjell + fjellrygg) per etappe ----------
function profil(f, w, base, amp, per, fase, k) {
  k.fillStyle = f; k.beginPath(); k.moveTo(0, VERD.h);
  for (let x = 0; x <= w; x += 16) k.lineTo(x, base - amp * (0.6 * Math.sin(x / per * 6.2832 + fase) + 0.4 * Math.sin(x / per * 15.7 + fase * 2)));
  k.lineTo(w, VERD.h); k.closePath(); k.fill();
}
function lagFor(e) {
  if (lagCache.has(e)) return lagCache.get(e);
  const et = ETAPPAR[e], himmel = lerret(VERD.b, VERD.h), hk = himmel.getContext('2d');
  const gr = hk.createLinearGradient(0, 0, 0, VERD.h); gr.addColorStop(0, et.himmel[0]); gr.addColorStop(1, et.himmel[1]); // einaste gradient
  hk.fillStyle = gr; hk.fillRect(0, 0, VERD.b, VERD.h);
  const W = 2048, fjell = lerret(W, VERD.h), rygg = lerret(W, VERD.h);
  const fk = fjell.getContext('2d'); profil(et.fjell, W, 380, 150, W / 2, e, fk);
  if (e === 4 || e === 0) profil(P.sno, W, 330, 120, W / 2, e, fk); // snøtoppar
  if (e !== 4) { fk.globalCompositeOperation = 'source-atop'; fk.fillStyle = et.fjell; fk.fillRect(0, 380, W, VERD.h); fk.globalCompositeOperation = 'source-over'; }
  profil(et.rygg, W, 520, 50, W / 4, e * 1.7, rygg.getContext('2d'));
  const l = { himmel, fjell, rygg, W };
  lagCache.set(e, l);
  return l;
}
function rydLag(e) { const n = (e + 1) % 6; for (const k of [...lagCache.keys()]) if (k !== e && k !== n && k !== fade.fra) lagCache.delete(k); }
function flis(img, faktor, x, W) { const off = ((x * faktor) % W + W) % W; c.drawImage(img, -off, 0); if (W - off < VERD.b) c.drawImage(img, W - off, 0); }
function bakgrunn(e, s) { const l = lagFor(e); c.drawImage(l.himmel, 0, 0); flis(l.fjell, LAG[0].faktor, s.x, l.W); flis(l.rygg, LAG[1].faktor, s.x, l.W); }

export function init(canvas) { c = canvas.getContext('2d'); lagFor(0); lagFor(1); }
export function settSelfie(bm) { if (selfie && selfie !== bm && selfie.close) selfie.close(); selfie = bm || null; }
export function harSelfie() { return !!selfie; }
export function teiknAndlet(k, x, y, r, bm = selfie) {
  if (bm) { k.save(); k.beginPath(); k.arc(x, y, r, 0, 6.2832); k.clip(); k.drawImage(bm, x - r, y - r, 2 * r, 2 * r); k.restore(); }
  else {
    k.fillStyle = P.krem; k.beginPath(); k.arc(x, y, r, 0, 6.2832); k.fill(); k.fillStyle = P.djup;
    for (const sx of [-0.35, 0.35]) { k.beginPath(); k.arc(x + r * sx, y - r * 0.15, r * 0.12, 0, 6.2832); k.fill(); }
    k.fillStyle = P.raud; k.beginPath(); k.arc(x, y + r * 0.15, r * 0.45, 0.2, Math.PI - 0.2); k.fill();
  }
}
export function hending(e, tid, s) {
  if (e.type === 'lag_fell_ut') { kast.t0 = tid; kast.y = s.y; }
  if (e.type === 'etappe') { if (e.n !== sisteE || e.runde > 0) { fade.fra = sisteE; fade.t0 = tid; } sisteE = e.n; bannerE = e.n; rydLag(e.n); }
}

// ---------- Hinder ----------
function hinder(o, s, sx, tid) {
  const t = s.t, d = HINDER[o.type], fa = farleg(o, t);
  switch (o.type) {
    case 'kran': rect(P.oransje, sx, TAK, o.w, o.h); for (let y = TAK + 10; y < TAK + o.h - 14; y += 28) rect(P.djup, sx + 8, y, o.w - 16, 6); rect(P.djup, sx - 30, TAK, o.w + 60, 10); rect(P.djup, sx + o.w / 2 - 12, TAK + o.h - 14, 24, 14); break;
    case 'maase': sirk(P.sno, sx, o.y, o.r * 0.8); poly(P.graa, sx - o.r * 1.4, o.y - 6 + 6 * Math.sin(tid * 14), sx, o.y - 2, sx + o.r * 1.4, o.y - 6 + 6 * Math.sin(tid * 14)); poly(P.oransje, sx - o.r * 0.8, o.y, sx - o.r * 1.3, o.y + 3, sx - o.r * 0.8, o.y + 6); break;
    case 'mast': rect(P.graa, sx + o.w / 2 - 6, o.y + 16, 12, o.h); rect(P.djup, sx, o.y, o.w, 20); rect(P.gul, sx + 4, o.y + 4, o.w - 8, 10); break;
    case 'flaggstong': rect(P.sno, sx + o.w / 2 - 4, o.y, 8, o.h); poly(P.raud, sx + o.w / 2 + 4, o.y + 4, sx + o.w / 2 + 60, o.y + 18 + 4 * Math.sin(tid * 6), sx + o.w / 2 + 4, o.y + 34); sirk(P.oransje, sx + o.w / 2, o.y, 7); break;
    case 'skilt': { const ax = o.gx + 45 - s.x; c.save(); c.strokeStyle = P.djup; c.lineWidth = 4; c.beginPath(); c.moveTo(ax, TAK); c.lineTo(sx, o.y); c.stroke(); c.restore(); rect(P.oransje, sx - o.r, o.y - o.r * 0.8, 2 * o.r, 1.6 * o.r); rect(P.djup, sx - o.r * 0.6, o.y - 4, o.r * 1.2, 8); break; }
    case 'fontene': case 'damp': {
      const per = d.paa + d.av, fase = t < o.tOn ? -1 : (t - o.tOn) % per, varsel = !fa && ((t < o.tOn && o.tOn - t <= d.varsel) || (fase >= d.paa && per - fase <= d.varsel));
      const fot = o.type === 'damp' ? P.graa : P.djup, str = o.type === 'damp' ? P.sno : P.is;
      rect(fot, sx - 6, GOLV - 30, o.w + 12, 30 + VERD.h - GOLV);
      if (o.type === 'damp') rect(P.raud, sx + o.w / 2 - 14, GOLV - 70, 28, 40);
      if (fa) { rect(str, sx, o.y, o.w, GOLV - 30 - o.y); sirk(str, sx + o.w / 2, o.y + 6, o.w / 2 + 4); }
      else if (varsel && Math.floor(tid * 8) % 2 === 0) rect(P.oransje, sx - 6, GOLV - 34, o.w + 12, 8);
      break;
    }
    case 'flomlys':
      rect(P.graa, sx - 8, o.y - 10, 14, 36);
      if (o.tF >= 0 && t < o.tF) { c.fillStyle = P.gul; for (let x = 0; x < VERD.b; x += 40) c.fillRect(x, o.y + 6, 22, 4); }
      else if (fa) { rect(P.gul, 0, o.y, VERD.b, o.h); rect(P.sno, 0, o.y + 5, VERD.b, o.h - 10); }
      break;
    case 'tkrok': { const n = 4, sp = o.w / n; rect(P.djup, sx, TAK, o.w, 6); for (let i = 0; i < n; i++) { const hx = sx + ((i * sp + tid * 40) % o.w); rect(P.graa, hx, TAK + 6, 5, o.h - 20); rect(P.oransje, hx - 16, TAK + o.h - 16, 37, 8); } break; }
    case 'tre': { const mx = sx + o.w / 2; rect(P.djup, mx - 6, o.y + o.h * 0.5, 12, o.h * 0.5);
      if ((o.g & 1) === 0) for (let i = 0; i < 3; i++) poly(P.gran, mx - o.w / 2 - 6 + i * 6, o.y + 40 + i * (o.h * 0.22), mx, o.y + i * (o.h * 0.2), mx + o.w / 2 + 6 - i * 6, o.y + 40 + i * (o.h * 0.22));
      else { rect(P.sno, mx - 5, o.y, 10, o.h); sirk(P.eng, mx, o.y + 20, o.w / 2 + 6); } break; }
    case 'traakkemaskin': rect(P.raud, sx, o.y, o.w, o.h - 20); rect(P.djup, sx - 4, o.y + o.h - 22, o.w + 8, 22); rect(P.sno, sx + 14, o.y + 8, 36, 24);
      if (o.tF >= 0 && t < o.tF + 0.3 && Math.floor(tid * 10) % 2 === 0) { sirk(P.gul, sx + 4, o.y + 40, 10); sirk(P.gul, sx + 4, o.y + 14, 6); } break;
    case 'snoefokk': c.fillStyle = 'rgba(244,248,251,0.55)'; for (let i = 0; i < 30; i++) { const px = sx + ((i * 97) % o.w), py = TAK + ((i * 131 + (o.a < 0 ? -1 : 1) * tid * 220) % (GOLV - TAK) + (GOLV - TAK)) % (GOLV - TAK); c.fillRect(px, py, 4, 14); }
      poly(P.sno, sx + o.w / 2 - 14, o.a < 0 ? 110 : 600, sx + o.w / 2, o.a < 0 ? 84 : 626, sx + o.w / 2 + 14, o.a < 0 ? 110 : 600); break;
    case 'hogspent': rect(P.djup, sx, o.y, o.w, o.h); if (o.w > 20) rect(P.oransje, sx + o.w / 2 - 6, o.y - 4, 12, 12); else rect(P.djup, sx - 10, o.y, o.w + 20, 8); break;
  }
  tel(o.type);
}
function prosjektil(p, sx, tid) {
  if (p.type === 'fotball') { sirk(P.sno, sx, p.y, p.r); sirk(P.djup, sx + 3, p.y - 2, p.r * 0.38); }
  else if (p.type === 'fly') { rect(P.sno, sx - 30, p.y - 6, 60, 12); poly(P.raud, sx + 30, p.y - 6, sx + 38, p.y, sx + 30, p.y + 6); poly(P.fjord, sx - 6, p.y, sx + 6, p.y - 22, sx + 14, p.y); poly(P.fjord, sx - 30, p.y - 6, sx - 34, p.y - 18, sx - 22, p.y - 6); }
  else for (let k = 0; k < p.n; k++) { const bx = sx + FLOKK[k][0], by = p.y + FLOKK[k][1]; sirk(P.sno, bx, by, p.r * 0.75); poly(P.graa, bx - p.r * 1.2, by - 4 + 5 * Math.sin(tid * 16 + k), bx, by, bx + p.r * 1.2, by - 4 + 5 * Math.sin(tid * 16 + k)); }
  tel(p.type);
}
function varselMerke(v, s, tid) {
  if (Math.floor(tid * 6) % 2) return;
  if (v.type === 'fly') { sirk(P.gul, VERD.b - 30, v.y, 10); sirk(P.raud, VERD.b - 56, v.y, 8); return; }
  poly(P.oransje, VERD.b - 8, v.y - 26, VERD.b - 52, v.y, VERD.b - 8, v.y + 26); rect(P.djup, VERD.b - 24, v.y - 12, 6, 16); rect(P.djup, VERD.b - 24, v.y + 8, 6, 6);
}
// ---------- Samleobjekt og kraftobjekt ----------
function samle(m, sx, tid) {
  const y = m.y + Math.sin(tid * 4 + m.x * 0.01) * 2, r = MYNT_R;
  switch (m.type) {
    case 'eple': sirk((m.x & 64) ? P.eng : P.raud, sx, y, r); rect(P.djup, sx - 1, y - r - 5, 3, 7); poly(P.eng, sx + 2, y - r - 2, sx + 12, y - r - 8, sx + 8, y - r + 1); break;
    case 'plomme': c.fillStyle = P.skum; c.beginPath(); c.ellipse(sx, y, r * 0.8, r, 0, 0, 6.2832); c.fill(); rect(P.eng, sx - 1, y - r - 5, 3, 7); break;
    case 'skjerf': rect(P.raud, sx - r, y - 6, 2 * r, 12); rect(P.sno, sx - r / 3, y - 6, r / 1.5, 12); rect(P.raud, sx + r - 8, y + 6, 8, 12); break;
    case 'morell': sirk(P.morell, sx - 7, y + 4, r * 0.6); sirk(P.morell, sx + 7, y + 6, r * 0.6); poly(P.eng, sx - 7, y - 2, sx + 2, y - r - 6, sx + 7, y); break;
    case 'kakao': rect(P.krem, sx - r * 0.8, y - r * 0.6, r * 1.6, r * 1.4); rect(P.djup, sx - r * 0.6, y - r * 0.6, r * 1.2, 5); rect(P.krem, sx + r * 0.8, y - 4, 6, 10); break;
    case 'snoekrystall': c.fillStyle = P.is; for (let k = 0; k < 3; k++) { c.save(); c.translate(sx, y); c.rotate(k * 1.047 + tid); c.fillRect(-r, -2, 2 * r, 4); c.restore(); } sirk(P.sno, sx, y, 4); break;
    case 'lyspaere': sirk(P.gul, sx, y - 3, r * 0.85); rect(P.graa, sx - 6, y + r * 0.6, 12, 8); break;
  }
  tel(m.type);
}
function kraft(k, sx, tid) {
  const y = k.y + Math.sin(tid * 3) * 4, r = KRAFT_R;
  sirk('rgba(244,248,251,0.35)', sx, y, r + 8);
  switch (k.type) {
    case 'saft': rect(P.raud, sx - 9, y - 10, 18, 26); rect(P.sno, sx - 5, y - 20, 10, 10); rect(P.krem, sx - 9, y, 18, 6); break;
    case 'regnjakke': poly(P.oransje, sx - 16, y + 16, sx - 12, y - 12, sx, y - 18, sx + 12, y - 12, sx + 16, y + 16); rect(P.djup, sx - 1, y - 12, 3, 28); break;
    case 'fruktkorg': rect(P.krem, sx - 16, y - 2, 32, 16); sirk(P.raud, sx - 7, y - 4, 7); sirk(P.eng, sx + 7, y - 4, 7); break;
    case 'fjordbaot': poly(P.raud, sx - 20, y, sx + 20, y, sx + 14, y + 10, sx - 14, y + 10); rect(P.djup, sx - 1, y - 20, 3, 20); poly(P.sno, sx + 2, y - 20, sx + 16, y - 4, sx + 2, y - 4); break;
    case 'supporterbuss': rect(P.raud, sx - 20, y - 10, 40, 20); vind(P.sno, sx - 16, y - 7, 4, 1, 9, 0, 6, 7); sirk(P.djup, sx - 11, y + 10, 5); sirk(P.djup, sx + 11, y + 10, 5); break;
    case 'maonaskin': sirk(P.gul, sx, y, 15); sirk(P.skum, sx + 7, y - 4, 13); break;
  }
  tel('kraft:' + k.type);
}

// ---------- Spelar og laget ----------
function spelar(s, tid, hald) {
  const y = s.y, x = SPELAR_X, kr = s.kraft && s.kraft.type;
  if (kr === 'fjordbaot') { poly(P.raud, x - 44, y + R - 2, x + 44, y + R - 2, x + 34, y + R + 14, x - 34, y + R + 14); }
  if (kr === 'maonaskin') { rect(P.djup, x - 46, y + R + 2, 92, 5); }
  if (hald && !kr) { flamme = (flamme + 1) % 4; poly(kosmetikk.flamme, x - 30, y + 10, x - 22, y + 34 + flamme * 4, x - 14, y + 10); poly(P.gul, x - 26, y + 10, x - 22, y + 24 + flamme * 3, x - 18, y + 10); }
  rect(kosmetikk.jetpack, x - 34, y - 14, 18, 30);
  rect(P.fjord, x - 16, y + 4, 32, 26);
  rect(kosmetikk.skjerf, x - 18, y + 2, 36, 8); rect(kosmetikk.skjerf, x - 26, y + 4, 10, 18);
  if (s.uskadd > 0 && Math.floor(tid * 12) % 2) c.globalAlpha = 0.5;
  teiknAndlet(c, x, y - 12, R * 0.82);
  c.globalAlpha = 1;
  if (s.skjold) sirk('rgba(255,138,31,0.25)', x, y, R + 16);
  if (kr === 'supporterbuss' || kr === 'maonaskin') sirk('rgba(244,248,251,0.25)', x, y, R + 12);
}
function lagkamerat(x, y, i) { rect([P.raud, P.oransje, P.fjord, P.eng, P.morell][i], x - 10, y + 4, 20, 7); sirk(P.krem, x, y - 4, 10); sirk(P.djup, x + 4, y - 6, 2); }

// ---------- Hovudteikning ----------
export function teikn(s, tid, hald) {
  if (!c) return;
  const e = s.etappe; lagFor(e);
  if (s.tInnEtappe > 3 && !lagCache.has((e + 1) % 6)) lagFor((e + 1) % 6); // neste etappe blir førehandsrendra midt i etappa, ikkje ved skiftet
  if (fade.fra < 0 && lagCache.size > 2) rydLag(e);
  // Krysstoning ved etappeskifte (1,5 s)
  const fa = fade.fra >= 0 ? 1 - (tid - fade.t0) / 1.5 : 0;
  bakgrunn(e, s);
  if (fa > 0 && fade.fra !== e && lagCache.has(fade.fra)) { c.globalAlpha = fa; bakgrunn(fade.fra, s); c.globalAlpha = 1; } else if (fa <= 0) fade.fra = -1;
  // Hodlekve: dag til skumring; etappe 6: lysa blir tende
  const prog = Math.min(1, etappeVed(s.x).off / ETAPPAR[e].lengd);
  if (e === 4) { c.globalAlpha = 0.3 * prog; rect(P.skum, 0, 0, VERD.b, VERD.h); c.globalAlpha = 1; }
  // Stadlag (0,60)
  const f2 = LAG[2].faktor, base = s.runde * LOOP_LENGD * f2, mid = s.x * f2;
  for (let i = 0; i < STADER.length; i++) {
    const st = STADER[i], x = st.sx + base - mid;
    if (x < -600 || x > VERD.b + 600) continue;
    STAD[st.id](x, s, e === 5 ? 0.3 + prog : 0);
    if (st.skilt) skilt(st.namn, x, BAKKE + 34);
  }
  // Forgrunn (1,00)
  rect(e === 4 ? P.sno : e === 0 ? P.fjord : P.gran, 0, GOLV, VERD.b, VERD.h - GOLV);
  c.fillStyle = e === 4 ? P.is : P.djup; for (let x = -((s.x) % 80); x < VERD.b; x += 80) c.fillRect(x, GOLV + 10, 40, 4);
  // Kveld i runde 2, natt frå runde 3
  if (s.runde >= 1) { c.globalAlpha = s.runde === 1 ? 0.28 : 0.5; rect(s.runde === 1 ? P.skum : '#0A1426', 0, 0, VERD.b, VERD.h); c.globalAlpha = 1; }
  // Objekt
  for (let i = 0; i < s.mynt.length; i++) { const m = s.mynt[i]; if (m.aktiv) { const sx = m.x - s.x; if (sx > -40 && sx < VERD.b + 40) samle(m, sx, tid); } }
  if (s.kraftObj.aktiv) { const sx = s.kraftObj.x - s.x; if (sx > -40 && sx < VERD.b + 40) kraft(s.kraftObj, sx, tid); }
  for (let i = 0; i < s.hinder.length; i++) {
    const o = s.hinder[i]; if (!o.aktiv || o.form === 'utlysar') continue;
    const sx = o.x - s.x, w = o.form === 'sirkel' ? o.r : o.w;
    if (o.type !== 'flomlys' && (sx + w < -80 || sx - (o.r || 0) > VERD.b + 80)) continue;
    if (o.type === 'flomlys' && sx > VERD.b + 80) continue;
    hinder(o, s, sx, tid);
  }
  for (let i = 0; i < s.prosjektil.length; i++) { const p = s.prosjektil[i]; if (p.aktiv) prosjektil(p, p.x - s.x, tid); }
  for (let i = 0; i < s.varsel.length; i++) { const v = s.varsel[i]; if (v.aktiv) varselMerke(v, s, tid); }
  // Laget i formasjon bak spelaren
  for (let i = 0; i < s.tropp; i++) lagkamerat(SPELAR_X - 60 - i * 34, s.y + ((i % 2) ? 26 : -22) + Math.sin(tid * 3 + i) * 4, i);
  if (tid - kast.t0 < 0.8) { const k = tid - kast.t0; lagkamerat(SPELAR_X - 60 - k * 200, kast.y + k * k * 900, 0); }
  spelar(s, tid, hald);
}
export function nullstillTeljar() { for (const k of Object.keys(teljar)) delete teljar[k]; }
