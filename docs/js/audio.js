// Fjøraflyg – lyd generert i kode med WebAudio. Startar først etter første trykk.
let ac = null, hovud = null, jetGain = null, på = true, jetPå = false;

export function init() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return;
  ac = new AC(); hovud = ac.createGain(); hovud.gain.value = på ? 0.5 : 0; hovud.connect(ac.destination);
  // Jetpack-sus: filtrert støy i løkke, styrt med gain
  const buf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = buf.getChannelData(0);
  let x = 1; for (let i = 0; i < d.length; i++) { x = (x * 16807) % 2147483647; d[i] = (x / 2147483647) * 2 - 1; }
  const kjelde = ac.createBufferSource(); kjelde.buffer = buf; kjelde.loop = true;
  const filter = ac.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 700;
  jetGain = ac.createGain(); jetGain.gain.value = 0;
  kjelde.connect(filter).connect(jetGain).connect(hovud); kjelde.start();
}
export function settLyd(v) { på = !!v; if (hovud) hovud.gain.setTargetAtTime(på ? 0.5 : 0, ac.currentTime, 0.02); }
export function jet(v) {
  if (!ac || v === jetPå) return; jetPå = v;
  jetGain.gain.setTargetAtTime(v ? 0.18 : 0, ac.currentTime, 0.04);
}
function tone(f0, f1, len, type = 'sine', vol = 0.3, delay = 0) {
  if (!ac || !på) return;
  const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
  o.connect(g).connect(hovud); o.start(t); o.stop(t + len + 0.02);
}
export function spel(type) {
  switch (type) {
    case 'mynt': tone(880, 1320, 0.09, 'triangle', 0.2); break;
    case 'lag_blir_med': tone(523, 784, 0.12); tone(784, 1046, 0.15, 'sine', 0.25, 0.1); break;
    case 'lag_fell_ut': tone(400, 150, 0.3, 'sawtooth', 0.2); break;
    case 'saft': tone(300, 1200, 0.35, 'square', 0.12); break;
    case 'nesten_treff': tone(1500, 900, 0.08, 'sine', 0.1); break;
    case 'publikum': case 'rekord': [523, 659, 784, 1046].forEach((f, i) => tone(f, f, 0.18, 'triangle', 0.22, i * 0.11)); break;
    case 'gameover': tone(440, 80, 0.7, 'sawtooth', 0.25); break;
  }
}
