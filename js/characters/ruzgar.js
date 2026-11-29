// 🌪️ RÜZGAR — hızlıyken darbelerden kaçar. Yavaşlarsa/donarsa/çarpılırsa kaçamaz,
// ve hafif olduğu için yediği darbe ağır gelir.
import { PHYS } from '../core/config.js';

export default {
  id: 'ruzgar', name: 'Rüzgar', color: '#e0e1dd',
  hp: 90, dmg: 8, speed: 1.45, mass: 0.7,
  icon: { d: 'M2.5 8.5H14a3 3 0 1 0-3-3M2.5 12.5h16a3 3 0 1 1-3 3M2.5 16.5h7', stroke: true },
  p: {
    dodgeMax: 0.55,   // tam hızdayken kaçma şansı
    slowAt: 0.45,     // seyir hızının bu oranının altında hiç kaçamaz
    take: 1.25,       // isabet alırsa hasar çarpanı
  },
  desc: (p) => `Tam hızdayken darbelerin %${Math.round(p.dodgeMax * 100)}'inden kaçar. Yavaşladıkça kaçamaz; isabet alırsa ${p.take} kat hasar yer.`,
  plus: 'Hızlıyken çoğu darbe boşa gider.',
  minus: 'Duvara çarpıp yavaşladığında, donduğunda ya da çarpıldığında çok kırılgandır.',

  // ---- SİMÜLASYON ----
  speedRatio(me) {
    const s = Math.sqrt(me.vx * me.vx + me.vy * me.vy);
    return s / (PHYS.BASE_SPEED * me.ch.speed);
  },
  dodgeChance(sim, me) {
    if (!sim.canPropel(me)) return 0;
    const p = me.ch.p;
    const k = (me.ch.speedRatio(me) - p.slowAt) / (1 - p.slowAt);
    return p.dodgeMax * (k < 0 ? 0 : k > 1 ? 1 : k);
  },
  hurtMul(sim, me) { return me.ch.p.take; },

  // ---- GÖRSEL ----
  drawUnder(g, b, v) {
    const k = Math.max(0, Math.min(1, (b.ch.speedRatio(b) - 0.45) / 0.55));
    if (k <= 0) return;
    const s = Math.hypot(b.vx, b.vy) || 1;
    const dx = -b.vx / s, dy = -b.vy / s;
    g.strokeStyle = `rgba(235,240,240,${0.15 + 0.35 * k})`;
    g.lineWidth = 4; g.lineCap = 'round';
    for (let j = -1; j <= 1; j++) {
      const ox = -dy * j * v.R * 0.55, oy = dx * j * v.R * 0.55;
      const len = v.R * (0.6 + 0.9 * k + 0.3 * Math.sin(v.t * 12 + j * 2));
      g.beginPath();
      g.moveTo(b.x + ox + dx * v.R * 0.8, b.y + oy + dy * v.R * 0.8);
      g.lineTo(b.x + ox + dx * (v.R * 0.8 + len), b.y + oy + dy * (v.R * 0.8 + len));
      g.stroke();
    }
  },
  onEvent(fx, e, role, sim) {
    if (role === 'tgt' && e.type === 'dodge') {
      fx.ghost(sim.balls[e.tgt], 0.35);
      if (!fx.anim('ruzgar.dodge', e.x, e.y, 150)) fx.ring(e.x, e.y, 30, '#ffffff', 0.3, 300);
      fx.tag('dg' + e.tgt, e.x, e.y - 55, 'KAÇTI', '#e0e1dd', 30);
    }
  },
};
