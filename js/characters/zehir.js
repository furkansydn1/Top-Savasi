// ☠️ ZEHİR — her vuruş zehir yığını bırakır (js/status/zehir.js).
// Canı azaldıkça zehri güçlenir (çaresizlik); ama canı düşük, vuruşu zayıf.
export default {
  id: 'zehir', name: 'Zehir', color: '#80ed99',
  hp: 90, dmg: 5, speed: 1.0, mass: 0.95,
  icon: { d: 'M12 1.8C9.3 6.3 5.8 9.6 5.8 14.2a6.2 6.2 0 0 0 12.4 0c0-4.6-3.5-7.9-6.2-12.4zM9.6 13.4a1.4 1.4 0 1 1 0 2.8 1.4 1.4 0 0 1 0-2.8zm4.8 0a1.4 1.4 0 1 1 0 2.8 1.4 1.4 0 0 1 0-2.8zM10.5 18h3v1.6h-3z' },
  p: {
    rate: 1.15, dur: 4, stacks: 4,   // zehir yığını
    despAt: 0.4,                    // can bu oranın altına inince...
    despMul: 2.0,                   // ...zehir bu kadar güçlenir
  },
  desc: (p) => `Her vuruş zehir yığını bırakır (${p.dur} sn, en fazla ${p.stacks}). Canı %${Math.round(p.despAt * 100)}'ın altındayken zehri ${p.despMul} kat güçlenir.`,
  plus: 'Zehri bulaşıcı: zehirli top kime çarparsa ona da geçer. Köşeye sıkışınca zehri ikiye katlanır.',
  minus: 'Canı az, çarpışma hasarı çok düşük; zehir işlemeden ölebilir.',

  // ---- SİMÜLASYON ----
  desperate(me) { return me.hp / me.maxHp < me.ch.p.despAt; },
  onHit(sim, me, tgt, dealt) {
    if (dealt <= 0) return;
    const p = me.ch.p;
    sim.applyStatus('zehir', tgt, me, { rate: p.rate * (me.ch.desperate(me) ? p.despMul : 1), dur: p.dur, max: p.stacks });
  },

  // ---- GÖRSEL ----
  drawUnder(g, b, v) {
    if (!b.ch.desperate(b)) return;
    const r = v.R * (1.7 + Math.sin(v.t * 7) * 0.1);
    const gr = g.createRadialGradient(b.x, b.y, v.R * 0.6, b.x, b.y, r);
    gr.addColorStop(0, 'rgba(60,200,60,0.5)'); gr.addColorStop(1, 'rgba(20,90,20,0)');
    g.fillStyle = gr;
    g.beginPath(); g.arc(b.x, b.y, r, 0, Math.PI * 2); g.fill();
  },
  drawOver(g, b, v) {
    const k = b.ch.desperate(b) ? 0.4 : 0.12;
    if (Math.random() < k) v.fx.drip(b.x + (Math.random() - 0.5) * v.R, b.y + v.R * 0.7, '#80ed99');
    if (b.ch.desperate(b) && Math.random() < 0.3) v.fx.bubble(b.x + (Math.random() - 0.5) * v.R * 1.6, b.y + (Math.random() - 0.5) * v.R);
  },
  onEvent(fx, e, role) {
    if (role === 'src' && e.type === 'hit' && e.amt > 0) {
      if (!fx.anim('zehir.hit', e.x, e.y, 150)) fx.burst(e.x, e.y, '#80ed99', 10, 200);
    }
  },
};
