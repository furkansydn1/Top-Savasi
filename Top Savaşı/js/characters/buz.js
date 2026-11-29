// ❄️ BUZ — buz yükü hazırsa değdiğini dondurur (js/status/donma.js).
// Yük harcanınca birkaç saniye yenilenir; bu sırada çok zayıf vurur.
export default {
  id: 'buz', name: 'Buz', color: '#a2d2ff',
  hp: 105, dmg: 8, speed: 0.95, mass: 1.1,
  icon: { d: 'M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9.5 3.5 12 6l2.5-2.5M9.5 20.5 12 18l2.5 2.5M3 10.3l3.4.9-.9 3.4M21 13.7l-3.4-.9.9-3.4M3 13.7l3.4-.9-.9-3.4M21 10.3l-3.4.9.9 3.4', stroke: true },
  p: {
    recharge: 3,      // buz yükünün yenilenme süresi (sn)
    ready: 1.15,      // yük hazırken vuruş çarpanı
    empty: 0.55,      // yük boşken vuruş çarpanı
    solid: 0.6, slowDur: 2, frail: 1.3,   // donma ayarları
  },
  desc: (p) => `Buz yükü hazırsa değdiğini ${p.solid} sn buz kalıbına çevirir, sonra yavaşlatır. Yük ${p.recharge} sn'de yenilenir.`,
  plus: (p) => `Donan hedef kayıp gider ve herkesten %${Math.round((p.frail - 1) * 100)} fazla hasar alır.`,
  minus: (p) => `Yük yenilenirken vuruşu %${Math.round(p.empty * 100)} güçte kalır; dondurduğunu başkası bitirebilir.`,

  // ---- SİMÜLASYON ----
  init(sim, me) { me.cs.ready = true; me.cs.timer = 0; },
  onStep(sim, me, dt) {
    if (me.cs.ready) return;
    me.cs.timer += dt;
    if (me.cs.timer >= me.ch.p.recharge) { me.cs.ready = true; sim.emit({ type: 'iceReady', src: me.i, x: me.x, y: me.y }); }
  },
  hitMul(sim, me) { return me.cs.ready ? me.ch.p.ready : me.ch.p.empty; },
  onHit(sim, me, tgt, dealt) {
    if (!me.cs.ready || dealt <= 0) return;
    const p = me.ch.p;
    sim.applyStatus('donma', tgt, me, { solid: p.solid, dur: p.slowDur, frail: p.frail });
    me.cs.ready = false; me.cs.timer = 0;
  },

  // ---- GÖRSEL ----
  drawUnder(g, b, v) {
    if (b.cs.ready) {
      // hazır: etrafında buz kristalleri
      g.fillStyle = 'rgba(220,245,255,0.85)';
      for (let k = 0; k < 8; k++) {
        const a = v.t * 0.6 + (k * Math.PI) / 4;
        const x = b.x + Math.cos(a) * (v.R + 8), y = b.y + Math.sin(a) * (v.R + 8);
        g.beginPath(); g.moveTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9);
        g.lineTo(x + Math.cos(a + 1.6) * 4, y + Math.sin(a + 1.6) * 4);
        g.lineTo(x - Math.cos(a) * 3, y - Math.sin(a) * 3);
        g.lineTo(x + Math.cos(a - 1.6) * 4, y + Math.sin(a - 1.6) * 4);
        g.fill();
      }
    } else {
      const k = b.cs.timer / b.ch.p.recharge;
      g.strokeStyle = 'rgba(190,230,255,0.6)'; g.lineWidth = 4;
      g.beginPath(); g.arc(b.x, b.y, v.R + 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); g.stroke();
    }
  },
  drawOver(g, b, v) {
    if (b.cs.ready && Math.random() < 0.25) v.fx.snow(b.x + (Math.random() - 0.5) * v.R * 2, b.y + (Math.random() - 0.5) * v.R * 2);
  },
  onEvent(fx, e, role) {
    if (role === 'src' && e.type === 'hit' && e.amt > 0) {
      if (!fx.anim('buz.hit', e.x, e.y, 150)) fx.shards(e.x, e.y, '#d6f0ff', 6);
    }
    if (role === 'src' && e.type === 'iceReady') fx.ring(e.x, e.y, 40, '#d6f0ff', 0.3, 200);
  },
};
