'use strict';
// ───────────── ゲーム本体 ─────────────
const slots = [];
for (let i = 0; i < MAX_SHOWN; i++) { const r = 13.5 * Math.sqrt(i), a = i * 2.39996; slots.push({ x: Math.cos(a) * r, z: Math.sin(a) * r * 0.62 }); }
const dogX = new Float32Array(MAX_SHOWN), born = new Float32Array(MAX_SHOWN);
const DOG_POOL = ['green', 'blue', 'cream', 'xgreen', 'xblue', 'xcream', 'green', 'xleader', 'blue', 'cream'];
const dogKind = [], dogFlip = [];
for (let i = 0; i < MAX_SHOWN; i++) { dogKind.push(DOG_POOL[(hash(i + 5) * DOG_POOL.length) | 0]); dogFlip.push(hash(i + 77) < 0.5 ? 1 : 0); }
const SHADOW = (() => { const [cvs, g] = mk(32, 12, 2); const gr = g.createRadialGradient(16, 6, 0, 16, 6, 16); gr.addColorStop(0, 'rgba(110,50,90,.34)'); gr.addColorStop(1, 'rgba(110,50,90,0)'); g.scale(1, 0.375); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return cvs; })();

// さいきょうの時間（フィーバー・こいぬ）は 10秒。めったに 来ない ごほうびなので、ゲージは ゆっくり たまる
const FEVER_SEC = 10, PUP_SEC = 10, FEVER_K = 0.42, BONE = 0.5 / FEVER_K, BOSS_HP = 2.6;
let state = 'boot', paused = false, T = 0, realT = 0, dist = 0, loadT = 0;
let stageIdx = 0, ST = STAGES[0], B = ST.boss, selT = 0, secretTap = 0;
let winds = [], beams = [], windDir = 0, gustT = 0, gustDir = 0, gacha = null, tips = {}, tipQ = [], unlockedNow = 0, firstClear = false;
let ices = [], onIce = false, candyN = 0, candyT = 0, selPage = 0;
let N = 1, shown = 1, nDisp = 1, packX = 0, packTX = 0, packR = 0, blacks = 0, inv = 0, pupOut = 0;
let ents = [], hearts = [];
let love = 0, loveShown = 0, coins = 0, bank = 0, emitAcc = 0, countPulse = 0;
let combo = 0, comboT = 0, comboPulse = 0, maxCombo = 0, melts = 0;
let fever = 0, feverT = 0, feverN = 0;
let boss = null, bossGateT = 0, bossAtkT = 0, bossChunk = 0, bossAtkN = 0, bossTX = 0, bossStepT = 0, bossMT = 0, finT = 0, finGo = false;
let clearT = 0, stars = 0, rank = 'C', newRec = false, tickT = 0;
let hintT = 0, mileIdx = 0, barkT = 1, lockQ = false, manual = false;
// セーブ：コイン・むずかしさごとに「どこまで進んだか u」と「ステージごとのベスト st {s:星, r:ランク, n:頭数, c:コンボ}」
// save.unlocked / save.st は、いま選んでいる むずかしさ のぶんを指す
const save = {
  coins: 0, diff: 0, dmax: 0, d: DIFFS.map(() => ({ u: 1, st: {}, pg: {}, tm: {} })),      // pg:しっぱいした時の「どこまで行けたか(%)」 tm:いちばん はやい クリア [秒, 走りの記録（ゴースト）, 道の長さ]
  // むずかしさに関係なく共通：n えらんだスキルの数 / sp つかったコイン / own きせかえ / h,t つけているハートとぼうし / nw あたらしいきせかえ / ch [宝箱をあけた数, 大あたりが出ていない回数] / mix 見つけたくみあわせ / dug ほった所 / sec 見つけたちかみち / tool スコップ / tp ヒントを見せた回数
  x: { n: 0, sp: 0, own: [], h: '', t: '', nw: 0, ch: [0, 0], mix: [], dug: [], sec: [], tool: 0, tp: {} },
  get r() { return this.d[this.diff]; },
  get unlocked() { return this.d[this.diff].u; }, set unlocked(v) { this.d[this.diff].u = v; },
  get st() { return this.d[this.diff].st; }, set st(v) { this.d[this.diff].st = v; },
};
function unlockAll() { save.dmax = DIFFS.length - 1; for (const r of save.d) r.u = STAGES.length; }
try {
  const s = JSON.parse(localStorage.getItem('mameshiba_meromero') || 'null');
  if (s) {
    const num = (v, a, b) => { v = Math.floor(+v); return v >= a ? Math.min(v, b) : a; }, obj = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {};      // こわれた値は さいしょの値に もどす
    const only = (o, f) => Object.fromEntries(Object.entries(obj(o)).filter(e => f(e[1])));
    const row = (r, u) => ({ u: num(u, 1, STAGES.length), st: only(r.st, v => v && v.s >= 0), pg: only(r.pg, v => v >= 0), tm: only(r.tm, v => Array.isArray(v) && v[0] > 0 && typeof v[1] === 'string') });
    save.coins = num(s.coins, 0, 1e12); save.d[0] = row(s, s.unlocked);
    if (!s.st && s.best > 0) { save.st[1] = { s: s.best, r: s.bestRank || 'C', n: s.bestN || 0, c: s.bestCombo || 0 }; save.unlocked = 2; }   // 1面だけだった頃の記録
    if (Array.isArray(s.hd)) s.hd.forEach((r, i) => { if (r && save.d[i + 1]) save.d[i + 1] = row(r, r.u); });   // ノーマル以上の記録
    save.dmax = num(s.dmax, 0, DIFFS.length - 1); save.diff = num(s.diff, 0, save.dmax);
    if (s.x) for (const k in save.x) if (typeof s.x[k] === typeof save.x[k] && Array.isArray(s.x[k]) === Array.isArray(save.x[k])) save.x[k] = s.x[k];
    const x = save.x; x.own = x.own.filter(k => wearBy(k)); if (!x.own.includes(x.h)) x.h = ''; if (!x.own.includes(x.t)) x.t = ''; x.sp = num(x.sp, 0, save.coins); x.n = num(x.n, 0, 1e9); x.ch = [num(x.ch[0], 0, 1e9), num(x.ch[1], 0, BOX_PITY)]; x.tp = obj(x.tp);
    if (save.d.some(r => r.st[3] && r.st[3].s)) save.x.tool = 1;          // 3面を もうクリアしている人は スコップを もっている
  }
  if (/[?&]all\b/.test(location.search)) unlockAll();
} catch (e) { }
let DF = DIFFS[save.diff], failT = 0, failWhy = '', diffNew = 0, diffNewAt = 0, allDone = false;
// わんこレベル：ためたコインに応じて、スタート時の仲間が増える（最大 +9匹）
const lvNeed = L => 600 * L * (L + 1) / 2;
function levelOf(t) { let L = 0; while (L < 9 && t >= lvNeed(L + 1)) L++; return L; }
let lvCoins = 0, lvShown = 0;
function persist() { try { localStorage.setItem('mameshiba_meromero', JSON.stringify({ coins: save.coins, unlocked: save.d[0].u, st: save.d[0].st, pg: save.d[0].pg, tm: save.d[0].tm, diff: save.diff, dmax: save.dmax, hd: save.d.slice(1), x: save.x })); } catch (e) { } }
wearOn();

const petals = [];
for (let i = 0; i < 26; i++) petals.push({ x: rnd(0, W), y: rnd(0, H), v: rnd(25, 60), a: rnd(0, TAU), s: rnd(3, 6), w: rnd(1, 3) });

function parseOp(s) { if (s === '？') return { s, op: '?', v: 0, good: true, jack: false, gacha: true, hd: -1 }; const op = s[0], v = +s.slice(1); return { s, op, v, good: op === '+' || op === '×', jack: op === '×' && v >= 5, hd: -1 }; }
const BOSS_W = 10;
let LOVE_TOTAL = BOSS_W;
const MILES = [10, 30, 50, 100, 200, 300, 500, 1000, 2000, 5000, 10000, 20000, 50000, MAX_COUNT];

function reset() {
  fxReset(); LV = layout(ST); BOSS_D = LV.bossD;
  dist = 0; N = shown = nDisp = 1 + levelOf(save.coins); packX = packTX = 0; blacks = 0; inv = 0; pupOut = 0;
  ents = []; hearts = []; love = 0; loveShown = 0; coins = 0; bank0 = save.coins; bank = wallet(); failBank = 0; emitAcc = 0;
  combo = 0; comboT = 0; maxCombo = 0; melts = 0; fever = 0; feverT = 0; feverN = 0;
  boss = null; bossGateT = 3; bossAtkT = 1.6; bossChunk = 0; bossAtkN = 0; bossTX = 0; bossStepT = 0; bossMT = 0; finT = 0; finGo = false;
  clearT = 0; stars = 0; newRec = false; hintT = 4; mileIdx = 0; barkT = 1;
  winds = []; beams = []; windDir = 0; gustT = 0; gacha = null; tips = {}; tipQ = []; unlockedNow = 0;
  ices = []; onIce = false; candyN = 0; candyT = 0; diffNew = 0; failT = 0; allDone = false;
  hand = -1; handPulse = 0; sameN = 0; hurtN = 0; shieldOn = false; shieldN = shareAcc = shotN = famN = 0; sk = {}; mixOn = {};
  rest = useG = fork = cast = nar = just = warp = box = null; useT = openD = openT = 0; justRes = 0; pawN = 0; helpAt = 0; cntTick = 0; cpI = 0; ghoRec = []; ghoB = []; boxDone = false; toolNew = false;
  gho = openGhost(save.r.tm[ST.id]); ghI = 0; runT = clearSec = 0; timeNew = 0; pocket = pocketN = pocketEnd = pocketP = pocketShake = 0; burrow = tapR = null; spdK = 1; calmK = 0; calmOn = false; for (const q of LV.calms) q.said = false;
  for (let i = 0; i < shown; i++) { dogX[i] = slots[i].x; born[i] = -9; }
  LOVE_TOTAL = BOSS_W;
  for (const l of LV.list) {
    if (l.gate) {
      const g = { k: 'gate', d: l.d, L: parseOp(l.gate[0]), R: parseOp(l.gate[1]), done: false, dt: 0, z: 9999 };
      if (l.gh) { g.L.hd = l.gh[0]; g.R.hd = l.gh[1]; g.nh = l.nh; }
      if (l.alt) { g.alt = [parseOp(l.alt[0]), parseOp(l.alt[1])]; if (l.gh) { g.alt[0].hd = l.gh[1]; g.alt[1].hd = l.gh[0]; } g.gA = [g.L, g.R]; g.gp = 0; g.gf = 0; g.lock = false; }   // チカチカ入れかわるゲート
      ents.push(g);
    }
    if (l.en) l.en.forEach((e, j) => { LOVE_TOTAL++; ents.push({ k: 'en', hd: l.hd ? l.hd[j] : -1, d: l.d + e.dz, x: e.x, x0: e.x, mv: Math.max(e.mv, DF.sway), tp: e.tp, tpT: rnd(1.2, 2.4), type: e.type, hp: e.hp * (1 + (DF.hp - 1) * l.u), exp: l.exp, love: 0, r: 54, melted: false, mt: 0, hit: 0, touched: false, seen: false, st: 0, pop: 0, dmgAcc: 0, dmgT: 0, crit: false, ph: rnd(0, TAU), z: 9999 }); });
    if (l.item) ents.push({ k: 'item', d: l.d, x: l.x, it: l.item, q: l.k || 1, rk: l.rk || 0, done: false, z: 9999 });
    if (l.car) for (const x of l.car) ents.push({ k: 'car', d: l.d + CAR_RUN, x, vz: CAR_VZ, on: false, done: false, born: -9, z: 9999 });   // l.d のあたりで群れとすれ違う
    if (l.wind) winds.push({ d0: l.d, d1: l.d + l.len, dir: l.wind, on: false });
    if (l.wisp) for (const x of l.wisp) ents.push({ k: 'proj', d: l.d, x, x0: x, wob: 76, ws: 1.5, vz: 0, spr: 'wisp', frac: 0.06, php: 1, pk: 2, done: false, born: -rnd(0, 9), ph: rnd(0, TAU), z: 9999 });   // ゆらゆら ひとだま
    if (l.coin != null) ents.push({ k: 'coin', d: l.d, x: l.coin, big: !!l.big, rk: l.rk || 0, done: false, z: 9999 });
    if (l.haz != null) ents.push({ k: 'proj', d: l.d, x: l.haz, x0: l.haz, wob: 0, vz: 0, spr: B.proj, frac: 0.08, php: 1, pk: 3, haz: true, done: false, born: -rnd(0, 9), ph: rnd(0, TAU), z: 9999 });
    if (l.fork) ents.push({ k: 'fork', d: l.d, s: l.fork, len: l.len, on: false, z: 9999 });
    if (l.rest) ents.push({ k: 'rest', d: l.d, last: l.rest === 2, on: false, z: 9999 });
    if (l.paw != null) ents.push({ k: 'paw', d: l.d, x: l.x, i: l.paw, hit: false, done: false, z: 9999 });
    if (l.mound != null) ents.push({ k: 'mound', d: l.d, x: l.mound, dash: !!l.dash, done: false, dug: false, z: 9999 });
    if (l.candy) for (let i = 0, n = l.candy[2]; i < n; i++) ents.push({ k: 'item', d: l.d + i * 85, x: n > 1 ? lerp(l.candy[0], l.candy[1], i / (n - 1)) : l.candy[0], it: 'candy', ci: i, done: false, z: 9999 });
    if (l.ice) ices.push({ d0: l.d, d1: l.d + l.ice, on: false, holes: LV.list.filter(q => q.wisp && q.d > l.d - 100 && q.d < l.d + l.ice + 100).map(q => q.d) });
    if (l.wave != null) ents.push({ k: 'wave', d: l.d, gap: l.wave, done: false, seen: false, z: 9999 });
  }
}
const CAR_ON_Z = 1500, CAR_VZ = 260, CAR_RUN = CAR_ON_Z * CAR_VZ / (SPEED + CAR_VZ);
// ステージを切り替えて読み込み画面へ。ほかのステージの素材は手放す
function goStage(i) {
  stageIdx = i; ST = STAGES[i]; B = ST.boss; DF = DIFFS[save.diff]; failN = 0; cp = null; rest = just = warp = box = burrow = tapR = null; calmOn = false; renderFever();
  releaseArt(new Set(COMMON_ART.concat(ST.art))); releaseSnd(new Set(ST.snd));
  needArt(ST.art); needSnd(ST.snd);
  fxReset(); state = 'load'; loadT = 0; paused = false;
}
const stageProgress = () => (artProgress(ST.art) + sndProgress(ST.snd)) / 2;
function toSelect() {
  const at = state === 'title' || state === 'boot' || state === 'diff' ? Math.min(save.unlocked, STAGES.length) - 1 : unlockedNow ? unlockedNow - 1 : stageIdx;
  selPage = clamp(Math.floor(at / 5), 0, PAGES - 1);
  fxReset(); state = 'select'; selT = 0; paused = false; feverT = 0; rest = just = warp = box = cast = burrow = tapR = null; calmOn = false; failN = 0; cp = null;
}
function toDress() { fxReset(); state = 'dress'; selT = 0; dBuy = ''; save.x.nw = 0; persist(); }
const PAGES = Math.ceil(STAGES.length / 5);
function toDiff() { fxReset(); state = 'diff'; selT = 0; paused = false; feverT = 0; }
// しっぱい（ノーマル以上）：なかまが0匹 / ボス戦の時間ぎれ。コインは半分もらえる
function failStage(why) {
  if (state !== 'play' || just || warp) return;
  failPct = progPct(); const pg = save.r.pg; failBest = pg[ST.id] || 0; failNew = failBest > 0 && failPct >= failBest + 1; if (failPct > failBest) pg[ST.id] = Math.round(failPct * 10) / 10;
  state = 'fail'; failT = 0; failWhy = why; paused = false; failN++;
  hearts.length = 0; beams.length = 0; gustT = 0; feverT = 0; fever = 0; combo = 0; comboT = 0; inv = 0; gacha = null; cast = null; openT = openD = 0; rest = burrow = tapR = null; pocket = pocketN = 0; cutin = null; freeze = 0;
  failBank = Math.max(failBank, Math.floor(coins / 2)); save.coins = bank0 + failBank; coinDisp = failBank; coinsFx.length = 0; persist();
  shakeIt(0.5); flashIt('#cdbcf5', 0.5); SYN.bad();
}
function start(cont) {                    // cont：しっぱいした場所の ちかくから つづける
  let cheer = 0; const again = cont && cp;
  if (again) cheer = resumeCp();
  else { cp = null; reset(); if (failN) { cheer = Math.min(4, failN) * 2; setCount(N + cheer); } }
  buildBG(ST.th); state = 'play'; paused = false;
  if (!sfx('bark', 0.6)) SYN.bark();
  if (!failN) voice(ST.intro, 5); flashIt('#fff', 0.5); punch(0.06);
  confetti(W / 2, 360, 50, 520);
  slam(failN ? 'もういちど！' : 'スタート！', { size: 56, y: 300, dur: failN ? 1 : 1.3, colA: '#ffffff', colB: '#ffc2dc', stroke: '#e0407f', shake: 0.1, sub: cheer ? 'おうえん +' + cheer + '匹' : 'ステージ' + ST.id + '  ' + ST.name + (save.diff ? '  ・' + DF.name : '') });
}
// ヒント：1つずつ じゅんばんに、画面の下に出す。おなじヒントは ぜんぶで3回まで
function tip(k, text, col) { if (tips[k]) return; tips[k] = 1; const n = save.x.tp[k] || 0; if (n >= 3) return; save.x.tp[k] = n + 1; tipQ.push({ text, col: col || '#ff7a1a', t: 0 }); }
function drawTip() {
  const q = tipQ[0]; if (!q || rest || just || warp || cutin) return; const a = clamp(Math.min(q.t / 0.15, (2.6 - q.t) / 0.25), 0, 1);
  c.save(); c.globalAlpha = a; c.translate(W / 2, 730 + (1 - a) * 10); c.font = '800 18px ' + F; const w = c.measureText(q.text).width, k = Math.min(1, (W - 60) / w); c.scale(k, k);
  c.fillStyle = 'rgba(255,255,255,.95)'; c.strokeStyle = q.col; c.lineWidth = 3.5; rr(c, -w / 2 - 17, -18, w + 34, 36, 18); c.fill(); c.stroke(); txt(c, q.text, 0, 1, 18, q.col, null, 0); c.restore();
}
// 群れの当たり判定の広がり。大群でもよけられるように上限つき
const packHit = () => Math.min(packR, 80) * (has('slim') ? 0.36 : 0.6);
function hitPack(frac, word) {
  proj(packX, 0);
  if (mighty() || burrow) { pop('へっちゃら！', px, py - 80, '#ffb02e', 24); return; }
  if (shieldOn) { blockHit(); return; }
  frac = Math.min(0.6, frac * DF.dmg); comboHurt(); proj(packX, 0);
  if (N > 1 || DF.fail) { const d = setCount(N - Math.max(1, Math.ceil(N * frac))); pop(d + '匹…', px, py - 90, '#7c6a9c', 26); shakeIt(0.3); if (!sfx('s_bad', 0.6)) SYN.bad(); }
  else { pop(word || 'ぷんぷん！', px, py - 80, '#7c6a9c', 22); shakeIt(0.2); SYN.bad(); }
}
function windStart(dir, word) {
  sfx('s_wind', 0.7, 1, 0.6); shakeIt(0.12);
  pop((dir > 0 ? '' : '← ') + (word || 'らんきりゅう！') + (dir > 0 ? ' →' : ''), W / 2, 330, '#3a9ae0', 26, 1.6);
  tip('wind', 'かぜに さからって スワイプ！', '#3a9ae0');
}

function setCount(n) {
  n = clamp(Math.round(n), DF.fail && state === 'play' ? 0 : 1, MAX_COUNT);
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
  if (N === 0) failStage('zero');
  return diff;
}
function checkMiles(old) {
  let hit = 0; while (mileIdx < MILES.length && N >= MILES[mileIdx]) { hit = MILES[mileIdx]; mileIdx++; }
  if (!hit) return false;
  proj(packX, 0);
  if (hit < 100) { pop(hit + '匹！', W / 2, 318, '#ff7a1a', 30, 1.2); burst(px, py - 40, 10, [SPARK_Y, SPARK_W], 300, { size: 18, add: true }); return false; }
  slam(hit >= MAX_COUNT ? 'カンスト！！' : hit + '匹とっぱ！', { rainbow: hit >= 1000, size: 48, dur: 1.5, sub: old + ' → ' + N + '匹', colA: '#fff9c0', colB: '#ff8a1a', stroke: '#e0407f', shake: 0.35 });
  for (let i = 0; i < 5; i++) after(i * 0.16, () => firework(rnd(50, W - 50), rnd(210, 430), hit >= 1000));
  confetti(W / 2, 320, 70, 560); vigIt(VIG_G, 0.9);
  sfx('s_puppies', 0.75); voice(hit >= 1000 ? 'v_sen' : hit === 100 ? 'v_hyaku' : 'march', 3);
  const bonus = hit <= 1000 ? hit : Math.round((1000 + 13 * Math.sqrt(hit)) / 100) * 100; coins += bonus; coinsTo(px, py - 60, 12, bonus);
  return true;
}
function addFever(a) {
  if (feverT > 0 || state !== 'play' || fever >= 1) return;
  fever = Math.min(1, fever + a * FEVER_K);
  if (fever >= 1) { useT = 0.35; pop('ゲージ まんたん！', W / 2, 300, '#e0407f', 28, 1.4); tip('use', 'つかいみちを ゲートで えらぼう！', '#b05ad6'); sfx('s_sparkle', 0.7); SYN.item(); }   // 勝手には つかわない。つかいみちは 自分でえらぶ
}
function startFever() {
  feverT = feverSec(); feverN++; tip('fever', 'だれにも とめられない！ にげる子を おいかけよう', '#e0407f');
  startCutin({ img: 'mascot_1', title: 'メロメロ\nフィーバー!!', dur: 1.05, y: 390, colA: '#ffe36e', colB: '#ff7fb0', stroke: '#e0407f', rainbow: true, ph: 216, py: -8, px: 116, size: 40, rim: '#ffffff' });
  voice('v_fever', 4); sfx('s_fever', 0.8); flashIt('#fff6c0', 0.6); punch(0.08); shakeIt(0.35); vigIt(VIG_G, 1);
  for (let i = 0; i < 4; i++) after(0.25 + i * 0.18, () => firework(rnd(50, W - 50), rnd(230, 430), true));
  confetti(W / 2, 330, 80, 560);
  try { navigator.vibrate && navigator.vibrate([20, 30, 20, 30, 60]); } catch (e) { }
}
const PRAISE = { 3: ['ナイス！', 'v_nice'], 5: ['すご〜い！', 'v_sugoi'], 8: ['さいこう〜！', 'v_saikou'], 12: ['やば〜い！', 'v_yabai'] };
function addCombo(kind) {
  if (state !== 'play') return;
  combo++; comboTime(kind); comboPulse = 1; if (combo > maxCombo) maxCombo = combo; if (kind !== 'coin') pocketAdd();
  SYN.combo(combo);
  let p = PRAISE[combo];
  if (!p && combo > 12 && combo % (combo > 30 ? 10 : 5) === 0) p = [combo >= 50 ? 'でんせつの コンボ！！' : pick(['とまらな〜い！', 'かみコンボ！', 'メロメロむそう！', 'もっともっと〜！']), pick(['v_yabai', 'v_saikou', 'v_sugoi'])];
  if (p) {
    if (combo >= 20) { for (let i = 0; i < (combo >= 30 ? 4 : 2); i++) after(i * 0.12, () => firework(rnd(40, W - 40), rnd(220, 440), true)); shakeIt(0.25); }
    slam(p[0], { size: combo >= 30 ? 50 : 44, y: 268, dur: 0.95, colA: '#fff9c0', colB: combo >= 8 ? '#ff7a1a' : '#ffb02e', stroke: combo >= 8 ? '#e0305f' : '#e0407f', rainbow: combo >= 12, shake: 0.12, sub: combo + 'コンボ' });
    voice(p[1], 2); vigIt(combo >= 8 ? VIG_G : VIG_P, 0.7);
  }
}

function applyGate(g) {
  const left = packX <= 0, o = left ? g.L : g.R;
  g.picked = left ? 'L' : 'R';
  if (state !== 'play' || just) return;      // ボスをメロメロにした後は素通り
  if (g.use) { applyUse(o); return; }
  if (o.hd >= 0) { if (o.hd !== hand) { hand = o.hd; handPulse = 1; } tip('hand', HAND_NAME[hand] + 'に なった！ かてる相手は 1.5ばい', HAND_COL[hand][1]); }
  if (!o.gacha) { doGate(o, left, ''); return; }
  // ガチャ：カプセルがガタガタ…ポン！で中身がきまる
  let r = Math.random() * 100, tier = 0; while (tier < GACHA.length - 1 && r >= GACHA[tier][1]) { r -= GACHA[tier][1]; tier++; }
  const res = parseOp(GACHA[tier][0]); res.jack = tier === GACHA.length - 1; res.hd = o.hd;
  gacha = { t: 0, dur: 0.72, tier }; hitStop(0.72); sfx('s_gacha', 0.9); g.hold = true;
  after(0.7, () => { gacha = null; g.hold = false; g[g.picked] = res; if (state === 'play') doGate(res, left, GACHA[tier][2]); });
}
function doGate(o, left, label) {
  proj(packX, 0); const sx = px, sy = py;
  if (!o.good && mighty()) { pop('へっちゃら！', sx, sy - 120, '#ffb02e', 26); SYN.item(); return; }
  let n = N;
  if (o.op === '+') n += o.v; else if (o.op === '×') n *= o.v; else if (o.op === '−') n -= o.v; else n = Math.ceil(n / o.v);
  const old = N; setCount(n);
  if (o.good) addCombo('gate'); else { combo = Math.floor(combo / 2); if (!combo) comboT = 0; }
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
    slam(label || 'ジャックポット！！', { rainbow: true, size: 46, sub: (label ? o.s + '  ' : '') + old + ' → ' + N + '匹', dur: 1.5, shake: 0.4 });
    sfx('s_jackpot', 0.8); voice('v_jackpot', 4);
    gain(100, sx, sy - 60, 22);
    for (let i = 0; i < 4; i++) after(0.15 + i * 0.15, () => firework(rnd(50, W - 50), rnd(220, 430), true));
    after(1.65, () => { if (state === 'play') checkMiles(old); });
    after(3.4, () => addFever(0.4));
  } else {
    addFever(0.05);
    if (label) pop(label, W / 2, 196, tierCol(o), 26, 1.3);
    if (!checkMiles(old)) slam(o.s + '！', { size: 62, y: 262, dur: 0.85, colA: '#ffffff', colB: o.op === '×' ? '#ffc3dc' : '#bfe6ff', stroke: o.op === '×' ? '#e0407f' : '#2f7fe0', sub: old + ' → ' + N + '匹', shake: 0.14 });
  }
}
const tierCol = o => o.op === '×' ? (o.v >= 3 ? '#b05ad6' : '#e0407f') : o.v >= 100 ? '#e09a12' : '#2f7fe0';
function doki(e) {
  proj(e.x, e.z); const sy = py - (e.boss ? 300 : 150) * ps;
  pop(e.boss ? 'ドキッ…！' : 'キュン！', px, sy, '#ff5f9c', e.boss ? 30 : 15 + 9 * ps, 0.8);
  burst(px, sy + 30 * ps, 5, HEART_PINK, 170, { size: 12 + 8 * ps });
  sfx('s_kyun', 0.5, rnd(0.95, 1.15), 0.1);
  if (e.boss) { voice(B.a + '_half', 5); shakeIt(0.25); flashIt('#ffd0e4', 0.35); }
}
function melt(e) {
  if (e.melted) return;
  e.melted = true; e.mt = 0; e.love = e.hp; e.st = 2; e.pop = 1;
  proj(e.x, e.z); const sx = px, sy = py - (e.boss ? 160 : 80) * ps, sc = ps;
  love += e.boss ? BOSS_W : 1; melts++;
  if (e.boss) { bossDown(sx, sy); return; }
  addCombo('melt'); gain(8, sx, sy, 4 + Math.min(6, coinMul()));
  addFever(0.07 + Math.min(combo, 20) * 0.0015); onMelt(e);
  ring(sx, sy, '#fff', 120 * sc + 50, 0.42, 6); ring(sx, sy, '#ff7fb0', 80 * sc + 40, 0.5, 4);
  glow(sx, sy, 190 * sc + 60, GLOW_P, 0.35);
  burst(sx, sy, 12, feverT > 0 ? HEART_RAINBOW : HEART_PINK, 300, { size: 20 + 10 * sc });
  burst(sx, sy, 7, [SPARK_Y, SPARK_W], 340, { size: 16, add: true, g: 80 });
  pop('メロメロ♡', sx, sy - 76 * sc, '#ff3d8a', 18 + 12 * sc, 0.9);
  hitStop(0.045); punch(0.022); shakeIt(0.1);
  if (!sfx('s_melt', 0.5, meltRate(), 0.08)) SYN.melt();
  voice(Math.random() < 0.6 ? ST.girls[e.type].a + '_melt' : 'melt' + (1 + (Math.random() * 3 | 0)), 1, 0.9);
}
function bossChunkFX(e) {
  proj(e.x, e.z); const sx = px, sy = py - 170 * ps;
  addCombo('melt'); gain(10 + bossChunk * 5, sx, sy, 6); addFever(0.07); onChunk();
  ring(sx, sy, '#fff', 150, 0.4, 6); burst(sx, sy, 10, feverT > 0 ? HEART_RAINBOW : HEART_PINK, 320, { size: 24 });
  shakeIt(0.14); punch(0.02);
}
function bossDown(sx, sy) {
  state = 'finale'; finT = 0; finGo = false; hearts.length = 0; beams.length = 0; gustT = 0; cast = tapR = null; openT = openD = 0; nar = null; clearSec = runT;
  combo++; comboPulse = 1; comboT = 99; if (combo > maxCombo) maxCombo = combo;
  feverT = 0; fever = 0;
  hitStop(0.55); flashIt('#ffffff', 0.9); punch(0.16); shakeIt(0.7);
  glow(sx, sy, 440, GLOW_W, 0.6); ring(sx, sy, '#fff', 330, 0.7, 10);
  sfx('s_kyun', 0.9);
  try { navigator.vibrate && navigator.vibrate([40, 40, 40, 40, 120]); } catch (e) { }
  after(0.55, () => {
    startCutin({ img: B.a + '_2', title: 'メロメロ〜♡', sub: B.name, dur: 1.75, freeze: true, y: 400, colA: '#ffa6cf', colB: '#ff4f93', stroke: '#c0306f', rainbow: true, size: 44, onEnd: bigBoom });
    voice(B.a + '_melt', 5);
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
  gain(150, sx, sy, 26);
  for (let i = 0; i < 10; i++) after(0.2 + i * 0.24, () => firework(rnd(40, W - 40), rnd(200, 540), i % 2 === 0));
  slam(ST.fin, { rainbow: true, size: 40, dur: 2.4, y: 252, shake: 0.6 });
  try { navigator.vibrate && navigator.vibrate([60, 30, 60, 30, 200]); } catch (e) { }
}
function toClear() {
  state = 'clear'; clearT = 0; tickT = 0; failN = 0; cp = null; useG = null;
  const pct = love / LOVE_TOTAL;
  stars = pct >= 0.85 ? 3 : pct >= 0.55 ? 2 : 1;
  const score = pct * 0.5 + Math.min(maxCombo, 40) / 40 * 0.25 + Math.min(N, 600) / 600 * 0.2 + [0, 0.03, 0.06][justRes];
  rank = score >= 0.88 ? 'S' : score >= 0.68 ? 'A' : score >= 0.45 ? 'B' : 'C';
  const rec = save.st[ST.id] || (save.st[ST.id] = { s: 0, r: '', n: 0, c: 0 });
  firstClear = !rec.s; newRec = rec.n > 0 && (N > rec.n || maxCombo > rec.c);
  coins = Math.round(coins * DF.coin * (hurtN ? 1 : 1.2));                 // むずかしいほど コインが多い。1回も ぶつからなければ さらに 1.2ばい
  pocketEnd = Math.round(pocket * DF.coin * (hurtN ? 1 : 1.2) / 10) * 10; pocket = pocketN = 0;      // しまわなかった おたからは、さいごの宝箱へ（もらうか チャレンジか 自分できめる）
  save.coins = bank0 + Math.max(coins, failBank); coinDisp = coins; coinsFx.length = 0; lvCoins = bank0; lvShown = levelOf(bank0);
  if (stars > rec.s) rec.s = stars;
  if (N > rec.n) rec.n = N;
  if (maxCombo > rec.c) rec.c = maxCombo;
  if (!rec.r || 'SABC'.indexOf(rank) < 'SABC'.indexOf(rec.r)) rec.r = rank;
  { const g = save.r.tm[ST.id], ok = g && g[2] === Math.round(BOSS_D); timeNew = ok ? (clearSec < g[0] ? 2 : 1) : 0; if (timeNew !== 1) save.r.tm[ST.id] = [Math.round(clearSec * 100) / 100, packGhost(ghoRec, ghoB), Math.round(BOSS_D)]; }   // いちばん はやい 走りを とっておく（timeNew 2＝こうしん）
  delete save.r.pg[ST.id];
  if (ST.id >= 3 && !save.x.tool) { save.x.tool = 1; toolNew = true; }
  unlockedNow = 0;
  const nx = STAGES[stageIdx + 1];
  if (nx) {
    if (save.unlocked < nx.id) { save.unlocked = nx.id; unlockedNow = nx.id; }
    needArt(nx.art); needSnd(nx.snd);            // つぎのステージを先に読んでおく
  } else if (save.diff === save.dmax && save.dmax < DIFFS.length - 1) { save.dmax++; diffNew = save.dmax; }   // さいごの面をクリア → つぎの むずかしさ がひらく
  allDone = !nx && save.diff === DIFFS.length - 1;      // いちばん むずかしいモードの さいごの面
  diffNewAt = 1e9; persist();
  voice('clear', 5);
  for (let i = 0; i < stars; i++) after(0.55 + i * 0.38, () => { if (!sfx('s_stamp', 0.9)) SYN.star(i); shakeIt(0.28); const x = W / 2 + (i - 1) * 88, y = 240 - (i === 1 ? 12 : 0); ring(x, y, '#ffe36e', 90, 0.4, 6); burst(x, y, 12, [SPARK_Y, STAR5], 330, { size: 20, add: false }); });
  after(1.85, () => { if (state !== 'clear') return; if (!sfx('s_stamp', 1, 0.8)) SYN.star(3); shakeIt(0.4); flashIt('#fff', 0.35); ring(396, 124, '#fff', 120, 0.5, 8); confetti(396, 124, 40, 420); });
  if (stars === 3) after(2.6, () => voice('v_perfect', 5));
}
// たからばこの あとに出す おしらせ（ステージかいほう・スコップ・つぎのモード）
function clearTail() {
  if (state !== 'clear') return; let t = 0.5; const nx = STAGES[stageIdx + 1], on = f => () => { if (state === 'clear' && !box) f(); };
  if (toolNew) { after(t, on(() => { slam('スコップ ゲット！', { rainbow: true, size: 42, y: 96, dur: 2.8, shake: 0.3, sub: 'みちの もりつちが ほれるよ' }); sfx('s_jackpot', 0.7); confetti(W / 2, 140, 60, 480); })); t += 2.6; }
  if (unlockedNow) after(t, on(() => { pop('ステージ' + unlockedNow + ' かいほう！', W / 2, 640, '#ff7a1a', 30, 2.4); sfx('s_gate', 0.8); SYN.good(); confetti(W / 2, 600, 50, 480); }));
  if (!nx) { after(t, on(() => { voice('v_allclear', 5); slam('ぜんぶクリア！', { rainbow: true, size: 46, y: 96, dur: 2.6, shake: 0.4 }); for (let i = 0; i < 6; i++) after(i * 0.2, () => firework(rnd(40, W - 40), rnd(120, 520), true)); })); t += 1.2; }
  if (diffNew || allDone) { diffNewAt = clearT + t; after(t, on(() => { sfx('s_gate', 0.8); SYN.good(); confetti(W / 2, 600, 60, 480); ring(W / 2, 614, '#fff', 200, 0.5, 8); })); }
}
function contact(e) {
  e.touched = true;
  if (mighty() || burrow) { melt(e); return; }                           // むてき・フィーバー・土の中からは、さわるだけで メロメロ
  if (shieldOn) { blockHit(); return; }
  comboHurt(); proj(packX, 0);
  if (N <= 1 && !DF.fail) { pop('ドンッ', px, py - 90, '#7c6a9c', 22); shakeIt(0.2); SYN.bad(); return; }
  const lost = clamp(Math.ceil((e.hp - e.love) / 25), 1, Math.max(1, Math.ceil(N * DF.cap)));
  const d = setCount(N - lost);
  pop(d + '匹…', px, py - 110, '#7c6a9c', 28); shakeIt(0.3);
  if (!sfx('s_bad', 0.6)) SYN.bad();
}
function pickup(e) {
  e.done = true; proj(e.x, e.z); const sx = px, sy = py - 60;
  if (e.it === 'candy') {              // キャンディ：つづけて拾うと音が高くなる
    candyN = candyT > 0 ? candyN + 1 : 1; candyT = 1.3;
    const old = N, add = clamp(Math.round(N * 0.03), 1, 30);
    setCount(N + add); coins += 2; addFever(0.012); if (mixed('コインラッシュ')) addCombo('coin'); else comboKeep(); if (has('shot')) coinShot(e.x);
    pop('+' + add, sx, sy - 20, CANDY_COLS[e.ci % 4][0], 22, 0.7);
    burst(sx, sy, 6, [SPARK_Y, SPARK_W], 220, { size: 15, add: true });
    if (!sfx('s_candy', 0.6, 1 + Math.min(candyN, 12) * 0.05, 0.03)) SYN.item();
    tip('candy', 'キャンディで なかまが ふえる！', '#ff5f9c');
    checkMiles(old);
    return;
  }
  addCombo('item'); sfx('s_sparkle', 0.8); SYN.item(); burst(sx, sy, 16, [SPARK_Y, SPARK_W], 300, { size: 20, add: true });
  ring(sx, sy, '#fff', 150, 0.45, 7); flashIt('#fff6c0', 0.3); punch(0.04);
  if (e.it === 'black') {
    blacks++; setCount(N + 1); glow(sx, sy, 240, GLOW_P, 0.4);
    slam('黒豆柴がなかまに！', { size: 34, colA: '#f1e6ff', colB: '#b497ff', stroke: '#6a45c0', sub: 'ついびハート', dur: 1.3 });
    voice('v_kuro', 3);
  } else if (e.it === 'pup') {
    inv = PUP_SEC; pupOut = 0; glow(sx, sy, 260, GLOW_G, 0.45); vigIt(VIG_G, 0.9);
    slam('こいぬパワー！', { size: 40, colA: '#fffbd0', colB: '#ffb02e', stroke: '#e07a00', sub: 'むてき！たいあたりOK', dur: 1.4 });
    voice('v_muteki', 3);
  } else if (e.it === 'pack' || e.it === 'help') takeCapsule(e);
  else {
    if (feverT > 0) { feverT += 5; pop('ホネ ゲット！ フィーバー +5びょう', W / 2, 330, '#ff3d8a', 23, 1.4); }
    else { pop('ホネ ゲット！ ゲージ はんぶん アップ', W / 2, 330, '#ff3d8a', 22, 1.4); addFever(BONE); }
  }
}

// ───────────── 更新 ─────────────
function update(dt) {
  realT += dt;
  fxUpdate(dt);
  const amb = ST.th.amb.kind;
  for (const p of petals) {
    if (amb === 'wisp') { p.x -= p.v * 2.4 * dt; if (p.x < -90) { p.x = W + rnd(10, 90); p.y = rnd(HOR - 80, H); } }
    else if (amb === 'pixel') { p.y -= p.v * 0.7 * dt; p.a += dt * 2; if (p.y < -10) { p.y = H + 10; p.x = rnd(0, W); } }
    else { p.y += p.v * dt; p.x += Math.sin(realT * p.w + p.a) * 22 * dt - 8 * dt; p.a += dt * 0.6; if (p.y > H + 10) { p.y = -10; p.x = rnd(0, W + 60); } }
  }
  countPulse = Math.max(0, countPulse - dt * 3); comboPulse = Math.max(0, comboPulse - dt * 4); handPulse = Math.max(0, handPulse - dt * 2.5);
  loveShown += (love - loveShown) * Math.min(1, dt * 5);
  if (Math.abs(N - nDisp) > 0.5) { nDisp += (N - nDisp) * Math.min(1, dt * 9); tickT -= dt; if (tickT <= 0 && state === 'play') { tickT = 0.045; SYN.tick((nDisp % 12) | 0); } } else nDisp = N;
  if (state === 'boot') {
    loadT += dt;
    if (artProgress(COMMON_ART) >= 1 || loadT > 9) {
      buildBG(ST.th); state = 'title';
      const nx = STAGES[Math.min(save.unlocked, STAGES.length) - 1]; needArt(nx.art); needSnd(nx.snd);
    }
    return;
  }
  if (state === 'select' || state === 'diff' || state === 'dress') { selT += dt; return; }
  if (state === 'load') { loadT += dt; if ((loadT > 1.5 && stageProgress() >= 1) || loadT > 15) start(); return; }
  if (state === 'fail') { failT += dt; return; }
  if (gacha) gacha.t += dt;
  if (bgFor !== ST.th.sky && art(ST.th.sky)) buildBG(ST.th);   // 空の絵があとから届いた時

  let wdt = dt;                         // まわりの時間のすすみ方
  if (freeze > 0) { freeze -= dt; wdt = 0; }
  else if (cutin) wdt = cutin.freeze ? 0 : dt * 0.2;
  else if (slowT > 0) { slowT -= dt; wdt = dt * slowK; }
  if (rest) wdt *= restTick(dt);
  if (warp) { warpTick(dt); wdt = 0; }
  if (just) { justTick(dt); wdt *= 0.12; }
  T += rest ? Math.max(wdt, dt * 0.6) : wdt; if (state === 'play' && !rest) runT += warp ? dt : wdt;
  pocketP = Math.max(0, pocketP - dt * 4); pocketShake = Math.max(0, pocketShake - dt * 1.6);
  { const q = state === 'play' && !(boss && boss.arrived) ? LV.calms.find(q => dist >= q.d0 - 20 && dist < q.d1 - 150) : null; calmOn = !!q; calmK += ((q ? 1 : 0) - calmK) * Math.min(1, dt * 1.8);           // おさんぽ：相手のいない しずかな時間
    if (q && !q.said && !rest && dist > q.d0 + 90) { q.said = true; pop(q.boss ? 'しんこきゅう… つぎは ボス！' : 'おさんぽタイム ♪', W / 2, 330, q.boss ? '#b0407f' : '#35a066', 24, 1.8); } }

  // 風（ひこうきステージ）
  windDir = 0; const slim = has('slim');
  if (state === 'play') {
    for (const w of winds) {
      if (!w.pre && dist >= w.d0 - 330 && dist < w.d0) { w.pre = true; pop(w.dir > 0 ? 'かぜが くるよ →' : '← かぜが くるよ', W / 2, 330, '#3a9ae0', 22, 1); sfx('s_wind', 0.25, 1.3, 0.6); }     // ふく前に おしえる
      if (dist >= w.d0 && dist < w.d1) { windDir = w.dir; if (!w.on) { w.on = true; windStart(w.dir); } }
    }
    if (gustT > 0) { gustT -= wdt; windDir = gustDir; }
    packTX += windDir * (slim ? 55 : 135) * wdt;
  }
  // つるつる氷（北国）：思ったより ゆっくり曲がる
  onIce = false;
  if (state === 'play') for (const z of ices) if (dist >= z.d0 && dist < z.d1) {
    onIce = iceAt(dist);
    if (!z.on) { z.on = true; sfx('s_ice', 0.7, 1, 0.5); pop('つるつる こおり！', W / 2, 330, '#3a9ae0', 26, 1.6); tip('ice', 'こおりの上は すべるよ！ はやめに うごこう', '#3a9ae0'); }
  }
  if (candyT > 0) candyT -= wdt;
  if (keys.l) packTX -= 430 * dt; if (keys.r) packTX += 430 * dt;
  packR = 13.5 * Math.sqrt(shown);
  // 通れる はば（わかれみち・ボス戦の さく で せまくなる）
  bL = -ROAD; bR = ROAD;
  if (fork) { if (state === 'play' && dist < fork.d + fork.len) { if (fork.risk === (fork.s > 0)) bL = -fork.s * 50; else bR = -fork.s * 50; } else fork = null; }
  if (nar) { bL = Math.max(bL, -nar.w); bR = Math.min(bR, nar.w); }
  packTX = clamp(packTX, bL + 28, bR - 28);
  packX += (packTX - packX) * Math.min(1, wdt * (onIce ? (slim ? 9 : 2.6) : 20));
  for (let i = 0; i < shown; i++) {
    const tx = clamp(packX + slots[i].x, bL + 8, bR - 8);
    dogX[i] += (tx - dogX[i]) * Math.min(1, wdt * (16 - Math.min(10, Math.sqrt(i))));
  }

  if (state === 'title') {
    dist += 150 * dt;
    if (Math.random() < dt * 2.2) addPart({ k: 'img', spr: Math.random() < 0.7 ? HEART_PINK : SPARK_Y, x: rnd(120, 330), y: rnd(560, 680), vx: rnd(-20, 20), vy: rnd(-90, -50), g: -20, drag: 0, life: 1.8, max: 1.8, size: rnd(16, 30), rot: 0, vr: 0, add: false, grow: 0 });
    return;
  }
  if (state === 'clear') {
    if (box) { boxUpdate(dt); if (!box) clearTail(); } else clearT += dt;       // たからばこを あけている間は 結果の画面をとめておく
    if (!boxDone && clearT > 3.3) { boxDone = true; newBox(); }
    if (!box && Math.random() < dt * 2.2) firework(rnd(40, W - 40), rnd(110, 560), Math.random() < 0.5);
    if (!box && Math.random() < dt * 8) confetti(rnd(0, W), -10, 3, 120);
    if (clearT > 2 && clearT < 3.2) { tickT -= dt; if (tickT <= 0) { tickT = 0.05; SYN.tick(((clearT * 20) | 0) % 12); } }
    if (clearT > 3.4 && lvCoins < bank0 + coins) {          // レベルゲージがのびる
      lvCoins = Math.min(bank0 + coins, lvCoins + Math.max(200, coins) * dt / 1.4);
      tickT -= dt; if (tickT <= 0) { tickT = 0.06; SYN.tick(((clearT * 16) | 0) % 12); }
      if (levelOf(lvCoins) > lvShown) {
        lvShown = levelOf(lvCoins);
        for (let i = pops.length - 1; i >= 0; i--) if (pops[i].lv) pops.splice(i, 1);          // つづけて上がった時に 文字が かさならないように
        pop('レベルアップ！', W / 2, 704, '#ff7a1a', 32, 1.5); pop('スタートのなかま ' + (1 + lvShown) + '匹', W / 2, 675, '#b05ad6', 17, 1.5); pops[pops.length - 1].lv = pops[pops.length - 2].lv = 1;
        burst(W / 2 + 46, 478, 16, [SPARK_Y, STAR5], 320, { size: 20 }); ring(W / 2 + 46, 478, '#ffe36e', 130, 0.45, 6);
        sfx('s_gate', 0.8); SYN.good(); shakeIt(0.22); flashIt('#fff6c0', 0.3);
      }
    }
  }
  const fv = feverT > 0;
  spdK += (runV() - spdK) * Math.min(1, wdt * (burrow ? 18 : 7)); dist += SPEED * DF.spd * spdK * wdt;
  if (burrow) { burrow.t += wdt; proj(packX, 0); if (Math.random() < dt * 45 * Q) addPart({ k: 'img', spr: PUFF, x: px + rnd(-34, 34), y: py - rnd(0, 14), vx: rnd(-60, 60), vy: rnd(-150, -40), g: 420, drag: 0, life: 0.5, max: 0.5, size: rnd(14, 28), rot: 0, vr: 0, add: false, grow: 0.4 }); if (dist >= burrow.to || state !== 'play') surface(); }
  if (hintT > 0) hintT -= dt;
  if (inv > 0) { inv -= wdt; if (inv <= 2) pupOut += wdt; if (inv <= 0) { inv = 0; proj(packX, -120); pop('またね〜', px, Math.min(py - 40, H - 60), '#ff9a1a', 20, 1.3); } }
  if (fv) {
    feverT -= wdt;
    if (feverT <= 0) feverT = 0;
    if (Math.random() < dt * 16 * Q) addPart({ k: 'img', spr: pick([SPARK_Y, SPARK_W, SPARK_P, SPARK_B]), x: rnd(0, W), y: rnd(HOR, H), vx: 0, vy: rnd(-60, -20), g: 0, drag: 0, life: 0.7, max: 0.7, size: rnd(10, 22), rot: 0, vr: 0, add: true, grow: 0 });
  }
  if (state === 'play') {               // 最強の時間が おわる前に 3・2・1 と おしらせ
    const l = feverT > 0 ? feverT : inv, k = Math.ceil(l);
    if (l > 0 && k <= 3) { if (k !== cntTick) { cntTick = k; proj(packX, 0); pop(String(k), px, Math.min(py - 190, 420), feverT > 0 ? '#e0407f' : '#ff9a1a', 46, 0.75); tone(520 + (3 - k) * 130, 0.12, 'square', 0.07); vigIt(k & 1 ? VIG_P : VIG_G, 0.85); } } else cntTick = 0;
  }
  // おさんぽ中は コンボの時間も おやすみ
  if (comboT > 0 && state === 'play' && calmK < 0.5 && !(fv && mixed('ノンストップライブ'))) { comboT -= wdt; if (comboT <= 0) { combo = 0; sameN = 0; } }

  if (state === 'play' && !(boss && boss.arrived)) {
    while (ghoRec.length <= dist / GH_STEP) ghoRec.push([packX, N, runT]);
    while (cpI < LV.waves.length && dist > LV.waves[cpI].d1 + 90) { cpI++; if (DF.fail) saveCp(); }        // 相手の群れを こえるたびに チェックポイント
    helpTick();
  }
  if (state === 'play') { useTick(wdt); if (tipQ.length && !rest && !just && !cutin && (tipQ[0].t += dt) > 2.6) tipQ.shift(); }

  // ボス登場
  if (!boss && dist >= BOSS_D - SPAWN_Z) {
    boss = { k: 'en', boss: true, arrived: false, hd: LV.bossHd, d: BOSS_D, x: 0, type: 0, hp: 1e9, love: 0, r: 118, melted: false, mt: 0, hit: 0, touched: true, seen: true, st: 0, pop: 0, dmgAcc: 0, dmgT: 0, crit: false, ph: 0, z: 9999 };
    ents.push(boss);
  }
  if (boss) {
    if (!boss.arrived && boss.d - dist <= BOSS_Z) {
      boss.arrived = true; boss.hp = (B.hp[0] + Math.min(N, MAX_COUNT / 2) * B.hp[1]) * DF.bhp * BOSS_HP; boss.love = 0; ghoB = [runT]; ghoRec.push([packX, N, runT + (ghoRec.length * GH_STEP - dist) / (SPEED * DF.spd)]);
      boss.tl = boss.tl0 = DF.lim ? Math.round((DF.lim[0] * B.hp[1] * DF.bhp * BOSS_HP / 10 + DF.lim[1]) * (1 + Math.min(0.3, failN * 0.08))) : 0;   // ボス戦の制限時間（ノーマル以上）。しっぱいが つづくと すこし長くなる
      startCutin({ img: B.a + '_0', title: B.cutName, sub: failN ? 'もういちど しょうぶ！' : 'ボス とうじょう！', dur: failN ? 1 : 1.75, freeze: true, y: 400, colA: B.cut[0], colB: B.cut[1], stroke: B.cut[2], rim: '#ffd24d', size: B.cutName.indexOf('\n') > 0 ? 42 : 48 });
      voice(B.a + '_in', 5); shakeIt(0.4); SYN.bad(); flashIt('#e0b0ff', 0.4);
    }
    if (boss.arrived) {
      boss.d = dist + BOSS_Z;
      if (!boss.melted && state === 'play' && !just) {
        if (openT > 0) { }                    // スキの間は うごきが とまる
        else if (B.move === 'step') {              // レーンからレーンへ、すっすっと移動
          bossStepT -= wdt;
          if (bossStepT <= 0) { bossStepT = 2.1; let nx; do nx = pick([-115, 0, 115]); while (nx === bossTX); bossTX = nx; }
          boss.x += (bossTX - boss.x) * Math.min(1, wdt * 5);
        } else { bossMT += wdt; boss.x = Math.sin(bossMT * B.sway[0]) * B.sway[1]; }
        bossGateT -= wdt;
        if (boss.tl0) {
          const t0 = boss.tl; boss.tl -= wdt;
          if (t0 > 10 && boss.tl <= 10) { pop('あと 10びょう！', W / 2, 300, '#e0405f', 30, 1.4); SYN.bad(); }
          if (boss.tl <= 0) { boss.tl = 0; failStage('time'); return; }
        }
        if (bossGateT <= 0) {
          bossGateT = 7; const flip = Math.random() < 0.5, g = { k: 'gate', d: dist + BOSS_Z - 40, L: parseOp(B.gates[flip ? 0 : 1]), R: parseOp(B.gates[flip ? 1 : 0]), done: false, dt: 0, z: 9999 };
          if (boss.hd >= 0) { const w = handFor(boss.hd), o = Math.random() < 0.5 ? boss.hd : handFor(w), k = Math.random() < 0.5; g.L.hd = k ? w : o; g.R.hd = k ? o : w; g.nh = boss.hd; }
          ents.push(g);
        }
        bossTick(wdt);
      }
    }
  }
  // ビーム
  for (let i = beams.length - 1; i >= 0; i--) {
    const b = beams[i]; if (!b) break; const t0 = b.t; b.t += wdt;                // とちゅうで ボスを たおすと なくなることがある
    if (t0 < b.warn && b.t >= b.warn) { sfx('s_beam', 0.75, 1, 0.1); shakeIt(0.25); flashIt('#ffd0f0', 0.25); }
    const gap = Math.abs(packX - b.x) - (b.w || 42) + 4 - packHit();
    if (!b.hit && b.t >= b.warn && b.t < b.warn + b.fire && gap < 0) { b.hit = true; hitPack(0.1, 'びりびり！'); }
    if (!b.hit && !b.nm && t0 < b.warn + b.fire && b.t >= b.warn + b.fire && gap < nearGap() && !beams.some(q => q !== b && (q.hit || q.nm))) { b.nm = true; nearMiss(); }
    if (b.t > b.warn + b.fire + 0.25) beams.splice(i, 1);
  }

  elemTick(wdt);

  // エンティティ
  const play = state === 'play' && !just, magnet = has('magnet'), slip = ices.length > 0;
  for (let i = ents.length - 1; i >= 0; i--) {
    const e = ents[i]; if (!e) continue;
    if (e.k === 'proj') {
      e.d -= e.vz * wdt;
      if (e.home && e.z > 260) e.x0 += clamp(packX - e.x0, -1, 1) * e.home * wdt;          // じわっと追いかける。すぐ近くまで来たら まっすぐ なので、さいごに ひらりと よけられる
      if (windDir) e.x0 = clamp(e.x0 + windDir * 24 * wdt, -180, 180);                        // 風は 道のものも おす
      if (e.wob) e.x = clamp(e.x0 + Math.sin((T - e.born) * (e.ws || 3.4)) * e.wob, -170, 170); else e.x = e.x0;
      if (e.hit > 0) e.hit = Math.max(0, e.hit - wdt * 6);
    }
    else if (e.k === 'car') {
      if (!e.on && e.d - dist < CAR_ON_Z) { e.on = true; sfx('s_siren', 0.7, 1, 0.4); tip('car', 'ミニパトだ！ よけて！', '#2f4fb0'); }
      if (e.on) e.d -= e.vz * wdt;
      if (e.fly) e.fly += wdt * 3;
    }
    else if (e.k === 'coin' || e.it === 'candy') {
      if (windDir) e.x = clamp(e.x + windDir * 24 * wdt, -180, 180);
      if (slip && e.z < 1500 && iceAt(e.d)) e.x = clamp(e.x + Math.cos(T * 2.4 + e.d) * 52 * wdt, -170, 170);            // こおりの上は コインも すべる
      if ((magnet || e.pull) && e.z < (e.pull ? 900 : 480) && e.z > -50 && !overFence(e)) e.x += clamp(packX - e.x, -1, 1) * 430 * wdt;
    }
    else if (e.k === 'wave' && e.vz) e.d -= e.vz * wdt;
    const pz = e.z, z = e.z = e.d - dist;
    if (z > SPAWN_Z) continue;
    if (e.k === 'gate') {
      if (e.alt && !e.done && !e.lock) {            // チカチカゲート：近づくまで中身が入れかわる
        if (z <= 430) { e.lock = true; e.gf = 1; if (state === 'play') SYN.item(); }
        else {
          const ph = Math.floor(T / 0.62) & 1;
          if (ph !== e.gp) {
            e.gp = ph; e.gf = 1; e.L = ph ? e.alt[0] : e.gA[0]; e.R = ph ? e.alt[1] : e.gA[1];
            if (z < 1500 && state === 'play') { sfx('s_glitch', 0.4, 1, 0.25); tip('glitch', 'チカチカゲートは とまってから えらぼう！', '#2a9fd0'); }
          }
        }
      }
      if (e.use && !e.done) { if (!e.R.n || z > 700) e.R.n = useN(); e.R.s = 'なかま +' + fmt(e.R.n); }
      if (e.gf > 0) e.gf = Math.max(0, e.gf - wdt * 7);
      if (!e.done && z <= 0) { e.done = true; e.dt = 0; applyGate(e); } if (e.done && !e.hold) e.dt += wdt;
    }
    else if (e.k === 'wave') {
      if (!e.seen && z < 1400) { e.seen = true; if (!e.vz) e.vz = 60; if (state === 'play') { sfx('s_wave', 0.7, 1, 0.5); tip('wave', 'なみの すきまを とおりぬけよう！', '#2a9fd0'); } }
      if (!e.done && z <= 10) {
        e.done = true;
        if (play && !burrow) {
          proj(packX, 0);
          if (Math.abs(packX - e.gap) > gapW(e) - 12) { burst(px, py - 30, 14, [SPARK_B, SPARK_W], 300, { size: 18 }); hitPack(0.08, 'ざぶーん！'); }
          else { pop('すいすい〜！', px, py - 100, '#2a9fd0', 22, 0.8); gain(15, px, py - 60, 2); addCombo('dodge'); addFever(0.03); SYN.good(); }
        }
      }
    }
    else if (e.k === 'en') {
      if (!e.seen && z < 1000) {
        e.seen = true; if (e.exp) { const r = N / e.exp; e.hp = Math.max(20, e.hp * (r > 1 ? Math.sqrt(r) : Math.max(DF.floor, r))); }          // 小さい群れには 手かげん、大きい群れには すこしだけ ねばる
        if (!e.boss) { const G = ST.girls[e.type]; proj(e.x, z); pop(G.tsun, px, py - (G.h + 44) * ps, ST.th.dark ? '#c9a8f0' : '#8a6aa8', 12 + 8 * ps, 0.9); }
      }
      if ((fv || inv > 0) && !e.boss && !e.melted && e.seen && z < 860 && z > -30 && state === 'play') fleeTick(e, z, wdt);
      if (windDir && !e.boss && !e.melted && z < 1500) { e.x0 = clamp(e.x0 + windDir * 20 * wdt, -165, 165); if (!e.mv) e.x = e.x0; }      // 風は 女の子も おす
      if (e.mv && !e.melted) e.x = clamp(e.x0 + Math.sin(T * 1.4 * DF.swSp + e.ph) * e.mv * (slip && iceAt(e.d) ? 1.5 : 1), -165, 165);   // 横にうごく子
      if (e.tp && !e.melted && e.seen && z > 260 && state === 'play') {                        // ドロン！と場所をかえる子
        e.tpT -= wdt;
        if (e.tpT <= 0) {
          e.tpT = 2.3; proj(e.x, z); burst(px, py - 80 * ps, 6, PUFF, 150, { size: 24 + 34 * ps });
          let nx; do nx = pick([-130, -65, 0, 65, 130]); while (Math.abs(nx - e.x) < 60);
          e.x = e.x0 = nx; e.pop = 1; proj(nx, z); burst(px, py - 80 * ps, 6, PUFF, 150, { size: 24 + 34 * ps });
          pop('ドロン！', px, py - 215 * ps, '#b58cff', 12 + 9 * ps, 0.6);
          if (z < 1300) sfx('s_doron', 0.5, rnd(0.95, 1.1), 0.35);
          tip('doron', 'ドロン！ でた先を ねらおう', '#8a5ad6');
        }
      }
      e.hit = Math.max(0, e.hit - wdt * 5); e.pop = Math.max(0, e.pop - wdt * 4);
      if (e.melted) e.mt += wdt;
      else {
        const st = e.love >= e.hp * (e.boss ? 0.5 : 0.45) ? 1 : 0;
        if (st !== e.st) { e.st = st; e.pop = 1; if (st === 1) doki(e); }
        if (st === 1 && Math.random() < wdt * 3 * Q) { proj(e.x + rnd(-30, 30), z); addPart({ k: 'img', spr: HEART_PINK, x: px, y: py - (e.boss ? 280 : 140) * ps, vx: rnd(-15, 15), vy: -60, g: 0, drag: 0, life: 0.8, max: 0.8, size: 14 * ps + 6, rot: 0, vr: 0, add: false, grow: 0 }); }
        e.dmgT -= wdt;
        if (e.dmgAcc > 0 && e.dmgT <= 0) { proj(e.x, z); num(px, py - (e.boss ? 330 : 185) * ps, e.dmgAcc, e.crit); e.dmgAcc = 0; e.crit = false; e.dmgT = 0.17; }
        if (!e.touched && z < 30 && z > -60 && Math.abs(e.x - packX) < e.r + packR * (slim ? 0.5 : 0.8)) contact(e);
      }
    }
    else if (e.k === 'item') { if (!e.done && z < 40 && z > -60 && Math.abs(e.x - packX) < 50 + packR * 0.8 && !overFence(e)) pickup(e); }
    else if (e.k === 'coin') { if (!e.done && play && z < 40 && z > -60 && Math.abs(e.x - packX) < 36 + packR * 0.55 && !overFence(e)) takeCoin(e); }
    else if (e.k === 'proj') {
      if (e.pk && z < 1000) { e.php = e.php0 = projHp(e.pk); e.pk = 0; }
      if (isFire(e) && slip && z < 1100 && !e.done) tip('el_ice', 'ひの まわりは こおりが とける！', '#e0701a');
      if (!e.done && play && !burrow && e.php !== 0) {
        const gap = Math.abs(e.x - packX) - (e.r || 34) - packHit();
        if (z < 30 && z > -50 && gap < 0) {
          if (mighty()) popProj(e);              // むてきなら あぶないものも はじきとばす
          else { e.done = true; proj(e.x, z); burst(px, py - 30, 8, SPARK_W, 200, { size: 14 }); hitPack((e.frac || 0.08) * (e.php0 ? 0.4 + 0.6 * clamp(e.php / e.php0, 0, 1) : 1)); }
        } else if (pz > 0 && z <= 0 && gap < nearGap()) nearMiss();
      }
    }
    else if (e.k === 'car') {
      if (!e.done && play && !burrow) {
        const gap = Math.abs(e.x - packX) - 44 - packHit();
        if (z < 40 && z > -70 && gap < 0) {
          e.done = true; proj(e.x, z); burst(px, py - 40, 10, [SPARK_W, SPARK_Y], 260, { size: 16 });
          if (mighty()) flyCar(e); else hitPack(0.08, 'ドンッ');
        } else if (pz > 0 && z <= 0 && gap < nearGap()) nearMiss();
      }
    }
    else if (e.k === 'fork') {
      if (!e.on && z <= 0 && state === 'play') { e.on = true; fork = { d: e.d, len: e.len, s: e.s, risk: packX * e.s > -50 }; pop(fork.risk ? 'キケンな みち！ はやいぞ！' : 'あんぜんな みち', W / 2, 330, fork.risk ? '#f0452f' : '#35b26a', 27, 1.3); if (fork.risk) { tone(392, 0.14, 'square', 0.06); tone(523, 0.2, 'square', 0.06, 0, 0.13); } else SYN.item(); }
      else if (!e.said && z < 1300) { e.said = true; tip('fork', 'キケンな道は はやくて ごほうび 3ばい！', '#f0452f'); }
    }
    else if (e.k === 'rest') { if (!e.on && z <= 0 && state === 'play') { e.on = true; openRest(e.last); } }
    else if (e.k === 'paw') { if (!e.done && z <= 0 && play) stepPaw(e, Math.abs(e.x - packX) < 54); if (warp) return; }
    else if (e.k === 'mound') { if (!e.done && play && !burrow && z < 30 && z > -50 && Math.abs(e.x - packX) < 44 + packR * 0.4) digMound(e); }
    if (z < -200 - (e.len || 0) || (e.k === 'en' && e.melted && !e.boss && e.mt > 1.5) || (e.k === 'gate' && e.done && e.dt > 0.4) || ((e.k === 'item' || e.k === 'proj' || e.k === 'coin' || e.dug) && e.done)) ents.splice(i, 1);
  }

  // ハート
  if (state === 'play' && wdt > 0 && !just && !burrow) {
    if (!(calmOn && calmK > 0.55 && !ents.some(e => inWave(e) && e.z < HEART_RANGE + 80))) fireHearts(wdt);          // おさんぽ中は ハートも おやすみ（相手が 見えたら すぐ うつ）
    barkT -= wdt;
    if (barkT <= 0) {
      barkT = rnd(0.7, 1.8) / Math.min(3, 1 + shown / 30);
      const i = (Math.random() * shown) | 0; proj(dogX[i], slots[i].z);
      pop(Math.random() < 0.8 ? 'ワン！' : 'キャン！', px + (Math.random() < 0.5 ? -1 : 1) * rnd(34, 52), py - 34 * ps, '#f08a2a', 14, 0.55);
    }
  }
  moveHearts(wdt);

  if (state === 'finale' && finGo) { finT += dt; if (finT > 3.1) toClear(); }
}

// ───────────── キャラ描画 ─────────────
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
  if (e.hd >= 0) {                      // じゃんけんの手。いまの手で かてる相手は 金色に ひかる
    const win = hand >= 0 && handWin(hand, e.hd), r = win ? 18 + Math.sin(T * 9) * 1.5 : 16;
    if (win) { c.fillStyle = '#ffcf3e'; ell(c, -40, y - 2, r + 5, r + 5); c.fill(); }
    drawHand(c, e.hd, -40, y - 2, r);
  } else { c.fillStyle = '#ff4f93'; c.strokeStyle = '#fff'; c.lineWidth = 2.5; heartPath(c, -37, y, 11); c.fill(); c.stroke(); }
}
// ボスの かまえ [横, 上下, かたむき, 横のび, 縦のび]。こうげきごとに ちがう うごきなので、見れば なにが来るか わかる
function castPose(q) {
  const k = easeOut(clamp(q.t / q.dur, 0, 1)), t = realT, tr = Math.sin(t * 42) * 0.012 * k;
  switch (q.a) {
    case 'drop': return [0, -30 * k, tr, 1 - 0.05 * k, 1 + 0.11 * k];                                        // 高く せのび → なげおとす
    case 'drop2': return [0, -Math.abs(Math.sin(t * 11)) * 34 * k, Math.sin(t * 11) * 0.09 * k, 1, 1 + 0.05 * k];         // ぴょんぴょん 左右に はねる
    case 'plane': return [-34 * k, 0, -0.24 * k + tr, 1, 1];                                                    // 体を ひねって ふりかぶる
    case 'wisp': return [Math.cos(t * 6) * 26 * k, Math.sin(t * 6) * 16 * k - 12 * k, Math.sin(t * 6) * 0.1 * k, 1, 1];     // ゆら〜り 円をかく
    case 'roll': return [0, 0, tr * 2, 1 + 0.15 * k, 1 - 0.22 * k];                                            // 低く しゃがむ
    case 'car': return [Math.sin(t * 8) * 10 * k, 0, 0.17 * Math.sign(Math.sin(t * 8)) * k, 1, 1];                       // 右！左！と 合図する
    case 'wave': return [Math.sin(t * 5) * 44 * k, 0, Math.sin(t * 5) * 0.22 * k, 1, 1];                          // 大きく 左右に ゆれる
    case 'gust': return [-(q.dir || 1) * 30 * k, 0, -(q.dir || 1) * 0.13 * k, 1 + 0.2 * k, 1 + 0.03 * k];              // 息を すいこんで ふくらむ
    case 'beam': return [0, -14 * k, tr * 2.4, 1 + 0.03 * k, 1 + 0.03 * k];                                   // ふるえながら ためる
    case 'beam2': return [Math.sin(t * 34) * 7 * k, -14 * k, tr * 2.4, 1 - 0.04 * k, 1 + 0.06 * k];
    case 'sweep': return [(beams.length && beams[beams.length - 1].x > 0 ? -1 : 1) * 40 * k, -8 * k, (beams.length && beams[beams.length - 1].x > 0 ? -0.26 : 0.26) * k, 1, 1];     // 反対がわへ 大きく ふりかぶる
  }
  return [0, 0, tr, 1 + 0.06 * k, 1 - 0.09 * k];
}
function drawGirl(e) {
  const m = e.melted, G = e.boss ? B : ST.girls[e.type], name = G.a, key = name + '_' + e.st, a = art(key);
  const Hh = G.h;
  if (!a) { drawGirlVec(e); if (!m && !e.boss && e.z < 1500) drawGauge(e, -150); return; }
  const base = art(name + '_0') || a, sc = Hh / base.h, w = a.w * sc, h = a.h * sc, ph = T * 3 + e.ph;
  let fl = 0;                        // ボスは足場のぶんだけ上に立つ
  if (e.boss) { drawStand(B.stand); fl = STAND_FL[B.stand] != null ? STAND_FL[B.stand] : 22 + (m ? 0 : Math.sin(T * 1.7) * 6); }
  else if (!m) { c.fillStyle = 'rgba(120,60,100,.2)'; ell(c, 0, 0, w * 0.3, 9); c.fill(); }
  let y = 0, rot = 0, sx = 1, sy = 1, al = 1, px2 = 0;
  if (m && e.boss) { y = -fl - Math.abs(Math.sin(e.mt * 5)) * 34; rot = Math.sin(e.mt * 5) * 0.06; }
  else if (m) {
    const t = e.mt;
    if (t < 0.7) { y = -Math.abs(Math.sin(t / 0.35 * Math.PI)) * 46; rot = Math.sin(t * 18) * 0.12; }
    else { const u = t - 0.7; y = -u * u * 1100; rot = u * 1.3; sx = sy = Math.max(0.5, 1 - u * 0.5); al = clamp(1 - (u - 0.35) / 0.4, 0, 1); }
  } else {
    y = Math.sin(ph) * 2.5 - fl; sy = 1 + Math.sin(ph) * 0.012;
    if (e.st === 1) rot = Math.sin(T * 26 + e.ph) * 0.022;
    if (e.boss && cast) { const p = castPose(cast); px2 = p[0]; y += p[1]; rot += p[2]; sx *= p[3]; sy *= p[4]; }
    else if (e.boss && openD > 0) { const k = Math.min(1, openD / 0.3); y += 10 * k; sy *= 1 + 0.07 * k; sx *= 1 - 0.04 * k; }                                   // えいっ！と はなつ
    else if (e.run && T - e.run < 0.15) { y -= Math.abs(Math.sin(T * 15 + e.ph)) * 26; rot += Math.sin(T * 15 + e.ph) * 0.13; }                              // キャーと にげる
    else if (e.boss && openT > 0) { rot += Math.sin(realT * 7) * 0.07; y += 5; sy *= 0.97; }             // つかれて ふらふら
  }
  if (e.hit > 0 && !m) { sx *= 1 + 0.07 * e.hit; sy *= 1 - 0.06 * e.hit; rot += Math.sin(T * 45) * 0.04 * e.hit; }
  if (e.pop > 0) { const k = 1 + Math.sin(e.pop * Math.PI) * 0.22; sx *= k; sy *= k; }
  c.save(); c.translate(px2, y); c.rotate(rot); c.scale(sx, sy); c.globalAlpha *= al;
  c.drawImage(a.img, -w / 2, -h, w, h);
  if (e.hit > 0.05 && !m && WHITE[key]) { c.globalAlpha *= e.hit * (Math.sin(T * 38 + e.ph) > 0 ? 0.42 : 0.1); c.drawImage(WHITE[key], -w / 2, -h, w, h); }
  c.restore();
  if (!m && !e.boss && e.z < 1500) drawGauge(e, -(Hh + 18));
}
function drawGatePanel(o, cx, picked, fade, nh) {
  if (o.use) { drawUsePanel(o, cx, picked, fade); return; }
  const w = 180, h = 150, good = o.good, jack = o.jack, gc = o.gacha;
  c.save(); c.translate(cx, 0);
  c.globalAlpha *= fade; if (picked) { const s = 1 + (1 - fade) * 0.3; c.scale(s, s); }
  const col = gc ? ['rgba(222,180,255,.9)', 'rgba(140,85,235,.9)', '#6a35c0'] : jack ? ['rgba(255,236,140,.88)', 'rgba(255,170,40,.88)', '#d07a00'] : !good ? ['rgba(150,135,185,.78)', 'rgba(110,95,150,.78)', '#6a5a94'] : o.op === '×' ? ['rgba(255,170,205,.8)', 'rgba(255,95,155,.8)', '#e0407f'] : ['rgba(160,215,255,.8)', 'rgba(85,165,245,.8)', '#2f7fe0'];
  if (jack || gc) { c.save(); c.translate(0, -h * 0.55); c.rotate(T * 0.8); c.globalAlpha *= 0.85; c.drawImage(BURST, -170, -170, 340, 340); c.restore(); }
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
    c.fillStyle = gc ? '#b58cff' : jack ? '#ffcf3e' : good ? '#ff5f9c' : '#8d7bb5'; c.strokeStyle = '#ffe9a0'; c.lineWidth = 2.5; heartPath(c, s * w / 2, -h + 18, 12); c.fill(); c.stroke();
  }
  const b = good ? 1 + Math.sin(T * 6 + cx) * 0.05 : 1;
  c.save(); c.translate(0, -h / 2 + 12); c.scale(b, b); if (gc) c.rotate(Math.sin(T * 5 + cx) * 0.14); txt(c, o.s, 0, 0, gc ? 70 : 62, gc ? '#fff6a8' : '#fff', col[2], 9); c.restore();
  const ly = o.hd >= 0 ? -h - 36 : -h - 6;
  if (jack) txt(c, 'JACKPOT', 0, ly, 23, '#fff', '#d07a00', 6);
  if (gc) txt(c, 'ガチャ', 0, ly, 23, '#fff', '#6a35c0', 6);
  if (o.hd >= 0) { const win = nh >= 0 && handWin(o.hd, nh), r = 26 + (win ? Math.sin(T * 8) * 2 : 0); if (win) { c.fillStyle = '#ffcf3e'; ell(c, 0, -h + 1, r + 6, r + 6); c.fill(); } drawHand(c, o.hd, 0, -h + 1, r); }
  if (good) for (let i = 0; i < 3; i++) {
    const tw = Math.sin(T * 5 + i * 2.1 + cx);
    if (tw > 0.3) { const s = 18 * tw; c.drawImage(SPARK_W, (hash(i + cx) - 0.5) * w * 0.9 - s / 2, -h * (0.25 + hash(i + 9 + cx) * 0.6) - s / 2, s, s); }
  }
  c.restore();
}
function drawItem(e) {
  if (e.it === 'candy') { drawCandy(e); return; }
  if (e.it === 'pack' || e.it === 'help') { drawCapsule(e); return; }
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
const ICE_ROAD = ['#8fd6ff', '#aee4ff'];
const ROAD_RAINBOW = ['#ffd3dc', '#ffe3c4', '#fff6c4', '#d6f3cc', '#cdeaff', '#e4d4ff'];
const dl = [];
function drawRoad(fv) {
  const th = ST.th, bandY = th.skyY + th.skyH - 46, dash = th.lanes === 'dash';
  proj(ROAD + 14, -170); const bx = px - W / 2, by = py;
  c.fillStyle = th.curb; c.beginPath(); c.moveTo(W / 2, HOR + 3); c.lineTo(W / 2 + bx, by); c.lineTo(W / 2 - bx, by); c.closePath(); c.fill();
  const band = 140, k0 = Math.floor((dist - 170) / band);
  for (let k = k0 + 26; k >= k0; k--) {
    const z0 = Math.max(k * band - dist, -170), z1 = (k + 1) * band - dist;
    proj(ROAD, z1); const x1 = px - W / 2, y1 = py; proj(ROAD, z0); const x0 = px - W / 2, y0 = py;
    if ((k & 1) && y1 > bandY) { c.fillStyle = th.band; c.fillRect(0, y1, W, y0 - y1); }
    const ic = ices.length && !fv && iceAt((k + 0.5) * band);
    c.fillStyle = fv ? ROAD_RAINBOW[((k % 6) + 6) % 6] : ic ? ICE_ROAD[k & 1] : th.road[k & 1];
    c.beginPath(); c.moveTo(W / 2 - x1, y1); c.lineTo(W / 2 + x1, y1); c.lineTo(W / 2 + x0, y0); c.lineTo(W / 2 - x0, y0); c.closePath(); c.fill();
    if (z1 >= 1500) continue;
    if (ic) {                         // 氷のてかり
      c.fillStyle = 'rgba(255,255,255,.55)'; const hx = (hash(k) - 0.5) * 260; c.beginPath();
      c.moveTo(W / 2 + hx * x1 / ROAD, y1); c.lineTo(W / 2 + (hx + 46) * x1 / ROAD, y1); c.lineTo(W / 2 + (hx + 16) * x0 / ROAD, y0); c.lineTo(W / 2 + (hx - 30) * x0 / ROAD, y0); c.closePath(); c.fill();
    }
    if (dash) {                       // 車線の破線
      if (!(k & 1)) continue;
      c.fillStyle = th.line; c.beginPath();
      for (const x of th.dash) { c.moveTo(W / 2 + (x - 4) * x1 / ROAD, y1); c.lineTo(W / 2 + (x + 4) * x1 / ROAD, y1); c.lineTo(W / 2 + (x + 4) * x0 / ROAD, y0); c.lineTo(W / 2 + (x - 4) * x0 / ROAD, y0); c.closePath(); }
      c.fill();
    } else {                          // タイルの目地
      c.strokeStyle = th.line; c.lineWidth = Math.max(0.6, 1.6 * x0 / ROAD);
      c.beginPath();
      for (const x of (k & 1) ? [-100, 0, 100] : [-150, -50, 50, 150]) { c.moveTo(W / 2 + x * x1 / ROAD, y1); c.lineTo(W / 2 + x * x0 / ROAD, y0); }
      c.moveTo(W / 2 - x0, y0); c.lineTo(W / 2 + x0, y0); c.stroke();
    }
  }
  if (th.edge && !fv) {               // 道のふちのライン
    if (th.edgeAdd) c.globalCompositeOperation = 'lighter';
    c.fillStyle = th.edge; c.beginPath();
    for (let s = -1; s <= 1; s += 2) { proj(s * (ROAD - 16), -170); const ax = px, ay = py; proj(s * (ROAD - 8), -170); c.moveTo(W / 2, HOR + 3); c.lineTo(ax, ay); c.lineTo(px, py); c.closePath(); }
    c.fill(); c.globalCompositeOperation = 'source-over';
  }
}
// 道の上の帯（x を中心に幅 ±w、奥行き z0〜z1、lift だけ持ち上げる）
function lane(x, w, z0, z1, lift) {
  lift = lift || 0;
  proj(x - w, z1); const ax = px, ay = py - lift * ps; proj(x + w, z1); const bx = px;
  proj(x + w, z0); const cx = px, cy = py - lift * ps; proj(x - w, z0);
  c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, ay); c.lineTo(cx, cy); c.lineTo(px, cy); c.closePath();
}
function drawWarn() {                 // 「ここは あぶないよ」の予告（道にぬる帯）
  const bl = 0.5 + Math.sin(realT * 22) * 0.5, dk = ST.th.dark;
  drawForkFloor(); drawCastFloor();
  if (dk) c.globalCompositeOperation = 'lighter';
  for (const e of ents) if (e.k === 'car' && e.on && !e.done && e.z > 40 && e.z < SPAWN_Z) {
    c.fillStyle = 'rgba(255,70,100,' + (0.14 + bl * 0.2) + ')'; lane(e.x, 58, -170, e.z); c.fill();
  }
  for (const e of ents) if (e.k === 'wave' && !e.done && e.z > 0 && e.z < 1500) {     // 波のすきま＝あんぜんな道
    c.fillStyle = 'rgba(255,240,110,' + (0.2 + bl * 0.16) + ')'; lane(e.gap, gapW(e) - 8, -170, e.z); c.fill();
  }
  const bc = (B.beamRGB || [255, 90, 200]).join(',');
  for (const b of beams) if (b.t < b.warn) {
    const k = b.t / b.warn, bw = b.w || 42;
    c.fillStyle = 'rgba(' + bc + ',' + (0.2 + bl * 0.2 + k * 0.25) + ')'; lane(b.x, bw, -170, 1500); c.fill();
    c.strokeStyle = 'rgba(255,255,255,' + (0.5 + bl * 0.5) + ')'; c.lineWidth = 2.5; c.stroke();
    c.fillStyle = 'rgba(255,255,255,' + (0.25 + bl * 0.25) + ')';     // 手前に流れてくるしましま
    for (let i = 0; i < 7; i++) { const z = 1400 - ((realT * 1500 + i * 220) % 1540); lane(b.x, bw, z, z + 50); c.fill(); }
  }
  c.globalCompositeOperation = 'source-over';
}
function drawWarnMarks() {            // 予告の「！」は群れの上に重ねる
  const bl = 0.5 + Math.sin(realT * 22) * 0.5;
  for (const e of ents) if (e.k === 'car' && e.on && !e.done && e.z > 140 && e.z < SPAWN_Z) { proj(e.x, 40); txt(c, '！', px, py - 150 - bl * 8, 40, '#fff', '#e0304f', 8); }
  for (const b of beams) if (b.t < b.warn) { proj(b.x, 40); txt(c, '！', px, py - 150 - bl * 8, 40, '#fff', '#e04fb0', 8); }
  if (cast && !cast.beam) for (const l of cast.lanes) { proj(l.x, 40); if (cast.a === 'wave') txt(c, '▲', px, py - 132 - bl * 8, 30, '#fff36e', '#e07a00', 6); else txt(c, '！', px, py - 150 - bl * 8, 40, '#fff', '#8a4ad6', 8); }
  for (const e of ents) if (e.k === 'wave' && !e.done && e.z > 500 && e.z < 1500) { proj(e.gap, 40); txt(c, '▲', px, py - 132 - bl * 8, 30, '#fff36e', '#e07a00', 6); }
}
function drawBeams() {
  const bc = (B.beamRGB || [255, 90, 200]).join(','), pink = !B.beamRGB;
  for (const b of beams) if (b.t >= b.warn) {
    const bw = b.w || 42, u = (b.t - b.warn) / b.fire, k = u < 1 ? 1 : clamp(1 - (u - 1) * b.fire / 0.25, 0, 1), w = (bw + 2) * Math.min(1, u / 0.12) * (0.4 + 0.6 * k), fl = 0.85 + Math.sin(realT * 60) * 0.15;
    c.globalCompositeOperation = 'lighter';
    c.fillStyle = 'rgba(' + bc + ',' + 0.4 * k + ')'; lane(b.x, w * (bw > 60 ? 1.08 : 1.35), -170, 1500); c.fill();
    c.fillStyle = 'rgba(' + bc + ',' + 0.5 * k * fl + ')'; lane(b.x, w * 0.9, -170, 1500); c.fill();
    c.fillStyle = 'rgba(255,255,255,' + 0.75 * k * fl + ')'; lane(b.x, w * 0.4, -170, 1500); c.fill();
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = k;
    for (let i = 0; i < 7; i++) { proj(b.x + Math.sin(i * 2.4 + realT * 9) * (bw - 16), 1400 - ((realT * 2600 + i * 230) % 1560)); const sz = 34 * ps; c.drawImage(i % 3 ? (pink ? HEART_PINK : SPARK_B) : SPARK_W, px - sz / 2, py - 30 * ps - sz / 2, sz, sz); }
    c.globalAlpha = 1;
  }
}
function drawAmbient() {
  const am = ST.th.amb;
  if (am.kind === 'wisp') { c.fillStyle = am.col; for (const p of petals) { rr(c, p.x, p.y, p.s * 13, 2.6, 1.3); c.fill(); } }
  else if (am.kind === 'pixel') {
    c.globalCompositeOperation = 'lighter';
    petals.forEach((p, i) => { c.globalAlpha = 0.4 + Math.sin(p.a + i) * 0.3; c.fillStyle = am.cols[i % am.cols.length]; c.fillRect(p.x, p.y, p.s, p.s); });
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  } else if (am.cols) petals.forEach((p, i) => { c.fillStyle = am.cols[i % am.cols.length]; ell(c, p.x, p.y, p.s, p.s * 0.55, p.a); c.fill(); });
  else { c.fillStyle = am.col; for (const p of petals) { ell(c, p.x, p.y, p.s, p.s * 0.55, p.a); c.fill(); } }
  if (windDir) {                      // 風のすじと矢印
    c.strokeStyle = 'rgba(255,255,255,.62)'; c.lineCap = 'round';
    for (let i = 0; i < 16; i++) {
      const y = 215 + hash(i + 3) * 540, len = 50 + hash(i + 9) * 110, sp = 700 + hash(i + 5) * 600;
      const x = (((hash(i) * 650 + realT * sp * windDir) % 650) + 650) % 650 - 100;
      c.lineWidth = 2 + hash(i + 1) * 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x - len * windDir, y); c.stroke();
    }
    for (let i = 0; i < 3; i++) { const f = (realT * 1.5 + i / 3) % 1; txt(c, windDir > 0 ? '»' : '«', W / 2 + windDir * (f * 300 - 150), 486, 64, 'rgba(255,255,255,' + Math.sin(f * Math.PI) * 0.6 + ')', 'rgba(60,140,230,' + Math.sin(f * Math.PI) * 0.5 + ')', 5); }
  }
}
function drawGacha() {                // ガチャのカプセル
  const q = gacha, t = q.t / q.dur, s = easeBack(Math.min(1, t * 4)) * (1 + t * 0.25);
  c.fillStyle = 'rgba(60,20,90,' + 0.4 * Math.min(1, t * 5) + ')'; c.fillRect(0, 0, W, H);
  c.save(); c.translate(W / 2 + Math.sin(q.t * 60) * 7 * t, 372); c.scale(s, s);
  c.save(); c.rotate(realT * 2); c.drawImage(BURST, -210, -210, 420, 420); c.restore();
  c.rotate(Math.sin(q.t * 34) * 0.22);
  c.fillStyle = '#fff'; ell(c, 0, 0, 74, 74); c.fill();
  c.fillStyle = '#b58cff'; c.beginPath(); c.arc(0, 0, 74, Math.PI, 0); c.closePath(); c.fill();
  c.fillStyle = '#fff3fb'; c.beginPath(); c.arc(0, 0, 74, 0, Math.PI); c.closePath(); c.fill();
  c.strokeStyle = '#6a35c0'; c.lineWidth = 6; ell(c, 0, 0, 74, 74); c.stroke(); c.beginPath(); c.moveTo(-74, 0); c.lineTo(74, 0); c.stroke();
  c.fillStyle = 'rgba(255,255,255,.6)'; ell(c, -30, -38, 20, 9, -0.6); c.fill();
  c.restore();
  const g = GACHA[((q.t * 16) | 0) % GACHA.length];
  txt(c, g[0], W / 2, 384, 46, '#fff', '#6a35c0', 9); txt(c, 'ガチャ ガチャ…', W / 2, 492, 26, '#fff', '#6a35c0', 7);
}
function draw() {
  c.setTransform(K, 0, 0, K, 0, 0);
  if (state === 'boot') { drawLoading(); return; }
  if (state === 'select') { drawSelect(); return; }
  if (state === 'dress') { drawDress(); fxDrawWorld(); fxDrawOverlay(); return; }
  if (state === 'diff') { drawDiff(); return; }
  if (state === 'load') { drawStageLoad(); return; }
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
  if (state === 'play' && !fv) drawCalmSky();
  drawRoad(fv);
  if (state === 'play') { drawWarn(); drawGhostDogs(); }

  // むてき・フィーバーのオーラ
  if (state !== 'title' && !burrow && (inv > 0 || fv)) {
    proj(packX, 0); const r = (packR + 46) * ps * (1.15 + Math.sin(realT * 10) * 0.08);
    const left = fv ? feverT : inv; c.globalCompositeOperation = 'lighter'; c.globalAlpha = left < 3 && Math.sin(realT * 24) < 0 ? 0.2 : 0.75;      // おわりが近いと てんめつ
    c.drawImage(inv > 0 ? GLOW_G : GLOW_P, px - r * 1.5, py - 14 - r, r * 3, r * 2);
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  }

  if (shieldOn && !burrow && state === 'play') { proj(packX, 0); const r = packR + 40; c.strokeStyle = 'rgba(167,139,250,' + (0.65 + Math.sin(realT * 5) * 0.2) + ')'; c.lineWidth = 7; ell(c, px, py - 14, r, r * 0.42); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2; c.stroke(); }

  // 奥行きソート
  dl.length = 0; fenceInto(dl);
  for (const e of ents) if (e.z < SPAWN_Z && e.z > -220) dl.push([e.z, 0, e]);
  for (const h of hearts) dl.push([h.z, 1, h]);
  if (state !== 'title') {
    if (burrow) dl.push([0, 8, 0]); else for (let i = 0; i < shown; i++) dl.push([slots[i].z, 2, i]);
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
      if (o === 0) drawHat(px + w * 0.11, py - h * dg.oy - hop + h * 0.13, h);
    } else if (kind === 7) drawFence(o); else if (kind === 8) drawBurrow();
    else if (kind === 1) {
      const spr = fv ? HEART_RAINBOW[o.hue] : o.crit ? HEART_GOLD : o.homing && blacks ? HEART_PURPLE : shotSpr || HEART_PINK, big2 = o.big ? 118 : o.side ? 27 : o.crit ? 44 : 36;
      if (Q > 0.6 && !o.side && !o.bt) for (let g = 2; g >= 1; g--) {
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
      proj(o.k === 'gate' || o.k === 'wave' || o.k === 'fork' || o.k === 'rest' ? 0 : o.x, o.z);
      c.save(); c.translate(px, py); c.scale(ps, ps);
      c.globalAlpha = clamp((SPAWN_Z - o.z) / 300, 0, 1);
      if (o.k === 'en') drawGirl(o);
      else if (o.k === 'gate') {
        const f = o.done ? clamp(1 - o.dt / 0.4, 0, 1) : 1;
        if (o.gf > 0) c.translate(Math.sin(realT * 90) * 9 * o.gf, 0);
        drawGatePanel(o.L, -102, o.picked === 'L', o.picked === 'L' ? f : f * f, o.nh);
        drawGatePanel(o.R, 102, o.picked === 'R', o.picked === 'R' ? f : f * f, o.nh);
        if (o.nh >= 0 && !o.done) {       // つぎの相手に おおい手を まえもって見せる
          c.fillStyle = 'rgba(255,255,255,.94)'; c.strokeStyle = HAND_COL[o.nh][1]; c.lineWidth = 3; rr(c, -58, -219, 116, 36, 18); c.fill(); c.stroke();
          txt(c, boss && boss.arrived ? 'あいて' : 'つぎは', -16, -200, 18, '#8a5a78', null, 0); drawHand(c, o.nh, 37, -201, 14);
        }
        if (o.use && !o.done) txt(c, 'どっちに つかう？', 0, -194, 25, '#fff', '#b05ad6', 7);
        if (o.alt && !o.done) {
          txt(c, o.lock ? 'ロック！' : 'チカチカ…', 0, o.nh >= 0 ? -240 : -190, 24, o.lock ? '#fff36e' : '#aef4ff', '#1f3a8a', 6);
          if (o.gf > 0) {                 // 入れかわる瞬間のノイズ
            c.globalCompositeOperation = 'lighter';
            for (let i = 0; i < 5; i++) { c.fillStyle = (i & 1 ? 'rgba(255,110,210,' : 'rgba(110,235,255,') + 0.55 * o.gf + ')'; c.fillRect(-196 + hash(i + ((realT * 30) | 0)) * 40, -150 + hash(i * 7 + ((realT * 30) | 0)) * 140, 352, 7); }
            c.globalCompositeOperation = 'source-over';
          }
        }
      } else if (o.k === 'item') drawItem(o);
      else if (o.k === 'wave') { if (o.z < 0) c.globalAlpha *= clamp(1 + o.z / 110, 0, 1); drawWave(o); }
      else if (o.k === 'coin') drawCoinE(o);
      else if (o.k === 'fork') drawFork(o);
      else if (o.k === 'rest') drawRestArch(o);
      else if (o.k === 'mound') drawMound(o);
      else if (o.k === 'paw') drawPaw(o);
      else if (o.k === 'car') { if (o.fly) { c.translate(o.x > packX ? o.fly * 260 : -o.fly * 260, -o.fly * 420); c.rotate(o.fly * 6); c.globalAlpha *= clamp(1.6 - o.fly, 0, 1); } const bt = (T - o.born) / 0.3; if (bt < 1) { const q = easeBack(Math.max(0.05, bt)); c.scale(q, q); } drawCar(o); }
      else {
        if (o.php0) { const q = 0.7 + 0.3 * clamp(o.php / o.php0, 0, 1) + (o.hit || 0) * 0.08; c.scale(q, q); }        // ハートが あたると 小さくなっていく
        if (o.haz) { c.strokeStyle = 'rgba(255,60,60,' + (0.55 + Math.sin(T * 9) * 0.3) + ')'; c.lineWidth = 5; ell(c, 0, 0, 40, 12); c.stroke(); }
        drawProj(o);
      }
      c.restore(); c.globalAlpha = 1;
    } else if (kind === 4) {            // 大きな景色（木・建物・雲・看板）
      const z = it[0]; if (z < -170) continue;
      const bl = ST.big, bg = bl[((o % bl.length) + bl.length) % bl.length], a = art(bg.a);
      proj(((o & 1) ? 1 : -1) * (ROAD + 130 + hash(o) * 26 + (bg.dx || 0)), z);
      c.globalAlpha = clamp((2750 - z) / 400, 0, 1);
      if (a) { const hh = bg.h * ps, ww = hh * a.w / a.h, up = bg.fly ? (bg.fly + Math.sin(T * 1.3 + o) * 14) * ps : 0; c.drawImage(a.img, px - ww / 2, py - hh * 0.985 - up, ww, hh); }
      else if (bg.vec) { const ww = 225 * ps, hh = 275 * ps; c.drawImage(TREE_VEC, px - ww / 2, py - hh * 0.973, ww, hh); }
      c.globalAlpha = 1;
    } else if (kind === 5) {            // 柱
      const z = it[0]; if (z < -170 || z > 2300) continue;
      for (let s = -1; s <= 1; s += 2) { proj(s * (ROAD + 26), z); c.save(); c.translate(px, py); c.scale(s * ps, ps); c.drawImage(ST.pole, -30, -146, 60, 150); c.restore(); }
    } else {                            // 小物
      const z = it[0]; if (z < -170) continue;
      const sm = ST.small[((o % 4) + 4) % 4];
      if (sm.add) c.globalCompositeOperation = 'lighter';
      for (let s = sm.near ? -1 : 1; s <= 1; s += 2) {
        proj(sm.near ? s * (ROAD + 17) : ((o & 1) ? 1 : -1) * (ROAD + 36 + hash(o + 3) * 48), z);
        const sz = (sm.add ? 38 : 27) * ps; c.drawImage(sm.s, px - sz / 2, py - sz * 0.85, sz, sz);
      }
      if (sm.add) c.globalCompositeOperation = 'source-over';
    }
  }
  if (beams.length) drawBeams();
  if (state === 'play') { drawWarnMarks(); drawCore(); }
  c.globalAlpha = 1;

  // 頭数バッジ
  if (state !== 'title') {
    proj(dogX[0], slots[0].z); const head = py - (hatSpr ? 111 : 77) * ps - 19;             // せんとうの犬の 頭（と ぼうし）に かぶらない高さ
    proj(packX, packR * 0.62); const yy = Math.max(Math.min(py - 78 * ps - packR * 0.1, head), 440), s = 1 + countPulse * 0.4;
    const str = fmt(Math.round(nDisp)), w = 46 + str.length * 14;
    c.save(); c.translate(state === 'play' && yy < POCKET_Y + 58 ? Math.min(px, POCKET_X - 44 - w / 2) : px, yy); c.scale(s, s);
    c.fillStyle = fv ? rainbowGrad(c, -w / 2, w / 2, (realT * 9) | 0) : inv > 0 ? '#ffb02e' : '#ff5f9c';
    c.strokeStyle = '#fff'; c.lineWidth = 3; rr(c, -w / 2, -16, w, 32, 16); c.fill(); c.stroke();
    if (hand < 0) paw(c, -w / 2 + 18, 0, 8.5, '#fff'); txt(c, str, 11, 1, 22, '#fff', 'rgba(150,40,90,.55)', 3);
    if (hand >= 0) drawHand(c, hand, -w / 2 + 12, -1, 21 * (1 + Math.sin(handPulse * Math.PI) * 0.7));
    c.restore();
  }
  const chest = state === 'clear' && box;
  if (!chest) fxDrawWorld();
  drawAmbient();
  c.restore();

  const sl = Math.max(fk, Math.min(1, zoom * 14), state === 'play' ? clamp((spdK - 1.1) * 1.6, 0, 0.8) : 0);
  if (sl > 0.05) drawSpeedLines(sl);
  if (state === 'title') drawTitle();
  if (state !== 'clear') fxDrawOverlay();
  if (state === 'play') drawCalm();
  if (state === 'play' && !just) { drawCastMark(); drawOpening(); if (!(hintT > 0 && dist < 900)) drawTip(); }          // 予告とスキは いつも いちばん手前に
  if (gacha) drawGacha();
  if (state !== 'title') drawHUD(fv);
  if (state === 'play' && hintT > 0 && dist < 900) {
    c.globalAlpha = clamp(hintT, 0, 1);
    txt(c, '← スワイプでうごく →', W / 2, 752, 21, '#fff', '#d9558f', 6);
    c.fillStyle = 'rgba(255,255,255,.92)'; ell(c, W / 2 + Math.sin(realT * 3) * 44, 712, 13, 13); c.fill(); c.strokeStyle = '#ff7fb0'; c.lineWidth = 3; c.stroke();
    c.globalAlpha = 1;
  }
  if (state === 'clear') { drawClear(); if (chest) { drawBoxScene(); fxDrawWorld(); } fxDrawOverlay(); }
  if (state === 'fail') drawFail();
  if (state === 'play') { if (rest) drawRest(); if (just) { c.fillStyle = 'rgba(110,20,80,.45)'; c.fillRect(0, 0, W, H); drawRing(just, 'きゅんショット！'); } }
  if (warp) drawWarp();
  drawCutin();
  if (paused) {
    c.fillStyle = 'rgba(120,40,90,.55)'; c.fillRect(0, 0, W, H);
    txt(c, 'いちじていし', W / 2, 340, 46, '#fff', '#d9558f', 9); txt(c, 'タップでさいかい', W / 2, 400, 22, '#fff', '#d9558f', 6);
    c.fillStyle = 'rgba(255,255,255,.95)'; c.strokeStyle = '#b05ad6'; c.lineWidth = 3; rr(c, 115, 475, 220, 50, 25); c.fill(); c.stroke();
    txt(c, 'ステージえらびへ', W / 2, 501, 20, '#b05ad6', null, 0);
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
  c.fillStyle = save.diff ? DF.col[1] : '#ff5f9c'; c.strokeStyle = '#fff'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(140, 14); c.lineTo(334, 14); c.lineTo(324, 31); c.lineTo(334, 48); c.lineTo(140, 48); c.lineTo(150, 31); c.closePath(); c.fill(); c.stroke();
  const lab = 'ステージ' + ST.id + ' ' + ST.name; c.font = '800 17px ' + F;
  c.save(); c.translate(237, 32); const lf = Math.min(1, 162 / c.measureText(lab).width); c.scale(lf, lf); txt(c, lab, 0, 0, 17, '#fff', save.diff ? DF.col[2] : '#c93a78', 4); c.restore();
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
  if (state === 'play' && !rest) { drawSkillBar(); drawGhostHUD(); drawPocket(); }
}
// 右の まん中：ポケット。まだ もらっていない おたから。タップで しまう。ふえるほど 大きく はでになる
function drawPocket() {
  if ((!pocket && pocketShake <= 0) || warp || just) return;
  const k = clamp(Math.log10(1 + pocket) / 4, 0, 1), s = (0.82 + k * 0.4) * (1 + pocketP * 0.14), sh = pocketShake > 0 ? Math.sin(realT * 60) * 7 * pocketShake : pocket > 1500 ? Math.sin(realT * 24) * 1.4 : 0, call = pocketN >= 6;
  c.save(); c.translate(POCKET_X + sh, POCKET_Y); if (!pocket) c.globalAlpha = clamp(pocketShake * 2, 0, 1);
  if (pocket > 300) { c.globalCompositeOperation = 'lighter'; const a = c.globalAlpha; c.globalAlpha = a * (0.35 + k * 0.45 + Math.sin(realT * 8) * 0.12); const g = 120 + k * 90; c.drawImage(pocket > 3000 ? GLOW_G : GLOW_P, -g / 2, -g / 2 - 4, g, g); c.globalCompositeOperation = 'source-over'; c.globalAlpha = a; }
  c.save(); c.scale(s, s);
  if (pocket > 120) for (let i = 0; i < Math.min(5, 1 + pocket / 500); i++) c.drawImage(COIN, -21 + i * 8.5, -37 - (i & 1) * 6 - Math.abs(Math.sin(realT * 7 + i)) * 2, 17, 17);
  const gr = c.createLinearGradient(0, -24, 0, 28); gr.addColorStop(0, '#ffb0cf'); gr.addColorStop(1, '#f0568f'); c.fillStyle = gr; c.strokeStyle = '#fff'; c.lineWidth = 3; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(-15, -20); c.bezierCurveTo(-34, -4, -34, 27, 0, 28); c.bezierCurveTo(34, 27, 34, -4, 15, -20); c.quadraticCurveTo(0, -13, -15, -20); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#ffe36e'; rr(c, -17, -24, 34, 8, 4); c.fill(); c.strokeStyle = '#e0a02a'; c.lineWidth = 1.6; c.stroke(); paw(c, 0, 5, 12, 'rgba(255,255,255,.55)');
  c.restore();
  if (pocket) txt(c, fmt(pocket), 0, 6 * s, pocket >= 10000 ? 18 : 21, '#fff', '#b02a66', 5);
  if (pocket && call) { const b = 1 + Math.sin(realT * 6) * 0.05 * (1 + k); c.save(); c.translate(0, 28 * s + 15); c.scale(b, b); c.fillStyle = '#35b26a'; c.strokeStyle = '#fff'; c.lineWidth = 2.5; rr(c, -37, -13, 74, 26, 13); c.fill(); c.stroke(); txt(c, 'しまう', 0, 1, 16, '#fff', '#146a3c', 3.5); c.restore(); }
  c.restore();
}
// 右下：自分のベストとの 時間の差
function drawGhostHUD() {
  if (!gho || (hintT > 0 && dist < 900) || (boss && boss.melted)) return; const d = ghostGap(); if (d == null) return;
  const good = d > -0.05, s = Math.abs(d) < 0.05 ? 'ベストと おなじ' : 'ベストより ' + Math.abs(d).toFixed(1) + 'びょう ' + (good ? 'はやい' : 'おそい');
  c.font = '800 14px ' + F; const w = c.measureText(s).width + 22; c.fillStyle = good ? 'rgba(53,178,106,.92)' : 'rgba(90,122,208,.92)'; c.strokeStyle = '#fff'; c.lineWidth = 2.5; rr(c, W - 12 - w, 758, w, 26, 13); c.fill(); c.stroke(); txt(c, s, W - 12 - w / 2, 772, 14, '#fff', null, 0);
}
function drawFeverGauge(fv) {
  const fy = 232, fh = 262, fp = fv ? clamp(feverT / feverSec(), 0, 1) : fever, hot = fv || fever >= 0.8;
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
    const s = 1 + comboPulse * 0.5, tier = combo >= 20 ? 3 : combo >= 10 ? 2 : combo >= 5 ? 1 : 0;
    c.save(); c.translate(W - 58, 300); c.rotate(0.07); c.scale(s, s);
    if (combo >= 15) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.5 + Math.sin(realT * 10) * 0.2; const gs = 150 + Math.min(combo, 60) * 1.5; c.drawImage(combo >= 30 ? GLOW_G : GLOW_P, -gs / 2, -gs / 2, gs, gs); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
    const str = String(combo), size = 46;
    c.save(); c.font = '800 ' + size + 'px ' + F; const fit = Math.min(1, 84 / c.measureText(str).width); c.scale(fit, fit);
    gradText(str, size, ['#ffffff', '#fff6a8', '#ffe36e', '#fff'][tier], ['#ffd0e4', '#ffb02e', '#ff6a1a', '#fff'][tier], ['#e0407f', '#e0407f', '#d0203f', '#e0407f'][tier], tier === 3);
    c.restore();
    txt(c, 'コンボ', 0, 34, 15, '#fff', '#e0407f', 4.5);
    { const m = coinMul(); if (m > 1) txt(c, 'コイン×' + (m % 1 ? m.toFixed(1) : m), 0, 66, 14, '#ffe36e', '#a85c00', 4.5); }
    if (comboT < 90) { const k = clamp(comboT / comboMax, 0, 1); c.fillStyle = 'rgba(120,50,90,.6)'; rr(c, -34, 46, 68, 7, 3.5); c.fill(); c.fillStyle = k < 0.3 ? '#ff5f5f' : '#ffe36e'; rr(c, -33, 47, Math.max(4, 66 * k), 5, 2.5); c.fill(); }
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
    if (gho && gho.b.length) { const gp = clamp(ghostBoss(runT), 0, 1), gx = 98 + 256 * gp; c.fillStyle = '#5a7ad0'; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(gx, 128); c.lineTo(gx - 7, 139); c.lineTo(gx + 7, 139); c.closePath(); c.fill(); c.stroke(); }     // ベストの時は ここまで すすんでいた
    if (boss.hd >= 0) drawHand(c, boss.hd, 88, 121, 19); else { c.fillStyle = '#ff4f93'; c.strokeStyle = '#fff'; c.lineWidth = 2.5; heartPath(c, 92, 121, 14); c.fill(); c.stroke(); }
    txt(c, B.name, W / 2, 104, 14, '#fff', '#b03a78', 4);
    y = 142;
    if (boss.tl0) { const hot = boss.tl <= 10; chip('のこり ' + Math.ceil(boss.tl) + 'びょう', y, hot && Math.sin(realT * 14) > 0 ? '#ff3d5f' : hot ? '#e0405f' : '#7a5ad6'); y += 28; }
  }
  if (rest) return;
  if (windDir) { chip(windDir > 0 ? 'かぜ →→' : '←← かぜ', y, '#3a9ae0'); y += 28; }
  if (onIce) { chip('つるつる！', y, '#4ab6e8'); y += 28; }
  if (burrow) { chip('もぐりちゅう！', y, '#a8672f'); y += 28; }
  if (fork && fork.risk && dist > fork.d + 60) { chip('はやい！ ごほうび 3ばい', y, '#f0452f'); y += 28; }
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
function pinkBG() { const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#ffe3ef'); gr.addColorStop(1, '#ffc2da'); c.fillStyle = gr; c.fillRect(0, 0, W, H); }
function loadBar(p, y) {
  c.fillStyle = '#fff'; rr(c, 95, y, 260, 20, 10); c.fill();
  c.fillStyle = '#ff7fb0'; rr(c, 98, y + 3, Math.max(14, 254 * clamp(p, 0, 1)), 14, 7); c.fill();
}
function drawLoading() {
  pinkBG();
  paw(c, W / 2, 330 - Math.abs(Math.sin(realT * 6)) * 22, 30, '#ff7fb0');
  txt(c, 'よみこみちゅう…', W / 2, 410, 24, '#fff', '#e0407f', 6);
  loadBar(artProgress(COMMON_ART), 440);
}
// ステージの絵が入ったカード（ステージえらびと読み込み画面で共通）
function stageCard(i, y) {
  const st = STAGES[i], a = art('thumb_' + st.id);
  c.fillStyle = 'rgba(200,60,120,.22)'; rr(c, 20, y + 6, 410, 104, 22); c.fill();
  c.save(); rr(c, 20, y, 410, 104, 22); c.clip();
  if (a) c.drawImage(a.img, 20, y, 410, 104); else { c.fillStyle = st.th.skyFb[1]; c.fillRect(20, y, 410, 104); }
  const gr = c.createLinearGradient(20, 0, 300, 0); gr.addColorStop(0, 'rgba(255,255,255,.94)'); gr.addColorStop(0.55, 'rgba(255,255,255,.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = gr; c.fillRect(20, y, 290, 104);
  c.restore();
  txt(c, 'STAGE ' + st.id, 40, y + 23, 14, '#ff5f9c', null, 0, 'left');
  txt(c, st.name, 38, y + 52, 29, '#fff', st.boss.cut[1], 7, 'left');
}
function drawSelect() {
  pinkBG();
  for (let i = 0; i < 9; i++) { const s = 30 + hash(i) * 40, y = ((hash(i + 20) * 900 - realT * (14 + hash(i + 3) * 16)) % 900 + 900) % 900 - 50; c.globalAlpha = 0.22; c.drawImage(HEART_PINK, hash(i + 9) * W - s / 2, y, s, s); }
  c.globalAlpha = 1;
  c.save(); c.translate(W / 2 + 37, 41); gradText('ステージをえらんでね', 21, '#ff9ec9', '#ff4f93', '#e0407f', false); c.restore();
  const D = DIFFS[save.diff], dp = save.dmax > save.diff ? 1 + Math.sin(realT * 5) * 0.04 : 1;   // むずかしさ（タップで えらびなおす）
  c.save(); c.translate(70, 40); c.scale(dp, dp);
  c.fillStyle = D.col[1]; c.strokeStyle = '#fff'; c.lineWidth = 3; rr(c, -58, -18, 116, 36, 18); c.fill(); c.stroke();
  txt(c, '◀ ' + D.name, 0, 1, D.name.length > 4 ? 13 : 16, '#fff', D.col[2], 3.5); c.restore();
  roundBtn(416, soundOn ? '♪' : '×');
  let total = 0; const wst = [];
  for (let i = 0; i < STAGES.length; i++) { const r = save.st[STAGES[i].id], n = r ? r.s : 0; total += n; wst[(i / 5) | 0] = (wst[(i / 5) | 0] || 0) + n; }
  for (let p = 0; p < PAGES; p++) {     // ワールドのタブ
    const on = p === selPage, x = 20 + p * 210, hot = !on && save.unlocked > p * 5 && !save.st[STAGES[p * 5].id];
    c.fillStyle = on ? '#ff5f9c' : 'rgba(255,255,255,.8)'; c.strokeStyle = hot ? '#ffcf3e' : '#fff'; c.lineWidth = hot ? 4 : 3; rr(c, x, 72, 200, 34, 17); c.fill(); c.stroke();
    txt(c, 'ワールド' + (p + 1), x + 70, 90, 18, on ? '#fff' : '#b05ad6', null, 0);
    txt(c, '★' + (wst[p] || 0) + '/' + Math.min(5, STAGES.length - p * 5) * 3, x + 158, 90, 14, on ? '#fff6a8' : '#e09a12', null, 0);
  }
  for (let j = 0; j < 5; j++) {
    const i = selPage * 5 + j; if (i >= STAGES.length) break;
    const st = STAGES[i], y = 118 + j * 116, open = i < save.unlocked, rec = save.st[st.id], isNew = open && !rec;
    const u = easeOut(clamp((selT - j * 0.07) / 0.32, 0, 1)), sc = isNew ? 1 + Math.sin(realT * 5) * 0.012 : 1;
    c.save(); c.translate(W / 2 + (1 - u) * W, y + 52); c.scale(sc, sc); c.translate(-W / 2, -y - 52);
    stageCard(i, y);
    if (open) for (let j = 0; j < 3; j++) { c.fillStyle = rec && j < rec.s ? '#ffcf3e' : '#e6d6e0'; c.strokeStyle = rec && j < rec.s ? '#e09a12' : '#cbb8c6'; c.lineWidth = 2; c.lineJoin = 'round'; star(c, 52 + j * 27, y + 83, 11.5); c.fill(); c.stroke(); }
    if (rec) txt(c, 'ランク' + rec.r + '  ' + fmt(rec.n) + '匹', 130, y + 84, 14, '#8a5a78', '#fff', 4, 'left');
    else if (open) { c.save(); c.translate(168, y + 83); c.rotate(-0.06); c.fillStyle = '#ff7a1a'; c.strokeStyle = '#fff'; c.lineWidth = 2.5; rr(c, -32, -12, 64, 24, 12); c.fill(); c.stroke(); txt(c, 'NEW!', 0, 1, 15, '#fff', null, 0); c.restore(); }
    c.strokeStyle = isNew ? '#ffcf3e' : '#fff'; c.lineWidth = isNew ? 5 : 4; rr(c, 20, y, 410, 104, 22); c.stroke();
    if (open) { let mx = 420; const mark = (str, col) => { c.font = '800 12px ' + F; const w = c.measureText(str).width + 16; c.fillStyle = col; c.strokeStyle = '#fff'; c.lineWidth = 2; rr(c, mx - w, y + 77, w, 21, 10.5); c.fill(); c.stroke(); txt(c, str, mx - w / 2, y + 88.5, 12, '#fff', null, 0); mx -= w + 5; };
      if (save.x.tool && !save.x.dug.includes(st.id)) mark('ほれるよ', '#a8672f'); if (save.x.sec.includes(st.id)) mark('ちかみち', '#35b26a'); }
    if (!open) {
      c.fillStyle = 'rgba(70,35,85,.66)'; rr(c, 20, y, 410, 104, 22); c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.arc(W / 2, y + 34, 12, Math.PI, 0); c.stroke();
      c.fillStyle = '#ffcf3e'; c.strokeStyle = '#fff'; c.lineWidth = 3; rr(c, W / 2 - 19, y + 33, 38, 30, 8); c.fill(); c.stroke();
      c.fillStyle = '#a06a10'; ell(c, W / 2, y + 47, 4.5, 4.5); c.fill();
      txt(c, 'ステージ' + i + 'を クリアすると ひらくよ', W / 2, y + 83, 16, '#fff', 'rgba(70,35,85,.8)', 4);
    }
    c.restore();
  }
  const L = levelOf(save.coins);
  c.fillStyle = 'rgba(255,255,255,.75)'; rr(c, 20, 706, 280, 76, 22); c.fill();
  c.drawImage(STAR5, 34, 714, 27, 27); txt(c, total + '/' + STAGES.length * 3, 66, 729, 18, '#e09a12', null, 0, 'left');
  c.drawImage(COIN, 156, 716, 24, 24); txt(c, fmt(wallet()), 186, 729, 18, '#e09a12', null, 0, 'left');
  txt(c, 'わんこLv.' + L + '  スタート ' + (1 + L) + '匹', 160, 761, 15, '#b05ad6', null, 0);
  bigBtn(312, 707, 118, 70, '#d9b0ff', '#a05cf0', 'きせかえ', '', !!save.x.nw);
  if (save.x.nw) { c.save(); c.translate(414, 710); c.rotate(0.1); c.fillStyle = '#ff7a1a'; c.strokeStyle = '#fff'; c.lineWidth = 2.5; rr(c, -26, -11, 52, 22, 11); c.fill(); c.stroke(); txt(c, 'NEW!', 0, 1, 13, '#fff', null, 0); c.restore(); }
}
// むずかしさえらび
function drawDiff() {
  pinkBG();
  for (let i = 0; i < 9; i++) { const s = 30 + hash(i) * 40, y = ((hash(i + 20) * 900 - realT * (14 + hash(i + 3) * 16)) % 900 + 900) % 900 - 50; c.globalAlpha = 0.22; c.drawImage(HEART_PINK, hash(i + 9) * W - s / 2, y, s, s); }
  c.globalAlpha = 1;
  c.save(); c.translate(W / 2 - 20, 44); gradText('むずかしさをえらんでね', 25, '#ff9ec9', '#ff4f93', '#e0407f', false); c.restore();
  roundBtn(416, soundOn ? '♪' : '×');
  for (let i = 0; i < DIFFS.length; i++) {
    const D = DIFFS[i], y = 92 + i * 150, h = 134, open = i <= save.dmax, rec = save.d[i], cur = i === save.diff;
    let st = 0, cl = 0; for (const k in rec.st) { st += rec.st[k].s || 0; if (rec.st[k].s) cl++; }
    const isNew = open && i > 0 && !cl, u = easeOut(clamp((selT - i * 0.07) / 0.32, 0, 1)), sc = isNew ? 1 + Math.sin(realT * 5) * 0.012 : 1;
    c.save(); c.translate(W / 2 + (1 - u) * W, y + h / 2); c.scale(sc, sc); c.translate(-W / 2, -y - h / 2);
    c.fillStyle = 'rgba(200,60,120,.22)'; rr(c, 20, y + 6, 410, h, 24); c.fill();
    const gr = c.createLinearGradient(20, y, 430, y + h); gr.addColorStop(0, D.col[0]); gr.addColorStop(1, D.col[1]);
    c.fillStyle = gr; rr(c, 20, y, 410, h, 24); c.fill();
    c.save(); rr(c, 20, y, 410, h, 24); c.clip(); c.globalAlpha = 0.16; paw(c, 372, y + 96, 62, '#fff'); c.globalAlpha = 1; c.restore();
    for (let k = 0; k <= i; k++) paw(c, 46 + k * 25, y + 28, 9.5, '#fff');
    txt(c, D.name, 36, y + (open ? 70 : 66), 34, '#fff', D.col[2], 7, 'left');
    if (open) txt(c, D.sub, 38, y + 108, 15, '#fff', D.col[2], 4, 'left');
    if (open) {
      c.drawImage(STAR5, 318, y + 14, 26, 26); txt(c, st + ' / ' + STAGES.length * 3, 416, y + 28, 18, '#fff', D.col[2], 4, 'right');
      txt(c, D.coin > 1 ? 'コイン ×' + D.coin : 'コイン ×1', 416, y + 56, 15, '#fff6a8', D.col[2], 4, 'right');
      if (isNew) { c.save(); c.translate(378, y + 86); c.rotate(-0.06); c.fillStyle = '#ff7a1a'; c.strokeStyle = '#fff'; c.lineWidth = 2.5; rr(c, -32, -12, 64, 24, 12); c.fill(); c.stroke(); txt(c, 'NEW!', 0, 1, 15, '#fff', null, 0); c.restore(); }
      else if (cl >= STAGES.length) txt(c, 'ぜんぶクリア！', 416, y + 86, 15, '#fff', D.col[2], 4, 'right');
      else if (cl) txt(c, 'クリア ' + cl + ' / ' + STAGES.length, 416, y + 86, 14, '#fff', D.col[2], 4, 'right');
    }
    c.strokeStyle = cur && open ? '#ffcf3e' : '#fff'; c.lineWidth = cur && open ? 6 : 4; rr(c, 20, y, 410, h, 24); c.stroke();
    if (cur && open) { c.fillStyle = '#ffcf3e'; c.strokeStyle = '#fff'; c.lineWidth = 2.5; rr(c, 300, y - 12, 116, 24, 12); c.fill(); c.stroke(); txt(c, 'えらびちゅう', 358, y + 1, 13, '#a06a10', null, 0); }
    if (!open) {
      c.fillStyle = 'rgba(70,35,85,.7)'; rr(c, 20, y, 410, h, 24); c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.arc(378, y + 40, 12, Math.PI, 0); c.stroke();
      c.fillStyle = '#ffcf3e'; c.strokeStyle = '#fff'; c.lineWidth = 3; rr(c, 359, y + 39, 38, 30, 8); c.fill(); c.stroke();
      c.fillStyle = '#a06a10'; ell(c, 378, y + 53, 4.5, 4.5); c.fill();
      txt(c, DIFFS[i - 1].name + 'を ぜんぶクリアすると ひらくよ', W / 2, y + 108, 16, '#fff', 'rgba(70,35,85,.8)', 4);
    }
    c.restore();
  }
  c.fillStyle = 'rgba(255,255,255,.75)'; rr(c, 20, 706, 410, 76, 22); c.fill();
  txt(c, 'ノーマルからは なかまが 0匹になると しっぱい！', W / 2, 731, 15, '#b0507f', null, 0);
  txt(c, 'ボス戦には じかんせいげんも あるよ  ・  コインは たくさん', W / 2, 760, 13, '#b06a8c', null, 0);
}
function drawFail() {
  const t = failT, a = clamp(t / 0.22, 0, 1), zero = failWhy === 'zero';
  c.fillStyle = 'rgba(70,50,110,' + 0.62 * a + ')'; c.fillRect(0, 0, W, H);
  drawArt('mascot_0', W / 2, 208 + Math.sin(realT * 3) * 4 + (1 - a) * 30, 112, Math.sin(realT * 3) * 0.04);
  c.save(); c.translate(W / 2, 392); const s = easeBack(a); c.scale(s, s);
  c.fillStyle = 'rgba(60,30,100,.25)'; rr(c, -180, -180, 360, 388, 32); c.fill();
  c.fillStyle = 'rgba(255,255,255,.97)'; c.strokeStyle = '#b9a6e0'; c.lineWidth = 6; rr(c, -180, -188, 360, 388, 32); c.fill(); c.stroke();
  c.save(); c.translate(0, -146); gradText(failNew ? 'じこベスト こうしん！' : failPct >= 90 ? 'おしい！！' : 'ざんねん…', failNew ? 29 : 36, failNew ? '#ffe36e' : '#cdbcf5', failNew ? '#ff8a1a' : '#8a6ad6', failNew ? '#c04a10' : '#5a3aa0', false); c.restore();
  txt(c, zero ? 'なかまが いなくなっちゃった' : 'じかんぎれ！ボスは かえっちゃった', 0, -108, 17, '#7a5aa8', null, 0);
  // ゴールまでの 1本のバー：道のりが 75%、ボスの気持ちが 25%
  const bw = 296, x0 = -bw / 2, by = -62, p = failPct * easeOut(clamp((t - 0.12) / 0.5, 0, 1)) / 100;
  c.fillStyle = '#eadff5'; rr(c, x0 - 3, by - 14, bw + 6, 28, 14); c.fill(); c.fillStyle = '#ffd9e8'; c.save(); rr(c, x0, by - 11, bw, 22, 11); c.clip(); c.fillRect(x0 + bw * 0.75, by - 11, bw * 0.25, 22);
  const gr = c.createLinearGradient(x0, 0, x0 + bw, 0); gr.addColorStop(0, '#b9a6f4'); gr.addColorStop(0.75, '#ff8fc0'); gr.addColorStop(1, '#ff4f93'); c.fillStyle = gr; c.fillRect(x0, by - 11, bw * p, 22); c.restore();
  c.fillStyle = 'rgba(150,90,170,.55)'; c.fillRect(x0 + bw * 0.75 - 1, by - 14, 2, 28); txt(c, 'みちのり', x0 + bw * 0.375, by - 25, 12, '#a08ab8', null, 0); txt(c, 'ボス', x0 + bw * 0.875, by - 25, 12, '#e0407f', null, 0);
  if (failBest > 0) { const mx = x0 + bw * Math.max(failBest, 0) / 100; c.fillStyle = '#ff9a1a'; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(mx, by + 10); c.lineTo(mx - 8, by + 23); c.lineTo(mx + 8, by + 23); c.closePath(); c.fill(); c.stroke(); txt(c, failNew ? 'まえのベスト' : 'ベスト', clamp(mx, x0 + 22, -x0 - 22), by + 32, 12, '#e07a00', null, 0); }
  txt(c, 'クリアまで あと ' + Math.max(1, Math.ceil(100 - failPct)) + '%', 0, 2, 25, '#e0407f', null, 0);
  if (failBank > 0) { const s2 = '+' + fmt(failBank) + '（はんぶん もらえたよ）'; c.font = '800 14px ' + F; const w2 = c.measureText(s2).width; c.drawImage(COIN, -(w2 + 24) / 2, 23, 20, 20); txt(c, s2, -(w2 + 24) / 2 + 24, 34, 14, '#e09a12', null, 0, 'left'); }
  bigBtn(-150, 58, 300, 70, '#ff9cc8', '#ff4f93', 'すぐに もういちど', cp ? (cp.last ? 'ボスの まえから・おうえんつき' : 'すぐちかくから・おうえんつき') : 'おうえんつき', true);
  const sb = (x, str) => { c.fillStyle = '#fff'; c.strokeStyle = '#d6a8e8'; c.lineWidth = 3.5; rr(c, x, 142, 143, 42, 21); c.fill(); c.stroke(); txt(c, str, x + 71.5, 164, 15.5, '#b05ad6', null, 0); };
  sb(-150, 'さいしょから'); sb(7, 'ステージえらび');
  c.restore();
}
function failTap(x, y) {              // しっぱい画面のボタン（すぐに おせる）
  if (failT <= 0.3 || x < 70 || x > 380) return;
  if (y > 446 && y < 524) start(true); else if (y > 530 && y < 582) { if (x < 225) start(); else toSelect(); }
}
function pickDiff(i) { if (i > save.dmax) { SYN.bad(); return; } save.diff = i; DF = DIFFS[i]; persist(); SYN.good(); toSelect(); }
function drawStageLoad() {
  pinkBG();
  const y = 172, a = clamp(loadT / 0.3, 0, 1);
  c.globalAlpha = a;
  c.save(); c.translate(W / 2, save.diff ? 96 : 110); gradText('ステージ ' + ST.id, 34, '#ff9ec9', '#ff4f93', '#e0407f', false); c.restore();
  if (save.diff) { c.fillStyle = DF.col[1]; c.strokeStyle = '#fff'; c.lineWidth = 3; rr(c, W / 2 - 74, 124, 148, 30, 15); c.fill(); c.stroke(); txt(c, DF.name + 'モード', W / 2, 140, 16, '#fff', DF.col[2], 3.5); }
  stageCard(stageIdx, y);
  c.strokeStyle = '#fff'; c.lineWidth = 4; rr(c, 20, y, 410, 104, 22); c.stroke();
  txt(c, 'ボス：' + B.name, W / 2, 316, 20, '#fff', B.cut[1], 6);
  c.fillStyle = 'rgba(255,255,255,.85)'; rr(c, 40, 356, 370, 104, 24); c.fill();
  ST.hint.split('\n').forEach((ln, i) => txt(c, ln, W / 2, 392 + i * 34, 19, '#b0507f', null, 0));
  if (ST.id >= 2) {
    c.fillStyle = 'rgba(255,255,255,.85)'; rr(c, 40, 472, 370, 74, 22); c.fill();
    for (let i = 0; i < 4; i++) { drawHand(c, i % 3, 105 + i * 80, 497, 17); if (i < 3) txt(c, '＞', 145 + i * 80, 498, 17, '#c98fb0', null, 0); }
    txt(c, 'かてる手の ゲートを くぐると ハートが 1.5ばい！', W / 2, 530, 13.5, '#b0507f', null, 0);
  }
  paw(c, W / 2, (ST.id >= 2 ? 600 : 548) - Math.abs(Math.sin(realT * 6)) * 22, 24, '#ff7fb0');
  loadBar(stageProgress(), ST.id >= 2 ? 634 : 590);
  c.globalAlpha = 1;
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
  let ts = 0; for (const k in save.st) ts += save.st[k].s || 0;
  if (ts > 0) txt(c, (save.dmax ? DIFFS[save.diff].name + '  ' : '') + '★ ' + ts + ' / ' + STAGES.length * 3 + '   ステージ' + Math.min(save.unlocked, STAGES.length) + 'まで かいほう', W / 2, 456, save.dmax ? 15 : 17, '#fff', '#b05ad6', 5);
  const L = levelOf(save.coins); if (L > 0) txt(c, 'わんこLv.' + L + '  スタート ' + (1 + L) + '匹', W / 2, 482, 16, '#fff', '#e0407f', 5);
  roundBtn(416, soundOn ? '♪' : '×');
}
function drawClear() {
  const t = clearT, a = clamp(t / 0.4, 0, 1);
  c.fillStyle = 'rgba(255,190,220,' + 0.5 * a + ')'; c.fillRect(0, 0, W, H);
  c.save(); c.translate(W / 2, 330); c.rotate(realT * 0.35); c.globalAlpha = 0.6 * a; c.drawImage(BURST, -470, -470, 940, 940); c.restore(); c.globalAlpha = 1;
  const up = easeOut(clamp((t - 0.3) / 0.5, 0, 1));
  const gl = ST.girls, pos = gl.length === 4 ? [[52, 176, 2], [138, 156, 0], [312, 156, 1], [398, 156, 3]] : [[56, 168, 0], [394, 168, 1], [146, 156, 2]];
  pos.map(q => [gl[q[2]].a + '_2', q[0], q[1]]).concat([[B.a + '_2', gl.length === 4 ? 225 : 276, 196]]).forEach((q, i) => {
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
  const rows = [['なかま', fmt(N) + ' 匹', '#ff7a1a', N], ['LOVE', Math.round(love / LOVE_TOTAL * 100) + ' %', '#ff4f93', love / LOVE_TOTAL * 100], ['さいだいコンボ', String(maxCombo), '#b05ad6', maxCombo], [DF.coin > 1 ? 'コイン ×' + DF.coin : 'コイン', '+' + fmt(coins), '#e09a12', coins], ['タイム', fmtT(clearSec), '#2f8fd0', clearSec]];
  rows.forEach((r, i) => {
    const f = clamp((t - 2 - i * 0.2) / 0.45, 0, 1); if (f <= 0) return;
    const y = -36 + i * 32, v = r[3] * easeOut(f);
    const val = i === 0 ? fmt(v) + ' 匹' : i === 1 ? Math.round(v) + ' %' : i === 3 ? '+' + fmt(v) : i === 4 ? fmtT(v) : String(Math.round(v));
    c.globalAlpha = Math.min(1, f * 3);
    txt(c, r[0], -152, y, 19, '#b06a8c', null, 0, 'left'); txt(c, f >= 1 ? r[1] : val, 152, y, 26 * (f < 1 ? 1 : 1 + Math.max(0, 0.25 - (t - 2.45 - i * 0.24)) * 1.2), r[2], null, 0, 'right');
    if (i === 4 && f >= 1) { const bt = save.r.tm[ST.id], s = timeNew === 2 ? 'ベストこうしん！' : timeNew === 1 && bt ? 'ベスト ' + fmtT(bt[0]) : 'さいしょの きろく'; c.fillStyle = timeNew === 2 ? '#ff7a1a' : '#8fb4d8'; c.font = '800 12px ' + F; const w = c.measureText(s).width + 16; rr(c, -88, y - 11, w, 22, 11); c.fill(); txt(c, s, -88 + w / 2, y + 1, 12, '#fff', null, 0); }
  });
  c.globalAlpha = 1;
  if (newRec && t > 3.1) { const q = easeBack(clamp((t - 3.1) / 0.3, 0, 1)); c.save(); c.translate(-104, -62); c.rotate(-0.1); c.scale(q, q); c.fillStyle = '#ffcf3e'; c.strokeStyle = '#fff'; c.lineWidth = 3; rr(c, -74, -12, 148, 24, 12); c.fill(); c.stroke(); txt(c, 'NEW RECORD!', 0, 1, 15, '#fff', '#d07a00', 4); c.restore(); }
  if (!hurtN && t > 2.8) { const q = easeBack(clamp((t - 2.8) / 0.3, 0, 1)); c.save(); c.translate(98, -62); c.rotate(0.08); c.scale(q, q); c.fillStyle = '#35b26a'; c.strokeStyle = '#fff'; c.lineWidth = 3; rr(c, -84, -12, 168, 24, 12); c.fill(); c.stroke(); txt(c, 'ノーミス！コイン×1.2', 0, 1, 13.5, '#fff', '#146a3c', 3.5); c.restore(); }
  if (t > 3.2) {                      // わんこレベル
    const L = levelOf(lvCoins), a0 = lvNeed(L), a1 = lvNeed(L + 1), fr = L >= 9 ? 1 : clamp((lvCoins - a0) / (a1 - a0), 0, 1);
    c.globalAlpha = clamp((t - 3.2) / 0.3, 0, 1);
    txt(c, 'わんこLv.' + L, -152, 127, 17, '#b05ad6', null, 0, 'left');
    c.fillStyle = '#f0dcea'; rr(c, -52, 118, 204, 18, 9); c.fill();
    if (fr > 0.01) { const gr = c.createLinearGradient(-52, 0, 152, 0); gr.addColorStop(0, '#ffe36e'); gr.addColorStop(1, '#ff9a1a'); c.fillStyle = gr; rr(c, -50, 120, Math.max(14, 200 * fr), 14, 7); c.fill(); }
    txt(c, L >= 9 ? 'MAX！スタート ' + (1 + L) + '匹' : 'あと ' + fmt(a1 - lvCoins) + ' コインで スタート +1匹', 152, 148, 11.5, '#b06a8c', null, 0, 'right');
    c.globalAlpha = 1;
  }
  if (t > 3.35) {                     // ボタン：もういっかい / つぎへ
    const nx = STAGES[stageIdx + 1], bs = 1 + Math.sin(realT * 5) * 0.04;
    c.fillStyle = '#fff'; c.strokeStyle = '#ff7fb0'; c.lineWidth = 4; rr(c, -170, 164, 150, 56, 28); c.fill(); c.stroke();
    txt(c, 'もういっかい', -95, 194, 20, '#e0407f', null, 0);
    c.save(); c.translate(84, 192); c.scale(bs, bs);
    const gr = c.createLinearGradient(0, -28, 0, 28); gr.addColorStop(0, '#ff8fc0'); gr.addColorStop(1, '#ff4f93');
    c.fillStyle = gr; c.strokeStyle = '#ffd0e2'; c.lineWidth = 4; rr(c, -88, -28, 176, 56, 28); c.fill(); c.stroke();
    txt(c, nx ? 'つぎへ ▶' : diffNew ? 'つぎのモードへ ▶' : 'ステージえらび', 0, 2, nx ? 25 : diffNew ? 18 : 20, '#fff', '#c93a78', 5); c.restore();
    if (nx) { c.fillStyle = 'rgba(255,255,255,.94)'; c.strokeStyle = '#d6a8e8'; c.lineWidth = 3; rr(c, -84, 240, 168, 36, 18); c.fill(); c.stroke(); txt(c, 'ステージえらび', 0, 259, 16, '#b05ad6', null, 0); }
  }
  if ((diffNew || allDone) && t > diffNewAt) {     // つぎの むずかしさ が ひらいた！（さいごのモードなら おいわい）
    const D = allDone ? { name: '', col: ['#ffe36e', '#ff9a1a', '#c96a00'] } : DIFFS[diffNew], q = easeBack(clamp((t - diffNewAt) / 0.35, 0, 1));
    c.save(); c.translate(0, 264); c.rotate(Math.sin(realT * 3) * 0.018); c.scale(q, q);
    const gr = c.createLinearGradient(-190, 0, 190, 0); gr.addColorStop(0, D.col[0]); gr.addColorStop(1, D.col[1]);
    c.fillStyle = 'rgba(120,40,90,.25)'; rr(c, -190, -21, 380, 52, 26); c.fill();
    c.fillStyle = gr; c.strokeStyle = '#fff'; c.lineWidth = 4; rr(c, -190, -26, 380, 52, 26); c.fill(); c.stroke();
    txt(c, allDone ? 'メロメロマスター！おめでとう！' : D.name + 'モード かいほう！', 0, 1, 22, '#fff', D.col[2], 5); c.restore();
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
let dragging = false, lastX = 0, dragId = null;
function pos(ev) { const r = cv.getBoundingClientRect(); return [(ev.clientX - r.left) * W / r.width, (ev.clientY - r.top) * H / r.height]; }
function setPause(p) { if (paused === p) return; paused = p; audioPause(p); }
function clearTap(x, y) {            // クリア画面のボタン
  if (clearT <= 3.35 || box) return;
  const nx = STAGES[stageIdx + 1];
  if (y > 510 && y < 578) { if (x > 50 && x < 210) start(); else if (x > 216 && x < 402) { if (nx) goStage(stageIdx + 1); else if (diffNew) toDiff(); else toSelect(); } }
  else if (nx && y > 588 && y < 632 && x > 130 && x < 320) toSelect();
}
cv.addEventListener('pointerdown', ev => {
  ev.preventDefault(); initAudio();
  if (state === 'boot' || state === 'load') return;
  const [x, y] = pos(ev), late = manual ? 0 : clamp((ev.timeStamp - last) / 1000, -0.02, 0.05);     // さいごに描いてから タップまでの ずれ
  if (just && state === 'play' && !paused) { justTap(late); return; }
  if (box && state === 'clear') { boxTap(x, y, late); return; }
  if (state === 'dress') { if (selT > 0.15) dressTap(x, y); return; }
  if (Math.hypot(x - 416, y - 31) < 24) { if (state === 'title' || state === 'select' || state === 'diff') toggleSound(); else if (state === 'play') setPause(!paused); return; }
  if (state !== 'title' && state !== 'select' && state !== 'diff' && Math.hypot(x - 366, y - 31) < 24) { toggleSound(); return; }
  if (paused) { setPause(false); if (x > 115 && x < 335 && y > 470 && y < 530) toSelect(); return; }
  if (state === 'title') { if (save.dmax > 0) toDiff(); else toSelect(); SYN.good(); return; }
  if (state === 'diff') { const i = Math.floor((y - 86) / 150); if (selT > 0.3 && i >= 0 && i < DIFFS.length && y - 86 - i * 150 < 146) pickDiff(i); return; }
  if (state === 'fail') { failTap(x, y); return; }
  if (rest) { restPick(cardAt(x, y)); return; }
  if (state === 'select') {
    if (y > 700 && x > 306) { toDress(); SYN.tick(4); return; }
    if (y < 66 && x < 132) { toDiff(); SYN.tick(4); return; }   // むずかしさを えらびなおす
    if (y < 66 && x < 380) { if (++secretTap >= 7) { secretTap = 0; unlockAll(); persist(); SYN.item(); } return; }   // ひみつ：見出しを7回タップで全ステージかいほう
    if (y >= 68 && y < 110) { setPage(x < W / 2 ? 0 : 1); return; }
    const j = Math.floor((y - 112) / 116), i = selPage * 5 + j;
    if (j >= 0 && j < 5 && i < STAGES.length && y - 112 - j * 116 < 112 && selT > 0.3) { if (i < save.unlocked) { SYN.good(); goStage(i); } else SYN.bad(); }
    return;
  }
  if (state === 'clear') { clearTap(x, y); return; }
  if (state === 'play') {               // うごかしている指とは べつの指でも おせる
    const put = pocket > 0 && Math.abs(x - POCKET_X) < 46 && y > POCKET_Y - 46 && y < POCKET_Y + 66 && pocketBank();
    if (!put) openTap(late);           // しまった あとも、そのまま スワイプで うごかせる
  }
  if (dragging && !ev.isPrimary) return;                       // 2本めの指では うごかさない
  dragging = true; dragId = ev.pointerId; lastX = x;
  try { cv.setPointerCapture(ev.pointerId); } catch (e) { }
});
cv.addEventListener('pointermove', ev => { if (!dragging || ev.pointerId !== dragId) return; const [x] = pos(ev); packTX += (x - lastX) * 1.2; lastX = x; });
const pointerUp = ev => { if (ev.pointerId === dragId) { dragging = false; dragId = null; } };
function setPage(p) { p = clamp(p, 0, PAGES - 1); if (p === selPage) return; selPage = p; selT = 0; SYN.tick(4); }
cv.addEventListener('pointerup', pointerUp); cv.addEventListener('pointercancel', pointerUp);
addEventListener('keydown', ev => {
  const go = ev.key === ' ' || ev.key === 'Enter';
  if (just && state === 'play' && go) { ev.preventDefault(); if (!ev.repeat) justTap(manual ? 0 : clamp((ev.timeStamp - last) / 1000, -0.02, 0.05)); return; }
  if (rest && state === 'play' && ev.key !== 'Escape') {        // 3たく：1〜3 か、やじるし＋Enter
    if (ev.key >= '1' && ev.key <= '3') restPick(+ev.key - 1);
    else if (ev.key === 'ArrowUp' || ev.key === 'ArrowLeft') rest.cur = (Math.max(rest.cur, 0) + 2) % 3;
    else if (ev.key === 'ArrowDown' || ev.key === 'ArrowRight') rest.cur = (rest.cur + 1) % 3;
    else if (go) { ev.preventDefault(); restPick(Math.max(0, rest.cur)); }
    return;
  }
  if (box && state === 'clear' && (go || ev.key === 'c')) { ev.preventDefault(); if (!ev.repeat) { const pot = box.ph === 'pot'; boxTap(pot ? (ev.key === 'c' ? 320 : 130) : 225, pot ? 590 : 400, manual ? 0 : clamp((ev.timeStamp - last) / 1000, -0.02, 0.05)); } return; }
  if (state === 'dress') { if (ev.key === 'Escape') toSelect(); return; }
  if (ev.key === 'ArrowLeft' || ev.key === 'a') { keys.l = true; if (state === 'select') setPage(selPage - 1); }
  else if (ev.key === 'ArrowRight' || ev.key === 'd') { keys.r = true; if (state === 'select') setPage(selPage + 1); }
  else if (state === 'play' && !paused && !ev.repeat && (ev.key === 'ArrowUp' || ev.key === 'w')) { ev.preventDefault(); openTap(manual ? 0 : clamp((ev.timeStamp - last) / 1000, -0.02, 0.05)); }        // スキの タイミング技
  else if (state === 'play' && (ev.key === 'ArrowDown' || ev.key === 's')) { ev.preventDefault(); if (!ev.repeat) pocketBank(); }                                             // ポケットの おたからを しまう
  else if (ev.key === ' ' || ev.key === 'Enter') {
    initAudio(); ev.preventDefault();
    if (state === 'title') { if (save.dmax > 0) toDiff(); else toSelect(); }
    else if (state === 'diff') toSelect();
    else if (state === 'fail' && failT > 0.3) start(true);
    else if (state === 'select') goStage(Math.min(save.unlocked, STAGES.length) - 1);
    else if (state === 'clear' && clearT > 3.35) { if (STAGES[stageIdx + 1]) goStage(stageIdx + 1); else if (diffNew) toDiff(); else toSelect(); }
    else if (state === 'play') setPause(!paused);
  }
  else if (state === 'select' && /^[0-9]$/.test(ev.key)) { const i = ev.key === '0' ? 9 : +ev.key - 1; if (i < STAGES.length && i < save.unlocked) { initAudio(); goStage(i); } }
  else if (state === 'diff' && ev.key >= '1' && ev.key <= '4') pickDiff(+ev.key - 1);
  else if (ev.key === 'r' && ((state === 'clear' && clearT > 3.35) || (state === 'fail' && failT > 0.3))) start(state === 'fail');
  else if (ev.key === 'Escape' && (state === 'play' || state === 'clear' || state === 'fail')) { setPause(false); toSelect(); }
  else if (ev.key === 'Escape' && state === 'select') toDiff();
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
  get s() { return { state, stage: ST.id, unlocked: save.unlocked, N, dist, love, total: LOVE_TOTAL, stars, rank, packX, packR, combo, maxCombo, coins, fever, feverT, Q, windDir, beams, gacha: !!gacha, cutin: !!cutin, boss: boss && { arrived: boss.arrived, love: boss.love, hp: boss.hp, x: boss.x }, ents, bossD: BOSS_D, hand, rest, useG, fork, cast, openT, nar, just, box, warp, cp, sk, mixOn, failPct, sameN, comboT, onIce, selPage, diff: save.diff, dmax: save.dmax, failWhy, tl: boss ? boss.tl : 0, tl0: boss ? boss.tl0 : 0, pocket, pocketN, tapR, burrow, runT, spdK, calmOn, inv, LV }; },
  steer(x) { packTX = x; }, step(dt) { update(dt); }, draw,
  lock() { lockQ = true; Q = 1; }, manual(v) { manual = v; }, art() { return Object.keys(ART).length; }, snd() { return Object.keys(SND).length; },
  go(i) { goStage(i); }, page(p) { setPage(p); }, setDiff(i) { save.dmax = Math.max(save.dmax, i); save.diff = i; DF = DIFFS[i]; }, failTap, toDiff, select() { toSelect(); }, progress: () => stageProgress(), clearTap, save, restPick, justTap, boxTap, openTap, pocketBank, dress() { toDress(); }, dressTap,
};
