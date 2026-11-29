// İkon yollarını bir kez Path2D'ye çevirip saklar (karakter ikonları: characters/<x>.js -> icon.d)
const cache = {};
export function ICONS_PATH(id, d) {
  return cache[id] || (cache[id] = new Path2D(d));
}
