// ⚡ ELEKTRİK — zamanla şarj olur. Dolu şarjla vuruş: çok sert + sıçrama + şok.
// Sık çarpışırsa şarjı dolmadan harcar, zayıf vurur.
export default {
  id: 'elektrik', name: 'Elektrik', color: '#ffd60a',
  hp: 100, dmg: 6.5, speed: 1.0, mass: 1.0,
  icon: { d: 'M13.5 1.5 4 13.5h6.2L9 22.5l10-13h-6.3l.8-8z' },
  p: {
    chargeTime: 6,    // boştan dolu şarja süre (sn)
    min: 0.3,         // boş şarjla vuruş çarpanı
    max: 1.7,         // dolu şarjla vuruş çarpanı
    chain: 0.6, chainRange: 340, shock: 0.45,   // sadece dolu şarjda
  },
  desc: (p) => `${p.chargeTime} sn'de şarj olur. Dolu vuruş ${p.max} kat vurur, yakındaki topa sıçrar ve hedefi ${p.shock} sn çarpar.`,
  plus: 'Doluyken tek vuruşta canın ciddi kısmını götürür.',
  minus: (p) => `Şarjı boşken vuruşu %${Math.round(p.min * 100)} güçte kalır; kalabalıkta şarjını boşa harcar.`,

  // ---- SİMÜLASYON ----
  init(sim, me) { me.cs.charge = 0.5; },
  onStep(sim, me, dt) { me.cs.charge = Math.min(1, me.cs.charge + dt / me.ch.p.chargeTime); },
  hitMul(sim, me) { const p = me.ch.p; return p.min + (p.max - p.min) * me.cs.charge; },
  onHit(sim, me, tgt, dealt) {
    const full = me.cs.charge >= 1;
    me.cs.charge = 0;
    if (!full) return;
    sim.emit({ type: 'discharge', src: me.i, x: tgt.x, y: tgt.y });
    if (dealt > 0) sim.applyStatus('sok', tgt, me, { dur: me.ch.p.shock });
    const o = sim.nearest(tgt, [me, tgt], me.ch.p.chainRange);
    if (o) {
      sim.emit({ type: 'zap', x1: tgt.x, y1: tgt.y, x2: o.x, y2: o.y });
      sim.deal(me, o, me.ch.dmg * me.ch.p.chain, 'chain');
    }
  },

  // ---- GÖRSEL ----
  drawUnder(g, b, v) {
    const c = b.cs.charge;
    // şarj göstergesi: dolan halka
    g.strokeStyle = c >= 1 ? '#fff3a0' : 'rgba(255,214,10,0.55)';
    g.lineWidth = 5;
    g.beginPath(); g.arc(b.x, b.y, v.R + 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * c); g.stroke();
    if (c >= 1 && v.sprite('elektrik.charged', b.x, b.y, v.R * 3.2, { alpha: 0.55 })) return;
    if (c >= 1) {
      const r = v.R * (1.6 + Math.sin(v.t * 20) * 0.08);
      const gr = g.createRadialGradient(b.x, b.y, v.R * 0.7, b.x, b.y, r);
      gr.addColorStop(0, 'rgba(255,240,120,0.45)'); gr.addColorStop(1, 'rgba(255,214,10,0)');
      g.fillStyle = gr;
      g.beginPath(); g.arc(b.x, b.y, r, 0, Math.PI * 2); g.fill();
    }
  },
  drawOver(g, b, v) {
    if (b.cs.charge < 1) return;
    g.strokeStyle = 'rgba(255,245,160,0.95)';
    g.lineWidth = 3;
    for (let k = 0; k < 3; k++) {
      const a = Math.random() * Math.PI * 2;
      let x = b.x + Math.cos(a) * v.R, y = b.y + Math.sin(a) * v.R;
      g.beginPath(); g.moveTo(x, y);
      for (let s = 0; s < 3; s++) { x += Math.cos(a) * 10 + (Math.random() - 0.5) * 16; y += Math.sin(a) * 10 + (Math.random() - 0.5) * 16; g.lineTo(x, y); }
      g.stroke();
    }
  },
  onEvent(fx, e, role) {
    if (role === 'src' && e.type === 'discharge') {
      if (!fx.anim('elektrik.hit', e.x, e.y, 130)) fx.sparks(e.x, e.y, '#ffe66d', 22);
      fx.ring(e.x, e.y, 30, '#ffe66d', 0.3, 500);
      fx.addShake(10);
    } else if (role === 'src' && e.type === 'hit' && e.amt > 0) {
      fx.sparks(e.x, e.y, '#ffe66d', 5);
    }
  },
};
