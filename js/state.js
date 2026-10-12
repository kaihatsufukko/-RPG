'use strict';
// ============================================================
//  state.js — パーティ・もちもの・フラグ・セーブ
// ============================================================

class Actor {
  constructor(id, lv = 1) {
    this.id = id;
    this.lv = lv;
    this.exp = DB.expFor(lv);
    this.equip = { ...DB.actors[id].equip };
    this.status = {};
    this.hp = this.mhp;
    this.mp = this.mmp;
  }
  get def() { return DB.actors[this.id]; }
  get name() { return this.def.name; }
  baseStat(s) { const d = this.def; return Math.floor(d.base[s] + d.growth[s] * (this.lv - 1)); }
  equipBonus(s) {
    let v = 0;
    for (const k of ['weapon', 'armor', 'acc']) {
      const it = this.equip[k] && DB.items[this.equip[k]];
      if (it && it[s]) v += it[s];
    }
    return v;
  }
  stat(s) { return this.baseStat(s) + this.equipBonus(s); }
  get mhp() { return this.stat('hp'); }
  get mmp() { return this.stat('mp'); }
  get atk() { return this.stat('atk'); }
  get dfn() { return this.stat('def'); }
  get mag() { return this.stat('mag'); }
  get spd() { return this.stat('spd'); }
  get alive() { return this.hp > 0; }
  get skills() { return this.def.learn.filter(([l]) => l <= this.lv).map(([, s]) => s); }
  get nextExp() { return this.lv >= DB.MAX_LV ? 0 : DB.expFor(this.lv + 1) - this.exp; }

  gainExp(n) {
    const ups = [];
    this.exp += n;
    while (this.lv < DB.MAX_LV && this.exp >= DB.expFor(this.lv + 1)) {
      const before = { hp: this.mhp, mp: this.mmp };
      const oldSkills = this.skills;
      this.lv++;
      this.hp += this.mhp - before.hp;
      this.mp += this.mmp - before.mp;
      const learned = this.skills.filter(s => !oldSkills.includes(s));
      ups.push({ lv: this.lv, learned });
    }
    return ups;
  }
  setLevel(lv) {
    this.lv = lv; this.exp = DB.expFor(lv);
    this.hp = this.mhp; this.mp = this.mmp;
  }
  clamp() {
    this.hp = clamp(this.hp, 0, this.mhp);
    this.mp = clamp(this.mp, 0, this.mmp);
  }
  toJSON() { return { id: this.id, lv: this.lv, exp: this.exp, hp: this.hp, mp: this.mp, equip: this.equip }; }
  static from(o) {
    const a = new Actor(o.id, o.lv);
    a.exp = o.exp; a.equip = { ...a.equip, ...o.equip };
    a.hp = o.hp; a.mp = o.mp; a.clamp();
    return a;
  }
}

const SAVE_KEY = 'rushi-katami-save-1';
const SETTINGS_KEY = 'rushi-katami-settings';

const Game = {
  party: [],
  items: {},
  gold: 0,
  flags: {},
  frames: 0,
  running: false,
  mapId: null, x: 0, y: 0, dir: 'down',
  steps: 0,
  settings: { msgSpeed: 1, bgm: true, se: true, winColor: 0 },

  newGame() {
    this.party = [new Actor('rushi', 1)];
    this.items = { potion: 3, antidote: 1, gem: 1 };
    this.gold = 50;
    this.flags = {};
    this.frames = 0;
    this.steps = 0;
    this.running = true;
  },

  tickTime() { if (this.running) this.frames++; },
  timeStr() {
    const s = Math.floor(this.frames / 60);
    const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
    return `${h}:${String(m).padStart(2, '0')}`;
  },

  actor(id) { return this.party.find(a => a.id === id); },
  alive() { return this.party.filter(a => a.alive); },
  leader() { return this.party[0]; },
  join(id, lv) {
    if (this.actor(id)) return;
    const a = new Actor(id, lv || 1);
    this.party.push(a);
  },

  flag(n) { return !!this.flags[n]; },
  setFlag(n, v = true) { if (v) this.flags[n] = true; else delete this.flags[n]; },

  count(id) { return this.items[id] || 0; },
  addItem(id, n = 1) {
    this.items[id] = (this.items[id] || 0) + n;
    if (this.items[id] <= 0) delete this.items[id];
  },
  // もちもの一覧（装備中のものはふくまない）
  itemList(filter) {
    return Object.keys(this.items).filter(id => DB.items[id] && (!filter || filter(DB.items[id], id)))
      .sort((a, b) => ITEM_ORDER.indexOf(a) - ITEM_ORDER.indexOf(b));
  },

  recoverAll() {
    for (const a of this.party) { a.hp = a.mhp; a.mp = a.mmp; a.status = {}; }
  },

  // ---------- セーブ ----------
  makeSave() {
    return {
      v: 1,
      savedAt: Date.now(),
      party: this.party.map(a => a.toJSON()),
      items: this.items,
      gold: this.gold,
      flags: this.flags,
      frames: this.frames,
      steps: this.steps,
      mapId: this.mapId, x: this.x, y: this.y, dir: this.dir,
    };
  },
  applySave(d) {
    this.party = d.party.map(o => Actor.from(o));
    this.items = { ...d.items };
    this.gold = d.gold;
    this.flags = { ...d.flags };
    this.frames = d.frames || 0;
    this.steps = d.steps || 0;
    this.mapId = d.mapId; this.x = d.x; this.y = d.y; this.dir = d.dir || 'down';
    this.running = true;
  },

  async save() {
    const d = this.makeSave();
    let ok = false;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(d)); ok = true; } catch (e) { /* ignore */ }
    if (await Store.saveRemote(d)) ok = true;
    return ok;
  },
  localSave() {
    try {
      const s = localStorage.getItem(SAVE_KEY);
      return s ? JSON.parse(s) : null;
    } catch (e) { return null; }
  },
  async loadBest() {
    const a = this.localSave();
    const b = await Store.loadRemote();
    if (a && b) return (b.savedAt || 0) > (a.savedAt || 0) ? b : a;
    return a || b;
  },

  saveSettings() {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings)); } catch (e) { /* ignore */ }
  },
  loadSettings() {
    try {
      const s = localStorage.getItem(SETTINGS_KEY);
      if (s) Object.assign(this.settings, JSON.parse(s));
    } catch (e) { /* ignore */ }
    this.applySettings();
  },
  applySettings() {
    Snd.bgmOn = this.settings.bgm; Snd.seOn = this.settings.se;
    if (Snd.ctx) { Snd.setBgmOn(this.settings.bgm); Snd.setSeOn(this.settings.se); }
    Gfx.winColor = this.settings.winColor;
  },
};

const ITEM_ORDER = Object.keys(DB.items);

// ------------------------------------------------------------
//  claude.ai の db 機能があれば、そちらにもセーブする
// ------------------------------------------------------------
const Store = {
  db: null, uid: null, _p: null,
  init() {
    if (!this._p) this._p = this._init();
    return this._p;
  },
  async _init() {
    try {
      if (!window.claude || typeof window.claude.use !== 'function') return;
      const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
      if (!db || !user) return;
      const uid = await user.id();
      if (!uid) return;
      this.db = db; this.uid = uid;
    } catch (e) { this.db = null; }
  },
  ref() { return this.db.doc('data/users/' + this.uid + '/save1'); },
  async saveRemote(d) {
    if (!this.db) return false;
    try { await this.ref().set({ json: JSON.stringify(d), savedAt: d.savedAt }); return true; } catch (e) { return false; }
  },
  async loadRemote() {
    if (!this.db) return null;
    try {
      const snap = await this.ref().get();
      if (!snap.exists) return null;
      const o = snap.data();
      return o && o.json ? JSON.parse(o.json) : null;
    } catch (e) { return null; }
  },
};
