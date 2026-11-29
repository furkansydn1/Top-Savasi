// MAÇ SONUCU PENCERESİ — sıralama, karakterler, hasar, puan
import { S } from '../core/state.js';
import { placementPoints } from '../core/config.js';
import { signed } from '../core/util.js';
import { CHARS } from '../characters/index.js';
import { $, el, ballEl } from '../ui/dom.js';

export function hideResults() { $('results').hidden = true; }

export function showResults(sim) {
  const res = sim.result();
  const n = res.ranking.length;
  const meRank = res.ranking.indexOf(S.me.key);
  const names = Object.fromEntries(sim.balls.map((b) => [b.key, b.name]));
  $('res-title').textContent = meRank === 0 ? 'Kazandın!' : meRank > 0 ? meRank + 1 + '. oldun' : names[res.ranking[0]] + ' kazandı';
  $('res-list').replaceChildren(...res.ranking.map((k, i) => {
    const st = res.stats[k];
    const d = placementPoints(i + 1, n);
    return el('li' + (k === S.me.key ? '.me' : ''),
      el('span.rk', String(i + 1)),
      ballEl(st.char),
      el('span.nm', names[k], el('small', CHARS[st.char].name + ' · ' + st.dealt + ' hasar · ' + st.kills + ' eleme')),
      el('span.d.' + (d > 0 ? 'pos' : d < 0 ? 'neg' : 'z'), signed(d)));
  }));
  $('results').hidden = false;
}
