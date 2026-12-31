'use strict';
// ───────────── 道のしかけの絵（わかれみち・コイン・もりつち・さく・ボスの予告など） ─────────────
function drawCoinE(e) {                         // 道に落ちているコイン
  const r = e.big ? 38 : 22, y = -(e.big ? 54 : 36) + Math.sin(T * 5 + e.d * 0.013) * 5, sx = Math.abs(Math.cos(T * 3.2 + e.d * 0.011)) * 0.75 + 0.25;
  c.fillStyle = 'rgba(120,80,40,.2)'; ell(c, 0, 0, r * 0.8, r * 0.22); c.fill();
  if (e.big) { c.globalCompositeOperation = 'lighter'; const s = 130 + Math.sin(T * 6 + e.d) * 12; c.drawImage(GLOW_G, -s / 2, y - s / 2, s, s); c.globalCompositeOperation = 'source-over'; }
  c.drawImage(COIN, -r * sx, y - r, r * 2 * sx, r * 2);
  if (e.big) { const tw = Math.sin(T * 6 + e.d * 0.02); if (tw > 0) c.drawImage(SPARK_W, 14 - 13 * tw, y - 26 - 13 * tw, 26 * tw, 26 * tw); }
}
// わかれみちの かんばん
function forkSign(x, w, a, b, c1, c2, c3) {
  c.save(); c.translate(x, 0);
  c.fillStyle = '#fff3d8'; for (let s = -1; s <= 1; s += 2) { rr(c, s * (w / 2 - 6) - 5, -164, 10, 164, 4); c.fill(); }
  const gr = c.createLinearGradient(0, -186, 0, -112); gr.addColorStop(0, c1); gr.addColorStop(1, c2);
  c.fillStyle = gr; c.strokeStyle = '#fff'; c.lineWidth = 5; rr(c, -w / 2, -186, w, 74, 20); c.fill(); c.stroke();
  txt(c, a, 0, -160, w > 200 ? 34 : 25, '#fff', c3, 6); txt(c, b, 0, -130, w > 200 ? 19 : 16, '#fff6b8', c3, 4.5);
  c.restore();
}
function drawFork(e) {
  if (e.z < 0) c.globalAlpha *= clamp(1 + e.z / 120, 0, 1);
  forkSign(-e.s * 125, 138, 'あんぜん', 'のんびり', '#8fe8b0', '#35b26a', '#146a3c');
  forkSign(e.s * 75, 238, 'キケン！', 'はやい・ごほうび 3ばい', '#ffb36b', '#f0452f', '#8a1a14');
}
function drawForkFloor() {                      // キケンな道と あんぜんな道の 地面の色
  for (const e of ents) if (e.k === 'fork' && e.z < SPAWN_Z && e.z + e.len > -170) {
    const z0 = Math.max(-170, e.z), z1 = Math.min(SPAWN_Z, e.z + e.len);
    c.fillStyle = 'rgba(255,110,70,.2)'; lane(e.s * 75, 125, z0, z1); c.fill();
    c.fillStyle = 'rgba(90,225,140,.22)'; lane(-e.s * 125, 75, z0, z1); c.fill();
    c.fillStyle = 'rgba(255,240,150,.42)';                                          // キケンな道は はやい：前へ ながれる やじるし
    for (let k = 0; k < 9; k++) { const z = e.z + ((realT * 520 + k * 120) % e.len); if (z < -120 || z > 1500) continue; proj(e.s * 75, z + 46); const ax = px, ay = py; proj(e.s * 75 - 46, z); const bx = px, by = py; proj(e.s * 75 + 46, z); const dx = px; proj(e.s * 75, z + 18); c.beginPath(); c.moveTo(ax, ay); c.lineTo(dx, by); c.lineTo(px, py); c.lineTo(bx, by); c.closePath(); c.fill(); }
  }
  if (nar && nar.w < ROAD) for (let s = -1; s <= 1; s += 2) { c.fillStyle = 'rgba(80,40,110,.4)'; lane(s * (ROAD + nar.w) / 2, (ROAD - nar.w) / 2, -170, BOSS_Z); c.fill(); }
  if (boss && boss.arrived && !boss.melted && !(nar && nar.t > 0)) {            // つぎに せまくなる線は、いつも うすく見せておく
    const i = nar ? nar.i + 1 : 0; if (i < 5) { const w = narW(i); if (w < (nar ? nar.w : ROAD) - 1) { c.fillStyle = 'rgba(255,240,110,.5)'; for (let s = -1; s <= 1; s += 2) for (let k = 0; k < 9; k++) { lane(s * w, 2.2, -150 + k * 86, -110 + k * 86); c.fill(); } } }
  }
  if (nar && nar.t > 0) {                       // もうすぐ せまくなる ところ
    const bl = 0.5 + Math.sin(realT * 20) * 0.5;
    for (let s = -1; s <= 1; s += 2) { c.fillStyle = 'rgba(255,70,90,' + (0.25 + bl * 0.35) + ')'; lane(s * (nar.w + nar.next) / 2, (nar.w - nar.next) / 2, -170, BOSS_Z); c.fill(); }
    c.fillStyle = 'rgba(255,240,110,' + (0.6 + bl * 0.4) + ')'; for (let s = -1; s <= 1; s += 2) { lane(s * nar.next, 3.5, -170, BOSS_Z); c.fill(); }
  }
}
// 道をしきる さく（奥行き順にならべて1本ずつ描く）
function fenceInto(list) {
  const add = (x, from, to, step, c1, c2) => { for (let k = Math.max(0, Math.ceil((-170 - from) / step)); from + k * step < Math.min(to, 1900); k++) { const z = from + k * step; list.push([z, 7, { x, z1: Math.min(z + step, to), z, c1, c2 }]); } };
  for (const e of ents) if (e.k === 'fork' && e.z < 1900 && e.z + e.len > -170) add(-e.s * 50, e.z, e.z + e.len, 90, '#ffffff', '#ff8fbc');
  if (nar && nar.w < ROAD - 1) { const o = Math.ceil((dist - 170) / 90) * 90 - dist; for (let s = -1; s <= 1; s += 2) add(s * nar.w, o, BOSS_Z - 20, 90, '#ffffff', '#ff6f8f'); }
}
function drawFence(q) {
  c.fillStyle = q.c2; lane(q.x, 4, q.z, q.z1, 30); c.fill();
  proj(q.x, q.z); const s = ps;
  c.save(); c.translate(px, py); c.scale(s, s);
  c.fillStyle = 'rgba(90,50,100,.2)'; ell(c, 0, 0, 13, 4); c.fill();
  c.fillStyle = q.c1; rr(c, -7, -42, 14, 42, 6); c.fill(); c.fillStyle = q.c2; c.fillRect(-7, -32, 14, 8); c.fillRect(-7, -16, 14, 8); ell(c, 0, -44, 9, 9); c.fill();
  c.restore();
}
// もりつち（スコップがあれば ほれる）
function drawMound(e) {
  c.fillStyle = 'rgba(80,50,40,.22)'; ell(c, 0, 0, 46, 11); c.fill();
  if (save.x.tool) { c.globalCompositeOperation = 'lighter'; const s = 150 + Math.sin(T * 5) * 16; c.drawImage(GLOW_G, -s / 2, -28 - s / 2, s, s); c.globalCompositeOperation = 'source-over'; }
  c.fillStyle = '#a9714a'; c.strokeStyle = '#7a4a2c'; c.lineWidth = 3; c.beginPath(); c.moveTo(-44, 2); c.quadraticCurveTo(-30, -40, 0, -42); c.quadraticCurveTo(30, -40, 44, 2); c.quadraticCurveTo(0, 12, -44, 2); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#c48d62'; ell(c, -12, -26, 13, 7, -0.4); c.fill(); c.fillStyle = '#7a4a2c'; ell(c, 16, -10, 4, 3); c.fill(); ell(c, -20, -6, 3.4, 2.6); c.fill();
  paw(c, 4, -16, 11, '#ffe6c0');
  if (e.dash) {                                 // もぐれる土：スコップが ないうちは 石で かたい
    if (!save.x.tool) { c.fillStyle = '#a7a2b4'; c.strokeStyle = '#75708a'; c.lineWidth = 2.5; for (const q of [[-19, -31, 13, 9], [14, -36, 15, 10], [-2, -22, 12, 8]]) { ell(c, q[0], q[1], q[2], q[3]); c.fill(); c.stroke(); } txt(c, 'カチカチ', 0, -66, 18, '#fff', '#75708a', 5); return; }
    c.fillStyle = '#5a3521'; ell(c, 0, -22, 22, 12); c.fill();
    for (let i = 0; i < 3; i++) { const u = (T * 1.6 + i / 3) % 1; txt(c, '▲', 0, -58 - u * 34, 17 + u * 6, 'rgba(255,240,130,' + Math.sin(u * Math.PI) + ')', 'rgba(168,103,47,' + Math.sin(u * Math.PI) + ')', 5); }
    txt(c, 'もぐれ！', 0, -116, 22, '#fff', '#a8672f', 6); return;
  }
  if (save.x.tool) { txt(c, 'ここほれ！', 0, -78 + Math.sin(T * 6) * 4, 21, '#fff', '#a8672f', 6); txt(c, '▼', 0, -56 + Math.sin(T * 6) * 4, 17, '#ffe36e', '#a8672f', 5); }
  else txt(c, '？', 0, -66, 26, '#fff', '#a8672f', 6);
}
function drawPaw(e) {                           // うっすら のこった にくきゅうの あと（かくしちかみちの ヒント）
  c.scale(1, 0.5); const on = e.hit, al = c.globalAlpha;
  if (on) { c.globalCompositeOperation = 'lighter'; c.drawImage(GLOW_G, -80, -80, 160, 160); c.globalCompositeOperation = 'source-over'; }
  c.globalAlpha = al * (on ? 1 : 0.5 + Math.sin(T * 3 + e.i) * 0.1); paw(c, 0, 0, 36, on ? '#ffcf3e' : ST.th.dark ? '#a99be0' : '#c98fb0');
  c.globalAlpha = al; if (!on && !e.i) { const tw = Math.sin(T * 4); if (tw > 0.2) c.drawImage(SPARK_Y, 26 - 14 * tw, -60 - 14 * tw, 28 * tw, 28 * tw); }
}
function drawRestArch(e) {                      // ひとやすみの アーチ
  if (e.z < 0) c.globalAlpha *= clamp(1 + e.z / 160, 0, 1);
  const x = ROAD - 6, h = 206;
  for (let s = -1; s <= 1; s += 2) { c.fillStyle = '#fff'; rr(c, s * x - 8, -h, 16, h, 7); c.fill(); c.fillStyle = '#7fd8b8'; for (let i = 0; i < 5; i++) c.fillRect(s * x - 8, -h + 18 + i * 38, 16, 15); ell(c, s * x, -h - 6, 13, 13); c.fill(); }
  const cols = ['#ff9ec4', '#ffe066', '#8fdcc0', '#a8dcff', '#d9b8ff'];
  for (let i = 0; i < 13; i++) { const u = i / 12, bx = lerp(-x, x, u), by = -h + 10 + Math.sin(u * Math.PI) * 42; c.fillStyle = cols[i % 5]; c.beginPath(); c.moveTo(bx - 13, by); c.lineTo(bx + 13, by); c.lineTo(bx + Math.sin(T * 3 + i) * 3, by + 26); c.closePath(); c.fill(); }
  c.fillStyle = '#35b26a'; c.strokeStyle = '#fff'; c.lineWidth = 5; rr(c, -112, -h - 34, 224, 54, 26); c.fill(); c.stroke();
  txt(c, 'ひとやすみ', 0, -h - 6, 34, '#fff', '#146a3c', 6);
}
// ゲージまんたんの時に出る「つかいみち」ゲート
function drawUsePanel(o, cx, picked, fade) {
  const w = 190, h = 156, fv = o.use === 'fever';
  c.save(); c.translate(cx, 0); c.globalAlpha *= fade; if (picked) { const s = 1 + (1 - fade) * 0.3; c.scale(s, s); }
  const path = () => { c.beginPath(); c.moveTo(-w / 2, 0); c.lineTo(-w / 2, -h + 40); c.quadraticCurveTo(0, -h - 22, w / 2, -h + 40); c.lineTo(w / 2, 0); c.closePath(); };
  c.save(); c.translate(0, -h * 0.55); c.rotate(T * 0.8 * (fv ? 1 : -1)); c.globalAlpha *= 0.8; c.drawImage(BURST, -170, -170, 340, 340); c.restore();
  if (fv) c.fillStyle = rainbowGrad(c, -w / 2, w / 2, (realT * 7) | 0); else { const gr = c.createLinearGradient(0, -h, 0, 0); gr.addColorStop(0, '#a8f0c4'); gr.addColorStop(1, '#2fb56c'); c.fillStyle = gr; }
  const al = c.globalAlpha; c.globalAlpha = al * 0.9; path(); c.fill(); c.globalAlpha = al; c.strokeStyle = '#fff'; c.lineWidth = 6; c.stroke();
  const st = fv ? '#c0306f' : '#146a3c', b = 1 + Math.sin(T * 7) * 0.04; c.save(); c.translate(0, -h / 2); c.scale(b, b);
  c.drawImage(fv ? STAR5 : DOGS.leader.spr[0], fv ? -23 : -21, -58, fv ? 46 : 42, fv ? 46 : 42 / DOGS.leader.ar);
  txt(c, o.s, 0, 14, fv ? 31 : 35, '#fff', st, 8); txt(c, fv ? Math.round(feverSec()) + 'びょう さいきょう' : 'ずっと いっしょ', 0, 46, 17, '#fff6b8', st, 5); c.restore();
  c.restore();
}
function drawCapsule(e) {                       // なかまカプセル / おたすけカプセル
  const help = e.it === 'help', col = help ? '#46c98a' : '#ff9a3d', y = -62 + Math.sin(T * 4 + e.d) * 6;
  c.fillStyle = 'rgba(120,60,100,.18)'; ell(c, 0, 0, 30, 8); c.fill();
  c.save(); c.translate(0, y); c.globalCompositeOperation = 'lighter'; const gs = 170 + Math.sin(T * 6) * 16; c.drawImage(help ? GLOW_W : GLOW_G, -gs / 2, -gs / 2, gs, gs); c.globalCompositeOperation = 'source-over';
  c.fillStyle = 'rgba(255,255,255,.7)'; ell(c, 0, 0, 43, 43); c.fill(); c.strokeStyle = col; c.lineWidth = 5; c.stroke();
  [[-15, 5, 'cream'], [15, 5, 'blue'], [0, 9, 'green']].forEach((q, i) => { const dg = DOGS[q[2]], hh = 42, ww = hh * dg.ar; c.drawImage(dg.spr[0], q[0] - ww / 2, q[1] - hh * 0.5 - Math.abs(Math.sin(T * 7 + i)) * 4, ww, hh); });
  c.restore();
  txt(c, (help ? 'おたすけ ' : 'なかま ') + '+' + fmt(capsuleN(e)), 0, -122, 22, '#fff', help ? '#14784a' : '#b0501a', 6);
  if (help) { const t = helpTier(); if (t > 1) txt(c, t === 3 ? '＋リボン ＋こいぬ' : '＋まもりのリボン', 0, -148, 17, '#fff', t === 3 ? '#e07a00' : '#6a4ad0', 5); }
}
// ───────────── 予告と スキ（ボス戦） ─────────────
const CAST_COL = { drop: '170,120,255', drop2: '170,120,255', plane: '120,190,255', wisp: '90,220,255', roll: '255,120,180', car: '255,70,100', wave: '255,240,110', gust: '120,190,255' };
function drawCastFloor() {                      // くる場所を ボスから手前へ のびる帯で知らせる
  const q = cast; if (!q || q.beam) return;
  const k = clamp(q.t / q.dur, 0, 1), bl = 0.5 + Math.sin(realT * 24) * 0.5, col = CAST_COL[q.a] || CAST_COL.drop, z1 = BOSS_Z - 20;
  for (const l of q.lanes) {
    c.fillStyle = 'rgba(' + col + ',' + (0.2 + bl * 0.12) + ')'; lane(l.x, l.w, -170, z1); c.fill();
    c.fillStyle = 'rgba(' + col + ',' + (0.42 + bl * 0.2) + ')'; lane(l.x, l.w, lerp(z1 - 10, -170, k), z1); c.fill();
    c.strokeStyle = 'rgba(255,255,255,' + (0.5 + bl * 0.5) + ')'; c.lineWidth = 2.5; lane(l.x, l.w, -170, z1); c.stroke();
  }
  if (q.a === 'wisp') { proj(packX, 0); const r = lerp(120, 46, k); c.strokeStyle = 'rgba(' + col + ',.95)'; c.lineWidth = 6; ell(c, px, py - 8, r, r * 0.42); c.stroke(); }
}
function drawCastMark() {                       // ボスの頭の上の ふきだし：なにが来るか 絵でわかる
  const q = cast; if (!q || !boss) return;
  proj(boss.x, BOSS_Z); const s = easeBack(clamp(q.t / 0.18, 0, 1)), y = Math.max(178, py - 430 * ps);
  c.save(); c.translate(clamp(px + 84, 60, W - 60), y); c.scale(s, s); c.rotate(Math.sin(realT * 22) * 0.06);
  c.fillStyle = '#fff'; c.strokeStyle = '#ff5f7f'; c.lineWidth = 4; ell(c, 0, 0, 36, 34); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-26, 18); c.lineTo(-44, 40); c.lineTo(-10, 31); c.closePath(); c.fill();
  c.save();
  if (q.a === 'car') { c.translate(0, 21); c.scale(0.36, 0.36); drawCar({ x: 0 }); }
  else if (q.a === 'gust') txt(c, q.dir > 0 ? '»' : '«', 0, 0, 50, '#5fb0f0', '#fff', 3);
  else if (q.a === 'wave') { c.fillStyle = '#4fc6e6'; for (let i = -1; i <= 1; i++) { c.beginPath(); c.arc(i * 16, 6, 11, Math.PI, 0); c.fill(); } rr(c, -27, 5, 54, 9, 4); c.fill(); }
  else if (q.beam) { c.fillStyle = 'rgb(' + (B.beamRGB || [255, 90, 200]).join(',') + ')'; c.beginPath(); c.moveTo(-5, -24); c.lineTo(5, -24); c.lineTo(17, 24); c.lineTo(-17, 24); c.closePath(); c.fill(); c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(-3, -20, 6, 42); }
  else { c.translate(0, 20); c.scale(0.6, 0.6); drawProj({ spr: q.spr || B.proj, ph: 0, born: T, x: 0 }); }
  c.restore();
  
  c.strokeStyle = '#ff5f7f'; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 42, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(q.t / q.dur, 0, 1)); c.stroke();
  txt(c, '！', 44, -30, 36, '#fff', '#e0304f', 8);
  c.restore();
}
// 群れの まんなかの「あたる ところ」。安全なら みどり、あぶない場所にいると 赤
function drawCore() {
  if (just || rest || warp || burrow || mighty()) return;
  const hw = packHit(), far = x => Math.abs(packX - x); let on = false, bad = false;
  if (cast && !cast.beam) for (const l of cast.lanes) { on = true; if (cast.a === 'wave' ? far(l.x) > WAVE_GAP - 12 : far(l.x) < l.w + hw) bad = true; }
  for (const b of beams) if (b.t < b.warn + b.fire) { on = true; if (far(b.x) < (b.w || 42) - 4 + hw) bad = true; }
  for (const e of ents) {
    if (e.done || e.z < 0 || e.z > 760) continue;
    if (e.k === 'proj') { on = true; if (far(e.x) < (e.r || 34) + hw) bad = true; } else if (e.k === 'car') { on = true; if (far(e.x) < 44 + hw) bad = true; } else if (e.k === 'wave') { on = true; if (far(e.gap) > gapW(e) - 12) bad = true; }
  }
  if (!on) return; if (boss && boss.arrived) tip('core', 'まんなかの輪が みどりなら セーフ！', '#1f9a5a');
  proj(packX, 0); const bl = bad ? 0.7 + Math.sin(realT * 26) * 0.3 : 0.9, y = py - 22;
  c.strokeStyle = 'rgba(255,255,255,' + bl + ')'; c.lineWidth = 9; ell(c, px, y, hw, hw * 0.46); c.stroke();
  c.strokeStyle = bad ? 'rgba(255,50,90,' + bl + ')' : 'rgba(40,200,110,' + bl + ')'; c.lineWidth = 5; c.stroke();
}
function drawOpening() {                        // スキ！ ハートが よくきく時間
  if (openT <= 0 || !boss || boss.melted) return;
  proj(boss.x, BOSS_Z); const y = py - 372 * ps, k = clamp(openT / 0.25, 0, 1);
  c.globalAlpha = k; for (let i = 0; i < 5; i++) { const a = realT * 5 + i * TAU / 5, s = 26 + Math.sin(a) * 6; c.drawImage(STAR5, px + Math.cos(a) * 56 - s / 2, y + Math.sin(a) * 15 - s / 2, s, s); }
  c.save(); c.translate(px, y - 44); c.rotate(-0.06); const b = 1 + Math.sin(realT * 14) * 0.07; c.scale(b, b); gradText('スキ！', 34, '#fffbd0', '#ffb02e', '#d04a1a', false); c.restore(); c.globalAlpha = 1;
  if (tapR) {                                   // ちぢむ輪が ハートに かさなる しゅんかんに タップ！（どこを おしても いい）
    const q = tapR, y2 = py - 190 * ps, R0 = 34, rad = Math.max(6, R0 + (1 - q.t / q.dur) * 92), near = Math.abs(q.t - q.dur) <= DF.just;
    c.save(); c.translate(px, y2); c.globalAlpha = clamp(q.t / 0.12, 0, 1) * (q.t > q.dur ? clamp(1 - (q.t - q.dur) / 0.2, 0, 1) : 1);
    const b = near ? 1.25 : 1, s2 = 78 * b; c.drawImage(near ? HEART_GOLD : HEART_PINK, -s2 / 2, -s2 / 2, s2, s2);
    c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 5; ell(c, 0, 0, R0, R0); c.stroke(); c.strokeStyle = '#ff4f93'; c.lineWidth = 2.5; c.stroke();
    c.strokeStyle = '#fff'; c.lineWidth = 9; ell(c, 0, 0, rad, rad); c.stroke(); c.strokeStyle = near ? '#ffcf3e' : '#5fb8ff'; c.lineWidth = 5; c.stroke();
    txt(c, 'タップ！', 0, 62, near ? 25 : 20, '#fff', near ? '#e07a00' : '#c93a78', 6); c.restore(); c.globalAlpha = 1;
  }
}
// おさんぽ：にじと ちょうちょ。あぶないものは なにも 出ない
function drawCalmSky() {
  if (calmK < 0.03) return; const x = W / 2, y = HOR + 24;
  c.globalAlpha = 0.34 * calmK; c.lineWidth = 7; const cols = ['#ff8fa8', '#ffc07a', '#fff09a', '#9be8a8', '#8fd4ff', '#c9a8ff']; for (let i = 0; i < 6; i++) { c.strokeStyle = cols[i]; c.beginPath(); c.ellipse(x, y, 214 - i * 7, 150 - i * 7, 0, Math.PI, 0); c.stroke(); }
  c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.4 * calmK; const s = 420 + Math.sin(realT * 1.3) * 20; c.drawImage(GLOW_G, x - s / 2, y - s / 2, s, s); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
}
const FLY_COLS = [['#ffb3d6', '#ff7fb5'], ['#fff0a0', '#ffc93e'], ['#bfe6ff', '#6bb8f5'], ['#dcc6ff', '#a884f0']];
function drawCalm() {
  if (calmK < 0.03) return;
  for (let i = 0; i < 6; i++) {
    const t = realT * (0.35 + hash(i) * 0.2) + i * 1.7, x = W / 2 + Math.sin(t * 1.3 + i) * (150 + hash(i + 4) * 60), y = 330 + hash(i + 8) * 230 + Math.sin(t * 2.7 + i * 2) * 34, f = Math.abs(Math.sin(realT * 13 + i * 2)) * 0.75 + 0.25, col = FLY_COLS[i % 4], z = 0.8 + hash(i + 12) * 0.5;
    c.save(); c.translate(x, y); c.rotate(Math.sin(t * 2) * 0.4); c.scale(z, z); c.globalAlpha = calmK;
    for (let s = -1; s <= 1; s += 2) { c.fillStyle = col[0]; ell(c, s * 7 * f, -4, 7 * f + 0.6, 8, s * 0.5); c.fill(); c.fillStyle = col[1]; ell(c, s * 5.4 * f, 5, 4.8 * f + 0.5, 5.6, -s * 0.4); c.fill(); }
    c.fillStyle = '#7a4a5c'; ell(c, 0, 0, 1.5, 7); c.fill(); c.restore();
  }
  c.globalAlpha = 1;
}
// もぐりちゅう：地面の もこもこ
function drawBurrow() {
  const k = Math.min(1, burrow.t / 0.12);
  for (let i = 0; i < 5; i++) {
    proj(packX + Math.sin(T * 9 + i * 2) * 5, -i * 26); const r = (46 - i * 6) * k * ps, h = (26 - i * 4) * k * ps + Math.sin(T * 40 + i) * 2;
    c.fillStyle = i & 1 ? '#8f5c3a' : '#a9714a'; c.beginPath(); c.moveTo(px - r, py + 4); c.quadraticCurveTo(px - r * 0.6, py - h, px, py - h); c.quadraticCurveTo(px + r * 0.6, py - h, px + r, py + 4); c.quadraticCurveTo(px, py + 12, px - r, py + 4); c.closePath(); c.fill();
  }
}

// ───────────── ゴースト（自分のベスト）と ちかみちの トンネル ─────────────
function drawGhostDogs() {
  const q = gho && state === 'play' && !(boss && boss.arrived) ? ghostNow() : null; if (!q) return;
  const gz = q.d - dist + 30; if (gz < -150 || gz > 1900) return;                                    // 前を 走っていれば 前に、おいこせば 後ろへ
  proj(q.x, gz); const n = Math.min(9, q.n), gx = px, gy = py, s = ps;
  for (let i = n - 1; i >= 0; i--) { const dg = DOGS[i ? dogKind[i] : 'leader'], h = (i ? 50 : 62) * s, w = h * dg.ar, hop = Math.abs(Math.sin(T * 11 + i * 2)) * 6 * s; c.globalAlpha = 0.36 * clamp((gz + 150) / 100, 0, 1); c.drawImage(dg.spr[0], gx + slots[i].x * 1.1 * s - w / 2, gy - slots[i].z * 0.5 * s - h * dg.oy - hop, w, h); }
  c.globalAlpha = 0.8 * clamp((gz + 150) / 100, 0, 1); txt(c, 'ベスト', clamp(gx, 60, W - 60), gy - 84 * s, 9 + 6 * s, '#fff', '#5a7ad0', 4); c.globalAlpha = 1;
}
function drawWarp() {
  const t = warp.t, r = t < 0.35 ? lerp(640, 0, easeOut(t / 0.35)) : t > 0.95 ? lerp(0, 640, (t - 0.95) / 0.35) : 0;
  c.save(); c.beginPath(); c.rect(0, 0, W, H); if (r > 1) c.arc(W / 2, 560, r, 0, TAU, true); c.fillStyle = '#4a2c1c'; c.fill('evenodd'); c.restore();
  if (r > 90) return;
  for (let i = 0; i < 16; i++) { const y = hash(i) * H, x = ((hash(i + 5) * 700 - realT * (500 + hash(i + 2) * 500)) % 700 + 700) % 700 - 100; c.fillStyle = i & 1 ? '#6b4128' : '#5a3521'; ell(c, x, y, 40 + hash(i + 8) * 50, 9); c.fill(); }
  for (let i = 0; i < 5; i++) { const dg = DOGS[i ? dogKind[i] : 'leader'], h = 74, w = h * dg.ar; c.drawImage(dg.spr[0], W / 2 + (i - 2) * 66 - w / 2, 430 - h - Math.abs(Math.sin(realT * 13 + i)) * 16, w, h); }
  c.save(); c.translate(W / 2, 280); gradText('ここほれワンワン！', 40, '#fff9c0', '#ffb02e', '#7a4416', false); c.restore();
  txt(c, 'ひみつの ちかみちを みつけた！', W / 2, 336, 19, '#fff', '#7a4416', 6);
}
