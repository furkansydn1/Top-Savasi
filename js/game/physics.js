// ============================================================
// FİZİK — kütle, momentum, esneklik, sürtünme ve dönme (spin)
// KURAL: Math.sin/cos/exp/pow/random YOK. Sadece + - * / sqrt.
// (Farklı tarayıcılarda birebir aynı sonuç için.)
// ============================================================
import { PHYS } from '../core/config.js';

const inertia = (b) => 0.5 * b.m * b.r * b.r; // dolu disk

/** Topun kendi motoru: seyir hızına doğru hızlan/yavaşla */
export function propel(sim, b, h) {
  const sx = b.vx, sy = b.vy;
  const s = Math.sqrt(sx * sx + sy * sy);
  if (!sim.canPropel(b)) {
    // buz kalıbı / şok: motor yok, sadece kayar
    const k = Math.max(0, 1 - PHYS.SLIDE_FRICTION * h);
    b.vx *= k; b.vy *= k;
    return;
  }
  const target = PHYS.BASE_SPEED * b.ch.speed * sim.speedMul(b);
  if (s < 1) {
    let x, y, l2;
    do { x = sim.rng() * 2 - 1; y = sim.rng() * 2 - 1; l2 = x * x + y * y; } while (l2 < 0.05 || l2 > 1);
    const l = Math.sqrt(l2);
    b.vx = (x / l) * 20; b.vy = (y / l) * 20;
    return;
  }
  let ns;
  if (s < target) ns = Math.min(target, s + PHYS.ACCEL * h);
  else ns = Math.max(target, s - PHYS.DRAG * (s - target) * h);
  const k = ns / s;
  b.vx *= k; b.vy *= k;
}

export function integrate(b, h) {
  b.x += b.vx * h;
  b.y += b.vy * h;
  b.a += b.w * h;
  b.w -= b.w * PHYS.SPIN_DAMP * h;
}

/** temas noktasında sürtünme: kaymayı azaltır, dönme üretir */
function contactFriction(b, px, py, tx, ty, jn, mu) {
  const cvx = b.vx - b.w * py, cvy = b.vy + b.w * px;
  const vt = cvx * tx + cvy * ty;
  const pxt = px * ty - py * tx;
  const I = inertia(b);
  const inv = 1 / b.m + (pxt * pxt) / I;
  let jt = -vt / inv;
  const lim = mu * jn;
  if (jt > lim) jt = lim; else if (jt < -lim) jt = -lim;
  b.vx += (jt * tx) / b.m;
  b.vy += (jt * ty) / b.m;
  b.w += (pxt * jt) / I;
}

/** duvarlar: [minW, maxW] arası (top merkezi için)
 *  Duvar hafif pürüzlü: her sekmede yön biraz sapar (yoksa toplar sonsuz düz çizgide gidip gelir) */
export function collideWalls(b, minW, maxW, rng) {
  const e = PHYS.WALL_RESTITUTION;
  let hit = 0;
  const wall = (nx, ny) => {
    // n: duvardan içeri bakan normal
    const vn = b.vx * nx + b.vy * ny;
    if (vn >= 0) return;
    const jn = -(1 + e) * vn * b.m;
    b.vx += (jn * nx) / b.m;
    b.vy += (jn * ny) / b.m;
    contactFriction(b, -nx * b.r, -ny * b.r, -ny, nx, jn, PHYS.WALL_FRICTION);
    const j = (rng() - 0.5) * PHYS.WALL_ROUGHNESS;
    const vx = b.vx, vy = b.vy;
    b.vx = vx - vy * j; b.vy = vy + vx * j;
    hit = Math.max(hit, -vn);
  };
  if (b.x < minW) { b.x = minW; wall(1, 0); }
  if (b.x > maxW) { b.x = maxW; wall(-1, 0); }
  if (b.y < minW) { b.y = minW; wall(0, 1); }
  if (b.y > maxW) { b.y = maxW; wall(0, -1); }
  return hit;
}

/**
 * iki top çarpışması — temas yoksa null,
 * varsa { impact (kapanma hızı), nx, ny, cx, cy }
 */
export function collideBalls(A, B) {
  const dx = B.x - A.x, dy = B.y - A.y;
  const rr = A.r + B.r;
  const d2 = dx * dx + dy * dy;
  if (d2 >= rr * rr) return null;
  const d = Math.sqrt(d2) || 0.0001;
  const nx = dx / d, ny = dy / d;

  // iç içe geçmeyi kütleye göre ayır
  const invA = 1 / A.m, invB = 1 / B.m;
  const ov = rr - d;
  const sA = (ov * invA) / (invA + invB), sB = (ov * invB) / (invA + invB);
  A.x -= nx * sA; A.y -= ny * sA;
  B.x += nx * sB; B.y += ny * sB;

  const rvx = B.vx - A.vx, rvy = B.vy - A.vy;
  const closing = -(rvx * nx + rvy * ny);
  const cx = A.x + nx * A.r, cy = A.y + ny * A.r;
  if (closing <= 0) return { impact: 0, nx, ny, cx, cy };

  // normal darbe (momentum korunur, esneklik kadar enerji kalır)
  const e = PHYS.RESTITUTION;
  const j = ((1 + e) * closing) / (invA + invB);
  A.vx -= j * nx * invA; A.vy -= j * ny * invA;
  B.vx += j * nx * invB; B.vy += j * ny * invB;

  // sürtünme + dönme
  const tx = -ny, ty = nx;
  const cAx = A.vx - A.w * (ny * A.r), cAy = A.vy + A.w * (nx * A.r);
  const cBx = B.vx - B.w * (-ny * B.r), cBy = B.vy + B.w * (-nx * B.r);
  const vt = (cBx - cAx) * tx + (cBy - cAy) * ty;
  const IA = inertia(A), IB = inertia(B);
  const inv = invA + invB + (A.r * A.r) / IA + (B.r * B.r) / IB;
  let jt = -vt / inv;
  const lim = PHYS.FRICTION * j;
  if (jt > lim) jt = lim; else if (jt < -lim) jt = -lim;
  B.vx += jt * tx * invB; B.vy += jt * ty * invB;
  A.vx -= jt * tx * invA; A.vy -= jt * ty * invA;
  B.w += (-B.r * jt) / IB;
  A.w += (-A.r * jt) / IA;

  return { impact: closing, nx, ny, cx, cy };
}

/** çarpışma hızına göre hasar çarpanı */
export function impactMul(impact) {
  const k = impact / PHYS.IMPACT_REF;
  return k < PHYS.IMPACT_MIN ? PHYS.IMPACT_MIN : k > PHYS.IMPACT_MAX ? PHYS.IMPACT_MAX : k;
}
