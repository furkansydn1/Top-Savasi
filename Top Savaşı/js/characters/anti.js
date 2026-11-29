// ============================================================
// ANTİ ZİNCİRİ — ANTI[x] = x'in ezdiği karakter
// Zincir kapalı olmalı: her karakterin tam 1 kurbanı, 1 antisi var.
// Çarpanlar: js/core/config.js -> ANTI_DEAL / ANTI_TAKE
// ============================================================
export const ANTI = {
  elektrik: 'kalkan',
  kalkan: 'ates',
  ates: 'buz',
  buz: 'ruzgar',
  ruzgar: 'zehir',
  zehir: 'vampir',
  vampir: 'diken',
  diken: 'elektrik',
};

// Bazı eşleşmelerde karakterlerin mekaniği zaten avantaj veriyor; orada anti çarpanı
// daha hafif tutulur ki fark uçmasın. Yazılmayanlar config.js'teki ANTI_DEAL / ANTI_TAKE'i kullanır.
// Ölçmek için: node tools/eslesme-tablosu.mjs 100   (hedef: anti eşleşmeleri ~%65-75)
export const ANTI_POWER = {
  ates: { deal: 1.0, take: 1.0 },     // ateş buzu zaten mekaniğiyle eritiyor
  zehir: { deal: 1.05, take: 0.95 },  // zehir vampiri zaten kanatıyor
  kalkan: { deal: 1.05, take: 0.95 },
  ruzgar: { deal: 1.0, take: 1.0 },   // rüzgar yavaş zehirciden zaten kaçıyor
};

export const ANTI_WHY = {
  elektrik: 'Elektrik kalkanı delip geçer',
  kalkan: 'Kalkan alevi söndürür',
  ates: 'Ateş buzu eritir',
  buz: 'Buz rüzgarı dondurur',
  ruzgar: 'Rüzgar zehri dağıtır',
  zehir: 'Zehirli kan vampiri çürütür',
  vampir: 'Vampir dikenin acısını emerek iyileşir',
  diken: 'Diken elektriği toprağa verir',
};

export function counterOf(id) {
  return Object.keys(ANTI).find((k) => ANTI[k] === id);
}
