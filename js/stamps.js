/* ==========================================================================
   スタンプ帳、名誉市民証、案内係、エレベーター
   ========================================================================== */
(function () {
  'use strict';

  var UC = window.UC, $ = UC.$, $$ = UC.$$, el = UC.el, svg = UC.svg;
  function knowsDeep() { return document.documentElement.classList.contains('knows-deep'); }

  /* ---------- スタンプ ---------- */
  var STAMPS = [
    { id: 'visit', k: '来', name: '来庁', hint: 'ホームページを訪れる' },
    { id: 'mayor', k: '長', name: '市長あいさつ', hint: '市長に話を聞く' },
    { id: 'map', k: '図', name: '街の地図', hint: '地図のピンを3か所押す' },
    { id: 'rabbit', k: '兎', name: 'ウサギが多い地区', hint: 'ウサギではない住民を3名見つける' },
    { id: 'alpaca', k: '毛', name: '一角アルパカ', hint: '像の名言を聞く' },
    { id: 'port', k: '港', name: '港エリア', hint: '汽笛を鳴らすか、魚を釣る' },
    { id: 'slope', k: '坂', name: 'ふんばり坂', hint: '坂を登りきる' },
    { id: 'arcade', k: '串', name: '食べ歩き通り', hint: '焼き鳥をちょうどよく焼く' },
    { id: 'fortune', k: '運', name: '本日のうん勢', hint: 'おみくじを引く' },
    { id: 'resident', k: '民', name: '住民登録', hint: '住民登録（仮）をする' },
    { id: 'b1', k: '地', name: '地下街B1', hint: 'お店を3軒開ける' },
    { id: 'quiz', k: '検', name: 'うんこシティ検定', hint: '検定に合格する' },
    { id: 'horn', k: '角', name: '一角種を見かけた', hint: 'たまに現れるそうです', secret: true },
    { id: 'b2', k: '禁', name: '未開発（のはず）', hint: '公式には、ありません', secret: true },
    { id: 'b3', k: '静', name: 'みんなの家', hint: '公式には、ありません', secret: true }
  ];
  var BY_ID = {}, got = [], lastNew = null;
  STAMPS.forEach(function (s, i) { s.i = i; BY_ID[s.id] = s; });
  function known(id) { return typeof id === 'string' && Object.prototype.hasOwnProperty.call(BY_ID, id); }
  var REGULAR = STAMPS.filter(function (s) { return !s.secret; });
  var SECRET = STAMPS.filter(function (s) { return s.secret; });

  function has(id) { return got.indexOf(id) !== -1; }
  function countOf(list) { return list.filter(function (s) { return has(s.id); }).length; }
  function complete() { return countOf(REGULAR) === REGULAR.length; }

  /* 朱肉のスタンプ（少しかすれて、少し傾いている） */
  function mark(s, cls) {
    var rot = [-8, 5, -3, 9, -6, 3, -10, 6, -2, 8, -5, 4, -7, 7, -4][s.i % 15];
    return svg('svg', { viewBox: '0 0 80 80', 'class': cls || 'stamp-mark', 'aria-hidden': 'true' },
      svg('g', { transform: 'rotate(' + rot + ' 40 40)', fill: 'none', stroke: 'currentColor' }, [
        svg('circle', { cx: 40, cy: 40, r: 35, 'stroke-width': 3.4, 'stroke-dasharray': '74 3 52 2 61 4 30 2' }),
        svg('circle', { cx: 40, cy: 40, r: 29.5, 'stroke-width': 1.1 }),
        svg('text', { x: 40, y: 53, 'text-anchor': 'middle', 'font-size': 36, 'font-weight': 700, fill: 'currentColor', stroke: 'none', style: 'font-family:var(--font-display)', text: s.k })
      ]));
  }

  function updateButton(bump) {
    var c = $('#stamp-count'), b = $('#stampbtn');
    /* 数字は、帳面の「12か所中」と同じ数え方にする（ひみつのぶんは、足さない） */
    var n = countOf(REGULAR);
    if (c) c.textContent = String(n);
    if (b) {
      b.setAttribute('aria-label', 'スタンプ帳を開く（' + n + '個）');
      if (bump) {
        b.classList.remove('is-bump');
        void b.offsetWidth;
        b.classList.add('is-bump');
      }
    }
  }
  function render() {
    var grid = $('#stamp-grid'), prog = $('#stamp-progress'), cert = $('#cert-btn');
    if (!grid) return;
    grid.textContent = '';
    STAMPS.forEach(function (s) {
      var ok = has(s.id), hidden = s.secret && !ok;
      var ring = el('span', { 'class': 'stamp-ring' }, ok ? mark(s) : (s.secret ? '？' : String(s.i + 1)));
      grid.appendChild(el('li', { 'class': 'stamp-slot' + (ok ? ' is-got' : '') + (s.secret ? ' is-secret' : '') + (s.id === lastNew ? ' is-new' : '') }, [
        ring,
        el('span', { 'class': 'stamp-name', text: hidden ? '？？？' : s.name }),
        el('span', { 'class': 'stamp-hint', text: ok ? '押印済み' : hidden ? 'ひみつ' : s.hint })
      ]));
    });
    var r = countOf(REGULAR), sc = countOf(SECRET);
    if (prog) {
      prog.textContent = complete()
        ? '全' + REGULAR.length + 'か所を、めぐり終えました。名誉市民証を、受け取れます。' + (sc ? '（ひみつ：' + sc + '／' + SECRET.length + '）' : '')
        : REGULAR.length + 'か所中 ' + r + 'か所に、スタンプを押しました。' + (sc ? '（ひみつ：' + sc + '／' + SECRET.length + '）' : '');
    }
    if (cert) cert.disabled = !complete();
    lastNew = null;
  }
  function openBook() {
    render();
    UC.openDialog('dlg-stamps');
  }
  function give(id) {
    var s = known(id) ? BY_ID[id] : null;
    if (!s || has(id)) return;
    got.push(id);
    UC.store.set('stamps', got);
    lastNew = id;
    updateButton(true);
    UC.sound.play('stamp');
    var r = countOf(REGULAR);
    var msg = s.secret ? 'ひみつのスタンプ「' + s.name + '」を、押しました。' : 'スタンプ「' + s.name + '」を、押しました。（' + r + '／' + REGULAR.length + '）';
    UC.toast(msg, { kind: 'stamp', icon: mark(s, 'stamp-toast'), ms: 5200, action: { label: '見る', fn: openBook } });
    if (!s.secret && complete()) {
      setTimeout(function () {
        UC.fx.confetti(90);
        UC.sound.play('fanfare');
        UC.toast('全' + REGULAR.length + 'か所のスタンプが、そろいました。名誉市民証を、お受け取りください。', { kind: 'stamp', ms: 9000, action: { label: '受け取る', fn: openBook } });
      }, 1400);
    }
    if ($('#dlg-stamps') && $('#dlg-stamps').open) render();
  }

  /* ---------- 名誉市民証 ---------- */
  function seal() {
    return svg('svg', { viewBox: '0 0 60 60', 'aria-hidden': 'true' }, [
      svg('rect', { x: 4, y: 4, width: 52, height: 52, rx: 5, fill: 'none', stroke: 'currentColor', 'stroke-width': 3.5 }),
      svg('g', { fill: 'currentColor', 'font-size': 19, 'font-weight': 700, 'text-anchor': 'middle', style: 'font-family:var(--font-display)' }, [
        svg('text', { x: 42, y: 27, text: '市' }), svg('text', { x: 42, y: 49, text: '長' }),
        svg('text', { x: 19, y: 27, text: '之' }), svg('text', { x: 19, y: 49, text: '印' })
      ])
    ]);
  }
  function certificate() {
    var body = $('#cert-body');
    if (!body) return;
    var res = UC.store.get('resident', null), name = (res && res.name) ? String(res.name) : 'あなた';
    var d = new Date(), era = d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日';
    body.textContent = '';
    var card = el('div', { 'class': 'cert' }, [
      el('p', { 'class': 'cert-title', text: '名誉市民証' }),
      el('p', { 'class': 'cert-name', text: name + ' 殿' }),
      el('p', { 'class': 'cert-text', text: 'あなたは、うんこシティのホームページをすみずみまでご覧になり、坂を登り、焼き鳥を焼き、スタンプを' + REGULAR.length + 'か所すべてに押されました。よって、ここに名誉市民の称号を贈ります。なお、特典は、とくにありません。' }),
      countOf(SECRET) === SECRET.length ? el('p', { 'class': 'cert-text cert-ps', text: '追伸：例の件は、くれぐれも、ご内密にお願いします。' }) : null,
      el('p', { 'class': 'cert-date', text: era }),
      el('p', { 'class': 'cert-sign' }, [el('span', { text: 'うんこシティ市長' }), el('span', { 'class': 'sign-name', text: 'うんこ' }), seal()])
    ]);
    body.appendChild(card);
    UC.closeDialog('dlg-stamps');
    UC.openDialog('dlg-cert');
    UC.fx.confetti(120);
    UC.sound.play('fanfare');
  }

  /* ---------- 案内係 ---------- */
  var GUIDE = {
    home: ['案内係です。上の景色は、定点カメラの映像です。時刻は、本物です。景色の左上のボタンで、朝・昼・夕・夜を切り替えられます。', '季節は、ページのいちばん上で変えられます。ことばも、変えられます。'],
    spots: ['見どころは、横にすべります。矢印のボタンか、キーボードの左右でどうぞ。最後まで、ご覧ください。'],
    news: ['お知らせは、押すと開きます。右の天気は、きょうの日付から、まじめに決めています。'],
    services: ['おみくじは、一日一回です。住民登録をすると、住民カードがもらえます。チャイムは、音が出ます。'],
    mayor: ['市長は、あなたを目で追っています。押すと、反応します。質問も、できます。'],
    map: ['地図のピンを、押してみてください。マンホールは、気にしないでください。'],
    districts: ['ウサギが多い地区には、ウサギではない住民が、3名います。アルパカは、なでられます。港では、釣りができます。'],
    sights: ['坂は、長押しで登ります。焼き鳥は、黄色のところで上げてください。うまく焼くと、なぜか伸びます。'],
    'comics-games': ['漫画とゲームは、準備中です。検定は、4問以上の正解で合格です。'],
    faq: ['ご意見箱は、紙ひこうきで届きます。どこにも送信されませんので、ご安心ください。'],
    ground: ['ここから、地下です。土の中のものは、押せます。'],
    b1: ['地下街B1です。シャッターを押すと、お店が開きます。ゲームコーナーのはり紙は、よく見ておいてください。'],
    deadend: ['この看板には、さわらないでくださいね。5回くらい、さわらないでくださいね。', 'コントローラーが出てきても、ゲームコーナーのはり紙のことは、思い出さないでください。最後がBとAだなんて、わたしは言っていません。'],
    b2: ['……ここは、ご案内できません。公式には、存在しませんので。', 'わたしは、何も見ていません。', '看板さんは、ああ見えて、やさしい方です。']
  };
  function guide() {
    var btn = $('#guide-btn'), bubble = $('#guide-bubble');
    if (!btn || !bubble) return;
    var idx = {}, timer = 0;
    function line(key) {
      var list = GUIDE[key] || GUIDE.home;
      if (key === 'deadend' && knowsDeep()) list = ['看板は、行方がわかっていません。床の穴は、気にしないでください。', '……落ちましたね。わたしは、見ていませんよ。'];
      var n = idx[key] || 0;
      idx[key] = n + 1;
      return list[n % list.length];
    }
    function show(text, ms) {
      bubble.textContent = UC.say(text);
      bubble.hidden = false;
      btn.classList.remove('is-talk');
      void btn.offsetWidth;
      btn.classList.add('is-talk');
      clearTimeout(timer);
      timer = setTimeout(hide, ms || 9000);
    }
    function hide() { clearTimeout(timer); bubble.hidden = true; }
    btn.addEventListener('click', function () {
      UC.sound.play('pop');
      show(line(UC.guide()));
    });
    bubble.addEventListener('click', hide);
    UC.on('guide', function () { if (!bubble.hidden) hide(); });
    /* はじめのあいさつ。お知らせが出ているあいだは、重ならないように待つ */
    var waits = 0;
    setTimeout(function hello() {
      var tb = $('#toasts');
      if (tb && tb.children.length && waits++ < 6) { setTimeout(hello, 2000); return; }
      if (UC.dialogOpen() || !bubble.hidden) return;
      show(UC.visits > 1 ? 'またのお越し、ありがとうございます。迷ったら、わたしを押してください。' : '案内係です。迷ったら、わたしを押してください。その場所の見どころを、お伝えします。', 7000);
    }, 4200);
  }

  /* ---------- エレベーター ---------- */
  var FLOOR_NAME = { g: '地上', b1: 'B1', b2: 'B2', b3: 'B3' };
  var SEALED = ['B2は、ありません。ボタンに見えるものは、かざりです。', '未開発です。押しても、何も起きません。', 'そんなに気になる方は、B1のいちばん下の看板を、ご覧ください。さわっては、いけません。'];
  function elevator() {
    var now = $('#elev-now'), panel = $('#elev-panel'), floorEl = $('#elev-floor'), box = $('#elevator');
    if (!now || !panel) return;
    var denied = 0, denyClose = null;
    function setOpen(open) {
      panel.hidden = !open;
      now.setAttribute('aria-expanded', String(open));
      /* せまい画面では、お知らせがボタンに重ならないよう、開いているあいだ上へよける */
      document.documentElement.classList.toggle('elev-open', open);
      if (open) {
        var gb = $('#guide-bubble');
        if (gb) gb.hidden = true;
        var k0 = $('.elev-key', panel);
        if (k0) { try { k0.focus({ preventScroll: true }); } catch (e) { /* 古い環境 */ } }
      }
    }
    function showFloor(f) { if (floorEl) floorEl.textContent = FLOOR_NAME[f] || '地上'; }
    now.addEventListener('click', function () {
      setOpen(panel.hidden);
      UC.sound.play('tick');
    });
    $$('.elev-key', panel).forEach(function (key) {
      key.addEventListener('click', function () {
        var f = key.getAttribute('data-floor-go');
        if ((f === 'b2' || f === 'b3') && !knowsDeep()) {
          key.classList.remove('is-deny');
          void key.offsetWidth;
          key.classList.add('is-deny');
          UC.sound.play('deny');
          if (denyClose) denyClose();
          denyClose = UC.toast(SEALED[Math.min(denied, SEALED.length - 1)]);
          denied++;
          return;
        }
        UC.sound.play('ding');
        now.classList.remove('is-move');
        void now.offsetWidth;
        now.classList.add('is-move');
        setTimeout(function () { now.classList.remove('is-move'); }, 1700);
        setOpen(false);
        if (f === 'g') {
          try { window.scrollTo({ top: 0, behavior: UC.reduced ? 'auto' : 'smooth' }); } catch (e) { window.scrollTo(0, 0); }
        } else {
          UC.scrollTo('#' + f);
        }
      });
    });
    document.addEventListener('click', function (e) {
      if (!panel.hidden && box && !box.contains(e.target) && !(e.target.closest && e.target.closest('#toasts, #guide'))) setOpen(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !panel.hidden) { setOpen(false); now.focus(); }
    });
    UC.on('floor', showFloor);
    showFloor(UC.floor());
  }

  UC.stamps = {
    init: function () {
      var saved = UC.store.get('stamps', []);
      got = Array.isArray(saved) ? saved.filter(function (id, i) { return known(id) && saved.indexOf(id) === i; }) : [];
      updateButton(false);

      UC.on('give', give);
      UC.on('horn-seen', function () { give('horn'); });
      UC.on('stamps-open', openBook);
      var b = $('#stampbtn');
      if (b) b.addEventListener('click', function () { UC.sound.play('tick'); openBook(); });
      var cert = $('#cert-btn');
      if (cert) cert.addEventListener('click', function () { if (complete()) certificate(); });

      guide();
      elevator();
    },
    has: has,
    count: function () { return got.length; }
  };
})();
