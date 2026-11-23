'use strict';
// ───────────── 基本設定・描画の土台 ─────────────
const W = 450, H = 800, HOR = 180, BASE = 660, D = 700, ROAD = 200;
const SPEED = 300, SPAWN_Z = 2300, HEART_SPEED = 1050, HEART_RANGE = 960;
const MAX_SHOWN = 120, MAX_COUNT = 9999, DPS_PER_DOG = 10, BOSS_Z = 620;
const F = '"Hiragino Maru Gothic ProN","M PLUS Rounded 1c","Zen Maru Gothic","Yu Gothic UI","Meiryo",system-ui,sans-serif';
const TAU = Math.PI * 2;
const cv = document.getElementById('cv');
const c = cv.getContext('2d');
let K = 1, maxK = 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[(Math.random() * a.length) | 0];
const easeBack = t => { const s = 1.9; t -= 1; return t * t * ((s + 1) * t + s) + 1; };
const easeOut = t => 1 - (1 - t) * (1 - t) * (1 - t);
const hash = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

function resize() {
  const sc = Math.min(innerWidth / W, innerHeight / H);
  cv.style.width = Math.floor(W * sc) + 'px';
  cv.style.height = Math.floor(H * sc) + 'px';
  K = Math.min(maxK, Math.max(1, sc * (window.devicePixelRatio || 1)));
  cv.width = Math.round(W * K); cv.height = Math.round(H * K);
}
addEventListener('resize', resize); resize();

// 投影 (結果は px,py,ps に入る)
let px = 0, py = 0, ps = 1;
function proj(x, z) { ps = D / (D + z); px = W / 2 + x * ps; py = HOR + (BASE - HOR) * ps; }

// ───────────── 描画ヘルパー ─────────────
function rr(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
  g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x + r, y + h);
  g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
}
function heartPath(g, x, y, r) {
  g.beginPath(); g.moveTo(x, y + r * 0.95);
  g.bezierCurveTo(x - r * 1.6, y - r * 0.15, x - r * 0.85, y - r * 1.25, x, y - r * 0.45);
  g.bezierCurveTo(x + r * 0.85, y - r * 1.25, x + r * 1.6, y - r * 0.15, x, y + r * 0.95); g.closePath();
}
function ell(g, x, y, rx, ry, rot) { g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, TAU); }
function txt(g, s, x, y, size, fill, stroke, lw, align) {
  g.font = '800 ' + size + 'px ' + F; g.textAlign = align || 'center'; g.textBaseline = 'middle';
  if (stroke) { g.lineJoin = 'round'; g.lineWidth = lw || 4; g.strokeStyle = stroke; g.strokeText(s, x, y); }
  g.fillStyle = fill; g.fillText(s, x, y);
}
function paw(g, x, y, r, col) {
  g.fillStyle = col; ell(g, x, y + r * 0.25, r * 0.62, r * 0.5); g.fill();
  for (let i = -1; i <= 1; i++) { ell(g, x + i * r * 0.55, y - r * 0.45 - (i === 0 ? r * 0.18 : 0), r * 0.24, r * 0.3); g.fill(); }
}
function star(g, x, y, r) {
  g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  g.closePath();
}
function mk(w, h, ss) { const o = document.createElement('canvas'); o.width = Math.round(w * ss); o.height = Math.round(h * ss); const g = o.getContext('2d'); g.scale(ss, ss); return [o, g]; }
const RAINBOW_COLS = ['#ff6b8a', '#ffb05c', '#ffe95c', '#7be08a', '#6bc4ff', '#b58cff'];
function rainbowGrad(g, x0, x1, shift) {
  const gr = g.createLinearGradient(x0, 0, x1, 0), n = RAINBOW_COLS.length;
  for (let i = 0; i <= n; i++) gr.addColorStop(i / n, RAINBOW_COLS[(i + (shift | 0)) % n]);
  return gr;
}

// ───────────── エフェクト用スプライト ─────────────
function heartSprite(c1, c2) {
  const [cvs, g] = mk(40, 40, 3);
  const gr = g.createLinearGradient(0, 6, 0, 34); gr.addColorStop(0, c1); gr.addColorStop(1, c2);
  g.shadowColor = c2; g.shadowBlur = 5;
  heartPath(g, 20, 20, 11.5); g.fillStyle = gr; g.fill();
  g.shadowBlur = 0; g.lineWidth = 1.6; g.strokeStyle = 'rgba(255,255,255,.9)'; g.stroke();
  g.fillStyle = 'rgba(255,255,255,.85)'; ell(g, 14.5, 14.5, 3.2, 2, -0.6); g.fill();
  return cvs;
}
const HEART_PINK = heartSprite('#ff9cc4', '#ff4f93');
const HEART_PURPLE = heartSprite('#d7b0ff', '#8f5cf0');
const HEART_GOLD = heartSprite('#fff0a0', '#ffb02e');
const HEART_RAINBOW = [['#ff9aa8', '#ff4f6d'], ['#ffc98a', '#ff8a2a'], ['#fff3a0', '#f5c400'], ['#b8f0a0', '#3fbf5a'], ['#a8dcff', '#3d94f5'], ['#d9b8ff', '#9a5cf0']].map(p => heartSprite(p[0], p[1]));

function glowSprite(rgb) {
  const [cvs, g] = mk(64, 64, 2);
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(' + rgb + ',1)'); gr.addColorStop(0.35, 'rgba(' + rgb + ',.45)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return cvs;
}
const GLOW_W = glowSprite('255,255,255'), GLOW_P = glowSprite('255,120,180'), GLOW_G = glowSprite('255,215,90');
function sparkSprite(col) {
  const [cvs, g] = mk(32, 32, 3); g.translate(16, 16); g.fillStyle = col; g.beginPath();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 3 : 15; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  g.closePath(); g.fill(); g.fillStyle = '#fff'; ell(g, 0, 0, 3.2, 3.2); g.fill(); return cvs;
}
const SPARK_W = sparkSprite('#ffffff'), SPARK_Y = sparkSprite('#fff2a0'), SPARK_P = sparkSprite('#ffb6d6'), SPARK_B = sparkSprite('#b6e4ff');
const STAR5 = (() => { const [cvs, g] = mk(32, 32, 3); g.fillStyle = '#ffe24d'; g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.lineJoin = 'round'; star(g, 16, 16.5, 13); g.fill(); g.stroke(); return cvs; })();
const COIN = (() => {
  const [cvs, g] = mk(24, 24, 3);
  g.fillStyle = '#ffcf3e'; g.strokeStyle = '#d98e0a'; g.lineWidth = 2; ell(g, 12, 12, 10, 10); g.fill(); g.stroke();
  g.fillStyle = '#fff3b8'; ell(g, 9, 8.5, 4, 2.5, -0.6); g.fill(); paw(g, 12, 12.5, 5, '#fff6c8'); return cvs;
})();
const BURST = (() => {
  const [cvs, g] = mk(256, 256, 1); g.translate(128, 128); const n = 16;
  const gr = g.createRadialGradient(0, 0, 8, 0, 0, 128); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  for (let i = 0; i < n; i++) { const a0 = i * TAU / n; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 128, a0, a0 + TAU / n * 0.5); g.closePath(); g.fill(); }
  return cvs;
})();
function vigSprite(rgb) {
  const [cvs, g] = mk(113, 200, 1);
  const gr = g.createRadialGradient(56, 100, 62, 56, 100, 150); gr.addColorStop(0, 'rgba(' + rgb + ',0)'); gr.addColorStop(1, 'rgba(' + rgb + ',.95)');
  g.fillStyle = gr; g.fillRect(0, 0, 113, 200); return cvs;
}
const VIG_P = vigSprite('255,90,160'), VIG_G = vigSprite('255,200,60'), VIG_W = vigSprite('255,255,255');
const RAINBOW = (() => { const [cvs, g] = mk(256, 8, 1); g.fillStyle = rainbowGrad(g, 0, 256, 0); g.fillRect(0, 0, 256, 8); return cvs; })();

// ───────────── 絵が無いとき用のベクター素材 ─────────────
const OUT = '#8a5a4a';
function dogSpriteVec(o) {
  const [cvs, g] = mk(64, 64, 3);
  g.translate(32, 58); g.lineJoin = 'round'; g.lineCap = 'round';
  for (let s = -1; s <= 1; s += 2) {
    const up = s === -1, ly = up ? -10 : -5;
    g.fillStyle = o.fur; g.strokeStyle = o.out; g.lineWidth = 1.4;
    rr(g, s * 9 - 4.5, ly - 4, 9, 10, 4); g.fill(); g.stroke();
    if (up) { g.fillStyle = '#ff9fb4'; ell(g, s * 9, ly + 3, 2.6, 2); g.fill(); }
  }
  g.fillStyle = o.fur; g.strokeStyle = o.out; g.lineWidth = 1.5;
  ell(g, 0, -17, 15.5, 14); g.fill(); g.stroke();
  g.fillStyle = o.light; ell(g, 0, -10.5, 10.5, 7); g.fill();
  for (let s = -1; s <= 1; s += 2) {
    g.fillStyle = o.fur; g.beginPath(); g.moveTo(s * 15, -38); g.quadraticCurveTo(s * 16, -53, s * 12, -55); g.quadraticCurveTo(s * 6, -50, s * 3, -44); g.closePath(); g.fill(); g.stroke();
  }
  g.fillStyle = o.fur; ell(g, 0, -35, 16.5, 12.5); g.fill(); g.stroke();
  if (o.acc) {
    g.fillStyle = o.acc; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(-14, -28); g.quadraticCurveTo(0, -23, 14, -28); g.quadraticCurveTo(6, -17, 0, -13); g.quadraticCurveTo(-6, -17, -14, -28); g.closePath(); g.fill(); g.stroke();
  }
  g.fillStyle = o.light; g.strokeStyle = o.out; g.lineWidth = 1.4; ell(g, 2, -9, 7, 6.6); g.fill(); g.stroke();
  return cvs;
}
const VDOG = { fur: '#f5a253', light: '#fff3df', out: OUT };
const DOG_VEC = {
  leader: dogSpriteVec({ ...VDOG, acc: '#f0485a' }), green: dogSpriteVec({ ...VDOG, acc: '#6cc56a' }), blue: dogSpriteVec({ ...VDOG, acc: '#62b6f0' }),
  cream: dogSpriteVec({ fur: '#fff1dc', light: '#ffffff', out: '#a17a66', acc: '#ff9ec3' }),
  black: dogSpriteVec({ fur: '#40364a', light: '#f6e4c6', out: '#231c2b', acc: '#8b5fd6' }), pup: dogSpriteVec({ ...VDOG, fur: '#f7b06a' }),
};
const TREE_VEC = (() => {
  const [cvs, g] = mk(180, 220, 2);
  g.translate(90, 214);
  g.fillStyle = '#a9765b'; g.beginPath(); g.moveTo(-10, 0); g.quadraticCurveTo(-5, -50, -12, -95); g.lineTo(12, -95); g.quadraticCurveTo(6, -50, 12, 0); g.closePath(); g.fill();
  const blobs = [[-42, -108, 40], [40, -112, 42], [0, -150, 50], [-28, -140, 36], [30, -148, 34], [0, -105, 38]];
  g.fillStyle = '#ff9fc6'; for (const b of blobs) { ell(g, b[0], b[1] + 6, b[2], b[2] * 0.92); g.fill(); }
  g.fillStyle = '#ffc3dc'; for (const b of blobs) { ell(g, b[0], b[1], b[2] * 0.95, b[2] * 0.86); g.fill(); }
  g.fillStyle = '#ffe1ee'; for (const b of blobs) { ell(g, b[0] - b[2] * 0.2, b[1] - b[2] * 0.25, b[2] * 0.55, b[2] * 0.42); g.fill(); }
  return cvs;
})();
const FLOWERS = ['#ff8fb8', '#ffe066', '#ffffff', '#b99cff'].map(col => {
  const [cvs, g] = mk(24, 24, 2);
  g.fillStyle = '#6dbb5a'; ell(g, 12, 19, 7, 3.5); g.fill();
  g.fillStyle = col; for (let i = 0; i < 5; i++) { const a = i * TAU / 5; ell(g, 12 + Math.cos(a) * 4.2, 11 + Math.sin(a) * 4.2, 3.6, 3.6); g.fill(); }
  g.fillStyle = '#ffb84d'; ell(g, 12, 11, 2.6, 2.6); g.fill();
  return cvs;
});
// 肉球の旗
const FLAG = (() => {
  const [cvs, g] = mk(60, 150, 2);
  g.translate(30, 146);
  g.fillStyle = 'rgba(90,120,70,.25)'; ell(g, 0, 0, 12, 3.5); g.fill();
  const gp = g.createLinearGradient(-4, 0, 4, 0); gp.addColorStop(0, '#f6c64a'); gp.addColorStop(0.5, '#fff3b0'); gp.addColorStop(1, '#e0a52e');
  g.fillStyle = gp; rr(g, -3.5, -132, 7, 132, 3); g.fill();
  g.fillStyle = '#ffd24d'; ell(g, 0, -136, 6.5, 6.5); g.fill();
  g.fillStyle = '#ff7fb0'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(4, -126); g.lineTo(27, -126); g.lineTo(27, -72); g.lineTo(15.5, -82); g.lineTo(4, -72); g.closePath(); g.fill(); g.stroke();
  paw(g, 15.5, -103, 8, '#fff');
  return cvs;
})();

// ───────────── イラスト素材の読み込み ─────────────
const ART = {}, WHITE = {}, DOGS = {};
const ART_LIST = ['sky', 'tree_a', 'tree_b', 'mascot_0', 'mascot_1', 'mascot_2', 'boss_0', 'boss_1', 'boss_2'];
for (let i = 1; i <= 4; i++) for (let s = 0; s < 3; s++) ART_LIST.push('g' + i + '_' + s);
const DOG_KINDS = ['leader', 'green', 'blue', 'cream', 'black', 'pup'];
for (const k of DOG_KINDS) ART_LIST.push('dog_' + k, 'dogx_' + k);
let artDone = 0;
const art = n => { const a = ART[n]; return a && a.ok ? a : null; };

// 絵が無くても動くように、豆柴はまずベクター版で埋めておく
for (const k of DOG_KINDS) {
  const v = DOG_VEC[k], [f, g] = mk(64, 64, 3); g.translate(64, 0); g.scale(-1, 1); g.drawImage(v, 0, 0, 64, 64);
  DOGS[k] = DOGS['x' + k] = { spr: [v, f], ar: 1, oy: 58 / 64, vec: true };
}
function prepArt(n, a) {
  const img = a.img;
  if (/^(g\d|boss)_/.test(n)) {       // ヒット時に白く光らせるためのシルエット
    const [cvs, g] = mk(a.w, a.h, 1);
    g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, a.w, a.h);
    WHITE[n] = cvs;
  } else if (/^dogx?_/.test(n)) {     // 大群用に小さくした版と左右反転版
    const key = (n[3] === 'x' ? 'x' : '') + n.split('_')[1], h = 150, w = Math.round(a.w * h / a.h);
    const [s0, g0] = mk(w, h, 1); g0.imageSmoothingQuality = 'high'; g0.drawImage(img, 0, 0, w, h);
    const [s1, g1] = mk(w, h, 1); g1.translate(w, 0); g1.scale(-1, 1); g1.drawImage(s0, 0, 0);
    DOGS[key] = { spr: [s0, s1], ar: w / h, oy: 1, vec: false };
  } else { const [, g] = mk(2, 2, 1); g.drawImage(img, 0, 0, 2, 2); }   // デコードを先に済ませる
  if (n === 'sky') buildBG();
}
function loadArt() {
  for (const n of ART_LIST) {
    const img = new Image(), a = ART[n] = { img, ok: false, w: 0, h: 0 };
    img.onload = () => { a.w = img.naturalWidth; a.h = img.naturalHeight; a.ok = true; try { prepArt(n, a); } catch (e) { } artDone++; };
    img.onerror = () => { artDone++; };
    img.src = 'img/' + n + '.webp';
  }
}

// ───────────── 背景（空＋草原）を1枚にまとめる ─────────────
let BGC = null;
const SKY_H = 300;                    // 空の絵を置く高さ。絵の地平線(60%)が HOR に来る
function buildBG() {
  const [cvs, g] = mk(W, H, 2), sky = art('sky');
  let gr = g.createLinearGradient(0, HOR, 0, H);
  gr.addColorStop(0, '#c4e89a'); gr.addColorStop(0.35, '#a9dd80'); gr.addColorStop(1, '#8fd272');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  if (sky) {
    const w = SKY_H * sky.w / sky.h;
    g.drawImage(sky.img, (W - w) / 2, 0, w, SKY_H);
    gr = g.createLinearGradient(0, SKY_H - 76, 0, SKY_H);
    gr.addColorStop(0, 'rgba(182,226,141,0)'); gr.addColorStop(1, 'rgba(182,226,141,1)');
    g.fillStyle = gr; g.fillRect(0, SKY_H - 76, W, 77);
  } else {
    gr = g.createLinearGradient(0, 0, 0, HOR + 30);
    gr.addColorStop(0, '#6fc3ff'); gr.addColorStop(0.6, '#bfe6ff'); gr.addColorStop(1, '#ffe9f3');
    g.fillStyle = gr; g.fillRect(0, 0, W, HOR + 18);
    g.globalAlpha = 0.55; g.lineWidth = 5;
    RAINBOW_COLS.forEach((col, i) => { g.strokeStyle = col; g.beginPath(); g.arc(330, HOR + 40, 150 - i * 5, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); });
    g.globalAlpha = 1;
    g.fillStyle = 'rgba(255,255,255,.92)';
    [[70, 100, 1.1], [385, 112, 0.9], [190, 134, 0.6]].forEach(p => [[0, 0, 22], [22, 4, 17], [-22, 5, 16], [8, -10, 16]].forEach(b => { ell(g, p[0] + b[0] * p[2], p[1] + b[1] * p[2], b[2] * p[2], b[2] * p[2] * 0.75); g.fill(); }));
    g.fillStyle = '#9fdcc0'; ell(g, 60, HOR + 12, 150, 38); g.fill(); ell(g, 400, HOR + 14, 160, 40); g.fill();
    g.save(); g.translate(225, HOR - 30);
    g.fillStyle = 'rgba(255,255,255,.9)'; ell(g, 0, 22, 54, 10); g.fill();
    g.fillStyle = '#c8b3ee'; g.fillRect(-26, -8, 52, 26);
    g.fillStyle = '#d9c8f6'; g.fillRect(-34, -18, 13, 36); g.fillRect(21, -18, 13, 36); g.fillRect(-8, -30, 16, 48);
    g.fillStyle = '#ff8fb8';
    [[-27.5, -18, 9, 16], [27.5, -18, 9, 16], [0, -30, 11, 20]].forEach(t => { g.beginPath(); g.moveTo(t[0] - t[2], t[1]); g.lineTo(t[0], t[1] - t[3]); g.lineTo(t[0] + t[2], t[1]); g.closePath(); g.fill(); });
    g.restore();
    gr = g.createLinearGradient(0, HOR, 0, H);
    gr.addColorStop(0, '#c4e89a'); gr.addColorStop(1, '#8fd272');
    g.fillStyle = gr; g.fillRect(0, HOR + 18, W, H - HOR);
  }
  BGC = cvs;
}
buildBG();
loadArt();
