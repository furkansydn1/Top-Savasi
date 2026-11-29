// ============================================================
// GENEL AYARLAR — maç kuralları, fizik, puan.
// Karakter sayıları burada DEĞİL: js/characters/<karakter>.js
// ============================================================

export const CFG = {
  // Arena
  ARENA: 1000,            // dünya birimi (kare)
  RADIUS: 40,             // top yarıçapı
  ARENA_SCALE_2P: 0.6,    // 1v1'de arena boyutu oranı
  ARENA_SCALE_STEP: 0.1,  // her ek oyuncu için +

  // Simülasyon
  DT: 1 / 60,             // sabit adım (deterministik)
  HIT_COOLDOWN: 0.35,     // aynı ikili tekrar vurmadan önce bekleme (sn)
  DOT_TICK: 0.5,          // zehir/yanma tik aralığı (sn)

  // Hasar / şans
  DMG_SCALE: 1.7,         // genel hasar çarpanı (maç süresini ayarlar)
  DMG_VAR: 0.2,           // her vuruş ±%20 oynar
  CRIT_CHANCE: 0.15,
  CRIT_MULT: 1.8,

  // Anti
  ANTI_DEAL: 1.15,        // antisine verdiği hasar çarpanı
  ANTI_TAKE: 0.9,         // antisinden aldığı hasar çarpanı

  // Maçın uzamaması için
  SHRINK_START: 35,
  SHRINK_END: 70,
  SHRINK_MIN: 0.45,
  RAGE_START: 60,
  RAGE_PER_SEC: 0.04,
  MAX_TIME: 110,

  // Oda
  MIN_PLAYERS: 2,
  MAX_PLAYERS: 6,
  COUNTDOWN_MS: 4000,
};

// ------------------------------------------------------------
// FİZİK — js/game/physics.js kullanır
// ------------------------------------------------------------
export const PHYS = {
  SUBSTEPS: 2,            // adım başına çarpışma alt adımı (içinden geçmeyi önler)
  BASE_SPEED: 280,        // topların "seyir" hızı (birim/sn) — karakter speed ile çarpılır
  ACCEL: 420,             // seyir hızının altındaysa itme ivmesi
  DRAG: 1.4,              // seyir hızının üstündeyse yavaşlama katsayısı (1/sn)
  SLIDE_FRICTION: 0.7,    // donmuş/çarpılmış top kayarken sürtünme (1/sn)
  RESTITUTION: 0.94,      // top-top esneklik (1 = kayıpsız)
  WALL_RESTITUTION: 0.86, // duvar esnekliği
  FRICTION: 0.22,         // temas sürtünmesi -> dönme (spin) üretir
  WALL_FRICTION: 0.18,
  WALL_ROUGHNESS: 0.35,   // duvar pürüzü: sekmede yön sapması (0 = kusursuz ayna)
  SPIN_DAMP: 0.5,         // dönmenin sönümü (1/sn)
  MIN_IMPACT: 30,         // bundan yavaş temas hasar vermez
  IMPACT_REF: 380,        // bu çarpışma hızında hasar x1
  IMPACT_MIN: 0.6,        // çok hafif sürtünmede hasar çarpanı
  IMPACT_MAX: 1.6,        // kafa kafaya sert çarpışmada hasar çarpanı
};

// Sıralama puanı: n kişilik maçta r. olan (1 = birinci)
// 1v1: +1 / -1   •   6 kişi: +5 +3 +1 -1 -3 -5   •   toplam hep 0
export function placementPoints(rank, n) {
  return n + 1 - 2 * rank;
}
