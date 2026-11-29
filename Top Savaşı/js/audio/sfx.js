// ============================================================
// SES EFEKTLERİ — dosya yok, hepsi WebAudio ile anlık üretiliyor (0 KB).
// Ses ayarı: setMuted() / isMuted() (tarayıcıda hatırlanır).
// iPhone'da ses ancak ilk dokunuştan sonra açılabilir: unlock() bunu yapar.
// Yeni ses: SFX nesnesine bir fonksiyon ekle, playEvent içinde bir olaya bağla.
// ============================================================
import { store } from '../core/util.js';

let ctx = null, master = null, noiseBuf = null;
let muted = store.get('ts_mute', false);
const last = {};
let voices = 0;

export const isMuted = () => muted;
export function setMuted(v) { muted = v; store.set('ts_mute', v); if (master) master.gain.value = v ? 0 : 0.55; }

export function unlock() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.55;
      const comp = ctx.createDynamicsCompressor();
      master.connect(comp); comp.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.6, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
  } catch { /* ses yok */ }
}
window.addEventListener('pointerdown', unlock);

function ok(name, gap = 0.04) {
  if (!ctx || muted || voices > 24) return false;
  const t = ctx.currentTime;
  if (t - (last[name] || -1) < gap) return false;
  last[name] = t;
  return true;
}

/** tek ton: frekans kayması, zarf, isteğe bağlı filtre */
function tone({ f = 440, f2 = f, dur = 0.15, type = 'sine', vol = 0.3, at = 0.005, delay = 0 }) {
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + at);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master);
  voices++; o.onended = () => voices--;
  o.start(t); o.stop(t + dur + 0.02);
}

/** gürültü patlaması (çarpma, patlama, cızırtı) */
function noise({ dur = 0.2, vol = 0.3, f = 1200, q = 0.8, type = 'lowpass', f2 = f, delay = 0 }) {
  const t = ctx.currentTime + delay;
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const fl = ctx.createBiquadFilter(); fl.type = type; fl.Q.value = q;
  fl.frequency.setValueAtTime(f, t); fl.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(fl); fl.connect(g); g.connect(master);
  voices++; s.onended = () => voices--;
  s.start(t); s.stop(t + dur + 0.02);
}

export const SFX = {
  bump(k) { if (ok('bump', 0.05)) { tone({ f: 180 + k * 120, f2: 70, dur: 0.12, type: 'sine', vol: 0.18 + k * 0.25 }); noise({ dur: 0.06, vol: 0.08 + k * 0.15, f: 900 }); } },
  hit() { if (ok('hit', 0.05)) tone({ f: 520, f2: 260, dur: 0.08, type: 'triangle', vol: 0.12 }); },
  crit() { if (ok('crit', 0.08)) { tone({ f: 900, f2: 300, dur: 0.18, type: 'square', vol: 0.12 }); noise({ dur: 0.12, vol: 0.2, f: 3000, f2: 500 }); } },
  anti() { if (ok('anti', 0.15)) { tone({ f: 220, f2: 110, dur: 0.35, type: 'sawtooth', vol: 0.18 }); tone({ f: 330, f2: 160, dur: 0.35, type: 'square', vol: 0.08, delay: 0.03 }); } },
  death() { if (ok('death', 0.1)) { noise({ dur: 0.7, vol: 0.5, f: 1800, f2: 60 }); tone({ f: 120, f2: 35, dur: 0.6, type: 'sine', vol: 0.45 }); } },
  zap() { if (ok('zap', 0.08)) { noise({ dur: 0.18, vol: 0.25, f: 4000, type: 'highpass', f2: 2000 }); tone({ f: 1400, f2: 300, dur: 0.15, type: 'sawtooth', vol: 0.08 }); } },
  freeze() { if (ok('freeze', 0.12)) { noise({ dur: 0.35, vol: 0.2, f: 6000, type: 'highpass', f2: 3000 }); tone({ f: 1800, f2: 2600, dur: 0.25, type: 'sine', vol: 0.06 }); } },
  burn() { if (ok('burn', 0.12)) noise({ dur: 0.4, vol: 0.18, f: 600, f2: 2400, type: 'bandpass', q: 0.6 }); },
  poison() { if (ok('poison', 0.12)) { tone({ f: 300, f2: 180, dur: 0.12, type: 'sine', vol: 0.1 }); tone({ f: 420, f2: 260, dur: 0.1, type: 'sine', vol: 0.08, delay: 0.08 }); } },
  block() { if (ok('block', 0.06)) { tone({ f: 1200, f2: 900, dur: 0.12, type: 'triangle', vol: 0.16 }); tone({ f: 1800, f2: 1500, dur: 0.1, type: 'sine', vol: 0.08 }); } },
  dodge() { if (ok('dodge', 0.08)) noise({ dur: 0.22, vol: 0.18, f: 400, f2: 3000, type: 'bandpass', q: 1.5 }); },
  heal() { if (ok('heal', 0.1)) { tone({ f: 500, f2: 800, dur: 0.18, type: 'sine', vol: 0.09 }); tone({ f: 750, f2: 1100, dur: 0.18, type: 'sine', vol: 0.06, delay: 0.06 }); } },
  spike() { if (ok('spike', 0.08)) { noise({ dur: 0.15, vol: 0.25, f: 2500, f2: 400 }); tone({ f: 260, f2: 120, dur: 0.12, type: 'square', vol: 0.06 }); } },
  overheat() { if (ok('overheat', 0.3)) { noise({ dur: 0.8, vol: 0.4, f: 300, f2: 3000, type: 'bandpass', q: 0.5 }); tone({ f: 90, f2: 45, dur: 0.7, type: 'sawtooth', vol: 0.15 }); } },
  count() { if (ok('count', 0.3)) tone({ f: 660, dur: 0.12, type: 'square', vol: 0.12 }); },
  start() { if (ok('start', 0.5)) { tone({ f: 880, dur: 0.25, type: 'square', vol: 0.14 }); tone({ f: 1320, dur: 0.3, type: 'square', vol: 0.08, delay: 0.05 }); } },
  win() { if (!ok('end', 1)) return; [523, 659, 784, 1047].forEach((f, i) => tone({ f, dur: 0.25, type: 'triangle', vol: 0.16, delay: i * 0.12 })); },
  lose() { if (!ok('end', 1)) return; [392, 330, 262].forEach((f, i) => tone({ f, f2: f * 0.97, dur: 0.3, type: 'triangle', vol: 0.14, delay: i * 0.16 })); },
};

/** sim olayını sese çevirir (renderer.consume çağırır) */
export function playEvent(e) {
  if (!ctx || muted) return;
  switch (e.type) {
    case 'bump': if (e.impact > 120) SFX.bump(Math.min(1, e.impact / 700)); break;
    case 'hit': if (e.anti) SFX.anti(); else if (e.crit) SFX.crit(); else if (e.amt > 0) SFX.hit(); break;
    case 'death': SFX.death(); break;
    case 'zap': case 'discharge': SFX.zap(); break;
    case 'status':
      if (!e.isNew) break;
      if (e.id === 'donma') SFX.freeze(); else if (e.id === 'yanma') SFX.burn(); else if (e.id === 'zehir') SFX.poison();
      break;
    case 'block': SFX.block(); break;
    case 'dodge': SFX.dodge(); break;
    case 'heal': SFX.heal(); break;
    case 'reflect': SFX.spike(); break;
    case 'overheat': SFX.overheat(); break;
  }
}
