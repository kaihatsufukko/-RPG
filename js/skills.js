'use strict';
// ───────────── じゃんけんの手（あいしょう） ─────────────
const HAND_NAME = ['グー', 'チョキ', 'パー'];
const HAND_COL = [['#ffa3aa', '#f0455a', '#a01c34'], ['#ffdf86', '#f3a51a', '#965c00'], ['#a4d2ff', '#3d8ff0', '#1a4aa0']];
const handWin = (a, b) => (b - a + 3) % 3 === 1;      // a は b に かつ（グー ＞ チョキ ＞ パー ＞ グー）
const handFor = b => (b + 2) % 3;                      // b に かてる手
const HANDS = HAND_COL.map((col, k) => {
  const [cvs, g] = mk(56, 56, 3); g.translate(28, 28); g.lineJoin = g.lineCap = 'round';
  const gr = g.createLinearGradient(0, -24, 0, 24); gr.addColorStop(0, col[0]); gr.addColorStop(1, col[1]);
  g.fillStyle = gr; g.strokeStyle = '#fff'; g.lineWidth = 4; ell(g, 0, 0, 24, 24); g.fill(); g.stroke();
  g.fillStyle = '#fff'; g.strokeStyle = col[2]; g.lineWidth = 2;
  const finger = (x, y, a, w, h) => { g.save(); g.translate(x, y); g.rotate(a); rr(g, -w / 2, -h, w, h + 5, w / 2 - 0.1); g.fill(); g.stroke(); g.restore(); };
  if (k === 0) {                                       // グー
    rr(g, -12, -6, 24, 19, 7); g.fill(); g.stroke();
    for (let i = 0; i < 4; i++) { rr(g, -12 + i * 6, -11, 6, 13, 3); g.fill(); g.stroke(); }
    rr(g, -13.5, 0, 17, 7, 3.5); g.fill(); g.stroke();
  } else if (k === 1) {                                // チョキ
    finger(-4, 0, -0.32, 6.4, 17); finger(4, 0, 0.32, 6.4, 17);
    rr(g, -9, -3, 18, 16, 6); g.fill(); g.stroke();
    rr(g, -9.5, 1, 13, 6.5, 3.2); g.fill(); g.stroke();
  } else {                                             // パー
    finger(-9, 5, -1.0, 6, 11); finger(-6, -1, -0.34, 5.8, 13); finger(-1.6, -2, -0.09, 5.8, 15); finger(3, -2, 0.16, 5.8, 14.5); finger(7.2, 0, 0.46, 5.6, 11.5);
    g.beginPath(); g.moveTo(-9, 0); g.lineTo(9, 0); g.quadraticCurveTo(11, 13, 0, 14); g.quadraticCurveTo(-11, 13, -9, 0); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(9.3, 2); g.quadraticCurveTo(10.5, 13, 0, 14); g.quadraticCurveTo(-9, 13.4, -10, 6); g.stroke();
  }
  return cvs;
});
function drawHand(g, k, x, y, r) { g.drawImage(HANDS[k], x - r * 1.1, y - r * 1.1, r * 2.2, r * 2.2); }

// ───────────── スキル：ひとやすみで 3つから1つ えらぶ ─────────────
// ただ数字が上がるだけでなく、あそびかたが変わるものを中心に。tag は 札の なかま、like は「なかよし」（その札を もっていると 強くなる。くわしくは lk）
const TAG_COL = { ひろがる: '#ff6fa8', つらぬく: '#4d9cf0', はじける: '#ff8330', なかま: '#46b36b', コイン: '#e8a412', まもり: '#8a6ae8', リズム: '#d650c4', あいしょう: '#2bb0a6' };
const SKILLS = {
  fan: { n: 'ひろがるハート', tag: 'ひろがる', d: ['ハートが 3ぼんに わかれて', 'よこの子にも とどく'] },
  bounce: { n: 'はねるハート', tag: 'ひろがる', d: ['あたった ハートが ピョンと', 'ちかくの子へ はねる'] },
  pierce: { n: 'つらぬくハート', tag: 'つらぬく', d: ['ハートが つきぬけて', 'うしろの子にも あたる'] },
  boom: { n: 'どっかんハート', tag: 'はじける', like: 'ひろがる', lk: 'はじける はんいが 1.3ばい', d: ['メロメロに すると まわりへ', 'ハートが はじける'] },
  big: { n: 'でっかいハート', tag: 'はじける', like: 'つらぬく', lk: 'でっかいハートの ききめ 1.5ばい', d: ['8こに 1こ ちょうきょだい！', 'まとめて つきぬける'] },
  black: { n: 'くろまめ しゅうごう', tag: 'なかま', d: ['ハートが ついびする', '黒豆柴が 2ひき なかまに'] },
  share: { n: 'おすそわけ', tag: 'なかま', like: 'コイン', lk: 'ふえる なかまが 1.6ばい', d: ['メロメロに するたび', 'なかまが ちょっと ふえる'] },
  magnet: { n: 'コインじしゃく', tag: 'コイン', like: 'なかま', lk: 'コインが 2ばい', d: ['コインや キャンディを すいよせる', 'コインも 1.5ばい'] },
  shot: { n: 'コインショット', tag: 'コイン', like: 'はじける', lk: 'ついびハートが 7こに ふえる', d: ['コインを ひろうと', 'ついびハートを はっしゃ！'] },
  guard: { n: 'まもりのリボン', tag: 'まもり', d: ['1かいだけ ダメージなし', '10人 メロメロで ふっかつ'] },
  turn: { n: 'おかえしハート', tag: 'まもり', like: 'リズム', lk: 'おかえしが 1.6ばい', d: ['あぶないものを ギリギリで', 'よけると どっかん！'] },
  slim: { n: 'するりんステップ', tag: 'まもり', d: ['ぶつかりにくく なって', 'かぜや こおりにも まけない'] },
  rhythm: { n: 'ノリノリコンボ', tag: 'リズム', like: 'まもり', lk: 'コンボで 2ばいまで つよくなる', d: ['コンボが つづくほど', 'ハートが つよくなる'] },
  long: { n: 'ながーいフィーバー', tag: 'リズム', d: ['フィーバーが 3びょう のびて', 'メロメロで もっと のびる'] },
  janken: { n: 'じゃんけんめいじん', tag: 'あいしょう', like: 'ひろがる', lk: 'かつと 2.5ばい', d: ['かつと 2ばい！', 'あいこでも 1.3ばい'], from: 2 },
};
// くみあわせ：2つそろうと とくべつな力
const MIXES = [
  { a: 'fan', b: 'bounce', n: 'ピンボール', d: 'ハートが 3かいまで はねる' },
  { a: 'big', b: 'pierce', n: 'ハートロケット', d: 'きょだいハートが 5こに 1こ' },
  { a: 'boom', b: 'bounce', n: 'れんさどっかん', d: 'はじける はんいが 1.5ばい' },
  { a: 'boom', b: 'guard', n: 'おかえしリボン', d: 'リボンが ふせぐと だいばくはつ' },
  { a: 'magnet', b: 'shot', n: 'おさいふバズーカ', d: 'コインの ハートが 2ばい' },
  { a: 'black', b: 'big', n: 'くろまめキャノン', d: 'きょだいハートが ついびする' },
  { a: 'share', b: 'boom', n: 'メロメロパーティー', d: 'ふえる なかまが 2ばい' },
  { a: 'rhythm', b: 'long', n: 'ノンストップライブ', d: 'フィーバー中は コンボが きれない' },
  { a: 'slim', b: 'turn', n: 'ひらりカウンター', d: 'ギリギリが ひろく つよくなる' },
  { a: 'janken', b: 'fan', n: 'みんなでじゃんけん', d: 'よこの ハートは かならず かち' },
  { a: 'shot', b: 'rhythm', n: 'コインラッシュ', d: 'コインでも コンボが ふえる' },
  { a: 'share', b: 'black', n: 'くろまめファミリー', d: 'ときどき 黒豆柴が くわわる' },
];
const mixOf = (k, own) => MIXES.find(m => (m.a === k && own[m.b]) || (m.b === k && own[m.a]));
let sk = {}, mixOn = {};                               // いま もっているスキル / そろった くみあわせ
const has = k => !!sk[k], mixed = n => !!mixOn[n];
const likes = (k, own) => { const l = SKILLS[k].like; return !!l && Object.keys(own).some(o => o !== k && SKILLS[o].tag === l); };       // なかよしの札を もっているか
const liked = k => !!sk[k] && likes(k, sk);
const superK = () => { const n = Object.keys(mixOn).length; return n >= 3 ? 2.2 : n === 2 ? 1.6 : 1; };                                    // ちょうコンビ：くみあわせが 2つ そろうと ハートが ぐんと 強くなる
const skillCount = () => Object.keys(sk).length;
// 3まいの出しかた：同じ札ばかり強くならないよう、2回目からは「くみあわせ」になる札を 必ず1まい混ぜる
function offerSkills() {
  if (!skillCount() && !save.x.n) return ['fan', 'boom', 'share'];       // はじめての人には わかりやすい3つ
  const pool = Object.keys(SKILLS).filter(k => !sk[k] && ST.id >= (SKILLS[k].from || 1)), out = [];
  const mates = pool.filter(k => mixOf(k, sk));
  if (mates.length) out.push(pick(mates));
  for (let guard = 0; out.length < 3 && guard < 200; guard++) { const k = pick(pool); if (!out.includes(k) && (guard > 60 || !out.some(o => SKILLS[o].tag === SKILLS[k].tag))) out.push(k); }
  return out.sort(() => Math.random() - 0.5);
}

// スキルの絵（まるい中に描く）
const SKILL_ICON = {
  fan(g) { for (let i = -1; i <= 1; i++) { g.save(); g.rotate(i * 0.62); g.drawImage(HEART_PINK, -11, -27, 22, 22); g.strokeStyle = '#ffb3d1'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -5); g.lineTo(0, 9); g.stroke(); g.restore(); } },
  bounce(g) { g.strokeStyle = '#ff8fbc'; g.lineWidth = 3; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(-24, 12); g.quadraticCurveTo(-13, -20, -3, 12); g.quadraticCurveTo(5, -12, 12, -4); g.stroke(); g.setLineDash([]); g.drawImage(HEART_PINK, 0, -22, 27, 27); g.fillStyle = '#e8c8da'; rr(g, -26, 15, 50, 5, 2.5); g.fill(); },
  pierce(g) { g.strokeStyle = '#4d9cf0'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(-24, 0); g.lineTo(22, 0); g.moveTo(14, -8); g.lineTo(24, 0); g.lineTo(14, 8); g.stroke(); g.drawImage(HEART_PINK, -23, -13, 26, 26); },
  boom(g) { g.fillStyle = '#ffcf5c'; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i % 2 ? 15 : 27; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.drawImage(HEART_PINK, -17, -17, 34, 34); },
  big(g) { g.drawImage(HEART_PINK, -31, -31, 62, 62); },
  black(g) { const a = DOGS.black, h = 46; g.drawImage(a.spr[0], -h * a.ar / 2, -h / 2, h * a.ar, h); },
  share(g) { const a = DOGS.leader, h = 38; g.drawImage(a.spr[0], -h * a.ar / 2 - 9, -h / 2 + 2, h * a.ar, h); txt(g, '+1', 14, -8, 18, '#fff', '#46b36b', 5); },
  magnet(g) { g.save(); g.rotate(-0.5); g.lineWidth = 11; g.strokeStyle = '#f0455a'; g.lineCap = 'butt'; g.beginPath(); g.moveTo(-12, 13); g.lineTo(-12, -2); g.arc(0, -2, 12, Math.PI, 0); g.lineTo(12, 13); g.stroke(); g.strokeStyle = '#e8eef8'; g.beginPath(); g.moveTo(-12, 8); g.lineTo(-12, 15); g.moveTo(12, 8); g.lineTo(12, 15); g.stroke(); g.restore(); g.drawImage(COIN, 2, 4, 20, 20); },
  shot(g) { g.drawImage(COIN, -25, -10, 28, 28); g.drawImage(HEART_PURPLE, 2, -25, 20, 20); g.drawImage(HEART_PURPLE, 8, -6, 18, 18); g.drawImage(HEART_PURPLE, -8, -28, 16, 16); },
  guard(g) { g.fillStyle = '#a78bfa'; g.strokeStyle = '#6a4ad0'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, -23); g.quadraticCurveTo(12, -15, 21, -16); g.quadraticCurveTo(22, 12, 0, 24); g.quadraticCurveTo(-22, 12, -21, -16); g.quadraticCurveTo(-12, -15, 0, -23); g.closePath(); g.fill(); g.stroke(); paw(g, 0, 1, 11, '#fff'); },
  turn(g) { g.strokeStyle = '#8a6ae8'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, 18, -2.6, 1.6); g.stroke(); g.fillStyle = '#8a6ae8'; g.beginPath(); g.moveTo(-9, 23); g.lineTo(4, 12); g.lineTo(5, 26); g.closePath(); g.fill(); g.drawImage(HEART_PINK, -14, -14, 28, 28); },
  slim(g) { g.strokeStyle = '#b9a6f4'; g.lineWidth = 3.5; g.lineCap = 'round'; [[-26, -9, 14], [-28, 1, 13], [-25, 11, 15]].forEach(q => { g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(q[0] + q[2], q[1]); g.stroke(); }); const a = DOGS.pup, h = 38; g.drawImage(a.spr[1], -10, -h / 2, h * a.ar, h); },
  rhythm(g) { g.fillStyle = '#d650c4'; g.strokeStyle = '#d650c4'; g.lineWidth = 4.5; ell(g, -10, 13, 8, 6, -0.4); g.fill(); ell(g, 12, 9, 8, 6, -0.4); g.fill(); g.beginPath(); g.moveTo(-3.5, 11); g.lineTo(-3.5, -16); g.lineTo(18.5, -20); g.lineTo(18.5, 7); g.stroke(); g.lineWidth = 7; g.beginPath(); g.moveTo(-3.5, -13); g.lineTo(18.5, -17); g.stroke(); },
  long(g) { g.fillStyle = rainbowGrad(g, -24, 24, 0); rr(g, -25, 4, 50, 14, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); g.drawImage(STAR5, -17, -26, 34, 34); },
  janken(g) { drawHand(g, 0, -13, 8, 12); drawHand(g, 1, 13, 8, 12); drawHand(g, 2, 0, -12, 12); },
};
function skillIcon(k, x, y, r, dim) {
  c.save(); c.translate(x, y); c.scale(r / 34, r / 34);
  c.fillStyle = '#fff'; c.strokeStyle = TAG_COL[SKILLS[k].tag]; c.lineWidth = 5; ell(c, 0, 0, 34, 34); c.fill(); c.stroke();
  if (dim) c.globalAlpha *= 0.35;
  SKILL_ICON[k](c); c.restore();
}

// ───────────── ひとやすみの画面 ─────────────
const CARD_Y = 196, CARD_H = 118, CARD_GAP = 12;
const cardAt = (x, y) => { if (x < 18 || x > W - 18) return -1; const i = Math.floor((y - CARD_Y) / (CARD_H + CARD_GAP)); return i >= 0 && i < rest.cards.length && y - CARD_Y - i * (CARD_H + CARD_GAP) < CARD_H ? i : -1; };
function drawRest() {
  const q = rest, a = q.ph === 0 ? clamp(q.t / 0.45, 0, 1) : q.ph === 1 ? 1 : 1 - clamp(q.t / 0.3, 0, 1);
  if (a <= 0) return;
  c.save(); c.globalAlpha = a;
  const gr = c.createLinearGradient(0, 92, 0, H); gr.addColorStop(0, 'rgba(255,240,248,0)'); gr.addColorStop(0.05, 'rgba(255,240,248,.86)'); gr.addColorStop(0.78, 'rgba(255,240,248,.86)'); gr.addColorStop(1, 'rgba(255,240,248,.35)');
  c.fillStyle = gr; c.fillRect(0, 92, W, H - 92);
  c.save(); c.translate(W / 2, 130); gradText('ひとやすみ', 32, '#ff9ec9', '#ff4f93', '#e0407f', false); c.restore();
  txt(c, 'すきなスキルを 1つ えらんでね', W / 2, 170, 18, '#b0507f', '#fff', 5);
  q.cards.forEach((k, i) => {
    const S = SKILLS[k], y = CARD_Y + i * (CARD_H + CARD_GAP), u = q.ph === 0 ? 0 : easeOut(clamp((q.t0 - i * 0.07) / 0.28, 0, 1)), m = mixOf(k, q.own), me = q.sel === i, col = TAG_COL[S.tag];
    let sc = q.cur === i ? 1.015 : 1, al = 1;
    if (q.sel >= 0) { const v = clamp((q.t0 - q.st) / 0.25, 0, 1); if (me) sc = 1 + Math.sin(v * Math.PI) * 0.06 + 0.02; else al = 1 - v * 0.75; }
    c.save(); c.globalAlpha = a * al; c.translate(W / 2 + (1 - u) * W, y + CARD_H / 2); c.scale(sc, sc); c.translate(-W / 2, -CARD_H / 2);
    c.fillStyle = 'rgba(200,60,120,.2)'; rr(c, 18, 5, W - 36, CARD_H, 24); c.fill();
    c.fillStyle = '#fff'; rr(c, 18, 0, W - 36, CARD_H, 24); c.fill();
    c.save(); rr(c, 18, 0, W - 36, CARD_H, 24); c.clip(); c.globalAlpha *= 0.16; c.fillStyle = col; c.fillRect(18, 0, 100, CARD_H); c.restore();
    c.strokeStyle = m || me || q.cur === i ? '#ffcf3e' : '#ffd0e2'; c.lineWidth = m || me || q.cur === i ? 6 : 4; rr(c, 18, 0, W - 36, CARD_H, 24); c.stroke();
    skillIcon(k, 68, CARD_H / 2, 36);
    { const fs = S.n.length > 9 ? 21 : 23, room = S.like ? W - 30 - 18 - 12 * (S.like.length + 1.4) - 10 - 130 : 270; c.font = '800 ' + fs + 'px ' + F; const k2 = Math.min(1, room / c.measureText(S.n).width);          // 右上の札に かぶらない はば
      c.save(); c.translate(130, 29); c.scale(k2, k2); txt(c, S.n, 0, 0, fs, '#c23a78', null, 0, 'left'); c.restore(); }
    S.d.forEach((ln, j) => txt(c, ln, 130, (m ? 55 : 60) + j * 21, 15, '#7a5a78', null, 0, 'left'));
    c.fillStyle = col; c.font = '800 12px ' + F; const tw = c.measureText(S.tag).width + 18; rr(c, W - 30 - tw, CARD_H - (m ? 0 : 26) - (m ? 25 : 0), tw, 20, 10); c.fill(); txt(c, S.tag, W - 30 - tw / 2, CARD_H - (m ? 14.5 : 15.5), 12, '#fff', null, 0);
    if (S.like) {                                      // 右上：なかよしの札。もう もっていれば パワーアップ
      const on = likes(k, q.own), s2 = '♥ ' + S.like, lc = TAG_COL[S.like]; c.font = '800 12px ' + F; const lw = c.measureText(s2).width + 18, lx = W - 30 - lw;
      c.fillStyle = on ? lc : '#fff'; c.strokeStyle = lc; c.lineWidth = 2; rr(c, lx, 9, lw, 20, 10); c.fill(); c.stroke(); txt(c, s2, lx + lw / 2, 19.5, 12, on ? '#fff' : lc, null, 0);
      if (on) txt(c, 'パワーアップ！', lx + lw / 2, 37, 11, '#ff7a1a', '#fff', 3);
    }
    if (m) { const pl = 1 + Math.sin(realT * 6) * 0.03; c.save(); c.translate(130, CARD_H - 15); c.scale(pl, pl); c.fillStyle = rainbowGrad(c, 0, 200, (realT * 8) | 0); rr(c, -6, -10.5, 198, 21, 10.5); c.fill(); txt(c, 'くみあわせ「' + m.n + '」', 93, 0.5, m.n.length > 8 ? 11.5 : 12.5, '#fff', '#b0305f', 3.5); c.restore(); }
    c.restore();
  });
  const own = Object.keys(q.own); c.globalAlpha = a;
  if (own.length) { txt(c, 'もっているスキル', W / 2 - own.length * 23 - 12, 612, 14, '#b06a8c', '#fff', 4, 'right'); own.forEach((k, i) => skillIcon(k, W / 2 - own.length * 23 + 22 + i * 46 + 20, 612, 19)); }
  txt(c, 'じかんは とまっているよ。ゆっくり えらんでね', W / 2, own.length ? 654 : 616, 13, '#b06a8c', '#fff', 4);
  txt(c, '♥の ふだと いっしょだと つよくなる ・ くみあわせ 2つで ちょうコンビ！', W / 2, own.length ? 680 : 642, 12, '#b06a8c', '#fff', 4);
  c.restore();
}
// 画面の下に、いまのスキルをならべる
function drawSkillBar() {
  const own = Object.keys(sk); let i = 0;
  for (const k of own) { const x = 28 + i * 40, inMix = MIXES.some(m => mixOn[m.n] && (m.a === k || m.b === k)); if (inMix) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.6 + Math.sin(realT * 5 + i) * 0.3; c.drawImage(GLOW_G, x - 28, 742, 56, 56); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; } skillIcon(k, x, 770, 17, k === 'guard' && !shieldOn); i++; }
}
