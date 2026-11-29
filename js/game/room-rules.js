// ============================================================
// ODA KURALLARI — katılma, çıkma (kuruculuk devri), atma, iptal, geçmiş kaydı
// Saf fonksiyonlar: oda nesnesini değiştirir, iki arka uç da aynısını kullanır.
// Hata varsa metin döner, sorun yoksa null.
// ============================================================

const keysByJoin = (r) => Object.keys(r.players || {}).sort((a, b) => r.players[a].joinedAt - r.players[b].joinedAt);

export function applyJoin(r, who, now) {
  if (!r || r.status !== 'lobby') return 'Oda artık açık değil';
  r.players = r.players || {};
  if (r.players[who.key]) return null;
  if ((r.kicked || {})[who.key]) return 'Bu odadan atıldın';
  if (Object.keys(r.players).length >= r.max) return 'Oda dolu';
  r.players[who.key] = { name: who.name, char: '', alt: '', joinedAt: now };
  return null;
}

/** çıkan kurucuysa kuruculuk en eski oyuncuya geçer; kimse kalmazsa oda iptal */
export function applyLeave(r, key) {
  if (!r || r.status !== 'lobby' || !r.players?.[key]) return 'Odada değilsin';
  delete r.players[key];
  const rest = keysByJoin(r);
  if (!rest.length) { r.status = 'cancelled'; return null; }
  if (r.host === key) { r.host = rest[0]; r.hostName = r.players[rest[0]].name; }
  return null;
}

export function applyKick(r, byKey, key) {
  if (!r || r.status !== 'lobby') return 'Oda artık açık değil';
  if (r.host !== byKey) return 'Sadece kurucu oyuncu atabilir';
  if (key === byKey || !r.players?.[key]) return 'Oyuncu bulunamadı';
  delete r.players[key];
  r.kicked = { ...(r.kicked || {}), [key]: true };
  return null;
}

export function applyCancel(r, byKey) {
  if (!r || r.status !== 'lobby') return 'Oda artık açık değil';
  if (r.host !== byKey) return 'Sadece kurucu iptal edebilir';
  r.status = 'cancelled';
  return null;
}

/** maç bitince her oyuncunun geçmişine yazılacak kayıt */
export function historyEntry(room, res, key) {
  const rank = res.ranking.indexOf(key) + 1;
  return {
    room: String(room.name || '').slice(0, 24),
    char: res.stats[key].char,
    rank, n: res.ranking.length,
    delta: res.deltas[key],
    dealt: res.stats[key].dealt,
    kills: res.stats[key].kills,
    t: room.matchStart,
  };
}

/** 1 günden eski biten/iptal odaları ve 3 saatten eski takılı odaları temizlemeye aday */
export function isStale(r, now) {
  const age = now - (r.createdAt || 0);
  if (r.status === 'done' || r.status === 'cancelled') return age > 24 * 3600e3;
  return age > 3 * 3600e3 && r.status === 'lobby' && r.startAt < now - 3600e3;
}
