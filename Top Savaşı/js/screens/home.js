// ANA EKRAN — sekmeler, üst bar, oda listeleri (açık / canlı / biten)
import { S } from '../core/state.js';
import { store, fmtClock, fmtTime, signed, sizeLabel } from '../core/util.js';
import { $, el, ballEl, toast } from '../ui/dom.js';
import { register, go, current } from '../ui/nav.js';
import { playerKeys } from '../game/referee.js';
import { renderBoard } from './rank.js';
import { renderChars } from './chars.js';
import { showProfile, renderProfile } from './profile.js';

let started = false;

export function myLobby() {
  return S.rooms.find((r) => r.status === 'lobby' && r.players?.[S.me.key]);
}

export async function join(id) {
  const other = myLobby();
  if (other && other.id !== id) { toast('Önce "' + other.name + '" odasından çık'); return; }
  try { await S.be.joinRoom(id); go('room', id); } catch (e) { toast(e.message); }
}

function onRooms(list) {
  S.rooms = list;
  // benim olduğum oda başladıysa direkt maça geç
  for (const r of list) {
    if (r.status === 'live' && r.players?.[S.me.key] && !S.autoOpened.has(r.id) && current() !== 'match') {
      S.autoOpened.add(r.id);
      if (S.be.now() < r.matchStart + 20000) { go('match', r); return; }
    }
  }
  if (current() === 'home') renderRooms();
}

function renderMe() {
  const p = S.board.find((x) => x.key === S.me?.key);
  $('me-chip').replaceChildren(el('span', S.me?.name || ''), el('b', p ? signed(p.points) : '0'));
}

export function renderRooms() {
  const now = S.be.now();
  const open = S.rooms.filter((r) => r.status === 'lobby').sort((a, b) => a.startAt - b.startAt);
  const live = S.rooms.filter((r) => r.status === 'live');
  const done = S.rooms.filter((r) => r.status === 'done').sort((a, b) => b.matchStart - a.matchStart).slice(0, 6);
  fill('list-open', open.map((r) => roomCard(r, now)), 'Şu an açık oda yok. İlk odayı sen kur.');
  fill('list-live', live.map((r) => roomCard(r, now)), 'Canlı maç yok.');
  fill('list-done', done.map((r) => roomCard(r, now)), 'Henüz biten maç yok.');
}

function fill(id, nodes, emptyText) {
  $(id).replaceChildren(...(nodes.length ? nodes : [el('div.empty', emptyText)]));
}

function roomCard(r, now) {
  const keys = playerKeys(r);
  const mine = !!r.players?.[S.me.key];
  const dots = el('span.dots', ...Array.from({ length: r.max }, (_, i) => el('i' + (i < keys.length ? '.f' : ''))));
  const meta = el('div.meta', el('span.tag', sizeLabel(r.max)), dots, el('span', keys.length + '/' + r.max));
  let act;
  if (r.status === 'lobby') {
    const left = r.startAt - now;
    meta.append(el('span', left > 15 * 60000 ? 'Başlar: ' + fmtTime(r.startAt) : 'Başlamasına ' + fmtClock(left)));
    if (mine) act = el('button.btn.btn-gold', { type: 'button', onclick: () => go('room', r.id) }, 'Gir');
    else if (keys.length >= r.max) act = el('button.btn.btn-ghost', { type: 'button', onclick: () => go('room', r.id) }, 'Bak');
    else act = el('button.btn', { type: 'button', onclick: () => join(r.id) }, 'Katıl');
  } else if (r.status === 'live') {
    meta.append(el('span', 'Canlı · ' + fmtClock(now - r.matchStart)));
    act = el('button.btn', { type: 'button', onclick: () => go('match', r) }, 'İzle');
  } else {
    const w = r.result?.ranking?.[0];
    if (w) meta.append(el('span.win', ballEl(r.chars?.[w], 's'), (r.players?.[w]?.name || w) + ' kazandı'));
    act = el('button.btn.btn-ghost', { type: 'button', onclick: () => go('match', r, true) }, 'Tekrar');
  }
  return el('div.room' + (mine ? '.mine' : ''), el('h3', r.name), meta, el('div.act', act));
}

function renderTab() {
  for (const x of document.querySelectorAll('.tabbar button')) x.classList.toggle('on', x.dataset.tab === S.tab);
  for (const t of document.querySelectorAll('.tab')) t.hidden = t.id !== 'tab-' + S.tab;
  if (S.tab === 'arena') renderRooms();
  if (S.tab === 'rank') renderBoard();
  if (S.tab === 'profile') showProfile(S.profileKey || S.me.key);
  S.profileKey = null;
}

/** sıralamadaki bir satıra dokununca o oyuncunun profili açılır */
export function openProfile(key) { S.profileKey = key; S.tab = 'profile'; renderTab(); }

for (const b of document.querySelectorAll('.tabbar button')) {
  b.addEventListener('click', () => { S.tab = b.dataset.tab; renderTab(); });
}

$('me-chip').addEventListener('click', () => {
  const chip = $('me-chip');
  if (chip.dataset.arm) { store.del('ts_session'); location.reload(); return; }
  chip.dataset.arm = '1';
  toast('Çıkış yapmak için tekrar dokun');
  setTimeout(() => { delete chip.dataset.arm; }, 3000);
});

register('home', {
  enter() {
    if (!started) {
      started = true;
      S.be.onRooms(onRooms);
      S.be.onLeaderboard((b) => { S.board = b; renderBoard(); renderMe(); if (S.tab === 'profile') renderProfile(); });
      renderChars();
    }
    renderTab();
    renderMe();
  },
  tick() { if (S.tab === 'arena') renderRooms(); },
});
