// 🛡️ KALKAN — topun etrafında dönen yarım ay kalkan.
// Darbe kalkana gelirse çok az hasar, boşluğa gelirse çok fazla hasar.
export default {
  id: 'kalkan', name: 'Kalkan', color: '#4cc9f0',
  hp: 105, dmg: 8, speed: 0.95, mass: 1.35,
  icon: { d: 'M12 1.8 3.8 5v6.2c0 5.2 3.5 9.6 8.2 11 4.7-1.4 8.2-5.8 8.2-11V5L12 1.8zm0 3.4 5 2v4.3c0 3.3-2 6.4-5 7.6V5.2z' },
  p: {
    arcCos: 0.4,    // kalkan genişliği: cos(yarım açı). 0.4 ≈ 132° kalkan, 228° boşluk
    spin: 0.034,    // adım başına dönüş (60 adım/sn -> ~2 rad/sn)
    block: 0.12,    // kalkana gelen darbe çarpanı
    exposed: 1.5,   // boşluğa gelen darbe çarpanı
  },
  desc: (p) => `Etrafında dönen bir kalkan var. Kalkana gelen darbenin %${Math.round(p.block * 100)}'i geçer, boşluğa gelen ${p.exposed} kat vurur.`,
  plus: 'Kalkan doğru yöndeyse neredeyse hasar almaz.',
  minus: 'Kalkan dönerken arkası açık kalır; açığına gelen darbe ağır.',

  // ---- SİMÜLASYON (deterministik) ----
  init(sim, me) {
    me.cs.sx = 1; me.cs.sy = 0;               // kalkanın baktığı yön (birim vektör)
    me.cs.dir = sim.rng() < 0.5 ? 1 : -1;     // saat yönü / tersi
  },
  onStep(sim, me) {
    const s = me.ch.p.spin * me.cs.dir, c = Math.sqrt(1 - s * s);
    const x = me.cs.sx, y = me.cs.sy;
    me.cs.sx = c * x - s * y; me.cs.sy = s * x + c * y;
    const l = Math.sqrt(me.cs.sx * me.cs.sx + me.cs.sy * me.cs.sy);
    me.cs.sx /= l; me.cs.sy /= l;
  },
  hurtMul(sim, me, from) {
    const dx = from.x - me.x, dy = from.y - me.y;
    const d = Math.sqrt(dx * dx + dy * dy) || 1;
    const dot = (dx * me.cs.sx + dy * me.cs.sy) / d;
    const blocked = dot >= me.ch.p.arcCos;
    sim.emit({ type: blocked ? 'block' : 'exposed', tgt: me.i, src: from.i, x: me.x + (dx / d) * me.r, y: me.y + (dy / d) * me.r });
    return blocked ? me.ch.p.block : me.ch.p.exposed;
  },

  // ---- GÖRSEL ----
  drawOver(g, b, v) {
    const ang = Math.atan2(b.cs.sy, b.cs.sx), half = Math.acos(b.ch.p.arcCos);
    const r = v.R + 10;
    if (v.sprite('kalkan.bubble', b.x, b.y, r * 2.6, { rot: ang })) return;
    g.save();
    g.lineCap = 'round';
    g.strokeStyle = 'rgba(127,220,255,0.25)';
    g.lineWidth = 20;
    g.beginPath(); g.arc(b.x, b.y, r, ang - half, ang + half); g.stroke();
    g.strokeStyle = 'rgba(160,230,255,0.95)';
    g.lineWidth = 9;
    g.beginPath(); g.arc(b.x, b.y, r, ang - half, ang + half); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.8)';
    g.lineWidth = 3;
    g.beginPath(); g.arc(b.x, b.y, r + 2, ang - half * 0.6, ang + half * 0.2); g.stroke();
    g.restore();
  },
  onEvent(fx, e, role) {
    if (role !== 'tgt') return;
    if (e.type === 'block') {
      if (!fx.anim('kalkan.block', e.x, e.y, 120)) fx.sparks(e.x, e.y, '#bff0ff', 10);
      fx.tag('blk' + e.tgt, e.x, e.y - 60, 'BLOK', '#9be7ff', 28);
    }
    if (e.type === 'exposed') fx.tag('exp' + e.tgt, e.x, e.y - 60, 'AÇIK!', '#ff5a3c', 32);
  },
};
