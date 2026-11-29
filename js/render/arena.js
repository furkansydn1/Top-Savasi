// ============================================================
// ARENA ÇİZİMİ — zemin, daralan alan, ışıklı kenar
// Zemin resmi: manifest'te 'arena.floor' varsa döşenir, yoksa ızgara çizilir.
// ============================================================
import { CFG } from '../core/config.js';
import { spriteImage, spriteDef } from './sprites.js';

let floorPattern = null, patternFor = null;

export function drawArena(g, sim, vh) {
  const A = CFG.ARENA, c = A / 2;
  const lo0 = c - vh + 14, sz0 = (vh - 14) * 2;

  g.fillStyle = '#05181a';
  g.fillRect(-60, -60, A + 120, A + 120);

  const img = spriteImage('arena.floor');
  if (img) {
    if (patternFor !== img) { floorPattern = g.createPattern(img, 'repeat'); patternFor = img; }
    g.save();
    g.beginPath(); g.rect(lo0, lo0, sz0, sz0); g.clip();
    const k = spriteDef('arena.floor')?.tile || 1;
    g.scale(k, k);
    g.fillStyle = floorPattern;
    g.fillRect(lo0 / k, lo0 / k, sz0 / k, sz0 / k);
    g.restore();
    g.save();
    g.fillStyle = 'rgba(6,34,36,0.55)'; // turkuaz karartma: toplar öne çıksın
    g.fillRect(lo0, lo0, sz0, sz0);
    g.restore();
  } else {
    g.fillStyle = '#082022';
    g.fillRect(lo0, lo0, sz0, sz0);
    g.strokeStyle = 'rgba(160,230,220,0.05)';
    g.lineWidth = 2;
    for (let x = 50; x < A; x += 50) {
      g.beginPath(); g.moveTo(x, lo0); g.lineTo(x, lo0 + sz0); g.stroke();
      g.beginPath(); g.moveTo(lo0, x); g.lineTo(lo0 + sz0, x); g.stroke();
    }
  }

  // daralan alan
  const half = sim.arenaHalf();
  const lo = c - half, sz = half * 2;
  const danger = sim.t > CFG.SHRINK_START;
  if (half < vh - 15) {
    g.fillStyle = 'rgba(255,40,40,0.16)';
    g.beginPath();
    g.rect(-60, -60, A + 120, A + 120);
    g.rect(lo, lo, sz, sz);
    g.fill('evenodd');
  }
  g.strokeStyle = danger ? '#ff5a3c' : '#5fd3c4';
  g.shadowColor = g.strokeStyle;
  g.shadowBlur = 25;
  g.lineWidth = 6;
  g.strokeRect(lo, lo, sz, sz);
  g.shadowBlur = 0;
}
