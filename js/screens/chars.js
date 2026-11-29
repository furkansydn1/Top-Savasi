// KARAKTERLER SEKMESİ — anti zinciri + karakter kartları (veriler: js/characters/)
import { CHARS, ORDER, ANTI, ANTI_WHY, counterOf } from '../characters/index.js';
import { $, el, ballEl } from '../ui/dom.js';

export function renderChars() {
  const cyc = [];
  ORDER.forEach((id) => { cyc.push(ballEl(id)); cyc.push(el('span.arr', '›')); });
  cyc.push(ballEl(ORDER[0]));
  $('cycle').replaceChildren(...cyc);

  const maxHp = 110, maxDmg = 10, maxSp = 1.5, maxM = 1.5;
  $('char-cards').replaceChildren(...ORDER.map((id) => {
    const c = CHARS[id];
    const bar = (lbl, v, m) => el('div.bar', el('span', lbl), el('i', el('b', { style: `width:${Math.round((v / m) * 100)}%` })));
    const card = el('div.ccard',
      ballEl(id, 'l'),
      el('div', el('h3', c.name), el('div.stats',
        bar('Can', c.hp, maxHp), bar('Hasar', c.dmg, maxDmg), bar('Hız', c.speed, maxSp), bar('Ağırlık', c.mass, maxM))),
      el('p', c.desc(c.p)),
      el('div.pm', el('span.plus', '+ ' + txt(c.plus, c)), el('span.minus', '− ' + txt(c.minus, c))),
      el('div.rel',
        el('span', 'Ezdiği: ', ballEl(ANTI[id], 's'), CHARS[ANTI[id]].name),
        el('span', 'Antisi: ', ballEl(counterOf(id), 's'), CHARS[counterOf(id)].name)),
      el('p', ANTI_WHY[id] + '.'));
    card.style.setProperty('--c', c.color);
    return card;
  }));
}

function txt(x, c) { return typeof x === 'function' ? x(c.p) : x; }
