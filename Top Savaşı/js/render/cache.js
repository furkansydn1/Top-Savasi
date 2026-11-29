// ============================================================
// ÇİZİM ÖNBELLEĞİ — pahalı şeyleri (parıltı, gradyan top gövdesi) BİR KEZ
// ayrı bir tuvale çizer, sonra her karede sadece drawImage ile basar.
// shadowBlur ve createRadialGradient'i her karede çağırmak telefonda (özellikle
// iPhone Safari'de) FPS düşüşünün ana sebebiydi.
// ============================================================
const cache = new Map();

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w); c.height = Math.ceil(h);
  return c;
}

/** yumuşak renkli hale (merkez opak, kenara doğru saydam). Çizerken: drawGlow */
export function glowSprite(color, alpha = 1) {
  const key = 'g|' + color + '|' + alpha;
  if (cache.has(key)) return cache.get(key);
  const S = 128, c = canvas(S, S), g = c.getContext('2d');
  const gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  gr.addColorStop(0, rgba(color, alpha));
  gr.addColorStop(0.45, rgba(color, alpha * 0.45));
  gr.addColorStop(1, rgba(color, 0));
  g.fillStyle = gr;
  g.fillRect(0, 0, S, S);
  cache.set(key, c);
  return c;
}

/** dünya koordinatında (x,y) merkezli, r yarıçaplı hale bas */
export function drawGlow(g, color, x, y, r, alpha = 1) {
  g.drawImage(glowSprite(color, alpha), x - r, y - r, r * 2, r * 2);
}

/** top gövdesi: dış parıltı + parlak gradyan küre. px = topun ekranda kaç piksel olacağı */
export function ballSprite(color, R, px) {
  const res = Math.max(32, Math.min(256, Math.round(px / 16) * 16)); // boyut değişince yeniden üret
  const key = 'b|' + color + '|' + res;
  if (cache.has(key)) return cache.get(key);
  const pad = 1.7; // parıltı için kenar payı
  const S = res * pad, c = canvas(S, S), g = c.getContext('2d');
  const k = res / (R * 2), cx = S / 2, r = R * k;
  // dış parıltı
  const gl = g.createRadialGradient(cx, cx, r * 0.8, cx, cx, S / 2);
  gl.addColorStop(0, rgba(color, 0.55));
  gl.addColorStop(1, rgba(color, 0));
  g.fillStyle = gl;
  g.fillRect(0, 0, S, S);
  // küre
  const gr = g.createRadialGradient(cx - r * 0.35, cx - r * 0.35, r * 0.1, cx, cx, r);
  gr.addColorStop(0, '#ffffff');
  gr.addColorStop(0.25, color);
  gr.addColorStop(1, shade(color, -0.55));
  g.fillStyle = gr;
  g.beginPath(); g.arc(cx, cx, r, 0, Math.PI * 2); g.fill();
  const out = { c, size: R * 2 * pad }; // dünya biriminde çizim boyutu
  cache.set(key, out);
  return out;
}

export function rgba(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

export function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, gg = (n >> 8) & 255, bb = n & 255;
  const f = (c) => Math.max(0, Math.min(255, Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k)));
  return `rgb(${f(r)},${f(gg)},${f(bb)})`;
}
