// ============================================================
// EFEKTLER — parçacıklar, yazılar, halkalar, şimşek, ışın, sprite animasyonları
// Sadece görsel: buradaki Math.random maç sonucunu ETKİLEMEZ.
// Karakter/durum dosyaları bu fonksiyonları çağırır (fx.burst, fx.flame ...).
// ============================================================
import { hasSprite, spriteDuration, drawSprite } from './sprites.js';

const TAU = Math.PI * 2;

/** ölü öğeleri yerinde atar — her karede yeni dizi oluşturmaz (çöp toplama takılmalarını azaltır) */
function compact(arr) {
  let j = 0;
  for (let i = 0; i < arr.length; i++) if (arr[i].life > 0) arr[j++] = arr[i];
  arr.length = j;
}
const rnd = (a, b) => a + Math.random() * (b - a);

export class FX {
  constructor() { this.reset(); }

  reset() {
    this.parts = []; this.texts = []; this.rings = []; this.zaps = [];
    this.beams = []; this.anims = []; this.ghosts = []; this.tags = {};
    this.shake = 0;
  }

  // ---------- sprite animasyonu (asset varsa) ----------
  /** tek seferlik sprite oynatır; asset yoksa false döner (çağıran yedek efekt çizer) */
  anim(key, x, y, size, opts = {}) {
    if (!hasSprite(key)) return false;
    this.anims.push({ key, x, y, size, t: 0, dur: spriteDuration(key), rot: opts.rot || 0 });
    return true;
  }

  // ---------- parçacık türleri ----------
  p(o) { if (this.lite && Math.random() < 0.5) return; this.parts.push({ g: 0, drag: 0.92, shrink: 0, glow: 0, shape: 'c', rot: 0, vr: 0, ...o, max: o.life }); }

  burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, s = speed * rnd(0.3, 1);
      this.p({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rnd(0.35, 0.7), color, r: rnd(3, 7), shrink: 1 });
    }
  }
  sparks(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, s = rnd(250, 520);
      this.p({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rnd(0.15, 0.35), color, r: 3, shape: 'l', glow: 12 });
    }
  }
  shards(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, s = rnd(150, 420);
      this.p({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rnd(0.4, 0.8), color, r: rnd(6, 12), shape: 's', rot: Math.random() * TAU, vr: rnd(-12, 12), g: 300 });
    }
  }
  flame(x, y) {
    this.p({ x, y, vx: rnd(-20, 20), vy: rnd(-170, -110), life: rnd(0.25, 0.45), color: Math.random() < 0.5 ? '#ffb703' : '#ff6b1a', r: rnd(6, 11), shrink: 1, drag: 0.97, glow: 14, shape: 'f' });
  }
  smoke(x, y) {
    this.p({ x, y, vx: rnd(-15, 15), vy: rnd(-70, -40), life: rnd(0.6, 1), color: 'rgba(40,30,30,0.45)', r: rnd(8, 14), shrink: -1.2, drag: 0.98 });
  }
  snow(x, y) {
    this.p({ x, y, vx: rnd(-15, 15), vy: rnd(10, 40), life: rnd(0.5, 0.9), color: '#eaf8ff', r: rnd(2.5, 4.5), drag: 0.99, glow: 6, shape: 'x', rot: Math.random() * TAU, vr: rnd(-3, 3) });
  }
  drip(x, y, color) {
    this.p({ x, y, vx: 0, vy: 20, life: 0.6, color, r: 5, g: 500, drag: 0.99, shrink: 0.6 });
  }
  bubble(x, y) {
    this.p({ x, y, vx: rnd(-10, 10), vy: rnd(-50, -25), life: rnd(0.5, 0.9), color: 'rgba(140,255,150,0.9)', r: rnd(3, 6), shape: 'o', drag: 0.98 });
  }
  beam(x1, y1, x2, y2, color, n) {
    for (let i = 0; i < n; i++) {
      const k = i / n;
      this.p({ x: x1 + (x2 - x1) * k * 0.2, y: y1 + (y2 - y1) * k * 0.2, vx: (x2 - x1) * rnd(2.2, 3), vy: (y2 - y1) * rnd(2.2, 3), life: rnd(0.25, 0.4), color, r: rnd(4, 7), drag: 0.9, glow: 10, shrink: 1 });
    }
  }
  ring(x, y, r, color, life = 0.4, grow = 380) { this.rings.push({ x, y, r, color, life, max: life, grow }); }
  zap(x1, y1, x2, y2) { this.zaps.push({ x1, y1, x2, y2, life: 0.25 }); }
  ghost(b, life) { this.ghosts.push({ x: b.x, y: b.y, color: b.ch.color, life, max: life }); }
  /** aynı top için kısa sürede tekrar etmeyen durum yazısı (YANIYOR, DONDU...) */
  tag(id, x, y, str, color, size) {
    const now = performance.now();
    if (now - (this.tags[id] || -1e9) < 1500) return;
    this.tags[id] = now;
    this.text(x, y, str, color, size, 0.9);
  }
  text(x, y, str, color, size, life = 0.8) {
    this.texts.push({ x: x + rnd(-15, 15), y, str, color, size, life, max: life });
  }
  addShake(v) { this.shake = Math.max(this.shake, v); }

  // ---------- güncelle ----------
  update(dt) {
    for (const p of this.parts) {
      p.vy += p.g * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      const d = Math.pow(p.drag, dt * 60);
      p.vx *= d; p.vy *= d;
      p.rot += p.vr * dt;
      p.life -= dt;
    }
    compact(this.parts);
    const cap = this.lite ? 220 : 500;
    if (this.parts.length > cap) this.parts.splice(0, this.parts.length - cap);
    if (this.texts.length > 24) this.texts.splice(0, this.texts.length - 24);
    for (const t of this.texts) { t.y -= 60 * dt; t.life -= dt; }
    compact(this.texts);
    for (const r of this.rings) { r.life -= dt; r.r += r.grow * dt; }
    this.rings = this.rings.filter((r) => r.life > 0);
    for (const z of this.zaps) z.life -= dt;
    this.zaps = this.zaps.filter((z) => z.life > 0);
    for (const gh of this.ghosts) gh.life -= dt;
    this.ghosts = this.ghosts.filter((gh) => gh.life > 0);
    for (const a of this.anims) a.t += dt;
    this.anims = this.anims.filter((a) => a.t < a.dur);
    this.shake *= Math.pow(0.0005, dt);
    if (this.shake < 0.3) this.shake = 0;
  }

  // ---------- çiz ----------
  drawUnder(g) {
    for (const gh of this.ghosts) {
      g.globalAlpha = 0.45 * (gh.life / gh.max);
      g.fillStyle = gh.color;
      g.beginPath(); g.arc(gh.x, gh.y, 40, 0, TAU); g.fill();
    }
    g.globalAlpha = 1;
    for (const r of this.rings) {
      g.strokeStyle = r.color;
      g.globalAlpha = r.life / r.max;
      g.lineWidth = 6;
      g.beginPath(); g.arc(r.x, r.y, r.r, 0, TAU); g.stroke();
    }
    g.globalAlpha = 1;
  }

  drawOver(g) {
    // şimşekler
    for (const z of this.zaps) {
      const a = z.life / 0.25;
      g.beginPath(); g.moveTo(z.x1, z.y1);
      for (let i = 1; i < 6; i++) {
        const k = i / 6;
        g.lineTo(z.x1 + (z.x2 - z.x1) * k + rnd(-20, 20), z.y1 + (z.y2 - z.y1) * k + rnd(-20, 20));
      }
      g.lineTo(z.x2, z.y2);
      g.strokeStyle = `rgba(255,214,10,${a * 0.3})`; g.lineWidth = 16; g.stroke();
      g.strokeStyle = `rgba(255,245,170,${a})`; g.lineWidth = 5; g.stroke();
    }
    // parçacıklar
    for (const p of this.parts) {
      const k = Math.max(0, p.life / p.max);
      const r = Math.max(0.5, p.r * (p.shrink > 0 ? 1 - (1 - k) * p.shrink : 1 + (1 - k) * -p.shrink));
      g.globalAlpha = Math.min(1, k * 1.6);
      g.fillStyle = p.color; g.strokeStyle = p.color;
      if (p.shape === 'l') {
        g.lineWidth = r; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03); g.stroke();
      } else if (p.shape === 's') {
        g.save(); g.translate(p.x, p.y); g.rotate(p.rot);
        g.beginPath(); g.moveTo(0, -r); g.lineTo(r * 0.5, 0); g.lineTo(0, r); g.lineTo(-r * 0.5, 0); g.closePath();
        g.globalAlpha *= 0.85; g.fill(); g.restore();
      } else if (p.shape === 'f') {
        g.beginPath(); g.moveTo(p.x, p.y - r * 1.8); g.quadraticCurveTo(p.x + r, p.y, p.x, p.y + r * 0.6);
        g.quadraticCurveTo(p.x - r, p.y, p.x, p.y - r * 1.8); g.fill();
      } else if (p.shape === 'o') {
        g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y, r, 0, TAU); g.stroke();
      } else if (p.shape === 'x') {
        g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.lineWidth = 1.6;
        for (let i = 0; i < 3; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(-r, 0); g.lineTo(r, 0); g.stroke(); }
        g.restore();
      } else {
        g.beginPath(); g.arc(p.x, p.y, r, 0, TAU); g.fill();
      }
    }
    g.globalAlpha = 1;
    // sprite animasyonları
    for (const a of this.anims) drawSprite(g, a.key, a.x, a.y, a.size, a.t, { loop: false, rot: a.rot });
  }

  drawTexts(g) {
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const t of this.texts) {
      const k = t.life / t.max;
      g.globalAlpha = Math.min(1, k * 2);
      const pop = 1 + Math.max(0, k - 0.8) * 2.5;
      g.font = `400 ${t.size * pop}px Bungee, Rubik, system-ui, sans-serif`;
      g.lineWidth = 7; g.strokeStyle = 'rgba(0,0,0,0.9)';
      g.strokeText(t.str, t.x, t.y);
      g.fillStyle = t.color;
      g.fillText(t.str, t.x, t.y);
    }
    g.globalAlpha = 1;
  }
}
