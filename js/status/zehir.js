// ☠️ ZEHİR — yığın yığın birikir; her yığın kendi süresince hasar verir
import { CFG } from '../core/config.js';

export default {
  id: 'zehir', label: 'ZEHİRLENDİ', color: '#80ed99',

  // ---- SİMÜLASYON ----
  apply(sim, tgt, src, o) {
    let s = tgt.st.zehir;
    const isNew = !s;
    if (!s) s = tgt.st.zehir = { stacks: [], acc: 0 };
    if (s.stacks.length >= o.max) { s.stacks[0].left = o.dur; s.stacks.push(s.stacks.shift()); }
    else s.stacks.push({ left: o.dur, src: src.i, rate: o.rate });
    return isNew;
  },
  // BULAŞMA: zehirli top başka bir topa çarparsa 1 yığın ona da geçer (zehircinin kendisine geçmez)
  onContact(sim, b, other, s) {
    const st = s.stacks[s.stacks.length - 1];
    if (!st) return;
    const owner = sim.balls[st.src];
    if (other === owner || other.char === 'zehir') return;
    if (other.st.zehir && other.st.zehir.stacks.length >= 2) return;
    sim.applyStatus('zehir', other, owner, { rate: st.rate, dur: 2.5, max: owner.ch.p.stacks });
  },
  tick(sim, b, s, dt) {
    s.acc += dt;
    if (s.acc >= CFG.DOT_TICK) {
      s.acc -= CFG.DOT_TICK;
      for (const st of s.stacks) {
        if (!b.alive) break;
        sim.deal(sim.balls[st.src], b, st.rate * CFG.DOT_TICK, 'dot', { kind: 'zehir' });
      }
    }
    for (const st of s.stacks) st.left -= dt;
    s.stacks = s.stacks.filter((st) => st.left > 0.001);
    return s.stacks.length > 0;
  },

  // ---- GÖRSEL ----
  tint(g, b, s, v) {
    const k = Math.min(1, s.stacks.length / 4);
    g.fillStyle = `rgba(90,220,90,${0.15 + 0.25 * k + 0.06 * Math.sin(v.t * 6)})`;
    g.fillRect(b.x - v.R, b.y - v.R, v.R * 2, v.R * 2);
  },
  drawOver(g, b, s, v) {
    v.sprite('zehir.aura', b.x + v.R * 0.45, b.y - v.R * 0.1, v.R * 1.1, { alpha: 0.9 });
    const n = s.stacks.length;
    g.fillStyle = '#80ed99';
    for (let k = 0; k < n; k++) {
      const a = v.t * 3 + k * ((Math.PI * 2) / n);
      g.beginPath(); g.arc(b.x + Math.cos(a) * (v.R + 11), b.y + Math.sin(a) * (v.R + 11), 6, 0, Math.PI * 2); g.fill();
    }
    if (Math.random() < 0.18) v.fx.bubble(b.x + (Math.random() - 0.5) * v.R * 1.4, b.y + (Math.random() - 0.5) * v.R);
  },
  onApply(fx, e) {
    if (e.isNew) fx.tag(e.tgt, e.x, e.y - 70, 'ZEHİR', '#80ed99', 26);
  },
};
