// ODA (LOBİ) EKRANI — oyuncular, gizli karakter seçimi, geri sayım, başlat/çık
import { S } from '../core/state.js';
import { CFG } from '../core/config.js';
import { fmtClock, fmtTime, sizeLabel } from '../core/util.js';
import { CHARS, ORDER, ANTI, counterOf } from '../characters/index.js';
import { $, el, ballEl, qBall, toast } from '../ui/dom.js';
import { register, go } from '../ui/nav.js';
import { playerKeys, allPicked, buildStart } from '../game/referee.js';
import { join } from './home.js';

let roomId = null, room = null, unsub = null;
let pick = { char: '', alt: '' }, slot = 'char'; // yerel seçim (sunucu cevabı gelmeden de görünsün)

export const currentRoom = () => room;

function render(r) {
  const keys = playerKeys(r);
  const mine = r.players?.[S.me.key];
  $('room-title').textContent = r.name;
  $('room-size').textContent = sizeLabel(r.max);
  renderClock(r);

  const slots = keys.sort((a, b) => r.players[a].joinedAt - r.players[b].joinedAt).map((k) => {
    const p = r.players[k];
    const isMe = k === S.me.key;
    const ball = isMe && p.char ? ballEl(p.char) : qBall(p.char ? '✓' : '?');
    const kick = r.status === 'lobby' && r.host === S.me.key && !isMe
      ? el('button.kick', { type: 'button', title: 'Odadan at', onclick: () => S.be.kick(r.id, k).catch((e) => toast(e.message)) }, '×') : null;
    return el('div.slot', ball, el('div', el('div.nm', p.name + (isMe ? ' (sen)' : '')),
      el('small' + (p.char ? '.ok' : ''), (k === r.host ? 'Kurucu · ' : '') + (p.char ? 'Seçti' : 'Seçiyor…'))), kick);
  });
  for (let i = keys.length; i < r.max; i++) slots.push(el('div.slot.open', qBall('+'), el('span', 'Boş yer')));
  $('slots').replaceChildren(...slots);

  const canPick = r.status === 'lobby' && !!mine;
  $('pick-area').hidden = !canPick;
  if (canPick) {
    pick.char = mine.char || pick.char;
    pick.alt = mine.alt || pick.alt;
    renderPicker(r);
  }

  const acts = [];
  if (r.status === 'lobby') {
    if (!mine && keys.length < r.max) acts.push(el('button.btn.btn-big', { type: 'button', onclick: () => join(r.id) }, 'Katıl'));
    if (!mine) acts.push(el('p.hint', 'Maç başlayınca bu ekrandan canlı izleyebilirsin.'));
    if (mine && r.host === S.me.key && keys.length >= CFG.MIN_PLAYERS) {
      acts.push(el('button.btn.btn-gold', { type: 'button', onclick: () => S.be.tryStart(r.id, (c) => buildStart(c, S.be.now())) },
        allPicked(r) ? 'Hemen başlat' : 'Hemen başlat (seçmeyene rastgele)'));
    }
    acts.push(el('button.btn.btn-ghost', { type: 'button', onclick: () => copyInvite(r) }, 'Davet linkini kopyala'));
    if (mine) acts.push(el('button.btn.btn-ghost', { type: 'button', onclick: async () => { await S.be.leaveRoom(r.id); pick = { char: '', alt: '' }; go('home'); } }, 'Odadan çık'));
    if (r.host === S.me.key) acts.push(el('button.btn.btn-danger', { type: 'button', onclick: () => confirmCancel(r) }, 'Odayı iptal et'));
  } else if (r.status === 'done') {
    acts.push(el('button.btn', { type: 'button', onclick: () => go('match', r, true) }, 'Maçı tekrar izle'));
  } else if (r.status === 'cancelled') {
    acts.push(el('button.btn', { type: 'button', onclick: () => go('home') }, 'Arenaya dön'));
  }
  $('room-actions').replaceChildren(...acts);
}

// Ana seçim + yedek: aynı karakteri iki kişi seçerse kura çekilir, kaybeden yedeğini alır
function renderPicker(r) {
  $('pick-mode').replaceChildren(
    el('button.chip' + (slot === 'char' ? '.on' : ''), { type: 'button', onclick: () => { slot = 'char'; renderPicker(r); } }, '1. Ana seçim', pick.char ? ballEl(pick.char, 's') : null),
    el('button.chip' + (slot === 'alt' ? '.on' : ''), { type: 'button', onclick: () => { slot = 'alt'; renderPicker(r); } }, '2. Yedek', pick.alt ? ballEl(pick.alt, 's') : null));
  $('pick-grid').replaceChildren(...ORDER.map((id) => {
    const cls = id === pick.char ? '.on' : id === pick.alt ? '.alt' : '';
    return el('button.pick' + cls, { type: 'button', onclick: () => choose(r, id) },
      ballEl(id), CHARS[id].name,
      id === pick.char ? el('span.badge', '1') : id === pick.alt ? el('span.badge.b2', '2') : null);
  }));
  renderPickInfo(slot === 'alt' ? pick.alt || pick.char : pick.char);
}

function choose(r, id) {
  if (slot === 'char') {
    pick.char = id;
    S.be.pickChar(r.id, id, 'char');
    if (pick.alt === id) { pick.alt = ''; S.be.pickChar(r.id, '', 'alt'); }
    if (!pick.alt) slot = 'alt'; // ana seçimden sonra yedeğe geç
  } else {
    if (id === pick.char) { toast('Yedek, ana seçimle aynı olamaz'); return; }
    pick.alt = id;
    S.be.pickChar(r.id, id, 'alt');
  }
  renderPicker(r);
}

function renderPickInfo(id) {
  const box = $('pick-info');
  if (!id) { box.replaceChildren(el('span.hint', 'Önce ana seçimini yap, sonra bir yedek seç. Seçmezsen maç başında rastgele biri düşer.')); return; }
  const c = CHARS[id];
  box.replaceChildren(el('b', c.name), ' — ', c.desc(c.p),
    el('div.pm', el('span.plus', '+ ' + txt(c.plus, c)), el('span.minus', '− ' + txt(c.minus, c))),
    el('div.rel', el('span', 'Ezdiği: ' + CHARS[ANTI[id]].name), el('span', 'Antisi: ' + CHARS[counterOf(id)].name)));
}

// davet linki: ...#oda-<id>  (login.js girişten sonra bu linki yakalar)
async function copyInvite(r) {
  const url = location.origin + location.pathname + '#oda-' + r.id;
  try { await navigator.clipboard.writeText(url); toast('Davet linki kopyalandı, gruba yapıştır'); }
  catch { toast(url); }
}

let cancelArm = 0;
function confirmCancel(r) {
  if (Date.now() - cancelArm > 3000) { cancelArm = Date.now(); toast('İptal etmek için tekrar dokun'); return; }
  S.be.cancelRoom(r.id).then(() => { toast('Oda iptal edildi'); go('home'); }).catch((e) => toast(e.message));
}

function renderClock(r) {
  const now = S.be.now();
  let label = '', clock = '';
  if (r.status === 'lobby') {
    const left = r.startAt - now;
    const n = playerKeys(r).length;
    if (left > 15 * 60000) { label = 'Başlama saati'; clock = fmtTime(r.startAt); }
    else if (left > 0) { label = n >= r.max ? 'Oda dolu, herkes seçince başlıyor' : 'Başlamasına'; clock = fmtClock(left); }
    else { label = n < CFG.MIN_PLAYERS ? 'Yeterli oyuncu yok' : 'Başlıyor'; clock = '0:00'; }
  } else if (r.status === 'cancelled') { label = 'Oda iptal oldu'; clock = '—'; }
  else if (r.status === 'done') { label = 'Maç bitti'; clock = '✓'; }
  $('room-when').textContent = label;
  $('room-clock').textContent = clock;
}

register('room', {
  enter(id) {
    roomId = id; room = null; pick = { char: '', alt: '' }; slot = 'char';
    const u = S.be.onRoom(id, (r) => {
      if (roomId !== id) return;
      room = r;
      if (!r) { toast('Oda bulunamadı'); go('home'); return; }
      if (r.kicked?.[S.me.key]) { toast('Kurucu seni odadan attı'); go('home'); return; }
      if (r.status === 'live') { S.autoOpened.add(r.id); go('match', r); return; }
      render(r);
    });
    // abone olurken ekrandan çıkıldıysa (ör. maç hemen başladı) aboneliği bırak
    if (roomId === id) unsub = u; else u();
  },
  leave() { if (unsub) unsub(); unsub = null; roomId = null; room = null; },
  tick() { if (room) renderClock(room); },
});

function txt(x, c) { return typeof x === 'function' ? x(c.p) : x; }
