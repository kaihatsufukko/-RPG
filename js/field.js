'use strict';
// ============================================================
//  field.js — フィールド（マップ移動・イベント）
// ============================================================

class Chara {
  constructor(o) {
    this.x = o.x; this.y = o.y;
    this.dir = o.dir || 'down';
    this.sprite = o.sprite || null;
    this.moving = null;       // {dir, t, frames}
    this.dist = 0;            // あるいた距離（アニメ用）
    this.offX = 0; this.offY = 0; this.jumpY = 0; this.scale = 1;
    this.hidden = false;
    this.through = !!o.through;
  }
  get px() {
    let x = this.x * TS + this.offX;
    if (this.moving) x -= DIRS[this.moving.dir][0] * (TS - this.moveOff());
    return x;
  }
  get py() {
    let y = this.y * TS + this.offY;
    if (this.moving) y -= DIRS[this.moving.dir][1] * (TS - this.moveOff());
    return y;
  }
  moveOff() { return Math.round(TS * this.moving.t / this.moving.frames); }
  // 移動開始（座標はすぐ先に進める）
  startMove(dir, frames = 12) {
    this.dir = dir;
    this.x += DIRS[dir][0]; this.y += DIRS[dir][1];
    this.moving = { dir, t: 0, frames };
  }
  updateMove() {
    if (!this.moving) return false;
    this.moving.t++;
    this.dist += TS / this.moving.frames;
    if (this.moving.t >= this.moving.frames) { this.moving = null; return true; }
    return false;
  }
  frameIndex() {
    if (!this.moving && !this.stepping) return 0;
    const k = Math.floor(this.dist / 8) % 4;
    return [1, 0, 2, 0][k];
  }
  image() {
    if (!this.sprite) return null;
    const c = SPR.chars[this.sprite];
    if (c) return c[this.dir][this.frameIndex()];
    if (this.sprite === 'chest') return SPR.objs.chest;
    if (this.sprite === 'chestOpen') return SPR.objs.chestOpen;
    if (this.sprite === 'crystal') return SPR.objs.crystal[(Engine.frame >> 3) % 4];
    return SPR.objs[this.sprite] || null;
  }
  draw(ctx, camX, camY) {
    if (this.hidden) return;
    const img = this.image();
    if (!img) return;
    const x = Math.round(this.px - camX), y = Math.round(this.py - camY);
    if (this.sprite === 'crystal') {
      // ゆかの ひかり
      const a = 0.35 + 0.15 * Math.sin(Engine.frame / 12);
      ctx.fillStyle = `rgba(120,220,255,${a})`;
      ctx.beginPath(); ctx.ellipse(x + 8, y + 13, 7, 3, 0, 0, Math.PI * 2); ctx.fill();
      const bob = Math.round(Math.sin(Engine.frame / 15) * 2);
      ctx.drawImage(img, x, y - 4 + bob);
      return;
    }
    if (img.height > TS) {
      // かげ
      if (this.jumpY < -1 || this.scale < 1) {
        ctx.fillStyle = 'rgba(0,0,0,.3)';
        ctx.beginPath(); ctx.ellipse(x + 8, y + 14, 5, 2, 0, 0, Math.PI * 2); ctx.fill();
      }
      if (this.scale !== 1) {
        const s = this.scale, w = img.width * s, h = img.height * s;
        ctx.drawImage(img, Math.round(x + 8 - w / 2), Math.round(y + TS - h + this.jumpY), Math.round(w), Math.round(h));
      } else ctx.drawImage(img, x, Math.round(y - (img.height - TS) + this.jumpY));
    } else ctx.drawImage(img, x, y + Math.round(this.jumpY));
  }
}

class FieldEvent extends Chara {
  constructor(def, i) {
    super({ x: def.x, y: def.y, dir: def.dir, sprite: def.sprite, through: def.through });
    this.def = def;
    this.id = def.id || ('ev' + i);
    this.trigger = def.trigger || 'action';
    this.homeX = def.x; this.homeY = def.y;
    this.wait = 60 + rnd(0, 120);
    if (def.kind === 'chest') { this.trigger = 'action'; this.through = false; }
    if (def.kind === 'crystal') { this.trigger = 'action'; this.through = false; this.sprite = 'crystal'; }
    if (!this.sprite && def.trigger === 'touch' && def.through == null) this.through = true;
  }
  get solid() { return !this.through && !this.hidden; }
  refreshSprite() {
    if (this.def.kind === 'chest') this.sprite = Game.flag(chestKey(this.def)) ? 'chestOpen' : 'chest';
  }
}
const chestKey = d => `${Field.mapId}:${d.x},${d.y}`;

// ------------------------------------------------------------
const Field = {
  mapId: null, map: null, w: 0, h: 0,
  grid: [], chars: [],
  layers: [],
  events: [],
  player: null,
  cam: { x: 0, y: 0 },
  busy: false,
  encSteps: 30,
  balloons: [],
  vignette: null,

  enter() { },

  load(mapId, x, y, dir) {
    const m = MAPS[mapId];
    if (!m) throw new Error('map ' + mapId);
    const prevMap = this.mapId;
    this.mapId = mapId; this.map = m;
    const rows = m.rows;
    this.h = rows.length; this.w = rows[0].length;
    const legend = TILESETS[m.tileset];
    this.grid = []; this.chars = [];
    for (let j = 0; j < this.h; j++) {
      const r = [], cr = [];
      for (let i = 0; i < this.w; i++) {
        const ch = rows[j][i] || ' ';
        r.push(TILE[legend[ch]] || TILE[legend['#']] || TILE.cvoid);
        cr.push(ch);
      }
      this.grid.push(r); this.chars.push(cr);
    }
    this.prerender();
    this.events = m.events.map((d, i) => new FieldEvent(d, i));
    this.refreshEvents();
    if (!this.player) this.player = new Chara({ x, y, dir });
    this.player.x = x; this.player.y = y; this.player.dir = dir || 'down';
    this.player.moving = null; this.player.hidden = false; this.player.offX = this.player.offY = 0; this.player.jumpY = 0; this.player.scale = 1;
    this.player.sprite = Game.leader().def.sprite;
    Game.mapId = mapId; Game.x = x; Game.y = y; Game.dir = this.player.dir;
    this.resetEnc();
    this.balloons = [];
    this.autoChecked = false;
    this.updateCam();
    // BGM
    const bgm = typeof m.bgm === 'function' ? m.bgm() : m.bgm;
    if (bgm) Snd.bgm(bgm);
    if (prevMap !== mapId && DB.mapNames[mapId] && !(prevMap && (MAPS[prevMap].tileset === 'interior' || m.tileset === 'interior'))) {
      if (!this.noBanner) banner(DB.mapNames[mapId]);
    }
  },

  refreshEvents() {
    for (const e of this.events) {
      e.hidden = e.def.cond ? !e.def.cond() : false;
      e.refreshSprite();
    }
  },

  prerender() {
    const m = this.map;
    let anim = false;
    for (const r of this.grid) for (const t of r) if (t.anim) anim = true;
    const nf = anim ? 4 : 1;
    this.layers = [];
    const self = this;
    for (let f = 0; f < nf; f++) {
      const cv = Gfx.canvas(this.w * TS, this.h * TS);
      const g = cv.getContext('2d');
      g.imageSmoothingEnabled = false;
      const ctx = {
        x: 0, y: 0, frame: f, tileset: m.tileset, tileCh: '',
        tileAt(x, y) { if (x < 0 || y < 0 || x >= self.w || y >= self.h) return null; return self.grid[y][x]; },
      };
      for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) {
        ctx.x = i; ctx.y = j; ctx.tileCh = this.chars[j][i];
        this.grid[j][i].draw(g, i * TS, j * TS, ctx);
      }
      this.layers.push(cv);
    }
  },

  tileAt(x, y) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return null;
    return this.grid[y][x];
  },
  eventsAt(x, y) { return this.events.filter(e => !e.hidden && e.x === x && e.y === y); },
  ev(id) { return this.events.find(e => e.id === id); },

  passable(x, y, mover) {
    const t = this.tileAt(x, y);
    if (!t || t.solid) return false;
    for (const e of this.events) {
      if (e === mover || e.hidden || e.through) continue;
      if (e.x === x && e.y === y) return false;
    }
    if (mover !== this.player && this.player.x === x && this.player.y === y) return false;
    return true;
  },

  resetEnc() {
    const r = this.map.encRate || [20, 40];
    this.encSteps = rnd(r[0], r[1]);
  },

  updateCam() {
    const p = this.player;
    const mw = this.w * TS, mh = this.h * TS;
    let cx = p.px + 8 - W / 2, cy = p.py + 8 - H / 2;
    if (mw <= W) cx = (mw - W) / 2; else cx = clamp(cx, 0, mw - W);
    if (mh <= H) cy = (mh - H) / 2; else cy = clamp(cy, 0, mh - H);
    this.cam.x = Math.round(cx); this.cam.y = Math.round(cy);
  },

  // ----------------------------------------------------------
  update() {
    const p = this.player;
    if (!p) return;
    // キャラの移動
    if (p.updateMove()) this.onStep();
    for (const e of this.events) {
      e.updateMove();
      if (!this.busy && e.def.move === 'random' && !e.hidden && !e.moving && !UI.busy()) {
        if (--e.wait <= 0) {
          e.wait = 70 + rnd(0, 150);
          const d = pick(['up', 'down', 'left', 'right']);
          const nx = e.x + DIRS[d][0], ny = e.y + DIRS[d][1];
          e.dir = d;
          if (Math.abs(nx - e.homeX) <= 2 && Math.abs(ny - e.homeY) <= 2 && this.passable(nx, ny, e)) e.startMove(d, 20);
        }
      }
    }
    this.updateCam();
    if (this.busy || UI.busy() || Fx.fade > 0.99) return;

    // 自動イベント
    if (!this.autoChecked) {
      this.autoChecked = true;
      const a = this.events.find(e => !e.hidden && e.trigger === 'auto');
      if (a) { this.run(a); return; }
    }
    if (p.moving) return;

    if (Input.pressed.x) { Snd.se('ok'); this.runFn(openMenu); return; }
    if (Input.pressed.a) { if (this.checkAction()) return; }

    const d = Input.dir();
    if (d) {
      p.dir = d;
      const nx = p.x + DIRS[d][0], ny = p.y + DIRS[d][1];
      if (this.passable(nx, ny, p)) {
        const dash = Input.held.b;
        p.startMove(d, dash ? 7 : 13);
      } else {
        // ぶつかって発動するイベント
        const ev = this.eventsAt(nx, ny).find(e => e.trigger === 'touch' && !e.through);
        if (ev) this.run(ev);
      }
    }
  },

  onStep() {
    const p = this.player;
    Game.x = p.x; Game.y = p.y; Game.dir = p.dir;
    Game.steps++;
    if (this.busy) return;
    const ev = this.eventsAt(p.x, p.y).find(e => e.trigger === 'touch');
    if (ev) { this.run(ev); return; }
    // エンカウント
    const t = this.tileAt(p.x, p.y);
    if (this.map.enc && t && t.enc && !Game.flag('noEnc')) {
      this.encSteps--;
      if (this.encSteps <= 0) {
        this.resetEnc();
        const set = this.map.enc === 'world' ? ({ wdesert: 'desert', wforest: 'forest' }[t.id] || 'grass') : this.map.enc;
        const troop = weightedPick(DB.encounters[set]);
        const bg = this.map.enc === 'world' ? ({ wdesert: 'desert', wforest: 'forest' }[t.id] || 'field') : this.map.battleBg;
        this.runFn(() => battle(troop, { bg }));
      }
    }
  },

  checkAction() {
    const p = this.player;
    let fx = p.x + DIRS[p.dir][0], fy = p.y + DIRS[p.dir][1];
    let evs = this.eventsAt(fx, fy).filter(e => e.trigger === 'action');
    if (!evs.length) {
      const t = this.tileAt(fx, fy);
      if (t && t.counter) {
        fx += DIRS[p.dir][0]; fy += DIRS[p.dir][1];
        evs = this.eventsAt(fx, fy).filter(e => e.trigger === 'action');
      }
    }
    const ev = evs[0];
    if (!ev) return false;
    this.run(ev);
    return true;
  },

  async run(ev) {
    if (this.busy) return;
    this.busy = true;
    const p = this.player;
    try {
      // はなしかけたら こちらを むく
      if (ev.def.sprite && SPR.chars[ev.def.sprite] && ev.trigger === 'action' && !ev.def.fixDir) ev.dir = OPP[p.dir];
      if (ev.def.kind === 'chest') await openChest(ev);
      else if (ev.def.kind === 'crystal') await useCrystal(ev);
      else if (ev.def.run) await ev.def.run(ev);
    } catch (e) {
      console.error(e);
    }
    this.busy = false;
    if (Engine.scene === Field) {
      this.refreshEvents();
      this.autoChecked = false;
    }
  },
  async runFn(fn) {
    if (this.busy) return;
    this.busy = true;
    try { await fn(); } catch (e) { console.error(e); }
    this.busy = false;
    if (Engine.scene === Field) { this.refreshEvents(); this.autoChecked = false; }
  },

  // ----------------------------------------------------------
  drawLow(ctx) {
    if (!this.map) return;
    const cx = this.cam.x, cy = this.cam.y;
    const layer = this.layers[Math.floor(Engine.frame / 14) % this.layers.length];
    ctx.drawImage(layer, -cx, -cy);
    const list = this.events.filter(e => !e.hidden && e.sprite).concat([this.player]);
    list.sort((a, b) => (a.py - b.py) || (a === this.player ? 1 : -1));
    for (const c of list) c.draw(ctx, cx, cy);
    if (this.map.tileset === 'cave') {
      if (!this.vignette) this.vignette = makeVignette();
      ctx.drawImage(this.vignette, 0, 0);
    }
  },
  drawHigh(ctx) {
    for (const b of this.balloons) drawBalloon(ctx, b, this.cam);
  },
};

function weightedPick(list) {
  const tot = list.reduce((s, [, w]) => s + w, 0);
  let r = Math.random() * tot;
  for (const [v, w] of list) { if ((r -= w) < 0) return v; }
  return list[0][0];
}

function makeVignette() {
  const c = Gfx.canvas(W, H), g = c.getContext('2d');
  const gr = g.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, 170);
  gr.addColorStop(0, 'rgba(10,4,0,0)');
  gr.addColorStop(1, 'rgba(10,4,0,0.55)');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  return c;
}

// ------------------------------------------------------------
//  ふきだし
// ------------------------------------------------------------
function drawBalloon(ctx, b, cam) {
  const t = b.target;
  const pop = Math.min(1, b.t / 6);
  const x = Math.round(t.px - cam.x + 8), y = Math.round(t.py - cam.y - 14);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(pop, pop);
  ctx.fillStyle = '#101018';
  Gfx.rr(ctx, -9, -16, 18, 14, 4); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-3, -3); ctx.lineTo(3, -3); ctx.lineTo(0, 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff';
  Gfx.rr(ctx, -8, -15, 16, 12, 3.5); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-2, -4); ctx.lineTo(2, -4); ctx.lineTo(0, 0.5); ctx.closePath(); ctx.fill();
  if (b.kind === '💢') {
    ctx.strokeStyle = '#e02030'; ctx.lineWidth = 1.4;
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      ctx.beginPath();
      ctx.moveTo(sx * 1.2, sy * 4.2 - 9); ctx.quadraticCurveTo(sx * 1.2, sy * 1.2 - 9, sx * 4.2, sy * 1.2 - 9);
      ctx.stroke();
    }
  } else {
    const col = b.kind === '！' ? '#e02030' : b.kind === '？' ? '#2050d0' : b.kind === '♪' ? '#d04090' : '#101018';
    Gfx.text(ctx, b.kind, 0, -15, { size: 11, align: 'center', color: col, shadow: false });
  }
  ctx.restore();
}

async function balloon(target, kind) {
  const t = target === 'player' ? Field.player : (typeof target === 'string' ? Field.ev(target) : target);
  if (!t) return;
  const b = { target: t, kind, t: 0 };
  Field.balloons.push(b);
  if (kind === '！') Snd.se('cursor');
  for (let i = 0; i < 50; i++) { b.t++; await wait(1); }
  Field.balloons = Field.balloons.filter(x => x !== b);
}

// ------------------------------------------------------------
//  スクリプト用の関数
// ------------------------------------------------------------
function charOf(target) {
  if (target === 'player') return Field.player;
  if (typeof target === 'string') return Field.ev(target);
  return target;
}
function turn(target, dir) { const c = charOf(target); if (c) c.dir = dir; }
async function walk(target, dir, n = 1, speed = 1) {
  const c = charOf(target);
  if (!c) return;
  for (let i = 0; i < n; i++) {
    c.startMove(dir, Math.max(2, Math.round(14 / speed)));
    await waitUntil(() => !c.moving);
    if (c === Field.player) { Game.x = c.x; Game.y = c.y; Game.dir = c.dir; }
  }
}

async function transfer(mapId, x, y, dir, opts = {}) {
  if (opts.sfx !== null) Snd.se(opts.sfx || 'door');
  await fadeOut(opts.fadeOut || 16);
  UI.clear();
  Field.load(mapId, x, y, dir);
  await wait(6);
  if (opts.afterIn) {
    await fadeIn(opts.fadeIn || 20);
    await opts.afterIn();
  } else await fadeIn(opts.fadeIn || 16);
}

async function openChest(ev) {
  const key = chestKey(ev.def);
  if (Game.flag(key)) { await narrate('たからばこは からっぽだ。'); return; }
  Snd.se('chest');
  Game.setFlag(key);
  ev.refreshSprite();
  await wait(12);
  const { item, n } = ev.def;
  if (item === 'gold') {
    Game.gold += n;
    await narrate(`たからばこを あけた！\n${n}Ｇ を てにいれた！`);
  } else {
    Game.addItem(item, n);
    await narrate(`たからばこを あけた！\n${DB.items[item].name}${n > 1 ? ' ×' + n : ''} を てにいれた！`);
  }
}

async function useCrystal() {
  Snd.se('heal');
  Game.recoverAll();
  flash('#a0e8ff', 0.5);
  await narrate('クリスタルの ひかりが からだを つつむ……。\nＨＰと ＭＰが かいふくした！');
  const r = await ask(null, 'ここまでの きろくを セーブしますか？');
  if (r === 0) await doSave();
}

async function doSave() {
  const ok = await Game.save();
  if (ok) { Snd.se('save'); await narrate('きろくしました。'); }
  else { Snd.se('buzzer'); await narrate('きろくできませんでした。\n（ブラウザの ほぞん きのうが つかえないようです）'); }
}
