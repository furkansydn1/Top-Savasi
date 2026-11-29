// MAÇ EKRANI — canlı izleme / tekrar, can listesi, olay akışı
import { S } from '../core/state.js';
import { CFG } from '../core/config.js';
import { fmtClock, store } from '../core/util.js';
import { $, el, ballEl, toast } from '../ui/dom.js';
import { CHARS } from '../characters/index.js';
import { register, go } from '../ui/nav.js';
import { Sim, entriesFromRoom } from '../game/sim.js';
import { Renderer } from '../render/renderer.js';
import { showResults, hideResults } from './results.js';
import { playEvent, SFX, isMuted, setMuted, unlock } from '../audio/sfx.js';

let renderer = null, M = null, roomUnsub = null;

function open(room, replay = false) {
  if (room.seed === undefined || !room.chars) { go('home'); return; }
  stop();
  if (!renderer) {
    renderer = new Renderer($('arena'));
    renderer.sound = playEvent;
    if (store.get('ts_lite', false)) renderer.setLite(true);
    window.addEventListener('resize', () => { if (M) renderer.resize(); });
  }
  unlock();
  renderSoundBtn();
  renderer.resize();
  renderer.reset();
  const sim = new Sim(room.seed, entriesFromRoom(room));
  M = { room, sim, replay, t0: performance.now() + CFG.COUNTDOWN_MS, last: performance.now(), endAt: 0, shown: false, hudAt: 0, antiSeen: new Set(), raf: 0, lastCount: null, slow: 0, frames: 0 };
  $('match-title').textContent = room.name;
  $('match-badge').textContent = replay ? 'TEKRAR' : room.chars[S.me.key] ? 'OYUNCU' : 'İZLEYİCİ';
  $('match-badge').className = 'pill' + (replay ? '' : ' live');
  $('feed').replaceChildren();
  hideResults();
  $('hp-list').replaceChildren(...sim.balls.map((b) => el('div.hp' + (b.key === S.me.key ? '.me' : ''), { id: 'hp-' + b.i },
    ballEl(b.char), el('div.nm', b.name), el('div.hb', el('b')))));
  // kura sonucu ana seçimini alamadıysan söyle
  const sw = room.swapped?.[S.me.key];
  if (sw && !replay) {
    const got = CHARS[room.chars[S.me.key]].name;
    const msg = sw === 'alt' ? `Ana seçimini başkası da seçti, kurayı kaybettin. Yedeğin ${got} ile oynuyorsun.`
      : `Ana seçimin ve yedeğin alındı. Rastgele ${got} ile oynuyorsun.`;
    toast(msg);
    push([ballEl(room.chars[S.me.key], 's'), msg]);
  }
  M.raf = requestAnimationFrame(loop);
  // canlı maçta odayı dinle: sunucudaki tohum/başlangıç bizimkinden farklıysa (yarış durumu)
  // sunucudakiyle baştan kur — herkes aynı maçı izlesin
  if (!replay) {
    const myRoom = M.room;
    roomUnsub = S.be.onRoom(room.id, (r) => {
      if (!M || M.room !== myRoom || !r || r.seed === undefined) return;
      if (r.seed !== myRoom.seed || r.matchStart !== myRoom.matchStart) open(r);
    });
  }
}

function stop() {
  if (roomUnsub) { roomUnsub(); roomUnsub = null; }
  if (M) { cancelAnimationFrame(M.raf); M = null; }
  hideResults();
}

const matchTime = () => (M.replay ? (performance.now() - M.t0) / 1000 : (S.be.now() - M.room.matchStart) / 1000);

function loop(ts) {
  if (!M) return;
  const dt = Math.min(0.05, (ts - M.last) / 1000); M.last = ts;
  const sim = M.sim;
  const target = matchTime();
  let overlay = null, overlaySize;
  // performans: ilk 90 karenin %25'inden fazlası yavaşsa hafif moda geç (bir kez karar verilir, cihazda hatırlanır)
  M.frames++;
  if (dt > 1 / 45) M.slow++;
  if (M.frames === 90 && M.slow > 22) { renderer.setLite(true); store.set('ts_lite', true); }

  if (target < 0) {
    overlay = String(Math.ceil(-target)); overlaySize = 260;
    if (M.lastCount !== overlay) { M.lastCount = overlay; SFX.count(); }
  } else {
    if (M.lastCount !== 'go') { M.lastCount = 'go'; if (target < 1) SFX.start(); }
    if (target - sim.t > 1.5) { sim.runTo(target - 0.4, false); renderer.reset(); }
    sim.runTo(target, true);
    feed(sim);
    renderer.consume(sim);
    if (sim.t < 0.8) { overlay = 'BAŞLA!'; overlaySize = 150; }
  }
  renderer.update(dt);
  renderer.draw(sim, { me: S.me.key, overlay, overlaySize });

  // saat sadece değişince güncellenir (her karede DOM'a yazmak yavaşlatır)
  const txt = (sim.t > CFG.SHRINK_START && !sim.done ? 'Daralıyor ' : '') + fmtClock(sim.t * 1000);
  if (txt !== M.clockTxt) {
    M.clockTxt = txt;
    const clk = $('match-clock');
    clk.textContent = txt;
    clk.classList.toggle('hot', sim.t > CFG.SHRINK_START);
  }
  if (ts - M.hudAt > 150) { M.hudAt = ts; updateHp(sim); }
  if (sim.done) {
    if (!M.endAt) M.endAt = ts;
    else if (!M.shown && ts - M.endAt > 1600) {
      M.shown = true;
      showResults(M.sim, M.room);
      const r = M.sim.result().ranking.indexOf(S.me.key);
      if (r === 0) SFX.win(); else if (r > 0) SFX.lose();
    }
  }
  M.raf = requestAnimationFrame(loop);
}

function updateHp(sim) {
  for (const b of sim.balls) {
    const row = $('hp-' + b.i);
    if (!row) continue;
    const k = Math.max(0, b.hp / b.maxHp);
    const bar = row.querySelector('.hb b');
    bar.style.width = (k * 100).toFixed(1) + '%';
    bar.style.background = k > 0.5 ? 'var(--up)' : k > 0.25 ? 'var(--gold)' : 'var(--down)';
    row.classList.toggle('dead', !b.alive);
  }
}

function feed(sim) {
  for (const e of sim.events) {
    if (e.type === 'death') {
      const t = sim.balls[e.tgt];
      const s = e.src >= 0 && e.src !== e.tgt ? sim.balls[e.src] : null;
      push(s ? [ballEl(s.char, 's'), s.name, ' → ', ballEl(t.char, 's'), t.name + ' elendi'] : [ballEl(t.char, 's'), t.name + ' elendi']);
    } else if (e.type === 'hit' && e.anti) {
      const k = e.src + ':' + e.tgt;
      if (M.antiSeen.has(k)) continue;
      M.antiSeen.add(k);
      const s = sim.balls[e.src], t = sim.balls[e.tgt];
      push(['Anti! ', ballEl(s.char, 's'), s.name, ' → ', ballEl(t.char, 's'), t.name], true);
    }
  }
}

function push(parts, anti = false) {
  const f = $('feed');
  f.prepend(el('div' + (anti ? '.anti' : ''), ...parts));
  while (f.children.length > 3) f.lastChild.remove();
}

function renderSoundBtn() { $('btn-sound').textContent = isMuted() ? 'Ses kapalı' : 'Ses açık'; $('btn-sound').classList.toggle('off', isMuted()); }
$('btn-sound').addEventListener('click', () => { setMuted(!isMuted()); unlock(); renderSoundBtn(); });

$('res-replay').addEventListener('click', () => { if (M) open(M.room, true); });
$('res-home').addEventListener('click', () => go('home'));

register('match', { enter: open, leave: stop });
