// GİRİŞ EKRANI — takma ad + PIN, arkada canlı demo maç
import { S } from '../core/state.js';
import { store } from '../core/util.js';
import { $ } from '../ui/dom.js';
import { register, go } from '../ui/nav.js';
import { Renderer } from '../render/renderer.js';
import { Sim } from '../game/sim.js';
import { CHARS, ORDER } from '../characters/index.js';

let hero = null;

export async function tryAutoLogin() {
  const saved = store.get('ts_session');
  if (!saved) return false;
  $('in-name').value = saved.name;
  try { await doLogin(saved.name, saved.pin); return true; } catch { return false; }
}

async function doLogin(name, pin) {
  S.me = await S.be.login(name, pin);
  store.set('ts_session', { name, pin });
  go('home');
  // davet linkiyle gelindiyse odaya geç
  const m = location.hash.match(/^#oda-([\w-]+)$/);
  if (m) { history.replaceState(null, '', location.pathname); go('room', m[1]); }
}

$('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const err = $('login-err');
  err.hidden = true;
  const name = $('in-name').value.trim();
  const pin = $('in-pin').value.trim();
  if (!/^\d{4}$/.test(pin)) { err.textContent = 'PIN 4 rakam olmalı'; err.hidden = false; return; }
  try { await doLogin(name, pin); } catch (ex) { err.textContent = ex.message || 'Giriş yapılamadı'; err.hidden = false; }
});

function startHero() {
  const r = new Renderer($('hero-cv'));
  const fresh = () => {
    const picks = ORDER.slice().sort(() => Math.random() - 0.5).slice(0, 6);
    return new Sim((Math.random() * 1e9) >>> 0, picks.map((c, i) => ({ key: 'h' + i, char: c, name: CHARS[c].name })));
  };
  let sim = fresh(), last = performance.now(), endAt = 0;
  hero = { raf: 0, r };
  const loop = (ts) => {
    const dt = Math.min(0.05, (ts - last) / 1000); last = ts;
    if (!sim.done) { sim.runTo(sim.t + dt); r.consume(sim); }
    else if (!endAt) endAt = ts;
    else if (ts - endAt > 2000) { sim = fresh(); endAt = 0; r.reset(); }
    r.update(dt); r.draw(sim);
    hero.raf = requestAnimationFrame(loop);
  };
  hero.raf = requestAnimationFrame(loop);
}

register('login', {
  enter() { if (!hero) startHero(); },
  leave() { if (hero) { cancelAnimationFrame(hero.raf); hero = null; } },
});
