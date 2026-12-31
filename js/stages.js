'use strict';
// ───────────── ステージごとの素材とデータ ─────────────
// 敵: E(x, 種類, 体力, 奥へのずれ, 横にうごく幅, ドロンと場所をかえる)
const E = (x, type, hp, dz, mv, tp) => ({ x, type, hp, dz: dz || 0, mv: mv || 0, tp: tp || 0 });
// よく使うならび（体力 hp、横にうごく幅 mv、ドロン tp）
const ROW2 = (hp, mv, tp) => [E(-80, 0, hp, 0, mv, tp), E(80, 1, hp, 360, mv, tp)];
const ROW3 = (hp, mv, tp) => [E(-110, 2, hp, 0, mv, tp), E(0, 0, hp, 250), E(110, 1, hp, 500, mv, tp)];
const ROW4 = (hp, mv, tp) => [E(-130, 1, hp, 0, mv, tp), E(-45, 2, hp, 180), E(45, 0, hp, 360, mv, tp), E(130, 1, hp, 540)];
const ROW5 = (hp, mv, tp) => [E(-140, 0, hp), E(-70, 2, hp, 150, mv, tp), E(0, 1, hp, 300), E(70, 0, hp, 450, mv, tp), E(140, 2, hp, 600)];
const ROW6 = (hp, mv, tp) => [E(-140, 1, hp, 0, mv, tp), E(0, 0, hp), E(140, 2, hp, 0, mv, tp), E(-70, 2, hp, 260), E(70, 1, hp, 260), E(0, 0, hp, 520, mv, tp)];
const ROW7 = (hp, mv, tp) => [E(-150, 2, hp), E(-50, 1, hp), E(50, 0, hp), E(150, 2, hp), E(-100, 0, hp, 220, mv, tp), E(0, 1, hp, 220), E(100, 2, hp, 220, mv, tp)];
const ROW8 = (hp, mv, tp) => [E(-150, 0, hp), E(-50, 2, hp), E(50, 1, hp), E(150, 0, hp), E(-100, 1, hp, 240, mv, tp), E(0, 2, hp, 240), E(100, 0, hp, 240, mv, tp), E(0, 1, hp, 480)];
const ROW9 = hp => [E(-160, 0, hp), E(160, 1, hp), E(-120, 2, hp, 130), E(120, 0, hp, 130), E(-80, 1, hp, 260), E(80, 2, hp, 260), E(-40, 0, hp, 390), E(40, 1, hp, 390), E(0, 2, hp, 520)];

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

const POLE_HOLO = poleSprite(g => {             // サイバー：ホログラムの柱
  g.fillStyle = '#232a55'; rr(g, -3, -116, 6, 116, 3); g.fill();
  g.fillStyle = '#6be6ff'; for (let i = 0; i < 4; i++) g.fillRect(-3, -24 - i * 26, 6, 3);
  g.shadowColor = '#6be6ff'; g.shadowBlur = 9; g.strokeStyle = '#c4f6ff'; g.lineWidth = 3;
  g.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 16, -127 + Math.sin(a) * 16); } g.closePath(); g.stroke();
  g.shadowColor = '#ff5fc0'; g.fillStyle = '#ffa6e6'; heartPath(g, 0, -126, 6.5); g.fill(); g.shadowBlur = 0;
});
const POLE_CHOCHIN = poleSprite(g => {          // 妖怪：ちょうちん
  g.fillStyle = '#6a3a2a'; rr(g, -3, -134, 6, 134, 3); g.fill(); rr(g, -3, -134, 25, 5, 2.5); g.fill();
  g.strokeStyle = '#3a2420'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(16, -130); g.lineTo(16, -122); g.stroke();
  g.shadowColor = '#ffb040'; g.shadowBlur = 10; g.fillStyle = '#ff5a3a'; ell(g, 16, -106, 11, 15); g.fill(); g.shadowBlur = 0;
  g.strokeStyle = 'rgba(160,30,20,.5)'; g.lineWidth = 1.2; for (let i = -2; i <= 2; i++) { g.beginPath(); g.ellipse(16, -106 + i * 5, 11 * Math.sqrt(1 - i * i / 9.5), 1.6, 0, 0, Math.PI); g.stroke(); }
  g.fillStyle = '#3a2420'; rr(g, 10, -123, 12, 4, 1.5); g.fill(); rr(g, 10, -93, 12, 4, 1.5); g.fill();
  g.fillStyle = 'rgba(255,240,180,.75)'; ell(g, 12, -110, 3, 6); g.fill();
});
const POLE_CANE = poleSprite(g => {             // お菓子：キャンディケイン
  const path = () => { g.beginPath(); g.moveTo(0, -5); g.lineTo(0, -116); g.arc(11, -116, 11, Math.PI, 0); g.lineTo(22, -104); };
  g.lineCap = 'round'; g.lineWidth = 12; g.strokeStyle = 'rgba(200,110,140,.5)'; path(); g.stroke();
  g.lineWidth = 9; g.strokeStyle = '#fff'; path(); g.stroke();
  g.lineCap = 'butt'; g.strokeStyle = '#ff5f8f'; g.setLineDash([8, 10]); path(); g.stroke(); g.setLineDash([]);
});
const POLE_ICE = poleSprite(g => {              // 北国：雪のつもった街灯
  g.fillStyle = '#5a7aa8'; rr(g, -3, -120, 6, 120, 3); g.fill();
  g.shadowColor = '#fff0b0'; g.shadowBlur = 10; g.fillStyle = '#ffe9a0'; rr(g, -9, -138, 18, 22, 5); g.fill(); g.shadowBlur = 0;
  g.strokeStyle = '#5a7aa8'; g.lineWidth = 2.5; rr(g, -9, -138, 18, 22, 5); g.stroke();
  g.fillStyle = '#fff'; ell(g, 0, -139, 13, 5); g.fill(); ell(g, 0, -2, 11, 4); g.fill();
});
const POLE_TIKI = poleSprite(g => {             // 南国：たいまつ
  g.fillStyle = '#b07a48'; rr(g, -3, -112, 6, 112, 3); g.fill();
  g.fillStyle = '#8a5a30'; for (let i = 0; i < 4; i++) g.fillRect(-3, -30 - i * 24, 6, 2.5);
  g.fillStyle = '#d6a05a'; g.beginPath(); g.moveTo(-10, -126); g.lineTo(10, -126); g.lineTo(5, -109); g.lineTo(-5, -109); g.closePath(); g.fill();
  g.shadowColor = '#ffb040'; g.shadowBlur = 10;
  g.fillStyle = '#ff8a2a'; g.beginPath(); g.moveTo(0, -145); g.quadraticCurveTo(12, -133, 6, -125); g.lineTo(-6, -125); g.quadraticCurveTo(-12, -133, 0, -145); g.fill();
  g.shadowBlur = 0; g.fillStyle = '#ffe36e'; g.beginPath(); g.moveTo(0, -138); g.quadraticCurveTo(5, -131, 3, -126); g.lineTo(-3, -126); g.quadraticCurveTo(-5, -131, 0, -138); g.fill();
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
const LAMP_B = lampSprite('120,200,255'), LAMP_P = lampSprite('255,110,200'), LAMP_C = lampSprite('110,235,255'), LAMP_O = lampSprite('255,170,70');
const gumSprite = col => smallSprite(g => {     // グミ
  g.fillStyle = 'rgba(120,70,60,.18)'; ell(g, 12, 21, 8, 2.5); g.fill();
  g.fillStyle = col; g.beginPath(); g.moveTo(4, 20); g.quadraticCurveTo(4, 5, 12, 5); g.quadraticCurveTo(20, 5, 20, 20); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,.6)'; ell(g, 9, 10, 2.2, 3.5, -0.4); g.fill();
});
const GUM_P = gumSprite('#ff8fb8'), GUM_G = gumSprite('#7fdcb0'), GUM_Y = gumSprite('#ffd24d');
const MOMIJI = smallSprite(g => {               // もみじのしげみ
  g.fillStyle = '#c8402a'; [[8, 16, 6], [16, 16, 6], [12, 12, 7]].forEach(b => { ell(g, b[0], b[1], b[2], b[2] * 0.85); g.fill(); });
  g.fillStyle = '#ff8a3a'; ell(g, 10.5, 10.5, 3.5, 2.5); g.fill(); g.fillStyle = '#ffc04a'; ell(g, 16, 14, 2.2, 1.8); g.fill();
});
const CRYSTAL = smallSprite(g => {              // こおりのかけら
  g.fillStyle = '#9fdcff'; g.beginPath(); g.moveTo(12, 2); g.lineTo(17, 12); g.lineTo(14, 21); g.lineTo(10, 21); g.lineTo(7, 12); g.closePath(); g.fill();
  g.fillStyle = '#e6f8ff'; g.beginPath(); g.moveTo(12, 2); g.lineTo(13.5, 12); g.lineTo(11, 21); g.lineTo(10, 21); g.lineTo(7, 12); g.closePath(); g.fill();
  g.fillStyle = '#bfeaff'; g.beginPath(); g.moveTo(19, 11); g.lineTo(22, 17); g.lineTo(20, 21); g.lineTo(17, 21); g.lineTo(17, 15); g.closePath(); g.fill();
});
const SHELL = smallSprite(g => {                // かいがら
  g.fillStyle = '#ffb6c8'; g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(12, 20); g.lineTo(4, 13); g.arc(12, 13, 8, Math.PI, 0); g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = 'rgba(230,110,140,.7)'; g.lineWidth = 1; g.beginPath(); for (let i = -2; i <= 2; i++) { g.moveTo(12, 20); g.lineTo(12 + i * 3.4, 6.5 + Math.abs(i) * 1.6); } g.stroke();
});
const HIBI = smallSprite(g => {                 // ハイビスカス
  g.fillStyle = '#4fae5a'; ell(g, 6, 18, 5, 2.5, -0.5); g.fill(); ell(g, 18, 18, 5, 2.5, 0.5); g.fill();
  g.fillStyle = '#ff4f6f'; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * TAU / 5; ell(g, 12 + Math.cos(a) * 5, 11 + Math.sin(a) * 5, 4.6, 4.6); g.fill(); }
  g.fillStyle = '#ffe066'; ell(g, 12, 11, 2.6, 2.6); g.fill();
});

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
  if (kind === 'holo') {                        // ホログラムの円盤
    c.fillStyle = '#141a40'; ell(c, 0, 4, 104, 26); c.fill(); c.fillStyle = '#232c66'; ell(c, 0, -6, 104, 24); c.fill();
    c.globalCompositeOperation = 'lighter';
    c.lineWidth = 4; c.strokeStyle = 'rgba(110,235,255,' + (0.7 + Math.sin(T * 6) * 0.3) + ')'; ell(c, 0, -6, 100, 22); c.stroke();
    c.lineWidth = 2.5; c.strokeStyle = 'rgba(255,110,210,.8)'; c.setLineDash([14, 10]); c.lineDashOffset = -T * 40; ell(c, 0, -6, 76, 16); c.stroke(); c.setLineDash([]);
    c.globalCompositeOperation = 'source-over';
    return;
  }
  if (kind === 'cake') {                        // ケーキの台
    c.fillStyle = '#f2b878'; rr(c, -86, -14, 172, 42, 12); c.fill();
    c.fillStyle = '#ff9ec4'; c.fillRect(-86, 2, 172, 7);
    c.fillStyle = '#fff'; rr(c, -92, -36, 184, 28, 14); c.fill();
    for (let i = 0; i < 6; i++) { ell(c, -75 + i * 30, -10, 10, 9 + (i % 2) * 6); c.fill(); }
    c.fillStyle = '#ff4f6f'; [-66, -22, 22, 66].forEach(x => { ell(c, x, -38, 9, 8); c.fill(); });
    c.fillStyle = 'rgba(255,255,255,.7)'; [-69, -25, 19, 63].forEach(x => { ell(c, x, -41, 2.5, 2); c.fill(); });
    return;
  }
  if (kind === 'ice') {                         // こおりの台
    c.fillStyle = '#7fc4f0'; c.beginPath(); c.moveTo(-94, -14); c.lineTo(94, -14); c.lineTo(70, 26); c.lineTo(-70, 26); c.closePath(); c.fill();
    c.fillStyle = '#d6f2ff'; c.beginPath(); c.moveTo(-94, -14); c.lineTo(-62, -30); c.lineTo(62, -30); c.lineTo(94, -14); c.lineTo(62, -4); c.lineTo(-62, -4); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.moveTo(-50, -26); c.lineTo(-18, -26); c.lineTo(-30, -10); c.lineTo(-60, -10); c.closePath(); c.fill();
    c.fillStyle = '#a8dcf8'; c.beginPath(); c.moveTo(-30, 26); c.lineTo(-22, -4); c.lineTo(-8, 26); c.closePath(); c.fill(); c.beginPath(); c.moveTo(24, 26); c.lineTo(38, -4); c.lineTo(48, 26); c.closePath(); c.fill();
    return;
  }
  const by = -8 + Math.sin(T * 1.7) * 6;
  if (kind === 'surf') {                        // 波のりサーフボード
    c.fillStyle = '#5fcfe6'; [[-66, 12, 46, 15], [0, 16, 62, 17], [66, 12, 46, 15]].forEach(b => { ell(c, b[0], b[1] + by, b[2], b[3]); c.fill(); });
    c.fillStyle = '#fff'; [[-78, 4, 20, 8], [-30, 8, 24, 8], [34, 8, 24, 8], [80, 4, 20, 8]].forEach(b => { ell(c, b[0], b[1] + by, b[2], b[3]); c.fill(); });
    c.save(); c.translate(0, by - 6); c.rotate(Math.sin(T * 1.7) * 0.03);
    c.fillStyle = '#ffd24d'; c.strokeStyle = '#fff'; c.lineWidth = 4; ell(c, 0, 0, 106, 15); c.fill(); c.stroke();
    c.fillStyle = '#ff7a5a'; rr(c, -62, -3.5, 124, 7, 3.5); c.fill();
    c.restore();
    return;
  }
  if (kind === 'heart') {                       // ふかふかハートクッション
    c.fillStyle = '#ff8fb8'; ell(c, 0, by + 8, 98, 24); c.fill(); c.fillStyle = '#ffc3dc'; ell(c, 0, by, 98, 22); c.fill();
    c.fillStyle = '#fff'; heartPath(c, 0, by - 1, 13); c.fill();
    c.fillStyle = 'rgba(255,255,255,.6)'; ell(c, -54, by - 6, 22, 5, -0.15); c.fill();
    return;
  }
  c.fillStyle = kind === 'kumo' ? '#e2d2fa' : '#fff'; [[0, 0, 96, 26], [-78, 4, 46, 20], [78, 4, 46, 20], [-36, -12, 44, 20], [40, -14, 44, 20]].forEach(b => { ell(c, b[0], b[1] + by, b[2], b[3]); c.fill(); });
  c.fillStyle = kind === 'kumo' ? '#b89ae8' : kind === 'cloud2' ? '#ffe2c8' : '#ffe3f0'; ell(c, 0, by + 12, 80, 10); c.fill();
  if (kind === 'kumo') {                        // 妖怪の雲には きつね火
    c.globalCompositeOperation = 'lighter';
    for (let s = -1; s <= 1; s += 2) { const fy = by - 26 + Math.sin(T * 3 + s) * 7; c.drawImage(LAMP_C, s * 104 - 30, fy - 30, 60, 60); }
    c.globalCompositeOperation = 'source-over';
  }
}
// 足場のぶん、ボスが立つ高さ（書いていない足場は ふわふわ浮く）
const STAND_FL = { podium: 31, stage: 12, holo: 12, cake: 36, ice: 20 };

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
  } else if (k === 'drone') {                   // みまわりドローン
    const a = art('s6_drone');
    c.save(); c.translate(0, -54 + Math.sin(T * 6 + e.ph) * 7); c.rotate(Math.sin(T * 4 + e.ph) * 0.12);
    if (a) { const h = 62, w = h * a.w / a.h; c.drawImage(a.img, -w / 2, -h / 2, w, h); }
    else { c.fillStyle = '#e8f4ff'; c.strokeStyle = '#2a6fd0'; c.lineWidth = 3; ell(c, 0, 0, 30, 18); c.fill(); c.stroke(); c.fillStyle = '#ff5fc0'; ell(c, 0, 2, 8, 8); c.fill(); }
    c.restore();
  } else if (k === 'wisp') {                    // ひとだま
    c.save(); c.translate(0, -46 + Math.sin(T * 5 + e.ph) * 8);
    c.globalCompositeOperation = 'lighter'; c.drawImage(LAMP_C, -60, -62, 120, 120); c.globalCompositeOperation = 'source-over';
    const sw = Math.sin(T * 9 + e.ph) * 9;
    c.fillStyle = '#8fe8ff'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(sw, -52); c.quadraticCurveTo(26, -22, 24, 0); c.arc(0, 0, 24, 0, Math.PI); c.quadraticCurveTo(-26, -22, sw, -52); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#e6fbff'; ell(c, 0, 4, 15, 14); c.fill();
    c.fillStyle = '#3d4f8e'; ell(c, -8, 0, 3, 4); c.fill(); ell(c, 8, 0, 3, 4); c.fill();
    c.strokeStyle = '#3d4f8e'; c.lineWidth = 2.5; c.lineCap = 'round'; c.beginPath(); c.arc(0, 8, 4.5, 0.15, Math.PI - 0.15); c.stroke();
    c.restore();
  } else if (k === 'lantern') {                 // ちょうちんおばけ
    c.save(); c.translate(0, -44 + Math.sin(T * 7 + e.ph) * 6); c.rotate(Math.sin(T * 5 + e.ph) * 0.2);
    c.fillStyle = '#ff5a3a'; c.strokeStyle = '#fff'; c.lineWidth = 3; ell(c, 0, 0, 25, 31); c.fill(); c.stroke();
    c.strokeStyle = 'rgba(170,40,25,.5)'; c.lineWidth = 2; for (let i = -2; i <= 2; i++) { c.beginPath(); c.ellipse(0, i * 10, 25 * Math.sqrt(1 - i * i / 9.6), 3, 0, 0, Math.PI); c.stroke(); }
    c.fillStyle = '#3a2420'; rr(c, -13, -37, 26, 8, 3); c.fill(); rr(c, -13, 29, 26, 8, 3); c.fill();
    c.fillStyle = '#fff'; ell(c, 0, -7, 10, 10); c.fill(); c.fillStyle = '#3a2420'; ell(c, 1.5, -6, 4.5, 5.5); c.fill();
    c.fillStyle = '#ff9ab0'; rr(c, -6, 9, 12, 17, 6); c.fill();
    c.restore();
  } else if (k === 'macaron') {                 // マカロン
    c.save(); c.translate(0, -30 - Math.abs(Math.sin(T * 7 + e.ph)) * 16); c.rotate(Math.sin(T * 5 + e.ph) * 0.3);
    c.strokeStyle = '#fff'; c.lineWidth = 3;
    c.fillStyle = '#ff9ec4'; rr(c, -28, -22, 56, 20, 10); c.fill(); c.stroke(); rr(c, -28, 2, 56, 20, 10); c.fill(); c.stroke();
    c.fillStyle = '#fff6e0'; rr(c, -25, -5, 50, 10, 5); c.fill();
    c.fillStyle = 'rgba(255,255,255,.6)'; ell(c, -12, -15, 9, 3, -0.2); c.fill();
    c.restore();
  } else if (k === 'donut') {                   // ころがるドーナツ
    c.save(); c.translate(0, -50); c.rotate((T - e.born) * 5 + e.ph);
    const ring = (r0, r1, col) => { c.beginPath(); c.arc(0, 0, r0, 0, TAU); c.arc(0, 0, r1, 0, TAU, true); c.fillStyle = col; c.fill('evenodd'); };
    ring(51, 15, '#fff'); ring(47, 18, '#e6a45a'); ring(42, 22, '#ff8fc0');
    [['#fff', 0], ['#6be6ff', 1], ['#ffe36e', 2], ['#fff', 3], ['#b58cff', 4], ['#ffe36e', 5], ['#6be6ff', 6]].forEach(q => { c.save(); c.rotate(q[1] * 0.9); c.translate(32, 0); c.rotate(q[1] * 1.7); c.fillStyle = q[0]; rr(c, -5, -1.8, 10, 3.6, 1.8); c.fill(); c.restore(); });
    c.restore();
  } else if (k === 'snow') {                    // ゆきだま
    c.save(); c.translate(0, -30 - Math.abs(Math.sin(T * 6 + e.ph)) * 12);
    c.fillStyle = '#fff'; c.strokeStyle = '#9ec4ea'; c.lineWidth = 3; ell(c, 0, 0, 28, 28); c.fill(); c.stroke();
    c.fillStyle = 'rgba(160,205,245,.55)'; c.beginPath(); c.arc(0, 0, 26, 0.2, Math.PI - 0.5); c.arc(-4, -8, 25, Math.PI - 0.9, 0.5, true); c.closePath(); c.fill();
    c.strokeStyle = '#3d4f8e'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(-13, -8); c.lineTo(-5, -4); c.moveTo(13, -8); c.lineTo(5, -4); c.stroke();
    c.fillStyle = '#3d4f8e'; ell(c, -8, 1, 2.6, 3); c.fill(); ell(c, 8, 1, 2.6, 3); c.fill();
    c.restore();
  } else if (k === 'coco') {                    // ココナッツ
    c.save(); c.translate(0, -30 - Math.abs(Math.sin(T * 6 + e.ph)) * 20); c.rotate(T * 3 + e.ph);
    c.fillStyle = '#8a5a34'; c.strokeStyle = '#fff'; c.lineWidth = 3; ell(c, 0, 0, 27, 25); c.fill(); c.stroke();
    c.fillStyle = '#6a4024'; [[-7, -6], [7, -6], [0, 5]].forEach(q => { ell(c, q[0], q[1], 3.4, 3.4); c.fill(); });
    c.fillStyle = 'rgba(255,255,255,.3)'; ell(c, -11, -13, 8, 4, -0.6); c.fill();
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

// キャンディ（お菓子の国でひろうと なかまがふえる）
const CANDY_COLS = [['#ff7fb0', '#ffd0e2'], ['#5fd0b8', '#d0f6ec'], ['#ffb82e', '#fff0b8'], ['#a57cff', '#e6d8ff']];
function drawCandy(e) {
  const col = CANDY_COLS[e.ci % 4];
  c.fillStyle = 'rgba(120,60,100,.16)'; ell(c, 0, 0, 22, 6); c.fill();
  c.save(); c.translate(0, -42 + Math.sin(T * 5 + e.ci) * 6); c.rotate(Math.sin(T * 3 + e.ci * 2) * 0.3);
  c.globalCompositeOperation = 'lighter'; c.globalAlpha *= 0.7; c.drawImage(GLOW_W, -52, -52, 104, 104); c.globalAlpha /= 0.7; c.globalCompositeOperation = 'source-over';
  c.strokeStyle = '#fff'; c.lineWidth = 3; c.lineJoin = 'round'; c.fillStyle = col[1];
  for (let s = -1; s <= 1; s += 2) { c.beginPath(); c.moveTo(s * 15, 0); c.lineTo(s * 34, -13); c.lineTo(s * 34, 13); c.closePath(); c.fill(); c.stroke(); }
  c.fillStyle = col[0]; ell(c, 0, 0, 20, 17); c.fill(); c.stroke();
  c.strokeStyle = col[1]; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, 9, -0.6, 2.4); c.stroke();
  c.fillStyle = 'rgba(255,255,255,.75)'; ell(c, -8, -8, 5, 3, -0.5); c.fill();
  c.restore();
}
// 大波（南国）。すきま e.gap のところだけ通れる
const WAVE_GAP = 68;
function drawWave(e) {
  const top = x => -80 - Math.sin(x * 0.07 + T * 5) * 9 - Math.abs(Math.sin(x * 0.035 - T * 2.2)) * 22;
  const gr = c.createLinearGradient(0, -112, 0, 0); gr.addColorStop(0, '#b6f2f8'); gr.addColorStop(0.45, '#4fc6e6'); gr.addColorStop(1, '#2a8fd0');
  const seg = (x0, x1) => {
    if (x1 - x0 < 14) return;
    c.beginPath(); c.moveTo(x0, 8);
    for (let x = x0; x < x1; x += 14) c.lineTo(x, top(x));
    c.lineTo(x1, top(x1)); c.lineTo(x1, 8); c.closePath(); c.fillStyle = gr; c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 12; c.lineCap = c.lineJoin = 'round';
    c.beginPath(); c.moveTo(x0, top(x0)); for (let x = x0 + 14; x < x1; x += 14) c.lineTo(x, top(x)); c.lineTo(x1, top(x1)); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.5)'; for (let x = x0 + 22; x < x1 - 8; x += 44) { ell(c, x, -36 + Math.sin(x + T * 4) * 6, 10, 4); c.fill(); }
    c.fillStyle = '#fff'; for (let x = x0 + 8; x < x1; x += 30) { ell(c, x, 5, 17, 6 + Math.sin(x + T * 6) * 1.5); c.fill(); }
  };
  const g = e.gw || WAVE_GAP; seg(-ROAD - 14, e.gap - g); seg(e.gap + g, ROAD + 14);          // どっかんで すきまが ひろがることがある
  if (!e.done) { const b = Math.sin(realT * 10) * 5; txt(c, '▼', e.gap, -96 + b, 46, '#fff36e', '#e07a00', 8); txt(c, 'ここ！', e.gap, -142 + b, 25, '#fff', '#e07a00', 6); }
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
      a: 'boss', h: 384, name: 'ツンツン姫', cutName: 'ツンツン姫', hp: [5000, 105], stand: 'cloud', move: 'sway', sway: [0.9, 105],
      cut: ['#d58be0', '#8a45c0', '#4a1f78'], atk: ['drop'], atkT: 2.3, proj: 'cloud', gates: ['×2', '+10'],
    },
    bossD: 17400,
    level: [
      { d: 1000, gate: ['+3', '×2'] },
      { d: 1900, exp: 2, en: [E(-70, 0, 40), E(80, 1, 40, 380)] },
      { d: 3000, gate: ['×2', '+3'] },
      { d: 3800, exp: 4, en: [E(-110, 2, 80), E(10, 3, 80, 260), E(120, 0, 80, 520)] },
      { d: 4900, item: 'black', x: 60 },
      { d: 5500, gate: ['−3', '+10'] },
      { d: 6300, exp: 9, en: [E(-130, 1, 130), E(-40, 2, 130, 180), E(60, 3, 130, 360), E(140, 0, 130, 540)] },
      { d: 7400, item: 'bone', x: -70 },
      { d: 8000, gate: ['×2', '÷2'] },
      { d: 8800, exp: 21, en: [E(-140, 0, 200), E(-70, 1, 200, 150), E(0, 2, 200, 300), E(70, 3, 200, 450), E(140, 1, 200, 600)] },
      { d: 9900, item: 'pup', x: 0 },
      { d: 10600, exp: 51, en: [E(-150, 2, 500), E(-50, 1, 500), E(50, 0, 500), E(150, 3, 500), E(-100, 0, 500, 220), E(0, 3, 500, 220), E(100, 2, 500, 220)] },
      { d: 11600, gate: ['+10', '×4'] },
      { d: 12300, item: 'black', x: -90 },
      { d: 13000, exp: 205, en: [E(-140, 1, 450), E(0, 0, 450), E(140, 2, 450), E(-70, 3, 450, 260), E(70, 1, 450, 260), E(0, 2, 450, 520)] },
      { d: 14200, gate: ['×5', '+20'] },
      { d: 15200, exp: 950, en: [E(-150, 0, 1400), E(-50, 3, 1400), E(50, 1, 1400), E(150, 2, 1400), E(-100, 2, 1400, 240), E(0, 0, 1400, 240), E(100, 3, 1400, 240), E(0, 1, 1400, 480)] },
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
      a: 'boss2', h: 384, name: 'キビキビ婦長', cutName: 'キビキビ\n婦長', hp: [6000, 120], stand: 'heart', move: 'sway', sway: [1.1, 112],
      cut: ['#8fe0cf', '#3bb5a0', '#1f6f66'], atk: ['drop', 'drop2'], atkT: 2.3, proj: 'pill', gates: ['×2', '+20'],
    },
    bossD: 19200,
    level: [
      { d: 900, gate: ['+5', '×2'] },
      { d: 1800, exp: 7, en: [E(-80, 0, 50, 0, 40), E(80, 1, 50, 380, 40)] },
      { d: 2900, gate: ['×2', '+3'] },
      { d: 3700, exp: 14, en: [E(-110, 2, 90, 0, 45), E(10, 0, 90, 260), E(120, 1, 90, 520, 45)] },
      { d: 4800, item: 'bone', x: 70 },
      { d: 5400, gate: ['÷2', '+10'] },
      { d: 6200, exp: 28, en: [E(-120, 1, 150, 0, 50), E(-40, 2, 150, 190), E(50, 0, 150, 380, 50), E(130, 1, 150, 570)] },
      { d: 7300, item: 'black', x: -60 },
      { d: 7900, gate: ['×3', '+15'] },
      { d: 8700, exp: 44, en: [E(-140, 0, 300, 0, 30), E(-70, 1, 300, 150), E(0, 2, 300, 300, 60), E(70, 0, 300, 450), E(140, 1, 300, 600, 30)] },
      { d: 9800, item: 'pup', x: 0 },
      { d: 10500, exp: 130, en: [E(-150, 2, 880), E(-50, 1, 880), E(50, 0, 880), E(150, 2, 880), E(-100, 0, 880, 220, 40), E(0, 1, 880, 220, 40), E(100, 2, 880, 220, 40)] },
      { d: 11500, gate: ['+20', '×2'] },
      { d: 12300, exp: 146, en: [E(-130, 1, 520, 0, 50), E(0, 0, 520, 0, 50), E(130, 2, 520, 0, 50), E(-65, 2, 520, 260), E(65, 1, 520, 260), E(0, 0, 520, 520, 80)] },
      { d: 13500, gate: ['−5', '+30'] },
      { d: 14100, item: 'black', x: 90 },
      { d: 14800, exp: 300, en: [E(-140, 0, 560), E(-70, 1, 560, 160, 30), E(0, 2, 560, 320), E(70, 0, 560, 480, 30), E(140, 1, 560, 640)] },
      { d: 16000, gate: ['×5', '+50'] },
      { d: 17000, exp: 1480, en: [E(-150, 0, 1600, 0, 30), E(-50, 2, 1600), E(50, 1, 1600), E(150, 0, 1600, 0, 30), E(-100, 1, 1600, 240, 40), E(0, 2, 1600, 240), E(100, 0, 1600, 240, 40), E(0, 1, 1600, 480, 90)] },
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
      a: 'boss3', h: 384, name: 'ビシバシ署長', cutName: 'ビシバシ\n署長', hp: [7000, 122], stand: 'podium', move: 'sway', sway: [1.0, 120],
      cut: ['#7fa6f0', '#2f4fb0', '#1a2a6a'], atk: ['car', 'drop', 'drop', 'car', 'drop2'], atkT: 2.4, proj: 'sign', gates: ['×2', '+30'],
    },
    bossD: 19900,
    level: [
      { d: 900, gate: ['×2', '+6'] },
      { d: 1300, car: [-110] },
      { d: 2100, exp: 19, en: [E(-70, 0, 60), E(80, 1, 60, 360)] },
      { d: 3200, gate: ['+8', '×2'] },
      { d: 3800, car: [110] },
      { d: 4300, exp: 39, en: [E(-110, 2, 110), E(0, 0, 110, 250), E(110, 1, 110, 500)] },
      { d: 5400, item: 'black', x: 60 },
      { d: 6000, gate: ['×2', '÷3'] },
      { d: 6300, car: [-120, 120] },
      { d: 7100, exp: 80, en: [E(-130, 1, 220), E(-45, 2, 220, 180), E(45, 0, 220, 360), E(130, 1, 220, 540)] },
      { d: 8200, item: 'bone', x: -70 },
      { d: 8800, gate: ['+30', '×2'] },
      { d: 9100, car: [0] },
      { d: 9900, exp: 146, en: [E(-140, 0, 330), E(-70, 2, 330, 150), E(0, 1, 330, 300), E(70, 0, 330, 450), E(140, 2, 330, 600)] },
      { d: 11100, gate: ['×3', '−10'] },
      { d: 11700, item: 'pup', x: 0 },
      { d: 12300, exp: 410, en: [E(-150, 2, 1800), E(-50, 1, 1800), E(50, 0, 1800), E(150, 2, 1800), E(-100, 0, 1800, 220), E(0, 1, 1800, 220), E(100, 2, 1800, 220)] },
      { d: 13300, car: [-110, 110] },
      { d: 13700, gate: ['+50', '×2'] },
      { d: 14400, item: 'black', x: -90 },
      { d: 15000, exp: 720, en: [E(-140, 1, 1300), E(0, 0, 1300), E(140, 2, 1300), E(-70, 2, 1300, 260), E(70, 1, 1300, 260), E(0, 0, 1300, 520)] },
      { d: 16200, gate: ['×5', '+100'] },
      { d: 16500, car: [120] },
      { d: 16800, car: [-120] },
      { d: 17600, exp: 3800, en: [E(-150, 0, 3600), E(-50, 2, 3600), E(50, 1, 3600), E(150, 0, 3600), E(-100, 1, 3600, 240), E(0, 2, 3600, 240), E(100, 0, 3600, 240), E(0, 1, 3600, 480)] },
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
      a: 'boss4', h: 384, minW: 166, name: 'テキパキチーフ', cutName: 'テキパキ\nチーフ', hp: [8000, 125], stand: 'cloud2', move: 'sway', sway: [0.8, 125],
      cut: ['#8fd8ff', '#3a9ae0', '#1f5aa0'], atk: ['plane', 'drop', 'gust', 'plane', 'drop2'], atkT: 2.3, proj: 'plane', gates: ['×2', '+50'],
    },
    bossD: 19400,
    level: [
      { d: 900, gate: ['+8', '×3'] },
      { d: 1400, wind: 1, len: 900 },
      { d: 1900, exp: 28, en: [E(-80, 0, 80, 0, 30), E(70, 1, 80, 360, 30)] },
      { d: 3000, gate: ['×2', '+5'] },
      { d: 3700, exp: 33, en: [E(-110, 2, 130, 0, 40), E(0, 0, 130, 250), E(110, 1, 130, 500, 40)] },
      { d: 4600, wind: -1, len: 1000 },
      { d: 5400, gate: ['÷2', '×2'] },
      { d: 6000, item: 'black', x: 70 },
      { d: 6700, exp: 115, en: [E(-130, 1, 240, 0, 40), E(-45, 2, 240, 180), E(45, 0, 240, 360, 40), E(130, 1, 240, 540)] },
      { d: 7800, item: 'bone', x: -60 },
      { d: 8400, gate: ['×3', '+20'] },
      { d: 8900, wind: 1, len: 1100 },
      { d: 9300, exp: 130, en: [E(-140, 0, 560), E(-70, 2, 560, 150, 30), E(0, 1, 560, 300), E(70, 0, 560, 450, 30), E(140, 2, 560, 600)] },
      { d: 10600, gate: ['+50', '×2'] },
      { d: 11200, item: 'pup', x: 0 },
      { d: 11900, exp: 830, en: [E(-150, 2, 2100), E(-50, 1, 2100), E(50, 0, 2100), E(150, 2, 2100), E(-100, 0, 2100, 220, 40), E(0, 1, 2100, 220), E(100, 2, 2100, 220, 40)] },
      { d: 12700, wind: -1, len: 1100 },
      { d: 13500, gate: ['−20', '×2'] },
      { d: 14100, item: 'black', x: -80 },
      { d: 14800, exp: 1450, en: [E(-140, 1, 1500, 0, 30), E(0, 0, 1500), E(140, 2, 1500, 0, 30), E(-70, 2, 1500, 260), E(70, 1, 1500, 260), E(0, 0, 1500, 520, 80)] },
      { d: 16000, gate: ['×5', '+100'] },
      { d: 17100, exp: 8500, en: [E(-150, 0, 4200), E(-50, 2, 4200), E(50, 1, 4200), E(150, 0, 4200), E(-100, 1, 4200, 240, 40), E(0, 2, 4200, 240), E(100, 0, 4200, 240, 40), E(0, 1, 4200, 480)] },
      { d: 17800, wind: 1, len: 900 },
      { d: 18400, gate: ['×2', '÷2'] },
    ],
  },
  {
    id: 5, name: 'あきはばら', hint: '「？」ゲートは ガチャ！\nなにが でるかは おたのしみ',
    bgm: 'bgm5', intro: 'v_st5', fin: 'アキバじゅう メロメロ！',
    art: ['bg5', 's5_sign', 's5_gacha'].concat(three('m1'), three('m2'), three('m3'), three('boss5')),
    snd: ['bgm5', 'v_st5', 'boss5_in', 'boss5_atk', 'boss5_half', 'boss5_melt', 'm1_melt', 'm2_melt', 'm3_melt', 's_gacha', 's_beam'],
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
      a: 'boss5', h: 384, name: 'カンペキメイド長', cutName: 'カンペキ\nメイド長', hp: [10000, 134], stand: 'stage', move: 'step',
      cut: ['#c98bd0', '#6a2a7a', '#3a1048'], atk: ['beam', 'drop', 'beam2', 'drop2', 'beam'], atkT: 2.5, proj: 'omu', gates: ['×2', '？'],
    },
    bossD: 20100,
    level: [
      { d: 900, gate: ['×3', '+9'] },
      { d: 1800, exp: 10, en: [E(-80, 0, 90), E(80, 1, 90, 360)] },
      { d: 2900, gate: ['+10', '？'] },
      { d: 3700, exp: 30, en: [E(-110, 2, 150), E(0, 0, 150, 250), E(110, 1, 150, 500)] },
      { d: 4800, item: 'black', x: -60 },
      { d: 5400, gate: ['×2', '+15'] },
      { d: 6100, exp: 60, en: [E(-130, 1, 270), E(-45, 2, 270, 180), E(45, 0, 270, 360), E(130, 1, 270, 540)] },
      { d: 7200, item: 'bone', x: 70 },
      { d: 7800, gate: ['？', '×2'] },
      { d: 8500, exp: 132, en: [E(-140, 0, 430), E(-70, 2, 430, 150), E(0, 1, 430, 300), E(70, 0, 430, 450), E(140, 2, 430, 600)] },
      { d: 9700, gate: ['−10', '×3'] },
      { d: 10300, item: 'pup', x: 0 },
      { d: 11000, exp: 840, en: [E(-150, 2, 2400), E(-50, 1, 2400), E(50, 0, 2400), E(150, 2, 2400), E(-100, 0, 2400, 220), E(0, 1, 2400, 220), E(100, 2, 2400, 220)] },
      { d: 12100, gate: ['？', '？'] },
      { d: 12800, item: 'black', x: 90 },
      { d: 13500, exp: 1700, en: [E(-140, 1, 1700), E(0, 0, 1700), E(140, 2, 1700), E(-70, 2, 1700, 260), E(70, 1, 1700, 260), E(0, 0, 1700, 520)] },
      { d: 14700, gate: ['×5', '+100'] },
      { d: 15700, exp: 8000, en: [E(-150, 0, 4800), E(-50, 2, 4800), E(50, 1, 4800), E(150, 0, 4800), E(-100, 1, 4800, 240), E(0, 2, 4800, 240), E(100, 0, 4800, 240), E(0, 1, 4800, 480)] },
      { d: 17000, gate: ['÷2', '×2'] },
      { d: 17800, exp: 9500, en: [E(-160, 0, 6500), E(160, 1, 6500), E(-120, 2, 6500, 130), E(120, 0, 6500, 130), E(-80, 1, 6500, 260), E(80, 2, 6500, 260), E(-40, 0, 6500, 390), E(40, 1, 6500, 390), E(0, 2, 6500, 520)] },
      { d: 19100, gate: ['×2', '？'] },
    ],
  },
  {
    id: 6, name: 'サイバーシティ', hint: 'ゲートが チカチカ いれかわる！\nとまってから えらぼう',
    bgm: 'bgm6', intro: 'v_st6', fin: 'サイバーシティも メロメロ！',
    art: ['bg6', 's6_tower', 's6_drone'].concat(three('h1'), three('h2'), three('h3'), three('boss6')),
    snd: ['bgm6', 'v_st6', 'boss6_in', 'boss6_atk', 'boss6_half', 'boss6_melt', 'h1_melt', 'h2_melt', 'h3_melt', 's_glitch', 's_beam'],
    th: {
      sky: 'bg6', skyH: 290, skyY: -23, fade: [44, 40, 96], skyFb: ['#1a1a4a', '#5a3aa0', '#ff8ad0'],
      ground: ['#2c2860', '#221f50', '#18183e'], band: 'rgba(110,235,255,.045)',
      curb: '#2f5fc0', road: ['#1c2350', '#232b5e'], line: 'rgba(110,235,255,.5)', lanes: 'tile', edge: 'rgba(110,235,255,.9)', edgeAdd: 1,
      amb: { kind: 'pixel', cols: ['#6be6ff', '#ff7fd0', '#ffffff'] }, dark: 1,
    },
    big: [{ a: 's6_tower', h: 340 }, { a: 's6_drone', h: 84, fly: 250 }, { a: 's6_tower', h: 300 }, { a: 's6_tower', h: 340 }, { a: 's6_drone', h: 74, fly: 320 }],
    pole: POLE_HOLO, small: [{ s: LAMP_C, near: 1, add: 1 }, { s: LAMP_P, near: 1, add: 1 }, { s: LAMP_C, near: 1, add: 1 }, { s: LAMP_B, near: 1, add: 1 }],
    girls: [{ a: 'h1', h: 186, tsun: 'アクセスきょひ！' }, { a: 'h2', h: 186, tsun: '…スキャンちゅう' }, { a: 'h3', h: 186, tsun: 'まだまだね♪' }],
    boss: {
      a: 'boss6', h: 384, name: 'ピコピコ司令', cutName: 'ピコピコ\n司令', hp: [11000, 144], stand: 'holo', move: 'step',
      cut: ['#7fe6ff', '#2a6fd0', '#141a50'], atk: ['sweep', 'drop', 'beam2', 'drop2', 'sweep'], atkT: 2.5, proj: 'drone', gates: ['×2', '+60'],
      beamName: 'ピコピコレーザー！', beamRGB: [70, 200, 255],
    },
    bossD: 20100,
    level: [
      { d: 900, gate: ['×3', '+6'] },
      { d: 1800, exp: 10, en: ROW2(100) },
      { d: 2900, gate: ['×2', '−4'], alt: ['−4', '×2'] },
      { d: 3700, exp: 30, en: ROW3(160) },
      { d: 4800, item: 'black', x: -60 },
      { d: 5400, gate: ['+20', '÷2'], alt: ['÷2', '+20'] },
      { d: 6100, exp: 60, en: ROW4(290) },
      { d: 7200, item: 'bone', x: 70 },
      { d: 7800, gate: ['×3', '+10'], alt: ['+10', '×3'] },
      { d: 8500, exp: 86, en: ROW5(460) },
      { d: 9700, gate: ['−10', '×3'], alt: ['×3', '−10'] },
      { d: 10300, item: 'pup', x: 0 },
      { d: 11000, exp: 840, en: ROW7(2600) },
      { d: 12100, gate: ['×2', '+50'], alt: ['+50', '×2'] },
      { d: 12800, item: 'black', x: 90 },
      { d: 13500, exp: 1560, en: ROW6(1800) },
      { d: 14700, gate: ['×5', '÷2'], alt: ['÷2', '×5'] },
      { d: 15700, exp: 7600, en: ROW8(5200) },
      { d: 17000, gate: ['×2', '−20'], alt: ['−20', '×2'] },
      { d: 17800, exp: 8900, en: ROW9(7000) },
      { d: 19100, gate: ['×2', '+100'] },
    ],
  },
  {
    id: 7, name: 'ようかいのさと', hint: 'ドロン！と きえる子が いるよ\nひとだまは よけてすすもう',
    bgm: 'bgm7', intro: 'v_st7', fin: 'ようかいたちも メロメロ！',
    art: ['bg7', 's7_torii', 's7_lantern'].concat(three('y1'), three('y2'), three('y3'), three('boss7')),
    snd: ['bgm7', 'v_st7', 'boss7_in', 'boss7_atk', 'boss7_half', 'boss7_melt', 'y1_melt', 'y2_melt', 'y3_melt', 's_doron'],
    th: {
      sky: 'bg7', skyH: 290, skyY: -23, fade: [92, 62, 76], skyFb: ['#2a2050', '#8a4a6a', '#ffb070'],
      ground: ['#5c3e4c', '#4c3448', '#3a2a44'], band: 'rgba(255,170,90,.045)',
      curb: '#c0402f', road: ['#8c8494', '#978f9e'], line: 'rgba(60,40,70,.3)', lanes: 'tile', edge: 'rgba(255,200,110,.75)', edgeAdd: 1,
      amb: { kind: 'petal', cols: ['rgba(240,90,50,.9)', 'rgba(255,170,60,.9)', 'rgba(220,60,60,.9)'] }, dark: 1,
    },
    big: [{ a: 's7_lantern', h: 310, dx: 10 }, { a: 's7_torii', h: 240, dx: 40 }, { a: 's7_lantern', h: 290, dx: 10 }, { a: 's7_lantern', h: 310, dx: 10 }],
    pole: POLE_CHOCHIN, small: [{ s: LAMP_O, near: 1, add: 1 }, { s: MOMIJI }, { s: LAMP_O, near: 1, add: 1 }, { s: MOMIJI }],
    girls: [{ a: 'y1', h: 186, tsun: 'コンコン♪' }, { a: 'y2', h: 186, tsun: 'ばけてやるにゃ' }, { a: 'y3', h: 186, tsun: 'えっへん！' }],
    boss: {
      a: 'boss7', h: 384, name: 'コンコン九尾姫', cutName: 'コンコン\n九尾姫', hp: [12000, 158], stand: 'kumo', move: 'sway', sway: [0.9, 112],
      cut: ['#ffb08a', '#d0402f', '#6a1420'], atk: ['wisp', 'drop', 'wisp', 'drop2'], atkT: 2.4, proj: 'lantern', gates: ['×2', '+70'],
    },
    bossD: 20400,
    level: [
      { d: 900, gate: ['×3', '+8'] },
      { d: 1800, exp: 10, en: ROW2(110, 0, 1) },
      { d: 2650, wisp: [-90] },
      { d: 3000, gate: ['+12', '×2'] },
      { d: 3800, exp: 30, en: ROW3(170, 0, 1) },
      { d: 4750, wisp: [90] },
      { d: 4950, item: 'black', x: -70 },
      { d: 5500, gate: ['×2', '−5'] },
      { d: 6200, exp: 60, en: ROW4(300, 0, 1) },
      { d: 7200, wisp: [-100, 100] },
      { d: 7450, item: 'bone', x: 0 },
      { d: 8000, gate: ['+25', '×3'] },
      { d: 8700, exp: 127, en: ROW5(480, 0, 1) },
      { d: 9900, gate: ['×2', '÷2'] },
      { d: 10500, item: 'pup', x: 0 },
      { d: 11200, exp: 440, en: ROW7(2800, 0, 1) },
      { d: 12100, wisp: [0] },
      { d: 12400, gate: ['+60', '×2'] },
      { d: 13000, item: 'black', x: 80 },
      { d: 13700, exp: 850, en: ROW6(1900, 0, 1) },
      { d: 14700, wisp: [-100, 100] },
      { d: 15000, gate: ['×5', '+100'] },
      { d: 16000, exp: 4700, en: ROW8(5600, 0, 1) },
      { d: 17100, wisp: [0] },
      { d: 17400, gate: ['−20', '×2'] },
      { d: 18100, exp: 5900, en: ROW9(7500) },
      { d: 19400, gate: ['×2', '+100'] },
    ],
  },
  {
    id: 8, name: 'おかしのくに', hint: 'キャンディを ひろうと\nなかまが どんどん ふえるよ！',
    bgm: 'bgm8', intro: 'v_st8', fin: 'おかしのくにも メロメロ！',
    art: ['bg8', 's8_cake', 's8_lolli'].concat(three('k1'), three('k2'), three('k3'), three('boss8')),
    snd: ['bgm8', 'v_st8', 'boss8_in', 'boss8_atk', 'boss8_half', 'boss8_melt', 'k1_melt', 'k2_melt', 'k3_melt', 's_candy'],
    th: {
      sky: 'bg8', skyH: 320, skyY: -12, fade: [248, 220, 184], skyFb: ['#8fd8ff', '#ffd6e8', '#fff0d0'],
      ground: ['#f8dcb8', '#fbe3c4', '#ffecd4'], band: 'rgba(255,130,170,.07)',
      curb: '#ffffff', road: ['#ffc4d8', '#ffe8ef'], line: 'rgba(214,120,120,.42)', lanes: 'tile', edge: 'rgba(150,92,60,.9)',
      amb: { kind: 'petal', cols: ['rgba(255,127,176,.9)', 'rgba(95,208,184,.9)', 'rgba(255,200,62,.9)', 'rgba(255,255,255,.9)'] },
    },
    big: [{ a: 's8_lolli', h: 290 }, { a: 's8_cake', h: 235, dx: 44 }, { a: 's8_lolli', h: 260 }, { a: 's8_lolli', h: 290 }, { a: 's8_cake', h: 215, dx: 44 }],
    pole: POLE_CANE, small: [{ s: GUM_P }, { s: GUM_G }, { s: GUM_Y }, { s: GUM_P }],
    girls: [{ a: 'k1', h: 186, tsun: 'つまみぐい きんし！' }, { a: 'k2', h: 186, tsun: 'べ〜だ' }, { a: 'k3', h: 186, tsun: 'あまくないわよ' }],
    boss: {
      a: 'boss8', h: 384, minW: 166, name: 'あまあまプリンセス', cutName: 'あまあま\nプリンセス', hp: [13000, 166], stand: 'cake', move: 'sway', sway: [1.0, 118],
      cut: ['#ffc2dc', '#ff6fa3', '#a02a5a'], atk: ['roll', 'drop', 'drop2', 'roll', 'drop'], atkT: 2.4, proj: 'macaron', gates: ['×2', '+80'],
    },
    bossD: 20300,
    level: [
      { d: 900, gate: ['×3', '+10'] },
      { d: 1250, candy: [-120, 120, 5] },
      { d: 2000, exp: 29, en: ROW2(120, 40) },
      { d: 3100, gate: ['×2', '+8'] },
      { d: 3450, candy: [110, -110, 5] },
      { d: 4100, exp: 68, en: ROW3(190, 40) },
      { d: 5200, item: 'bone', x: 70 },
      { d: 5700, gate: ['÷2', '+20'] },
      { d: 6050, candy: [-130, -40, 4] },
      { d: 6600, exp: 78, en: ROW4(330, 40) },
      { d: 7700, item: 'black', x: -70 },
      { d: 8200, gate: ['×3', '+15'] },
      { d: 8550, candy: [130, 0, 4] },
      { d: 9100, exp: 118, en: ROW5(520, 30) },
      { d: 10300, gate: ['+50', '×2'] },
      { d: 10650, candy: [-100, 100, 6] },
      { d: 11300, item: 'pup', x: 0 },
      { d: 11900, exp: 580, en: ROW7(3000, 40) },
      { d: 12900, gate: ['−20', '×2'] },
      { d: 13250, candy: [120, -120, 6] },
      { d: 13900, exp: 1180, en: ROW6(2100, 50) },
      { d: 15000, gate: ['×5', '+100'] },
      { d: 15400, candy: [0, 0, 4] },
      { d: 16000, exp: 5900, en: ROW8(6000, 40) },
      { d: 17200, gate: ['×2', '÷2'] },
      { d: 17550, candy: [-120, 120, 5] },
      { d: 18100, exp: 7000, en: ROW9(8000) },
      { d: 19300, gate: ['×2', '+100'] },
    ],
  },
  {
    id: 9, name: 'きたぐに', hint: 'こおりの上は つるつる すべる！\nはやめに うごこう',
    bgm: 'bgm9', intro: 'v_st9', fin: 'こおりも とける メロメロ！',
    art: ['bg9', 's9_fir', 's9_snowman'].concat(three('w1'), three('w2'), three('w3'), three('boss9')),
    snd: ['bgm9', 'v_st9', 'boss9_in', 'boss9_atk', 'boss9_half', 'boss9_melt', 'w1_melt', 'w2_melt', 'w3_melt', 's_ice', 's_wind', 's_beam'],
    th: {
      sky: 'bg9', skyH: 330, skyY: -11, fade: [224, 234, 247], skyFb: ['#5a8fe0', '#a8d8f8', '#f0f8ff'],
      ground: ['#e0eaf7', '#eaf1fa', '#f6f9fd'], band: 'rgba(110,160,230,.07)',
      curb: '#9ec4ea', road: ['#f1f6fc', '#fbfdff'], line: 'rgba(140,175,220,.42)', lanes: 'tile', edge: 'rgba(120,180,240,.9)',
      amb: { kind: 'petal', col: 'rgba(255,255,255,.95)' },
    },
    big: [{ a: 's9_fir', h: 320, dx: 10 }, { a: 's9_fir', h: 290, dx: 10 }, { a: 's9_snowman', h: 150 }, { a: 's9_fir', h: 320, dx: 10 }],
    pole: POLE_ICE, small: [{ s: PUFF }, { s: CRYSTAL }, { s: PUFF }, { s: LAMP_B, near: 1, add: 1 }],
    girls: [{ a: 'w1', h: 186, tsun: 'さ、さむくないもん' }, { a: 'w2', h: 186, tsun: 'ふふ、すべるわよ' }, { a: 'w3', h: 186, tsun: '…こおらせるわよ' }],
    boss: {
      a: 'boss9', h: 384, name: 'ヒエヒエ女王', cutName: 'ヒエヒエ\n女王', hp: [14000, 176], stand: 'ice', move: 'step',
      cut: ['#bfe6ff', '#4a8fe0', '#1f3a8a'], atk: ['beam', 'drop', 'gust', 'drop2', 'beam2'], atkT: 2.5, proj: 'snow', gates: ['×2', '+90'],
      beamName: 'ヒエヒエブレス！', beamRGB: [120, 200, 255], gustName: 'ふぶき！',
    },
    bossD: 20300,
    level: [
      { d: 900, gate: ['×3', '+10'] },
      { d: 1500, ice: 900 },
      { d: 1900, exp: 29, en: ROW2(130, 50) },
      { d: 3000, gate: ['×2', '+8'] },
      { d: 3800, exp: 34, en: ROW3(200, 50) },
      { d: 4700, ice: 1100 },
      { d: 4900, item: 'black', x: 70 },
      { d: 5500, gate: ['−5', '×2'] },
      { d: 6300, exp: 61, en: ROW4(350, 50) },
      { d: 7400, item: 'bone', x: -70 },
      { d: 7700, ice: 1000 },
      { d: 8000, gate: ['×3', '÷2'] },
      { d: 8800, exp: 133, en: ROW5(560, 40) },
      { d: 10000, gate: ['+50', '×2'] },
      { d: 10600, item: 'pup', x: 0 },
      { d: 11200, exp: 825, en: ROW7(3200, 40) },
      { d: 12000, ice: 1300 },
      { d: 12400, gate: ['×2', '−20'] },
      { d: 13000, item: 'black', x: -80 },
      { d: 13700, exp: 1590, en: ROW6(2300, 60) },
      { d: 14900, gate: ['×5', '+100'] },
      { d: 15500, ice: 1200 },
      { d: 15900, exp: 8500, en: ROW8(6500, 40) },
      { d: 17200, gate: ['÷2', '×2'] },
      { d: 18000, exp: 9600, en: ROW9(8600) },
      { d: 18900, ice: 900 },
      { d: 19300, gate: ['×2', '+100'] },
    ],
  },
  {
    id: 10, name: 'なんごく', hint: 'おおなみが くるよ！\n「ここ！」の すきまを とおりぬけよう',
    bgm: 'bgm10', intro: 'v_st10', fin: 'せかいまるごと メロメロ！',
    art: ['bg10', 's10_palm', 's10_hut'].concat(three('t1'), three('t2'), three('t3'), three('boss10')),
    snd: ['bgm10', 'v_st10', 'boss10_in', 'boss10_atk', 'boss10_half', 'boss10_melt', 't1_melt', 't2_melt', 't3_melt', 's_wave', 's_beam', 's_gacha', 'v_allclear'],
    th: {
      sky: 'bg10', skyH: 300, skyY: -14, fade: [250, 226, 190], skyFb: ['#4ab8f0', '#a8e6f0', '#fff0d0'],
      ground: ['#fae2be', '#fce9cc', '#fff2dc'], band: 'rgba(230,150,80,.06)',
      curb: '#ffffff', road: ['#e2b684', '#eac293'], line: 'rgba(140,90,50,.34)', lanes: 'tile', edge: 'rgba(70,200,215,.95)',
      amb: { kind: 'petal', cols: ['rgba(255,90,120,.9)', 'rgba(255,160,60,.9)', 'rgba(255,255,255,.9)'] },
    },
    big: [{ a: 's10_palm', h: 340, dx: 10 }, { a: 's10_hut', h: 225, dx: 46 }, { a: 's10_palm', h: 310, dx: 10 }, { a: 's10_palm', h: 340, dx: 10 }],
    pole: POLE_TIKI, small: [{ s: HIBI }, { s: SHELL }, { s: HIBI }, { s: LAMP_O, near: 1, add: 1 }],
    girls: [{ a: 't1', h: 186, tsun: 'アロハ〜…なんてね' }, { a: 't2', h: 186, tsun: 'のれるかな？' }, { a: 't3', h: 186, tsun: 'あつ〜い…' }],
    boss: {
      a: 'boss10', h: 384, name: 'ギラギラ女神', cutName: 'ギラギラ\n女神', hp: [16000, 188], stand: 'surf', move: 'sway', sway: [0.9, 118],
      cut: ['#ffe36e', '#ff8a1a', '#b0401a'], atk: ['wave', 'drop', 'beam', 'drop2', 'wave', 'beam2'], atkT: 2.5, proj: 'coco', gates: ['×2', '？'],
      beamName: 'ギラギラサンシャイン！', beamRGB: [255, 190, 60],
    },
    bossD: 20900,
    level: [
      { d: 900, gate: ['×3', '+12'] },
      { d: 1500, wave: -110 },
      { d: 2100, exp: 29, en: ROW2(140, 40) },
      { d: 3200, gate: ['+10', '×2'] },
      { d: 3700, wave: 110 },
      { d: 4300, exp: 59, en: ROW3(220, 40) },
      { d: 5400, item: 'black', x: -60 },
      { d: 5900, gate: ['×2', '？'] },
      { d: 6400, wave: 0 },
      { d: 7000, exp: 120, en: ROW4(380, 40) },
      { d: 8100, item: 'bone', x: 70 },
      { d: 8600, gate: ['÷2', '×3'] },
      { d: 9100, wave: -110 },
      { d: 9400, wave: 110 },
      { d: 10000, exp: 405, en: ROW5(600, 40) },
      { d: 11200, gate: ['×2', '+50'] },
      { d: 11800, item: 'pup', x: 0 },
      { d: 12400, exp: 920, en: ROW7(3500, 40) },
      { d: 13400, wave: 0 },
      { d: 13800, gate: ['−20', '×2'] },
      { d: 14400, item: 'black', x: 90 },
      { d: 15000, exp: 1780, en: ROW6(2500, 60) },
      { d: 16100, gate: ['×5', '+100'] },
      { d: 16500, wave: 110 },
      { d: 16800, wave: -110 },
      { d: 17400, exp: 9700, en: ROW8(7000, 40) },
      { d: 18600, gate: ['？', '×2'] },
      { d: 19300, exp: 10900, en: ROW9(9500) },
      { d: 20000, gate: ['×2', '+100'] },
    ],
  },
];

// ───────────── むずかしさ ─────────────
// hp:相手の体力（ステージの前半は手かげんして、だんだんこの倍率に近づく） / floor:群れが小さい時の手かげんの下限 / bhp:ボスの体力 / atk:ボスのこうげき間隔 / dmg:あぶないものに当たった時にへる割合
// cap:女の子にぶつかった時にへる上限 / sway:相手が横にうごく幅 / swSp:そのはやさ / spd:進むはやさ
// fail:なかまが0匹で失敗 / lim:ボス戦の制限時間 [倍率, たす秒] / coin:もらえるコインの倍率
// cast:ボスのこうげきの予告(秒) / open:こうげきのあとの スキ(秒) / just:きゅんショットの「ぴったり」の幅(±秒) / nar:ボス戦の道が 5だんかいで せまくなった さいごの 半分の幅 / lose:じゃんけんで まけた時のハートの強さ
const DIFFS = [
  { name: 'イージー', sub: 'のんびり あそべる。しっぱいなし！', col: ['#9fe6bf', '#3fbf86', '#1f8a5a'], hp: 1, floor: 0.3, bhp: 1, atk: 1, dmg: 1, cap: 0.1, sway: 0, swSp: 1, spd: 1, fail: false, lim: null, coin: 1, cast: 0.85, open: 1.4, just: 0.12, nar: 168, lose: 1 },
  { name: 'ノーマル', sub: 'あいてが ちょっと てごわい', col: ['#a8d6ff', '#4d9cf0', '#2a5fc0'], hp: 1.5, floor: 0.4, bhp: 1.4, atk: 0.85, dmg: 1.5, cap: 0.15, sway: 15, swSp: 1.15, spd: 1.05, fail: true, lim: [0.72, 16], coin: 1.5, cast: 0.68, open: 1.25, just: 0.09, nar: 154, lose: 0.75 },
  { name: 'ハード', sub: 'よけないと どんどん へっちゃう', col: ['#ffc48a', '#ff8a3d', '#c0501a'], hp: 2.2, floor: 0.55, bhp: 1.9, atk: 0.72, dmg: 2, cap: 0.25, sway: 30, swSp: 1.3, spd: 1.1, fail: true, lim: [0.5, 11], coin: 2, cast: 0.6, open: 1.1, just: 0.07, nar: 142, lose: 0.75 },
  { name: 'ベリーハード', sub: 'メロメロマスターへの みち', col: ['#e6a8ff', '#b05ad6', '#6a2a9a'], hp: 3.2, floor: 0.75, bhp: 2.5, atk: 0.6, dmg: 2.5, cap: 0.4, sway: 45, swSp: 1.5, spd: 1.18, fail: true, lim: [0.38, 7], coin: 3, cast: 0.55, open: 1, just: 0.05, nar: 130, lose: 0.7 },
];
