'use strict';
// ============================================================
//  ui.js — ウィンドウ・メッセージ・せんたくし・おみせ
// ============================================================

const UI = {
  stack: [],
  push(el) { if (!this.stack.includes(el)) this.stack.push(el); },
  remove(el) { const i = this.stack.indexOf(el); if (i >= 0) this.stack.splice(i, 1); },
  clear() { for (const el of this.stack) if (el._res) { const r = el._res; el._res = null; r(null); } this.stack = []; },
  topModal() {
    for (let i = this.stack.length - 1; i >= 0; i--) if (this.stack[i].active) return this.stack[i];
    return null;
  },
  busy() { return !!this.topModal(); },
  update() {
    for (const el of this.stack.slice()) if (el.tick) el.tick();
    const t = this.topModal();
    if (t) { t.update(); Input.clear(); }
  },
  draw(ctx) {
    const top = this.topModal();
    for (const el of this.stack) el.draw(ctx, el === top);
  },
  run(el) {
    return new Promise(res => {
      el._res = res; el.active = true; el.done = false;
      this.remove(el); this.push(el);
      if (el.open) el.open();
    });
  },
};

class Widget {
  constructor() { this.active = false; this.persist = false; }
  finish(r) {
    this.active = false; this.done = true;
    if (!this.persist) UI.remove(this);
    const res = this._res; this._res = null;
    if (res) res(r);
  }
  close() { this.persist = false; UI.remove(this); }
  update() { }
  draw() { }
}

// ------------------------------------------------------------
//  文字のおりかえし（禁則つき）
// ------------------------------------------------------------
const NO_START = '、。，．・ー」』）！？…ぁぃぅぇぉっゃゅょァィゥェォッャュョ!?)]';
function wrapText(str, maxW, size = 12) {
  const ctx = Gfx.sctx;
  Gfx.font(ctx, size);
  const out = [];
  for (const para of String(str).split('\n')) {
    let line = '';
    for (const ch of para) {
      const test = line + ch;
      if (ctx.measureText(test).width > maxW && line.length > 0) {
        if (NO_START.includes(ch) && line.length > 1) {
          // ひとつ前の文字ごと次の行へ…ではなく、はみだしを許可
          line = test; continue;
        }
        out.push(line); line = ch;
      } else line = test;
    }
    out.push(line);
  }
  return out;
}

// ------------------------------------------------------------
//  メッセージ
// ------------------------------------------------------------
const MSG = { x: 6, w: 244, h: 70, lineH: 15, lines: 4 };

class MsgBox extends Widget {
  constructor(name, text, opts = {}) {
    super();
    this.name = name;
    this.opts = opts;
    this.color = opts.color || (name && NAME_COLORS[name]) || '#ffe8a0';
    this.top = opts.pos === 'top';
    const lines = [];
    for (const page of String(text).split('\f')) {
      const ls = wrapText(page, MSG.w - 22);
      for (let i = 0; i < ls.length; i += MSG.lines) lines.push(ls.slice(i, i + MSG.lines));
    }
    this.pages = lines;
    this.page = 0;
    this.shown = 0;
    this.t = 0;
    this.autoT = opts.auto || 0;
  }
  get y() { return this.top ? 6 : H - MSG.h - 6; }
  pageLen() { return this.pages[this.page].join('').length; }
  update() {
    const speed = [0.5, 1, 2.5][Game.settings.msgSpeed] || 1;
    const len = this.pageLen();
    if (this.shown < len) {
      const before = Math.floor(this.shown);
      this.shown = Math.min(len, this.shown + speed);
      if (this.name && Math.floor(this.shown) !== before && Math.floor(this.shown) % 3 === 0) Snd.se('talk');
      if (Input.pressed.a || Input.pressed.b) this.shown = len;
      return;
    }
    if (this.opts.ask && this.page === this.pages.length - 1) { this.finish(true); return; }
    this.t++;
    if (this.autoT && this.t >= this.autoT) { this.next(); return; }
    if (Input.pressed.a || (Input.pressed.b && !this.opts.noB)) this.next();
  }
  next() {
    if (this.page < this.pages.length - 1) { this.page++; this.shown = 0; this.t = 0; }
    else this.finish(true);
  }
  draw(ctx, active) {
    const y = this.y;
    Gfx.window(ctx, MSG.x, y, MSG.w, MSG.h);
    if (this.name) {
      const nw = Gfx.measure(ctx, this.name, 11) + 14;
      const ny = this.top ? y + MSG.h - 4 : y - 15;
      Gfx.window(ctx, MSG.x + 4, ny, nw, 18);
      Gfx.text(ctx, this.name, MSG.x + 11, ny + 3, { size: 11, color: this.color });
    }
    let left = Math.floor(this.shown);
    const lines = this.pages[this.page];
    for (let i = 0; i < lines.length; i++) {
      const s = lines[i].slice(0, Math.max(0, left));
      left -= lines[i].length;
      Gfx.text(ctx, s, MSG.x + 11, y + 8 + i * MSG.lineH);
    }
    if (active && this.shown >= this.pageLen() && !this.autoT && !this.opts.ask && ((Engine.frame >> 4) & 1)) {
      ctx.fillStyle = '#fff';
      const ax = MSG.x + MSG.w - 14, ay = y + MSG.h - 11;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax + 7, ay); ctx.lineTo(ax + 3.5, ay + 4); ctx.closePath(); ctx.fill();
    }
  }
}
const NAME_COLORS = {
  'ルーシ': '#ffc890', 'ディーン': '#a8c0ff', 'ラーハルト': '#d8b8ff',
};

function say(name, text, opts) { return UI.run(new MsgBox(name, text, opts)); }
function narrate(text, opts) { return UI.run(new MsgBox(null, text, opts)); }

// ------------------------------------------------------------
//  リスト（メニュー共通）
// ------------------------------------------------------------
class ListWin extends Widget {
  constructor(o) {
    super();
    Object.assign(this, {
      x: 0, y: 0, w: 100, h: 60, cols: 1, rowH: 15, pad: 8, size: 12, cursor: 0, scroll: 0,
      items: [], cancel: true, title: null, colW: null, onMove: null, persist: false, hideCursorInactive: false,
      textX: 16, noWindow: false, idleCursor: false,
    }, o);
  }
  get rows() { return Math.max(1, Math.floor((this.h - this.pad * 2 + (this.title ? -15 : 0)) / this.rowH)); }
  setItems(items) {
    this.items = items;
    this.cursor = clamp(this.cursor, 0, Math.max(0, items.length - 1));
    this.fixScroll();
  }
  fixScroll() {
    const r = Math.floor(this.cursor / this.cols);
    if (r < this.scroll) this.scroll = r;
    if (r >= this.scroll + this.rows) this.scroll = r - this.rows + 1;
  }
  get item() { return this.items[this.cursor]; }
  update() {
    const n = this.items.length;
    const d = Input.menuDir();
    if (d && n > 0) {
      const old = this.cursor;
      if (d === 'up') this.cursor -= this.cols;
      if (d === 'down') this.cursor += this.cols;
      if (d === 'left' && this.cols > 1) this.cursor -= 1;
      if (d === 'right' && this.cols > 1) this.cursor += 1;
      if (this.cols === 1) {
        if (this.cursor < 0) this.cursor = n - 1;
        if (this.cursor >= n) this.cursor = 0;
      } else this.cursor = clamp(this.cursor, 0, n - 1);
      if (old !== this.cursor) { Snd.se('cursor'); this.fixScroll(); if (this.onMove) this.onMove(this.item, this.cursor); }
      if ((d === 'left' || d === 'right') && this.onLR) this.onLR(d);
    }
    if (Input.pressed.a && n > 0) {
      const it = this.item;
      if (it.disabled) { Snd.se('buzzer'); return; }
      Snd.se('ok');
      this.finish({ item: it, index: this.cursor });
    } else if (Input.pressed.b && this.cancel) {
      Snd.se('cancel');
      this.finish(null);
    } else if (Input.pressed.x && this.onX) {
      this.onX();
    }
  }
  draw(ctx, active) {
    if (!this.noWindow) Gfx.window(ctx, this.x, this.y, this.w, this.h);
    let y0 = this.y + this.pad;
    if (this.title) { Gfx.text(ctx, this.title, this.x + 10, y0 - 1, { color: '#b8c8ff', size: 11 }); y0 += 15; }
    const colW = this.colW || (this.w - 12) / this.cols;
    const start = this.scroll * this.cols;
    for (let i = start; i < Math.min(this.items.length, start + this.rows * this.cols); i++) {
      const it = this.items[i];
      const r = Math.floor(i / this.cols) - this.scroll, c = i % this.cols;
      const tx = this.x + this.textX + c * colW, ty = y0 + r * this.rowH;
      const col = it.disabled ? '#8088a0' : (it.color || '#f4f4fc');
      if (it.icon) it.icon(ctx, tx - 2, ty);
      Gfx.text(ctx, it.label, tx + (it.icon ? 12 : 0), ty, { color: col, size: this.size });
      if (it.right != null) Gfx.text(ctx, String(it.right), tx + colW - 22, ty, { color: col, size: this.size, align: 'right' });
      if (i === this.cursor && (active || this.idleCursor)) {
        ctx.globalAlpha = active ? 1 : 0.6;
        Gfx.cursor(ctx, tx - 2, ty + 1);
        ctx.globalAlpha = 1;
      }
    }
    // スクロール表示
    const totalRows = Math.ceil(this.items.length / this.cols);
    if (this.scroll > 0) this.arrow(ctx, this.x + this.w - 12, this.y + 5, true);
    if (this.scroll + this.rows < totalRows) this.arrow(ctx, this.x + this.w - 12, this.y + this.h - 9, false);
  }
  arrow(ctx, x, y, up) {
    if ((Engine.frame >> 4) & 1) return;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    if (up) { ctx.moveTo(x, y + 4); ctx.lineTo(x + 6, y + 4); ctx.lineTo(x + 3, y); }
    else { ctx.moveTo(x, y); ctx.lineTo(x + 6, y); ctx.lineTo(x + 3, y + 4); }
    ctx.closePath(); ctx.fill();
  }
}

// ------------------------------------------------------------
//  はい・いいえ など
// ------------------------------------------------------------
async function choose(options, opt = {}) {
  const w = Math.max(...options.map(o => Gfx.measure(Gfx.sctx, o, 12))) + 34;
  const h = options.length * 15 + 14;
  const lw = new ListWin({
    x: opt.x != null ? opt.x : W - w - 8, y: opt.y != null ? opt.y : H - MSG.h - 6 - h - 4, w, h,
    items: options.map(o => ({ label: o })), cancel: opt.cancel != null, pad: 7,
  });
  const r = await UI.run(lw);
  if (!r) return opt.cancel != null ? opt.cancel : -1;
  return r.index;
}
// メッセージを出したまま選択
async function ask(name, text, options = ['はい', 'いいえ'], cancel = options.length - 1) {
  const m = new MsgBox(name, text, { ask: true });
  m.persist = true;
  await UI.run(m);
  const r = await choose(options, { cancel });
  m.close();
  return r;
}

// ------------------------------------------------------------
//  小さな表示ウィンドウ（非モーダル）
// ------------------------------------------------------------
class InfoWin extends Widget {
  constructor(x, y, w, h, fn) { super(); this.x = x; this.y = y; this.w = w; this.h = h; this.fn = fn; }
  draw(ctx) { Gfx.window(ctx, this.x, this.y, this.w, this.h); this.fn(ctx, this.x, this.y); }
}
function goldWin(x = W - 86, y = 6) {
  return new InfoWin(x, y, 80, 22, (ctx, x0, y0) => {
    Gfx.text(ctx, String(Game.gold), x0 + 60, y0 + 5, { align: 'right' });
    Gfx.text(ctx, 'Ｇ', x0 + 63, y0 + 5, { color: '#ffe080' });
  });
}

// 地名などの表示
class Banner extends Widget {
  constructor(text) { super(); this.text = text; this.t = 0; }
  tick() { if (++this.t > 150) UI.remove(this); }
  draw(ctx) {
    const a = this.t < 15 ? this.t / 15 : this.t > 130 ? (150 - this.t) / 20 : 1;
    const w = Gfx.measure(ctx, this.text, 12) + 28;
    ctx.globalAlpha = clamp(a, 0, 1);
    Gfx.window(ctx, (W - w) / 2, 10, w, 24);
    Gfx.text(ctx, this.text, W / 2, 16, { align: 'center' });
    ctx.globalAlpha = 1;
  }
}
function banner(text) { const b = new Banner(text); UI.push(b); return b; }

// ------------------------------------------------------------
//  かずをえらぶ
// ------------------------------------------------------------
class NumWin extends Widget {
  constructor(max, price, x, y) { super(); this.max = Math.max(1, max); this.price = price; this.n = 1; this.x = x; this.y = y; }
  update() {
    const d = Input.menuDir();
    const old = this.n;
    if (d === 'up' || d === 'right') this.n += d === 'up' ? 1 : 10;
    if (d === 'down' || d === 'left') this.n -= d === 'down' ? 1 : 10;
    if (this.n > this.max) this.n = old === this.max ? 1 : this.max;
    if (this.n < 1) this.n = old === 1 ? this.max : 1;
    if (old !== this.n) Snd.se('cursor');
    if (Input.pressed.a) { Snd.se('ok'); this.finish(this.n); }
    else if (Input.pressed.b) { Snd.se('cancel'); this.finish(0); }
  }
  draw(ctx) {
    Gfx.window(ctx, this.x, this.y, 110, 38);
    Gfx.text(ctx, `× ${String(this.n).padStart(2, ' ')}`, this.x + 12, this.y + 6);
    Gfx.text(ctx, `${this.n * this.price} Ｇ`, this.x + 100, this.y + 21, { align: 'right', color: '#ffe080' });
    ctx.fillStyle = '#fff';
    const ax = this.x + 64;
    if ((Engine.frame >> 4) & 1) {
      ctx.beginPath(); ctx.moveTo(ax, this.y + 9); ctx.lineTo(ax + 6, this.y + 9); ctx.lineTo(ax + 3, this.y + 5); ctx.fill();
      ctx.beginPath(); ctx.moveTo(ax, this.y + 15); ctx.lineTo(ax + 6, this.y + 15); ctx.lineTo(ax + 3, this.y + 19); ctx.fill();
    }
  }
}

// ------------------------------------------------------------
//  おみせ
// ------------------------------------------------------------
function equipCompare(id) {
  // なかまごとに、そうびしたら強くなるか
  const it = DB.items[id];
  const out = [];
  for (const a of Game.party) {
    if (!it.for || !it.for.includes(a.id)) {
      if (it.type === 'acc') out.push({ a, mark: '○', col: '#d0d8ff' });
      else out.push({ a, mark: '×', col: '#8088a0' });
      continue;
    }
    const slot = it.type;
    const cur = a.equip[slot] ? DB.items[a.equip[slot]] : {};
    const key = slot === 'weapon' ? 'atk' : 'def';
    const diff = (it[key] || 0) - (cur[key] || 0);
    if (a.equip[slot] === id) out.push({ a, mark: 'Ｅ', col: '#ffe080' });
    else out.push({ a, mark: diff > 0 ? `↑${diff}` : diff < 0 ? `↓${-diff}` : '＝', col: diff > 0 ? '#90ff90' : diff < 0 ? '#ff9090' : '#f4f4fc' });
  }
  return out;
}

function ownedCount(id) {
  let n = Game.count(id);
  for (const a of Game.party) for (const k in a.equip) if (a.equip[k] === id) n++;
  return n;
}

async function shop(kind, keeper = 'みせのひと') {
  const list = DB.shops[kind];
  const gw = goldWin(W - 86, 6);
  UI.push(gw);
  await say(keeper, kind === 'item' ? 'いらっしゃい！ どうぐやへ ようこそ。' : 'ぶきと ぼうぐの みせだ。ゆっくり みていきな！');
  const top = new ListWin({ x: 6, y: 6, w: 96, h: 60, pad: 7, items: [{ label: 'かう' }, { label: 'うる' }, { label: 'やめる' }] });
  top.persist = true;
  let info = null;
  for (;;) {
    const r = await UI.run(top);
    if (!r || r.index === 2) break;
    if (r.index === 0) {
      // かう
      const lw = new ListWin({ x: 6, y: 68, w: 150, h: 150, persist: true });
      lw.setItems(list.map(id => ({ label: DB.items[id].name, right: DB.items[id].price, id })));
      const desc = new InfoWin(6, 6, 244, 58, (ctx, x, y) => {
        const it = DB.items[lw.item.id];
        Gfx.text(ctx, it.desc || '', x + 10, y + 8, { size: 11 });
        Gfx.text(ctx, `もっている かず　${ownedCount(lw.item.id)}`, x + 10, y + 24, { size: 11, color: '#c8d0ff' });
      });
      const cmp = new InfoWin(160, 68, 90, 150, (ctx, x, y) => {
        const it = DB.items[lw.item.id];
        if (it.type === 'item') { Gfx.text(ctx, 'どうぐ', x + 10, y + 8, { size: 11, color: '#c8d0ff' }); return; }
        equipCompare(lw.item.id).forEach((c, i) => {
          Gfx.text(ctx, c.a.name, x + 10, y + 8 + i * 30, { size: 11 });
          Gfx.text(ctx, c.mark, x + 80, y + 22 + i * 30, { size: 11, color: c.col, align: 'right' });
        });
      });
      UI.remove(top);
      UI.push(desc); UI.push(cmp);
      for (;;) {
        const s = await UI.run(lw);
        if (!s) break;
        const it = DB.items[s.item.id];
        const max = Math.min(99 - Game.count(s.item.id), Math.floor(Game.gold / it.price));
        if (max <= 0) { Snd.se('buzzer'); await say(keeper, 'おかねが たりないようだね。'); continue; }
        const n = await UI.run(new NumWin(max, it.price, 140, 30));
        if (n > 0) {
          Game.gold -= n * it.price; Game.addItem(s.item.id, n);
          Snd.se('coin');
          await say(keeper, 'まいど ありがとう！');
        }
      }
      lw.close(); UI.remove(desc); UI.remove(cmp);
      UI.push(top);
    } else {
      // うる
      const lw = new ListWin({ x: 6, y: 68, w: 244, h: 150, cols: 1, persist: true });
      const refresh = () => lw.setItems(Game.itemList(it => it.type !== 'key').map(id => ({
        label: DB.items[id].name, right: `${Math.floor((DB.items[id].price || 0) / 2)}Ｇ ×${Game.count(id)}`, id,
      })));
      refresh();
      if (!lw.items.length) { await say(keeper, 'うれる ものは もっていないようだね。'); lw.close(); continue; }
      UI.remove(top);
      for (;;) {
        const s = await UI.run(lw);
        if (!s) break;
        const it = DB.items[s.item.id];
        const price = Math.floor((it.price || 0) / 2);
        const n = await UI.run(new NumWin(Game.count(s.item.id), price, 140, 30));
        if (n > 0) {
          Game.gold += n * price; Game.addItem(s.item.id, -n);
          Snd.se('coin');
          refresh();
          if (!lw.items.length) break;
        }
      }
      lw.close();
      UI.push(top);
    }
  }
  top.close();
  UI.remove(gw);
  if (info) UI.remove(info);
  await say(keeper, 'また きておくれ！');
}
