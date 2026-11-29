// PROFİL SEKMESİ — oyuncunun puanı, karakter istatistikleri, son maçları, motor testi
import { S } from '../core/state.js';
import { signed } from '../core/util.js';
import { CHARS, ORDER } from '../characters/index.js';
import { $, el, ballEl } from '../ui/dom.js';
import { engineCode } from '../game/selftest.js';

let viewKey = null, unsub = null, hist = [];

/** sıralamadan biri seçilince onun profilini gösterir */
export function showProfile(key) {
  viewKey = key || S.me.key;
  if (unsub) unsub();
  hist = [];
  unsub = S.be.onHistory(viewKey, (h) => { hist = h; renderProfile(); });
  renderProfile();
}

export function renderProfile() {
  if (!viewKey) viewKey = S.me?.key;
  const p = S.board.find((x) => x.key === viewKey) || { name: viewKey, points: 0, games: 0, wins: 0 };
  const sorted = S.board.slice().sort((a, b) => b.points - a.points || b.wins - a.wins);
  const rank = sorted.findIndex((x) => x.key === viewKey) + 1;
  const wr = p.games ? Math.round((p.wins / p.games) * 100) : 0;
  const top3 = hist.filter((h) => h.rank <= 3 && h.n >= 3).length;

  const head = el('div.prof-head',
    el('div', el('h2', p.name, viewKey === S.me.key ? el('small', ' (sen)') : null),
      el('div.prof-sub', rank ? rank + '. sırada' : 'Sırasız')),
    el('div.prof-pts.' + (p.points > 0 ? 'pos' : p.points < 0 ? 'neg' : 'z'), signed(p.points)));
  const stats = el('div.prof-stats',
    stat('Maç', p.games), stat('Galibiyet', p.wins), stat('Kazanma', '%' + wr), stat('İlk 3', top3));

  // karakter bazında
  const by = {};
  for (const h of hist) {
    const c = (by[h.char] ||= { g: 0, w: 0, pts: 0, rk: 0 });
    c.g++; c.w += h.rank === 1 ? 1 : 0; c.pts += h.delta; c.rk += h.rank;
  }
  const charRows = ORDER.filter((id) => by[id]).sort((a, b) => by[b].g - by[a].g).map((id) => {
    const c = by[id];
    return el('div.prow', ballEl(id, 's'), el('span.n', CHARS[id].name),
      el('span.g', c.g + ' maç · %' + Math.round((c.w / c.g) * 100)),
      el('span.p.' + (c.pts > 0 ? 'pos' : c.pts < 0 ? 'neg' : 'z'), signed(c.pts)));
  });

  const last = hist.slice(0, 15).map((h) => el('div.prow', ballEl(h.char, 's'),
    el('span.n', h.room, el('small', ' ' + h.rank + '/' + h.n + ' · ' + new Date(h.t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }))),
    el('span.g', h.dealt + ' hasar'),
    el('span.p.' + (h.delta > 0 ? 'pos' : h.delta < 0 ? 'neg' : 'z'), signed(h.delta))));

  $('profile').replaceChildren(...[
    viewKey !== S.me.key ? el('button.btn.btn-ghost.back-me', { type: 'button', onclick: () => showProfile(S.me.key) }, '‹ Kendi profilim') : null,
    head, stats,
    el('h2.sec', 'Karakterlerle'),
    charRows.length ? el('div.plist', charRows) : el('div.empty', 'Henüz maç yok.'),
    el('h2.sec', 'Son maçlar'),
    last.length ? el('div.plist', last) : el('div.empty', 'Henüz maç yok.'),
    el('p.engine', 'Motor kodu: ', el('b', engineCode()),
      el('br'), 'Arkadaşınla aynı kodu görüyorsan telefonlarınız maçları birebir aynı hesaplıyor.'),
  ].filter(Boolean));
}

function stat(label, v) { return el('div.stat', el('b', String(v)), el('span', label)); }
