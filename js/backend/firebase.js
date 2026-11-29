// ============================================================
// ONLINE arka uç — Firebase Realtime Database + Authentication (e-posta/şifre)
// Giriş: isim + 4 haneli PIN. Arka planda isim -> "<anahtar>@topsavasi.oyun",
// PIN -> şifre olarak Firebase Auth'a gider. Kurallar: database.rules.json
//
// Veri yapısı:
//   players/{key}   {name, uid, points, games, wins, createdAt}
//   rooms/{id}      {name, max, startAt, host, hostName, status, createdAt,
//                    players/{key} {name, char, alt, joinedAt}, kicked/{key},
//                    seed, matchStart, chars/{key}, swapped/{key}, result}
//   history/{key}/{roomId}  {room, char, rank, n, delta, dealt, kills, t}
// status: lobby -> live -> done   (ya da lobby -> cancelled)
// ============================================================
import { slugName } from '../core/util.js';
import { applyJoin, applyLeave, applyKick, applyCancel, historyEntry, isStale } from '../game/room-rules.js';

const V = '10.12.2';
const CDN = `https://www.gstatic.com/firebasejs/${V}`;

export class FirebaseBackend {
  constructor(config) {
    this.mode = 'online';
    this.config = config;
    this.offset = 0;
    this.me = null;
    this._finishing = new Set();
  }

  async init() {
    const appMod = await import(`${CDN}/firebase-app.js`);
    this.a = await import(`${CDN}/firebase-auth.js`);
    this.m = await import(`${CDN}/firebase-database.js`);
    const app = appMod.initializeApp(this.config);
    this.auth = this.a.getAuth(app);
    this.db = this.m.getDatabase(app);
    this.m.onValue(this.r('.info/serverTimeOffset'), (s) => { this.offset = s.val() || 0; });
  }

  now() { return Date.now() + this.offset; }
  r(path) { return this.m.ref(this.db, path); }
  get uid() { return this.auth.currentUser?.uid; }

  // ---------- giriş ----------
  async login(name, pin) {
    const key = slugName(name);
    if (key.length < 2) throw new Error('İsim en az 2 harf olmalı');
    const email = `${key}@topsavasi.oyun`;
    const pass = `ts-${pin}-oyun`; // Firebase en az 6 karakter istiyor
    const A = this.a;
    try {
      await A.signInWithEmailAndPassword(this.auth, email, pass);
    } catch (e) {
      try {
        await A.createUserWithEmailAndPassword(this.auth, email, pass);
      } catch (e2) {
        if (e2.code === 'auth/email-already-in-use') throw new Error('Bu isim alınmış ve PIN yanlış');
        if (e2.code === 'auth/operation-not-allowed') throw new Error('Firebase\'de Email/Password girişi açık değil');
        throw new Error('Giriş yapılamadı: ' + (e2.code || e2.message));
      }
    }
    const snap = await this.m.get(this.r('players/' + key));
    if (!snap.exists()) {
      await this.m.set(this.r('players/' + key), {
        name: name.trim().slice(0, 16), uid: this.uid, points: 0, games: 0, wins: 0,
        createdAt: this.m.serverTimestamp(),
      });
    }
    const v = snap.exists() ? snap.val() : { name: name.trim().slice(0, 16) };
    this.me = { key, name: v.name };
    return this.me;
  }

  // ---------- abonelikler ----------
  onRooms(cb) {
    const { query, orderByChild, limitToLast, onValue } = this.m;
    return onValue(query(this.r('rooms'), orderByChild('createdAt'), limitToLast(60)), (s) => {
      const out = [];
      s.forEach((c) => { out.push({ id: c.key, ...c.val() }); });
      cb(out);
    });
  }

  onRoom(id, cb) {
    return this.m.onValue(this.r('rooms/' + id), (s) => cb(s.exists() ? { id, ...s.val() } : null));
  }

  onLeaderboard(cb) {
    return this.m.onValue(this.r('players'), (s) => {
      const out = [];
      s.forEach((c) => { const v = c.val(); out.push({ key: c.key, name: v.name, points: v.points || 0, games: v.games || 0, wins: v.wins || 0 }); });
      cb(out);
    });
  }

  onHistory(key, cb) {
    const { query, orderByChild, limitToLast, onValue } = this.m;
    return onValue(query(this.r('history/' + key), orderByChild('t'), limitToLast(100)), (s) => {
      const out = [];
      s.forEach((c) => { out.push({ id: c.key, ...c.val() }); });
      cb(out.reverse());
    });
  }

  // ---------- oda işlemleri ----------
  async createRoom({ name, max, startAt }) {
    const me = this.me;
    const ref = this.m.push(this.r('rooms'));
    await this.m.set(ref, {
      name, max, startAt, host: me.key, hostName: me.name,
      status: 'lobby', createdAt: this.m.serverTimestamp(),
      players: { [me.key]: { name: me.name, char: '', alt: '', joinedAt: this.now() } },
    });
    return ref.key;
  }

  /** oda üzerinde transaction; fn hata metni dönerse iptal edilir ve hata fırlatılır */
  async tx(id, fn, throwErr = true) {
    let why = '';
    // applyLocally:false ÖNEMLİ: sunucu onaylamadan önce kendi denemesini ekrana yansıtmasın.
    // Yoksa iki telefon aynı anda maçı başlatmaya çalışınca her biri kendi tohumuyla
    // (farklı maç) başlar, sunucu sadece birini kabul etse bile.
    const res = await this.m.runTransaction(this.r('rooms/' + id), (cur) => {
      if (!cur) return cur; // önbellek boşsa sunucudan gerçek veriyle tekrar çağrılır
      const err = fn(cur);
      if (err) { why = err; return undefined; }
      return cur;
    }, { applyLocally: false });
    if (!res.committed && why && throwErr) throw new Error(why);
    return res.committed;
  }

  joinRoom(id) { return this.tx(id, (cur) => applyJoin(cur, this.me, this.now())); }
  leaveRoom(id) { return this.tx(id, (cur) => applyLeave(cur, this.me.key), false); }
  kick(id, key) { return this.tx(id, (cur) => applyKick(cur, this.me.key, key)); }
  cancelRoom(id) { return this.tx(id, (cur) => applyCancel(cur, this.me.key)); }

  /** slot: 'char' (ana seçim) | 'alt' (yedek) */
  pickChar(id, char, slot = 'char') {
    return this.tx(id, (cur) => {
      if (cur.status !== 'lobby' || !cur.players?.[this.me.key]) return 'Oda artık açık değil';
      cur.players[this.me.key][slot] = char;
      return null;
    }, false);
  }

  tryStart(id, build) {
    return this.tx(id, (cur) => {
      if (cur.status !== 'lobby') return 'x';
      Object.assign(cur, build({ id, ...cur }));
      return null;
    }, false);
  }

  tryCancel(id) {
    return this.tx(id, (cur) => { if (cur.status !== 'lobby') return 'x'; cur.status = 'cancelled'; return null; }, false);
  }

  async tryFinish(id, res) {
    if (this._finishing.has(id)) return false;
    this._finishing.add(id);
    let room = null;
    const ok = await this.tx(id, (cur) => {
      if (cur.status !== 'live') return 'x';
      cur.status = 'done';
      cur.result = { ranking: res.ranking, deltas: res.deltas, stats: res.stats, duration: res.duration };
      room = { ...cur, id };
      return null;
    }, false);
    if (ok && room) {
      const { increment, update } = this.m;
      const up = {};
      res.ranking.forEach((k, i) => {
        up[`players/${k}/points`] = increment(res.deltas[k]);
        up[`players/${k}/games`] = increment(1);
        if (i === 0) up[`players/${k}/wins`] = increment(1);
        up[`history/${k}/${id}`] = historyEntry(room, res, k);
      });
      await update(this.r('/'), up);
    }
    return ok;
  }

  /** eski odaları siler (hakem çağırır) */
  cleanup(rooms) {
    const now = this.now();
    for (const r of rooms) if (isStale(r, now)) this.m.remove(this.r('rooms/' + r.id)).catch(() => {});
  }
}
