// Fjøraflyg v2 – lyd generert i kode med WebAudio. Startar først etter første trykk; av/på blir hugsa i main.
let ac = null, hovud = null, musGain = null, jetGain = null, på = true, jetPå = false;
let etappe = -1, nesteSlag = 0, slag = 0, spelar = false;
const BPM = [100, 108, 116, 124, 132, 140];
// Enkel bass + melodi per etappe (halvtonar over A2); eigne, korte motiv
const MOTIV = [[0, 7, 12, 7, 5, 7, 12, 14], [0, 4, 7, 12, 7, 4, 2, 4], [0, 0, 7, 7, 9, 9, 7, 5], [0, 3, 7, 10, 7, 3, 5, 7], [0, 5, 9, 12, 9, 5, 4, 2], [0, 3, 5, 7, 10, 7, 5, 3]];

export function init() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return;
  ac = new AC(); hovud = ac.createGain(); hovud.gain.value = på ? 0.5 : 0; hovud.connect(ac.destination);
  musGain = ac.createGain(); musGain.gain.value = 0.12; musGain.connect(hovud);
  const buf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = buf.getChannelData(0);
  let x = 1; for (let i = 0; i < d.length; i++) { x = (x * 16807) % 2147483647; d[i] = (x / 2147483647) * 2 - 1; }
  const kjelde = ac.createBufferSource(); kjelde.buffer = buf; kjelde.loop = true;
  const filter = ac.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 700;
  jetGain = ac.createGain(); jetGain.gain.value = 0;
  kjelde.connect(filter).connect(jetGain).connect(hovud); kjelde.start();
}
export function settLyd(v) { på = !!v; if (hovud) hovud.gain.setTargetAtTime(på ? 0.5 : 0, ac.currentTime, 0.02); }
export function jet(v) { if (!ac || v === jetPå) return; jetPå = v; jetGain.gain.setTargetAtTime(v ? 0.18 : 0, ac.currentTime, 0.04); }
function tone(f0, f1, len, type = 'sine', vol = 0.3, delay = 0, ut = hovud, t0 = 0) {
  if (!ac || !på) return;
  const t = (t0 || ac.currentTime) + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
  o.connect(g).connect(ut); o.start(t); o.stop(t + len + 0.02);
}
// Musikkloop: kall kvar frame; planlegg slag 0,2 s fram i tid
export function musikk(e, spel) {
  spelar = spel; if (!ac || !på || !spel) return;
  if (e !== etappe) { etappe = e; slag = 0; nesteSlag = ac.currentTime + 0.05; }
  const sl = 60 / BPM[e] / 2;
  while (nesteSlag < ac.currentTime + 0.2) {
    const m = MOTIV[e], n = m[slag % 8], f = 110 * Math.pow(2, n / 12);
    if (slag % 2 === 0) tone(f / 2, f / 2, sl * 1.8, 'triangle', 0.9, 0, musGain, nesteSlag);
    tone(f * 2, f * 2, sl * 0.9, 'square', 0.25, 0, musGain, nesteSlag);
    if (slag % 4 === 0) tone(120, 40, 0.12, 'sine', 1, 0, musGain, nesteSlag);
    slag++; nesteSlag += sl;
  }
}
export function spel(e) {
  switch (e.type) {
    case 'samle': tone(880, 1320, 0.09, 'triangle', 0.2); break;
    case 'rekkje_full': tone(660, 1320, 0.2, 'triangle', 0.2); break;
    case 'kombo': [660, 880, 1100].slice(0, e.n).forEach((f, i) => tone(f, f, 0.1, 'square', 0.12, i * 0.07)); break;
    case 'kombo_brot': tone(500, 250, 0.2, 'triangle', 0.15); break;
    case 'kraft_start': tone(300, 1200, 0.35, 'square', 0.12); tone(600, 1800, 0.3, 'sine', 0.1, 0.1); break;
    case 'kraft_slutt': tone(900, 300, 0.25, 'sine', 0.12); break;
    case 'skjold_brote': tone(1200, 200, 0.3, 'sawtooth', 0.15); break;
    case 'varsel': tone(1400, 1400, 0.08, 'square', 0.12); tone(1400, 1400, 0.08, 'square', 0.12, 0.16); break;
    case 'etappe': [392, 523, 659, 784].forEach((f, i) => tone(f, f, 0.14, 'triangle', 0.2, i * 0.09)); break;
    case 'lag_blir_med': tone(523, 784, 0.12); tone(784, 1046, 0.15, 'sine', 0.25, 0.1); break;
    case 'lag_fell_ut': tone(400, 150, 0.3, 'sawtooth', 0.2); break;
    case 'nesten_treff': tone(1500, 900, 0.08, 'sine', 0.1); break;
    case 'oppdrag_ferdig': [784, 988, 1175].forEach((f, i) => tone(f, f, 0.15, 'triangle', 0.2, i * 0.1)); break;
    case 'publikum': case 'rekord': [523, 659, 784, 1046].forEach((f, i) => tone(f, f, 0.18, 'triangle', 0.22, i * 0.11)); break;
    case 'gameover': tone(440, 80, 0.7, 'sawtooth', 0.25); break;
  }
}
