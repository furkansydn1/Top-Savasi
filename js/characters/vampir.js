// 🧛 VAMPİR — vurdukça iyileşir. Bir süre kimseye vuramazsa kan açlığından kanar.
export default {
  id: 'vampir', name: 'Vampir', color: '#d00060',
  hp: 95, dmg: 8, speed: 1.0, mass: 1.0,
  icon: { d: 'M2.5 4.5h19v3.2c-1.6 0-2.7.4-3.6 1L16.4 18l-2.2-8.6h-4.4L7.6 18 6.1 8.7c-.9-.6-2-1-3.6-1z' },
  p: {
    lifesteal: 0.4,   // verdiği darbe hasarının iyileştirdiği oran
    hunger: 4.5,        // bu kadar sn vuramazsa...
    bleed: 1.2,       // ...sn başına bu kadar can kaybeder
  },
  desc: (p) => `Verdiği darbe hasarının %${Math.round(p.lifesteal * 100)}'i kadar iyileşir. ${p.hunger} sn vuramazsa sn başına ${p.bleed} can kaybeder.`,
  plus: 'Kalabalık kavgada sürekli beslenir, kolay kolay ölmez.',
  minus: 'Yalnız kalınca ya da kalabalık dağılınca kanayarak erir.',

  // ---- SİMÜLASYON ----
  init(sim, me) { me.cs.fed = 0; },
  hungry(sim, me) { return sim.t - me.cs.fed > me.ch.p.hunger; },
  onStep(sim, me, dt) {
    if (!me.ch.hungry(sim, me)) return;
    me.hp -= me.ch.p.bleed * dt;
    if (me.hp <= 0) sim.kill(me, null);
  },
  onHit(sim, me, tgt, dealt) {
    if (dealt <= 0) return;
    me.cs.fed = sim.t;
    const h = dealt * me.ch.p.lifesteal;
    me.hp = Math.min(me.maxHp, me.hp + h);
    sim.emit({ type: 'heal', tgt: me.i, amt: h, x: me.x, y: me.y, fx1: tgt.x, fy1: tgt.y });
  },

  // ---- GÖRSEL ----
  drawOver(g, b, v) {
    if (v.sim && b.ch.hungry(v.sim, b)) {
      g.fillStyle = 'rgba(20,0,10,0.25)';
      g.beginPath(); g.arc(b.x, b.y, v.R, 0, Math.PI * 2); g.fill();
      if (Math.random() < 0.25) v.fx.drip(b.x + (Math.random() - 0.5) * v.R, b.y + v.R * 0.8, '#9d0030');
    }
  },
  onEvent(fx, e, role) {
    if (role === 'tgt' && e.type === 'heal') {
      fx.beam(e.fx1, e.fy1, e.x, e.y, '#ff2e63', 10);
      fx.text(e.x + 30, e.y - 40, '+' + Math.round(e.amt), '#ff4d8d', 26);
      fx.anim('vampir.heal', e.x, e.y + 30, 130);
    }
    if (role === 'src' && e.type === 'hit' && e.amt > 0) {
      if (!fx.anim('vampir.bite', e.x, e.y, 120)) fx.burst(e.x, e.y, '#b5003f', 8, 220);
    }
  },
};
