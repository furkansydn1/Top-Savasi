// ============================================================
// DEMO arka ucu — Firebase bağlı değilken çalışır.
// Odalar bu cihazın hafızasında; botlar odaları doldurur, oda açar.
// Arayüz, Firebase sürümüyle birebir aynı fonksiyonları çağırır.
// ============================================================
import { ORDER } from '../characters/index.js';
import { slugName, hashPin, store, genitive } from '../core/util.js';
import { applyJoin, applyLeave, applyKick, applyCancel, historyEntry } from '../game/room-rules.js';

const BOTS = ['Kemal', 'Burak', 'Emre', 'Mert', 'Selin', 'Deniz', 'Ceren', 'Onur', 'Yağız', 'Ece'];
const LS_PLAYERS = 'ts_demo_players';
const LS_HISTORY = 'ts_demo_history';

export class LocalBackend {
  constructor() {
    this.mode = 'demo';
    this.rooms = {};
    this.players = store.get(LS_PLAYERS, {});
    this.history = store.get(LS_HISTORY, {});
    this.subs = { rooms: new Set(), room: new Map(), board: new Set(), hist: new Map() };
    this.me = null;
    this.seq = 1;
  }

  async init() {
    for (const n of BOTS) {
      const key = 'bot' + slugName(n);
      if (!this.players[key]) {
        this.players[key] = { name: n, bot: true, points: Math.floor(Math.random() * 14) - 4, games: 6 + Math.floor(Math.random() * 20), wins: 0 };
        this.players[key].wins = Math.floor(this.players[key].games * (0.15 + Math.random() * 0.3));
      }
    }
    this.save();
    // başlangıçta canlı bir oda ve dolan bir oda olsun
    this.botCreate(2, 25000);
    this.botCreate(6, 70000);
    setInterval(() => this.botTick(), 1200);
  }

  now() { return Date.now(); }

  save() { store.set(LS_PLAYERS, this.players); store.set(LS_HISTORY, this.history); }

  // ---------- giriş ----------
  async login(name, pin) {
    const key = slugName(name);
    if (key.length < 2) throw new Error('İsim en az 2 harf olmalı');
    const h = await hashPin(key, pin);
    const p = this.players[key];
    if (p && p.bot) throw new Error('Bu isim bir bota ait, başka isim seç');
    if (p && p.pin !== h) throw new Error('Bu isim alınmış ve PIN yanlış');
    if (!p) this.players[key] = { name: name.trim().slice(0, 16), pin: h, points: 0, games: 0, wins: 0 };
    this.save();
    this.me = { key, name: this.players[key].name };
    return this.me;
  }

  // ---------- abonelikler ----------
  emit() {
    clearTimeout(this._t);
    this._t = setTimeout(() => {
      const list = this.roomList();
      for (const cb of this.subs.rooms) cb(list);
      for (const [id, cbs] of this.subs.room) for (const cb of cbs) cb(this.rooms[id] ? clone(this.rooms[id]) : null);
      const board = this.board();
      for (const cb of this.subs.board) cb(board);
      for (const [k, cbs] of this.subs.hist) for (const cb of cbs) cb(this.histOf(k));
    }, 0);
  }

  roomList() {
    return Object.values(this.rooms).sort((a, b) => a.createdAt - b.createdAt).map(clone);
  }

  board() {
    return Object.entries(this.players).map(([key, p]) => ({ key, ...p, pin: undefined }));
  }

  onRooms(cb) { this.subs.rooms.add(cb); cb(this.roomList()); return () => this.subs.rooms.delete(cb); }
  onRoom(id, cb) {
    if (!this.subs.room.has(id)) this.subs.room.set(id, new Set());
    this.subs.room.get(id).add(cb);
    cb(this.rooms[id] ? clone(this.rooms[id]) : null);
    return () => this.subs.room.get(id)?.delete(cb);
  }
  onLeaderboard(cb) { this.subs.board.add(cb); cb(this.board()); return () => this.subs.board.delete(cb); }
  histOf(key) {
    return Object.entries(this.history[key] || {}).map(([id, h]) => ({ id, ...h })).sort((a, b) => b.t - a.t).slice(0, 100);
  }
  onHistory(key, cb) {
    if (!this.subs.hist.has(key)) this.subs.hist.set(key, new Set());
    this.subs.hist.get(key).add(cb);
    cb(this.histOf(key));
    return () => this.subs.hist.get(key)?.delete(cb);
  }

  // ---------- oda işlemleri ----------
  async createRoom({ name, max, startAt }, who = this.me) {
    const id = 'r' + this.seq++ + '_' + Date.now().toString(36);
    this.rooms[id] = {
      id, name, max, startAt, host: who.key, hostName: who.name,
      status: 'lobby', createdAt: this.now(),
      players: { [who.key]: { name: who.name, char: '', alt: '', joinedAt: this.now() } },
    };
    this.emit();
    return id;
  }

  async joinRoom(id, who = this.me) {
    const err = applyJoin(this.rooms[id], who, this.now());
    if (err) throw new Error(err);
    this.emit();
  }

  async leaveRoom(id, who = this.me) {
    applyLeave(this.rooms[id], who.key);
    this.emit();
  }

  async kick(id, key) {
    const err = applyKick(this.rooms[id], this.me.key, key);
    if (err) throw new Error(err);
    this.emit();
  }

  async cancelRoom(id) {
    const err = applyCancel(this.rooms[id], this.me.key);
    if (err) throw new Error(err);
    this.emit();
  }

  cleanup() { /* demo: botTick temizliyor */ }

  /** slot: 'char' (ana seçim) | 'alt' (yedek) */
  async pickChar(id, char, slot = 'char', who = this.me) {
    const r = this.rooms[id];
    if (!r || r.status !== 'lobby' || !r.players[who.key]) return;
    r.players[who.key][slot] = char;
    this.emit();
  }

  async tryStart(id, build) {
    const r = this.rooms[id];
    if (!r || r.status !== 'lobby') return false;
    Object.assign(r, build(clone(r)));
    this.emit();
    return true;
  }

  async tryCancel(id) {
    const r = this.rooms[id];
    if (!r || r.status !== 'lobby') return false;
    r.status = 'cancelled';
    this.emit();
    return true;
  }

  async tryFinish(id, res) {
    const r = this.rooms[id];
    if (!r || r.status !== 'live') return false;
    r.status = 'done';
    r.result = { ranking: res.ranking, deltas: res.deltas, stats: res.stats, duration: res.duration };
    res.ranking.forEach((k, i) => {
      const p = this.players[k];
      if (!p) return;
      p.points += res.deltas[k];
      p.games += 1;
      if (i === 0) p.wins += 1;
      (this.history[k] ||= {})[id] = historyEntry(r, res, k);
    });
    this.save();
    this.emit();
    return true;
  }

  // ---------- botlar ----------
  busyBots() {
    const s = new Set();
    for (const r of Object.values(this.rooms)) {
      if (r.status === 'lobby' || r.status === 'live') for (const k of Object.keys(r.players)) s.add(k);
    }
    return s;
  }

  freeBot() {
    const busy = this.busyBots();
    const free = Object.keys(this.players).filter((k) => this.players[k].bot && !busy.has(k));
    return free.length ? free[Math.floor(Math.random() * free.length)] : null;
  }

  botCreate(max, inMs) {
    const k = this.freeBot();
    if (!k) return;
    const name = this.players[k].name;
    this.createRoom({ name: genitive(name) + ' odası', max, startAt: this.now() + inMs }, { key: k, name })
      .then((id) => setTimeout(() => this.pickChar(id, rnd(ORDER), 'char', { key: k, name }), 800));
  }

  botTick() {
    const now = this.now();
    const lobbies = Object.values(this.rooms).filter((r) => r.status === 'lobby');
    for (const r of lobbies) {
      const n = Object.keys(r.players).length;
      if (n >= r.max || r.startAt - now < 2500) continue;
      // kullanıcının odasına daha hızlı katılsınlar
      const userRoom = this.me && r.players[this.me.key];
      if (Math.random() < (userRoom ? 0.45 : 0.22)) {
        const k = this.freeBot();
        if (!k) continue;
        const who = { key: k, name: this.players[k].name };
        this.joinRoom(r.id, who).catch(() => {});
        setTimeout(() => { this.pickChar(r.id, rnd(ORDER), 'char', who); this.pickChar(r.id, rnd(ORDER), 'alt', who); }, 1000 + Math.random() * 3500);
      }
    }
    if (lobbies.length < 2 && Math.random() < 0.12) {
      this.botCreate(2 + Math.floor(Math.random() * 5), 30000 + Math.random() * 40000);
    }
    // eski odaları temizle
    for (const r of Object.values(this.rooms)) {
      if ((r.status === 'done' || r.status === 'cancelled') && now - r.createdAt > 20 * 60000) delete this.rooms[r.id];
    }
  }
}

function clone(o) { return JSON.parse(JSON.stringify(o)); }
function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }

