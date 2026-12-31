'use strict';
// ───────────── あそびのルール（どのステージでも同じように はたらく） ─────────────
let LV = null, BOSS_D = 0;                              // くみたてた道 / ボスの場所
let hand = -1, handPulse = 0;                           // 群れの「じゃんけんの手」（-1＝まだない）
let sameN = 0, comboMax = 3.9, hurtN = 0;               // 同じことが つづいた回数 / コンボの持ち時間 / ダメージを受けた回数
let shieldOn = false, shieldN = 0, shareAcc = 0, shotN = 0, famN = 0;
let rest = null, useG = null, useT = 0, fork = null, bL = -ROAD, bR = ROAD;
let cast = null, openD = 0, openT = 0, openN = 0, nar = null, just = null, justRes = 0;
let cp = null, cpI = 0, failN = 0, failBank = 0, bank0 = 0, failPct = 0, failBest = 0, failNew = false;
let gho = null, ghoRec = [], ghoB = [], ghI = 0, warp = null, pawN = 0, helpAt = 0, cntTick = 0;
let boxDone = false, toolNew = false, runT = 0, clearSec = 0, timeNew = 0;            // runT：走っている時間（ひとやすみ中は 止まる）
let pocket = 0, pocketN = 0, pocketP = 0, pocketShake = 0, pocketEnd = 0;             // ポケット：まだ もらっていない おたから / しまってからの せいこう回数
let burrow = null, tapR = null, spdK = 1, calmK = 0, calmOn = false;                  // もぐりちゅう / スキの タイミングの輪 / 進むはやさの ばいりつ / おさんぽ（0〜1）

const wallet = () => Math.max(0, save.coins - save.x.sp);
const dps = () => N * DPS_PER_DOG;
const feverSec = () => FEVER_SEC + (has('long') ? 3 : 0);
const mighty = () => inv > 0 || feverT > 0;             // フィーバーと こいぬの間は だれにも とめられない
// 進むはやさ：キケンな道は 1.4ばい、フィーバーと こいぬは 1.25ばい、土の中は 2.4ばい
const runV = () => (mighty() ? 1.25 : 1) * (fork && fork.risk ? 1.4 : 1) * (burrow ? 2.4 : 1);
const meltRate = () => Math.pow(2, Math.min(combo, 18) / 24) * 0.92;                  // コンボが つづくほど メロメロの音が 高くなる
// いまの道のりで「このくらい いてほしい」なかまの数（くぐってきた ゲートの分だけ ふえていく。level.js）
function expNow() { const a = LV.steps; let e = a[0].e; for (const q of a) { if (q.d > dist) break; e = q.e; } return e; }

// ───── コインとコンボ ─────
const coinMul = () => (1 + Math.min(7, Math.floor(combo / 5))) * (feverT > 0 ? 2 : 1) * (has('magnet') ? (liked('magnet') ? 2 : 1.5) : 1);
function gain(v, sx, sy, n) { v = Math.round(v * coinMul()); coins += v; coinsTo(sx, sy, n || 3, v); return v; }
// メロメロだけを つづけると 持ち時間が短くなる。ゲート・アイテム・よける など、ちがうことを混ぜると もどる
function comboTime(kind) { sameN = kind === 'melt' ? sameN + 1 : 0; if (sameN === 6) tip('mix', 'コインや ゲートを まぜると コンボが つづく！', '#b05ad6'); comboT = comboMax = clamp(4 - 0.13 * sameN, 2.2, 3.9); }
function comboKeep() { if (combo > 0) { sameN = Math.max(0, sameN - 2); comboT = Math.max(comboT, Math.min(comboMax, 2.6)); } }
function comboHurt() { hurtN++; pocketDrop(); if (combo >= 4) { proj(packX, 0); pop('コンボが はんぶんに…', px, py - 128, '#7c6a9c', 17); } combo = Math.floor(combo / 2); sameN = 0; if (!combo) comboT = 0; }

// ───── ポケット：せいこうするたびに ふえる おたから。しまうまでは もらえず、ぶつかると ぜんぶ おとす ─────
// ふえかたは だんだん 大きくなる（1こめ +4、2こめ +8、3こめ +12 …）。いつ しまうかは 自分できめる。勝手には しまわない
const POCKET_STEP = 4, POCKET_X = W - 50, POCKET_Y = 452;
function pocketAdd() {
  pocketN++; pocket += POCKET_STEP * pocketN; pocketP = 1;
  if (pocketN === 6) tip('pocket', 'うまくいくほど ポケットの おたからが ふえる！', '#e0861a');
  if (pocketN === 16) tip('pocket2', 'ぶつかると おとすよ。ふくろを タップで しまう！', '#e0406a');
}
const canBank = () => state === 'play' && pocket > 0 && !rest && !warp && !just && !paused;
function pocketBank() {
  if (!canBank()) return false;
  const v = pocket; pocket = pocketN = 0; pocketP = 0; coins += v; coinsTo(POCKET_X, POCKET_Y, 8 + v / 150, v); pop('しまった！ +' + fmt(v), W - 100, POCKET_Y - 58, '#35a066', v > 2000 ? 27 : 22, 1.2);
  ring(POCKET_X, POCKET_Y, '#fff3a0', 90, 0.4, 6); burst(POCKET_X, POCKET_Y, 10, [SPARK_Y, SPARK_W], 240, { size: 16, add: true }); if (!sfx('s_coin', 0.6, 0.9)) SYN.coin(); SYN.item(); return true;
}
function pocketDrop() {
  if (!pocket) return; const v = pocket; pocket = pocketN = 0; pocketShake = 1; if (v < 40) return;
  pop('おたから ' + fmt(v) + ' おとした…', W - 110, POCKET_Y - 58, '#7c6a9c', v > 1500 ? 22 : 18, 1.5); burst(POCKET_X, POCKET_Y, Math.min(16, 4 + v / 120), COIN, 330, { size: 20, up: 160, g: 900, life: 1 }); tone(520, 0.12, 'triangle', 0.08, 300); tone(390, 0.2, 'triangle', 0.08, 180, 0.1);
}

// ───── ハートの ききめ ─────
function handMul(e, win) {
  if (e.hd == null || e.hd < 0 || (hand < 0 && !win)) return 1;
  if (win || handWin(hand, e.hd)) return has('janken') ? (liked('janken') ? 2.5 : 2) : 1.5;
  return hand === e.hd ? (has('janken') ? 1.3 : 1) : DF.lose;
}
function hurt(e, dmg, win) {
  let m = handMul(e, win) * superK(); if (has('rhythm')) m *= 1 + Math.min(liked('rhythm') ? 1 : 0.5, combo * 0.02);
  if (e.boss) { if (openT > 0) m *= 1.5; if (has('pierce')) m *= 1.2; if (has('bounce')) m *= 1.2; }
  if (m >= 1.4) e.crit = true;
  addLove(e, dmg * m);
}
function addLove(e, v) {
  if (e.melted || (e.boss && (just || !e.arrived))) return;
  e.love += v; e.hit = 1; e.dmgAcc += v;
  if (e.boss) while (bossChunk < 9 && e.love >= e.hp * (bossChunk + 1) / 10) { bossChunk++; bossChunkFX(e); }
  if (e.love >= e.hp) { if (e.boss) startJust(); else melt(e); }
}
const inWave = e => e.k === 'en' && !e.melted && (!e.boss || e.arrived);
function boomAt(x, d, amt, rx, rz, col) {               // はじけて まわりの子みんなに とどく
  proj(x, Math.max(0, d - dist)); const sx = px, sy = py - 70 * ps, s = ps;
  ring(sx, sy, '#fff', rx * s * 1.15, 0.4, 7, 0.6); ring(sx, sy, col || '#ffb02e', rx * s * 0.8, 0.5, 5, 0.6); glow(sx, sy, rx * 2 * s, GLOW_G, 0.3);
  burst(sx, sy, 10, [HEART_PINK, HEART_GOLD, SPARK_Y], 330 * s + 120, { size: 14 + 14 * s });
  for (const e of ents.slice()) {
    if (Math.abs(e.d - d) >= rz + (e.k === 'wave' ? 90 : 0) || e.done) continue;
    if (e.k === 'wave') { if (!e.gw) { e.gw = WAVE_GAP + 34; if (e.z < 1500) tip('el_boom', 'どっかんで なみの すきまが ひろがった！', '#e07a00'); } continue; }
    if (Math.abs(e.x - x) >= rx + (e.boss ? 60 : 0)) continue;
    if (inWave(e)) hurt(e, amt); else if (e.k === 'proj' && e.z > 0) { popProj(e); tip('el_boom2', 'どっかんで あぶないものも こわれる！', '#e07a00'); } else if (e.k === 'car' && e.on) flyCar(e); else if (e.k === 'coin') e.pull = true;
  }
}
function onMelt(e) {                                    // メロメロに した時の スキルの はたらき
  const x = e.x, d = e.d, hp = e.hp;
  after(0.08, () => { if (state !== 'play') return; for (const o of ents) if (o !== e && inWave(o) && !o.boss && Math.abs(o.x - x) < 115 && Math.abs(o.d - d) < 200) { addLove(o, o.hp * 0.1); proj(o.x, o.z); burst(px, py - 90 * ps, 2, HEART_PINK, 90, { size: 10 + 8 * ps }); } });   // となりの子も ちょっと ドキドキ
  if (has('boom')) after(0.12, () => { if (state === 'play') { const k = (mixed('れんさどっかん') ? 1.5 : 1) * (liked('boom') ? 1.3 : 1); boomAt(x, d, hp * 0.32, 150 * k, 330 * k); } });
  if (has('share')) { shareAcc += Math.max(0.5, N * 0.012) * (mixed('メロメロパーティー') ? 2 : 1) * (liked('share') ? 1.6 : 1); const n = Math.floor(shareAcc); if (n) { shareAcc -= n; setCount(N + n); } }
  if (mixed('くろまめファミリー') && ++famN % 12 === 0) { blacks++; setCount(N + 1); proj(packX, 0); pop('黒豆柴が くわわった！', px, py - 110, '#6a45c0', 20, 1.2); }
  if (has('long') && feverT > 0) feverT += 0.15;
  shieldTick(1);
}
function shieldTick(n) { if (!has('guard') || shieldOn) return; shieldN += n; if (shieldN >= 10) { shieldOn = true; shieldN = 0; proj(packX, 0); pop('リボン ふっかつ！', px, py - 110, '#6a4ad0', 20); SYN.item(); } }
function blockHit() {
  shieldOn = false; shieldN = 0; proj(packX, 0); pop('リボンで セーフ！', px, py - 110, '#6a4ad0', 24, 1.2); ring(px, py - 30, '#c9b6ff', 190, 0.45, 8, 0.6); sfx('s_sparkle', 0.8); SYN.item();
  if (mixed('おかえしリボン')) boomAt(packX, dist + (boss && boss.arrived ? BOSS_Z - 60 : 330), dps() * 1.6, 320, 420, '#a78bfa');
}

// ───── ハートを うつ・とばす ─────
function fireHearts(wdt) {
  const fv = feverT > 0, rate = Math.min(3 + N * 0.7, 40) * (fv ? 1.5 : 1), dmg = dps() * (fv ? 2 : 1) / rate, fan = has('fan'), thin = rate > 24 ? 2 : 1;
  const hm = blacks > 0 ? Math.min(0.7, 0.15 + 0.25 * blacks) : 0, nBig = has('big') ? (mixed('ハートロケット') ? 5 : 8) : 0, b = has('bounce') ? (mixed('ピンボール') ? 3 : 1) : 0, p = has('pierce');
  emitAcc += rate * wdt;
  while (emitAcc >= 1) {
    emitAcc -= 1; shotN++;
    const i = (Math.random() * shown) | 0, crit = !fv && Math.random() < 0.08, x = dogX[i], z = slots[i].z + 30, hue = (Math.random() * 6) | 0, ph = rnd(0, TAU);
    const h = { x, z, vx: rnd(-25, 25), dmg: dmg * (crit ? 2 : 1), homing: Math.random() < hm, crit: crit || fv, hue, ph, b, p, big: false, ht: null, bt: null, win: false };
    if (nBig && shotN % nBig === 0) { h.big = h.p = true; h.dmg *= liked('big') ? 5 : 3.4; h.homing = mixed('くろまめキャノン'); h.b = 0; }
    hearts.push(h);
    if (fan && shotN % thin === 0) for (let s = -1; s <= 1; s += 2) hearts.push({ x, z, vx: s * rnd(190, 260), dmg: dmg * 0.35 * thin, homing: false, crit: fv, hue, ph, b, p, big: false, ht: null, bt: null, win: mixed('みんなでじゃんけん'), side: true });
    SYN.pew();
  }
}
function coinShot(sx) {                                 // コインショット：ひろったコインが ついびハートに
  const k = mixed('おさいふバズーカ') ? 2 : 1, n = liked('shot') ? 7 : 4; for (let i = 0; i < n; i++) hearts.push({ x: sx + (i - (n - 1) / 2) * 16, z: 40, vx: 0, dmg: dps() * 0.12 * k, homing: true, crit: false, hue: i, ph: 0, b: 0, p: false, big: false, ht: null, bt: null, win: false });
}
function moveHearts(wdt) {
  const tg = [], pr = [];
  for (const e of ents) { if (inWave(e)) { if (e.z < 1250) tg.push(e); } else if (e.k === 'proj' && !e.done && e.php > 0 && e.z > 20 && e.z < HEART_RANGE) pr.push(e); }
  for (let i = hearts.length - 1; i >= 0; i--) {
    const h = hearts[i]; if (!h) continue;
    const pz = h.z; let dead = false;
    if (h.bt) {                                         // はねて ちかくの子へ
      const e = h.bt, dx = e.x - h.x, dz = e.z - h.z, l = Math.hypot(dx, dz), st = 900 * wdt;
      if (e.melted) dead = true; else if (l <= st + 26) { hitBy(h, e); h.b--; dead = !bounce(h, e, tg); } else { h.x += dx / l * st; h.z += dz / l * st; }
    } else {
      h.z += HEART_SPEED * (h.big ? 0.85 : 1) * wdt;
      if (h.homing) {
        let best = null, bd = 1e9;
        for (const e of tg) if (!e.melted && e.z > h.z && e.z < 1150) { const d = (e.z - h.z) + Math.abs(e.x - h.x) * 1.5; if (d < bd) { bd = d; best = e; } }
        if (best) h.vx = clamp((best.x - h.x) * 7, -700, 700);
      }
      h.x += (h.vx + windDir * 45) * wdt;
      dead = h.z > HEART_RANGE || h.x < -ROAD - 60 || h.x > ROAD + 60;
      if (!dead) for (const e of tg) {
        if (e.melted || (h.ht && h.ht.includes(e))) continue;
        if (pz <= e.z + 25 && h.z >= e.z - 25 && Math.abs(h.x - e.x) < e.r + (h.big ? 34 : 0)) {
          hitBy(h, e);
          if (h.p) { (h.ht || (h.ht = [])).push(e); h.dmg *= h.big ? 0.9 : 0.75; } else dead = !(h.b > 0 && bounce(h, e, tg));
          break;
        }
      }
      if (!dead && !h.bt) for (const e of pr) {         // とんでくるものも、ハートを あてつづければ こわせる
        if (e.done || (h.ht && h.ht.includes(e))) continue;
        if (pz <= e.z + 22 && h.z >= e.z - 22 && Math.abs(h.x - e.x) < (e.r || 34) * 0.85 + (h.big ? 34 : 0)) {
          e.php -= h.dmg * (h.big ? 1.6 : 1); e.hit = 1; if (h.p) (h.ht || (h.ht = [])).push(e); else dead = true;
          if (e.php <= 0) popProj(e); break;
        }
      }
    }
    if (dead && i < hearts.length) { hearts[i] = hearts[hearts.length - 1]; hearts.pop(); }
  }
}
function hitBy(h, e) {
  if (Math.random() < 0.45 * Q || h.big) { proj(h.x, e.z); addPart({ k: 'img', spr: h.crit || h.big ? SPARK_Y : shotSpr || HEART_PINK, x: px, y: py - rnd(40, 120) * ps * (e.boss ? 2 : 1), vx: rnd(-70, 70), vy: rnd(-150, -60), g: 0, drag: 0, life: 0.45, max: 0.45, size: (h.crit ? 20 : h.big ? 40 : 13) * ps + 5, rot: 0, vr: 0, add: !!(h.crit || h.big), grow: 0 }); }
  if (h.crit) e.crit = true;
  hurt(e, h.dmg, h.win);
}
function bounce(h, from, tg) {                          // つぎの子を さがす。いなければ おわり
  if (h.b <= 0) return false;
  let best = null, bd = 270; for (const e of tg) if (e !== from && !e.melted && !e.boss) { const d = Math.hypot(e.x - from.x, e.z - from.z); if (d < bd) { bd = d; best = e; } }
  if (!best) return false; h.bt = best; h.dmg *= 0.6; h.z = from.z; return true;
}
// とんでくるものの じょうぶさ：ふつうに うつだけでは まにあわず、フィーバーや でっかいハートなら こわせるくらい
const projHp = k => dps() * k * clamp(45 / Math.max(20, packR), 0.3, 1) * (1 + save.diff * 0.15);
function popProj(e) {
  if (e.done) return; e.done = true; proj(e.x, e.z); const sx = px, sy = py - 40 * ps;
  ring(sx, sy, '#fff', 90 * ps + 40, 0.35, 5); burst(sx, sy, 10, [SPARK_W, SPARK_Y, PUFF], 260, { size: 20 * ps + 8 });
  pop('パチン！', sx, sy - 50 * ps, '#ff7a1a', 14 + 9 * ps, 0.7); gain(e.haz ? 25 : 15, sx, sy, 4); addCombo('pop'); addFever(0.045); if (!sfx('s_pop', 0.6)) SYN.melt();
}
// ギリギリで よけた
function nearMiss() {
  proj(packX, 0); const sx = px, sy = py; addCombo('dodge'); gain(10, sx, sy - 60, 2); addFever(0.06);
  pop('ギリギリ！', sx, sy - 128, '#2a9fd0', 23, 0.9); ring(sx, sy - 20, '#aef4ff', 150, 0.35, 5, 0.5); tone(1175, 0.08, 'triangle', 0.1, 1760); tone(1760, 0.12, 'triangle', 0.08, 0, 0.07);
  if (!has('turn')) return;
  const wide = mixed('ひらりカウンター'), near = ents.filter(e => inWave(e) && e.z > 0 && e.z < 1000).sort((a, b) => a.z - b.z).slice(0, wide ? 4 : 2);
  near.forEach((e, i) => after(0.05 + i * 0.07, () => { if (state === 'play' && inWave(e)) boomAt(e.x, e.d, dps() * (wide ? 1.3 : 0.8) * (liked('turn') ? 1.6 : 1), 90, 120, '#8a6ae8'); }));
}
const nearGap = () => mixed('ひらりカウンター') ? 64 : 38;

// ───── 道のものに さわった時 ─────
function takeCoin(e) {
  e.done = true; proj(e.x, e.z); const sx = px, sy = py - 40 * ps;
  gain(e.big ? 120 : 10, sx, sy, e.big ? 6 : 1); addFever(e.big ? 0.03 : 0.012);
  burst(sx, sy, e.big ? 9 : 3, [SPARK_Y, SPARK_W], e.big ? 270 : 150, { size: e.big ? 18 : 12, add: true });
  if (e.big) { ring(sx, sy, '#ffe36e', 110, 0.35, 5); if (!sfx('s_coin', 0.5, 1.25, 0.03)) SYN.coin(); } else SYN.tick(8);
  if (mixed('コインラッシュ')) addCombo('coin'); else comboKeep();
  if (has('shot')) coinShot(e.x);
}
function capsuleN(e) { const ex = expNow(); return e.it === 'help' ? Math.max(3, Math.round((ex * 0.6 - N) * 0.6)) : Math.max(1, Math.round(Math.max(3, N * 0.12 + ex * 0.06) * (e.q || 1))); }
// おくれているほど いいものに なる（おいつくと ただの カプセルに もどる）：1 なかま / 2 ＋まもりのリボン / 3 ＋こいぬパワー
const helpTier = () => { const r = N / expNow(); return r < 0.15 ? 3 : r < 0.3 ? 2 : 1; };
function takeCapsule(e) {
  const n = capsuleN(e), old = N, tier = e.it === 'help' ? helpTier() : 0; proj(packX, 0); setCount(N + n);
  if (tier >= 2) shieldOn = true;
  if (tier === 3) { inv = Math.max(inv, 6); pupOut = 0; }
  confetti(px, py - 90, 34, 460);
  slam((e.it === 'help' ? 'おたすけ ' : 'なかま ') + '+' + n + '！', { size: 44, y: 262, dur: tier >= 2 ? 1.6 : 1, colA: '#ffffff', colB: e.it === 'help' ? '#b6f0cc' : '#ffd9a0', stroke: e.it === 'help' ? '#1f8a5a' : '#c0501a', sub: tier === 3 ? 'リボンと こいぬも きてくれた！' : tier === 2 ? 'まもりの リボンつき！' : old + ' → ' + N + '匹', shake: 0.14 });
  if (!sfx('s_puppies', 0.7)) SYN.good(); checkMiles(old);
}
// なかまが すくない時だけ、つぎの相手に おいつける ぶんの 手だすけが来る
function helpTick() {
  if (boss || rest || dist < helpAt || dist < 2600) return;
  if (N >= expNow() * 0.5) { helpAt = dist + 300; return; }
  const d = freeSpot(dist + 1300, dist + 2300, 90, 330, 220); if (!d) { helpAt = dist + 200; return; }
  helpAt = d + 2600; ents.push({ k: 'item', it: 'help', d, x: pick([-85, 0, 85]), done: false, z: 9999 });
}
// もぐれる土：群れの手前にある。スコップが あれば 地面の下を すばやく すすみ、あぶないものは 当たらない。上にいる子は びっくりして メロメロに
function dive(e) {
  let to = e.d + 470; for (const g of ents) if (g.k === 'gate' && !g.done && g.d > dist && g.d - 170 < to) to = Math.max(dist + 160, g.d - 170);
  e.dug = true; burrow = { to, t: 0 }; hearts.length = 0; addCombo('item'); proj(e.x, e.z); burst(px, py - 20, 18, [PUFF, SPARK_Y], 340, { size: 26 }); shakeIt(0.2); if (!sfx('bark', 0.6, 0.85)) SYN.bark(); tone(220, 0.3, 'triangle', 0.1, 90);
  tip('dive', 'もぐって ダッシュ！ 土の中は あんぜん', '#a8672f');
}
function surface() {
  burrow = null; for (let i = 0; i < shown; i++) born[i] = T + (i % 12) * 0.008; proj(packX, 0); burst(px, py - 20, 26, [PUFF, PUFF, SPARK_Y], 430, { size: 30 }); pop('とびだせ！', px, py - 130, '#e07a00', 27, 0.9); if (!sfx('s_pop', 0.8, 0.8)) SYN.good(); punch(0.05);
  boomAt(packX, dist + 200, dps() * 0.9, 270, 420, '#ffb02e');
}
function digMound(e) {
  if (e.dash && save.x.tool) { e.done = true; dive(e); return; }
  e.done = true; proj(e.x, e.z); const sx = px, sy = py - 30;
  if (!save.x.tool) { pop('かたくて ほれない…', sx, sy - 70, '#a8672f', 21, 1.2); pop('スコップが あれば いいのに', W / 2, 330, '#a8672f', 19, 1.8); SYN.tick(0); return; }
  const first = !save.x.dug.includes(ST.id); e.dug = true;
  burst(sx, sy, 24, [PUFF, SPARK_Y], 380, { size: 26 }); shakeIt(0.25); if (!sfx('bark', 0.6)) SYN.bark(); sfx('s_sparkle', 0.8); addCombo('item');
  const w = first ? giveWear() : null; if (first) save.x.dug.push(ST.id);
  if (w) { slam('おたから はっけん！', { rainbow: true, size: 40, dur: 1.7, sub: 'きせかえ「' + w.n + '」', shake: 0.3 }); const s = w.s; addPart({ k: 'img', spr: s, x: sx, y: sy - 40, vx: 0, vy: -90, g: 0, drag: 0.6, life: 1.7, max: 1.7, size: 110, rot: 0, vr: 0, add: false, grow: 0 }); confetti(sx, sy, 60, 520); sfx('s_jackpot', 0.7); persist(); }
  else { const v = gain(first ? 1500 : 150, sx, sy, 14); pop('コイン ざくざく！ +' + v, W / 2, 330, '#e09a12', 24, 1.4); persist(); }
}
// かくしちかみち：にくきゅうの あとを 3つとも ふむと、つぎの相手を とびこして すすめる
function stepPaw(e, ok) {
  e.done = true; if (!ok) { pawN = -9; return; } e.hit = true; if (e.i === 0) pawN = 0; if (pawN !== e.i) return;
  pawN++; comboKeep(); proj(e.x, e.z); tone(660 * Math.pow(1.26, e.i), 0.22, 'triangle', 0.13); ring(px, py, '#ffe36e', 110, 0.5, 6, 0.45); burst(px, py - 10, 8, [SPARK_Y], 200, { size: 18, add: true }); pop(['くんくん…？', 'くんくん！', 'ワンワン！！'][e.i], px, py - 110, '#ff7a1a', 20 + e.i * 5, 1);
  if (pawN === 3) { warp = { t: -0.25, done: false }; if (!sfx('bark', 0.8)) SYN.bark(); }
}
function warpTick(dt) {
  warp.t += dt; if (!warp.done && warp.t >= 0.6) { warp.done = true; doWarp(); }
  if (warp.t > 1.3) { warp = null; }
}
const gateVal = (o, n) => o.op === '+' ? n + o.v : o.op === '×' ? n * o.v : o.op === '−' ? Math.max(1, n - o.v) : o.op === '÷' ? Math.ceil(n / o.v) : n * 2;
function doWarp() {                                     // とびこした ゲートは いいほう、アイテムも ぜんぶ もらえる
  const S = LV.sec, old = N; let n = N, got = 500;
  for (let i = ents.length - 1; i >= 0; i--) {
    const e = ents[i]; if (e.d >= S.to + 30 || e.boss) continue;
    if (e.k === 'gate' && !e.done && !e.use) n = Math.max(gateVal(e.L, n), gateVal(e.R, n));
    else if (e.k === 'gate' && e.use) useG = null;
    else if (e.k === 'item' && !e.done) { if (e.it === 'black') { blacks++; n++; } else if (e.it === 'bone') addFever(BONE); else if (e.it === 'candy') n = Math.ceil(n * 1.03); else if (!e.rk) n = Math.ceil(n * 1.1); }
    else if (e.k === 'coin' && !e.done && !e.rk) got += 10;
    else if (e.k === 'en' && !e.melted) LOVE_TOTAL--;
    ents.splice(i, 1);
  }
  hearts.length = 0; dist = Math.max(dist, S.to); while (cpI < LV.waves.length && LV.waves[cpI].d1 < dist) cpI++;
  for (const w of winds) if (w.d1 < dist) w.on = w.pre = true;
  setCount(n); coins += got; coinsTo(W / 2, 420, 18, got); const first = !save.x.sec.includes(ST.id); if (first) { save.x.sec.push(ST.id); persist(); }
  after(0.75, () => { slam('ひみつの ちかみち！', { rainbow: true, size: 40, dur: 1.6, sub: old + ' → ' + N + '匹   コイン +' + fmt(got), shake: 0.3 }); confetti(W / 2, 320, 70, 540); sfx('s_jackpot', 0.7); checkMiles(old); });
}

// ───── フィーバーゲージの つかいみち（まんたんで ゲートが出る） ─────
function freeSpot(from, to, enGap, gateGap, itemGap) {                    // ほかのものと かさならない 場所をさがす
  if (from < 0) return 0; to = Math.min(to, BOSS_D - BOSS_Z - 260);
  for (let d = from; d < to; d += 50) {
    let ok = true;
    for (const e of ents) {
      if (e.boss) continue; const g = e.d - d;
      if (e.k === 'gate' ? !e.done && Math.abs(g) < (gateGap || 340) : e.k === 'fork' ? d > e.d - 280 && d < e.d + e.len + 180 : e.k === 'rest' ? Math.abs(g) < 300 : e.k === 'wave' ? Math.abs(g) < 260 : e.k === 'paw' ? Math.abs(g) < 170 : e.k === 'en' ? !e.melted && Math.abs(g) < (enGap || 110) : e.k === 'item' || e.k === 'mound' ? Math.abs(g) < (itemGap || 130) : false) { ok = false; break; }
    }
    if (ok) return d;
  }
  return 0;
}
const useN = () => Math.max(3, Math.round(N * 0.25 + expNow() * 0.1));
function useTick(wdt) {
  if (fever < 1 || feverT > 0 || useG || rest || just) return;
  useT -= wdt; if (useT > 0) return; useT = 0.4;
  let d = 0; const fight = boss && boss.arrived;
  if (fight) { if (bossGateT > 1.2 && !ents.some(e => e.k === 'gate' && !e.done)) { d = dist + BOSS_Z - 40; bossGateT = Math.max(bossGateT, 3.2); } }
  else d = freeSpot(dist + 760, dist + 2700, 110, 480, 220) || freeSpot(dist + 760, dist + 3000);
  if (!d) return;
  useG = { k: 'gate', use: true, d, L: { s: 'フィーバー', use: 'fever', good: true, hd: -1 }, R: { s: '', use: 'add', good: true, hd: -1 }, done: false, dt: 0, z: 9999 }; ents.push(useG);
}
function applyUse(o) {
  useG = null; proj(packX, 0); const sx = px, sy = py, old = N; addCombo('gate');
  if (o.use === 'fever') { fever = 0; if (feverT > 0) feverT += feverSec(); else startFever(); return; }
  const n = o.n || useN(); fever = 0; setCount(N + n); confetti(sx, sy - 90, 60, 500, ['#7be0a0', '#ffffff', '#ffd24d', '#a8f0c4']); ring(sx, sy - 10, '#fff', 220, 0.5, 8, 0.45); glow(sx, sy - 30, 260, GLOW_G, 0.4); flashIt('#c8ffd8', 0.35); punch(0.06);
  if (!sfx('s_puppies', 0.8)) SYN.good(); if (!checkMiles(old)) slam('なかま +' + n + '！', { size: 50, y: 262, dur: 1, colA: '#ffffff', colB: '#a8f0c4', stroke: '#1f8a5a', sub: old + ' → ' + N + '匹', shake: 0.2 });
}

// ───── ひとやすみ（3つから1つ） ─────
function openRest(last) { rest = { ph: 0, t: 0, t0: 0, st: 0, sel: -1, cur: -1, cards: offerSkills(), own: Object.assign({}, sk), last }; dragging = false; [659, 784, 988].forEach((f, i) => tone(f, 0.3, 'sine', 0.07, 0, i * 0.11)); }
function restTick(dt) {                                 // かえり値は まわりの時間の はやさ
  const q = rest; q.t += dt; if (q.ph > 0) q.t0 += dt;
  if (q.ph === 0) { if (q.t >= 0.45) { q.ph = 1; q.t = 0; return 0; } return 1 - q.t / 0.45; }
  if (q.ph === 1) { if (q.sel >= 0 && q.t0 - q.st > 0.5) { q.ph = 2; q.t = 0; } return 0; }
  if (q.t >= 0.3) { rest = null; if (q.last) saveCp(true); return 1; } return q.t / 0.3;
}
function restPick(i) {
  const q = rest; if (!q || q.ph !== 1 || q.sel >= 0 || q.t0 < 0.3 || i < 0 || i >= q.cards.length) return;
  q.sel = i; q.st = q.t0; save.x.n++; const k = q.cards[i], lk0 = Object.keys(sk).filter(liked), mx0 = Object.keys(mixOn).length; sk[k] = 1; if (!sfx('s_gate', 0.7)) SYN.good(); SYN.item();
  if (k === 'black') { blacks += 2; setCount(N + 2); } if (k === 'guard') { shieldOn = true; shieldN = 0; }
  let mix = null; for (const m of MIXES) if (sk[m.a] && sk[m.b] && !mixOn[m.n]) { mixOn[m.n] = 1; mix = m; if (!save.x.mix.includes(m.n)) save.x.mix.push(m.n); }
  if (mix) { after(0.75, () => { slam('くみあわせ「' + mix.n + '」', { rainbow: true, size: 38, dur: 1.9, y: 250, sub: mix.d, shake: 0.25 }); confetti(W / 2, 320, 60, 520); sfx('s_jackpot', 0.6); }); }
  else after(0.7, () => { proj(packX, 0); pop(SKILLS[k].n + '！', px, py - 120, TAG_COL[SKILLS[k].tag], 24, 1.3); });
  const lk = Object.keys(sk).filter(s => liked(s) && !lk0.includes(s)); if (lk.length) after(mix ? 2.7 : 1.5, () => { if (state === 'play') { proj(packX, 0); pop('なかよし♥ ' + SKILLS[lk[0]].n + ' パワーアップ！', W / 2, 376, TAG_COL[SKILLS[lk[0]].tag], 21, 1.6); SYN.item(); } });
  if (Object.keys(mixOn).length > Math.max(1, mx0)) after(2.75, () => { if (state !== 'play') return; slam('ちょうコンビ！！', { rainbow: true, size: 46, dur: 1.8, y: 250, sub: 'くみあわせ 2つで ハートが ' + superK() + 'ばい！', shake: 0.4 }); for (let i = 0; i < 5; i++) after(i * 0.13, () => firework(rnd(50, W - 50), rnd(200, 430), true)); sfx('s_jackpot', 0.7); });
  persist();
}

// ───── チェックポイント（しっぱいしても すぐ近くから） ─────
function saveCp(last) { cp = { last: !!last, dist, N, blacks, love, total: LOVE_TOTAL, coins, melts, maxCombo, mileIdx, fever: feverT > 0 ? 0.5 : Math.min(fever, 0.95), feverN, sk: Object.assign({}, sk), mixOn: Object.assign({}, mixOn), hand, hurtN, rec: ghoRec.slice(), runT, pct: progPct() }; }
function progPct() { return boss && boss.arrived ? 75 + 25 * clamp(boss.love / boss.hp, 0, 1) : 75 * clamp(dist / (BOSS_D - BOSS_Z), 0, 1); }
function resumeCp() {
  const q = cp, fb = failBank, b0 = bank0; reset(); bank0 = b0; bank = Math.max(0, b0 - save.x.sp); failBank = fb; cp = q;
  dist = q.dist; blacks = q.blacks; love = loveShown = q.love; LOVE_TOTAL = q.total; coins = coinDisp = q.coins; melts = q.melts; maxCombo = q.maxCombo; mileIdx = q.mileIdx; fever = q.fever; feverN = q.feverN; hand = q.hand; hurtN = q.hurtN; ghoRec = q.rec.slice(); runT = q.runT;
  sk = Object.assign({}, q.sk); mixOn = Object.assign({}, q.mixOn); shieldOn = has('guard'); hintT = 0;
  const cheer = Math.ceil(Math.max(2, expNow() * 0.15) * Math.min(4, failN));                   // おうえん：しっぱいが つづくほど ふえる
  N = clamp(q.N + cheer, 1, MAX_COUNT); shown = Math.min(N, MAX_SHOWN); nDisp = q.N; for (let i = 0; i < shown; i++) { dogX[i] = slots[i].x; born[i] = -9; }
  ents = ents.filter(e => e.d > dist + 40); for (const w of winds) if (w.d1 < dist) w.on = w.pre = true; while (cpI < LV.waves.length && LV.waves[cpI].d1 + 90 < dist) cpI++;
  return cheer;
}

// ───── ボス戦：よこく → こうげき → スキ ─────
const laneX = () => { const m = Math.min(112, (nar ? nar.next : ROAD) - 28); return [-m, 0, m]; };      // 道が せまくなると レーンも まんなかに よる
const freeLane = () => { const h = packX < -56 ? 0 : packX > 56 ? 2 : 1; let s; do s = (Math.random() * 3) | 0; while (s === h); return s; };   // いまいる所とは ちがう 安全なレーン
const bossHot = () => boss.love >= boss.hp * 0.5;
function bossCast() {
  const a = B.atk[bossAtkN % B.atk.length], LN = laneX(), x = clamp(packX + rnd(-22, 22), bL + 40, bR - 40), q = { a, t: 0, dur: DF.cast, lanes: [], x, spr: '', beam: false };
  if (bossAtkN++ % 3 === 0) voice(B.a + '_atk', 2);
  if (a === 'drop2') { const s = freeLane(); q.xs = LN.filter((v, i) => i !== s); q.lanes = q.xs.map(v => ({ x: v, w: 36 })); }
  else if (a === 'plane') { q.spr = 'plane'; q.x = clamp(x, -100, 100); q.lanes = [{ x: q.x, w: nar ? 64 : 78 }]; }
  else if (a === 'wisp') { q.spr = 'wisp'; q.x = clamp(boss.x * 0.7, -130, 130); }
  else if (a === 'roll') { q.spr = 'donut'; q.x = clamp(x, -112, 112); q.lanes = [{ x: q.x, w: 66 }]; }
  else if (a === 'car') { q.x = packX >= 0 ? 104 : -104; q.lanes = [{ x: q.x, w: 56 }]; sfx('s_siren', 0.6, 1, 0.4); }
  else if (a === 'wave') { q.x = LN[freeLane()]; q.lanes = [{ x: q.x, w: WAVE_GAP - 8 }]; sfx('s_wave', 0.4, 1.2, 0.5); }
  else if (a === 'gust') q.dir = packX > 20 ? -1 : packX < -20 ? 1 : Math.random() < 0.5 ? -1 : 1;
  else if (a === 'sweep' || a === 'beam' || a === 'beam2') {      // ビームは 光る床が そのまま予告になる
    q.beam = true; proj(boss.x, BOSS_Z); pop(B.beamName || 'もえもえビーム！', px, py - 330 * ps, '#ff4fb0', 22, 1.2); tip('beam', 'ひかる ところから にげて！', B.beamRGB ? '#2a6fd0' : '#e04fb0');
    const wn = (a === 'sweep' ? 1.45 : a === 'beam2' ? 1.25 : 1.05) * (DF.cast / 0.85) * 0.25 + (a === 'sweep' ? 1.05 : a === 'beam2' ? 0.92 : 0.8); q.dur = wn;
    if (a === 'sweep') beams.push({ x: packX >= 0 ? 104 : -104, w: 100, t: 0, warn: wn, fire: 0.5, hit: false });
    else if (a === 'beam') beams.push({ x, t: 0, warn: wn, fire: 0.42, hit: false });
    else { const s = freeLane(); LN.forEach((v, i) => { if (i !== s) beams.push({ x: v, t: 0, warn: wn, fire: 0.42, hit: false }); }); }
  } else q.lanes = [{ x, w: 36 }];
  cast = q; tapR = null; castSound(a);
}
function castSound(a) {                                 // こうげきごとに ちがう 合図の音
  const S = { drop: [[520, 0], [660, 0.16]], drop2: [[520, 0], [660, 0.12], [780, 0.24]], plane: [[880, 0], [740, 0.14], [880, 0.28]], wisp: [[990, 0], [1050, 0.18]], roll: [[196, 0], [185, 0.14], [174, 0.28]], car: [[700, 0], [520, 0.2]], wave: [[330, 0], [392, 0.18]], gust: [[440, 0], [350, 0.2]], beam: [[784, 0], [988, 0.2], [1175, 0.4]], beam2: [[784, 0], [784, 0.14], [1175, 0.4]], sweep: [[587, 0], [784, 0.2], [1047, 0.4]] }[a] || [];
  S.forEach(n => tone(n[0], 0.15, a === 'roll' || a === 'wave' ? 'triangle' : 'square', a === 'roll' ? 0.12 : 0.05, 0, n[1]));
}
function throwAt(x, o) { const e = Object.assign({ k: 'proj', d: dist + BOSS_Z - 30, x, x0: x, wob: 0, vz: 330, spr: B.proj, done: false, born: T, ph: rnd(0, TAU), z: 9999 }, o); e.php = e.php0 = projHp(2 * (e.r || 34) / 34 * (e.home ? 0.42 : 1)); ents.push(e); }
function bossFire(q) {
  const a = q.a; let od = 0.35;
  if (a === 'drop') { throwAt(q.x); if (bossHot() && DF.fail) after(0.42, () => { if (state === 'play' && boss && !boss.melted && !just) throwAt(clamp(packX, bL + 40, bR - 40), { vz: 250 }); }); }
  else if (a === 'drop2') q.xs.forEach(v => throwAt(v));
  else if (a === 'plane') throwAt(q.x, { wob: nar ? 42 : 58, spr: 'plane', vz: 260 });
  else if (a === 'wisp') { throwAt(q.x, { spr: 'wisp', home: (40 + save.diff * 5) * (nar ? nar.next / ROAD : 1), vz: 90 }); od = 0.6; tip('wisp', 'おいかけてくる火は ハートで けせる！', '#2a9fd0'); }          // じわっと追いかける。にげるか、ハートで こわす
  else if (a === 'roll') { throwAt(q.x, { spr: 'donut', r: 54, vz: 230, wob: 14, ws: 2.2, frac: 0.1 }); od = 0.5; }
  else if (a === 'car') { ents.push({ k: 'car', d: dist + BOSS_Z - 30, x: q.x, vz: 230, on: true, done: false, born: T, z: 9999 }); od = 0.5; }
  else if (a === 'wave') { ents.push({ k: 'wave', d: dist + BOSS_Z + 60, gap: q.x, vz: 90, done: false, seen: true, z: 9999 }); od = 0.7; }
  else if (a === 'gust') { gustDir = q.dir; gustT = 2.1; windStart(q.dir, B.gustName || 'とっぷう！'); od = 1.3; after(0.55, () => { if (state === 'play' && boss && !boss.melted && !just) throwAt(clamp(gustDir * 125, bL + 30, bR - 30), { vz: 260 }); }); }
  else od = 0.45;                                       // ビームは 光線が消えてから
  openD = od; const w = DF.open + (a === 'sweep' || a === 'wave' ? 0.15 : 0);
  openN = w; bossAtkT = Math.max(od + w + 0.1, B.atkT * (bossHot() ? 0.82 : 1) * DF.atk);
}
function bossTick(wdt) {
  if (cast) { cast.t += wdt; if (cast.t >= cast.dur) { const q = cast; cast = null; bossFire(q); } }
  else if ((bossAtkT -= wdt) <= 0) bossCast();
  if (openD > 0) { openD -= wdt; if (openD <= 0) { openT = openN; tapR = newRing(Math.max(0.62, openN * 0.6), 0, 0, 0.16); tip('open', 'スキ！ 輪が かさなったら タップで きゅん！', '#e07a00'); tone(1047, 0.1, 'triangle', 0.09); tone(1568, 0.16, 'triangle', 0.09, 0, 0.08); } }
  else if (openT > 0) openT -= wdt;
  if (tapR) { ringTick(tapR, wdt); if (tapR.t > tapR.dur + tapR.okw || openT <= 0) tapR = null; }
  if (nar) { if (nar.t > 0) { nar.t -= wdt; if (nar.t <= 0) { shakeIt(0.25); if (!sfx('s_stamp', 0.6)) SYN.bad(); } } else if (nar.w > nar.next) nar.w = Math.max(nar.next, nar.w - 70 * wdt); }
}
// スキの タイミング技：輪が かさなる しゅんかんに タップすると 3ばい、すこし ずれても 1ばい。おさなくても・はずしても そんは しない
function openTap(late) {
  const q = tapR; if (!q || !boss || boss.melted || q.t < 0.22) return false;
  const r = ringJudge(q, q.t + (late || 0)); tapR = null; proj(boss.x, BOSS_Z); const tx = px, ty = py - 190 * ps;
  if (!r) { pop('おしい！', tx, ty - 60, '#7c6a9c', 22, 0.8); SYN.tick(0); return true; }
  proj(packX, 40); const sx = px, sy = py - 40, L = 0.17;
  for (let i = 0; i < (r === 2 ? 5 : 2); i++) addPart({ k: 'img', spr: r === 2 ? HEART_RAINBOW[i] : HEART_GOLD, x: sx + rnd(-26, 26), y: sy + rnd(-16, 16), vx: (tx - sx) / L, vy: (ty - sy) / L, g: 0, drag: 0, life: L, max: L, size: (r === 2 ? 92 : 58) - i * 8, rot: 0, vr: 0, add: false, grow: 0 });
  after(L * 0.9, () => {
    if (state !== 'play' || !boss || boss.melted || just) return;
    ring(tx, ty, '#fff', r === 2 ? 300 : 170, 0.45, 9); burst(tx, ty, r === 2 ? 34 : 14, r === 2 ? HEART_RAINBOW : HEART_PINK, r === 2 ? 460 : 300, { size: r === 2 ? 28 : 20 }); shakeIt(r === 2 ? 0.4 : 0.15);
    if (r === 2) { flashIt('#fff3b0', 0.6); punch(0.09); SYN.perfect(); pop('パーフェクト！ 3ばい きゅん', W / 2, 318, '#ff7a1a', 27, 1.1); } else { flashIt('#ffd0e4', 0.25); if (!sfx('s_kyun', 0.6, 1.1)) SYN.melt(); pop('きゅん！', tx, ty - 70, '#ff4f93', 25, 0.9); }
    addFever(r === 2 ? 0.06 : 0.02); hurt(boss, dps() * (r === 2 ? 1.2 : 0.4));
  });
  return true;
}
// 道が 5だんかいで せまくなる（1.6秒まえに 予告。つぎの線は いつも うすく見えている）
const NAR_AT = [2, 4, 6, 7, 8], narW = i => { const f = Math.max(DF.nar, B.minW || 0); return ROAD - (ROAD - f) * (Math.min(4, i) + 1) / 5; };
function narrow(i) {
  nar = nar || { w: ROAD, next: ROAD, t: 0, i: -1 }; nar.next = narW(i); nar.i = i; nar.t = 1.6;
  pop(i ? 'また せまくなるよ！' : 'みちが せまくなるよ！', W / 2, 330, '#e0405f', i ? 21 : 25, 1.4); [440, 440, 440].forEach((f, k) => tone(f * (1 + i * 0.06), 0.12, 'square', 0.06, 0, k * 0.24));
}
function onChunk() {                                    // ボスの気持ちゲージが 1/10 すすむごと
  ghoB.push(runT); shieldTick(2);
  if (has('boom')) addLove(boss, boss.hp * 0.02);
  if (has('share')) setCount(N + Math.max(1, Math.round(N * 0.015 * (mixed('メロメロパーティー') ? 2 : 1))));
  const st = NAR_AT.indexOf(bossChunk); if (st >= 0) narrow(st);
  if (boss.hd >= 0 && (bossChunk === 3 || bossChunk === 6)) { boss.hd = (boss.hd + 1 + ((Math.random() * 2) | 0)) % 3; proj(boss.x, BOSS_Z); pop('手が かわった！', px, py - 250 * ps, HAND_COL[boss.hd][1], 22, 1.2); bossGateT = Math.min(bossGateT, 1.2); }
}

// ───── きゅんショット：ボスの気持ちが まんたんになったら、輪が ハートに かさなる しゅんかんに タップ ─────
function startJust() {
  if (just || state !== 'play') return; boss.love = boss.hp; ghoB.push(runT); just = newRing(1.2, W / 2, 392, 0.22); cast = tapR = null; openT = openD = 0; hearts.length = 0; beams.length = 0; gustT = 0;
  for (const e of ents) if ((e.k === 'proj' || e.k === 'car' || e.k === 'wave') && !e.done) { e.done = true; proj(e.x || 0, e.z); burst(px, py - 30, 5, SPARK_W, 200, { size: 16 }); if (e.k !== 'proj') e.d = -9999; }
  pops.length = 0; big = null;                          // 輪に あつまれるように ほかの文字は けす
  flashIt('#ffd0e4', 0.55); shakeIt(0.3); punch(0.08); sfx('s_kyun', 0.9);
}
function justTick(dt) { ringTick(just, dt); if (just.t > just.dur + just.okw + 0.04) justEnd(0); }
function justTap(late) { const t = just.t + (late || 0); if (t > 0.3) justEnd(ringJudge(just, t)); }
function justEnd(r) {
  just = null; justRes = r;
  if (r) { const v = r === 2 ? 300 : 100; gain(v, W / 2, 392, r === 2 ? 20 : 10); ring(W / 2, 392, '#fff', 300, 0.5, 10); burst(W / 2, 392, r === 2 ? 46 : 24, HEART_RAINBOW, 520, { size: 28 }); }
  slam(r === 2 ? 'パーフェクト きゅん！！' : r ? 'きゅんショット！' : 'きゅん…！', { rainbow: r === 2, size: r === 2 ? 40 : 38, y: 262, dur: 0.9, shake: 0.3, sub: r === 2 ? 'コインも 3ばい！' : '' }); if (r === 2) { sfx('s_jackpot', 0.7); SYN.perfect(); }
  melt(boss);
}

// ───── フィーバー：相手は にげだす。なかまは おいかける ─────
function fleeTick(e, z, wdt) {
  if (e.fled == null) {
    e.fled = 0; let m = 460; for (const o of ents) if ((o.k === 'gate' || o.k === 'rest' || o.k === 'fork') && !o.done && o.d > e.d) m = Math.min(m, o.d - e.d - 150);
    e.fMax = Math.max(0, m); e.pop = 1; proj(e.x, z); if (Math.random() < 0.6) pop(pick(['キャ〜♡', 'わ〜っ！', 'まって〜！']), px, py - 200 * ps, '#ff5f9c', 13 + 9 * ps, 0.8);
  }
  if (e.fled < e.fMax) { const v = 210 * wdt; e.fled += v; e.d += v; e.run = T; }
}
// キケンな道の ごほうびは、さくの むこうからは とれない
const overFence = e => !!e.rk && !!fork && (e.rk > 0) !== fork.risk;

// ───── しぜんの ルール：どのステージでも、なかまにも 相手にも おなじように はたらく ─────
// かぜ　　 … なかま・ハート・コイン・女の子・あぶないものを おす。ひは 軽いので とんでいく
// みず　　 … ひを けす。コインを すきまの ほうへ ながす
// こおり　 … 上にあるものは みんな すべる。ひの まわりだけ とける
// どっかん … あぶないものを こわす。ミニパトを とばす。なみの すきまを ひろげる。コインを こっちへ とばす
// ミニパト … 道の あぶないものと コインを はねとばす
// ビーム　 … とんでくるものを けす（うまく よければ、じゃまものを そうじして くれる）
const isFire = e => e.k === 'proj' && (e.spr === 'wisp' || e.spr === 'lantern');
const gapW = e => e.gw || WAVE_GAP;                                          // なみの すきまの はんぶん
const iceAt = d => ices.some(q => d >= q.d0 && d < q.d1 && !q.holes.some(h => Math.abs(d - h) < 170));
function puffAway(e, word, col, spr) { e.done = true; proj(e.x, e.z); burst(px, py - 40 * ps, 9, spr, 210, { size: 26 * ps + 10 }); pop(word, px, py - 110 * ps, col, 13 + 9 * ps, 0.8); }
function flyCar(e) { if (e.fly) return; e.done = true; e.fly = 0.01; proj(e.x, e.z); pop('ポーン！', px, py - 110 * ps, '#ff7a1a', 14 + 12 * ps); burst(px, py - 40 * ps, 10, [SPARK_W, SPARK_Y], 260, { size: 16 }); gain(50, px, py - 60 * ps, 5); addCombo('pop'); }
function elemTick(wdt) {
  if (state !== 'play' || wdt <= 0) return;
  for (const b of beams) if (b.t >= b.warn && b.t < b.warn + b.fire) for (const o of ents) if (o.k === 'proj' && !o.done && o.z > 0 && Math.abs(o.x - b.x) < (b.w || 42) + 10) puffAway(o, 'キラッ！', '#e04fb0', [SPARK_W, SPARK_P]);
  for (const e of ents) {
    if (e.done || e.z > 1700 || e.z < -60) continue;
    if (e.k === 'wave') {
      for (const o of ents) {
        if (o.done || o === e) continue; const g = e.d - o.d;
        if (isFire(o)) { if (Math.abs(g) < 150 && Math.abs(o.x - e.gap) > gapW(e) - 20) { puffAway(o, 'ジュッ！', '#2a9fd0', [PUFF, SPARK_B]); tone(900, 0.18, 'sine', 0.05, 240); tip('el_water', 'なみは ひを けしてくれる！', '#2a9fd0'); } }
        else if ((o.k === 'coin' || o.it === 'candy') && g > -60 && g < 460) o.x += clamp(e.gap - o.x, -1, 1) * 80 * wdt;
      }
    } else if (e.k === 'car' && e.on) {
      for (const o of ents) {
        if (o.done || Math.abs(o.d - e.d) > 60 || Math.abs(o.x - e.x) > 74) continue;
        if (o.k === 'proj') puffAway(o, 'ドカッ！', '#2f4fb0', [SPARK_W, SPARK_Y]); else if (o.k === 'coin') o.x += (o.x >= e.x ? 1 : -1) * 260 * wdt;
      }
    } else if (windDir && isFire(e)) {
      e.x0 += windDir * 95 * wdt; if (Math.abs(e.x0) > 178) puffAway(e, 'ふわ〜', '#3a9ae0', [PUFF, SPARK_B]);
      if (e.z < 1100) tip('el_wind', 'かぜは ひを ふきとばす！', '#3a9ae0');
    }
  }
}
