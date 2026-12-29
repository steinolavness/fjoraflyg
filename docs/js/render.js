// Fjøraflyg – teikning. Les berre state; endrar han aldri. Flat vektor, ingen konturar.
import { VERD, R, TAK, SPELAR_X, LOOP_LENGD, LAG, STADER, MYNT_R } from './core.js';

export const P = { fjord: '#1E6FA8', djup: '#0B3C5D', sno: '#F4F8FB', oransje: '#FF8A1F', raud: '#C8372D', eng: '#6FAE4B', krem: '#E8D9B0', skum: '#3A2E5A' };
const BAKKE = 612; // grunnlinje for stadlaget
let ctx = null, selfie = null, himmelDag = null, himmelKveld = null;
const fliser = { fjell: null, rygg: null }, sprite = {};
const hist = { t: new Float32Array(256), y: new Float32Array(256), i: 0 };
const kast = { t0: -9, y: 0 }; let flamme = 0;

// Små teiknehjelparar
const rect = (c, f, x, y, w, h) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
const sirkel = (c, f, x, y, r) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill(); };
function poly(c, f, p) { c.fillStyle = f; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); }
function lerret(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
const tekst = (c, f, t, x, y, px, maks = 1e4) => { c.fillStyle = f; c.font = `bold ${px}px system-ui, sans-serif`; c.textAlign = 'center'; c.fillText(t, x, y, maks); };
const glatt = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const vindauge = (c, f, x0, y0, nx, ny, dx, dy, w, h) => { for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) rect(c, f, x0 + i * dx, y0 + j * dy, w, h); };

// Stadsprites: [breidd, høgd, teiknefunksjon]; botn = h
const STAD = {
  fjord: [520, 250, (c) => { poly(c, P.djup, [0, 250, 140, 40, 260, 250]); poly(c, P.sno, [140, 40, 105, 105, 175, 105]); poly(c, P.djup, [200, 250, 360, 10, 520, 250]); poly(c, P.sno, [360, 10, 318, 82, 402, 82]); rect(c, P.fjord, 0, 215, 520, 35); }],
  dampskipskaien: [300, 120, (c) => { rect(c, P.krem, 0, 92, 300, 12); for (let x = 10; x < 300; x += 40) rect(c, P.djup, x, 104, 8, 16); rect(c, P.raud, 170, 40, 100, 52); poly(c, P.djup, [160, 42, 220, 12, 280, 42]); rect(c, P.sno, 190, 58, 24, 18); rect(c, P.sno, 228, 58, 24, 18); }],
  hofslund: [320, 230, (c) => { rect(c, P.krem, 20, 90, 280, 140); poly(c, P.djup, [10, 92, 160, 30, 310, 92]); poly(c, P.krem, [110, 92, 160, 50, 210, 92]); poly(c, P.djup, [40, 92, 75, 40, 110, 92]); poly(c, P.djup, [210, 92, 245, 40, 280, 92]); vindauge(c, P.djup, 40, 110, 9, 3, 28, 36, 14, 22); rect(c, P.djup, 20, 170, 280, 5); rect(c, P.raud, 145, 196, 30, 34); }],
  baardsen: [80, 120, (c) => { rect(c, P.krem, 15, 80, 50, 40); rect(c, P.djup, 32, 40, 16, 40); sirkel(c, P.djup, 40, 32, 10); poly(c, P.djup, [28, 50, 14, 70, 20, 72, 34, 56]); }],
  smahus: [300, 110, (c) => { const f = [P.raud, P.sno, P.krem]; for (let i = 0; i < 3; i++) { const x = i * 100; rect(c, f[i], x + 10, 50, 80, 60); poly(c, P.djup, [x, 52, x + 50, 14, x + 100, 52]); rect(c, P.djup, x + 40, 80, 18, 30); } }],
  sentrumspark: [300, 120, (c) => { for (const x of [30, 120, 260]) { rect(c, P.djup, x - 4, 70, 8, 50); sirkel(c, P.eng, x, 60, 30); } rect(c, P.krem, 150, 100, 80, 20); poly(c, P.sno, [168, 100, 182, 40, 196, 100]); poly(c, P.fjord, [176, 100, 182, 62, 188, 100]); }],
  krydder: [200, 170, (c) => { rect(c, P.krem, 20, 70, 160, 100); poly(c, P.raud, [10, 72, 100, 10, 190, 72]); poly(c, P.krem, [70, 72, 100, 40, 130, 72]); vindauge(c, P.djup, 40, 90, 4, 2, 36, 40, 16, 24); rect(c, P.djup, 90, 135, 22, 35); }],
  kommunehuset: [300, 180, (c) => { rect(c, P.sno, 0, 30, 300, 150); rect(c, P.djup, 0, 24, 300, 8); vindauge(c, P.fjord, 18, 48, 10, 3, 28, 40, 16, 24); rect(c, P.djup, 130, 140, 40, 40); }],
  kulturhuset: [280, 170, (c) => { rect(c, P.djup, 0, 40, 280, 130); rect(c, P.oransje, 0, 40, 280, 14); rect(c, P.sno, 90, 70, 100, 34); tekst(c, P.djup, 'KINO', 140, 97, 26); vindauge(c, P.fjord, 20, 120, 6, 1, 44, 0, 30, 36); }],
  meieriet: [260, 170, (c) => { rect(c, P.raud, 0, 60, 260, 110); poly(c, P.djup, [-6, 62, 130, 20, 266, 62]); rect(c, P.raud, 200, 0, 22, 50); vindauge(c, P.sno, 20, 80, 6, 2, 40, 40, 20, 26); }],
  fosshaugane: [700, 200, (c) => {
    const namn = ['Sognekrafttribuna', 'Lerumtribuna', 'Sparebanken Norge tribuna', 'AMFI-Sogningen tribuna'];
    rect(c, P.eng, 0, 185, 700, 15);
    for (let i = 0; i < 4; i++) { const x = 10 + i * 172; rect(c, P.djup, x, 80, 160, 105); poly(c, P.fjord, [x - 6, 82, x + 80, 58, x + 166, 82]); rect(c, P.sno, x + 6, 62 - 30, 148, 22); tekst(c, P.djup, namn[i], x + 80, 48, 13, 140); }
  }],
  staonopao: [300, 160, (c) => { rect(c, P.djup, 20, 20, 10, 140); rect(c, P.djup, 270, 20, 10, 140); rect(c, P.oransje, 30, 26, 240, 70); tekst(c, P.djup, 'Stao no pao', 150, 72, 34); }],
  sognahallen: [360, 150, (c) => { rect(c, P.fjord, 0, 40, 360, 110); poly(c, P.sno, [0, 42, 30, 20, 330, 20, 360, 42]); rect(c, P.sno, 0, 70, 360, 10); rect(c, P.djup, 160, 110, 40, 40); }],
  stedje: [220, 230, (c) => { rect(c, P.sno, 30, 120, 170, 110); poly(c, P.djup, [20, 122, 115, 62, 210, 122]); rect(c, P.sno, 0, 80, 50, 150); poly(c, P.djup, [-4, 82, 25, 0, 54, 82]); vindauge(c, P.djup, 60, 145, 4, 1, 36, 0, 14, 34); rect(c, P.djup, 15, 180, 20, 50); }],
  frukthagar: [420, 110, (c) => { for (let i = 0; i < 7; i++) { const x = 30 + i * 60; rect(c, P.djup, x - 3, 70, 6, 40); sirkel(c, P.eng, x, 58, 26); for (let k = 0; k < 4; k++) sirkel(c, P.raud, x - 12 + (k % 2) * 22, 48 + (k >> 1) * 20, 5); } }],
  haukasen: [320, 120, (c) => { rect(c, P.eng, 0, 100, 320, 20); rect(c, P.sno, 30, 60, 120, 40); rect(c, P.djup, 30, 56, 120, 6); rect(c, P.fjord, 120, 30, 20, 30); poly(c, P.sno, [200, 40, 280, 34, 292, 40, 280, 46]); poly(c, P.raud, [232, 37, 222, 22, 232, 22, 246, 37]); poly(c, P.sno, [270, 36, 284, 24, 290, 24, 286, 36]); }],
  lerum: [340, 230, (c) => { rect(c, P.djup, 0, 110, 340, 120); poly(c, P.fjord, [0, 112, 60, 80, 120, 112, 180, 80, 240, 112, 300, 80, 340, 112]); rect(c, P.raud, 270, 0, 26, 112); rect(c, P.sno, 270, 20, 26, 8); vindauge(c, P.fjord, 20, 140, 8, 2, 40, 40, 24, 20); }],
  sentrumslys: [420, 160, (c) => { for (let i = 0; i < 5; i++) rect(c, P.djup, i * 84, 160 - (60 + (i * 37) % 70), 78, 60 + (i * 37) % 70); }],
};
const LYS = []; // vindauge i sentrumslys som blir tende i skumringa: [x, y]
for (let i = 0; i < 5; i++) { const h = 60 + (i * 37) % 70; for (let y = 160 - h + 12; y < 150; y += 22) for (let x = 10; x < 70; x += 20) LYS.push(i * 84 + x, y); }

// Periodisk fjellprofil (heiltalsperiodar over flisa gir sømlaus skjøt)
function profil(c, f, w, h, base, amp, per, fase) {
  c.fillStyle = f; c.beginPath(); c.moveTo(0, h);
  let sum = 0; for (let k = 0; k < per.length; k++) sum += 1 / (k + 1);
  for (let x = 0; x <= w; x += 10) { let y = 0; for (let k = 0; k < per.length; k++) y += Math.abs(Math.sin((x / w) * Math.PI * per[k] + fase[k])) / (k + 1); c.lineTo(x, base - amp * y / sum); }
  c.lineTo(w, h); c.closePath(); c.fill();
}

export function init(canvas) {
  ctx = canvas.getContext('2d');
  himmelDag = ctx.createLinearGradient(0, 0, 0, 620); himmelDag.addColorStop(0, P.fjord); himmelDag.addColorStop(1, P.sno);
  himmelKveld = ctx.createLinearGradient(0, 0, 0, 620); himmelKveld.addColorStop(0, P.skum); himmelKveld.addColorStop(1, P.oransje);
  const fj = lerret(2000, 380), a = fj.getContext('2d');
  profil(a, P.sno, 2000, 380, 380, 330, [3, 5, 8], [0.3, 1.1, 2.0]); // snøtoppar = same profil, forskyvd
  profil(a, P.djup, 2000, 380, 430, 330, [3, 5, 8], [0.3, 1.1, 2.0]);
  fliser.fjell = fj;
  const ry = lerret(2500, 220), b = ry.getContext('2d');
  profil(b, P.eng, 2500, 220, 220, 150, [4, 6, 10], [0.7, 0.2, 1.4]); b.globalAlpha = 0.35; profil(b, P.djup, 2500, 220, 230, 100, [6, 10], [1.0, 0.5]); b.globalAlpha = 1;
  fliser.rygg = ry;
  for (const id in STAD) { const [w, h, f] = STAD[id]; const c = lerret(w, h); f(c.getContext('2d')); sprite[id] = c; }
}
export function settSelfie(bm) { if (selfie && selfie !== bm && selfie.close) selfie.close(); selfie = bm || null; }
export function harSelfie() { return !!selfie; }

// Andlet: selfie klipt til sirkel med tynn kvit kant, elles innebygd smilefigur
export function teiknAndlet(c, x, y, r, bm = selfie) {
  if (bm) {
    c.save(); c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.clip(); c.drawImage(bm, x - r, y - r, 2 * r, 2 * r); c.restore();
    c.strokeStyle = P.sno; c.lineWidth = Math.max(1.5, r / 13); c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.stroke();
  } else {
    sirkel(c, P.krem, x, y, r); sirkel(c, P.djup, x - r * 0.35, y - r * 0.15, r * 0.12); sirkel(c, P.djup, x + r * 0.35, y - r * 0.15, r * 0.12);
    c.fillStyle = P.raud; c.beginPath(); c.arc(x, y + r * 0.15, r * 0.45, 0.2, Math.PI - 0.2); c.fill();
  }
}

export function hending(e, tid, s) { if (e.type === 'lag_fell_ut') { kast.t0 = tid; kast.y = s.y; } }

function flis(img, f, x, y) {
  const w = img.width, off = (x * f) % w;
  for (let px = -off; px < VERD.b; px += w) ctx.drawImage(img, px, y);
}
function hinder(o, sx, tid) {
  if (o.type === 'kran') {
    rect(ctx, P.oransje, sx, o.y, o.w, o.h - 14);
    ctx.fillStyle = P.djup; for (let y = o.y + 6; y < o.y + o.h - 30; y += 26) { poly(ctx, P.djup, [sx + 6, y, sx + o.w - 6, y + 20, sx + o.w - 6, y + 24, sx + 6, y + 4]); }
    rect(ctx, P.djup, sx + 20, o.y + o.h - 16, o.w - 40, 16);
  } else if (o.type === 'mast') {
    rect(ctx, P.raud, sx + 8, o.y + 18, 14, o.h); rect(ctx, P.djup, sx, o.y, o.w, 20); rect(ctx, P.oransje, sx + 3, o.y + 4, o.w - 6, 10);
  } else if (o.type === 'flaggstong') {
    rect(ctx, P.sno, sx, o.y, 8, o.h); rect(ctx, P.raud, sx + 8, o.y + 2, 46, 30); rect(ctx, P.sno, sx + 20, o.y + 2, 8, 30); rect(ctx, P.sno, sx + 8, o.y + 13, 46, 8);
    rect(ctx, P.djup, sx + 22, o.y + 2, 4, 30); rect(ctx, P.djup, sx + 8, o.y + 15, 46, 4);
  } else if (o.type === 'hogspent') {
    if (o.h <= 8) { rect(ctx, P.oransje, sx, o.y + 2, o.w, 4); return; }
    rect(ctx, P.djup, sx, o.y, o.w, o.h); rect(ctx, P.sno, sx + 4, o.y + 10, o.w - 8, 4); rect(ctx, P.sno, sx + 4, o.y + 40, o.w - 8, 4);
  } else { // måse
    const v = Math.sin(tid * 14 + o.fa) * 10;
    poly(ctx, P.djup, [sx - 26, o.y - 4 - v, sx - 4, o.y - 2, sx + 4, o.y - 2, sx + 26, o.y - 4 - v, sx + 2, o.y + 4, sx - 2, o.y + 4]);
    ctx.fillStyle = P.sno; ctx.beginPath(); ctx.ellipse(sx, o.y + 2, 20, 10, 0, 0, 6.2832); ctx.fill();
    poly(ctx, P.oransje, [sx - 18, o.y, sx - 30, o.y + 4, sx - 18, o.y + 6]); sirkel(ctx, P.djup, sx - 12, o.y - 2, 2.5);
  }
}
function lagfigur(x, y, i, kjem) {
  rect(ctx, P.djup, x + 8, y - 8, 9, 18); poly(ctx, P.oransje, [x + 9, y + 10, x + 12.5, y + 18 + kjem * 8, x + 16, y + 10]);
  sirkel(ctx, P.krem, x, y, 13); rect(ctx, i % 2 ? P.oransje : P.raud, x - 13, y + 9, 26, 6); rect(ctx, i % 2 ? P.djup : P.sno, x - 4, y + 9, 6, 6);
  sirkel(ctx, P.djup, x - 4, y - 3, 1.8); sirkel(ctx, P.djup, x + 4, y - 3, 1.8);
}
function forseinkaY(s, d) {
  const mål = s.t - d; let i = hist.i;
  for (let n = 0; n < 255; n++) { i = (i + 255) & 255; if (hist.t[i] <= mål) return hist.y[i]; }
  return s.y;
}

export function teikn(s, tid, hald) {
  const c = ctx; if (!c) return;
  const u = (s.x % LOOP_LENGD) / LOOP_LENGD, kveld = glatt(0.35, 0.8, u) * (1 - glatt(0.95, 1, u));
  // Himmel (einaste gradient) og bakgrunnslag
  c.fillStyle = himmelDag; c.fillRect(0, 0, VERD.b, 620);
  if (kveld > 0.01) { c.globalAlpha = kveld; c.fillStyle = himmelKveld; c.fillRect(0, 0, VERD.b, 620); c.globalAlpha = 1; }
  flis(fliser.fjell, LAG[0].faktor, s.x, 240);
  flis(fliser.rygg, LAG[1].faktor, s.x, 400);
  const off = (s.x * LAG[2].faktor) % LAG[2].breidd;
  for (let i = 0; i < STADER.length; i++) {
    const st = STADER[i], img = sprite[st.id]; let x = st.sx - off;
    if (x < -800) x += LAG[2].breidd;
    if (x < -img.width / 2 - 10 || x > VERD.b + img.width / 2) continue;
    const x0 = x - img.width / 2, y0 = BAKKE - img.height; c.drawImage(img, x0, y0);
    if (st.id === 'fosshaugane') { // tribunane fyller seg i takt med tilskodarar
      const del = Math.min(1, s.tilskodarar / 7025), n = Math.floor(del * 4 * 4 * 18);
      for (let k = 0; k < n; k++) { const tb = k % 4, r = (k >> 2) % 4, col = Math.floor(k / 16); rect(c, (k % 3 === 0) ? P.oransje : (k % 3 === 1 ? P.raud : P.sno), x0 + 16 + tb * 172 + col * 8.4, y0 + 90 + r * 22, 6, 12); }
    } else if (st.id === 'sentrumslys' && kveld > 0.05) {
      c.globalAlpha = kveld; for (let k = 0; k < LYS.length; k += 2) rect(c, P.oransje, x0 + LYS[k], y0 + LYS[k + 1], 10, 12); c.globalAlpha = 1;
    }
  }
  // Fjorden (enkel animert vassflate) og promenaden
  rect(c, P.fjord, 0, BAKKE, VERD.b, 40);
  c.fillStyle = P.sno; c.globalAlpha = 0.35; c.beginPath(); c.moveTo(0, BAKKE + 14);
  for (let x = 0; x <= VERD.b; x += 40) c.lineTo(x, BAKKE + 14 + Math.sin((x + s.x) * 0.02 + tid * 2) * 4);
  c.lineTo(VERD.b, BAKKE + 20); c.lineTo(0, BAKKE + 20); c.fill(); c.globalAlpha = 1;
  rect(c, P.krem, 0, 650, VERD.b, 70);
  for (let x = -((s.x) % 120); x < VERD.b; x += 120) rect(c, P.djup, x, 680, 60, 6);
  if (kveld > 0.01) { c.globalAlpha = kveld * 0.35; rect(c, P.skum, 0, 0, VERD.b, VERD.h); c.globalAlpha = 1; }

  // Eple, saft og hinder (sterkare kontrast enn bakgrunnen)
  for (let i = 0; i < s.mynt.length; i++) {
    const m = s.mynt[i]; if (!m.aktiv) continue; const x = m.x - s.x; if (x < -30 || x > VERD.b + 30) continue;
    sirkel(c, i % 3 === 0 ? P.eng : P.raud, x, m.y, MYNT_R); sirkel(c, P.sno, x - 5, m.y - 5, 3.5);
    rect(c, P.djup, x - 1.5, m.y - MYNT_R - 6, 3, 8); poly(c, P.eng, [x + 1, m.y - MYNT_R - 2, x + 11, m.y - MYNT_R - 9, x + 6, m.y - MYNT_R]);
  }
  if (s.flaske.aktiv) { const x = s.flaske.x - s.x, y = s.flaske.y; rect(c, P.raud, x - 11, y - 12, 22, 30); rect(c, P.raud, x - 5, y - 22, 10, 12); rect(c, P.sno, x - 6, y - 27, 12, 6); rect(c, P.krem, x - 11, y - 2, 22, 10); }
  for (let i = 0; i < s.hinder.length; i++) {
    const o = s.hinder[i]; if (!o.aktiv) continue; const x = o.x - s.x;
    if (x > VERD.b + 40 || x + Math.max(o.w, 30) < -40) continue; hinder(o, x, tid);
  }

  // Lagkameratar i formasjon (0,15 s forseinking per figur)
  hist.t[hist.i] = s.t; hist.y[hist.i] = s.y; hist.i = (hist.i + 1) & 255;
  flamme += ((hald && !s.ferdig ? 1 : 0.25) - flamme) * 0.25;
  for (let i = s.tropp - 1; i >= 0; i--) lagfigur(SPELAR_X - 58 - i * 42, forseinkaY(s, 0.15 * (i + 1)) + 10 + (i % 2) * 8, i, flamme);
  const kt = tid - kast.t0;
  if (kt >= 0 && kt < 0.9) { c.save(); c.globalAlpha = 1 - kt / 0.9; c.translate(SPELAR_X - 60 - kt * 500, kast.y + kt * kt * 900); c.rotate(kt * 9); lagfigur(0, 0, 1, 0); c.restore(); }
  // Spelaren: jetpack, flamme (raud saftdamp under saft) og andlet
  if (!(s.uskadd > 0 && Math.floor(tid * 12) % 2)) {
    const x = SPELAR_X, y = s.y, l = 12 + flamme * 34;
    rect(c, P.djup, x - R - 12, y - 18, 18, 38); rect(c, P.oransje, x - R - 12, y - 18, 18, 6);
    poly(c, s.saftTid > 0 ? P.raud : P.oransje, [x - R - 11, y + 20, x - R - 3, y + 20 + l, x - R + 5, y + 20]);
    poly(c, P.sno, [x - R - 7, y + 20, x - R - 3, y + 20 + l * 0.45, x - R + 1, y + 20]);
    if (s.saftTid > 0) { c.globalAlpha = 0.45; for (let k = 0; k < 4; k++) sirkel(c, P.raud, x - R - 3 - k * 16, y + 24 + l + ((tid * 60 + k * 13) % 12), 5 + k * 2); c.globalAlpha = 1; }
    teiknAndlet(c, x, y, R);
  }
}
