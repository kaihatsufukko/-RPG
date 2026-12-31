'use strict';
// ───────────── きせかえ（見た目だけ。強さは変わらない） ─────────────
function skin(draw) { const [cvs, g] = mk(40, 40, 3); g.translate(20, 20); g.lineJoin = g.lineCap = 'round'; draw(g); return cvs; }
function skinFill(g, path, c1, c2) { const gr = g.createLinearGradient(0, -14, 0, 14); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.shadowColor = c2; g.shadowBlur = 5; path(); g.fillStyle = gr; g.fill(); g.shadowBlur = 0; g.lineWidth = 1.7; g.strokeStyle = 'rgba(255,255,255,.95)'; g.stroke(); }
function hat(draw) { const [cvs, g] = mk(64, 64, 3); g.translate(32, 50); g.lineJoin = g.lineCap = 'round'; draw(g); return cvs; }   // 原点＝頭のてっぺん
const WEAR = [
  { id: 'h_star', t: 'h', n: 'ほし', p: 8000, s: skin(g => skinFill(g, () => star(g, 0, 1, 14), '#fff0a0', '#ffb02e')) },
  { id: 'h_paw', t: 'h', n: 'にくきゅう', p: 12000, s: skin(g => { skinFill(g, () => ell(g, 0, 0, 14, 14), '#ffd3e4', '#ff8fbc'); paw(g, 0, 1, 9.5, '#fff'); }) },
  { id: 'h_note', t: 'h', n: 'おんぷ', p: 16000, s: skin(g => { skinFill(g, () => ell(g, 0, 0, 14, 14), '#e2c8ff', '#a05cf0'); g.fillStyle = g.strokeStyle = '#fff'; g.lineWidth = 2.6; ell(g, -3, 5, 4, 3, -0.4); g.fill(); g.beginPath(); g.moveTo(0.6, 4); g.lineTo(0.6, -8); g.quadraticCurveTo(7, -6, 6, 0); g.stroke(); }) },
  { id: 'h_flower', t: 'h', n: 'おはな', p: 20000, s: skin(g => { g.shadowColor = '#ff8fb8'; g.shadowBlur = 4; g.fillStyle = '#ff9ec4'; g.strokeStyle = '#fff'; g.lineWidth = 1.4; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * TAU / 5; ell(g, Math.cos(a) * 7.5, Math.sin(a) * 7.5, 6, 6); g.fill(); g.stroke(); } g.shadowBlur = 0; g.fillStyle = '#ffe066'; ell(g, 0, 0, 5, 5); g.fill(); }) },
  { id: 'h_berry', t: 'h', n: 'いちご', p: 28000, s: skin(g => { skinFill(g, () => { g.beginPath(); g.moveTo(0, 14); g.bezierCurveTo(-8, 10, -14, 0, -11, -7); g.quadraticCurveTo(0, -12, 11, -7); g.bezierCurveTo(14, 0, 8, 10, 0, 14); g.closePath(); }, '#ff7a86', '#e8283f'); g.fillStyle = '#ffe9a0'; [[-5, -2], [4, -3], [0, 3], [-3, 7], [6, 3]].forEach(q => { ell(g, q[0], q[1], 1, 1.5); g.fill(); }); g.fillStyle = '#5fc45a'; for (let i = -1; i <= 1; i++) { ell(g, i * 5, -9.5 - (i ? 0 : 1.5), 4, 2.4, i * 0.5); g.fill(); } }) },
  { id: 'h_bone', t: 'h', n: 'ホネ', p: 36000, s: skin(g => { g.rotate(-0.6); g.shadowColor = '#d8a878'; g.shadowBlur = 4; g.fillStyle = '#fffaf0'; g.strokeStyle = '#d8a878'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(-8, -3.4); g.lineTo(8, -3.4); g.arc(11, -4.6, 4.2, 2.6, 0.9); g.arc(11, 4.6, 4.2, -0.9, -2.6); g.lineTo(-8, 3.4); g.arc(-11, 4.6, 4.2, -0.6, -2.2 + Math.PI * 2); g.arc(-11, -4.6, 4.2, 2.2, 0.6 + Math.PI * 2); g.closePath(); g.fill(); g.stroke(); }) },
  { id: 'h_gem', t: 'h', n: 'ほうせき', p: 60000, s: skin(g => { skinFill(g, () => { g.beginPath(); g.moveTo(0, 14); g.lineTo(-14, -3); g.lineTo(-8, -11); g.lineTo(8, -11); g.lineTo(14, -3); g.closePath(); }, '#c8f4ff', '#3fb8f5'); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-14, -3); g.lineTo(14, -3); g.moveTo(-5, -3); g.lineTo(0, 14); g.lineTo(5, -3); g.lineTo(0, -11); g.closePath(); g.stroke(); }) },
  { id: 't_ribbon', t: 't', n: 'リボン', p: 8000, s: hat(g => { g.fillStyle = '#ff5f9c'; g.strokeStyle = '#c0306f'; g.lineWidth = 2; for (let s = -1; s <= 1; s += 2) { g.beginPath(); g.moveTo(0, -6); g.quadraticCurveTo(s * 12, -24, s * 23, -17); g.quadraticCurveTo(s * 26, -5, s * 21, 3); g.quadraticCurveTo(s * 11, 6, 0, -4); g.closePath(); g.fill(); g.stroke(); } g.fillStyle = '#ff9ec4'; ell(g, 0, -6, 6.5, 7); g.fill(); g.stroke(); }) },
  { id: 't_party', t: 't', n: 'パーティー', p: 12000, s: hat(g => { g.save(); g.beginPath(); g.moveTo(-14, 2); g.lineTo(0, -36); g.lineTo(14, 2); g.quadraticCurveTo(0, 7, -14, 2); g.closePath(); g.fillStyle = '#6bc4ff'; g.fill(); g.clip(); g.fillStyle = '#ffe066'; for (let i = 0; i < 4; i++) { g.save(); g.translate(0, -30 + i * 13); g.rotate(-0.35); g.fillRect(-30, 0, 60, 5); g.restore(); } g.restore(); g.strokeStyle = '#2f7fe0'; g.lineWidth = 2; g.beginPath(); g.moveTo(-14, 2); g.lineTo(0, -36); g.lineTo(14, 2); g.stroke(); g.fillStyle = '#ff6fa8'; ell(g, 0, -37, 6, 6); g.fill(); g.fillStyle = '#fff'; for (let i = -2; i <= 2; i++) { ell(g, i * 6.3, 3.5 - Math.abs(i) * 0.6, 4, 3.6); g.fill(); } }) },
  { id: 't_flower', t: 't', n: 'はなかんむり', p: 16000, s: hat(g => { g.strokeStyle = '#5fae52'; g.lineWidth = 6; g.beginPath(); g.ellipse(0, 0, 23, 7, 0, 0, TAU); g.stroke(); [[-21, -1, '#ff8fb8'], [-11, 5, '#fff'], [1, 7, '#ffd24d'], [13, 5, '#ff8fb8'], [22, -1, '#b99cff'], [-9, -7, '#ffd24d'], [6, -8, '#fff']].forEach(q => { g.fillStyle = q[2]; for (let i = 0; i < 5; i++) { const a = i * TAU / 5; ell(g, q[0] + Math.cos(a) * 3.8, q[1] + Math.sin(a) * 3.8, 3.2, 3.2); g.fill(); } g.fillStyle = '#ffb02e'; ell(g, q[0], q[1], 2.2, 2.2); g.fill(); }); }) },
  { id: 't_straw', t: 't', n: 'むぎわら', p: 20000, s: hat(g => { g.strokeStyle = '#c98f3a'; g.lineWidth = 2; g.fillStyle = '#ffdf8a'; ell(g, 0, 1, 29, 8.5); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-16, 0); g.quadraticCurveTo(-15, -21, 0, -21); g.quadraticCurveTo(15, -21, 16, 0); g.quadraticCurveTo(0, 5, -16, 0); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#f0455a'; g.beginPath(); g.moveTo(-16.3, -2); g.quadraticCurveTo(0, 4, 16.3, -2); g.lineTo(15.6, -8); g.quadraticCurveTo(0, -3, -15.6, -8); g.closePath(); g.fill(); }) },
  { id: 't_chef', t: 't', n: 'コック', p: 28000, s: hat(g => { g.fillStyle = '#fff'; g.strokeStyle = '#b8a8c8'; g.lineWidth = 2; g.beginPath(); g.moveTo(-13, 3); g.lineTo(-14, -11); g.bezierCurveTo(-28, -16, -21, -34, -9, -29); g.bezierCurveTo(-5, -40, 7, -40, 10, -29); g.bezierCurveTo(22, -34, 28, -16, 14, -11); g.lineTo(13, 3); g.quadraticCurveTo(0, 7, -13, 3); g.closePath(); g.fill(); g.stroke(); g.strokeStyle = '#d8cce4'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-14, -10); g.quadraticCurveTo(0, -6, 14, -10); g.moveTo(-5, -14); g.lineTo(-6, -22); g.moveTo(5, -14); g.lineTo(6, -22); g.stroke(); }) },
  { id: 't_witch', t: 't', n: 'まほう', p: 36000, s: hat(g => { g.fillStyle = '#6a45c0'; g.strokeStyle = '#3f2480'; g.lineWidth = 2; ell(g, 0, 1, 29, 8); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-16, -1); g.quadraticCurveTo(-8, -22, 10, -42); g.quadraticCurveTo(10, -22, 16, -1); g.quadraticCurveTo(0, 5, -16, -1); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#ffd24d'; g.beginPath(); g.moveTo(-15.4, -3); g.quadraticCurveTo(0, 3, 15.6, -3); g.lineTo(14.2, -9); g.quadraticCurveTo(0, -4, -13, -9); g.closePath(); g.fill(); star(g, 1, -18, 5.5); g.fill(); }) },
  { id: 't_crown', t: 't', n: 'おうかん', p: 60000, s: hat(g => { const gr = g.createLinearGradient(0, -26, 0, 5); gr.addColorStop(0, '#fff3a8'); gr.addColorStop(1, '#ffb02e'); g.fillStyle = gr; g.strokeStyle = '#c07a08'; g.lineWidth = 2; g.beginPath(); g.moveTo(-18, 2); g.lineTo(-22, -20); g.lineTo(-10, -9); g.lineTo(0, -27); g.lineTo(10, -9); g.lineTo(22, -20); g.lineTo(18, 2); g.quadraticCurveTo(0, 7, -18, 2); g.closePath(); g.fill(); g.stroke(); [[-22, -21, '#6bc4ff'], [0, -28, '#ff5f9c'], [22, -21, '#6bc4ff']].forEach(q => { g.fillStyle = q[2]; ell(g, q[0], q[1], 3.6, 3.6); g.fill(); g.stroke(); }); g.fillStyle = '#ff5f9c'; heartPath(g, 0, -4, 4.5); g.fill(); }) },
];
const wearBy = id => WEAR.find(w => w.id === id);
const owns = id => save.x.own.includes(id);
let shotSpr = null, hatSpr = null;                    // いま つけている ハートと ぼうし
function wearOn() { const h = wearBy(save.x.h), t = wearBy(save.x.t); shotSpr = h ? h.s : null; hatSpr = t ? t.s : null; }
function giveWear() { const rest = WEAR.filter(w => !owns(w.id)); if (!rest.length) return null; const w = pick(rest); save.x.own.push(w.id); save.x.nw = 1; return w; }
function drawHat(x, y, h) { if (hatSpr) { const s = h * 0.8; c.drawImage(hatSpr, x - s / 2, y - s * 50 / 64, s, s); } }

// ───────────── タイミングの輪（きゅんショット / きゅんチャレンジで共通） ─────────────
// ちぢむ輪が ハートに ぴったり重なった瞬間が満点。重なる時こくは音でも知らせる
function newRing(dur, x, y, okw) { return { t: 0, dur, x, y, okw, tap: null, n: 0 }; }
function ringTick(r, dt) { r.t += dt; const beat = r.dur / 3; while (r.n < 3 && r.t >= beat * (r.n + 1)) { r.n++; if (r.n < 3) tone(660, 0.09, 'triangle', 0.12); else tone(1320, 0.16, 'triangle', 0.13); } }
// パーフェクト（ぴったり）は、ふつうの せいこうの 3ばい
const ringJudge = (r, t) => { const e = Math.abs(t - r.dur); return e <= DF.just ? 2 : e <= r.okw ? 1 : 0; };
function drawRing(r, label) {
  const R0 = 62, k = r.t / r.dur, rad = Math.max(8, R0 + (1 - k) * 170), near = Math.abs(r.t - r.dur) <= DF.just;
  c.save(); c.translate(r.x, r.y);
  c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.6; c.drawImage(GLOW_P, -150, -150, 300, 300); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  const b = 1 + Math.max(0, 1 - Math.abs(r.t - r.dur) / 0.16) * 0.22;
  c.save(); c.scale(b, b); c.drawImage(near ? HEART_GOLD : HEART_PINK, -70, -70, 140, 140); c.restore();
  c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 7; ell(c, 0, 0, R0, R0); c.stroke(); c.strokeStyle = '#ff4f93'; c.lineWidth = 3; ell(c, 0, 0, R0, R0); c.stroke();
  c.globalAlpha = clamp(r.t / 0.15, 0, 1) * (k > 1 ? clamp(1 - (r.t - r.dur) / 0.35, 0, 1) : 1);
  c.strokeStyle = '#fff'; c.lineWidth = 13; ell(c, 0, 0, rad, rad); c.stroke(); c.strokeStyle = near ? '#ffcf3e' : '#5fb8ff'; c.lineWidth = 7; ell(c, 0, 0, rad, rad); c.stroke();
  c.globalAlpha = 1;
  if (label) { txt(c, label, 0, 128, 22, '#fff', '#c93a78', 7); txt(c, 'わが ハートに かさなったら タップ！', 0, 158, 15, '#fff', '#c93a78', 5); }
  c.restore();
}

// ───────────── たからばこ（クリアのごほうび） ─────────────
// 必ず何か出る。大あたりは 約20回に1回、30回めまでには必ず出る。お金はいっさい使わない
const BOX_BIG = 0.05, BOX_MID = 0.25, BOX_PITY = 30;
let box = null;
function newBox() { box = { ph: 'wait', t: 0, tier: 0, pot: 0, base: 0, wear: null, round: 0, ring: null, res: 0, tick: 0, pk: pocketEnd }; sfx('s_sparkle', 0.8); }
function rollBox() {
  const q = save.x.ch, r = Math.random(); q[0]++; q[1]++;
  box.tier = q[1] >= BOX_PITY || r < BOX_BIG ? 2 : r < BOX_BIG + BOX_MID ? 1 : 0;
  if (box.tier === 2) { q[1] = 0; box.wear = giveWear(); }
  box.base = box.pot = Math.round((box.tier === 2 ? (box.wear ? 4000 : 9000) : box.tier === 1 ? rnd(900, 1500) : rnd(200, 420)) * (1 + ST.id * 0.06) * DF.coin / 10) * 10 + box.pk;
  persist();
}
function openBox() { box.ph = 'open'; box.t = 0; const T3 = box.tier === 2, y = 400; flashIt(T3 ? '#fff3b0' : '#ffe3f0', T3 ? 0.8 : 0.45); shakeIt(T3 ? 0.6 : 0.25); punch(T3 ? 0.1 : 0.04); ring(W / 2, y, '#fff', 260, 0.6, 9); burst(W / 2, y, T3 ? 50 : 22, [SPARK_Y, STAR5, SPARK_W], 460, { size: 22, add: false }); confetti(W / 2, y, T3 ? 130 : 40, 560); if (T3) { sfx('s_jackpot', 0.9); voice('v_jackpot', 5); for (let i = 0; i < 6; i++) after(i * 0.18, () => firework(rnd(50, W - 50), rnd(160, 420), true)); } else { sfx('s_puppies', 0.6); SYN.good(); } }
function boxTake() {
  const v = box.pot; coins += v; save.coins = bank0 + coins; persist(); coinsTo(W / 2, 400, 24, v); SYN.fanfare(); box.ph = 'gone'; box.t = 0;
}
function boxUpdate(dt) {
  const b = box; b.t += dt;
  if (b.ph === 'shake') {                        // ガタガタ…と ゆれて 期待を高める（約2秒。タップで とばせる）
    b.tick -= dt; if (b.tick <= 0) { b.tick = 0.34 - b.t * 0.11; tone(300 + b.t * 160, 0.05, 'square', 0.05); tone(200 + b.t * 90, 0.06, 'triangle', 0.08); shakeIt(0.06 + b.t * 0.06); }
    if (b.t >= 2) openBox();
  } else if (b.ph === 'open') { if (b.t > (b.tier === 2 ? 1.5 : 0.9)) { b.ph = 'pot'; b.t = 0; } }
  else if (b.ph === 'ring') { ringTick(b.ring, dt); if (b.ring.t > b.ring.dur + b.ring.okw + 0.05) boxJudge(0); }
  else if (b.ph === 'res') { if (b.t > (b.res ? 1 : 1.6)) { if (b.res) { b.ph = 'pot'; b.t = 0; } else box = null; } }
  else if (b.ph === 'gone' && b.t > 0.75) box = null;
}
function boxJudge(r) {
  const b = box; b.res = r; b.ph = 'res'; b.t = 0;
  if (r) { b.pot = Math.round(b.pot * (r === 2 ? 2.5 : 1.5) / 10) * 10; b.round++; flashIt(r === 2 ? '#fff3b0' : '#ffd0e4', 0.5); shakeIt(0.25); ring(W / 2, 330, '#fff', 260, 0.5, 9); burst(W / 2, 330, 26, HEART_RAINBOW, 420, { size: 26 }); if (r === 2) { sfx('s_jackpot', 0.7); SYN.perfect(); confetti(W / 2, 330, 70, 520); } else SYN.good(); }
  else { b.pot = 0; shakeIt(0.4); sfx('s_bad', 0.7) || SYN.bad(); }
}
const BOX_ROUNDS = 3;
function boxTap(x, y, t) {
  const b = box;
  if (b.ph === 'wait') { if (b.t > 0.35) { b.ph = 'shake'; b.t = 0; rollBox(); SYN.item(); } }
  else if (b.ph === 'shake') { if (b.t > 0.25) openBox(); }
  else if (b.ph === 'open') { if (b.t > 0.35) { b.ph = 'pot'; b.t = 0; } }
  else if (b.ph === 'pot') {
    if (b.t < 0.2 || y < 548 || y > 632) return;
    if (b.round >= BOX_ROUNDS ? x > 100 && x < 350 : x > 34 && x < 216) boxTake();
    else if (b.round < BOX_ROUNDS && x > 234 && x < 416) { b.ph = 'ring'; b.t = 0; b.ring = newRing([1.3, 1.08, 0.92][b.round], W / 2, 330, [0.2, 0.17, 0.14][b.round]); SYN.item(); }
  } else if (b.ph === 'ring') { const tt = b.ring.t + (t || 0); if (tt > 0.3) boxJudge(ringJudge(b.ring, tt)); }
}
const BOX_COL = [['#d99a5a', '#a8672f', '#6e3f18', 'きの はこ'], ['#dfe8f5', '#9fb2cc', '#56688a', 'ぎんの はこ'], ['#ffe98a', '#ffb42e', '#a86400', 'きんの はこ']];
function drawBox(x, y, s, tier, open, rot) {
  const C = BOX_COL[tier]; c.save(); c.translate(x, y); c.rotate(rot || 0); c.scale(s, s); c.lineJoin = 'round';
  c.fillStyle = 'rgba(90,30,70,.25)'; ell(c, 0, 4, 86, 13); c.fill();
  const lid = () => { c.beginPath(); c.moveTo(-76, 0); c.lineTo(-76, -18); c.quadraticCurveTo(-74, -52, -40, -54); c.lineTo(40, -54); c.quadraticCurveTo(74, -52, 76, -18); c.lineTo(76, 0); c.closePath(); };
  if (open > 0) {                                // ふたの うらと、中からの光
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.8 * open; c.translate(0, -74); c.rotate(realT * 0.6); c.drawImage(BURST, -190, -190, 380, 380); c.restore();
    c.save(); c.translate(0, -76 - 26 * open); c.scale(1, 1 - 0.45 * open); c.fillStyle = C[2]; c.strokeStyle = '#fff'; c.lineWidth = 6; lid(); c.fill(); c.stroke(); c.restore();
    c.fillStyle = '#fff6c0'; ell(c, 0, -78, 68, 15); c.fill();
  }
  const gr = c.createLinearGradient(0, -80, 0, 0); gr.addColorStop(0, C[0]); gr.addColorStop(1, C[1]);
  c.fillStyle = gr; c.strokeStyle = '#fff'; c.lineWidth = 6; rr(c, -72, -78, 144, 78, 12); c.fill(); c.stroke();
  c.fillStyle = C[2]; c.fillRect(-72, -46, 144, 7); c.fillRect(-52, -76, 9, 74); c.fillRect(43, -76, 9, 74);
  if (!(open > 0)) { c.save(); c.translate(0, -74); const g2 = c.createLinearGradient(0, -54, 0, 0); g2.addColorStop(0, '#fff'); g2.addColorStop(0.25, C[0]); g2.addColorStop(1, C[1]); c.fillStyle = g2; lid(); c.fill(); c.stroke(); c.fillStyle = C[2]; c.fillRect(-52, -52, 9, 51); c.fillRect(43, -52, 9, 51); c.restore(); }
  c.fillStyle = '#ff5f9c'; c.strokeStyle = '#fff'; c.lineWidth = 4; heartPath(c, 0, open > 0 ? -58 : -68, 19); c.fill(); c.stroke();
  c.restore();
}
function bigBtn(x, y, w, h, c1, c2, str, sub, pulse) {
  c.save(); c.translate(x + w / 2, y + h / 2); if (pulse) { const s = 1 + Math.sin(realT * 5) * 0.035; c.scale(s, s); }
  c.fillStyle = 'rgba(150,40,90,.28)'; rr(c, -w / 2, -h / 2 + 5, w, h, h / 2.4); c.fill();
  const gr = c.createLinearGradient(0, -h / 2, 0, h / 2); gr.addColorStop(0, c1); gr.addColorStop(1, c2); c.fillStyle = gr; c.strokeStyle = '#fff'; c.lineWidth = 4; rr(c, -w / 2, -h / 2, w, h, h / 2.4); c.fill(); c.stroke();
  let fs = 23; c.font = '800 23px ' + F; const tw = c.measureText(str).width; if (tw > w - 26) fs = 23 * (w - 26) / tw;
  txt(c, str, 0, sub ? -11 : 1, fs, '#fff', 'rgba(110,20,70,.55)', 5); if (sub) txt(c, sub, 0, 17, 13.5, '#fff', 'rgba(110,20,70,.55)', 4); c.restore();
}
function drawBoxScene() {
  const b = box, a = b.ph === 'gone' ? 1 - clamp(b.t / 0.5, 0, 1) : b.ph === 'wait' ? clamp(b.t / 0.3, 0, 1) : 1;
  c.save(); c.globalAlpha = a; c.fillStyle = 'rgba(110,30,85,.72)'; c.fillRect(0, 0, W, H);
  if (b.ph === 'wait') {
    const u = easeOut(clamp(b.t / 0.4, 0, 1)), hop = Math.abs(Math.sin(b.t * 4)) * 16;
    c.save(); c.translate(W / 2, 360); c.rotate(realT * 0.4); c.globalAlpha = 0.4 * a; c.drawImage(BURST, -300, -300, 600, 600); c.restore(); c.globalAlpha = a;
    drawBox(W / 2, 440 - hop - (1 - u) * 400, 1.25, 0, 0, Math.sin(b.t * 8) * 0.03);
    c.save(); c.translate(W / 2, 208); gradText('クリアの ごほうび！', 34, '#fff9c0', '#ffb02e', '#c04a10', false); c.restore();
    if (b.pk) { c.fillStyle = 'rgba(255,255,255,.94)'; c.strokeStyle = '#ffb02e'; c.lineWidth = 3; rr(c, W / 2 - 160, 590, 320, 38, 19); c.fill(); c.stroke(); txt(c, 'ポケットの おたから ' + fmt(b.pk) + ' も 入ったよ', W / 2, 610, 15, '#b8640a', null, 0); }
    txt(c, 'タップで あけよう', W / 2, 520, 24, '#fff', '#c93a78', 7);
    txt(c, 'かならず なにか でるよ ・ ' + (save.x.ch[1] >= BOX_PITY - 1 ? 'つぎは ぜったい 大あたり！' : '大あたりは あと ' + (BOX_PITY - save.x.ch[1]) + 'かいまでに かならず'), W / 2, 556, 14, '#ffe3f0', 'rgba(90,20,60,.8)', 4);
  } else if (b.ph === 'shake') {
    const p = b.t / 2, am = 0.03 + p * 0.1;
    if (b.tier && b.t > 0.9) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = (b.t - 0.9) * 0.7; const s = 340 + Math.sin(realT * 14) * 40; c.drawImage(b.tier === 2 ? GLOW_G : GLOW_W, W / 2 - s / 2, 370 - s / 2, s, s); c.restore(); }
    drawBox(W / 2 + Math.sin(b.t * 47) * 6 * p, 440, 1.25 + p * 0.12, 0, 0, Math.sin(b.t * 38) * am);
    txt(c, ['ガタ…', 'ガタガタ…', 'ガタガタガタ…！'][Math.min(2, (b.t * 1.5) | 0)], W / 2, 250 + rnd(-3, 3) * p, 30, '#fff', '#c93a78', 8);
  } else if (b.ph === 'open' || b.ph === 'pot') {
    const o = b.ph === 'open' ? easeOut(clamp(b.t / 0.25, 0, 1)) : 1;
    drawBox(W / 2, 500, 1.15, b.tier, o);
    c.save(); c.translate(W / 2, 168); gradText(['コインが でてきた！', 'やったね！ ぎんの はこ', '大あたり！！'][b.tier], b.tier === 2 ? 46 : 31, '#fff9c0', '#ffb02e', '#c04a10', b.tier === 2); c.restore();
    const rise = easeOut(o);
    if (b.wear) { const s = (b.wear.t === 'h' ? 100 : 130) * rise; c.save(); c.translate(W / 2 - 92, 316 + Math.sin(realT * 3) * 5); c.rotate(Math.sin(realT * 2) * 0.08); c.drawImage(b.wear.s, -s / 2, -s / 2, s, s); c.restore(); txt(c, 'きせかえ', W / 2 - 92, 236, 16, '#fff', '#7a4ad0', 5); txt(c, '「' + b.wear.n + '」', W / 2 - 92, 258, 19, '#fff6a8', '#7a4ad0', 5); }
    const cx = b.wear ? W / 2 + 92 : W / 2; c.drawImage(COIN, cx - 34 * rise, 262, 68 * rise, 68 * rise);
    if (o >= 1) txt(c, '+' + fmt(b.pot), cx, 356, 36, '#ffe36e', '#a85c00', 8);
    if (b.ph === 'pot') {
      if (b.round < BOX_ROUNDS) {
        txt(c, b.round ? 'まだ いけるかも…？ いま もらうのも あり！' : 'コインは まだ もらっていないよ。どうする？', W / 2, 528, 14.5, '#fff', 'rgba(90,20,60,.85)', 5);
        bigBtn(34, 556, 182, 68, '#7be0a0', '#35b26a', 'もらう！', '+' + fmt(b.pot) + ' かくてい');
        bigBtn(234, 556, 182, 68, '#ffb36b', '#ff6a3d', 'チャレンジ！', 'せいこうで 1.5〜2.5ばい', true);
        txt(c, 'しっぱいすると この コインは なくなるよ（' + (b.round + 1) + ' / ' + BOX_ROUNDS + 'かいめ）', W / 2, 648, 13, '#ffd6e6', 'rgba(90,20,60,.85)', 4);
      } else { txt(c, 'チャレンジ だいせいこう！', W / 2, 528, 17, '#fff', 'rgba(90,20,60,.85)', 5); bigBtn(110, 556, 230, 68, '#7be0a0', '#35b26a', 'もらう！', '+' + fmt(b.pot), true); }
    }
  } else if (b.ph === 'ring') { drawRing(b.ring, 'きゅんチャレンジ！'); c.drawImage(COIN, W / 2 - 78, 118, 34, 34); txt(c, fmt(b.pot) + ' → ×2.5', W / 2 - 36, 136, 26, '#ffe36e', '#a85c00', 6, 'left'); }
  else if (b.ph === 'res') {
    c.save(); c.translate(W / 2, 300); const s = easeBack(clamp(b.t / 0.25, 0, 1)); c.scale(s, s);
    gradText(b.res === 2 ? 'パーフェクト！！' : b.res ? 'せいこう！' : 'あ〜っ！', b.res === 2 ? 46 : 44, b.res ? '#fff9c0' : '#e8def8', b.res ? '#ffb02e' : '#a08ad0', b.res ? '#c04a10' : '#5a3aa0', b.res === 2); c.restore();
    txt(c, b.res ? (b.res === 2 ? '×2.5' : '×1.5') + '   +' + fmt(b.pot) : 'コインは にげちゃった…', W / 2, 372, b.res ? 30 : 21, b.res ? '#ffe36e' : '#fff', b.res ? '#a85c00' : '#5a3aa0', 7);
    if (!b.res) txt(c, b.wear ? 'きせかえ「' + b.wear.n + '」は ちゃんと もらえたよ' : 'ステージで あつめたコインは そのままだよ', W / 2, 410, 14.5, '#fff', '#5a3aa0', 5);
  }
  c.restore(); c.globalAlpha = 1;
}

// ───────────── ゴースト（自分のベストプレイ） ─────────────
// いちばん はやく クリアした時の きろく。150 すすむごとに「横の位置・かかった時間・頭数」、ボス戦は 1/10 ごとの時こくを 短い文字列にしてとっておく
const GH_STEP = 150;
function packGhost(a, b) {                                // 時間は 0.05秒きざみ
  let pn = -1, pt = 0; const T0 = 20, z = v => { v = Math.max(0, Math.min(1295, Math.round(v))); return (v < 36 ? '0' : '') + v.toString(36); };
  return a.map(q => { const x = clamp(Math.round((q[0] + 175) / 10), 0, 35).toString(36), dt = Math.round(q[2] * T0) - pt, s = x + z(dt) + (q[1] === pn ? '' : q[1].toString(36)); pt += Math.max(0, Math.min(1295, dt)); pn = q[1]; return s; }).join(',') + ';' + b.map(t => Math.round(t * T0).toString(36)).join(',');
}
function openGhost(g) {                                   // 道の長さが 変わっていたら（ステージを 作りなおした時）つかわない
  if (!g || g[2] !== Math.round(BOSS_D)) return null;
  try {
    let n = 1, t = 0; const [a, b] = g[1].split(';'), A = a.split(',').map(q => { if (q.length > 3) n = parseInt(q.slice(3), 36); t += parseInt(q.slice(1, 3), 36); return [parseInt(q[0], 36) * 10 - 175, n, t / 20]; }), Bt = (b || '').split(',').filter(Boolean).map(v => parseInt(v, 36) / 20);
    return A.length > 2 && !A.concat(Bt.map(v => [v, v, v])).some(q => q.some(v => !(v >= -200))) ? { a: A, b: Bt, t: g[0] } : null;
  } catch (e) { return null; }
}
function ghostNow() {                                     // ベストの自分が、いまと おなじ時間に いた場所
  const a = gho.a; if (runT >= a[a.length - 1][2]) return null; ghI = clamp(ghI, 0, a.length - 2);
  while (ghI > 0 && a[ghI][2] > runT) ghI--; while (ghI < a.length - 2 && a[ghI + 1][2] <= runT) ghI++;
  const p = a[ghI], q = a[ghI + 1], u = clamp((runT - p[2]) / Math.max(0.01, q[2] - p[2]), 0, 1); return { x: lerp(p[0], q[0], u), n: p[1], d: (ghI + u) * GH_STEP };
}
function ghostRoad(d) { const a = gho.a, i = clamp(d / GH_STEP, 0, a.length - 1.001), k = Math.floor(i); return lerp(a[k][2], a[k + 1][2], i - k); }                  // ベストの時、道のりが d の所を 通った時こく
function ghostBossAt(p) { const b = gho.b, i = clamp(p, 0, 1) * (b.length - 1), k = Math.min(b.length - 2, Math.floor(i)); return lerp(b[k], b[k + 1], i - k); }          // ベストの時、ボスのゲージが p まで すすんだ時こく（b[0] は ボスに 会った時）
function ghostBoss(t) { const b = gho.b; if (b.length < 2 || t <= b[0]) return 0; for (let i = 1; i < b.length; i++) if (t < b[i]) return (i - 1 + (t - b[i - 1]) / Math.max(0.1, b[i] - b[i - 1])) / (b.length - 1); return 1; }
const ghostGap = () => boss && boss.arrived ? (gho.b.length > 1 ? ghostBossAt(boss.love / boss.hp) - runT : null) : ghostRoad(dist) - runT;        // ＋なら いまの方が はやい
const fmtT = s => { s = Math.max(0, Math.round(s * 10) / 10); const m = Math.floor(s / 60), r = (s - m * 60).toFixed(1); return m + ':' + (r.length < 4 ? '0' : '') + r; };

// ───────────── きせかえの画面 ─────────────
let dTab = 0, dBuy = '';
const D_TABS = ['ハート', 'ぼうし', 'くみあわせ'];
const wearList = t => [{ id: '', t, n: 'なし' }].concat(WEAR.filter(w => w.t === t));
function drawDress() {
  pinkBG();
  for (let i = 0; i < 9; i++) { const s = 30 + hash(i) * 40, y = ((hash(i + 20) * 900 - realT * (14 + hash(i + 3) * 16)) % 900 + 900) % 900 - 50; c.globalAlpha = 0.22; c.drawImage(HEART_PINK, hash(i + 9) * W - s / 2, y, s, s); }
  c.globalAlpha = 1;
  c.save(); c.translate(W / 2, 40); gradText('きせかえ', 28, '#ff9ec9', '#ff4f93', '#e0407f', false); c.restore();
  c.fillStyle = '#b05ad6'; c.strokeStyle = '#fff'; c.lineWidth = 3; rr(c, 12, 22, 92, 36, 18); c.fill(); c.stroke(); txt(c, '◀ もどる', 58, 41, 15, '#fff', null, 0);
  c.fillStyle = 'rgba(130,60,110,.88)'; rr(c, 316, 23, 122, 34, 17); c.fill(); c.drawImage(COIN, 322, 27, 26, 26); txt(c, fmt(wallet()), 428, 41, 17, '#fff', null, 0, 'right');
  // ためし着
  c.fillStyle = 'rgba(255,255,255,.8)'; rr(c, 20, 72, 410, 150, 26); c.fill();
  const hop = Math.abs(Math.sin(realT * 5)) * 7, h = 112, dg = DOGS.leader, w = h * dg.ar;
  c.fillStyle = 'rgba(120,60,100,.18)'; ell(c, 130, 208, 40, 8); c.fill();
  c.drawImage(dg.spr[0], 130 - w / 2, 208 - h * dg.oy - hop, w, h); drawHat(130 + w * 0.1, 208 - h * dg.oy - hop + h * 0.13, h);
  const spr = shotSpr || HEART_PINK; for (let i = 0; i < 4; i++) { const u = (realT * 0.7 + i / 4) % 1, s = 40 - u * 10; c.globalAlpha = Math.min(1, u * 5, (1 - u) * 4); c.drawImage(spr, 196 + u * 190 - s / 2, 148 + Math.sin(u * 9 + i) * 12 - s / 2, s, s); }
  c.globalAlpha = 1;
  D_TABS.forEach((s, i) => { const on = i === dTab, x = 20 + i * 138; c.fillStyle = on ? '#ff5f9c' : 'rgba(255,255,255,.85)'; c.strokeStyle = '#fff'; c.lineWidth = 3; rr(c, x, 236, 132, 36, 18); c.fill(); c.stroke(); txt(c, s, x + 66, 255, 17, on ? '#fff' : '#b05ad6', null, 0); });
  if (dTab < 2) {
    const L = wearList(dTab ? 't' : 'h'), cur = dTab ? save.x.t : save.x.h;
    L.forEach((o, i) => {
      const x = 20 + (i % 4) * 103.5, y = 288 + Math.floor(i / 4) * 178, mine = !o.id || owns(o.id), on = cur === o.id, can = mine || wallet() >= o.p, asking = dBuy === o.id && !mine;
      c.fillStyle = 'rgba(200,60,120,.18)'; rr(c, x, y + 4, 99, 164, 18); c.fill();
      c.fillStyle = on ? '#fff3c4' : '#fff'; c.strokeStyle = on ? '#ffcf3e' : asking ? '#ff7a1a' : '#ffd0e2'; c.lineWidth = on || asking ? 5 : 3; rr(c, x, y, 99, 164, 18); c.fill(); c.stroke();
      if (o.id) { if (!mine) c.globalAlpha = 0.55; const s = dTab ? 84 : 62; c.drawImage(o.s, x + 49.5 - s / 2, y + 52 - s / 2, s, s); c.globalAlpha = 1; } else { c.strokeStyle = '#d9c3d0'; c.lineWidth = 6; ell(c, x + 49.5, y + 52, 24, 24); c.stroke(); c.beginPath(); c.moveTo(x + 33, y + 69); c.lineTo(x + 66, y + 35); c.stroke(); }
      txt(c, o.n, x + 49.5, y + 106, o.n.length > 5 ? 13 : 15, '#a8487a', null, 0);
      const bc = on ? '#ffb02e' : mine ? '#35b26a' : asking ? '#ff7a1a' : can ? '#ff5f9c' : '#b9a6b6';
      c.fillStyle = bc; rr(c, x + 7, y + 124, 85, 30, 15); c.fill();
      txt(c, on ? 'つけてる' : mine ? 'つける' : asking ? 'かう？' : fmt(o.p), x + 49.5, y + 140, 14, '#fff', null, 0);
    });
    c.fillStyle = 'rgba(255,255,255,.75)'; rr(c, 20, 652, 410, 128, 22); c.fill();
    txt(c, 'きせかえは みためだけ（つよさは かわらないよ）', W / 2, 678, 14, '#b0507f', null, 0);
    txt(c, 'もらいかた', W / 2, 704, 14, '#b05ad6', null, 0);
    txt(c, '① ステージで あつめたコインで かう', W / 2, 726, 13, '#b06a8c', null, 0);
    txt(c, '② スコップで もりつちを はじめて ほる', W / 2, 745, 13, '#b06a8c', null, 0);
    txt(c, '③ クリアの たからばこで 大あたり', W / 2, 764, 13, '#b06a8c', null, 0);
  } else {
    MIXES.forEach((m, i) => {
      const y = 286 + i * 40, got = save.x.mix.includes(m.n);
      c.fillStyle = got ? '#fff' : 'rgba(255,255,255,.55)'; rr(c, 20, y, 410, 36, 14); c.fill();
      if (got) { skillIcon(m.a, 42, y + 18, 14); txt(c, '＋', 63, y + 19, 14, '#b06a8c', null, 0); skillIcon(m.b, 84, y + 18, 14); txt(c, m.n, 108, y + 19, 15, '#c23a78', null, 0, 'left'); txt(c, m.d, 422, y + 19, 11.5, '#8a6a88', null, 0, 'right'); }
      else { txt(c, '？ ＋ ？', 62, y + 19, 15, '#c0a4b4', null, 0); txt(c, 'まだ みつけていない くみあわせ', 108, y + 19, 13, '#c0a4b4', null, 0, 'left'); }
    });
    txt(c, 'みつけた くみあわせ ' + save.x.mix.length + ' / ' + MIXES.length, W / 2, 780, 15, '#b05ad6', '#fff', 4);
  }
}
function dressTap(x, y) {
  if (y < 66 && x < 112) { toSelect(); SYN.tick(4); return; }
  if (y >= 230 && y < 276) { const i = clamp(Math.floor((x - 20) / 138), 0, 2); if (i !== dTab) { dTab = i; dBuy = ''; SYN.tick(4); } return; }
  if (dTab > 1 || y < 288) return;
  const row = Math.floor((y - 288) / 178), col = Math.floor((x - 20) / 103.5), L = wearList(dTab ? 't' : 'h'), o = L[row * 4 + col];
  if (!o || col < 0 || col > 3 || row > 1) return;
  if (!o.id || owns(o.id)) { if (dTab) save.x.t = o.id; else save.x.h = o.id; dBuy = ''; wearOn(); persist(); SYN.item(); return; }
  if (wallet() < o.p) { dBuy = ''; SYN.bad(); pop('コインが あと ' + fmt(o.p - wallet()) + ' たりないよ', W / 2, 270, '#7c6a9c', 20, 1.3); return; }
  if (dBuy !== o.id) { dBuy = o.id; SYN.tick(6); return; }      // もう一度おすと かう
  save.x.sp += o.p; save.x.own.push(o.id); if (dTab) save.x.t = o.id; else save.x.h = o.id; dBuy = ''; wearOn(); persist();
  sfx('s_gate', 0.8); SYN.good(); confetti(20 + col * 103.5 + 50, 288 + row * 178 + 60, 40, 420); pop('「' + o.n + '」を かったよ！', W / 2, 270, '#ff7a1a', 24, 1.5);
}
