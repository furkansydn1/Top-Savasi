// ============================================================
// TOP ÇİZİMİ — gövde, dönme, ezilme (squash), durum renkleri, can halkası, isim
// Karakter görselleri: js/characters/<x>.js (drawUnder/drawOver)
// Durum görselleri:    js/status/<x>.js (tint/drawOver)
// ============================================================
import { STATUS } from '../status/index.js';
import { ICONS_PATH } from './icons.js';
import { ballSprite } from './cache.js';

const TAU = Math.PI * 2;

export function drawBall(g, b, v, opts) {
  const R = v.R, col = b.ch.color;
  // şok titremesi
  let jx = 0, jy = 0;
  for (const id in b.st) {
    const sh = STATUS[id].shake;
    if (sh) { jx += (Math.random() - 0.5) * sh * 2; jy += (Math.random() - 0.5) * sh * 2; }
  }
  const bx = b.x + jx, by = b.y + jy;
  const vb = jx || jy ? { ...b, x: bx, y: by } : b;

  if (b.ch.drawUnder) b.ch.drawUnder(g, vb, v);

  // ---- gövde (ezilme ile) ----
  g.save();
  g.translate(bx, by);
  const sq = v.squash;
  if (sq) {
    const ang = Math.atan2(sq.ny, sq.nx);
    g.rotate(ang);
    g.scale(1 - sq.s, 1 + sq.s * 0.7);
    g.rotate(-ang);
  }
  // manifest'te 'ball.<karakter>' varsa top gövdesi o resimle çizilir (dönerek);
  // yoksa önbellekteki hazır parlak küre basılır (her karede gradyan/gölge hesaplanmaz)
  if (!v.sprite('ball.' + b.char, 0, 0, R * 2.1, { rot: b.a })) {
    const bs = ballSprite(col, R, R * 2 * v.zoom);
    g.drawImage(bs.c, -bs.size / 2, -bs.size / 2, bs.size, bs.size);
  }

  // durum renkleri (top şeklinde kırpılmış) — sadece gerekiyorsa kırp
  let needTint = v.flash > 0;
  for (const id in b.st) if (STATUS[id].tint) { needTint = true; break; }
  if (needTint) {
    g.save();
    g.beginPath(); g.arc(0, 0, R, 0, TAU); g.clip();
    g.translate(-bx, -by);
    for (const id in b.st) if (STATUS[id].tint) STATUS[id].tint(g, vb, b.st[id], v);
    if (v.flash > 0) { g.fillStyle = `rgba(255,255,255,${0.75 * v.flash})`; g.fillRect(bx - R, by - R, R * 2, R * 2); }
    g.restore();
  }

  // dönen ikon (top yuvarlandıkça döner)
  g.rotate(b.a);
  const ik = (R * 1.05) / 24;
  g.translate(-12 * ik, -12 * ik);
  g.scale(ik, ik);
  const ic = b.ch.icon;
  if (ic.stroke) {
    g.strokeStyle = 'rgba(8,20,22,0.88)'; g.lineWidth = 2.4; g.lineCap = 'round'; g.lineJoin = 'round';
    g.stroke(ICONS_PATH(b.char, ic.d));
  } else {
    g.fillStyle = 'rgba(8,20,22,0.88)';
    g.fill(ICONS_PATH(b.char, ic.d), 'evenodd');
  }
  g.restore();

  if (b.ch.drawOver) b.ch.drawOver(g, vb, v);
  for (const id in b.st) if (STATUS[id].drawOver) STATUS[id].drawOver(g, vb, b.st[id], v);

  // ---- can halkası + isim (dönmez) ----
  const hpk = Math.max(0, b.hp / b.maxHp);
  g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 8;
  g.beginPath(); g.arc(bx, by, R - 4, 0, TAU); g.stroke();
  g.strokeStyle = hpk > 0.5 ? '#38f28b' : hpk > 0.25 ? '#ffd60a' : '#ff2e63';
  g.beginPath(); g.arc(bx, by, R - 4, -Math.PI / 2, -Math.PI / 2 + TAU * hpk); g.stroke();

  g.font = '600 26px Rubik, system-ui, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,0.85)';
  const label = b.name.length > 10 ? b.name.slice(0, 9) + '…' : b.name;
  g.strokeText(label, bx, by + R + 26);
  g.fillStyle = b.key === opts.me ? '#ffd60a' : '#ffffff';
  g.fillText(label, bx, by + R + 26);
}

export function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, gg = (n >> 8) & 255, bb = n & 255;
  const f = (c) => Math.max(0, Math.min(255, Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k)));
  return `rgb(${f(r)},${f(gg)},${f(bb)})`;
}
