// SIRALAMA SEKMESİ — podyum + liste (puan formülü: core/config.js placementPoints)
import { S } from '../core/state.js';
import { signed } from '../core/util.js';
import { $, el } from '../ui/dom.js';
import { openProfile } from './home.js';

export function renderBoard() {
  const list = S.board.slice().sort((a, b) => b.points - a.points || b.wins - a.wins || a.games - b.games);
  $('podium').replaceChildren(...list.slice(0, 3).map((p, i) => el('div.pod.p' + (i + 1),
    el('div.medal', String(i + 1)), el('div.n', p.name), el('div.p', signed(p.points)))));
  $('rank-list').replaceChildren(...list.map((p, i) => {
    const wr = p.games ? Math.round((p.wins / p.games) * 100) : 0;
    return el('div.rrow' + (p.key === S.me?.key ? '.me' : ''), { onclick: () => openProfile(p.key) },
      el('span.i', String(i + 1)),
      el('span.n', p.name, p.bot ? el('small', ' bot') : null),
      el('span.g', p.games + ' maç · %' + wr),
      el('span.p.' + (p.points > 0 ? 'pos' : p.points < 0 ? 'neg' : 'z'), signed(p.points)));
  }));
}
