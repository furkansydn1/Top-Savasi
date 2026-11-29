// ODA KUR PENCERESİ — kişi sayısı + başlama zamanı
import { S } from '../core/state.js';
import { genitive } from '../core/util.js';
import { $, el, toast } from '../ui/dom.js';
import { go } from '../ui/nav.js';
import { myLobby } from './home.js';

const WHEN = [['30 sn', 30], ['1 dk', 60], ['2 dk', 120], ['5 dk', 300], ['Saat seç', 'clock']];
let cSize = 2, cWhen = 60;

function chipRow(id, items, cur, onPick) {
  $(id).replaceChildren(...items.map(([lbl, v]) => el('button.chip' + (v === cur ? '.on' : ''), { type: 'button', onclick: () => onPick(v) }, lbl)));
}

function render() {
  chipRow('c-size', [2, 3, 4, 5, 6].map((n) => [n === 2 ? '1v1' : n + ' kişi', n]), cSize, (v) => { cSize = v; render(); });
  chipRow('c-when', WHEN, cWhen, (v) => { cWhen = v; render(); });
  $('c-time').hidden = cWhen !== 'clock';
}

$('btn-create').addEventListener('click', () => {
  const other = myLobby();
  if (other) { toast('Zaten "' + other.name + '" odasındasın'); return; }
  $('c-name').value = genitive(S.me.name) + ' odası';
  const d = new Date(S.be.now() + 10 * 60000);
  $('c-time').value = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  render();
  $('modal-create').hidden = false;
});

$('modal-create').addEventListener('click', (e) => {
  if (e.target.id === 'modal-create' || e.target.hasAttribute('data-close')) $('modal-create').hidden = true;
});

$('create-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const now = S.be.now();
  let startAt;
  if (cWhen === 'clock') {
    const [h, m] = ($('c-time').value || '').split(':').map(Number);
    if (Number.isNaN(h)) { toast('Saat seç'); return; }
    const d = new Date(now); d.setHours(h, m, 0, 0);
    startAt = d.getTime();
    if (startAt < now + 15000) startAt += 86400000;
  } else startAt = now + cWhen * 1000;
  try {
    const id = await S.be.createRoom({ name: $('c-name').value.trim().slice(0, 24) || 'Oda', max: cSize, startAt });
    $('modal-create').hidden = true;
    go('room', id);
  } catch (ex) { toast(ex.message || 'Oda açılamadı'); }
});
