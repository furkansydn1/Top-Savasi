// ============================================================
// Hakem: odaların ne zaman başlayacağına / biteceğine karar verir.
// Uygulamayı açık tutan HERHANGİ bir oyuncu bu kararları verebilir;
// arka uçtaki "transaction" sayesinde iş tek sefer yapılır.
// ============================================================
import { CFG, placementPoints } from '../core/config.js';
import { ORDER } from '../characters/index.js';
import { Sim, entriesFromRoom } from './sim.js';
import { randomSeed } from '../core/rng.js';

export const playerKeys = (room) => Object.keys(room.players || {});
export const allPicked = (room) => playerKeys(room).every((k) => room.players[k].char);

/**
 * Maç başlarken karakterleri dağıtır. Aynı maçta iki kişi aynı karakteri alamaz
 * (ayna maçı berabereye döner). Kural:
 *  1) Ana seçimi tek kişiye ait olan onu alır.
 *  2) Aynı ana seçimi yapanlar arasında kura çekilir; kazanan onu alır.
 *  3) Kaybedenler yedek seçimini alır (boşsa); o da doluysa boş karakterlerden rastgele biri.
 *  4) Hiç seçim yapmayana boş karakterlerden rastgele biri.
 * swapped: kurayı kaybedip başka karakter alanlar { key: 'alt' | 'random' }
 */
export function assignChars(room, rand = Math.random) {
  const keys = playerKeys(room).sort();
  const chars = {}, swapped = {};
  const taken = new Set();
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const want = {};
  for (const k of keys) { const c = room.players[k].char; if (c) (want[c] ||= []).push(k); }
  const losers = [];
  for (const [c, ks] of Object.entries(want)) {
    const order = shuffle(ks.slice());
    chars[order[0]] = c; taken.add(c);
    losers.push(...order.slice(1));
  }
  for (const k of shuffle(losers)) {
    const alt = room.players[k].alt;
    if (alt && !taken.has(alt)) { chars[k] = alt; swapped[k] = 'alt'; }
    else { swapped[k] = 'random'; continue; }
    taken.add(chars[k]);
  }
  for (const k of keys) {
    if (chars[k]) continue;
    const free = ORDER.filter((c) => !taken.has(c));
    chars[k] = free[Math.floor(rand() * free.length)];
    taken.add(chars[k]);
  }
  return { chars, swapped };
}

export function buildStart(room, now) {
  const { chars, swapped } = assignChars(room);
  return {
    status: 'live',
    seed: randomSeed(),
    matchStart: now + CFG.COUNTDOWN_MS,
    chars,
    swapped,
  };
}

const resultCache = new Map();
export function simulateRoom(room) {
  const id = room.id + ':' + room.seed;
  if (resultCache.has(id)) return resultCache.get(id);
  const sim = new Sim(room.seed, entriesFromRoom(room));
  const res = sim.runToEnd();
  const n = res.ranking.length;
  res.deltas = Object.fromEntries(res.ranking.map((k, i) => [k, placementPoints(i + 1, n)]));
  resultCache.set(id, res);
  return res;
}

/** her saniye çağrılır */
let lastClean = 0;
export function referee(rooms, backend) {
  const now = backend.now();
  if (now - lastClean > 60000 && backend.cleanup) { lastClean = now; backend.cleanup(rooms); }
  for (const r of rooms) {
    if (r.status === 'lobby') {
      const n = playerKeys(r).length;
      const full = n >= r.max && allPicked(r);
      if (full || (now >= r.startAt && n >= CFG.MIN_PLAYERS)) {
        backend.tryStart(r.id, (cur) => buildStart(cur, backend.now()));
      } else if (now >= r.startAt + 1500 && n < CFG.MIN_PLAYERS) {
        backend.tryCancel(r.id);
      }
    } else if (r.status === 'live' && r.seed !== undefined) {
      const res = simulateRoom(r);
      if (now >= r.matchStart + res.duration * 1000 + 2500) {
        backend.tryFinish(r.id, res);
      }
    }
  }
}
