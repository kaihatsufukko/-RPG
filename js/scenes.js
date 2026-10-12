'use strict';
// ============================================================
//  scenes.js — タイトル・オープニング・ゲームオーバー・章のおわり
// ============================================================

// ほしぞら
const Stars = {
  list: null,
  init() {
    this.list = [];
    for (let i = 0; i < 70; i++) this.list.push({ x: Math.random() * W, y: Math.random() * 150, p: Math.random() * 6, s: Math.random() < 0.15 ? 2 : 1 });
  },
  draw(ctx, t) {
    if (!this.list) this.init();
    for (const s of this.list) {
      const a = 0.4 + 0.6 * Math.abs(Math.sin(t / 40 + s.p));
      ctx.fillStyle = `rgba(255,255,240,${a})`;
      ctx.fillRect(Math.round(s.x), Math.round(s.y), s.s, s.s);
    }
  },
};

function drawNightBg(ctx, t, dunes = true) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#060418'); g.addColorStop(0.55, '#24184a'); g.addColorStop(1, '#5a2c48');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  Stars.draw(ctx, t);
  // つき
  ctx.fillStyle = '#fff4d0';
  ctx.beginPath(); ctx.arc(208, 40, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#24184a';
  ctx.beginPath(); ctx.arc(202, 36, 13, 0, Math.PI * 2); ctx.fill();
  if (!dunes) return;
  // さきゅうと いせき
  ctx.fillStyle = '#1a1028';
  for (let x = 0; x < W; x++) { const y = 168 + Math.sin(x / 40) * 8 + Math.sin(x / 13) * 2; ctx.fillRect(x, y, 1, H - y); }
  ctx.fillStyle = '#120a1c';
  ctx.fillRect(28, 140, 10, 34); ctx.fillRect(62, 150, 8, 24); ctx.fillRect(24, 136, 50, 6); ctx.fillRect(40, 146, 14, 28);
  ctx.fillStyle = '#0c0614';
  for (let x = 0; x < W; x++) { const y = 186 + Math.sin(x / 25 + 2) * 6; ctx.fillRect(x, y, 1, H - y); }
}

// ------------------------------------------------------------
//  タイトル
// ------------------------------------------------------------
const Title = {
  t: 0, menu: null, hasSave: false, started: false,
  enter() {
    this.t = 0; this.started = false;
    Game.running = false;
    this.hasSave = !!Game.localSave();
    Snd.bgm('title');
    this.menu = null;
    this.run();
  },
  refreshMenu() {
    this.menu.setItems([{ label: 'はじめから' }, { label: 'つづきから', disabled: !this.hasSave }]);
  },
  async run() {
    await fadeIn(40);
    // PRESS START
    await waitUntil(() => Input.anyPressed && Engine.scene === Title);
    Snd.unlock();
    Snd.bgm('title');
    Snd.se('ok');
    this.started = true;
    // claude.ai 上なら、クラウドのセーブもさがす（ボタンを おしてから）
    if (!this.hasSave) {
      const timeout = ms => new Promise(r => setTimeout(() => r(null), ms));
      await Promise.race([Store.init(), timeout(3000)]);
      if (await Promise.race([Store.loadRemote(), timeout(3000)])) this.hasSave = true;
    } else Store.init();
    const lw = new ListWin({ x: 84, y: 158, w: 88, h: 44, rowH: 15, pad: 7, textX: 20, cancel: false });
    this.menu = lw;
    this.refreshMenu();
    if (this.hasSave) lw.cursor = 1;
    for (;;) {
      const r = await UI.run(lw);
      if (!r || Engine.scene !== Title) return;
      if (r.index === 0) { await this.newGame(); return; }
      if (r.index === 1) {
        const d = await Game.loadBest();
        if (!d) { Snd.se('buzzer'); continue; }
        await this.continueGame(d);
        return;
      }
    }
  },
  async newGame() {
    Snd.stopBgm(1.2);
    await fadeOut(50);
    Game.newGame();
    setScene(Opening);
  },
  async continueGame(d) {
    Snd.stopBgm(0.8);
    await fadeOut(40);
    Game.applySave(d);
    setScene(Field);
    Field.noBanner = false;
    Field.load(d.mapId, d.x, d.y, d.dir);
    await fadeIn(30);
  },
  update() { this.t++; },
  drawLow(ctx) {
    drawNightBg(ctx, this.t);
    // 宝石
    const gem = SPR.objs.gem;
    const bob = Math.sin(this.t / 30) * 3;
    const gx = W / 2 - 24, gy = 86 + bob;
    const glow = ctx.createRadialGradient(W / 2, gy + 20, 2, W / 2, gy + 20, 44);
    glow.addColorStop(0, `rgba(255,80,120,${0.35 + 0.1 * Math.sin(this.t / 20)})`); glow.addColorStop(1, 'rgba(255,80,120,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    ctx.drawImage(gem, Math.round(gx), Math.round(gy), 48, 39);
    // きらり
    const k = (this.t % 120);
    if (k < 20) {
      const a = Math.sin(k / 20 * Math.PI);
      ctx.fillStyle = `rgba(255,255,255,${a})`;
      const sx = Math.round(gx + 14), sy = Math.round(gy + 8);
      ctx.fillRect(sx - 4, sy, 9, 1); ctx.fillRect(sx, sy - 4, 1, 9);
    }
  },
  drawHigh(ctx) {
    const a = clamp(this.t / 60, 0, 1);
    ctx.globalAlpha = a;
    Gfx.textOutline(ctx, 'ルーシ', W / 2, 26, { size: 34, align: 'center', color: '#ffd878', stroke: '#3a1020', lw: 4 });
    Gfx.textOutline(ctx, '～ かたみの宝石 ～', W / 2, 66, { size: 13, align: 'center', color: '#ffe8f0', stroke: '#2a0a20', lw: 3 });
    ctx.globalAlpha = 1;
    if (!this.started && this.t > 60 && ((this.t >> 5) & 1)) {
      Gfx.textOutline(ctx, 'PRESS START', W / 2, 168, { size: 12, align: 'center', color: '#ffffff' });
      Gfx.text(ctx, document.body.classList.contains('touch') ? 'Ａボタンを おしてね' : 'Ｚキー / Enter を おしてね', W / 2, 186, { size: 9, align: 'center', color: '#c8b8e8' });
    }
    Gfx.text(ctx, '第１章　チャーボの いせき', W / 2, 210, { size: 9, align: 'center', color: '#9a8ab8' });
  },
};

// ------------------------------------------------------------
//  オープニング
// ------------------------------------------------------------
const OPENING_PAGES = [
  ['大魔導士 ラーハルト。', '', 'その弟子の 少女 ルーシは、', 'ものごころ ついた ときから', 'ラーハルトの もとで そだてられてきた。'],
  ['じつの おやの 顔は しらない。', '', 'のこされたのは、', 'あかく すきとおった', '宝石が ひとつ だけ……。'],
  ['「おまえは まだ 子供じゃ」', '', 'ししょうの その ひとことに', 'むっと した ルーシは、', 'こっそり 村を ぬけだした。'],
  ['めざすは さばくの いせき', '「チャーボ」。', '', 'その おくに すむと いう', 'まもの 「サンドマミー」を たおし、', 'ししょうに みとめて もらう ために――。'],
];
const Opening = {
  t: 0, page: -1, alpha: 0, chapter: false, skip: false,
  enter() { this.t = 0; this.page = -1; this.alpha = 0; this.chapter = false; this.skip = false; Fx.fade = 0; this.run(); },
  async run() {
    Snd.bgm('sad', { restart: true });
    for (let p = 0; p < OPENING_PAGES.length && !this.skip; p++) {
      this.page = p;
      for (let i = 0; i <= 30; i++) { this.alpha = i / 30; await wait(1); if (this.skip) break; }
      for (let i = 0; i < 240 && !this.skip; i++) {
        await wait(1);
        if (Input.pressed.a && i > 20) break;
      }
      for (let i = 30; i >= 0; i--) { this.alpha = i / 30; await wait(1); }
    }
    Snd.stopBgm(1.5);
    this.page = -1;
    this.chapter = true;
    for (let i = 0; i <= 30; i++) { this.alpha = i / 30; await wait(1); }
    await wait(120);
    for (let i = 30; i >= 0; i--) { this.alpha = i / 30; await wait(1); }
    Fx.fade = 1;
    setScene(Field);
    Field.noBanner = true;
    Field.load('chaabo1', 6, 2, 'down');
    Field.noBanner = false;
    await fadeIn(40);
  },
  update() {
    this.t++;
    if (Input.pressed.x || Input.pressed.b) this.skip = true;
  },
  drawLow(ctx) { drawNightBg(ctx, this.t, true); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(0, 0, W, H); },
  drawHigh(ctx) {
    ctx.globalAlpha = this.alpha;
    if (this.page >= 0) {
      const lines = OPENING_PAGES[this.page];
      const y0 = H / 2 - lines.length * 9;
      lines.forEach((l, i) => Gfx.text(ctx, l, W / 2, y0 + i * 18, { align: 'center', size: 12 }));
    } else if (this.chapter) {
      Gfx.textOutline(ctx, '第１章', W / 2, 84, { size: 16, align: 'center', color: '#ffd878', stroke: '#2a0a20', lw: 3 });
      Gfx.textOutline(ctx, 'チャーボの いせき', W / 2, 110, { size: 18, align: 'center', color: '#ffffff', stroke: '#2a0a20', lw: 3 });
    }
    ctx.globalAlpha = 1;
    if (this.page >= 0) Gfx.text(ctx, 'Ｂ：スキップ', W - 8, H - 16, { size: 9, align: 'right', color: '#8a7aa8' });
  },
};

// ------------------------------------------------------------
//  ゲームオーバー
// ------------------------------------------------------------
const GameOver = {
  t: 0,
  enter() { this.t = 0; },
  update() { this.t++; },
  drawLow(ctx) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); },
  drawHigh(ctx) {
    const a = clamp(this.t / 90, 0, 1);
    ctx.globalAlpha = a;
    Gfx.textOutline(ctx, 'GAME OVER', W / 2, 90, { size: 22, align: 'center', color: '#c03040', stroke: '#200008', lw: 3 });
    if (this.t > 150) Gfx.text(ctx, 'Ａで タイトルへ', W / 2, 140, { size: 10, align: 'center', color: '#a090a8' });
    ctx.globalAlpha = 1;
  },
};
async function gameOver() {
  Game.running = false;
  setScene(GameOver);
  Snd.bgm('gameover', { restart: true });
  Fx.fade = 0;
  await waitUntil(() => GameOver.t > 150 && Input.pressed.a);
  await fadeOut(40);
  Field.player = null;
  setScene(Title);
}

// ------------------------------------------------------------
//  第１章 おわり（つぎの なかまの よこく）
// ------------------------------------------------------------
const ChapterEnd = {
  t: 0, step: 0, alpha: 0,
  enter() { this.t = 0; this.step = 0; this.alpha = 0; },
  update() { this.t++; },
  drawLow(ctx) {
    drawNightBg(ctx, this.t, false);
    ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, 0, W, H);
    if (this.step === 2 || this.step === 3) {
      ctx.globalAlpha = this.alpha;
      const s = this.step === 2 ? SPR.chars.dean.down[0] : SPR.chars.kid.down[0];
      const sil = Gfx.silhouette(s, '#000000');
      const glow = Gfx.silhouette(s, this.step === 2 ? '#8040c0' : '#40a080');
      const x = 30, y = 60;
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) ctx.drawImage(glow, x + dx * 2, y + dy * 2, 48, 72);
      ctx.drawImage(sil, x, y, 48, 72);
      if (this.step === 3) { ctx.fillStyle = '#000'; ctx.fillRect(x + 46, y - 10, 3, 84); }
      ctx.globalAlpha = 1;
    }
  },
  drawHigh(ctx) {
    ctx.globalAlpha = this.alpha;
    if (this.step === 1) {
      Gfx.textOutline(ctx, '第１章', W / 2, 76, { size: 14, align: 'center', color: '#ffd878', stroke: '#2a0a20', lw: 3 });
      Gfx.textOutline(ctx, 'チャーボの いせき', W / 2, 98, { size: 16, align: 'center', color: '#fff', stroke: '#2a0a20', lw: 3 });
      Gfx.textOutline(ctx, '― おわり ―', W / 2, 128, { size: 12, align: 'center', color: '#e8d8ff', stroke: '#2a0a20', lw: 3 });
    } else if (this.step === 2 || this.step === 3) {
      const leon = this.step === 2;
      Gfx.text(ctx, leon ? 'Ｎｏ．３' : 'Ｎｏ．４', 100, 40, { size: 10, color: leon ? '#c8a8ff' : '#a8ffd8' });
      Gfx.textOutline(ctx, leon ? '［ レオン ］' : '［ ルネ ］', 100, 54, { size: 16, color: '#fff', stroke: leon ? '#200830' : '#082018', lw: 3 });
      const lines = leon
        ? ['３人目の なかま。ねんれい ふしょう。', 'ダークエルフと まぞくの ハーフ。', 'しょっちゅう パーティーから ぬける。']
        : ['４人目の なかま。１４才。', '剣や つえでは なく、ぼうを つかう。', 'パーティーの 中で 最年少。', '暴君と よばれる 王に たいする レジスタンスの リーダー。'];
      let y = 82;
      for (const l of lines) for (const w of wrapText(l, W - 108, 10)) { Gfx.text(ctx, w, 100, y, { size: 10 }); y += 14; }
    } else if (this.step === 4) {
      Gfx.textOutline(ctx, 'ルーシたちの たびは つづく……', W / 2, 80, { size: 13, align: 'center', color: '#fff', stroke: '#2a0a20', lw: 3 });
      Gfx.text(ctx, '原作・キャラクター設定　ノートの 設定資料', W / 2, 128, { size: 10, align: 'center', color: '#d8c8f0' });
      Gfx.text(ctx, 'ゲーム化　Claude', W / 2, 146, { size: 10, align: 'center', color: '#d8c8f0' });
      Gfx.textOutline(ctx, 'TO BE CONTINUED', W / 2, 180, { size: 12, align: 'center', color: '#ffd878', stroke: '#2a0a20', lw: 3 });
    }
    ctx.globalAlpha = 1;
  },
};

async function chapterEnd() {
  Snd.stopBgm(2);
  await fadeOut(80);
  const prevScene = Engine.scene;
  setScene(ChapterEnd);
  Snd.bgm('title', { restart: true });
  Fx.fade = 0;
  const C = ChapterEnd;
  const show = async (step, hold) => {
    C.step = step;
    for (let i = 0; i <= 40; i++) { C.alpha = i / 40; await wait(1); }
    for (let i = 0; i < hold; i++) { await wait(1); if (Input.pressed.a && i > 30) break; }
    for (let i = 40; i >= 0; i--) { C.alpha = i / 40; await wait(1); }
  };
  await show(1, 200);
  C.step = 0; await wait(30);
  C.step = 2; C.alpha = 0;
  await narrateOver('そして、まだ見ぬ なかまたち……');
  await show(2, 280);
  await show(3, 280);
  await show(4, 400);
  await fadeOut(40);
  setScene(prevScene);
  Snd.bgm('house', { restart: true });
  await fadeIn(40);
  const r = await ask(null, '第１章 クリア！\nここまでの きろくを セーブしますか？');
  if (r === 0) await doSave();
}
async function narrateOver(text) {
  await say(null, text, { auto: 100 });
}
