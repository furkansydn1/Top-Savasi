// ============================================================
// ARENA ÇİZİMİ — zemin, daralan alan, ışıklı kenar
// Zemin resmi: manifest'te 'arena.floor' varsa döşenir, yoksa ızgara çizilir.
// ============================================================
import { CFG } from '../core/config.js';
import { spriteImage, spriteDef } from './sprites.js';

let floorLayer = null, floorKey = '';

/** zemin + ızgara değişmez: bir kez ayrı tuvale çizilir, her karede tek drawImage */
function buildFloor(vh, zs, img, tile) {
  const A = CFG.ARENA, c = A / 2;
  const lo0 = c - vh + 14, sz0 = (vh - 14) * 2;
  const px = Math.ceil(vh * 2 * zs);
  const cv = document.createElement('canvas');
  cv.width = px; cv.height = px;
  const g = cv.getContext('2d');
  g.scale(zs, zs);
  g.translate(-(c - vh), -(c - vh));
  g.fillStyle = '#05181a';
  g.fillRect(c - vh, c - vh, vh * 2, vh * 2);
  if (img) {
    g.save();
    g.beginPath(); g.rect(lo0, lo0, sz0, sz0); g.clip();
    g.scale(tile, tile);
    g.fillStyle = g.createPattern(img, 'repeat');
    g.fillRect(lo0 / tile, lo0 / tile, sz0 / tile, sz0 / tile);
    g.restore();
    g.fillStyle = 'rgba(6,34,36,0.55)';
    g.fillRect(lo0, lo0, sz0, sz0);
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
  return cv;
}

export function drawArena(g, sim, vh, zs) {
  const A = CFG.ARENA, c = A / 2;
  const img = spriteImage('arena.floor');
  const key = vh.toFixed(1) + '|' + zs.toFixed(4) + '|' + (img ? 1 : 0);
  if (key !== floorKey) { floorLayer = buildFloor(vh, zs, img, spriteDef('arena.floor')?.tile || 1); floorKey = key; }
  g.fillStyle = '#05181a';
  g.fillRect(-60, -60, A + 120, A + 120);
  g.drawImage(floorLayer, c - vh, c - vh, vh * 2, vh * 2);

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
  // ışıklı kenar: gölge yerine kalın-saydam + ince-parlak iki çizgi (çok daha hızlı)
  const col = danger ? '255,90,60' : '95,211,196';
  g.strokeStyle = `rgba(${col},0.18)`; g.lineWidth = 22;
  g.strokeRect(lo, lo, sz, sz);
  g.strokeStyle = `rgba(${col},1)`; g.lineWidth = 6;
  g.strokeRect(lo, lo, sz, sz);
}
