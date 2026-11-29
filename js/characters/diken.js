// 🌵 DİKEN — dikenler belli aralıkla çıkar, bir süre kalır, geri girer.
// Dışarıdayken: sert vurur + hasar yansıtır. İçerideyken: yumuşak ve savunmasız.
import { CFG } from '../core/config.js';

export default {
  id: 'diken', name: 'Diken', color: '#7fb069',
  hp: 105, dmg: 6, speed: 0.95, mass: 1.3,
  icon: { d: 'M12 .8l1.9 6.6 5.6-3.9-2.9 6.2 6.6 1.3-6.2 2.6 4.8 4.8-6.6-1.1.8 6.9L12 18.6l-4 5.6.8-6.9-6.6 1.1L7 13.6.8 11l6.6-1.3-2.9-6.2 5.6 3.9z' },
  p: {
    period: 4,        // döngü süresi (sn)
    out: 1.6,         // dikenlerin dışarıda kaldığı süre
    warn: 0.4,        // çıkmadan önce uyarı (sadece görsel)
    dmgOut: 2.0,      // dikenler dışarıdayken vuruş çarpanı
    dmgIn: 0.8,       // içerideyken
    takeOut: 0.8,     // dışarıdayken aldığı hasar çarpanı
    takeIn: 1.2,      // içerideyken
    reflect: 0.7,     // dışarıdayken yansıtma oranı
  },
  desc: (p) => `Dikenler her ${p.period} sn'de ${p.out} sn çıkar: o an ${p.dmgOut} kat vurur ve hasarın %${Math.round(p.reflect * 100)}'ini yansıtır.`,
  plus: 'Dikenler dışarıdayken ona çarpan pişman olur.',
  minus: (p) => `Dikenler içerideyken yumuşaktır: %${Math.round((p.takeIn - 1) * 100)} fazla hasar alır, %${Math.round(p.dmgIn * 100)} güçte vurur.`,

  // ---- SİMÜLASYON ----
  init(sim, me) { me.cs.phase = sim.rng() * me.ch.p.period; },
  spikesOut(sim, me) { return ((sim.t + me.cs.phase) % me.ch.p.period) < me.ch.p.out; },
  hitMul(sim, me) { return me.ch.spikesOut(sim, me) ? me.ch.p.dmgOut : me.ch.p.dmgIn; },
  hurtMul(sim, me) { return me.ch.spikesOut(sim, me) ? me.ch.p.takeOut : me.ch.p.takeIn; },
  onHurt(sim, me, from, dealt) {
    if (dealt > 0 && from.alive && me.ch.spikesOut(sim, me)) {
      // dealt zaten DMG_SCALE ile çarpılmış, tekrar çarpılmasın
      sim.deal(me, from, (dealt * me.ch.p.reflect) / CFG.DMG_SCALE, 'reflect');
    }
  },

  // ---- GÖRSEL ----
  drawUnder(g, b, v) {
    const p = b.ch.p;
    const ph = (v.simT + b.cs.phase) % p.period;
    let ext;
    if (ph < p.out) ext = 22 * Math.min(1, ph / 0.08);                     // dışarıda (hızlı fırlar)
    else if (ph > p.period - p.warn) ext = 6 + Math.random() * 3;          // uyarı: titrer
    else ext = Math.max(0, 22 * (1 - (ph - p.out) / 0.15));                // geri girer
    if (ext <= 0.5) return;
    const n = 12;
    g.fillStyle = ph < p.out ? '#d9f99d' : '#6b8f4e';
    g.strokeStyle = '#2f4a22'; g.lineWidth = 2;
    for (let k = 0; k < n; k++) {
      const a = b.a + (k * Math.PI * 2) / n;
      const r0 = v.R - 4, r1 = v.R + ext;
      g.beginPath();
      g.moveTo(b.x + Math.cos(a - 0.16) * r0, b.y + Math.sin(a - 0.16) * r0);
      g.lineTo(b.x + Math.cos(a) * r1, b.y + Math.sin(a) * r1);
      g.lineTo(b.x + Math.cos(a + 0.16) * r0, b.y + Math.sin(a + 0.16) * r0);
      g.closePath(); g.fill(); g.stroke();
    }
  },
  onEvent(fx, e, role) {
    if (role === 'src' && e.type === 'reflect' && e.amt > 0) {
      if (!fx.anim('diken.spike', e.x, e.y, 150)) fx.burst(e.x, e.y, '#d9f99d', 10, 280);
    }
  },
};
