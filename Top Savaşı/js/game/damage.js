// ============================================================
// HASAR HESABI — her türlü hasar buradan geçer
// kind: hit (çarpışma) | chain (sıçrama) | dot (zehir/yanma) | reflect (diken)
// Sıra: kaçınma -> şans (±, kritik) -> karakter çarpanları -> anti -> durum çarpanı -> öfke -> kalkan -> can
// Karakter kancaları (sadece 'hit' için):
//   src.ch.hitMul(sim, src, tgt)          -> vuranın gücü (şarj, ısı, diken...)
//   tgt.ch.hurtMul(sim, tgt, src, ex)     -> vurulanın savunması (kalkan yönü, diken...)
//   tgt.ch.dodgeChance(sim, tgt)          -> kaçma şansı (yoksa p.dodge)
// ============================================================
import { CFG } from '../core/config.js';
import { ANTI, ANTI_POWER } from '../characters/anti.js';

export function deal(sim, src, tgt, base, kind, ex = {}) {
  if (!tgt.alive) return 0;
  let amt = base * CFG.DMG_SCALE;
  let crit = false;

  if (kind === 'hit') {
    const dodge = tgt.ch.dodgeChance ? tgt.ch.dodgeChance(sim, tgt) : (tgt.ch.p.dodge || 0);
    if (dodge && sim.rng() < dodge) {
      sim.emit({ type: 'dodge', tgt: tgt.i, src: src.i, x: tgt.x, y: tgt.y });
      return 0;
    }
    amt *= 1 + (sim.rng() * 2 - 1) * CFG.DMG_VAR;
    if (sim.rng() < CFG.CRIT_CHANCE) { amt *= CFG.CRIT_MULT; crit = true; }
    if (src.ch.hitMul) amt *= src.ch.hitMul(sim, src, tgt);
    if (tgt.ch.hurtMul) amt *= tgt.ch.hurtMul(sim, tgt, src, ex);
  }

  let anti = false;
  if (ANTI[src.char] === tgt.char) { amt *= ANTI_POWER[src.char]?.deal ?? CFG.ANTI_DEAL; anti = true; }
  if (ANTI[tgt.char] === src.char) amt *= ANTI_POWER[tgt.char]?.take ?? CFG.ANTI_TAKE;
  amt *= sim.dmgTakenMul(tgt);
  amt *= sim.rageMult();

  if (tgt.shield > 0) {
    const ab = Math.min(tgt.shield, amt);
    tgt.shield -= ab;
    amt -= ab;
    if (tgt.shield <= 0) sim.emit({ type: 'shieldBreak', tgt: tgt.i, x: tgt.x, y: tgt.y });
    else sim.emit({ type: 'shieldHit', tgt: tgt.i, x: ex.x ?? tgt.x, y: ex.y ?? tgt.y });
  }
  tgt.lastHitT = sim.t;
  if (amt > 0) { tgt.hp -= amt; src.dealt += amt; }

  sim.emit({
    type: kind, src: src.i, tgt: tgt.i, amt, crit, anti, kind2: ex.kind,
    x: ex.x ?? tgt.x, y: ex.y ?? tgt.y,
  });
  if (tgt.hp <= 0) sim.kill(tgt, src);
  return amt;
}
