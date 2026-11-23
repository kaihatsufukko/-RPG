'use strict';
// ───────────── ゲーム本体 ─────────────
const slots = [];
for (let i = 0; i < MAX_SHOWN; i++) { const r = 13.5 * Math.sqrt(i), a = i * 2.39996; slots.push({ x: Math.cos(a) * r, z: Math.sin(a) * r * 0.62 }); }
const dogX = new Float32Array(MAX_SHOWN), born = new Float32Array(MAX_SHOWN);
const DOG_POOL = ['green', 'blue', 'cream', 'xgreen', 'xblue', 'xcream', 'green', 'xleader', 'blue', 'cream'];
const dogKind = [], dogFlip = [];
for (let i = 0; i < MAX_SHOWN; i++) { dogKind.push(DOG_POOL[(hash(i + 5) * DOG_POOL.length) | 0]); dogFlip.push(hash(i + 77) < 0.5 ? 1 : 0); }
const SHADOW = (() => { const [cvs, g] = mk(32, 12, 2); const gr = g.createRadialGradient(16, 6, 0, 16, 6, 16); gr.addColorStop(0, 'rgba(110,50,90,.34)'); gr.addColorStop(1, 'rgba(110,50,90,0)'); g.scale(1, 0.375); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return cvs; })();

const FEVER_SEC = 7, COMBO_SEC = 3.6;
let state = 'load', paused = false, T = 0, realT = 0, dist = 0, loadT = 0;
let N = 1, shown = 1, nDisp = 1, packX = 0, packTX = 0, packR = 0, blacks = 0, inv = 0, pupOut = 0;
let ents = [], hearts = [];
let love = 0, loveShown = 0, coins = 0, bank = 0, emitAcc = 0, countPulse = 0;
let combo = 0, comboT = 0, comboPulse = 0, maxCombo = 0, melts = 0;
let fever = 0, feverT = 0, feverN = 0;
let boss = null, bossGateT = 0, bossCloudT = 0, bossChunk = 0, bossAtkN = 0, finT = 0, finGo = false;
let clearT = 0, stars = 0, rank = 'C', newRec = false, tickT = 0;
let hintT = 0, mileIdx = 0, barkT = 1, lockQ = false, manual = false;
let save = { coins: 0, best: 0, bestN: 0, bestCombo: 0, bestRank: '' };
try { const s = JSON.parse(localStorage.getItem('mameshiba_meromero') || 'null'); if (s) save = Object.assign(save, s); } catch (e) { }
// わんこレベル：ためたコインに応じて、スタート時の仲間が増える（最大 +9匹）
const lvNeed = L => 600 * L * (L + 1) / 2;
function levelOf(t) { let L = 0; while (L < 9 && t >= lvNeed(L + 1)) L++; return L; }
let lvCoins = 0, lvShown = 0;
function persist() { try { localStorage.setItem('mameshiba_meromero', JSON.stringify(save)); } catch (e) { } }

const petals = [];
for (let i = 0; i < 26; i++) petals.push({ x: rnd(0, W), y: rnd(0, H), v: rnd(25, 60), a: rnd(0, TAU), s: rnd(3, 6), w: rnd(1, 3) });

function parseOp(s) { const op = s[0], v = +s.slice(1); return { s, op, v, good: op === '+' || op === '×', jack: op === '×' && v >= 5 }; }
const E = (x, type, hp, dz) => ({ x, type, hp, dz: dz || 0 });
// exp: その場面で上手な人が連れている頭数。少ない人には相手を柔らかくする
const LEVEL = [
  { d: 1000, gate: ['+3', '×2'] },
  { d: 1900, exp: 4, en: [E(-70, 0, 40), E(80, 1, 40, 380)] },
  { d: 3000, gate: ['×2', '+3'] },
  { d: 3800, exp: 8, en: [E(-110, 2, 80), E(10, 3, 80, 260), E(120, 0, 80, 520)] },
  { d: 4900, item: 'black', x: 60 },
  { d: 5500, gate: ['−3', '+10'] },
  { d: 6300, exp: 18, en: [E(-130, 1, 130), E(-40, 2, 130, 180), E(60, 3, 130, 360), E(140, 0, 130, 540)] },
  { d: 7400, item: 'bone', x: -70 },
  { d: 8000, gate: ['×2', '÷2'] },
  { d: 8800, exp: 36, en: [E(-140, 0, 200), E(-70, 1, 200, 150), E(0, 2, 200, 300), E(70, 3, 200, 450), E(140, 1, 200, 600)] },
  { d: 9900, item: 'pup', x: 0 },
  { d: 10600, exp: 100, en: [E(-150, 2, 500), E(-50, 1, 500), E(50, 0, 500), E(150, 3, 500), E(-100, 0, 500, 220), E(0, 3, 500, 220), E(100, 2, 500, 220)] },
  { d: 11600, gate: ['+10', '×4'] },
  { d: 12300, item: 'black', x: -90 },
  { d: 13000, exp: 144, en: [E(-140, 1, 450), E(0, 0, 450), E(140, 2, 450), E(-70, 3, 450, 260), E(70, 1, 450, 260), E(0, 2, 450, 520)] },
  { d: 14200, gate: ['×5', '+20'] },
  { d: 15200, exp: 720, en: [E(-150, 0, 1400), E(-50, 3, 1400), E(50, 1, 1400), E(150, 2, 1400), E(-100, 2, 1400, 240), E(0, 0, 1400, 240), E(100, 3, 1400, 240), E(0, 1, 1400, 480)] },
  { d: 16400, gate: ['×2', '−3'] },
];
const BOSS_D = 17400, BOSS_W = 10;
let LOVE_TOTAL = BOSS_W; LEVEL.forEach(l => { if (l.en) LOVE_TOTAL += l.en.length; });
const MILES = [10, 30, 50, 100, 200, 300, 500, 1000, 2000, 5000, 9999];

function reset() {
  fxReset();
  dist = 0; N = shown = nDisp = 1 + levelOf(save.coins); packX = packTX = 0; blacks = 0; inv = 0; pupOut = 0;
  ents = []; hearts = []; love = 0; loveShown = 0; coins = 0; bank = save.coins; emitAcc = 0;
  combo = 0; comboT = 0; maxCombo = 0; melts = 0; fever = 0; feverT = 0; feverN = 0;
  boss = null; bossGateT = 3; bossCloudT = 2.4; bossChunk = 0; bossAtkN = 0; finT = 0; finGo = false;
  clearT = 0; stars = 0; newRec = false; hintT = 4; mileIdx = 0; barkT = 1;
  for (let i = 0; i < shown; i++) { dogX[i] = slots[i].x; born[i] = -9; }
  for (const l of LEVEL) {
    if (l.gate) ents.push({ k: 'gate', d: l.d, L: parseOp(l.gate[0]), R: parseOp(l.gate[1]), done: false, dt: 0, z: 9999 });
    if (l.en) for (const e of l.en) ents.push({ k: 'en', d: l.d + e.dz, x: e.x, type: e.type, hp: e.hp, exp: l.exp, love: 0, r: 54, melted: false, mt: 0, hit: 0, touched: false, seen: false, st: 0, pop: 0, dmgAcc: 0, dmgT: 0, crit: false, ph: rnd(0, TAU), z: 9999 });
    if (l.item) ents.push({ k: 'item', d: l.d, x: l.x, it: l.item, done: false, z: 9999 });
  }
}
function start() {
  reset(); state = 'play'; paused = false;
  if (!sfx('bark', 0.6)) SYN.bark();
  voice('title', 5); flashIt('#fff', 0.5); punch(0.06);
  confetti(W / 2, 360, 50, 520);
  slam('スタート！', { size: 56, y: 300, dur: 1, colA: '#ffffff', colB: '#ffc2dc', stroke: '#e0407f', shake: 0.1 });
}

function setCount(n) {
  n = clamp(Math.round(n), 1, MAX_COUNT);
  const old = shown, diff = n - N;
  N = n; shown = Math.min(N, MAX_SHOWN);
  for (let i = old; i < shown; i++) { dogX[i] = packX + slots[i].x * 0.3; born[i] = T + (i - old) * 0.01; }
  if (diff > 0) for (let i = 0; i < Math.min(8, diff); i++) SYN.pop(i);
  if (diff < 0) {
    for (let i = 0, lost = Math.min(8, -diff); i < lost; i++) {
      proj(packX + rnd(-packR, packR), rnd(-30, 30));
      const dg = DOGS[DOG_POOL[i % DOG_POOL.length]];
      addPart({ k: 'dog', spr: dg.spr[i & 1], w: 46 * dg.ar, h: 46, x: px, y: py - 24, vx: (i & 1 ? -1 : 1) * rnd(120, 260), vy: rnd(-400, -250), g: 760, drag: 0, life: 1.1, max: 1.1, rot: 0, vr: rnd(-6, 6) });
    }
  }
  countPulse = 1;
  return diff;
}
function checkMiles(old) {
  let hit = 0; while (mileIdx < MILES.length && N >= MILES[mileIdx]) { hit = MILES[mileIdx]; mileIdx++; }
  if (!hit) return false;
  proj(packX, 0);
  if (hit < 100) { pop(hit + '匹！', W / 2, 318, '#ff7a1a', 30, 1.2); burst(px, py - 40, 10, [SPARK_Y, SPARK_W], 300, { size: 18, add: true }); return false; }
  slam(hit >= 9999 ? 'カンスト！！' : hit + '匹とっぱ！', { rainbow: hit >= 1000, size: 48, dur: 1.5, sub: old + ' → ' + N + '匹', colA: '#fff9c0', colB: '#ff8a1a', stroke: '#e0407f', shake: 0.35 });
  for (let i = 0; i < 5; i++) after(i * 0.16, () => firework(rnd(50, W - 50), rnd(210, 430), hit >= 1000));
  confetti(W / 2, 320, 70, 560); vigIt(VIG_G, 0.9);
  sfx('s_puppies', 0.75); voice(hit >= 1000 ? 'v_sen' : hit === 100 ? 'v_hyaku' : 'march', 3);
  const bonus = hit; coins += bonus; coinsTo(px, py - 60, 12, bonus);
  return true;
}
function addFever(a) {
  if (feverT > 0 || state !== 'play') return;
  fever = Math.min(1, fever + a);
  if (fever >= 1) startFever();
}
function startFever() {
  feverT = FEVER_SEC; fever = 1; feverN++;
  startCutin({ img: 'mascot_1', title: 'メロメロ\nフィーバー!!', dur: 1.05, y: 390, colA: '#ffe36e', colB: '#ff7fb0', stroke: '#e0407f', rainbow: true, ph: 216, py: -8, px: 116, size: 40, rim: '#ffffff' });
  voice('v_fever', 4); sfx('s_fever', 0.8); flashIt('#fff6c0', 0.6); punch(0.08); shakeIt(0.35); vigIt(VIG_G, 1);
  for (let i = 0; i < 4; i++) after(0.25 + i * 0.18, () => firework(rnd(50, W - 50), rnd(230, 430), true));
  confetti(W / 2, 330, 80, 560);
  try { navigator.vibrate && navigator.vibrate([20, 30, 20, 30, 60]); } catch (e) { }
}
const TSUN = ['ぷいっ', 'ふふん♪', '…ふーん', 'ねむ…'];
const PRAISE = { 3: ['ナイス！', 'v_nice'], 5: ['すご〜い！', 'v_sugoi'], 8: ['さいこう〜！', 'v_saikou'], 12: ['やば〜い！', 'v_yabai'] };
function addCombo() {
  combo++; comboT = COMBO_SEC; comboPulse = 1; if (combo > maxCombo) maxCombo = combo;
  SYN.combo(combo);
  let p = PRAISE[combo];
  if (!p && combo > 12 && combo % 5 === 0) p = [pick(['とまらな〜い！', 'かみコンボ！', 'メロメロむそう！', 'もっともっと〜！']), pick(['v_yabai', 'v_saikou', 'v_sugoi'])];
  if (p) {
    slam(p[0], { size: 44, y: 268, dur: 0.95, colA: '#fff9c0', colB: combo >= 8 ? '#ff7a1a' : '#ffb02e', stroke: combo >= 8 ? '#e0305f' : '#e0407f', rainbow: combo >= 12, shake: 0.12, sub: combo + 'コンボ' });
    voice(p[1], 2); vigIt(combo >= 8 ? VIG_G : VIG_P, 0.7);
  }
}

function applyGate(g) {
  const left = packX <= 0, o = left ? g.L : g.R;
  g.picked = left ? 'L' : 'R';
  proj(packX, 0); const sx = px, sy = py;
  if (!o.good && inv > 0) { pop('へっちゃら！', sx, sy - 120, '#ffb02e', 26); SYN.item(); return; }
  let n = N;
  if (o.op === '+') n += o.v; else if (o.op === '×') n *= o.v; else if (o.op === '−') n -= o.v; else n = Math.ceil(n / o.v);
  const old = N; setCount(n);
  if (!o.good) {
    if (!sfx('s_bad', 0.6)) SYN.bad();
    shakeIt(0.22); pop(o.s + '…', sx, sy - 120, '#7c6a9c', 34); return;
  }
  const cols = o.jack ? ['#ffd24d', '#fff3a0', '#ffb02e', '#ffffff'] : o.op === '×' ? ['#ff6b9d', '#ffb3d1', '#ffffff', '#ffd24d'] : ['#6bc4ff', '#aee0ff', '#ffffff', '#ffd24d'];
  proj(left ? -102 : 102, 0); confetti(px, py - 90, o.jack ? 80 : 36, 480, cols);
  ring(sx, sy - 10, '#fff', 200, 0.5, 8, 0.45); ring(sx, sy - 10, cols[0], 140, 0.4, 6, 0.45);
  burst(sx, sy - 40, 14, [SPARK_Y, SPARK_W], 330, { size: 20, add: true, g: 120 });
  glow(sx, sy - 30, 250, o.jack ? GLOW_G : GLOW_P, 0.4);
  flashIt(o.jack ? '#fff3b0' : o.op === '×' ? '#ffb3d1' : '#aee0ff', o.jack ? 0.6 : 0.32);
  punch(o.jack ? 0.1 : 0.05); shakeIt(o.jack ? 0.45 : 0.14); vigIt(o.jack ? VIG_G : VIG_P, 0.7);
  sfx('s_gate', 0.7); SYN.good(); if (!sfx('bark', 0.5, rnd(0.9, 1.3))) SYN.bark();
  try { navigator.vibrate && navigator.vibrate(o.jack ? [30, 40, 60] : 18); } catch (e) { }
  if (o.jack) {
    slam('ジャックポット！！', { rainbow: true, size: 46, sub: old + ' → ' + N + '匹', dur: 1.5, shake: 0.4 });
    sfx('s_jackpot', 0.8); voice('v_jackpot', 4);
    coins += 200; coinsTo(sx, sy - 60, 22, 200);
    for (let i = 0; i < 4; i++) after(0.15 + i * 0.15, () => firework(rnd(50, W - 50), rnd(220, 430), true));
    after(1.65, () => { if (state === 'play') checkMiles(old); });
    after(3.4, () => addFever(0.4));
  } else {
    addFever(0.05);
    if (!checkMiles(old)) slam(o.s + '！', { size: 62, y: 262, dur: 0.85, colA: '#ffffff', colB: o.op === '×' ? '#ffc3dc' : '#bfe6ff', stroke: o.op === '×' ? '#e0407f' : '#2f7fe0', sub: old + ' → ' + N + '匹', shake: 0.14 });
  }
}
function doki(e) {
  proj(e.x, e.z); const sy = py - (e.boss ? 300 : 150) * ps;
  pop(e.boss ? 'ドキッ…！' : 'キュン！', px, sy, '#ff5f9c', e.boss ? 30 : 15 + 9 * ps, 0.8);
  burst(px, sy + 30 * ps, 5, HEART_PINK, 170, { size: 12 + 8 * ps });
  sfx('s_kyun', 0.5, rnd(0.95, 1.15), 0.1);
  if (e.boss) { voice('boss_half', 5); shakeIt(0.25); flashIt('#ffd0e4', 0.35); }
}
function melt(e) {
  if (e.melted) return;
  e.melted = true; e.mt = 0; e.love = e.hp; e.st = 2; e.pop = 1;
  proj(e.x, e.z); const sx = px, sy = py - (e.boss ? 160 : 80) * ps, sc = ps;
  love += e.boss ? BOSS_W : 1; melts++;
  if (e.boss) { bossDown(sx, sy); return; }
  addCombo();
  const mult = (1 + Math.floor(combo / 4)) * (feverT > 0 ? 2 : 1), val = 10 * mult;
  coins += val; coinsTo(sx, sy, 4 + Math.min(6, mult), val);
  addFever(0.06 + Math.min(combo, 10) * 0.003);
  ring(sx, sy, '#fff', 120 * sc + 50, 0.42, 6); ring(sx, sy, '#ff7fb0', 80 * sc + 40, 0.5, 4);
  glow(sx, sy, 190 * sc + 60, GLOW_P, 0.35);
  burst(sx, sy, 12, feverT > 0 ? HEART_RAINBOW : HEART_PINK, 300, { size: 20 + 10 * sc });
  burst(sx, sy, 7, [SPARK_Y, SPARK_W], 340, { size: 16, add: true, g: 80 });
  pop('メロメロ♡', sx, sy - 76 * sc, '#ff3d8a', 18 + 12 * sc, 0.9);
  hitStop(0.045); punch(0.022); shakeIt(0.1);
  if (!sfx('s_melt', 0.5, rnd(0.95, 1.12), 0.08)) SYN.melt();
  voice(Math.random() < 0.6 ? 'g' + (e.type + 1) + '_melt' : 'melt' + (1 + (Math.random() * 3 | 0)), 1, 0.9);
}
function bossChunkFX(e) {
  proj(e.x, e.z); const sx = px, sy = py - 170 * ps, val = 20 + bossChunk * 10;
  addCombo(); coins += val; coinsTo(sx, sy, 6, val); addFever(0.06);
  ring(sx, sy, '#fff', 150, 0.4, 6); burst(sx, sy, 10, feverT > 0 ? HEART_RAINBOW : HEART_PINK, 320, { size: 24 });
  shakeIt(0.14); punch(0.02);
}
function bossDown(sx, sy) {
  state = 'finale'; finT = 0; finGo = false; hearts.length = 0;
  combo++; comboPulse = 1; comboT = 99; if (combo > maxCombo) maxCombo = combo;
  feverT = 0; fever = 0;
  hitStop(0.55); flashIt('#ffffff', 0.9); punch(0.16); shakeIt(0.7);
  glow(sx, sy, 440, GLOW_W, 0.6); ring(sx, sy, '#fff', 330, 0.7, 10);
  sfx('s_kyun', 0.9);
  try { navigator.vibrate && navigator.vibrate([40, 40, 40, 40, 120]); } catch (e) { }
  after(0.55, () => {
    startCutin({ img: 'boss_2', title: 'メロメロ〜♡', sub: 'ツンツン姫', dur: 1.75, freeze: true, y: 400, colA: '#ffa6cf', colB: '#ff4f93', stroke: '#c0306f', rainbow: true, size: 44, onEnd: bigBoom });
    voice('boss_melt', 5);
  });
}
function bigBoom() {
  finGo = true; slowT = 1.3; slowK = 0.35;
  proj(boss.x, boss.z); const sx = px, sy = py - 170 * ps;
  flashIt('#ffd0e4', 0.9); punch(0.2); shakeIt(1); vigIt(VIG_P, 1);
  sfx('s_boom', 1); sfx('s_cheer', 0.7); SYN.fanfare();
  for (let i = 0; i < 3; i++) after(i * 0.12, () => ring(sx, sy, i === 1 ? '#ff7fb0' : '#fff', 380 + i * 60, 0.8, 10));
  glow(sx, sy, 520, GLOW_P, 0.7);
  burst(sx, sy, 70, HEART_RAINBOW, 560, { size: 30, drag: 1.2, life: 1.5 });
  burst(sx, sy, 30, [SPARK_Y, SPARK_W], 620, { size: 22, add: true, drag: 1.5, g: 60 });
  confetti(sx, sy, 150, 700);
  const val = 300 * (1 + Math.floor(combo / 4)); coins += val; coinsTo(sx, sy, 26, val);
  for (let i = 0; i < 10; i++) after(0.2 + i * 0.24, () => firework(rnd(40, W - 40), rnd(200, 540), i % 2 === 0));
  slam('せかいじゅう メロメロ！', { rainbow: true, size: 40, dur: 2.4, y: 252, shake: 0.6 });
  try { navigator.vibrate && navigator.vibrate([60, 30, 60, 30, 200]); } catch (e) { }
}
function toClear() {
  state = 'clear'; clearT = 0; tickT = 0;
  const pct = love / LOVE_TOTAL;
  stars = pct >= 0.85 ? 3 : pct >= 0.55 ? 2 : 1;
  const score = pct * 0.55 + Math.min(maxCombo, 20) / 20 * 0.25 + Math.min(N, 600) / 600 * 0.2;
  rank = score >= 0.88 ? 'S' : score >= 0.68 ? 'A' : score >= 0.45 ? 'B' : 'C';
  newRec = save.bestN > 0 && (N > save.bestN || maxCombo > (save.bestCombo || 0));
  save.coins = bank + coins; coinDisp = coins; coinsFx.length = 0; lvCoins = bank; lvShown = levelOf(bank);
  if (stars > save.best) save.best = stars;
  if (N > save.bestN) save.bestN = N;
  if (maxCombo > (save.bestCombo || 0)) save.bestCombo = maxCombo;
  if ('SABC'.indexOf(rank) < 'SABC'.indexOf(save.bestRank || 'C') || !save.bestRank) save.bestRank = rank;
  persist();
  voice('clear', 5);
  for (let i = 0; i < stars; i++) after(0.55 + i * 0.38, () => { if (!sfx('s_stamp', 0.9)) SYN.star(i); shakeIt(0.28); const x = W / 2 + (i - 1) * 88, y = 240 - (i === 1 ? 12 : 0); ring(x, y, '#ffe36e', 90, 0.4, 6); burst(x, y, 12, [SPARK_Y, STAR5], 330, { size: 20, add: false }); });
  after(1.85, () => { if (!sfx('s_stamp', 1, 0.8)) SYN.star(3); shakeIt(0.4); flashIt('#fff', 0.35); ring(396, 124, '#fff', 120, 0.5, 8); confetti(396, 124, 40, 420); });
  if (stars === 3) after(2.6, () => voice('v_perfect', 5));
  after(7, () => { if (state === 'clear') voice('v_again', 2); });
}
function contact(e) {
  e.touched = true;
  if (inv > 0) { melt(e); return; }
  proj(packX, 0);
  combo = 0; comboT = 0;
  if (N <= 1) { pop('ドンッ', px, py - 90, '#7c6a9c', 22); shakeIt(0.2); SYN.bad(); return; }
  const lost = clamp(Math.ceil((e.hp - e.love) / 25), 1, Math.max(1, Math.ceil(N * 0.1)));
  const d = setCount(N - lost);
  pop(d + '匹…', px, py - 110, '#7c6a9c', 28); shakeIt(0.3);
  if (!sfx('s_bad', 0.6)) SYN.bad();
}
function pickup(e) {
  e.done = true; proj(e.x, e.z); const sx = px, sy = py - 60;
  sfx('s_sparkle', 0.8); SYN.item(); burst(sx, sy, 16, [SPARK_Y, SPARK_W], 300, { size: 20, add: true });
  ring(sx, sy, '#fff', 150, 0.45, 7); flashIt('#fff6c0', 0.3); punch(0.04);
  if (e.it === 'black') {
    blacks++; setCount(N + 1); glow(sx, sy, 240, GLOW_P, 0.4);
    slam('黒豆柴がなかまに！', { size: 34, colA: '#f1e6ff', colB: '#b497ff', stroke: '#6a45c0', sub: 'ついびハート', dur: 1.3 });
    voice('v_kuro', 3);
  } else if (e.it === 'pup') {
    inv = 9; pupOut = 0; glow(sx, sy, 260, GLOW_G, 0.45); vigIt(VIG_G, 0.9);
    slam('こいぬパワー！', { size: 40, colA: '#fffbd0', colB: '#ffb02e', stroke: '#e07a00', sub: 'むてき！たいあたりOK', dur: 1.4 });
    voice('v_muteki', 3);
  } else {
    pop('ホネ ゲット！', W / 2, 330, '#ff3d8a', 26, 1.2);
    if (feverT > 0) feverT += 5; else { fever = 1; startFever(); }
  }
}

// ───────────── 更新 ─────────────
function update(dt) {
  realT += dt;
  fxUpdate(dt);
  for (const p of petals) { p.y += p.v * dt; p.x += Math.sin(realT * p.w + p.a) * 22 * dt - 8 * dt; p.a += dt * 0.6; if (p.y > H + 10) { p.y = -10; p.x = rnd(0, W + 60); } }
  countPulse = Math.max(0, countPulse - dt * 3); comboPulse = Math.max(0, comboPulse - dt * 4);
  loveShown += (love - loveShown) * Math.min(1, dt * 5);
  if (Math.abs(N - nDisp) > 0.5) { nDisp += (N - nDisp) * Math.min(1, dt * 9); tickT -= dt; if (tickT <= 0 && state === 'play') { tickT = 0.045; SYN.tick((nDisp % 12) | 0); } } else nDisp = N;
  if (state === 'load') { loadT += dt; if (artDone >= ART_LIST.length || loadT > 9) state = 'title'; return; }

  let wdt = dt;
  if (freeze > 0) { freeze -= dt; wdt = 0; }
  else if (cutin) wdt = cutin.freeze ? 0 : dt * 0.2;
  else if (slowT > 0) { slowT -= dt; wdt = dt * slowK; }
  T += wdt;

  if (keys.l) packTX -= 430 * dt; if (keys.r) packTX += 430 * dt;
  packR = 13.5 * Math.sqrt(shown);
  const lim = ROAD - 28;
  packTX = clamp(packTX, -lim, lim);
  packX += (packTX - packX) * Math.min(1, wdt * 20);
  for (let i = 0; i < shown; i++) {
    const tx = clamp(packX + slots[i].x, -ROAD + 8, ROAD - 8);
    dogX[i] += (tx - dogX[i]) * Math.min(1, wdt * (16 - Math.min(10, Math.sqrt(i))));
  }

  if (state === 'title') {
    dist += 150 * dt;
    if (Math.random() < dt * 2.2) addPart({ k: 'img', spr: Math.random() < 0.7 ? HEART_PINK : SPARK_Y, x: rnd(120, 330), y: rnd(560, 680), vx: rnd(-20, 20), vy: rnd(-90, -50), g: -20, drag: 0, life: 1.8, max: 1.8, size: rnd(16, 30), rot: 0, vr: 0, add: false, grow: 0 });
    return;
  }
  if (state === 'clear') {
    clearT += dt;
    if (Math.random() < dt * 2.2) firework(rnd(40, W - 40), rnd(110, 560), Math.random() < 0.5);
    if (Math.random() < dt * 8) confetti(rnd(0, W), -10, 3, 120);
    if (clearT > 2 && clearT < 3.2) { tickT -= dt; if (tickT <= 0) { tickT = 0.05; SYN.tick(((clearT * 20) | 0) % 12); } }
    if (clearT > 3.4 && lvCoins < bank + coins) {          // レベルゲージがのびる
      lvCoins = Math.min(bank + coins, lvCoins + Math.max(200, coins) * dt / 1.4);
      tickT -= dt; if (tickT <= 0) { tickT = 0.06; SYN.tick(((clearT * 16) | 0) % 12); }
      if (levelOf(lvCoins) > lvShown) {
        lvShown = levelOf(lvCoins);
        pop('レベルアップ！', W / 2, 452, '#ff7a1a', 32, 1.5); pop('スタートのなかま +1匹', W / 2, 424, '#b05ad6', 17, 1.5);
        burst(W / 2 + 46, 478, 16, [SPARK_Y, STAR5], 320, { size: 20 }); ring(W / 2 + 46, 478, '#ffe36e', 130, 0.45, 6);
        sfx('s_gate', 0.8); SYN.good(); shakeIt(0.22); flashIt('#fff6c0', 0.3);
      }
    }
  }
  const fv = feverT > 0;
  dist += SPEED * (fv ? 1.15 : 1) * wdt;
  if (hintT > 0) hintT -= dt;
  if (inv > 0) { inv -= wdt; if (inv <= 2) pupOut += wdt; if (inv <= 0) { inv = 0; proj(packX, -120); pop('またね〜', px, Math.min(py - 40, H - 60), '#ff9a1a', 20, 1.3); } }
  if (fv) {
    feverT -= wdt;
    if (feverT <= 0) { feverT = 0; fever = 0; }
    if (Math.random() < dt * 16 * Q) addPart({ k: 'img', spr: pick([SPARK_Y, SPARK_W, SPARK_P, SPARK_B]), x: rnd(0, W), y: rnd(HOR, H), vx: 0, vy: rnd(-60, -20), g: 0, drag: 0, life: 0.7, max: 0.7, size: rnd(10, 22), rot: 0, vr: 0, add: true, grow: 0 });
  }
  if (comboT > 0 && state === 'play') { comboT -= wdt; if (comboT <= 0) combo = 0; }

  // ボス登場
  if (!boss && dist >= BOSS_D - SPAWN_Z) {
    boss = { k: 'en', boss: true, arrived: false, d: BOSS_D, x: 0, type: 0, hp: 1e9, love: 0, r: 118, melted: false, mt: 0, hit: 0, touched: true, seen: true, st: 0, pop: 0, dmgAcc: 0, dmgT: 0, crit: false, ph: 0, z: 9999 };
    ents.push(boss);
  }
  if (boss) {
    if (!boss.arrived && boss.d - dist <= BOSS_Z) {
      boss.arrived = true; boss.hp = 5000 + N * 60; boss.love = 0; boss.t0 = T;
      startCutin({ img: 'boss_0', title: 'ツンツン姫', sub: 'ボス とうじょう！', dur: 1.75, freeze: true, y: 400, colA: '#d58be0', colB: '#8a45c0', stroke: '#4a1f78', rim: '#ffd24d', size: 48 });
      voice('boss_in', 5); shakeIt(0.4); SYN.bad(); flashIt('#e0b0ff', 0.4);
    }
    if (boss.arrived) {
      boss.d = dist + BOSS_Z;
      if (!boss.melted && state === 'play') {
        boss.x = Math.sin((T - boss.t0) * 0.9) * 105;
        bossGateT -= wdt; bossCloudT -= wdt;
        if (bossGateT <= 0) {
          bossGateT = 7; const flip = Math.random() < 0.5;
          ents.push({ k: 'gate', d: dist + BOSS_Z - 40, L: parseOp(flip ? '×2' : '+10'), R: parseOp(flip ? '+10' : '×2'), done: false, dt: 0, z: 9999 });
        }
        if (bossCloudT <= 0) {
          bossCloudT = 2.3; ents.push({ k: 'cloud', d: dist + BOSS_Z - 30, x: clamp(packX + rnd(-30, 30), -150, 150), done: false, z: 9999 });
          if (bossAtkN++ % 3 === 0) voice('boss_atk', 2);
        }
      }
    }
  }

  // エンティティ
  for (let i = ents.length - 1; i >= 0; i--) {
    const e = ents[i];
    if (e.k === 'cloud') e.d -= 170 * wdt;
    const z = e.z = e.d - dist;
    if (z > SPAWN_Z) continue;
    if (e.k === 'gate') { if (!e.done && z <= 0) { e.done = true; e.dt = 0; applyGate(e); } if (e.done) e.dt += wdt; }
    else if (e.k === 'en') {
      if (!e.seen && z < 1000) {
        e.seen = true; if (e.exp) e.hp = Math.max(20, e.hp * clamp(N / e.exp, 0.3, 1));
        if (!e.boss) { proj(e.x, z); pop(TSUN[e.type], px, py - (GH[e.type] + 44) * ps, '#8a6aa8', 12 + 8 * ps, 0.9); }
      }
      e.hit = Math.max(0, e.hit - wdt * 5); e.pop = Math.max(0, e.pop - wdt * 4);
      if (e.melted) e.mt += wdt;
      else {
        const st = e.love >= e.hp * (e.boss ? 0.5 : 0.45) ? 1 : 0;
        if (st !== e.st) { e.st = st; e.pop = 1; if (st === 1) doki(e); }
        if (st === 1 && Math.random() < wdt * 3 * Q) { proj(e.x + rnd(-30, 30), z); addPart({ k: 'img', spr: HEART_PINK, x: px, y: py - (e.boss ? 280 : 140) * ps, vx: rnd(-15, 15), vy: -60, g: 0, drag: 0, life: 0.8, max: 0.8, size: 14 * ps + 6, rot: 0, vr: 0, add: false, grow: 0 }); }
        e.dmgT -= wdt;
        if (e.dmgAcc > 0 && e.dmgT <= 0) { proj(e.x, z); num(px, py - (e.boss ? 330 : 185) * ps, e.dmgAcc, e.crit); e.dmgAcc = 0; e.crit = false; e.dmgT = 0.17; }
        if (!e.touched && z < 30 && z > -60 && Math.abs(e.x - packX) < e.r + packR * 0.8) contact(e);
      }
    }
    else if (e.k === 'item') { if (!e.done && z < 40 && z > -60 && Math.abs(e.x - packX) < 50 + packR * 0.8) pickup(e); }
    else if (e.k === 'cloud') {
      if (!e.done && z < 30 && z > -50 && Math.abs(e.x - packX) < 36 + packR * 0.6) {
        e.done = true; proj(e.x, z); burst(px, py - 30, 8, SPARK_W, 200, { size: 14 });
        if (inv > 0) pop('へっちゃら！', px, py - 80, '#ffb02e', 24);
        else if (N > 1) { const d = setCount(N - Math.max(1, Math.ceil(N * 0.08))); pop(d + '匹…', px, py - 90, '#7c6a9c', 26); shakeIt(0.3); if (!sfx('s_bad', 0.6)) SYN.bad(); }
        else { pop('ぷんぷん！', px, py - 80, '#7c6a9c', 22); shakeIt(0.2); SYN.bad(); }
      }
    }
    if (z < -200 || (e.k === 'en' && e.melted && !e.boss && e.mt > 1.5) || (e.k === 'gate' && e.done && e.dt > 0.4) || ((e.k === 'item' || e.k === 'cloud') && e.done)) ents.splice(i, 1);
  }

  // ハート発射
  if (state === 'play' && wdt > 0) {
    const rate = Math.min(3 + N * 0.7, 40) * (fv ? 1.5 : 1), dmg = N * DPS_PER_DOG * (fv ? 2 : 1) / rate;
    const hp = blacks > 0 ? Math.min(0.7, 0.15 + 0.25 * blacks) : 0;
    emitAcc += rate * wdt;
    while (emitAcc >= 1) {
      emitAcc -= 1;
      const i = (Math.random() * shown) | 0, crit = !fv && Math.random() < 0.08;
      hearts.push({ x: dogX[i], z: slots[i].z + 30, vx: rnd(-25, 25), dmg: dmg * (crit ? 2 : 1), homing: Math.random() < hp, crit: crit || fv, hue: (Math.random() * 6) | 0, ph: rnd(0, TAU) });
      SYN.pew();
    }
    barkT -= wdt;
    if (barkT <= 0) {
      barkT = rnd(0.7, 1.8) / Math.min(3, 1 + shown / 30);
      const i = (Math.random() * shown) | 0; proj(dogX[i], slots[i].z);
      pop(Math.random() < 0.8 ? 'ワン！' : 'キャン！', px + (Math.random() < 0.5 ? -1 : 1) * rnd(34, 52), py - 34 * ps, '#f08a2a', 14, 0.55);
    }
  }
  for (let i = hearts.length - 1; i >= 0; i--) {
    const h = hearts[i]; if (!h) continue;
    const pz = h.z;
    h.z += HEART_SPEED * wdt;
    if (h.homing) {
      let best = null, bd = 1e9;
      for (const e of ents) if (e.k === 'en' && !e.melted && e.z > h.z && e.z < 1150 && (!e.boss || e.arrived)) { const d = (e.z - h.z) + Math.abs(e.x - h.x) * 1.5; if (d < bd) { bd = d; best = e; } }
      if (best) h.vx = clamp((best.x - h.x) * 7, -700, 700);
    }
    h.x += h.vx * wdt;
    let dead = h.z > HEART_RANGE;
    if (!dead) for (const e of ents) {
      if (e.k !== 'en' || e.melted || (e.boss && !e.arrived)) continue;
      if (pz <= e.z + 25 && h.z >= e.z - 25 && Math.abs(h.x - e.x) < e.r) {
        e.love += h.dmg; e.hit = 1; e.dmgAcc += h.dmg; if (h.crit) e.crit = true; dead = true;
        if (Math.random() < 0.45 * Q) { proj(h.x, e.z); addPart({ k: 'img', spr: h.crit ? SPARK_Y : HEART_PINK, x: px, y: py - rnd(40, 120) * ps * (e.boss ? 2 : 1), vx: rnd(-70, 70), vy: rnd(-150, -60), g: 0, drag: 0, life: 0.45, max: 0.45, size: (h.crit ? 20 : 13) * ps + 5, rot: 0, vr: 0, add: !!h.crit, grow: 0 }); }
        if (e.boss) while (bossChunk < 9 && e.love >= e.hp * (bossChunk + 1) / 10) { bossChunk++; bossChunkFX(e); }
        if (e.love >= e.hp) melt(e);
        break;
      }
    }
    if (dead && i < hearts.length) { hearts[i] = hearts[hearts.length - 1]; hearts.pop(); }
  }

  if (state === 'finale' && finGo) { finT += dt; if (finT > 3.1) toClear(); }
}

// ───────────── キャラ描画 ─────────────
const GH = [186, 186, 216, 186], BOSS_H = 384;
const GIRL_VEC = [
  { hair: '#f8d67e', dress: '#8fb8f2', trim: '#ffffff' }, { hair: '#ff9ec0', dress: '#f2607a', trim: '#ffffff' },
  { hair: '#7a58b0', dress: '#9565d6', trim: '#f7d46a' }, { hair: '#a9e6cf', dress: '#ffffff', trim: '#8fdcc0' }, { hair: '#ffe08a', dress: '#e8457a', trim: '#ffe9a8' },
];
const SKIN = '#ffe6d6', LINE = '#8a5568';
function drawGirlVec(e) {          // 絵が読めなかった時の簡易版
  const g = GIRL_VEC[e.boss ? 4 : e.type], m = e.melted;
  c.save(); if (e.boss) c.scale(2, 2);
  c.lineJoin = 'round'; c.lineCap = 'round';
  c.fillStyle = 'rgba(140,70,110,.22)'; ell(c, 0, 0, 30, 8); c.fill();
  c.translate(0, -(m ? Math.abs(Math.sin(e.mt * 9)) * 14 : Math.sin(T * 4 + e.x) * 1.5)); c.rotate(Math.sin(T * 45) * 0.06 * e.hit);
  c.strokeStyle = LINE; c.lineWidth = 2;
  c.fillStyle = g.hair; rr(c, -34, -92, 68, 60, 20); c.fill(); c.stroke();
  c.fillStyle = g.dress; c.beginPath(); c.moveTo(-13, -58); c.lineTo(13, -58); c.quadraticCurveTo(30, -32, 33, -15); c.quadraticCurveTo(0, -5, -33, -15); c.quadraticCurveTo(-30, -32, -13, -58); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = SKIN; ell(c, 0, -82, 28, 26.5); c.fill(); c.stroke();
  c.fillStyle = g.hair; c.beginPath(); c.arc(0, -84, 29, Math.PI * 0.98, Math.PI * 0.02); c.lineTo(22, -82); c.lineTo(8, -79); c.lineTo(0, -91); c.lineTo(-8, -79); c.lineTo(-22, -82); c.closePath(); c.fill(); c.stroke();
  if (e.st >= 1) { c.fillStyle = 'rgba(255,110,150,.7)'; ell(c, -16, -73, 6.5, 3.8); c.fill(); ell(c, 16, -73, 6.5, 3.8); c.fill(); }
  if (m) { c.fillStyle = '#ff3d7f'; heartPath(c, -10.5, -82, 6); c.fill(); heartPath(c, 10.5, -82, 6); c.fill(); }
  else { c.fillStyle = '#5a3a4a'; ell(c, -10.5, -81, 3.6, 5); c.fill(); ell(c, 10.5, -81, 3.6, 5); c.fill(); }
  c.restore();
}
function drawGauge(e, y) {
  const p = Math.min(1, e.love / e.hp);
  c.fillStyle = 'rgba(120,50,90,.78)'; rr(c, -34, y - 7, 76, 14, 7); c.fill();
  if (p > 0.02) { c.fillStyle = p >= 0.45 ? '#ff3d8a' : '#ff7fb5'; rr(c, -32, y - 5, Math.max(10, 72 * p), 10, 5); c.fill(); }
  c.fillStyle = '#ff4f93'; c.strokeStyle = '#fff'; c.lineWidth = 2.5; heartPath(c, -37, y, 11); c.fill(); c.stroke();
}
function drawGirl(e) {
  const m = e.melted, name = e.boss ? 'boss' : 'g' + (e.type + 1), key = name + '_' + e.st, a = art(key);
  const Hh = e.boss ? BOSS_H : GH[e.type];
  if (!a) { drawGirlVec(e); if (!m && !e.boss && e.z < 1500) drawGauge(e, -150); return; }
  const base = art(name + '_0') || a, sc = Hh / base.h, w = a.w * sc, h = a.h * sc, ph = T * 3 + e.ph;
  if (e.boss) {                      // ふわふわ雲に乗っている
    c.fillStyle = 'rgba(120,60,100,.16)'; ell(c, 0, 26, 90, 14); c.fill();
    const by = -8 + Math.sin(T * 1.7) * 6;
    c.fillStyle = '#fff'; [[0, 0, 96, 26], [-78, 4, 46, 20], [78, 4, 46, 20], [-36, -12, 44, 20], [40, -14, 44, 20]].forEach(b => { ell(c, b[0], b[1] + by, b[2], b[3]); c.fill(); });
    c.fillStyle = '#ffe3f0'; ell(c, 0, by + 12, 80, 10); c.fill();
  } else if (!m) { c.fillStyle = 'rgba(120,60,100,.2)'; ell(c, 0, 0, w * 0.3, 9); c.fill(); }
  let y = 0, rot = 0, sx = 1, sy = 1, al = 1;
  if (m && e.boss) { y = -22 - Math.abs(Math.sin(e.mt * 5)) * 34; rot = Math.sin(e.mt * 5) * 0.06; }
  else if (m) {
    const t = e.mt;
    if (t < 0.7) { y = -Math.abs(Math.sin(t / 0.35 * Math.PI)) * 46; rot = Math.sin(t * 18) * 0.12; }
    else { const u = t - 0.7; y = -u * u * 1100; rot = u * 1.3; sx = sy = Math.max(0.5, 1 - u * 0.5); al = clamp(1 - (u - 0.35) / 0.4, 0, 1); }
  } else {
    y = Math.sin(ph) * 2.5 - (e.boss ? 22 + Math.sin(T * 1.7) * 6 : 0); sy = 1 + Math.sin(ph) * 0.012;
    if (e.st === 1) rot = Math.sin(T * 26 + e.ph) * 0.022;
  }
  if (e.hit > 0 && !m) { sx *= 1 + 0.07 * e.hit; sy *= 1 - 0.06 * e.hit; rot += Math.sin(T * 45) * 0.04 * e.hit; }
  if (e.pop > 0) { const k = 1 + Math.sin(e.pop * Math.PI) * 0.22; sx *= k; sy *= k; }
  c.save(); c.translate(0, y); c.rotate(rot); c.scale(sx, sy); c.globalAlpha *= al;
  c.drawImage(a.img, -w / 2, -h, w, h);
  if (e.hit > 0.05 && !m && WHITE[key]) { c.globalAlpha *= e.hit * (Math.sin(T * 38 + e.ph) > 0 ? 0.42 : 0.1); c.drawImage(WHITE[key], -w / 2, -h, w, h); }
  c.restore();
  if (!m && !e.boss && e.z < 1500) drawGauge(e, -(Hh + 18));
}
function drawGatePanel(o, cx, picked, fade) {
  const w = 180, h = 150, good = o.good, jack = o.jack;
  c.save(); c.translate(cx, 0);
  c.globalAlpha *= fade; if (picked) { const s = 1 + (1 - fade) * 0.3; c.scale(s, s); }
  const col = jack ? ['rgba(255,236,140,.88)', 'rgba(255,170,40,.88)', '#d07a00'] : !good ? ['rgba(150,135,185,.78)', 'rgba(110,95,150,.78)', '#6a5a94'] : o.op === '×' ? ['rgba(255,170,205,.8)', 'rgba(255,95,155,.8)', '#e0407f'] : ['rgba(160,215,255,.8)', 'rgba(85,165,245,.8)', '#2f7fe0'];
  if (jack) { c.save(); c.translate(0, -h * 0.55); c.rotate(T * 0.8); c.globalAlpha *= 0.85; c.drawImage(BURST, -170, -170, 340, 340); c.restore(); }
  const path = () => { c.beginPath(); c.moveTo(-w / 2, 0); c.lineTo(-w / 2, -h + 40); c.quadraticCurveTo(0, -h - 22, w / 2, -h + 40); c.lineTo(w / 2, 0); c.closePath(); };
  const gr = c.createLinearGradient(0, -h, 0, 0); gr.addColorStop(0, col[0]); gr.addColorStop(1, col[1]);
  c.fillStyle = gr; path(); c.fill();
  if (good) {                         // ガラスの光がスーッと流れる
    c.save(); path(); c.clip();
    const sx = ((T * 170 + cx + 400) % 440) - 220;
    c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.moveTo(sx, 0); c.lineTo(sx + 38, 0); c.lineTo(sx + 98, -h - 30); c.lineTo(sx + 60, -h - 30); c.closePath(); c.fill();
    c.restore();
  }
  path(); c.strokeStyle = 'rgba(255,255,255,.92)'; c.lineWidth = 3; c.stroke();
  for (let s = -1; s <= 1; s += 2) {
    const gp = c.createLinearGradient(s * w / 2 - 7, 0, s * w / 2 + 7, 0); gp.addColorStop(0, '#f6c64a'); gp.addColorStop(0.5, '#fff3b0'); gp.addColorStop(1, '#e0a52e');
    c.fillStyle = gp; rr(c, s * w / 2 - 7, -h + 28, 14, h - 28, 4); c.fill();
    c.fillStyle = '#e0a52e'; rr(c, s * w / 2 - 10, -10, 20, 10, 3); c.fill();
    c.fillStyle = jack ? '#ffcf3e' : good ? '#ff5f9c' : '#8d7bb5'; c.strokeStyle = '#ffe9a0'; c.lineWidth = 2.5; heartPath(c, s * w / 2, -h + 18, 12); c.fill(); c.stroke();
  }
  const b = good ? 1 + Math.sin(T * 6 + cx) * 0.05 : 1;
  c.save(); c.translate(0, -h / 2 + 12); c.scale(b, b); txt(c, o.s, 0, 0, 62, '#fff', col[2], 9); c.restore();
  if (jack) txt(c, 'JACKPOT', 0, -h - 6, 23, '#fff', '#d07a00', 6);
  if (good) for (let i = 0; i < 3; i++) {
    const tw = Math.sin(T * 5 + i * 2.1 + cx);
    if (tw > 0.3) { const s = 18 * tw; c.drawImage(SPARK_W, (hash(i + cx) - 0.5) * w * 0.9 - s / 2, -h * (0.25 + hash(i + 9 + cx) * 0.6) - s / 2, s, s); }
  }
  c.restore();
}
function drawCloud() {
  c.fillStyle = 'rgba(90,60,120,.2)'; ell(c, 0, 0, 34, 8); c.fill();
  c.save(); c.translate(0, -34 + Math.sin(T * 8) * 3);
  c.fillStyle = '#9a8cc0'; c.beginPath(); c.arc(-20, 4, 17, 0, TAU); c.arc(20, 4, 17, 0, TAU); c.arc(0, -8, 22, 0, TAU); c.arc(0, 8, 18, 0, TAU); c.fill();
  c.strokeStyle = '#3d2f5e'; c.lineWidth = 3; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-14, -8); c.lineTo(-5, -3); c.moveTo(14, -8); c.lineTo(5, -3); c.stroke();
  c.fillStyle = '#3d2f5e'; ell(c, -9, 2, 2.6, 3); c.fill(); ell(c, 9, 2, 2.6, 3); c.fill();
  c.beginPath(); c.arc(0, 13, 4, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
  c.restore();
}
function drawItem(e) {
  c.fillStyle = 'rgba(120,60,100,.18)'; ell(c, 0, 0, 28, 8); c.fill();
  c.save(); c.translate(0, -60 + Math.sin(T * 4 + e.x) * 6);
  const col = e.it === 'black' ? '#b497ff' : e.it === 'pup' ? '#ffd24d' : '#ff8fc0';
  c.globalCompositeOperation = 'lighter'; const gs = 160 + Math.sin(T * 6) * 16; c.drawImage(e.it === 'pup' ? GLOW_G : GLOW_P, -gs / 2, -gs / 2, gs, gs); c.globalCompositeOperation = 'source-over';
  c.save(); c.rotate(T * 1.2); c.globalAlpha *= 0.6; c.drawImage(BURST, -66, -66, 132, 132); c.restore();
  c.fillStyle = 'rgba(255,255,255,.62)'; ell(c, 0, 0, 40, 40); c.fill(); c.strokeStyle = col; c.lineWidth = 4; c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 3.5; c.beginPath(); c.arc(0, 0, 32, Math.PI * 1.1, Math.PI * 1.45); c.stroke();
  if (e.it === 'bone') {
    c.rotate(-0.6 + Math.sin(T * 3) * 0.15); c.fillStyle = '#fff'; c.strokeStyle = '#c9a98f'; c.lineWidth = 2;
    c.beginPath(); c.arc(-17, -6, 7.5, 0, TAU); c.arc(-17, 6, 7.5, 0, TAU); c.arc(17, -6, 7.5, 0, TAU); c.arc(17, 6, 7.5, 0, TAU); c.rect(-17, -6, 34, 12); c.fill();
  } else {
    const dg = DOGS[e.it === 'black' ? 'black' : 'pup'], hh = e.it === 'black' ? 62 : 52, ww = hh * dg.ar, hop = Math.abs(Math.sin(T * 7)) * 4;
    c.drawImage(dg.spr[0], -ww / 2, -hh * 0.5 - hop, ww, hh);
  }
  c.restore();
  txt(c, e.it === 'black' ? '黒豆柴' : e.it === 'pup' ? 'こいぬ' : 'ホネ', 0, -116, 18, '#fff', e.it === 'black' ? '#6a45c0' : e.it === 'pup' ? '#e08a00' : '#e0407f', 5);
}

// ───────────── 描画 ─────────────
const ROAD_RAINBOW = ['#ffd3dc', '#ffe3c4', '#fff6c4', '#d6f3cc', '#cdeaff', '#e4d4ff'];
const dl = [];
function drawRoad(fv) {
  proj(ROAD + 14, -170); const bx = px - W / 2, by = py;
  c.fillStyle = '#fff6ea'; c.beginPath(); c.moveTo(W / 2, HOR + 3); c.lineTo(W / 2 + bx, by); c.lineTo(W / 2 - bx, by); c.closePath(); c.fill();
  const band = 140, k0 = Math.floor((dist - 170) / band);
  for (let k = k0 + 26; k >= k0; k--) {
    const z0 = Math.max(k * band - dist, -170), z1 = (k + 1) * band - dist;
    proj(ROAD, z1); const x1 = px - W / 2, y1 = py; proj(ROAD, z0); const x0 = px - W / 2, y0 = py;
    if ((k & 1) && y1 > SKY_H - 46) { c.fillStyle = 'rgba(60,150,60,.075)'; c.fillRect(0, y1, W, y0 - y1); }
    c.fillStyle = fv ? ROAD_RAINBOW[((k % 6) + 6) % 6] : (k & 1) ? '#f3dcea' : '#ead0e2';
    c.beginPath(); c.moveTo(W / 2 - x1, y1); c.lineTo(W / 2 + x1, y1); c.lineTo(W / 2 + x0, y0); c.lineTo(W / 2 - x0, y0); c.closePath(); c.fill();
    if (z1 < 1500) {
      c.strokeStyle = 'rgba(190,150,180,.33)'; c.lineWidth = Math.max(0.6, 1.6 * x0 / ROAD);
      c.beginPath();
      for (const x of (k & 1) ? [-100, 0, 100] : [-150, -50, 50, 150]) { c.moveTo(W / 2 + x * x1 / ROAD, y1); c.lineTo(W / 2 + x * x0 / ROAD, y0); }
      c.moveTo(W / 2 - x0, y0); c.lineTo(W / 2 + x0, y0); c.stroke();
    }
  }
}
function draw() {
  c.setTransform(K, 0, 0, K, 0, 0);
  if (state === 'load') { drawLoading(); return; }
  const fv = feverT > 0 && state === 'play', fk = fv ? Math.min(1, feverT / 0.5) : 0;
  if (shake > 0 || zoom > 0.001) c.drawImage(BGC, 0, 0, W, H);
  c.save();
  if (shake > 0 || zoom > 0.001) { const zm = 1 + zoom; c.translate(W / 2 + rnd(-1, 1) * shake * 13, 480 + rnd(-1, 1) * shake * 9); c.scale(zm, zm); c.translate(-W / 2, -480); }
  c.drawImage(BGC, 0, 0, W, H);
  if (fv) {                            // フィーバー中：虹色の空と回る後光
    c.globalCompositeOperation = 'lighter';
    const off = (realT * 130) % W; c.globalAlpha = 0.2 * fk;
    c.drawImage(RAINBOW, off - W, 0, W, HOR + 40); c.drawImage(RAINBOW, off, 0, W, HOR + 40);
    c.save(); c.translate(W / 2, HOR); c.rotate(realT * 0.5); c.globalAlpha = 0.2 * fk; c.drawImage(BURST, -430, -430, 860, 860); c.restore();
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  }
  drawRoad(fv);

  // むてき・フィーバーのオーラ
  if (state !== 'title' && (inv > 0 || fv)) {
    proj(packX, 0); const r = (packR + 46) * ps * (1.15 + Math.sin(realT * 10) * 0.08);
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.75;
    c.drawImage(inv > 0 ? GLOW_G : GLOW_P, px - r * 1.5, py - 14 - r, r * 3, r * 2);
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  }

  // 奥行きソート
  dl.length = 0;
  for (const e of ents) if (e.z < SPAWN_Z && e.z > -220) dl.push([e.z, 0, e]);
  for (const h of hearts) dl.push([h.z, 1, h]);
  if (state !== 'title') {
    for (let i = 0; i < shown; i++) dl.push([slots[i].z, 2, i]);
    if (inv > 0) dl.push([-packR * 0.62 - 44 - pupOut * 70, 3, 0]);
  }
  const t0 = Math.floor((dist - 170) / 330); for (let k = t0 + 8; k >= t0; k--) dl.push([k * 330 - dist, 4, k]);
  const g0 = Math.floor((dist - 370) / 660); for (let k = g0 + 4; k >= g0; k--) dl.push([k * 660 + 200 - dist, 5, k]);
  const w0 = Math.floor((dist - 170) / 70); for (let k = w0 + 22; k >= w0; k--) dl.push([k * 70 - dist, 6, k]);
  dl.sort((a, b) => b[0] - a[0]);
  const shadows = Q > 0.7 || shown < 50;
  for (const it of dl) {
    const o = it[2], kind = it[1];
    if (kind === 2) {
      const bt = (T - born[o]) / 0.28; if (bt <= 0) continue;
      proj(dogX[o], slots[o].z);
      const dg = DOGS[o === 0 ? 'leader' : o <= blacks ? ((o & 1) ? 'black' : 'xblack') : dogKind[o]];
      const ph = T * 11 + o * 1.7, hop = Math.abs(Math.sin(ph)) * (fv ? 12 : 7) * ps, sq = Math.sin(ph * 2) * 0.06;
      const hg = (o === 0 ? 68 : 55) * (bt < 1 ? easeBack(bt) : 1) * ps, h = hg * (1 + sq), w = hg * dg.ar * (1 - sq);
      if (shadows) c.drawImage(SHADOW, px - w * 0.5, py - 6 * ps, w, 12 * ps);
      c.drawImage(dg.spr[o === 0 ? 0 : dogFlip[o]], px - w / 2, py - h * dg.oy - hop, w, h);
    } else if (kind === 1) {
      const spr = fv ? HEART_RAINBOW[o.hue] : o.crit ? HEART_GOLD : o.homing ? HEART_PURPLE : HEART_PINK, big2 = o.crit ? 44 : 36;
      if (Q > 0.6) for (let g = 2; g >= 1; g--) {
        proj(o.x, o.z - 52 * g); const s = big2 * ps * (1 - g * 0.22);
        c.globalAlpha = 0.34 / g; c.drawImage(spr, px - s / 2, py - 34 * ps - s / 2, s, s);
      }
      c.globalAlpha = 1; proj(o.x, o.z);
      const sz = big2 * ps * (1 + Math.sin(T * 20 + o.ph) * 0.1);
      c.drawImage(spr, px - sz / 2, py - 34 * ps - sz / 2, sz, sz);
    } else if (kind === 3) {
      proj(clamp(packX + Math.sin(T * 5) * 14, -ROAD, ROAD), it[0]);
      const dg = DOGS.pup, hg = 40 * ps, hop = Math.abs(Math.sin(T * 14)) * 6 * ps;
      c.save(); c.translate(px, py - hop); c.rotate(Math.sin(T * 9) * 0.16);
      c.drawImage(dg.spr[0], -hg * dg.ar / 2, -hg * dg.oy, hg * dg.ar, hg); c.restore();
    } else if (kind === 0) {
      proj(o.k === 'gate' ? 0 : o.x, o.z);
      c.save(); c.translate(px, py); c.scale(ps, ps);
      c.globalAlpha = clamp((SPAWN_Z - o.z) / 300, 0, 1);
      if (o.k === 'en') drawGirl(o);
      else if (o.k === 'gate') {
        const f = o.done ? clamp(1 - o.dt / 0.4, 0, 1) : 1;
        drawGatePanel(o.L, -102, o.picked === 'L', o.picked === 'L' ? f : f * f);
        drawGatePanel(o.R, 102, o.picked === 'R', o.picked === 'R' ? f : f * f);
      } else if (o.k === 'item') drawItem(o);
      else drawCloud();
      c.restore(); c.globalAlpha = 1;
    } else if (kind === 4) {
      const z = it[0]; if (z < -170) continue;
      proj(((o & 1) ? 1 : -1) * (ROAD + 130 + hash(o) * 26), z);
      const a = art(o % 3 === 0 ? 'tree_b' : 'tree_a');
      c.globalAlpha = clamp((2750 - z) / 400, 0, 1);
      if (a) { const hh = 315 * ps, ww = hh * a.w / a.h; c.drawImage(a.img, px - ww / 2, py - hh * 0.985, ww, hh); }
      else { const ww = 225 * ps, hh = 275 * ps; c.drawImage(TREE_VEC, px - ww / 2, py - hh * 0.973, ww, hh); }
      c.globalAlpha = 1;
    } else if (kind === 5) {
      const z = it[0]; if (z < -170 || z > 2300) continue;
      for (let s = -1; s <= 1; s += 2) { proj(s * (ROAD + 26), z); c.save(); c.translate(px, py); c.scale(s * ps, ps); c.drawImage(FLAG, -30, -146, 60, 150); c.restore(); }
    } else {
      const z = it[0]; if (z < -170) continue;
      proj(((o & 1) ? 1 : -1) * (ROAD + 36 + hash(o + 3) * 48), z);
      const sz = 27 * ps; c.drawImage(FLOWERS[((o % 4) + 4) % 4], px - sz / 2, py - sz * 0.85, sz, sz);
    }
  }
  c.globalAlpha = 1;

  // 頭数バッジ
  if (state !== 'title') {
    proj(packX, packR * 0.62); const yy = Math.max(py - 78 * ps - packR * 0.1, 440), s = 1 + countPulse * 0.4;
    c.save(); c.translate(px, yy); c.scale(s, s);
    const str = fmt(Math.round(nDisp)), w = 46 + str.length * 14;
    c.fillStyle = fv ? rainbowGrad(c, -w / 2, w / 2, (realT * 9) | 0) : inv > 0 ? '#ffb02e' : '#ff5f9c';
    c.strokeStyle = '#fff'; c.lineWidth = 3; rr(c, -w / 2, -16, w, 32, 16); c.fill(); c.stroke();
    paw(c, -w / 2 + 18, 0, 8.5, '#fff'); txt(c, str, 11, 1, 22, '#fff', 'rgba(150,40,90,.55)', 3);
    c.restore();
  }
  fxDrawWorld();
  c.fillStyle = 'rgba(255,190,215,.9)';
  for (const p of petals) { ell(c, p.x, p.y, p.s, p.s * 0.55, p.a); c.fill(); }
  c.restore();

  const sl = Math.max(fk, Math.min(1, zoom * 14));
  if (sl > 0.05) drawSpeedLines(sl);
  if (state === 'title') drawTitle();
  fxDrawOverlay();
  if (state !== 'title') drawHUD(fv);
  if (state === 'play' && hintT > 0 && dist < 900) {
    c.globalAlpha = clamp(hintT, 0, 1);
    txt(c, '← スワイプでうごく →', W / 2, 752, 21, '#fff', '#d9558f', 6);
    c.fillStyle = 'rgba(255,255,255,.92)'; ell(c, W / 2 + Math.sin(realT * 3) * 44, 712, 13, 13); c.fill(); c.strokeStyle = '#ff7fb0'; c.lineWidth = 3; c.stroke();
    c.globalAlpha = 1;
  }
  if (state === 'clear') drawClear();
  drawCutin();
  if (paused) {
    c.fillStyle = 'rgba(120,40,90,.55)'; c.fillRect(0, 0, W, H);
    txt(c, 'ひとやすみ', W / 2, 360, 46, '#fff', '#d9558f', 9); txt(c, 'タップでさいかい', W / 2, 420, 22, '#fff', '#d9558f', 6);
  }
}

function roundBtn(x, label) {
  c.fillStyle = '#b05ad6'; c.strokeStyle = '#fff'; c.lineWidth = 3; ell(c, x, 31, 19, 19); c.fill(); c.stroke();
  txt(c, label, x, 32, 19, '#fff', null, 0);
}
function drawHUD(fv) {
  // コイン
  const cp = 1 + coinPulse * 0.22;
  c.fillStyle = 'rgba(130,60,110,.88)'; rr(c, 10, 14, 120, 34, 17); c.fill();
  c.save(); c.translate(COIN_X, COIN_Y); c.scale(cp, cp); c.fillStyle = '#ffcf3e'; c.strokeStyle = '#e09a12'; c.lineWidth = 2.5; ell(c, 0, 0, 16, 16); c.fill(); c.stroke(); paw(c, 0, 0, 8, '#fff6c8'); c.restore();
  txt(c, fmt(bank + coinDisp), 122, 32, 18, coinPulse > 0.2 ? '#fff3a0' : '#fff', null, 0, 'right');
  // ステージ
  c.fillStyle = '#ff5f9c'; c.strokeStyle = '#fff'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(140, 14); c.lineTo(334, 14); c.lineTo(324, 31); c.lineTo(334, 48); c.lineTo(140, 48); c.lineTo(150, 31); c.closePath(); c.fill(); c.stroke();
  paw(c, 170, 31, 7, '#fff'); paw(c, 304, 31, 7, '#fff');
  txt(c, 'Stage 1-1', 237, 32, 19, '#fff', '#c93a78', 4);
  roundBtn(366, soundOn ? '♪' : '×'); roundBtn(416, paused ? '▶' : 'II');
  // LOVE
  const p = clamp(loveShown / LOVE_TOTAL, 0, 1);
  c.fillStyle = 'rgba(255,255,255,.95)'; rr(c, 78, 60, 322, 30, 15); c.fill();
  c.fillStyle = '#ffd6e6'; rr(c, 82, 64, 314, 22, 11); c.fill();
  if (p > 0.02) { const gr = c.createLinearGradient(82, 0, 396, 0); gr.addColorStop(0, '#ff9cc4'); gr.addColorStop(1, '#ff4f93'); c.fillStyle = gr; rr(c, 82, 64, Math.max(22, 314 * p), 22, 11); c.fill(); }
  txt(c, Math.round(p * 100) + '%', 388, 76, 17, '#fff', '#d9458a', 4, 'right');
  c.fillStyle = '#ff4f93'; c.strokeStyle = '#fff'; c.lineWidth = 3.5; heartPath(c, 66, 74, 27); c.fill(); c.stroke();
  txt(c, 'LOVE', 66, 71, 13, '#fff', null, 0);
  // フィーバーゲージ（左のたて長）
  if (state === 'play') drawFeverGauge(fv);
  drawComboHUD();
  drawBossHUD(fv);
}
function drawFeverGauge(fv) {
  const fy = 232, fh = 262, fp = fv ? clamp(feverT / FEVER_SEC, 0, 1) : fever, hot = fv || fever >= 0.8;
  if (hot) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.5 + Math.sin(realT * 12) * 0.25; c.drawImage(GLOW_G, -30, fy - 40, 82, fh + 80); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
  c.fillStyle = 'rgba(255,255,255,.95)'; rr(c, 8, fy, 24, fh, 12); c.fill();
  c.fillStyle = '#f3d9ea'; rr(c, 11, fy + 3, 18, fh - 6, 9); c.fill();
  if (fp > 0.01) {
    const hh = Math.max(18, (fh - 6) * fp), gr = c.createLinearGradient(0, fy + fh, 0, fy);
    RAINBOW_COLS.forEach((col, i) => gr.addColorStop(i / 5, RAINBOW_COLS[(i + ((fv ? realT * 10 : 0) | 0)) % 6]));
    c.fillStyle = gr; rr(c, 11, fy + fh - 3 - hh, 18, hh, 9); c.fill();
    c.fillStyle = 'rgba(255,255,255,.45)'; rr(c, 13, fy + fh - 1 - hh, 5, Math.max(4, hh - 8), 2.5); c.fill();
  }
  const fs = 1 + (hot ? Math.sin(realT * 12) * 0.12 : 0);
  c.drawImage(STAR5, 20 - 19 * fs, fy - 14 - 19 * fs, 38 * fs, 38 * fs);
  c.save(); c.translate(20, fy + fh / 2); c.rotate(-Math.PI / 2); txt(c, fv ? 'FEVER!!' : 'FEVER', 0, 1, 13, '#fff', fv ? '#e0407f' : '#c08ab0', 3.5); c.restore();
}
function drawComboHUD() {
  if (combo >= 2 && state !== 'clear') {
    const s = 1 + comboPulse * 0.5, tier = combo >= 12 ? 3 : combo >= 8 ? 2 : combo >= 4 ? 1 : 0;
    c.save(); c.translate(W - 58, 300); c.rotate(0.07); c.scale(s, s);
    const str = String(combo), size = 46;
    c.save(); c.font = '800 ' + size + 'px ' + F; const fit = Math.min(1, 84 / c.measureText(str).width); c.scale(fit, fit);
    gradText(str, size, ['#ffffff', '#fff6a8', '#ffe36e', '#fff'][tier], ['#ffd0e4', '#ffb02e', '#ff6a1a', '#fff'][tier], ['#e0407f', '#e0407f', '#d0203f', '#e0407f'][tier], tier === 3);
    c.restore();
    txt(c, 'コンボ', 0, 34, 15, '#fff', '#e0407f', 4.5);
    if (comboT < 90) { const k = clamp(comboT / COMBO_SEC, 0, 1); c.fillStyle = 'rgba(120,50,90,.6)'; rr(c, -34, 46, 68, 7, 3.5); c.fill(); c.fillStyle = k < 0.3 ? '#ff5f5f' : '#ffe36e'; rr(c, -33, 47, Math.max(4, 66 * k), 5, 2.5); c.fill(); }
    c.restore();
  }
}
function drawBossHUD(fv) {
  let y = 102;
  if (boss && boss.arrived && !boss.melted) {
    const bp = clamp(boss.love / boss.hp, 0, 1);
    c.fillStyle = 'rgba(120,50,90,.82)'; rr(c, 95, 112, 262, 18, 9); c.fill();
    if (bp > 0.01) { const gr = c.createLinearGradient(95, 0, 357, 0); gr.addColorStop(0, '#ff9cc4'); gr.addColorStop(1, '#ff3d8a'); c.fillStyle = gr; rr(c, 98, 115, Math.max(12, 256 * bp), 12, 6); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,.6)'; for (let i = 1; i < 10; i++) c.fillRect(98 + 25.6 * i, 115, 1.5, 12);
    c.fillStyle = '#ff4f93'; c.strokeStyle = '#fff'; c.lineWidth = 2.5; heartPath(c, 92, 121, 14); c.fill(); c.stroke();
    txt(c, 'ツンツン姫', W / 2, 104, 14, '#fff', '#b03a78', 4);
    y = 140;
  }
  if (inv > 0) { chip('むてき ' + Math.ceil(inv), y, '#ffb02e'); y += 28; }
  if (fv) chip('フィーバー ' + Math.ceil(feverT), y, '#ff5f9c');
}
function chip(s, y, col) { c.font = '800 15px ' + F; const w = c.measureText(s).width + 24; c.fillStyle = col; c.strokeStyle = '#fff'; c.lineWidth = 2.5; rr(c, W / 2 - w / 2, y, w, 24, 12); c.fill(); c.stroke(); txt(c, s, W / 2, y + 13, 15, '#fff', null, 0); }

function drawArt(n, x, y, h, rot) {    // 足元 (x,y) に高さ h で置く
  const a = art(n); if (!a) return false;
  const w = h * a.w / a.h;
  if (rot) { c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(a.img, -w / 2, -h, w, h); c.restore(); }
  else c.drawImage(a.img, x - w / 2, y - h, w, h);
  return true;
}
function drawLoading() {
  const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#ffe3ef'); gr.addColorStop(1, '#ffc2da');
  c.fillStyle = gr; c.fillRect(0, 0, W, H);
  const p = artDone / ART_LIST.length;
  paw(c, W / 2, 330 - Math.abs(Math.sin(realT * 6)) * 22, 30, '#ff7fb0');
  txt(c, 'よみこみちゅう…', W / 2, 410, 24, '#fff', '#e0407f', 6);
  c.fillStyle = '#fff'; rr(c, 95, 440, 260, 20, 10); c.fill();
  c.fillStyle = '#ff7fb0'; rr(c, 98, 443, Math.max(14, 254 * p), 14, 7); c.fill();
}
function drawTitle() {
  c.fillStyle = 'rgba(255,225,238,.2)'; c.fillRect(0, 0, W, H);
  const b = Math.sin(realT * 2.4) * 5, hop = t => Math.abs(Math.sin(realT * 3 + t)) * 10;
  drawArt('g3_2', 60, 752 - hop(1), 205, Math.sin(realT * 3 + 1) * 0.03);
  drawArt('g4_2', 394, 756 - hop(2), 184, Math.sin(realT * 3 + 2) * 0.03);
  drawArt('g1_2', 112, 806 - hop(3), 236, Math.sin(realT * 3 + 3) * 0.03);
  drawArt('g2_2', 340, 806 - hop(4), 236, Math.sin(realT * 3 + 4) * 0.03);
  const ms = 1 + Math.sin(realT * 4) * 0.02;
  c.save(); c.translate(W / 2, 742); c.scale(1 / ms, ms);
  if (!drawArt('mascot_0', 0, 0, 205)) c.drawImage(DOG_VEC.leader, -70, -130, 140, 140);
  c.restore();
  c.save(); c.translate(W / 2, 212 + b); c.rotate(-0.04);
  c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.6; c.drawImage(GLOW_W, -260, -150, 520, 300); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  c.save(); c.translate(0, -44); gradText('まめしば', 68, '#fff7d6', '#ffb347', '#e8742a', false); c.restore();
  c.save(); c.translate(0, 34); c.font = '800 52px ' + F; const fit = Math.min(1, (W - 40) / c.measureText('メロメロ大行進').width); c.scale(fit, fit); gradText('メロメロ大行進', 52, '#ffffff', '#ffc2dc', '#e0407f', false); c.restore();
  c.restore();
  for (let i = 0; i < 5; i++) { const tw = Math.sin(realT * 4 + i * 1.7); if (tw > 0) { const s = 26 * tw; c.drawImage(SPARK_W, 60 + hash(i) * 330 - s / 2, 140 + hash(i + 7) * 150 - s / 2, s, s); } }
  c.drawImage(HEART_PINK, 34, 126 + b, 46, 46); c.drawImage(HEART_PINK, 372, 280 - b, 40, 40); c.drawImage(HEART_PURPLE, 380, 132 - b, 32, 32);
  txt(c, 'ハートでみんなをメロメロに♡', W / 2, 316, 19, '#fff', '#d9558f', 6);
  const s = 1 + Math.sin(realT * 5) * 0.05;
  c.save(); c.translate(W / 2, 396); c.scale(s, s);
  c.fillStyle = 'rgba(190,40,100,.35)'; rr(c, -134, -28, 268, 68, 34); c.fill();
  const gr = c.createLinearGradient(0, -34, 0, 34); gr.addColorStop(0, '#ff8fc0'); gr.addColorStop(1, '#ff4f93');
  c.fillStyle = gr; c.strokeStyle = '#fff'; c.lineWidth = 5; rr(c, -134, -34, 268, 68, 34); c.fill(); c.stroke();
  txt(c, 'タップでスタート', 0, 2, 27, '#fff', '#c93a78', 5);
  c.restore();
  if (save.bestN > 0) { let st = ''; for (let i = 0; i < 3; i++) st += i < save.best ? '★' : '☆'; txt(c, 'ベスト ' + st + '  ' + fmt(save.bestN) + '匹' + (save.bestRank ? '  ランク' + save.bestRank : ''), W / 2, 456, 17, '#fff', '#b05ad6', 5); }
  const L = levelOf(save.coins); if (L > 0) txt(c, 'わんこLv.' + L + '  スタート ' + (1 + L) + '匹', W / 2, 482, 16, '#fff', '#e0407f', 5);
  roundBtn(416, soundOn ? '♪' : '×');
}
function drawClear() {
  const t = clearT, a = clamp(t / 0.4, 0, 1);
  c.fillStyle = 'rgba(255,190,220,' + 0.5 * a + ')'; c.fillRect(0, 0, W, H);
  c.save(); c.translate(W / 2, 330); c.rotate(realT * 0.35); c.globalAlpha = 0.6 * a; c.drawImage(BURST, -470, -470, 940, 940); c.restore(); c.globalAlpha = 1;
  const up = easeOut(clamp((t - 0.3) / 0.5, 0, 1));
  [['g3_2', 52, 176], ['g1_2', 138, 156], ['g2_2', 312, 156], ['g4_2', 398, 156], ['boss_2', 225, 196]].forEach((q, i) => {
    drawArt(q[0], q[1], H + 8 + (1 - up) * 220 - Math.abs(Math.sin(realT * 6 + i * 1.3)) * 12, q[2], Math.sin(realT * 6 + i * 1.3) * 0.04);
  });
  const s = t < 0.4 ? easeBack(t / 0.4) : 1;
  c.save(); c.translate(W / 2, 352); c.scale(s, s);
  c.fillStyle = 'rgba(200,60,120,.25)'; rr(c, -185, -224, 370, 452, 34); c.fill();
  c.fillStyle = 'rgba(255,255,255,.97)'; c.strokeStyle = '#ff7fb0'; c.lineWidth = 6; rr(c, -185, -232, 370, 452, 34); c.fill(); c.stroke();
  c.save(); c.translate(0, -186); gradText('ステージクリア！', 36, '#ff9ec9', '#ff4f93', '#e0407f', stars === 3); c.restore();
  for (let i = 0; i < 3; i++) {
    const st = clamp((t - 0.55 - i * 0.38) / 0.22, 0, 1), on = i < stars;
    c.save(); c.translate((i - 1) * 88, -112 - (i === 1 ? 12 : 0)); c.rotate((i - 1) * 0.18);
    c.fillStyle = '#eadbe6'; star(c, 0, 0, 38); c.fill();
    if (on && st > 0) { const q = lerp(2.6, 1, easeOut(st)); c.scale(q, q); c.globalAlpha = st; c.fillStyle = '#ffcf3e'; c.strokeStyle = '#e09a12'; c.lineWidth = 4; c.lineJoin = 'round'; star(c, 0, 0, 38); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,255,255,.7)'; star(c, -6, -8, 9); c.fill(); }
    c.restore();
  }
  const rows = [['なかま', fmt(N) + ' 匹', '#ff7a1a', N], ['LOVE', Math.round(love / LOVE_TOTAL * 100) + ' %', '#ff4f93', love / LOVE_TOTAL * 100], ['さいだいコンボ', String(maxCombo), '#b05ad6', maxCombo], ['コイン', '+' + fmt(coins), '#e09a12', coins]];
  rows.forEach((r, i) => {
    const f = clamp((t - 2 - i * 0.24) / 0.45, 0, 1); if (f <= 0) return;
    const y = -32 + i * 39, v = r[3] * easeOut(f);
    const val = i === 0 ? fmt(v) + ' 匹' : i === 1 ? Math.round(v) + ' %' : i === 3 ? '+' + fmt(v) : String(Math.round(v));
    c.globalAlpha = Math.min(1, f * 3);
    txt(c, r[0], -152, y, 20, '#b06a8c', null, 0, 'left'); txt(c, f >= 1 ? r[1] : val, 152, y, 29 * (f < 1 ? 1 : 1 + Math.max(0, 0.25 - (t - 2.45 - i * 0.24)) * 1.2), r[2], null, 0, 'right');
  });
  c.globalAlpha = 1;
  if (newRec && t > 3.1) { const q = easeBack(clamp((t - 3.1) / 0.3, 0, 1)); c.save(); c.translate(-104, -62); c.rotate(-0.1); c.scale(q, q); c.fillStyle = '#ffcf3e'; c.strokeStyle = '#fff'; c.lineWidth = 3; rr(c, -74, -12, 148, 24, 12); c.fill(); c.stroke(); txt(c, 'NEW RECORD!', 0, 1, 15, '#fff', '#d07a00', 4); c.restore(); }
  if (t > 3.2) {                      // わんこレベル
    const L = levelOf(lvCoins), a0 = lvNeed(L), a1 = lvNeed(L + 1), fr = L >= 9 ? 1 : clamp((lvCoins - a0) / (a1 - a0), 0, 1);
    c.globalAlpha = clamp((t - 3.2) / 0.3, 0, 1);
    txt(c, 'わんこLv.' + L, -152, 127, 17, '#b05ad6', null, 0, 'left');
    c.fillStyle = '#f0dcea'; rr(c, -52, 118, 204, 18, 9); c.fill();
    if (fr > 0.01) { const gr = c.createLinearGradient(-52, 0, 152, 0); gr.addColorStop(0, '#ffe36e'); gr.addColorStop(1, '#ff9a1a'); c.fillStyle = gr; rr(c, -50, 120, Math.max(14, 200 * fr), 14, 7); c.fill(); }
    txt(c, L >= 9 ? 'MAX！スタート ' + (1 + L) + '匹' : 'あと ' + fmt(a1 - lvCoins) + ' コインで スタート +1匹', 152, 148, 11.5, '#b06a8c', null, 0, 'right');
    c.globalAlpha = 1;
  }
  if (t > 3) {
    const bs = 1 + Math.sin(realT * 5) * 0.04; c.save(); c.translate(0, 192); c.scale(bs, bs);
    const gr = c.createLinearGradient(0, -28, 0, 28); gr.addColorStop(0, '#ff8fc0'); gr.addColorStop(1, '#ff4f93');
    c.fillStyle = gr; c.strokeStyle = '#ffd0e2'; c.lineWidth = 4; rr(c, -124, -28, 248, 56, 28); c.fill(); c.stroke();
    txt(c, 'もういっかい', 0, 2, 25, '#fff', '#c93a78', 5); c.restore();
  }
  c.restore();
  if (a >= 1) drawArt('mascot_2', 50, 180 + Math.sin(realT * 4) * 4, 124, Math.sin(realT * 4) * 0.05);
  // ランクのハンコ
  if (t > 1.85) {
    const q = lerp(3, 1, easeOut(clamp((t - 1.85) / 0.2, 0, 1)));
    c.save(); c.translate(396, 124); c.rotate(0.2); c.scale(q, q); c.globalAlpha = clamp((t - 1.85) / 0.12, 0, 1);
    c.fillStyle = rank === 'S' ? rainbowGrad(c, -40, 40, (realT * 9) | 0) : rank === 'A' ? '#ff7a1a' : rank === 'B' ? '#4da6ff' : '#9a8cc0';
    c.strokeStyle = '#fff'; c.lineWidth = 5; ell(c, 0, 0, 40, 40); c.fill(); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2; ell(c, 0, 0, 32, 32); c.stroke();
    txt(c, rank, 0, 8, 42, '#fff', 'rgba(120,40,80,.5)', 5); txt(c, 'RANK', 0, -22, 10, '#fff', 'rgba(120,40,80,.5)', 2.5);
    c.restore(); c.globalAlpha = 1;
  }
}

// ───────────── 入力 ─────────────
const keys = { l: false, r: false };
let dragging = false, lastX = 0;
function pos(ev) { const r = cv.getBoundingClientRect(); return [(ev.clientX - r.left) * W / r.width, (ev.clientY - r.top) * H / r.height]; }
function setPause(p) { if (paused === p) return; paused = p; audioPause(p); }
cv.addEventListener('pointerdown', ev => {
  ev.preventDefault(); initAudio();
  if (state === 'load') return;
  const [x, y] = pos(ev);
  if (Math.hypot(x - 416, y - 31) < 24) { if (state === 'title') toggleSound(); else if (state === 'play') setPause(!paused); return; }
  if (state !== 'title' && Math.hypot(x - 366, y - 31) < 24) { toggleSound(); return; }
  if (paused) { setPause(false); return; }
  if (state === 'title') start();
  else if (state === 'clear') { if (clearT > 3 && x > 90 && x < 360 && y > 508 && y < 580) start(); return; }
  dragging = true; lastX = x;
  try { cv.setPointerCapture(ev.pointerId); } catch (e) { }
});
cv.addEventListener('pointermove', ev => { if (!dragging) return; const [x] = pos(ev); packTX += (x - lastX) * 1.2; lastX = x; });
const pointerUp = () => { dragging = false; };
cv.addEventListener('pointerup', pointerUp); cv.addEventListener('pointercancel', pointerUp);
addEventListener('keydown', ev => {
  if (ev.key === 'ArrowLeft' || ev.key === 'a') keys.l = true;
  else if (ev.key === 'ArrowRight' || ev.key === 'd') keys.r = true;
  else if (ev.key === ' ' || ev.key === 'Enter') {
    initAudio(); ev.preventDefault();
    if (state === 'title' || (state === 'clear' && clearT > 3)) start(); else if (state === 'play') setPause(!paused);
  }
});
addEventListener('keyup', ev => { if (ev.key === 'ArrowLeft' || ev.key === 'a') keys.l = false; if (ev.key === 'ArrowRight' || ev.key === 'd') keys.r = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') setPause(true); });

// ───────────── ループ ─────────────
let last = performance.now(), ftAvg = 16.7, slowFrames = 0;
function frame(now) {
  const raw = (now - last) / 1000; last = now;
  ftAvg += (Math.min(100, raw * 1000) - ftAvg) * 0.05;
  if (!lockQ && state === 'play' && !paused && ftAvg > 27) {       // 重い端末では演出を軽くする
    if (++slowFrames > 90) { slowFrames = 0; if (Q > 0.45) { Q = Math.max(0.4, Q - 0.2); if (Q < 0.7 && maxK > 1.5) { maxK = 1.5; resize(); } } }
  } else slowFrames = Math.max(0, slowFrames - 1);
  if (!paused && !manual) update(Math.min(0.034, raw));
  musicTick(); draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// テスト用フック
window.__game = {
  get s() { return { state, N, dist, love, total: LOVE_TOTAL, stars, rank, packX, combo, maxCombo, coins, fever, feverT, Q, cutin: !!cutin, boss: boss && { arrived: boss.arrived, love: boss.love, hp: boss.hp }, ents }; },
  steer(x) { packTX = x; }, step(dt) { update(dt); }, draw,
  lock() { lockQ = true; Q = 1; }, manual(v) { manual = v; }, art() { return artDone + '/' + ART_LIST.length; },
};
