// 🔥 ATEŞ — değdiğini tutuşturur, her vuruşta ısınıp güçlenir.
// Isı dolunca AŞIRI ISINIR: kendini yakar ve bir süre zayıf vurur.
export default {
  id: 'ates', name: 'Ateş', color: '#ff6b35',
  hp: 100, dmg: 6.5, speed: 1.0, mass: 0.95,
  icon: { d: 'M12.6 1.5c.9 3.6-2.3 5.6-3.6 8.2-.6-1-.8-2.1-.7-3.3C5.6 8.6 4.5 11.6 4.5 14.2a7.5 7.5 0 0 0 15 0c0-4.6-3.3-7.2-4.8-9.6-.4 1.5-1 2.6-1.9 3.4.4-2.6.4-4.7-.2-6.5zM12 21a3 3 0 0 1-3-3c0-2 1.7-3.1 2.6-5 1.6 1.5 3.4 3 3.4 5a3 3 0 0 1-3 3z' },
  p: {
    burnRate: 1.0, burnDur: 3,   // hedefi yakma
    heatBonus: 0.15,             // ısı başına vuruş bonusu
    maxHeat: 5,                  // bu kadar vuruşta aşırı ısınır
    cool: 0.25,                  // vurmazsa sn başına soğuma (ısı)
    over: 2.5,                   // aşırı ısınma süresi
    overRate: 2.2,               // aşırı ısınınca kendini yakma (sn başına)
    overMul: 0.5,                // aşırı ısınmışken vuruş çarpanı
  },
  desc: (p) => `Değdiğini yakar. Her vuruşta +%${Math.round(p.heatBonus * 100)} güçlenir; ${p.maxHeat}. vuruşta aşırı ısınıp ${p.over} sn kendini yakar.`,
  plus: 'Isındıkça vuruşları ve yakması acımasızlaşır.',
  minus: 'Aşırı ısınınca kendini yakar ve bir süre yarı güçte vurur.',

  // ---- SİMÜLASYON ----
  init(sim, me) { me.cs.heat = 0; me.cs.over = 0; },
  onStep(sim, me, dt) {
    if (me.cs.over > 0) me.cs.over = Math.max(0, me.cs.over - dt);
    else me.cs.heat = Math.max(0, me.cs.heat - me.ch.p.cool * dt);
  },
  hitMul(sim, me) {
    return me.cs.over > 0 ? me.ch.p.overMul : 1 + Math.floor(me.cs.heat) * me.ch.p.heatBonus;
  },
  onHit(sim, me, tgt, dealt) {
    const p = me.ch.p;
    if (dealt > 0) sim.applyStatus('yanma', tgt, me, { rate: p.burnRate * (me.cs.over > 0 ? 0.5 : 1), dur: p.burnDur });
    if (me.cs.over > 0) return;
    me.cs.heat = Math.floor(me.cs.heat) + 1;
    if (me.cs.heat >= p.maxHeat) {
      me.cs.heat = 0; me.cs.over = p.over;
      sim.emit({ type: 'overheat', src: me.i, tgt: me.i, x: me.x, y: me.y });
      sim.applyStatus('yanma', me, me, { rate: p.overRate, dur: p.over });
    }
  },

  // ---- GÖRSEL ----
  drawUnder(g, b, v) {
    const heat = b.cs.over > 0 ? 1 : Math.floor(b.cs.heat) / b.ch.p.maxHeat;
    const r = v.R * (1.4 + heat * 0.5 + Math.sin(v.t * 9 + b.i) * 0.06);
    const gr = g.createRadialGradient(b.x, b.y, v.R * 0.6, b.x, b.y, r);
    gr.addColorStop(0, `rgba(255,${b.cs.over > 0 ? 60 : 140},40,${0.25 + heat * 0.35})`);
    gr.addColorStop(1, 'rgba(255,80,20,0)');
    g.fillStyle = gr;
    g.beginPath(); g.arc(b.x, b.y, r, 0, Math.PI * 2); g.fill();
    // ısı noktaları
    for (let k = 0; k < b.ch.p.maxHeat; k++) {
      const a = -Math.PI / 2 + (k - 2) * 0.32;
      g.fillStyle = k < Math.floor(b.cs.heat) ? '#ffd166' : 'rgba(0,0,0,0.35)';
      g.beginPath(); g.arc(b.x + Math.cos(a) * (v.R + 12), b.y + Math.sin(a) * (v.R + 12), 4.5, 0, Math.PI * 2); g.fill();
    }
  },
  drawOver(g, b, v) {
    if (b.cs.over > 0) v.sprite('ates.overheatAura', b.x, b.y, v.R * 3.1, { alpha: 0.55 });
    if (v.sprite('ates.aura', b.x, b.y - v.R * 0.35, v.R * (1.1 + Math.floor(b.cs.heat) * 0.12))) return;
    const n = 1 + Math.floor(b.cs.heat) / 2 + (b.cs.over > 0 ? 2 : 0);
    for (let k = 0; k < n; k++) if (Math.random() < 0.5) v.fx.flame(b.x + (Math.random() - 0.5) * v.R, b.y - v.R * 0.6);
    if (b.cs.over > 0 && Math.random() < 0.3) v.fx.smoke(b.x, b.y - v.R);
  },
  onEvent(fx, e, role) {
    if (role === 'src' && e.type === 'hit' && e.amt > 0) {
      if (!fx.anim('ates.hit', e.x, e.y, 150)) fx.burst(e.x, e.y, '#ff9f1c', 14, 300);
    }
    if (role === 'src' && e.type === 'overheat') {
      if (!fx.anim('ates.overheat', e.x, e.y, 220)) fx.burst(e.x, e.y, '#ff3d00', 30, 420);
      fx.tag('ovh' + e.src, e.x, e.y - 75, 'AŞIRI ISINDI', '#ff3d00', 30);
    }
  },
};
