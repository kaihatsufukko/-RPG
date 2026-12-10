'use strict';
// ───────────── ステージごとの素材とデータ ─────────────
// 敵: E(x, 種類, 体力, 奥へのずれ, 横にうごく幅)
const E = (x, type, hp, dz, mv) => ({ x, type, hp, dz: dz || 0, mv: mv || 0 });

// 道ばたの柱（FLAG と同じ 60x150。足元が下の中央）
function poleSprite(draw) {
  const [cvs, g] = mk(60, 150, 2); g.translate(30, 146); g.lineJoin = 'round';
  g.fillStyle = 'rgba(60,60,90,.22)'; ell(g, 0, 0, 12, 3.5); g.fill(); draw(g); return cvs;
}
const POLE_HEART = poleSprite(g => {            // 病院：ハートの看板
  const gp = g.createLinearGradient(-4, 0, 4, 0); gp.addColorStop(0, '#8fdcc8'); gp.addColorStop(0.5, '#e6fff8'); gp.addColorStop(1, '#6cc8b0');
  g.fillStyle = gp; rr(g, -3, -112, 6, 112, 3); g.fill();
  g.fillStyle = '#fff'; g.strokeStyle = '#6cc8b0'; g.lineWidth = 3; ell(g, 0, -124, 20, 20); g.fill(); g.stroke();
  g.fillStyle = '#ff6fa3'; heartPath(g, 0, -123, 9.5); g.fill();
});
const POLE_SIGNAL = poleSprite(g => {           // 警察：信号機
  g.fillStyle = '#9aa3b5'; rr(g, -3, -122, 6, 122, 3); g.fill();
  g.fillStyle = '#2f3a5a'; g.strokeStyle = '#fff'; g.lineWidth = 2; rr(g, -26, -144, 52, 22, 9); g.fill(); g.stroke();
  [['#5dea8a', -15], ['#ffe066', 0], ['#ff6b7a', 15]].forEach(p => { g.fillStyle = p[0]; ell(g, p[1], -133, 6, 6); g.fill(); });
  g.fillStyle = 'rgba(255,255,255,.75)'; ell(g, -17, -135, 2, 2); g.fill();
});
const POLE_SOCK = poleSprite(g => {             // 飛行機：吹き流し
  g.fillStyle = '#e8eef8'; rr(g, -2.5, -138, 5, 138, 2.5); g.fill();
  for (let i = 0; i < 5; i++) {
    const x0 = 2 + i * 5.2, x1 = x0 + 5.2, h0 = 12 - i * 1.7, h1 = 12 - (i + 1) * 1.7;
    g.fillStyle = i % 2 ? '#fff' : '#ff6b7a';
    g.beginPath(); g.moveTo(x0, -128 - h0); g.lineTo(x1, -127 - h1); g.lineTo(x1, -127 + h1); g.lineTo(x0, -128 + h0); g.closePath(); g.fill();
  }
});
const POLE_NEON = poleSprite(g => {             // 秋葉原：ネオンのハート
  g.fillStyle = '#3a2d5c'; rr(g, -2.5, -106, 5, 106, 2.5); g.fill();
  g.shadowColor = '#ff5fc0'; g.shadowBlur = 9; g.strokeStyle = '#ffa6e6'; g.lineWidth = 3.5; heartPath(g, 0, -124, 14); g.stroke();
  g.shadowColor = '#5fe0ff'; g.strokeStyle = '#c4f6ff'; g.lineWidth = 2.5; star(g, 0, -90, 7); g.stroke(); g.shadowBlur = 0;
});

// 道ばたの小物（FLOWERS と同じ 24x24）
function smallSprite(draw) { const [cvs, g] = mk(24, 24, 3); draw(g); return cvs; }
const CONE = smallSprite(g => {
  g.fillStyle = 'rgba(60,60,90,.2)'; ell(g, 12, 21, 8, 2.5); g.fill();
  g.fillStyle = '#ff8a3d'; g.beginPath(); g.moveTo(12, 3); g.lineTo(17.5, 19); g.lineTo(6.5, 19); g.closePath(); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(9.9, 9.5); g.lineTo(14.1, 9.5); g.lineTo(15.2, 13); g.lineTo(8.8, 13); g.closePath(); g.fill();
  g.fillStyle = '#e06a1f'; rr(g, 4.5, 18.5, 15, 3, 1.5); g.fill();
});
const BUSH = smallSprite(g => {
  g.fillStyle = '#6fbf63'; [[8, 16, 6], [16, 16, 6], [12, 12, 7]].forEach(b => { ell(g, b[0], b[1], b[2], b[2] * 0.85); g.fill(); });
  g.fillStyle = '#9bdc86'; ell(g, 10.5, 10.5, 3.5, 2.5); g.fill();
});
const PUFF = smallSprite(g => {
  g.fillStyle = 'rgba(255,255,255,.96)'; [[7, 16, 5.5], [17, 16, 5.5], [12, 12, 7], [12, 17, 6]].forEach(b => { ell(g, b[0], b[1], b[2], b[2] * 0.8); g.fill(); });
});
function lampSprite(rgb) {
  const [cvs, g] = mk(24, 24, 3), gr = g.createRadialGradient(12, 14, 0, 12, 14, 11);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(' + rgb + ',.9)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)');
  g.fillStyle = gr; g.fillRect(0, 0, 24, 24); return cvs;
}
const LAMP_B = lampSprite('120,200,255'), LAMP_P = lampSprite('255,110,200'), LAMP_C = lampSprite('110,235,255');

// ───────────── ボスの足場 ─────────────
function drawStand(kind) {
  c.fillStyle = 'rgba(120,60,100,.16)'; ell(c, 0, 26, 90, 14); c.fill();
  if (kind === 'podium') {                      // お立ち台
    c.fillStyle = '#2f4fb0'; c.beginPath(); c.moveTo(-84, -20); c.lineTo(84, -20); c.lineTo(72, 26); c.lineTo(-72, 26); c.closePath(); c.fill();
    c.fillStyle = '#fff'; c.fillRect(-81, -8, 162, 6);
    c.fillStyle = '#5f7fe0'; rr(c, -92, -31, 184, 14, 7); c.fill();
    c.fillStyle = '#ffd24d'; star(c, 0, 11, 11); c.fill();
    return;
  }
  if (kind === 'stage') {                       // ネオンのステージ
    c.fillStyle = '#3a2468'; ell(c, 0, 4, 104, 26); c.fill(); c.fillStyle = '#5a3a98'; ell(c, 0, -6, 104, 24); c.fill();
    c.globalCompositeOperation = 'lighter';
    c.lineWidth = 4; c.strokeStyle = 'rgba(255,110,210,' + (0.7 + Math.sin(T * 6) * 0.3) + ')'; ell(c, 0, -6, 100, 22); c.stroke();
    c.lineWidth = 2.5; c.strokeStyle = 'rgba(110,235,255,.8)'; ell(c, 0, -6, 78, 16); c.stroke();
    c.globalCompositeOperation = 'source-over';
    return;
  }
  const by = -8 + Math.sin(T * 1.7) * 6;
  if (kind === 'heart') {                       // ふかふかハートクッション
    c.fillStyle = '#ff8fb8'; ell(c, 0, by + 8, 98, 24); c.fill(); c.fillStyle = '#ffc3dc'; ell(c, 0, by, 98, 22); c.fill();
    c.fillStyle = '#fff'; heartPath(c, 0, by - 1, 13); c.fill();
    c.fillStyle = 'rgba(255,255,255,.6)'; ell(c, -54, by - 6, 22, 5, -0.15); c.fill();
    return;
  }
  c.fillStyle = '#fff'; [[0, 0, 96, 26], [-78, 4, 46, 20], [78, 4, 46, 20], [-36, -12, 44, 20], [40, -14, 44, 20]].forEach(b => { ell(c, b[0], b[1] + by, b[2], b[3]); c.fill(); });
  c.fillStyle = kind === 'cloud2' ? '#ffe2c8' : '#ffe3f0'; ell(c, 0, by + 12, 80, 10); c.fill();
}

// ───────────── ボスが投げてくるもの ─────────────
function drawProj(e) {
  const k = e.spr;
  c.fillStyle = 'rgba(90,60,120,.2)'; ell(c, 0, 0, 32, 8); c.fill();
  if (k === 'pill') {                           // おくすりカプセル
    c.save(); c.translate(0, -30 - Math.abs(Math.sin(T * 7 + e.ph)) * 18); c.rotate(T * 4 + e.ph);
    c.fillStyle = '#ff6b8f'; c.beginPath(); c.arc(-15, 0, 16, Math.PI / 2, Math.PI * 1.5); c.lineTo(0, -16); c.lineTo(0, 16); c.closePath(); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(15, 0, 16, -Math.PI / 2, Math.PI / 2); c.lineTo(0, 16); c.lineTo(0, -16); c.closePath(); c.fill();
    c.strokeStyle = '#a04a6a'; c.lineWidth = 3; c.beginPath(); c.moveTo(-15, -16); c.lineTo(15, -16); c.arc(15, 0, 16, -Math.PI / 2, Math.PI / 2); c.lineTo(-15, 16); c.arc(-15, 0, 16, Math.PI / 2, Math.PI * 1.5); c.closePath(); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.6)'; rr(c, -22, -11, 20, 5, 2.5); c.fill();
    c.restore();
  } else if (k === 'sign') {                    // とまれの標識
    c.save(); c.translate(0, -40 + Math.sin(T * 8 + e.ph) * 4); c.rotate(Math.sin(T * 6 + e.ph) * 0.25);
    c.fillStyle = '#ff4f5f'; c.strokeStyle = '#fff'; c.lineWidth = 4; ell(c, 0, 0, 27, 27); c.fill(); c.stroke();
    c.fillStyle = '#fff'; rr(c, -18, -6, 36, 12, 3); c.fill();
    c.restore();
  } else if (k === 'omu') {                     // オムライス
    c.save(); c.translate(0, -28 - Math.abs(Math.sin(T * 6 + e.ph)) * 10);
    c.fillStyle = '#fff'; c.strokeStyle = '#d8c8e8'; c.lineWidth = 2; ell(c, 0, 12, 38, 11); c.fill(); c.stroke();
    c.fillStyle = '#ffd24d'; c.strokeStyle = '#e0a020'; c.lineWidth = 2.5; ell(c, 0, 0, 29, 18); c.fill(); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.55)'; ell(c, -12, -8, 9, 4, -0.4); c.fill();
    c.fillStyle = '#ff3d5f'; heartPath(c, 0, -1, 8.5); c.fill();
    c.restore();
  } else if (k === 'plane') {                   // おもちゃのひこうき
    const a = art('s4_plane');
    c.save(); c.translate(0, -52 + Math.sin(T * 5 + e.ph) * 8); c.rotate(Math.sin(T * 3.2 + e.ph) * 0.22);
    if (a) { const h = 64, w = h * a.w / a.h; c.drawImage(a.img, -w / 2, -h / 2, w, h); }
    else { c.fillStyle = '#fff'; c.strokeStyle = '#7aa6e0'; c.lineWidth = 3; c.beginPath(); c.moveTo(-34, 0); c.lineTo(34, -14); c.lineTo(8, 4); c.lineTo(12, 18); c.closePath(); c.fill(); c.stroke(); }
    c.restore();
  } else {                                      // ぷんぷん雲
    c.save(); c.translate(0, -34 + Math.sin(T * 8) * 3);
    c.fillStyle = '#9a8cc0'; c.beginPath(); c.arc(-20, 4, 17, 0, TAU); c.arc(20, 4, 17, 0, TAU); c.arc(0, -8, 22, 0, TAU); c.arc(0, 8, 18, 0, TAU); c.fill();
    c.strokeStyle = '#3d2f5e'; c.lineWidth = 3; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-14, -8); c.lineTo(-5, -3); c.moveTo(14, -8); c.lineTo(5, -3); c.stroke();
    c.fillStyle = '#3d2f5e'; ell(c, -9, 2, 2.6, 3); c.fill(); ell(c, 9, 2, 2.6, 3); c.fill();
    c.beginPath(); c.arc(0, 13, 4, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
    c.restore();
  }
}
function drawCar(e) {                           // ミニパト
  const a = art('s3_car'), hop = Math.abs(Math.sin(T * 16 + e.x)) * 3;
  c.fillStyle = 'rgba(60,60,100,.26)'; ell(c, 0, 0, 68, 11); c.fill();
  if (a) { const h = 124, w = h * a.w / a.h; c.drawImage(a.img, -w / 2, -h - hop, w, h); }
  else {
    c.fillStyle = '#fff'; c.strokeStyle = '#2f3a5a'; c.lineWidth = 3; rr(c, -56, -86 - hop, 112, 62, 18); c.fill(); c.stroke();
    c.fillStyle = '#2f3a5a'; rr(c, -62, -42 - hop, 124, 40, 12); c.fill();
    c.fillStyle = '#bfe6ff'; rr(c, -42, -78 - hop, 84, 30, 9); c.fill();
    c.fillStyle = '#ffe9a0'; ell(c, -40, -24 - hop, 9, 9); c.fill(); ell(c, 40, -24 - hop, 9, 9); c.fill();
  }
  const bl = Math.sin(T * 18) > 0;                // 赤と青のランプがピコピコ
  c.globalCompositeOperation = 'lighter';
  c.drawImage(bl ? GLOW_P : GLOW_W, -52, -150 - hop, 60, 60); c.drawImage(bl ? GLOW_W : LAMP_B, -8, -150 - hop, 60, 60);
  c.globalCompositeOperation = 'source-over';
}

// ───────────── ステージ一覧 ─────────────
const GACHA = [['+20', 25, 'ノーマル'], ['×2', 35, 'レア！'], ['×3', 25, 'スーパーレア！'], ['+100', 10, 'ウルトラレア！'], ['×5', 5, 'だいあたり！！']];
const three = n => [n + '_0', n + '_1', n + '_2'];
const STAGES = [
  {
    id: 1, name: 'おとぎのくに', hint: 'ゲートで なかまを ふやして\nハートで みんなを メロメロに！',
    bgm: 'bgm', intro: 'title', fin: 'せかいじゅう メロメロ！',
    art: ['sky', 'tree_a', 'tree_b'].concat(three('g1'), three('g2'), three('g3'), three('g4'), three('boss')),
    snd: ['bgm'],
    th: {
      sky: 'sky', skyH: 300, skyY: 0, fade: [182, 226, 141], skyFb: ['#6fc3ff', '#bfe6ff', '#ffe9f3'],
      ground: ['#c4e89a', '#a9dd80', '#8fd272'], band: 'rgba(60,150,60,.075)',
      curb: '#fff6ea', road: ['#ead0e2', '#f3dcea'], line: 'rgba(190,150,180,.33)', lanes: 'tile',
      amb: { kind: 'petal', col: 'rgba(255,190,215,.9)' },
    },
    big: [{ a: 'tree_a', h: 315, vec: 1 }, { a: 'tree_a', h: 315, vec: 1 }, { a: 'tree_b', h: 315, vec: 1 }],
    pole: FLAG, small: FLOWERS.map(s => ({ s })),
    girls: [{ a: 'g1', h: 186, tsun: 'ぷいっ' }, { a: 'g2', h: 186, tsun: 'ふふん♪' }, { a: 'g3', h: 216, tsun: '…ふーん' }, { a: 'g4', h: 186, tsun: 'ねむ…' }],
    boss: {
      a: 'boss', h: 384, name: 'ツンツン姫', cutName: 'ツンツン姫', hp: [5000, 60], stand: 'cloud', move: 'sway', sway: [0.9, 105],
      cut: ['#d58be0', '#8a45c0', '#4a1f78'], atk: ['drop'], atkT: 2.3, proj: 'cloud', gates: ['×2', '+10'],
    },
    bossD: 17400,
    level: [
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
    ],
  },
  {
    id: 2, name: 'びょういん', hint: 'ナースさんは よこに うごくよ！\nよく ねらって ハートを あてよう',
    bgm: 'bgm2', intro: 'v_st2', fin: 'びょういんじゅう メロメロ！',
    art: ['bg2', 's2_tree', 's2_amb'].concat(three('n1'), three('n2'), three('n3'), three('boss2')),
    snd: ['bgm2', 'v_st2', 'boss2_in', 'boss2_atk', 'boss2_half', 'boss2_melt', 'n1_melt', 'n2_melt', 'n3_melt'],
    th: {
      sky: 'bg2', skyH: 290, skyY: -8, fade: [200, 216, 134], skyFb: ['#8fd8f0', '#d6f3f0', '#fff0f6'],
      ground: ['#c8d886', '#b0d884', '#96d07e'], band: 'rgba(60,150,60,.07)',
      curb: '#ffffff', road: ['#e2f3ed', '#f6fbf9'], line: 'rgba(110,200,175,.42)', lanes: 'tile',
      amb: { kind: 'petal', col: 'rgba(255,255,255,.9)' },
    },
    big: [{ a: 's2_tree', h: 300, dx: 10 }, { a: 's2_tree', h: 300, dx: 10 }, { a: 's2_tree', h: 270, dx: 10 }, { a: 's2_amb', h: 150 }],
    pole: POLE_HEART, small: [FLOWERS[0], FLOWERS[2], FLOWERS[0], FLOWERS[1]].map(s => ({ s })),
    girls: [{ a: 'n1', h: 186, tsun: 'しずかに！' }, { a: 'n2', h: 186, tsun: '…つぎのかた' }, { a: 'n3', h: 186, tsun: 'ふふーん' }],
    boss: {
      a: 'boss2', h: 384, name: 'キビキビ婦長', cutName: 'キビキビ\n婦長', hp: [6000, 70], stand: 'heart', move: 'sway', sway: [1.1, 112],
      cut: ['#8fe0cf', '#3bb5a0', '#1f6f66'], atk: ['drop', 'drop2'], atkT: 2.3, proj: 'pill', gates: ['×2', '+20'],
    },
    bossD: 19200,
    level: [
      { d: 900, gate: ['+5', '×2'] },
      { d: 1800, exp: 6, en: [E(-80, 0, 50, 0, 40), E(80, 1, 50, 380, 40)] },
      { d: 2900, gate: ['×2', '+3'] },
      { d: 3700, exp: 12, en: [E(-110, 2, 90, 0, 45), E(10, 0, 90, 260), E(120, 1, 90, 520, 45)] },
      { d: 4800, item: 'bone', x: 70 },
      { d: 5400, gate: ['÷2', '+10'] },
      { d: 6200, exp: 22, en: [E(-120, 1, 150, 0, 50), E(-40, 2, 150, 190), E(50, 0, 150, 380, 50), E(130, 1, 150, 570)] },
      { d: 7300, item: 'black', x: -60 },
      { d: 7900, gate: ['×3', '+15'] },
      { d: 8700, exp: 66, en: [E(-140, 0, 300, 0, 30), E(-70, 1, 300, 150), E(0, 2, 300, 300, 60), E(70, 0, 300, 450), E(140, 1, 300, 600, 30)] },
      { d: 9800, item: 'pup', x: 0 },
      { d: 10500, exp: 180, en: [E(-150, 2, 880), E(-50, 1, 880), E(50, 0, 880), E(150, 2, 880), E(-100, 0, 880, 220, 40), E(0, 1, 880, 220, 40), E(100, 2, 880, 220, 40)] },
      { d: 11500, gate: ['+20', '×2'] },
      { d: 12300, exp: 138, en: [E(-130, 1, 520, 0, 50), E(0, 0, 520, 0, 50), E(130, 2, 520, 0, 50), E(-65, 2, 520, 260), E(65, 1, 520, 260), E(0, 0, 520, 520, 80)] },
      { d: 13500, gate: ['−5', '+30'] },
      { d: 14100, item: 'black', x: 90 },
      { d: 14800, exp: 168, en: [E(-140, 0, 560), E(-70, 1, 560, 160, 30), E(0, 2, 560, 320), E(70, 0, 560, 480, 30), E(140, 1, 560, 640)] },
      { d: 16000, gate: ['×5', '+50'] },
      { d: 17000, exp: 840, en: [E(-150, 0, 1600, 0, 30), E(-50, 2, 1600), E(50, 1, 1600), E(150, 0, 1600, 0, 30), E(-100, 1, 1600, 240, 40), E(0, 2, 1600, 240), E(100, 0, 1600, 240, 40), E(0, 1, 1600, 480, 90)] },
      { d: 18200, gate: ['×2', '−10'] },
    ],
  },
  {
    id: 3, name: 'けいさつ', hint: 'ミニパトが はしってくるよ！\nサイレンが なったら よけよう',
    bgm: 'bgm3', intro: 'v_st3', fin: 'けいさつしょも メロメロ！',
    art: ['bg3', 's2_tree', 's3_koban', 's3_car'].concat(three('p1'), three('p2'), three('p3'), three('boss3')),
    snd: ['bgm3', 'v_st3', 'boss3_in', 'boss3_atk', 'boss3_half', 'boss3_melt', 'p1_melt', 'p2_melt', 'p3_melt', 's_siren'],
    th: {
      sky: 'bg3', skyH: 290, skyY: -11, fade: [214, 208, 212], skyFb: ['#6fb0f0', '#c6e0fa', '#f2f2f8'],
      ground: ['#d6d0d4', '#cdd0db', '#c0c7d6'], band: 'rgba(70,80,120,.06)',
      curb: '#f4f4f7', road: ['#858ea3', '#8e97ac'], line: 'rgba(255,255,255,.88)', lanes: 'dash', dash: [-67, 67], edge: 'rgba(255,226,122,.95)',
      amb: { kind: 'petal', col: 'rgba(190,230,140,.9)' },
    },
    big: [{ a: 's2_tree', h: 290, dx: 10 }, { a: 's3_koban', h: 215, dx: 34 }, { a: 's2_tree', h: 290, dx: 10 }, { a: 's3_car', h: 112 }, { a: 's2_tree', h: 260, dx: 10 }],
    pole: POLE_SIGNAL, small: [{ s: BUSH }, { s: BUSH }, { s: CONE, near: 1 }, { s: BUSH }],
    girls: [{ a: 'p1', h: 186, tsun: 'とまりなさい！' }, { a: 'p2', h: 186, tsun: '…あやしい' }, { a: 'p3', h: 186, tsun: 'こらーっ！' }],
    boss: {
      a: 'boss3', h: 384, name: 'ビシバシ署長', cutName: 'ビシバシ\n署長', hp: [7000, 80], stand: 'podium', move: 'sway', sway: [1.0, 120],
      cut: ['#7fa6f0', '#2f4fb0', '#1a2a6a'], atk: ['car', 'drop', 'drop', 'car', 'drop2'], atkT: 2.4, proj: 'sign', gates: ['×2', '+30'],
    },
    bossD: 19900,
    level: [
      { d: 900, gate: ['×2', '+6'] },
      { d: 1300, car: [-110] },
      { d: 2100, exp: 7, en: [E(-70, 0, 60), E(80, 1, 60, 360)] },
      { d: 3200, gate: ['+8', '×2'] },
      { d: 3800, car: [110] },
      { d: 4300, exp: 15, en: [E(-110, 2, 110), E(0, 0, 110, 250), E(110, 1, 110, 500)] },
      { d: 5400, item: 'black', x: 60 },
      { d: 6000, gate: ['×2', '÷3'] },
      { d: 6300, car: [-120, 120] },
      { d: 7100, exp: 32, en: [E(-130, 1, 220), E(-45, 2, 220, 180), E(45, 0, 220, 360), E(130, 1, 220, 540)] },
      { d: 8200, item: 'bone', x: -70 },
      { d: 8800, gate: ['+30', '×2'] },
      { d: 9100, car: [0] },
      { d: 9900, exp: 62, en: [E(-140, 0, 330), E(-70, 2, 330, 150), E(0, 1, 330, 300), E(70, 0, 330, 450), E(140, 2, 330, 600)] },
      { d: 11100, gate: ['×3', '−10'] },
      { d: 11700, item: 'pup', x: 0 },
      { d: 12300, exp: 500, en: [E(-150, 2, 1800), E(-50, 1, 1800), E(50, 0, 1800), E(150, 2, 1800), E(-100, 0, 1800, 220), E(0, 1, 1800, 220), E(100, 2, 1800, 220)] },
      { d: 13300, car: [-110, 110] },
      { d: 13700, gate: ['+50', '×2'] },
      { d: 14400, item: 'black', x: -90 },
      { d: 15000, exp: 385, en: [E(-140, 1, 1300), E(0, 0, 1300), E(140, 2, 1300), E(-70, 2, 1300, 260), E(70, 1, 1300, 260), E(0, 0, 1300, 520)] },
      { d: 16200, gate: ['×5', '+100'] },
      { d: 16500, car: [120] },
      { d: 16800, car: [-120] },
      { d: 17600, exp: 1900, en: [E(-150, 0, 3600), E(-50, 2, 3600), E(50, 1, 3600), E(150, 0, 3600), E(-100, 1, 3600, 240), E(0, 2, 3600, 240), E(100, 0, 3600, 240), E(0, 1, 3600, 480)] },
      { d: 18900, gate: ['−20', '×2'] },
    ],
  },
  {
    id: 4, name: 'ひこうき', hint: 'らんきりゅうに ながされないで！\nかぜに さからって スワイプ',
    bgm: 'bgm4', intro: 'v_st4', fin: 'そらのうえまで メロメロ！',
    art: ['bg4', 's4_cloud', 's4_balloon', 's4_plane'].concat(three('c1'), three('c2'), three('c3'), three('boss4')),
    snd: ['bgm4', 'v_st4', 'boss4_in', 'boss4_atk', 'boss4_half', 'boss4_melt', 'c1_melt', 'c2_melt', 'c3_melt', 's_wind'],
    th: {
      sky: 'bg4', skyH: 316, skyY: 0, fade: [190, 200, 226], skyFb: ['#6fa8f0', '#bcd6fa', '#ffe6e0'],
      ground: ['#bec8e2', '#d2def2', '#e6effb'], band: 'rgba(255,255,255,.3)',
      curb: '#ffffff', road: ['#e6d6f3', '#f1e4f9'], line: 'rgba(255,255,255,.95)', lanes: 'dash', dash: [0], edge: 'rgba(130,185,255,.95)',
      amb: { kind: 'wisp', col: 'rgba(255,255,255,.55)' },
    },
    big: [{ a: 's4_cloud', h: 175, dx: 34 }, { a: 's4_balloon', h: 250, fly: 250 }, { a: 's4_cloud', h: 150, dx: 20 }, { a: 's4_cloud', h: 190, dx: 40 }, { a: 's4_balloon', h: 210, fly: 330 }],
    pole: POLE_SOCK, small: [{ s: LAMP_B, near: 1, add: 1 }, { s: PUFF }, { s: LAMP_B, near: 1, add: 1 }, { s: PUFF }],
    girls: [{ a: 'c1', h: 186, tsun: 'こちらへどうぞ' }, { a: 'c2', h: 186, tsun: 'むぅ…' }, { a: 'c3', h: 186, tsun: 'ちっちっち' }],
    boss: {
      a: 'boss4', h: 384, name: 'テキパキチーフ', cutName: 'テキパキ\nチーフ', hp: [8000, 90], stand: 'cloud2', move: 'sway', sway: [0.8, 125],
      cut: ['#8fd8ff', '#3a9ae0', '#1f5aa0'], atk: ['plane', 'drop', 'gust', 'plane', 'drop2'], atkT: 2.3, proj: 'plane', gates: ['×2', '+50'],
    },
    bossD: 19400,
    level: [
      { d: 900, gate: ['+8', '×3'] },
      { d: 1400, wind: 1, len: 900 },
      { d: 1900, exp: 9, en: [E(-80, 0, 80, 0, 30), E(70, 1, 80, 360, 30)] },
      { d: 3000, gate: ['×2', '+5'] },
      { d: 3700, exp: 18, en: [E(-110, 2, 130, 0, 40), E(0, 0, 130, 250), E(110, 1, 130, 500, 40)] },
      { d: 4600, wind: -1, len: 1000 },
      { d: 5400, gate: ['÷2', '×2'] },
      { d: 6000, item: 'black', x: 70 },
      { d: 6700, exp: 36, en: [E(-130, 1, 240, 0, 40), E(-45, 2, 240, 180), E(45, 0, 240, 360, 40), E(130, 1, 240, 540)] },
      { d: 7800, item: 'bone', x: -60 },
      { d: 8400, gate: ['×3', '+20'] },
      { d: 8900, wind: 1, len: 1100 },
      { d: 9300, exp: 110, en: [E(-140, 0, 560), E(-70, 2, 560, 150, 30), E(0, 1, 560, 300), E(70, 0, 560, 450, 30), E(140, 2, 560, 600)] },
      { d: 10600, gate: ['+50', '×2'] },
      { d: 11200, item: 'pup', x: 0 },
      { d: 11900, exp: 560, en: [E(-150, 2, 2100), E(-50, 1, 2100), E(50, 0, 2100), E(150, 2, 2100), E(-100, 0, 2100, 220, 40), E(0, 1, 2100, 220), E(100, 2, 2100, 220, 40)] },
      { d: 12700, wind: -1, len: 1100 },
      { d: 13500, gate: ['−20', '×2'] },
      { d: 14100, item: 'black', x: -80 },
      { d: 14800, exp: 445, en: [E(-140, 1, 1500, 0, 30), E(0, 0, 1500), E(140, 2, 1500, 0, 30), E(-70, 2, 1500, 260), E(70, 1, 1500, 260), E(0, 0, 1500, 520, 80)] },
      { d: 16000, gate: ['×5', '+100'] },
      { d: 17100, exp: 2200, en: [E(-150, 0, 4200), E(-50, 2, 4200), E(50, 1, 4200), E(150, 0, 4200), E(-100, 1, 4200, 240, 40), E(0, 2, 4200, 240), E(100, 0, 4200, 240, 40), E(0, 1, 4200, 480)] },
      { d: 17800, wind: 1, len: 900 },
      { d: 18400, gate: ['×2', '÷2'] },
    ],
  },
  {
    id: 5, name: 'あきはばら', hint: '「？」ゲートは ガチャ！\nなにが でるかは おたのしみ',
    bgm: 'bgm5', intro: 'v_st5', fin: 'アキバじゅう メロメロ！',
    art: ['bg5', 's5_sign', 's5_gacha'].concat(three('m1'), three('m2'), three('m3'), three('boss5')),
    snd: ['bgm5', 'v_st5', 'boss5_in', 'boss5_atk', 'boss5_half', 'boss5_melt', 'm1_melt', 'm2_melt', 'm3_melt', 's_gacha', 's_beam', 'v_allclear'],
    th: {
      sky: 'bg5', skyH: 280, skyY: -44, fade: [90, 52, 100], skyFb: ['#3a2468', '#a04a9a', '#ff9ac0'],
      ground: ['#5a3464', '#3d2858', '#2a1e48'], band: 'rgba(255,120,220,.05)',
      curb: '#7a48b8', road: ['#463670', '#4f3e7c'], line: 'rgba(120,230,255,.4)', lanes: 'tile', edge: 'rgba(255,170,235,.9)', edgeAdd: 1,
      amb: { kind: 'pixel', cols: ['#ff7fd0', '#6be6ff', '#ffe36e'] }, dark: 1,
    },
    big: [{ a: 's5_sign', h: 320 }, { a: 's5_gacha', h: 200 }, { a: 's5_sign', h: 290 }, { a: 's5_sign', h: 320 }, { a: 's5_gacha', h: 180 }],
    pole: POLE_NEON, small: [{ s: LAMP_P, near: 1, add: 1 }, { s: LAMP_C, near: 1, add: 1 }, { s: LAMP_P, near: 1, add: 1 }, { s: LAMP_C, near: 1, add: 1 }],
    girls: [{ a: 'm1', h: 186, tsun: 'べ、べつに…' }, { a: 'm2', h: 186, tsun: '…いらっしゃいませ' }, { a: 'm3', h: 186, tsun: 'にゃふふ' }],
    boss: {
      a: 'boss5', h: 384, name: 'カンペキメイド長', cutName: 'カンペキ\nメイド長', hp: [10000, 110], stand: 'stage', move: 'step',
      cut: ['#c98bd0', '#6a2a7a', '#3a1048'], atk: ['beam', 'drop', 'beam2', 'drop2', 'beam'], atkT: 2.5, proj: 'omu', gates: ['×2', '？'],
    },
    bossD: 20100,
    level: [
      { d: 900, gate: ['×3', '+9'] },
      { d: 1800, exp: 10, en: [E(-80, 0, 90), E(80, 1, 90, 360)] },
      { d: 2900, gate: ['+10', '？'] },
      { d: 3700, exp: 20, en: [E(-110, 2, 150), E(0, 0, 150, 250), E(110, 1, 150, 500)] },
      { d: 4800, item: 'black', x: -60 },
      { d: 5400, gate: ['×2', '+15'] },
      { d: 6100, exp: 42, en: [E(-130, 1, 270), E(-45, 2, 270, 180), E(45, 0, 270, 360), E(130, 1, 270, 540)] },
      { d: 7200, item: 'bone', x: 70 },
      { d: 7800, gate: ['？', '×2'] },
      { d: 8500, exp: 84, en: [E(-140, 0, 430), E(-70, 2, 430, 150), E(0, 1, 430, 300), E(70, 0, 430, 450), E(140, 2, 430, 600)] },
      { d: 9700, gate: ['−10', '×3'] },
      { d: 10300, item: 'pup', x: 0 },
      { d: 11000, exp: 640, en: [E(-150, 2, 2400), E(-50, 1, 2400), E(50, 0, 2400), E(150, 2, 2400), E(-100, 0, 2400, 220), E(0, 1, 2400, 220), E(100, 2, 2400, 220)] },
      { d: 12100, gate: ['？', '？'] },
      { d: 12800, item: 'black', x: 90 },
      { d: 13500, exp: 500, en: [E(-140, 1, 1700), E(0, 0, 1700), E(140, 2, 1700), E(-70, 2, 1700, 260), E(70, 1, 1700, 260), E(0, 0, 1700, 520)] },
      { d: 14700, gate: ['×5', '+100'] },
      { d: 15700, exp: 2500, en: [E(-150, 0, 4800), E(-50, 2, 4800), E(50, 1, 4800), E(150, 0, 4800), E(-100, 1, 4800, 240), E(0, 2, 4800, 240), E(100, 0, 4800, 240), E(0, 1, 4800, 480)] },
      { d: 17000, gate: ['÷2', '×2'] },
      { d: 17800, exp: 5000, en: [E(-160, 0, 6500), E(160, 1, 6500), E(-120, 2, 6500, 130), E(120, 0, 6500, 130), E(-80, 1, 6500, 260), E(80, 2, 6500, 260), E(-40, 0, 6500, 390), E(40, 1, 6500, 390), E(0, 2, 6500, 520)] },
      { d: 19100, gate: ['×2', '？'] },
    ],
  },
];
