// EŞLEŞME TABLOSU — her karakterin her karaktere karşı 1v1 kazanma yüzdesi (satır, sütunu yener)
// Çalıştır: node tools/eslesme-tablosu.mjs 100
import { Sim } from '../js/game/sim.js';
import { ORDER, ANTI } from '../js/characters/index.js';
const N = +process.argv[2] || 100;
const W = {};
for (const a of ORDER) { W[a] = {}; for (const b of ORDER) W[a][b] = 0; }
for (let i = 0; i < ORDER.length; i++) for (let j = i + 1; j < ORDER.length; j++) {
  const a = ORDER[i], b = ORDER[j];
  let wa = 0;
  for (let s = 0; s < N; s++) {
    const sim = new Sim(s * 7919 + i * 131 + j * 17, [{ key: 'a', char: a, name: 'a' }, { key: 'b', char: b, name: 'b' }]);
    if (sim.runToEnd().ranking[0] === 'a') wa++;
  }
  W[a][b] = Math.round((wa / N) * 100); W[b][a] = 100 - W[a][b];
}
console.log('        ' + ORDER.map((k) => k.slice(0, 4).padStart(5)).join(''));
for (const a of ORDER) console.log(a.slice(0, 6).padEnd(8) + ORDER.map((b) => (a === b ? '  -- ' : (ANTI[a] === b ? '*' : ' ') + String(W[a][b]).padStart(3) + ' ')).join(''));
console.log('* = antisi (satırdaki karakter sütundakini ezer)');
