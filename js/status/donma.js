// ❄️ DONMA — Buz'a değen top: önce buz kalıbı (motor durur, buz gibi kayar),
// sonra yavaşlama. Donmuşken herkesten daha fazla hasar alır.
export default {
  id: 'donma', label: 'DONDU', color: '#a2d2ff',

  // ---- SİMÜLASYON ----
  apply(sim, tgt, src, o) {
    const s = tgt.st.donma;
    const isNew = !s || s.solid <= 0;
    tgt.st.donma = { solid: o.solid, left: o.dur + o.solid, frail: o.frail, src: src.i };
    if (isNew) { tgt.vx *= 0.35; tgt.vy *= 0.35; tgt.w *= 0.2; }
    return isNew;
  },
  tick(sim, b, s, dt) {
    if (s.solid > 0) {
      s.solid -= dt;
      if (s.solid <= 0) sim.emit({ type: 'thaw', tgt: b.i, x: b.x, y: b.y });
    }
    s.left -= dt;
    return s.left > 0;
  },
  noPropel: (b, s) => s.solid > 0,
  speedMul: () => 0.55,
  dmgTakenMul: (b, s) => s.frail,

  // ---- GÖRSEL ----
  tint(g, b, s, v) {
    g.fillStyle = s.solid > 0 ? 'rgba(200,235,255,0.55)' : 'rgba(170,215,255,0.28)';
    g.fillRect(b.x - v.R, b.y - v.R, v.R * 2, v.R * 2);
  },
  drawOver(g, b, s, v) {
    const R = v.R;
    if (s.solid > 0) {
      if (v.sprite('donma.block', b.x, b.y, R * 3.0, { alpha: 0.75 })) return;
      // buz kalıbı: köşeli, yarı saydam blok
      g.save();
      g.translate(b.x, b.y);
      g.rotate(0.2 + b.i);
      const k = R + 14;
      g.fillStyle = 'rgba(190,235,255,0.35)';
      g.strokeStyle = 'rgba(235,250,255,0.9)';
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(-k, -k * 0.6); g.lineTo(-k * 0.4, -k); g.lineTo(k * 0.7, -k * 0.85);
      g.lineTo(k, -k * 0.1); g.lineTo(k * 0.8, k * 0.8); g.lineTo(-k * 0.2, k);
      g.lineTo(-k * 0.95, k * 0.5); g.closePath();
      g.fill(); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.8)';
      g.lineWidth = 3;
      g.beginPath(); g.moveTo(-k * 0.55, -k * 0.55); g.lineTo(-k * 0.1, -k * 0.75); g.stroke();
      g.restore();
    } else {
      // buz kabuğu: kırık halka
      g.strokeStyle = 'rgba(210,240,255,0.85)';
      g.lineWidth = 5;
      g.setLineDash([12, 9]);
      g.beginPath(); g.arc(b.x, b.y, R + 5, b.a, b.a + Math.PI * 2); g.stroke();
      g.setLineDash([]);
      if (Math.random() < 0.2) v.fx.snow(b.x + (Math.random() - 0.5) * R * 2, b.y + (Math.random() - 0.5) * R * 2);
    }
  },
  onApply(fx, e) {
    if (!e.isNew) return;
    if (!fx.anim('donma.hit', e.x, e.y, 170)) fx.shards(e.x, e.y, '#e6f6ff', 12);
    fx.tag(e.tgt, e.x, e.y - 70, 'DONDU', '#bde6ff', 30);
  },
};
