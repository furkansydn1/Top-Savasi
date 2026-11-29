// DOM yardımcıları: el(), karakter topu ikonu, bildirim (toast)
import { CHARS } from '../characters/index.js';

export const $ = (id) => document.getElementById(id);

/** el('div.kart', {onclick}, 'yazı', child...) — metin hep textContent ile girer */
export function el(spec, props, ...kids) {
  const [tag, ...cls] = spec.split('.');
  const n = document.createElement(tag || 'div');
  if (cls.length) n.className = cls.join(' ');
  if (props && (typeof props !== 'object' || props instanceof Node || Array.isArray(props))) { kids.unshift(props); props = null; }
  if (props) {
    for (const [k, v] of Object.entries(props)) {
      if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else if (k === 'style') n.style.cssText = v;
      else if (v === true) n.setAttribute(k, '');
      else if (v !== false && v != null) n.setAttribute(k, v);
    }
  }
  for (const k of kids.flat()) {
    if (k == null || k === false) continue;
    n.append(k instanceof Node ? k : document.createTextNode(String(k)));
  }
  return n;
}

const SVGNS = 'http://www.w3.org/2000/svg';
/** karakter topu (size: '' | 's' | 'l') */
export function ballEl(id, size = '') {
  const b = el('span.ball' + (size ? '.' + size : ''));
  const ch = CHARS[id];
  if (!ch) { b.classList.add('q'); b.textContent = '?'; return b; }
  b.style.setProperty('--c', ch.color);
  const svg = document.createElementNS(SVGNS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(SVGNS, 'path');
  p.setAttribute('d', ch.icon.d);
  if (ch.icon.stroke) {
    p.setAttribute('fill', 'none'); p.setAttribute('stroke', 'rgba(8,20,22,.88)');
    p.setAttribute('stroke-width', '2.4'); p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round');
  } else {
    p.setAttribute('fill', 'rgba(8,20,22,.88)'); p.setAttribute('fill-rule', 'evenodd');
  }
  svg.append(p);
  b.append(svg);
  b.title = ch.name;
  return b;
}

export function qBall(txt, size = '') {
  const b = el('span.ball.q' + (size ? '.' + size : ''));
  b.textContent = txt;
  return b;
}

let toastT;
export function toast(msg) {
  const t = $('toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => { t.hidden = true; }, 2600);
}
