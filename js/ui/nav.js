// Ekran geçişleri. Her ekran kendini register() ile kaydeder:
//   register('room', { enter(id) {...}, leave() {...}, tick() {...} })
// Başka ekrana geçmek için: go('match', room)
const screens = {};
let cur = null;

export function register(name, hooks) { screens[name] = hooks; }
export const current = () => cur;

export function go(name, ...args) {
  if (cur && screens[cur]?.leave) screens[cur].leave(name);
  cur = name;
  for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== 'scr-' + name;
  window.scrollTo(0, 0);
  screens[name]?.enter?.(...args);
}

/** her saniye main.js çağırır */
export function tickCurrent() { if (cur) screens[cur]?.tick?.(); }
