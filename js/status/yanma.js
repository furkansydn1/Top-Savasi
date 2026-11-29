// 🔥 YANMA — Ateş'e değen top tutuşur: zamanla hasar + alevler + kararma
import { CFG } from '../core/config.js';

export default {
  id: 'yanma', label: 'YANIYOR', color: '#ff9f1c',

  // ---- SİMÜLASYON ----
  apply(sim, tgt, src, o) {
    const s = tgt.st.yanma;
    if (s) { s.left = o.dur; s.src = src.i; s.rate = o.rate; return false; }
    tgt.st.yanma = { left: o.dur, src: src.i, rate: o.rate, acc: 0 };
    return true;
  },
  tick(sim, b, s, dt) {
    s.acc += dt;
    if (s.acc >= CFG.DOT_TICK) {
      s.acc -= CFG.DOT_TICK;
      sim.deal(sim.balls[s.src], b, s.rate * CFG.DOT_TICK, 'dot', { kind: 'yanma' });
    }
    s.left -= dt;
    return s.left > 0;
  },

  // ---- GÖRSEL ----
  tint(g, b, s, v) {
    const f = 0.25 + 0.12 * Math.sin(v.t * 22 + b.i);
    g.fillStyle = `rgba(255,110,20,${f})`;
    g.fillRect(b.x - v.R, b.y - v.R, v.R * 2, v.R * 2);
    // alttan kararma (is)
    const gr = g.createLinearGradient(b.x, b.y + v.R, b.x, b.y - v.R);
    gr.addColorStop(0, 'rgba(30,10,0,0.45)');
    gr.addColorStop(0.6, 'rgba(30,10,0,0)');
    g.fillStyle = gr;
    g.fillRect(b.x - v.R, b.y - v.R, v.R * 2, v.R * 2);
  },
  drawOver(g, b, s, v) {
    if (v.sprite('yanma.flame', b.x, b.y - v.R * 0.2, v.R * 1.5, { alpha: 0.95 })) return;
    for (let k = 0; k < 2; k++) {
      if (Math.random() < 0.7) v.fx.flame(b.x + (Math.random() - 0.5) * v.R * 1.6, b.y - v.R * 0.2 + (Math.random() - 0.5) * v.R, 'yanma');
    }
    if (Math.random() < 0.15) v.fx.smoke(b.x, b.y - v.R);
  },
  onApply(fx, e) {
    if (e.isNew) fx.tag(e.tgt, e.x, e.y - 70, 'YANIYOR', '#ff9f1c', 26);
  },
};
