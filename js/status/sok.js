// ⚡ ŞOK — Elektrik çarpan top kısa süre motorunu kaybeder ve titrer
export default {
  id: 'sok', label: 'ÇARPILDI', color: '#ffd60a',

  // ---- SİMÜLASYON ----
  apply(sim, tgt, src, o) {
    const isNew = !tgt.st.sok;
    tgt.st.sok = { left: o.dur };
    return isNew;
  },
  tick(sim, b, s, dt) {
    s.left -= dt;
    return s.left > 0;
  },
  noPropel: () => true,

  // ---- GÖRSEL ----
  shake: 4, // çizimde top bu kadar titrer
  tint(g, b, s, v) {
    if (Math.random() < 0.5) {
      g.fillStyle = 'rgba(255,250,200,0.5)';
      g.fillRect(b.x - v.R, b.y - v.R, v.R * 2, v.R * 2);
    }
  },
  drawOver(g, b, s, v) {
    g.strokeStyle = '#fff3a0';
    g.lineWidth = 3;
    for (let k = 0; k < 3; k++) {
      const a = Math.random() * Math.PI * 2;
      const r0 = v.R * 0.3, r1 = v.R * 1.35;
      g.beginPath();
      g.moveTo(b.x + Math.cos(a) * r0, b.y + Math.sin(a) * r0);
      g.lineTo(b.x + Math.cos(a + 0.3) * (r0 + r1) / 2 + (Math.random() - 0.5) * 10, b.y + Math.sin(a + 0.3) * (r0 + r1) / 2);
      g.lineTo(b.x + Math.cos(a) * r1, b.y + Math.sin(a) * r1);
      g.stroke();
    }
  },
  onApply(fx, e) {
    if (e.isNew) fx.tag(e.tgt, e.x, e.y - 70, 'ÇARPILDI', '#ffe66d', 24);
  },
};
