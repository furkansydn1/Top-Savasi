// ============================================================
// ASSET LİSTESİ — CraftPix PNG'leri buraya bağlanır.
// Boşken oyun kendi çizdiği efektleri kullanır. Bir satır ekleyince o efekt
// otomatik olarak sprite ile değişir; başka dosyaya dokunmak gerekmez.
//
// Biçimler:
//   kare kare:   { frames: 'assets/fx/ates/hit/{i}.png', count: 10, start: 1, fps: 24 }
//                ({i:3} yazarsan 001, 002 ... diye doldurur)
//   sprite sheet:{ sheet: 'assets/fx/ates/hit.png', cols: 5, rows: 2, count: 10, fps: 24 }
//   tek resim:   { image: 'assets/arena/floor.png' }
// İsteğe bağlı: loop: true/false, scale: 1.2, blend: 'lighter',
//   anchor: [x, y] -> verilen noktanın resmin neresine denk geleceği (0-1; varsayılan orta [0.5, 0.5])
//   tile: 0.7 -> zemin döşeme ölçeği (sadece arena.floor)
//
// KULLANILAN ANAHTARLAR (kod bunları arıyor):
//   elektrik.hit   kalkan.bubble(loop) kalkan.break   ates.hit   ates.aura(loop)
//   buz.hit        ruzgar.dodge        zehir.hit      zehir.aura(loop)
//   vampir.heal    vampir.bite         diken.spike
//   yanma.flame(loop)  donma.block(loop)  donma.hit
//   death.explosion    arena.floor (tek resim, döşenir)
//   ball.<karakter>    top gövdesi (örn. ball.ates) — yoksa kodla çizilen parlak top
//   elektrik.charged(loop) ates.overheatAura(loop)  topun arkasındaki aura
// Kaynak PNG'ler: CraftPix paketleri (kırpılıp küçültüldü, her animasyon tek sprite sheet).
// ============================================================
export const ASSETS = {
  'elektrik.hit': { sheet: 'assets/fx/elektrik-hit.png', cols: 8, rows: 2, count: 12, fps: 24, loop: false, anchor: [0.5, 0.88] }, // Wind & Lightning / Lightning Strike
  'elektrik.charged': { sheet: 'assets/fx/elektrik-charged.png', cols: 8, rows: 2, count: 12, fps: 14, loop: true, anchor: [0.498, 0.431] }, // Magic Shield / Lightning Shield
  'kalkan.block': { sheet: 'assets/fx/kalkan-block.png', cols: 7, rows: 1, count: 7, fps: 24, loop: false, anchor: [0.5, 0.7] }, // Explosion Vector / 10
  'ates.hit': { sheet: 'assets/fx/ates-hit.png', cols: 9, rows: 1, count: 9, fps: 24, loop: false, anchor: [0.497, 0.5] }, // Explosion Vector / 9
  'ates.aura': { sheet: 'assets/fx/ates-aura.png', cols: 7, rows: 1, count: 7, fps: 12, loop: true, anchor: [0.5, 0.88] }, // Cartoon Fire Flame / 10
  'ates.overheat': { sheet: 'assets/fx/ates-overheat.png', cols: 6, rows: 2, count: 12, fps: 20, loop: false, anchor: [0.481, 0.48] }, // Fire & Earth / Fire Explosion
  'ates.overheatAura': { sheet: 'assets/fx/ates-overheatAura.png', cols: 8, rows: 1, count: 8, fps: 12, loop: true, anchor: [0.502, 0.449] }, // Magic Shield / Fire Shield
  'yanma.flame': { sheet: 'assets/fx/yanma-flame.png', cols: 8, rows: 1, count: 8, fps: 12, loop: true, anchor: [0.5, 0.88] }, // Cartoon Fire Flame / 6
  'buz.hit': { sheet: 'assets/fx/buz-hit.png', cols: 7, rows: 1, count: 7, fps: 20, loop: false, anchor: [0.5, 0.55] }, // Spell Effects Top Down / Waterball (sıçrama kareleri)
  'donma.hit': { sheet: 'assets/fx/donma-hit.png', cols: 9, rows: 1, count: 9, fps: 24, loop: false, anchor: [0.497, 0.5] }, // Explosion Vector / 5
  'donma.block': { sheet: 'assets/fx/donma-block.png', cols: 8, rows: 1, count: 8, fps: 10, loop: true, anchor: [0.501, 0.447] }, // Magic Shield / Water Shield
  'ruzgar.dodge': { sheet: 'assets/fx/ruzgar-dodge.png', cols: 9, rows: 1, count: 9, fps: 26, loop: false, anchor: [0.5, 0.6] }, // Explosion Vector / 4
  'zehir.hit': { sheet: 'assets/fx/zehir-hit.png', cols: 9, rows: 1, count: 9, fps: 24, loop: false, anchor: [0.52, 0.649] }, // Explosion Vector / 7
  'zehir.aura': { sheet: 'assets/fx/zehir-aura.png', cols: 6, rows: 1, count: 6, fps: 10, loop: true, anchor: [0.5, 0.88] }, // Cartoon Fire Flame / 7 (yeşil alev)
  'vampir.heal': { sheet: 'assets/fx/vampir-heal.png', cols: 11, rows: 2, count: 12, fps: 18, loop: false, anchor: [0.5, 0.8] }, // Magic Buff / Life Recovery (kırmızıya boyandı)
  'diken.spike': { sheet: 'assets/fx/diken-spike.png', cols: 8, rows: 2, count: 12, fps: 26, loop: false, anchor: [0.5, 0.78] }, // Fire & Earth / Earth Spike
  'death.explosion': { sheet: 'assets/fx/death-explosion.png', cols: 8, rows: 1, count: 8, fps: 18, loop: false, anchor: [0.498, 0.5] }, // Explosion Vector / 3
  'arena.floor': { image: 'assets/arena/floor.png', tile: 0.7 }, // Battle Location / Ground_Tile_01_B
};
