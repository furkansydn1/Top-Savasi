// ============================================================
// SPRITE YÜKLEYİCİ — js/assets/manifest.js'teki PNG'leri yükler ve oynatır.
// Asset yoksa veya yüklenemezse hasSprite() false döner; oyun kendi
// çizdiği efektlerle devam eder. Yani asset eklemek hiçbir şeyi bozmaz.
// ============================================================
import { ASSETS } from '../assets/manifest.js';

const cache = {};

/** "assets/fx/x/{i}.png" + count -> dosya listesi; {i} sıfır doldurma: {i:3} -> 001 */
function framePaths(def) {
  if (def.files) return def.files;
  if (!def.frames) return [def.image];
  const out = [];
  const start = def.start ?? 1;
  for (let k = 0; k < def.count; k++) {
    const n = start + k;
    out.push(def.frames.replace(/\{i(?::(\d+))?\}/, (_, pad) => String(n).padStart(+pad || 0, '0')));
  }
  return out;
}

export function loadSprites() {
  for (const [key, def] of Object.entries(ASSETS)) {
    if (cache[key]) continue;
    const paths = def.sheet ? [def.sheet] : framePaths(def);
    const S = cache[key] = { def, imgs: [], loaded: 0, ok: false, failed: false };
    paths.forEach((p, i) => {
      const img = new Image();
      img.onload = async () => {
        // Resmi ŞİMDİ çözüp hazır bitmap'e çevir. Yoksa efekt ilk kez göründüğü anda
        // tarayıcı resmi çözmek için duraklar (maç içindeki ani takılmaların sebebi).
        try { S.imgs[i] = window.createImageBitmap ? await createImageBitmap(img) : img; }
        catch { S.imgs[i] = img; }
        S.loaded++;
        if (S.loaded === paths.length) S.ok = true;
      };
      img.onerror = () => { S.failed = true; console.warn('[asset] yüklenemedi:', key, p); };
      img.src = p;
      S.imgs.push(img);
    });
  }
}

export const hasSprite = (key) => !!cache[key]?.ok;
export const spriteImage = (key) => (cache[key]?.ok ? cache[key].imgs[0] : null);
export const spriteDef = (key) => cache[key]?.def || null;

export function spriteDuration(key) {
  const d = cache[key]?.def;
  if (!d) return 0;
  const n = d.sheet ? d.count : (d.files ? d.files.length : d.count || 1);
  return n / (d.fps || 20);
}

/** kareyi çiz: size = genişlik (yükseklik orantılı). Çizdiyse true. */
export function drawSprite(g, key, x, y, size, t, opts = {}) {
  const S = cache[key];
  if (!S?.ok) return false;
  const d = S.def;
  const fps = d.fps || 20;
  const loop = opts.loop ?? d.loop ?? true;
  const count = d.sheet ? d.count : S.imgs.length;
  let f = Math.floor(t * fps);
  f = loop ? f % count : Math.min(count - 1, f);
  g.save();
  if (opts.alpha !== undefined) g.globalAlpha *= opts.alpha;
  if (d.blend) g.globalCompositeOperation = d.blend;
  g.translate(x, y);
  if (opts.rot) g.rotate(opts.rot);
  const sc = d.scale || 1;
  if (d.sheet) {
    const img = S.imgs[0];
    const cols = d.cols, fw = img.width / cols, fh = img.height / d.rows;
    const w = size * sc, h = (w * fh) / fw;
    const [ax, ay] = d.anchor || [0.5, 0.5];
    g.drawImage(img, (f % cols) * fw, Math.floor(f / cols) * fh, fw, fh, -w * ax, -h * ay, w, h);
  } else {
    const img = S.imgs[f];
    const w = size * sc, h = (w * img.height) / img.width;
    const [ax, ay] = d.anchor || [0.5, 0.5];
    g.drawImage(img, -w * ax, -h * ay, w, h);
  }
  g.restore();
  return true;
}
