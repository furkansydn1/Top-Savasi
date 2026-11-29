// Saf yardımcılar (DOM yok, oyun mantığı yok)

export function slugName(name) {
  const map = { ç: 'c', ğ: 'g', ı: 'i', İ: 'i', ö: 'o', ş: 's', ü: 'u' };
  return name.trim().toLocaleLowerCase('tr')
    .replace(/[çğıİöşü]/g, (c) => map[c] || c)
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 16);
}

export async function hashPin(key, pin) {
  const txt = 'topsavasi:' + key + ':' + pin;
  try {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
  } catch {
    let h = 2166136261;
    for (const c of txt) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
    return 'f' + (h >>> 0).toString(16);
  }
}

export const store = {
  get(k, def = null) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch { return def; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* yok */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* yok */ } },
};

export function fmtClock(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}

export function fmtTime(ts) {
  const d = new Date(ts);
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}

export const signed = (d) => (d > 0 ? '+' + d : d < 0 ? '−' + Math.abs(d) : '0');
export const sizeLabel = (n) => (n === 2 ? '1v1' : n + ' kişilik');

/** Türkçe ilgi eki: Furkan'ın, Ece'nin, Onur'un, Gökçe'nin */
export function genitive(name) {
  const vow = 'aıoueiöüAIOUEİÖÜ';
  const last = [...name].reverse().find((c) => vow.includes(c)) || 'e';
  const v = last.toLocaleLowerCase('tr');
  const suf = 'aı'.includes(v) ? 'ın' : 'ei'.includes(v) ? 'in' : 'ou'.includes(v) ? 'un' : 'ün';
  return name + "'" + (vow.includes(name.slice(-1)) ? 'n' : '') + suf;
}
