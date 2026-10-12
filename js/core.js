'use strict';
// ============================================================
//  core.js — 共通ユーティリティ・入力・メインループ
// ============================================================

const W = 256, H = 224, TS = 16;
const DIRS = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] };
const OPP = { down: 'up', up: 'down', left: 'right', right: 'left' };

const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const chance = p => Math.random() < p;
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);

// ------------------------------------------------------------
//  入力（キーボード・タッチ・ゲームパッド）
// ------------------------------------------------------------
const BUTTONS = ['up', 'down', 'left', 'right', 'a', 'b', 'x'];
const Input = {
  src: { key: {}, touch: {}, pad: {} },
  held: {},
  prev: {},
  pressed: {},
  holdTime: {},
  anyPressed: false,
  lastDevice: 'key',

  init() {
    const keymap = {
      ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
      KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
      KeyZ: 'a', Space: 'a', Enter: 'a', NumpadEnter: 'a',
      KeyX: 'b', Backspace: 'b', ShiftLeft: 'b', ShiftRight: 'b',
      KeyC: 'x', Escape: 'x',
    };
    window.addEventListener('keydown', e => {
      const b = keymap[e.code];
      if (b) {
        this.src.key[b] = true;
        this.lastDevice = 'key';
        e.preventDefault();
      }
      Snd.unlock();
    });
    window.addEventListener('keyup', e => {
      const b = keymap[e.code];
      if (b) { this.src.key[b] = false; e.preventDefault(); }
    });
    window.addEventListener('blur', () => { this.src.key = {}; this.src.touch = {}; });
    this.initTouch();
  },

  initTouch() {
    const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) ||
      (window.matchMedia && matchMedia('(pointer: coarse)').matches);
    if (isTouch) document.body.classList.add('touch');
    window.addEventListener('pointerdown', () => Snd.unlock(), { passive: true });
    window.addEventListener('touchstart', () => Snd.unlock(), { passive: true });
    window.addEventListener('touchend', () => Snd.unlock(), { passive: true });
    window.addEventListener('click', () => Snd.unlock());

    const dpad = document.getElementById('dpad');
    const setDir = (dir) => {
      for (const d of ['up', 'down', 'left', 'right']) this.src.touch[d] = (d === dir);
      dpad.className = dir ? 'on-' + dir[0] : '';
    };
    let dpadPointer = null;
    const dirFrom = (e) => {
      const r = dpad.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      if (Math.hypot(dx, dy) < 10) return null;
      return Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
    };
    dpad.addEventListener('pointerdown', e => {
      dpadPointer = e.pointerId;
      try { dpad.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
      setDir(dirFrom(e));
      this.lastDevice = 'touch';
      e.preventDefault();
    });
    dpad.addEventListener('pointermove', e => {
      if (e.pointerId === dpadPointer) setDir(dirFrom(e));
    });
    const endDpad = e => { if (e.pointerId === dpadPointer) { dpadPointer = null; setDir(null); } };
    dpad.addEventListener('pointerup', endDpad);
    dpad.addEventListener('pointercancel', endDpad);
    dpad.addEventListener('lostpointercapture', endDpad);

    const bind = (id, btn) => {
      const el = document.getElementById(id);
      if (!el) return;
      const down = e => {
        this.src.touch[btn] = true; el.classList.add('down');
        this.lastDevice = 'touch';
        try { el.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
        e.preventDefault();
      };
      const up = () => { this.src.touch[btn] = false; el.classList.remove('down'); };
      el.addEventListener('pointerdown', down);
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
      el.addEventListener('lostpointercapture', up);
      el.addEventListener('contextmenu', e => e.preventDefault());
    };
    bind('bA', 'a'); bind('bB', 'b'); bind('bX', 'x');
    // 画面をタップ／クリック → Ａボタン
    const scr = document.getElementById('screen');
    if (scr) {
      scr.addEventListener('pointerdown', e => {
        this.src.touch.a = true;
        try { scr.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
        try { window.focus(); } catch (_) { /* ignore */ }
        e.preventDefault();
      });
      const up = () => { this.src.touch.a = false; };
      scr.addEventListener('pointerup', up);
      scr.addEventListener('pointercancel', up);
      scr.addEventListener('lostpointercapture', up);
    }
    document.addEventListener('contextmenu', e => e.preventDefault());
  },

  pollPad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const p = {};
    for (const gp of pads) {
      if (!gp) continue;
      const bt = i => gp.buttons[i] && gp.buttons[i].pressed;
      const ax = i => gp.axes[i] || 0;
      p.a = p.a || bt(0);
      p.b = p.b || bt(1);
      p.x = p.x || bt(2) || bt(3) || bt(9);
      p.up = p.up || bt(12) || ax(1) < -0.5;
      p.down = p.down || bt(13) || ax(1) > 0.5;
      p.left = p.left || bt(14) || ax(0) < -0.5;
      p.right = p.right || bt(15) || ax(0) > 0.5;
    }
    this.src.pad = p;
  },

  update() {
    this.pollPad();
    this.anyPressed = false;
    for (const b of BUTTONS) {
      const h = !!(this.src.key[b] || this.src.touch[b] || this.src.pad[b]);
      this.prev[b] = this.held[b];
      this.held[b] = h;
      this.pressed[b] = h && !this.prev[b];
      if (this.pressed[b]) this.anyPressed = true;
      this.holdTime[b] = h ? (this.holdTime[b] || 0) + 1 : 0;
    }
  },

  // 押しっぱなしでくりかえし（メニュー用）
  repeat(b) {
    const t = this.holdTime[b];
    return t === 1 || (t > 16 && (t - 16) % 4 === 0);
  },
  // 現在押されている方向（フィールド移動用：最後に押した方向を優先）
  dir() {
    let best = null, bt = 1e9;
    for (const d of ['up', 'down', 'left', 'right']) {
      if (this.held[d] && this.holdTime[d] < bt) { best = d; bt = this.holdTime[d]; }
    }
    return best;
  },
  // メニュー用：くりかえし付きで方向をひとつ
  menuDir() {
    for (const d of ['up', 'down', 'left', 'right']) if (this.held[d] && this.repeat(d)) return d;
    return null;
  },
  clear() {
    for (const b of BUTTONS) { this.pressed[b] = false; }
  },
  // 押されているボタンを一度離すまで無視する
  swallow() {
    for (const b of BUTTONS) { this.pressed[b] = false; this.holdTime[b] = this.held[b] ? 999 : 0; }
  },
};

// ------------------------------------------------------------
//  非同期ヘルパー（イベントスクリプト用）
// ------------------------------------------------------------
const Engine = {
  frame: 0,
  scene: null,
  waiters: [],
  tickers: [],
  speedUp: false,
};

function wait(n = 1) {
  return new Promise(r => Engine.waiters.push({ n: Math.max(1, n | 0), r }));
}
function waitUntil(fn) {
  return new Promise(r => Engine.waiters.push({ until: fn, r }));
}
// 毎フレーム呼ばれる関数を登録（falseを返すと終了）
function addTicker(fn) { Engine.tickers.push(fn); }

// 画面効果
const Fx = {
  fade: 0, // 0=見える 1=まっくろ
  fadeColor: '#000',
  flashA: 0, flashColor: '#fff',
  shakeT: 0, shakeP: 0, sx: 0, sy: 0,
  mosaic: 0,
  update() {
    if (this.flashA > 0) this.flashA = Math.max(0, this.flashA - 0.06);
    if (this.shakeT > 0) {
      this.shakeT--;
      const p = this.shakeP * (this.shakeT > 6 ? 1 : this.shakeT / 6);
      this.sx = Math.round((Math.random() * 2 - 1) * p);
      this.sy = Math.round((Math.random() * 2 - 1) * p * 0.5);
    } else { this.sx = this.sy = 0; }
  },
};
async function fadeOut(n = 20, color = '#000') {
  Fx.fadeColor = color;
  const s = Fx.fade;
  for (let i = 1; i <= n; i++) { Fx.fade = lerp(s, 1, i / n); await wait(1); }
  Fx.fade = 1;
}
async function fadeIn(n = 20) {
  const s = Fx.fade;
  for (let i = 1; i <= n; i++) { Fx.fade = lerp(s, 0, i / n); await wait(1); }
  Fx.fade = 0;
}
function flash(color = '#fff', a = 1) { Fx.flashColor = color; Fx.flashA = a; }
function shake(p = 3, t = 16) { Fx.shakeP = p; Fx.shakeT = t; }

// ------------------------------------------------------------
//  シーン切りかえ
// ------------------------------------------------------------
function setScene(s) {
  if (Engine.scene && Engine.scene.leave) Engine.scene.leave();
  Engine.scene = s;
  if (s && s.enter) s.enter();
}

// ------------------------------------------------------------
//  メインループ（60fps固定更新）
// ------------------------------------------------------------
function startLoop() {
  let last = performance.now(), acc = 0;
  const step = 1000 / 60;
  const tick = (now) => {
    acc += Math.min(100, now - last);
    last = now;
    let n = 0;
    while (acc >= step && n < 4) {
      update();
      acc -= step; n++;
    }
    if (n > 0) Gfx.render();
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function update() {
  Engine.frame++;
  Input.update();
  Fx.update();
  // waiters
  if (Engine.waiters.length) {
    const ws = Engine.waiters; Engine.waiters = [];
    for (const w of ws) {
      if (w.until) { if (w.until()) w.r(); else Engine.waiters.push(w); }
      else if (--w.n <= 0) w.r(); else Engine.waiters.push(w);
    }
  }
  if (Engine.tickers.length) Engine.tickers = Engine.tickers.filter(f => f() !== false);
  UI.update();
  if (Engine.scene && Engine.scene.update) Engine.scene.update();
  Game.tickTime();
}
