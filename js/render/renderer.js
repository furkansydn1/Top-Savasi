// ============================================================
// ÇİZİM YÖNETİCİSİ — kamera, olayları efekte çevirme, çizim sırası
// Sıra: arena -> efekt altı -> toplar -> efekt üstü -> yazılar -> geri sayım
// ============================================================
import { CFG } from '../core/config.js';
import { CHARS } from '../characters/index.js';
import { STATUS } from '../status/index.js';
import { FX } from './fx.js';
import { drawArena } from './arena.js';
import { drawBall } from './ball.js';
import { drawSprite } from './sprites.js';

export class Renderer {
  constructor(canvas) {
    this.cv = canvas;
    this.g = canvas.getContext('2d');
    this.fx = new FX();
    this.flash = new Map();   // top -> kalan beyaz parlama
    this.squash = new Map();  // top -> ezilme
    this.time = 0;
    this.sound = null;    // olay -> ses (match.js bağlar; giriş ekranında sessiz)
    this.lite = false;
    this.resize();
  }

  /** zayıf telefonlar için: gölge/parıltı kapanır, parçacıklar yarıya iner */
  setLite(on) {
    if (this.lite === on) return;
    this.lite = on; this.fx.lite = on;
    if (on) Object.defineProperty(this.g, 'shadowBlur', { configurable: true, get: () => 0, set: () => {} });
    else delete this.g.shadowBlur;
  }

  resize() {
    const box = this.cv.parentElement.getBoundingClientRect();
    const size = Math.max(200, Math.min(box.width, box.height || box.width));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.cv.style.width = size + 'px';
    this.cv.style.height = size + 'px';
    this.cv.width = Math.round(size * dpr);
    this.cv.height = Math.round(size * dpr);
  }

  reset() { this.fx.reset(); this.flash.clear(); this.squash.clear(); }

  /** sim olaylarını görsel efekte çevirir, sonra olay listesini boşaltır */
  consume(sim) {
    const fx = this.fx;
    for (const e of sim.events) {
      if (this.sound) this.sound(e);
      // karakterlere kendi olaylarını göster
      const src = e.src >= 0 ? sim.balls[e.src] : null;
      const tgt = e.tgt >= 0 ? sim.balls[e.tgt] : null;
      if (src?.ch.onEvent) src.ch.onEvent(fx, e, 'src', sim);
      if (tgt && tgt !== src && tgt.ch.onEvent) tgt.ch.onEvent(fx, e, 'tgt', sim);

      switch (e.type) {
        case 'bump': {
          const k = Math.min(0.3, e.impact / 1500);
          this.squash.set(e.a, { nx: e.nx, ny: e.ny, amt: k, t: 0 });
          this.squash.set(e.b, { nx: e.nx, ny: e.ny, amt: k, t: 0 });
          fx.burst(e.x, e.y, '#ffffff', 4 + Math.round(k * 20), 200 + e.impact * 0.3);
          if (e.impact > 500) fx.addShake(6);
          break;
        }
        case 'hit': case 'chain': case 'reflect': case 'dot': {
          if (e.amt <= 0) break;
          if (e.type === 'dot' && e.amt < 2) break;
          const big = e.crit || e.anti;
          fx.text(e.x, e.y - 30, String(Math.max(1, Math.round(e.amt))),
            e.type === 'dot' ? (STATUS[e.kind2]?.color || '#fff') : e.anti ? '#ff3366' : e.crit ? '#ffd60a' : '#ffffff',
            e.type === 'dot' ? 26 : big ? 54 : 36);
          if (e.anti && e.type === 'hit') { fx.text(e.x, e.y - 85, 'ANTİ!', '#ff3366', 44, 1.1); fx.addShake(14); }
          else if (e.crit) { fx.text(e.x, e.y - 80, 'KRİTİK', '#ffd60a', 30); fx.addShake(8); }
          if (e.type !== 'dot') this.flash.set(e.tgt, 0.12);
          break;
        }
        case 'zap': fx.zap(e.x1, e.y1, e.x2, e.y2); break;
        case 'status': STATUS[e.id]?.onApply?.(fx, e, sim); break;
        case 'thaw': fx.shards(e.x, e.y, '#cdefff', 8); break;
        case 'death': {
          const b = sim.balls[e.tgt];
          if (!fx.anim('death.explosion', e.x, e.y, 260)) {
            fx.burst(e.x, e.y, b.ch.color, 40, 520);
            fx.shards(e.x, e.y, b.ch.color, 10);
          }
          fx.ring(e.x, e.y, 40, b.ch.color, 0.6);
          fx.addShake(22);
          break;
        }
      }
    }
    sim.events.length = 0;
  }

  update(dt) {
    this.time += dt;
    this.fx.update(dt);
    for (const [k, v] of this.flash) { if (v - dt <= 0) this.flash.delete(k); else this.flash.set(k, v - dt); }
    for (const [k, s] of this.squash) { s.t += dt; if (s.t > 0.3) this.squash.delete(k); }
  }

  draw(sim, opts = {}) {
    const { g, fx } = this;
    const W = this.cv.width, A = CFG.ARENA;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, W, W);

    // kamera: arenanın başlangıç boyutuna yakınlaş (1v1'de arena küçük başlar)
    const vh = (A / 2) * (sim.startScale || 1) + 14;
    const zs = W / (vh * 2);
    const sx = (Math.random() - 0.5) * fx.shake * zs, sy = (Math.random() - 0.5) * fx.shake * zs;
    g.setTransform(zs, 0, 0, zs, sx - (A / 2 - vh) * zs, sy - (A / 2 - vh) * zs);

    drawArena(g, sim, vh);
    fx.drawUnder(g);

    const t = this.time;
    const view = {
      t, simT: sim.t, sim, fx, R: CFG.RADIUS, flash: 0, squash: null,
      sprite: (key, x, y, size, o) => drawSprite(g, key, x, y, size, t, o),
    };
    for (const b of sim.balls) {
      if (!b.alive) continue;
      view.flash = (this.flash.get(b.i) || 0) / 0.12;
      const s = this.squash.get(b.i);
      view.squash = s ? { nx: s.nx, ny: s.ny, s: s.amt * Math.cos(s.t * 32) * (1 - s.t / 0.3) } : null;
      drawBall(g, b, view, opts);
    }

    fx.drawOver(g);
    fx.drawTexts(g);

    if (opts.overlay) {
      g.setTransform(W / A, 0, 0, W / A, 0, 0);
      g.fillStyle = 'rgba(4,16,18,0.6)';
      g.fillRect(0, 0, A, A);
      g.font = `400 ${opts.overlaySize || 220}px Bungee, Rubik, system-ui, sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 12; g.strokeStyle = '#000';
      g.strokeText(opts.overlay, A / 2, A / 2);
      g.fillStyle = '#ffcf3f';
      g.fillText(opts.overlay, A / 2, A / 2);
    }
  }
}
