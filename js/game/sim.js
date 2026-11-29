// ============================================================
// MAÇ MOTORU (deterministik)
// Aynı tohum + aynı oyuncular = her cihazda birebir aynı maç.
// KURAL: burada ve karakterlerin onHit/onHurt/onStep fonksiyonlarında
//        Math.random, sin, cos, exp, pow KULLANMA. Rastgele lazımsa sim.rng().
// ============================================================
import { CFG, PHYS } from '../core/config.js';
import { makeRng } from '../core/rng.js';
import { CHARS } from '../characters/index.js';
import { STATUS } from '../status/index.js';
import { propel, integrate, collideWalls, collideBalls, impactMul } from './physics.js';
import { deal } from './damage.js';

const C = CFG.ARENA / 2;

export class Sim {
  /** entries: [{key, name, char}] — key'e göre sıralı */
  constructor(seed, entries) {
    this.rng = makeRng(seed);
    this.t = 0;
    this.stepN = 0;
    this.done = false;
    this.events = [];
    this.deathOrder = [];
    this.pairCd = new Map();
    const n = entries.length;
    this.startScale = Math.min(1, CFG.ARENA_SCALE_2P + (n - 2) * CFG.ARENA_SCALE_STEP);
    this.balls = entries.map((e, i) => {
      const ch = CHARS[e.char];
      return {
        i, key: e.key, name: e.name, char: e.char, ch,
        maxHp: ch.hp, hp: ch.hp,
        x: 0, y: 0, vx: 0, vy: 0, a: 0, w: 0,
        m: ch.mass, r: CFG.RADIUS,
        shield: ch.p.shield || 0,
        st: {}, cs: {}, lastHitT: -99,   // cs: karakterin kendi durumu (şarj, ısı, kalkan yönü...)
        alive: true, deathT: -1, killer: -1, dealt: 0, kills: 0,
      };
    });
    this.spawn();
    for (const b of this.balls) if (b.ch.init) b.ch.init(this, b);
  }

  spawn() {
    const r = CFG.RADIUS;
    const half = this.arenaHalf();
    const lo = C - half + r * 1.5, hi = C + half - r * 1.5;
    const placed = [];
    for (const b of this.balls) {
      let x, y, tries = 0;
      do {
        x = lo + this.rng() * (hi - lo);
        y = lo + this.rng() * (hi - lo);
        tries++;
      } while (tries < 200 && placed.some((p) => (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y) < 16 * r * r));
      b.x = x; b.y = y;
      placed.push(b);
      let vx, vy, l2;
      do { vx = this.rng() * 2 - 1; vy = this.rng() * 2 - 1; l2 = vx * vx + vy * vy; } while (l2 < 0.05 || l2 > 1);
      const l = Math.sqrt(l2), sp = PHYS.BASE_SPEED * b.ch.speed;
      b.vx = (vx / l) * sp; b.vy = (vy / l) * sp;
    }
  }

  // ---------- karakter/durum dosyalarının kullandığı API ----------
  emit(e) { this.events.push(e); }
  deal(src, tgt, base, kind, ex) { return deal(this, src, tgt, base, kind, ex); }

  applyStatus(id, tgt, src, opts) {
    if (!tgt.alive) return;
    const isNew = STATUS[id].apply(this, tgt, src, opts);
    this.emit({ type: 'status', id, tgt: tgt.i, src: src.i, isNew, x: tgt.x, y: tgt.y });
  }

  has(b, id) { return !!b.st[id]; }

  nearest(from, exclude, range) {
    let best = null, bd = range * range;
    for (const o of this.balls) {
      if (!o.alive || exclude.includes(o)) continue;
      const dx = o.x - from.x, dy = o.y - from.y, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = o; }
    }
    return best;
  }

  speedMul(b) {
    let k = 1;
    for (const id in b.st) if (STATUS[id].speedMul) k *= STATUS[id].speedMul(b, b.st[id]);
    return k;
  }

  canPropel(b) {
    for (const id in b.st) if (STATUS[id].noPropel && STATUS[id].noPropel(b, b.st[id])) return false;
    return true;
  }

  dmgTakenMul(b) {
    let k = 1;
    for (const id in b.st) if (STATUS[id].dmgTakenMul) k *= STATUS[id].dmgTakenMul(b, b.st[id]);
    return k;
  }

  arenaHalf() {
    const base = C * this.startScale;
    if (this.t <= CFG.SHRINK_START) return base;
    const k = Math.min(1, (this.t - CFG.SHRINK_START) / (CFG.SHRINK_END - CFG.SHRINK_START));
    return base * (1 - k * (1 - CFG.SHRINK_MIN));
  }

  rageMult() {
    return this.t > CFG.RAGE_START ? 1 + (this.t - CFG.RAGE_START) * CFG.RAGE_PER_SEC : 1;
  }

  kill(b, src) {
    if (!b.alive) return;
    b.alive = false; b.hp = 0; b.deathT = this.t;
    b.killer = src ? src.i : -1;
    if (src && src !== b) src.kills++;
    b.st = {};
    this.deathOrder.push(b.i);
    this.emit({ type: 'death', tgt: b.i, src: src ? src.i : -1, x: b.x, y: b.y });
  }

  // ---------- vuruş ----------
  hit(src, tgt, mul, cx, cy) {
    if (!src.alive || !tgt.alive) return;
    const dealt = this.deal(src, tgt, src.ch.dmg * mul, 'hit', { x: cx, y: cy });
    if (src.alive && src.ch.onHit) src.ch.onHit(this, src, tgt, dealt, { x: cx, y: cy, mul });
    if (tgt.alive && tgt.ch.onHurt) tgt.ch.onHurt(this, tgt, src, dealt);
    // durumların temas etkisi (örn. zehir bulaşması)
    for (const id of Object.keys(src.st)) {
      if (STATUS[id].onContact && src.st[id] && tgt.alive) STATUS[id].onContact(this, src, tgt, src.st[id]);
    }
  }

  // ---------- ana adım ----------
  step() {
    if (this.done) return;
    const dt = CFG.DT;
    this.stepN++;
    this.t = this.stepN * dt;
    const half = this.arenaHalf();
    const h = dt / PHYS.SUBSTEPS;

    for (let s = 0; s < PHYS.SUBSTEPS; s++) {
      const alive = this.balls.filter((b) => b.alive);
      for (const b of alive) {
        propel(this, b, h);
        integrate(b, h);
        collideWalls(b, C - half + b.r, C + half - b.r, this.rng);
      }
      for (let a = 0; a < alive.length; a++) {
        for (let c = a + 1; c < alive.length; c++) {
          const A = alive[a], B = alive[c];
          if (!A.alive || !B.alive) continue;
          const col = collideBalls(A, B);
          if (!col || col.impact < PHYS.MIN_IMPACT) continue;
          const pk = A.i * 16 + B.i;
          const last = this.pairCd.get(pk) ?? -99;
          if (this.t - last < CFG.HIT_COOLDOWN) continue;
          this.pairCd.set(pk, this.t);
          const mul = impactMul(col.impact);
          this.emit({ type: 'bump', a: A.i, b: B.i, x: col.cx, y: col.cy, nx: col.nx, ny: col.ny, impact: col.impact });
          this.hit(A, B, mul, col.cx, col.cy);
          this.hit(B, A, mul, col.cx, col.cy);
        }
      }
    }

    // karakter adımları + durum etkileri
    for (const b of this.balls) {
      if (!b.alive) continue;
      if (b.ch.onStep) b.ch.onStep(this, b, dt);
      for (const id of Object.keys(b.st)) {
        if (!b.alive) break;
        const keep = STATUS[id].tick(this, b, b.st[id], dt);
        if (!keep && b.st[id]) { delete b.st[id]; this.emit({ type: 'statusEnd', id, tgt: b.i, x: b.x, y: b.y }); }
      }
    }

    const left = this.balls.filter((b) => b.alive).length;
    if (left <= 1 || this.t >= CFG.MAX_TIME) {
      this.done = true;
      this.emit({ type: 'end' });
    }
  }

  runTo(time, keepEvents = true) {
    while (!this.done && this.t + 1e-9 < time) {
      this.step();
      if (!keepEvents) this.events.length = 0;
    }
  }

  runToEnd() {
    while (!this.done) { this.step(); this.events.length = 0; }
    return this.result();
  }

  result() {
    const alive = this.balls.filter((b) => b.alive)
      .sort((a, b) => (b.hp / b.maxHp) - (a.hp / a.maxHp) || a.i - b.i);
    const dead = this.deathOrder.slice().reverse().map((i) => this.balls[i]);
    const order = [...alive, ...dead];
    return {
      ranking: order.map((b) => b.key),
      duration: Math.round(this.t * 10) / 10,
      stats: Object.fromEntries(order.map((b) => [b.key, { char: b.char, dealt: Math.round(b.dealt), kills: b.kills }])),
    };
  }
}

/** oda verisinden sim girdisi */
export function entriesFromRoom(room) {
  const chars = room.chars || {};
  const players = room.players || {};
  return Object.keys(chars).sort().map((key) => ({ key, char: chars[key], name: players[key]?.name || key }));
}
