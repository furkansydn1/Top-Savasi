// ============================================================
// MOTOR TESTİ — sabit tohumlarla 8 maç oynatır, sonuçtan kısa bir kod üretir.
// İki cihaz aynı kodu gösteriyorsa ikisi de maçları birebir aynı hesaplıyor demektir.
// (Profil sekmesinin en altında görünür.)
// ============================================================
import { Sim } from './sim.js';
import { ORDER } from '../characters/index.js';

export function engineCode() {
  let h = 2166136261;
  const mix = (str) => { for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } };
  for (let s = 0; s < 8; s++) {
    const n = 2 + (s % 5);
    const entries = Array.from({ length: n }, (_, i) => ({ key: 'k' + i, name: 'k' + i, char: ORDER[(s * 3 + i) % ORDER.length] }));
    const sim = new Sim(1000 + s * 7919, entries);
    sim.runToEnd();
    for (const b of sim.balls) mix(String(b.x) + String(b.y) + String(b.hp) + String(b.deathT));
    mix(String(sim.t));
  }
  return (h >>> 0).toString(16).toUpperCase().padStart(8, '0');
}
