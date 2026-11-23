'use strict';
// ───────────── 演出（パーティクル・衝撃波・コイン・文字・カットイン） ─────────────
let Q = 1;                         // 画質係数。重い端末では自動で下がる
const parts = [], rings = [], coinsFx = [], pops = [], timers = [];
let big = null, cutin = null;
let shake = 0, zoom = 0, flash = 0, flashCol = '#fff', vig = 0, vigSpr = VIG_P;
let freeze = 0, slowT = 0, slowK = 1;
let coinDisp = 0, coinPulse = 0, coinChain = 0, coinLast = 0;
const COIN_X = 28, COIN_Y = 31;
const CONF_COLS = ['#ff6b9d', '#ffd24d', '#7be08a', '#6bc4ff', '#b58cff', '#ffffff', '#ff9a4d'];

const fmt = n => { n = Math.round(n); return n >= 100000 ? (n / 10000).toFixed(1) + '万' : n.toLocaleString(); };
function after(sec, f) { timers.push({ t: sec, f }); }
function fxReset() {
  parts.length = rings.length = coinsFx.length = pops.length = timers.length = 0;
  big = cutin = null; shake = zoom = flash = vig = freeze = slowT = 0; coinDisp = coinPulse = coinChain = 0;
}
function addPart(p) { if (parts.length < 560 * Q) parts.push(p); }

function burst(x, y, n, spr, spd, o) {
  o = o || {}; n = Math.ceil(n * Q); spd = spd || 220;
  for (let i = 0; i < n; i++) {
    const a = rnd(0, TAU), v = rnd(0.25, 1) * spd, life = rnd(0.55, 1) * (o.life || 0.9);
    addPart({
      k: 'img', spr: Array.isArray(spr) ? pick(spr) : spr, x: x + rnd(-4, 4), y: y + rnd(-4, 4),
      vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up == null ? 70 : o.up), g: o.g == null ? 260 : o.g, drag: o.drag || 0,
      life, max: life, size: rnd(0.55, 1) * (o.size || 16), rot: 0, vr: 0, add: !!o.add, grow: o.grow || 0,
    });
  }
}
function confetti(x, y, n, spd, cols) {
  n = Math.ceil(n * Q); cols = cols || CONF_COLS; spd = spd || 420;
  for (let i = 0; i < n; i++) {
    const a = rnd(0, TAU), v = rnd(0.2, 1) * spd, life = rnd(1.1, 2.1);
    addPart({ k: 'rect', col: pick(cols), x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 180, g: 420, drag: 1.3, life, max: life, w: rnd(5, 9), h: rnd(3, 6), rot: rnd(0, TAU), vr: rnd(-9, 9), fl: rnd(0, TAU) });
  }
}
function ring(x, y, col, r1, life, lw, sq) { rings.push({ x, y, r0: 6, r1: r1 || 120, life: life || 0.45, max: life || 0.45, col: col || '#fff', lw: lw || 6, sq: sq || 1 }); }
function glow(x, y, size, spr, life) { addPart({ k: 'img', spr: spr || GLOW_W, x, y, vx: 0, vy: 0, g: 0, drag: 0, life: life || 0.35, max: life || 0.35, size, rot: 0, vr: 0, add: true, grow: 0.9 }); }
function firework(x, y, rainbow) {
  glow(x, y, 170, rainbow ? GLOW_G : GLOW_P, 0.45); ring(x, y, '#fff', 105, 0.5, 5);
  burst(x, y, 20, rainbow ? HEART_RAINBOW : [HEART_PINK, HEART_PINK, SPARK_Y, SPARK_P], 340, { size: 20, drag: 1.7, g: 170, up: 0, life: 1.15 });
  burst(x, y, 10, [SPARK_W, SPARK_Y], 430, { size: 15, drag: 2.1, g: 60, up: 0, add: true });
}
function coinsTo(x, y, n, total) {
  n = clamp(Math.round(n), 1, 26); const each = total / n;
  for (let i = 0; i < n; i++) coinsFx.push({ x0: x + rnd(-16, 16), y0: y + rnd(-16, 16), cx: x + rnd(-120, 120), cy: y - rnd(70, 200), t: -i * 0.03 - rnd(0, 0.05), dur: rnd(0.5, 0.78), val: each, spin: rnd(0, TAU) });
}
function pop(text, x, y, col, size, life) {
  if (pops.length > 40) pops.shift();
  pops.push({ text, x, y, col: col || '#ff4f93', size: size || 22, life: life || 1, max: life || 1, vy: -34 });
}
function num(x, y, val, crit) {
  if (pops.length > 40) return;
  pops.push({ kind: 'num', text: '+' + fmt(val) + (crit ? '!' : ''), x: x + rnd(-20, 20), y: y + rnd(-8, 8), col: crit ? '#ff8a1a' : '#ff5f9c', size: crit ? 21 : 15, life: 0.6, max: 0.6, vy: -85 });
}
// 画面中央にドンと出す決め文字
function slam(text, o) {
  o = o || {};
  big = { text, t: 0, dur: o.dur || 1.15, y: o.y || 236, size: o.size || 46, colA: o.colA || '#fff6a8', colB: o.colB || '#ff9a1a', stroke: o.stroke || '#e0407f', rainbow: !!o.rainbow, sub: o.sub || '' };
  shake = Math.max(shake, o.shake == null ? 0.18 : o.shake);
}
const shakeIt = a => { shake = Math.max(shake, a); };
const punch = a => { zoom = Math.max(zoom, a); };
const flashIt = (col, a) => { flashCol = col; flash = Math.max(flash, a); };
const vigIt = (spr, a) => { vigSpr = spr; vig = Math.max(vig, a); };
const hitStop = s => { freeze = Math.max(freeze, s); };
function startCutin(o) { cutin = Object.assign({ t: 0, dur: 1.2, freeze: false, y: 400, h: 200, title: '', sub: '', colA: '#ff8fc0', colB: '#ff4f93', stroke: '#b02a6a' }, o); sfx('s_whoosh', 0.8); }

function fxUpdate(dt) {
  for (let i = timers.length - 1; i >= 0; i--) { const t = timers[i]; t.t -= dt; if (t.t <= 0) { timers.splice(i, 1); t.f(); } }
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.life -= dt;
    if (p.life <= 0) { parts[i] = parts[parts.length - 1]; parts.pop(); continue; }
    p.vy += p.g * dt;
    if (p.drag) { const d = Math.max(0, 1 - p.drag * dt); p.vx *= d; p.vy *= d; }
    p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
  }
  for (let i = rings.length - 1; i >= 0; i--) { rings[i].life -= dt; if (rings[i].life <= 0) rings.splice(i, 1); }
  for (let i = coinsFx.length - 1; i >= 0; i--) {
    const q = coinsFx[i]; q.t += dt;
    if (q.t >= q.dur) {
      coinsFx.splice(i, 1); coinDisp += q.val; coinPulse = 1;
      const now = performance.now() / 1000; coinChain = now - coinLast < 0.3 ? Math.min(coinChain + 1, 14) : 0; coinLast = now;
      if (!sfx('s_coin', 0.3, 1 + coinChain * 0.045, 0.045)) SYN.coin();
    }
  }
  for (let i = pops.length - 1; i >= 0; i--) { const p = pops[i]; p.life -= dt; p.y += p.vy * dt; if (p.life <= 0) pops.splice(i, 1); }
  if (big) { big.t += dt; if (big.t >= big.dur) big = null; }
  if (cutin) { cutin.t += dt; if (cutin.t >= cutin.dur) { const f = cutin.onEnd; cutin = null; if (f) f(); } }
  shake = Math.max(0, shake - dt * 1.5);
  zoom -= zoom * Math.min(1, dt * 7);
  flash = Math.max(0, flash - dt * 2.2);
  vig = Math.max(0, vig - dt * 1.1);
  coinPulse = Math.max(0, coinPulse - dt * 5);
}

// ワールド側（カメラの揺れ・ズームと一緒に動く）
function fxDrawWorld() {
  for (const r of rings) {
    const t = 1 - r.life / r.max, rad = lerp(r.r0, r.r1, easeOut(t));
    c.globalAlpha = (1 - t) * 0.9; c.strokeStyle = r.col; c.lineWidth = r.lw * (1 - t) + 1;
    c.beginPath(); c.ellipse(r.x, r.y, rad, rad * r.sq, 0, 0, TAU); c.stroke();
  }
  for (let pass = 0; pass < 2; pass++) {
    if (pass) c.globalCompositeOperation = 'lighter';
    for (const p of parts) {
      if (!!p.add !== !!pass) continue;
      const t = p.life / p.max; c.globalAlpha = t < 0.4 ? t / 0.4 : 1;
      if (p.k === 'img') {
        const s = p.size * (1 + p.grow * (1 - t));
        c.drawImage(p.spr, p.x - s / 2, p.y - s / 2, s, s);
      } else if (p.k === 'rect') {
        c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.scale(1, Math.cos(p.fl + p.life * 9));
        c.fillStyle = p.col; c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); c.restore();
      } else {                       // 逃げていく豆柴
        c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.drawImage(p.spr, -p.w / 2, -p.h / 2, p.w, p.h); c.restore();
      }
    }
  }
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
}
function drawSpeedLines(k) {
  const n = Math.ceil(18 * k * Q), cx = W / 2, cy = HOR + 170; c.fillStyle = '#fff';
  for (let i = 0; i < n; i++) {
    const a = rnd(0, TAU), r0 = rnd(200, 320), r1 = r0 + rnd(140, 340), w = rnd(0.007, 0.02);
    c.globalAlpha = rnd(0.15, 0.5) * k;
    c.beginPath(); c.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 1.5);
    c.lineTo(cx + Math.cos(a - w) * r1, cy + Math.sin(a - w) * r1 * 1.5); c.lineTo(cx + Math.cos(a + w) * r1, cy + Math.sin(a + w) * r1 * 1.5);
    c.closePath(); c.fill();
  }
  c.globalAlpha = 1;
}
function gradText(text, size, colA, colB, stroke, rainbow) {
  let fill;
  if (rainbow) { c.font = '800 ' + size + 'px ' + F; const w = c.measureText(text).width; fill = rainbowGrad(c, -w / 2, w / 2, (realT * 9) | 0); }
  else { fill = c.createLinearGradient(0, -size * 0.5, 0, size * 0.5); fill.addColorStop(0, colA); fill.addColorStop(1, colB); }
  txt(c, text, 0, 0, size, '#fff', stroke, size * 0.36);
  txt(c, text, 0, 0, size, fill, '#fff', size * 0.15);
}
// 画面側（HUD と同じく揺れない）
function fxDrawOverlay() {
  if (vig > 0) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, vig); c.drawImage(vigSpr, 0, 0, W, H); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
  if (flash > 0) { c.globalAlpha = Math.min(0.75, flash); c.fillStyle = flashCol; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  for (const q of coinsFx) {
    if (q.t < 0) continue;
    const u = q.t / q.dur, e = u * u, m = 1 - e;
    const x = m * m * q.x0 + 2 * m * e * q.cx + e * e * COIN_X, y = m * m * q.y0 + 2 * m * e * q.cy + e * e * COIN_Y;
    const s = lerp(22, 15, u), sx = Math.abs(Math.cos(q.spin + q.t * 13)) * 0.8 + 0.2;
    c.drawImage(COIN, x - s * sx / 2, y - s / 2, s * sx, s);
  }
  for (const p of pops) {
    const t = 1 - p.life / p.max, s = t < 0.14 ? easeBack(t / 0.14) : 1;
    c.globalAlpha = clamp(p.life / (p.max * 0.35), 0, 1);
    if (p.kind === 'num') txt(c, p.text, clamp(p.x, 30, W - 30), p.y, p.size * s, '#fff', p.col, 4);
    else txt(c, p.text, clamp(p.x, 70, W - 70), p.y, p.size * s, '#fff', p.col, Math.max(5, p.size * 0.26));
  }
  c.globalAlpha = 1;
  if (big) {
    const b = big, t = b.t, d = b.dur, out = Math.max(0, t - (d - 0.25));
    const s = t < 0.16 ? lerp(2.7, 1, easeOut(t / 0.16)) : 1 + Math.sin((t - 0.16) * 10) * 0.025;
    c.save(); c.globalAlpha = clamp(t < 0.07 ? t / 0.07 : 1 - out / 0.25, 0, 1);
    c.translate(W / 2 + 10, b.y - out * 90); c.rotate(-0.05); c.scale(s, s);
    c.font = '800 ' + b.size + 'px ' + F; const fit = Math.min(1, (W - 84) / c.measureText(b.text).width); c.scale(fit, fit);
    gradText(b.text, b.size, b.colA, b.colB, b.stroke, b.rainbow);
    if (b.sub) txt(c, b.sub, 0, b.size * 0.92, b.size * 0.42, '#fff', b.stroke, 6);
    c.restore();
  }
}
// カットイン：斜めの帯にキャラの顔と決め文字
function drawCutin() {
  const q = cutin; if (!q) return;
  const t = q.t, d = q.dur, e = easeOut(clamp(t < 0.18 ? t / 0.18 : t > d - 0.16 ? (d - t) / 0.16 : 1, 0, 1));
  c.fillStyle = 'rgba(70,10,60,' + 0.45 * e + ')'; c.fillRect(0, 0, W, H);
  const bh = q.h * e, tilt = -0.11;
  c.save(); c.translate(W / 2, q.y); c.rotate(tilt);
  const gr = c.createLinearGradient(0, -bh / 2, 0, bh / 2); gr.addColorStop(0, q.colA); gr.addColorStop(1, q.colB);
  c.fillStyle = gr; c.fillRect(-W, -bh / 2, W * 2, bh);
  c.save(); c.beginPath(); c.rect(-W, -bh / 2, W * 2, bh); c.clip();
  c.fillStyle = 'rgba(255,255,255,.3)';
  for (let i = 0; i < 16; i++) {
    const y = (hash(i) - 0.5) * bh, w = 60 + hash(i + 40) * 170;
    const x = ((hash(i + 80) * 900 - t * (700 + hash(i + 9) * 900)) % 900 + 900) % 900 - 450;
    c.fillRect(x, y, w, 2 + hash(i + 3) * 4);
  }
  const im = art(q.img);
  if (im) {
    const ph = q.ph || 380, pw = ph * im.w / im.h;
    c.rotate(-tilt);
    c.drawImage(im.img, (q.px == null ? 108 : q.px) + (1 - e) * 320 - t * 14 - pw / 2, -q.h / 2 + (q.py == null ? -22 : q.py), pw, ph);
  }
  c.restore();
  c.fillStyle = '#fff'; c.fillRect(-W, -bh / 2 - 5, W * 2, 5); c.fillRect(-W, bh / 2, W * 2, 5);
  c.fillStyle = q.rim || '#ffe36e'; c.fillRect(-W, -bh / 2 - 9, W * 2, 3); c.fillRect(-W, bh / 2 + 6, W * 2, 3);
  c.globalAlpha = e;
  const lines = q.title.split('\n'), size = q.size || 46, tx = -112 - (1 - e) * 280 + t * 12;
  if (q.sub) txt(c, q.sub, tx, -q.h / 2 + 30, 19, '#fff', q.stroke, 6);
  lines.forEach((ln, i) => {
    c.save(); c.translate(tx, (i - (lines.length - 1) / 2) * size * 1.08 + (q.sub ? 14 : 0));
    c.font = '800 ' + size + 'px ' + F; const fit = Math.min(1, 216 / c.measureText(ln).width); c.scale(fit, fit);
    gradText(ln, size, q.tA || '#ffffff', q.tB || '#fff0a8', q.stroke, q.rainbow);
    c.restore();
  });
  c.restore(); c.globalAlpha = 1;
}
