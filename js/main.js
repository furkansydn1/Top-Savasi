// ============================================================
// AÇILIŞ — arka ucu seç (Firebase / demo), ekranları yükle, saniyelik hakem
// ============================================================
import { S } from './core/state.js';
import { $, toast } from './ui/dom.js';
import { go, tickCurrent } from './ui/nav.js';
import { referee } from './game/referee.js';
import { loadSprites } from './render/sprites.js';
import { LocalBackend } from './backend/local.js';
import { FirebaseBackend } from './backend/firebase.js';
import { FIREBASE_CONFIG } from './backend/firebase-config.js';
import { tryAutoLogin } from './screens/login.js';
import { currentRoom } from './screens/room.js';
import './screens/home.js';
import './screens/create.js';
import './screens/match.js';

async function boot() {
  loadSprites();
  if (FIREBASE_CONFIG && location.hash !== '#demo') {
    try {
      S.be = new FirebaseBackend(FIREBASE_CONFIG);
      await S.be.init();
    } catch (e) {
      console.warn(e);
      S.be = null;
      toast('Sunucuya bağlanılamadı, demo modda açıldı');
    }
  }
  if (!S.be) { S.be = new LocalBackend(); await S.be.init(); }

  const demo = S.be.mode === 'demo';
  $('mode-note').textContent = demo
    ? 'Demo mod: odalar bu cihazda, rakipler bot. Firebase ayarı girilince arkadaşlarınla aynı arenada oynarsınız.'
    : 'Çevrimiçi: herkes aynı odaları ve sıralamayı görüyor.';
  $('mode-pill').textContent = demo ? 'DEMO' : 'ONLINE';
  $('mode-pill').className = 'pill' + (demo ? ' demo' : '');

  for (const b of document.querySelectorAll('[data-back]')) b.addEventListener('click', () => go('home'));

  setInterval(() => {
    if (!S.me) return;
    const r = currentRoom();
    referee(r && !S.rooms.some((x) => x.id === r.id) ? [...S.rooms, r] : S.rooms, S.be);
    tickCurrent();
  }, 1000);

  go('login');
  await tryAutoLogin();
}

boot();
