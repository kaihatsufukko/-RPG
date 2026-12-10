/* ==========================================================================
   まちの仕掛け：市長あいさつ、街の地図、地区紹介（ウサギ・アルパカ・港）
   ========================================================================== */
(function () {
  'use strict';

  var UC = window.UC, $ = UC.$, $$ = UC.$$, el = UC.el;
  function knowsDeep() { return document.documentElement.classList.contains('knows-deep'); }

  /* ---------- 市長 ---------- */
  function mayor() {
    var portrait = $('#mayor-portrait'), bubble = $('#mayor-bubble'), section = $('#mayor');
    if (!portrait || !bubble) return;
    var svg = $('svg', portrait), pl = $('#mayor-pl'), pr = $('#mayor-pr');
    var eyes = [[pl, 154.4, 191.8], [pr, 205.6, 191.8]];
    var queued = false, mx = 0, my = 0, sadTimer = 0;

    /* 目が、カーソルを追う */
    function look() {
      queued = false;
      var r = svg.getBoundingClientRect();
      if (!r.width) return;
      var k = 360 / r.width, x = (mx - r.left) * k, y = (my - r.top) * k;
      eyes.forEach(function (e) {
        if (!e[0]) return;
        var dx = x - e[1], dy = y - e[2], d = Math.sqrt(dx * dx + dy * dy) || 1, m = Math.min(1, d / 160);
        e[0].setAttribute('cx', (e[1] + dx / d * 6.4 * m).toFixed(1));
        e[0].setAttribute('cy', (e[2] + dy / d * 4.6 * m).toFixed(1));
      });
    }
    document.addEventListener('pointermove', function (e) {
      if (section && !section.classList.contains('is-inview')) return;
      mx = e.clientX; my = e.clientY;
      if (!queued) { queued = true; window.requestAnimationFrame(look); }
    }, { passive: true });

    function say(text, sad) {
      UC.type(bubble, text, { tick: function () { UC.sound.play('type'); } });
      clearTimeout(sadTimer);
      portrait.classList.toggle('is-sad', !!sad);
      if (sad) sadTimer = setTimeout(function () { portrait.classList.remove('is-sad'); }, 4200);
    }

    var POKE = ['……。', '市長です。', 'さわらないでください。', '公務中です。', '……くすぐったいです。', 'いま、笑っていません。', '見た目については、ご覧のとおりです。', '……。', 'これ以上は、条例で禁止されています。'];
    var pokes = 0;
    portrait.addEventListener('click', function () {
      portrait.classList.remove('is-poked');
      void portrait.offsetWidth;
      portrait.classList.add('is-poked');
      setTimeout(function () { portrait.classList.remove('is-poked'); }, 460);
      UC.sound.play('pop');
      say(POKE[Math.min(pokes, POKE.length - 1)], pokes >= POKE.length - 1);
      pokes++;
      UC.give('mayor');
    });

    var asked = {};
    var QA = {
      name: ['偶然です。', '偶然です、と申し上げています。', '……偶然です。'],
      win: ['たまたまです。選挙は、公正に行われました。', '開票の結果、たまたま、わたしでした。'],
      place: ['ふんばり坂の上です。街が、見えます。ふんばった甲斐が、あります。', '港です。汽笛を聞くと、落ち着きます。顔には、出ませんが。'],
      holiday: ['一角アルパカの像の前で、何を成し遂げたのかを、考えています。まだ、わかりません。', '食べ歩き通りで、焼き鳥を買います。大きいので、一日かかります。']
    };
    $$('[data-mayor-q]').forEach(function (chip) {
      chip.addEventListener('click', function () {
        var k = chip.getAttribute('data-mayor-q'), n = asked[k] || 0;
        asked[k] = n + 1;
        $$('[data-mayor-q]').forEach(function (c) { c.setAttribute('aria-pressed', String(c === chip)); });
        if (k === 'b2') {
          if (knowsDeep()) say(n % 2 === 0 ? '……見ましたね。' : '市長として、何も申し上げられません。ご内密に、お願いします。', true);
          else say(n === 0 ? 'ありません。' : n === 1 ? '……ありません。' : 'ありません。看板にも、さわらないでください。', true);
        } else {
          var list = QA[k] || ['……。'];
          say(list[Math.min(n, list.length - 1)], false);
        }
        /* 画面のせまい端末では、答える市長が上に隠れているので、そこまで戻す */
        var br = bubble.getBoundingClientRect(), gn = $('#gnav');
        if (br.top < (gn ? gn.offsetHeight : 52) || br.bottom > window.innerHeight) UC.scrollTo(portrait);
        UC.give('mayor');
      });
    });
  }

  /* ---------- 街の地図 ---------- */
  var SPOTS = {
    slope: ['ふんばり坂', '名物の坂です。上から見下ろすと、街が広がります。冬は、たいへんすべります。', '#slope', '坂を登ってみる'],
    arcade: ['食べ歩き通り商店街', '食べ歩きが楽しい商店街です。名物は、大きな焼き鳥のお店です。', '#arcade', '焼き鳥を焼いてみる'],
    rabbit: ['ウサギが多い地区', 'ウサギが多めに暮らす地区です。全員がウサギというわけではありません。', '#district-rabbit', '地区のようすを見る'],
    alpaca: ['一角アルパカ', 'アルパカが多い地区です。実績を残した一角アルパカの像が立っています。', '#district-alpaca', '像を見に行く'],
    port: ['港エリア', '港のあるエリアです。船が出入りし、朝には市が立ちます。', '#district-port', '港へ行く'],
    b1: ['地下街（B1）', '冬でも歩きやすい、公式の地下商店街です。地下は、B1だけです。', '#b1', '地下街へ降りる'],
    hall: ['うんこシティ役所', 'うんこシティ役所です。市長室は3階にあります。市長は、だいたい在庁しています。', '#mayor', '市長あいさつを読む']
  };
  function map() {
    var infoBox = $('#map-info'), list = $('#map-list'), pins = $$('#citymap .pin');
    if (!infoBox || !pins.length) return;
    var seen = {}, buttons = {};
    /* せまい画面では地図が横に動くので、はじめは街のまんなかを見せる */
    var frame = $('.map-frame');
    if (frame && frame.scrollWidth > frame.clientWidth + 4) frame.scrollLeft = (frame.scrollWidth - frame.clientWidth) / 2;

    function show(title, text, href, label) {
      infoBox.textContent = '';
      infoBox.appendChild(el('h3', { text: title }));
      infoBox.appendChild(el('p', { text: text }));
      if (href) infoBox.appendChild(el('a', { 'class': 'btn btn-civic', href: href, text: label }));
    }
    function select(key) {
      var s = SPOTS[key];
      if (!s) return;
      pins.forEach(function (p) { p.classList.toggle('is-on', p.getAttribute('data-spot') === key); });
      Object.keys(buttons).forEach(function (k) { buttons[k].classList.toggle('is-on', k === key); });
      show(s[0], s[1], s[2], s[3]);
      UC.sound.play('pop');
      seen[key] = true;
      if (Object.keys(seen).length >= 3) UC.give('map');
    }
    pins.forEach(function (p) {
      var key = p.getAttribute('data-spot');
      p.addEventListener('click', function () { select(key); });
      p.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(key); }
      });
      if (list && SPOTS[key]) {
        var b = el('button', { type: 'button', text: SPOTS[key][0], on: { click: function () { select(key); } } });
        buttons[key] = b;
        list.appendChild(el('li', null, b));
      }
    });

    /* マンホール（気にしないでください） */
    var hole = $('#manhole'), taps = 0;
    if (hole) {
      var poke = function () {
        taps++;
        hole.classList.remove('is-rattle');
        void hole.getBoundingClientRect();
        hole.classList.add('is-rattle');
        UC.sound.play('rattle');
        pins.forEach(function (p) { p.classList.remove('is-on'); });
        Object.keys(buttons).forEach(function (k) { buttons[k].classList.remove('is-on'); });
        if (taps % 3 === 0) {
          hole.classList.add('is-peek');
          setTimeout(function () { hole.classList.remove('is-peek'); }, 2200);
          show('マンホール', knowsDeep() ? '下の人たちが、こちらを見ています。手をふると、ふり返してくれます。' : '……いま、目が合いませんでしたか。気のせいです。地下には、誰も住んでいません。');
        } else {
          show('マンホール', 'マンホールです。気にしないでください。');
        }
      };
      hole.addEventListener('click', poke);
      hole.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); poke(); }
      });
    }
  }

  /* ---------- ウサギが多い地区 ---------- */
  function earedUnko() {
    /* うさ耳をつけた、うんこ */
    return UC.svg('svg', { viewBox: '0 -16 64 88', 'aria-hidden': 'true' }, [
      UC.svg('ellipse', { cx: 24, cy: 0, rx: 4.2, ry: 12, fill: '#fbfbf8', transform: 'rotate(-10 24 0)' }),
      UC.svg('ellipse', { cx: 40, cy: 0, rx: 4.2, ry: 12, fill: '#fbfbf8', transform: 'rotate(10 40 0)' }),
      UC.svg('ellipse', { cx: 24, cy: 1, rx: 1.8, ry: 8, fill: '#f3b7b0', transform: 'rotate(-10 24 0)' }),
      UC.svg('ellipse', { cx: 40, cy: 1, rx: 1.8, ry: 8, fill: '#f3b7b0', transform: 'rotate(10 40 0)' }),
      UC.svg('path', { d: 'M21 12q11-7 22 0', fill: 'none', stroke: '#3f4a55', 'stroke-width': 2.2, 'stroke-linecap': 'round' }),
      UC.svg('use', { href: '#chr-unko' })
    ]);
  }
  function rabbits() {
    var field = $('#rabbit-field'), art = $('#district-rabbit');
    if (!field) return;
    var list = [], found = 0, hornTold = false;
    var totalEl = $('#rb-total'), rabEl = $('#rb-rabbits'), rateEl = $('#rb-rate'), foundEl = $('#rabbit-found'), addBtn = $('#rabbit-add');

    function stats() {
      var rab = list.filter(function (r) { return r.kind === 'rabbit'; }).length;
      if (totalEl) totalEl.textContent = list.length;
      if (rabEl) rabEl.textContent = rab;
      if (rateEl) rateEl.textContent = Math.round(rab / list.length * 100);
    }
    function place(r, x, y) {
      r.x = UC.clamp(x, 5, 95); r.y = UC.clamp(y, 62, 97);
      r.node.style.left = r.x.toFixed(1) + '%';
      r.node.style.top = r.y.toFixed(1) + '%';
      /* ウサギ以外は、ウサギの陰に隠れて押せなくならないよう、いつも手前に置く */
      r.node.style.zIndex = String(Math.round(r.y) + (r.kind === 'rabbit' ? 0 : 40));
    }
    function add(kind, opt, popIn) {
      opt = opt || {};
      var art2, label = '', w = '';
      if (kind === 'unko') { art2 = earedUnko(); label = 'うんこ（うさ耳つき）'; w = '9%'; }
      else if (kind === 'alpaca') { art2 = UC.chr('alpaca', { fur: '#fbfbf8', cloth: '#c8402f' }); label = 'アルパカ'; w = '9.5%'; }
      else if (kind === 'gull') { art2 = UC.chr('gull'); label = 'かもめ'; w = '7%'; }
      else art2 = UC.chr('rabbit', { fur: opt.fur || UC.pick(UC.fx.coats), cloth: UC.pick(UC.fx.cloths), horn: opt.horn });
      var node = el('button', {
        type: 'button', 'class': 'resident' + (kind === 'rabbit' ? '' : ' is-other') + (popIn ? ' is-in' : ''),
        'aria-label': kind === 'rabbit' ? (opt.horn ? '住民（角がある）' : '住民') : '住民（よく見ると、ウサギではない）',
        style: w ? 'width:' + w : null
      }, el('span', { 'class': 'hopper' }, art2));
      var r = { node: node, kind: kind, horn: !!opt.horn, label: label, found: false };
      node.addEventListener('click', function () { tap(r); });
      field.appendChild(node);
      list.push(r);
      place(r, opt.x != null ? opt.x : UC.rand(6, 94), opt.y != null ? opt.y : UC.rand(64, 96));
      if (Math.random() < 0.5) node.classList.add('is-flip');
      return r;
    }
    function hop(r) {
      r.node.classList.remove('is-hop');
      void r.node.offsetWidth;
      r.node.classList.add('is-hop');
    }
    function tap(r) {
      hop(r);
      if (r.kind === 'rabbit') {
        UC.sound.play('hop');
        if (r.horn && !hornTold) {
          hornTold = true;
          UC.emit('horn-seen');
        }
        return;
      }
      if (r.found) { UC.sound.play('pop'); return; }
      r.found = true;
      found++;
      place(r, UC.clamp(r.x, 20, 86), r.y);
      r.node.classList.add('is-found');
      r.node.setAttribute('data-label', r.label);
      r.node.setAttribute('aria-label', r.label + '（見つけた）');
      UC.sound.play('ok');
      if (foundEl) {
        foundEl.textContent = found >= 3 ? '3名とも見つかりました。ウサギが多い地区ですが、全員がウサギというわけではありません。'
          : '見つけた住民：' + found + '／3名（' + r.label + 'でした）';
      }
      if (found >= 3) { UC.give('rabbit'); UC.fx.confetti(40); }
    }

    var i;
    for (i = 0; i < 14; i++) add('rabbit', { x: 8 + (i % 7) * 13.5 + UC.rand(-4, 4), y: 68 + Math.floor(i / 7) * 16 + UC.rand(-4, 8) });
    add('unko', { x: UC.rand(18, 42), y: UC.rand(70, 92) });
    add('alpaca', { x: UC.rand(58, 88), y: UC.rand(76, 95) });
    add('gull', { x: UC.rand(40, 60), y: UC.rand(66, 80) });
    stats();

    if (addBtn) {
      addBtn.addEventListener('click', function () {
        if (list.length >= 40) {
          if (foundEl) foundEl.textContent = 'これ以上ふえると、ウサギだけの地区になってしまいます。全員がウサギというわけには、いきません。';
          UC.sound.play('deny');
          return;
        }
        var horn = Math.random() < 0.07;
        var r = add('rabbit', { horn: horn }, true);
        setTimeout(function () { r.node.classList.remove('is-in'); }, 450);
        UC.sound.play('hop');
        stats();
      });
    }

    /* ときどき、何名かが移動する */
    if (!UC.reduced) {
      setInterval(function () {
        if (document.hidden || (art && !art.classList.contains('is-inview'))) return;
        for (var k = 0; k < 2; k++) {
          var r = UC.pick(list);
          if (r.found) continue;
          var nx = UC.clamp(r.x + UC.rand(-14, 14), 5, 95), ny = UC.clamp(r.y + UC.rand(-7, 7), 62, 97);
          r.node.classList.toggle('is-flip', nx < r.x);
          place(r, nx, ny);
          hop(r);
        }
      }, 2300);
    }
  }

  /* ---------- 一角アルパカ ---------- */
  function alpaca() {
    var statue = $('#statue'), bubble = $('#statue-bubble'), plaque = $('#plaque'), plaqueText = $('#plaque-text');
    var mofu = $('#mofu-alpaca'), meter = $('#mofu-meter'), mofuText = $('#mofu-text'), stage = mofu ? mofu.parentNode : null;
    var hideTimer = 0, heard = 0;

    function quote() {
      if (!bubble) return;
      heard++;
      bubble.hidden = false;
      var extra = $('.quote-extra', bubble);
      if (heard >= 4 && !extra) bubble.appendChild(el('span', { 'class': 'quote-extra', style: 'display:block', text: '何度聞いても、功績は思い出せません。' }));
      statue.classList.add('is-on');
      UC.sound.play('ding');
      clearTimeout(hideTimer);
      hideTimer = setTimeout(function () { bubble.hidden = true; statue.classList.remove('is-on'); }, 5200);
      UC.give('alpaca');
    }
    if (statue) statue.addEventListener('click', quote);
    if (plaque && plaqueText) {
      var reads = 0;
      plaque.addEventListener('click', function () {
        reads++;
        plaqueText.textContent = reads % 2 === 1 ? '台座の銘板：「一角アルパカ　ここに ＿＿＿＿ を成し遂げる」。肝心なところが、すり減って読めません。'
          : '台座の銘板：裏側には「くわしくは、本人まで」とあります。本人は、像です。';
        UC.sound.play('tick');
      });
    }

    /* なでると、モフモフ度が上がる */
    if (!mofu || !meter || !stage) return;
    var amount = 0, down = false, lx = 0, ly = 0, lastPuff = 0, lastSound = 0, done = false, idle = 0;
    function render() {
      meter.style.width = Math.min(100, amount) + '%';
      if (mofuText) mofuText.textContent = Math.round(amount) + '%';
    }
    function puff(x, y) {
      var r = stage.getBoundingClientRect();
      var p = el('i', { 'class': 'puff', style: 'left:' + (x - r.left - 6).toFixed(0) + 'px;top:' + (y - r.top - 6).toFixed(0) + 'px;--dx:' + UC.randInt(-34, 34) + 'px;--dy:' + UC.randInt(-56, -22) + 'px' });
      stage.appendChild(p);
      setTimeout(function () { if (p.parentNode) p.parentNode.removeChild(p); }, 950);
    }
    function gain(v, x, y) {
      amount = Math.min(200, amount + v);
      render();
      var now = Date.now();
      if (!UC.reduced && now - lastPuff > 70) { lastPuff = now; puff(x, y); }
      if (now - lastSound > 150) { lastSound = now; UC.sound.play('mofu'); }
      mofu.classList.add('is-touch');
      clearTimeout(idle);
      idle = setTimeout(function () { mofu.classList.remove('is-touch'); }, 260);
      if (!done && amount >= 100) {
        done = true;
        mofu.classList.add('is-happy');
        UC.sound.play('alpaca');
        UC.fx.confetti(36);
        UC.toast('モフモフ度が、100%に達しました。アルパカが、大志を抱いています。');
        setTimeout(function () { mofu.classList.remove('is-happy'); }, 3200);
        setTimeout(function () { if (bubble && statue) quote(); }, 3200);
      }
      if (amount >= 200 && mofuText) mofuText.textContent = '測定不能';
    }
    mofu.addEventListener('pointerdown', function (e) {
      down = true; lx = e.clientX; ly = e.clientY;
      try { mofu.setPointerCapture(e.pointerId); } catch (err) { /* 対応していない環境 */ }
      gain(3, e.clientX, e.clientY);
    });
    mofu.addEventListener('pointermove', function (e) {
      if (!down && e.pointerType !== 'mouse') return;
      var d = Math.abs(e.clientX - lx) + Math.abs(e.clientY - ly);
      lx = e.clientX; ly = e.clientY;
      if (!down && d === 0) return;
      gain(Math.min(6, d * (down ? 0.09 : 0.045)), e.clientX, e.clientY);
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) {
      mofu.addEventListener(ev, function () { down = false; });
    });
    mofu.addEventListener('pointerenter', function (e) { lx = e.clientX; ly = e.clientY; });
    mofu.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      var r = mofu.getBoundingClientRect();
      gain(12, r.left + r.width / 2, r.top + r.height / 3);
    });
    render();
  }

  /* ---------- 港エリア ---------- */
  var CATCH = [
    ['ニシン', 'ニシンが釣れました。春を告げる魚です。いまは、春ではありませんが。', 16],
    ['ホッケ', 'ホッケが釣れました。開きにすると、大きくなります。', 14],
    ['イカ', 'イカが釣れました。朝市へ持っていくと、喜ばれます。', 14],
    ['サクラエビ', 'サクラエビが、ひとつかみ釣れました。釣り針で、どうやって。', 10],
    ['マグロ', '大物です。マグロが釣れました。埠頭が、少しかたむきました。', 5],
    ['長ぐつ', '長ぐつが釣れました。もう片方も、どこかにあるはずです。', 10],
    ['片方だけの手袋', '片方だけの手袋が釣れました。地下街の「ぬくぬく」へ、お届けください。', 9],
    ['ビンに入った手紙', 'ビンに入った手紙が釣れました。「したに だれか います」と、あります。いたずらでしょう。', 6],
    ['（かもめに取られた）', '釣れましたが、かもめに横取りされました。かもめは、反省していません。', 8]
  ];
  function port() {
    var stage = $('#port-stage'), horn = $('#port-horn'), fish = $('#port-fish'), log = $('#port-log'), pop = $('#port-pop');
    if (!stage) return;
    var hornTimer = 0, state = 'idle', timer = 0, popTimer = 0, got = [];

    if (horn) {
      horn.addEventListener('click', function () {
        stage.classList.remove('is-horn');
        void stage.offsetWidth;
        stage.classList.add('is-horn');
        clearTimeout(hornTimer);
        hornTimer = setTimeout(function () { stage.classList.remove('is-horn'); }, 1900);
        if (UC.sound.isOn()) { UC.sound.play('horn'); setTimeout(function () { UC.sound.play('gull'); }, 900); }
        else UC.sound.offer(function () { UC.sound.play('horn'); });
        if (log && state === 'idle' && !got.length) log.textContent = 'ボーーーッ。かもめが3羽、飛び立ちました。すぐ、戻ってきます。';
        UC.give('port');
      });
    }
    function showPop(text) {
      if (!pop) return;
      pop.textContent = text;
      pop.hidden = false;
      clearTimeout(popTimer);
      popTimer = setTimeout(function () { pop.hidden = true; }, 4200);
    }
    function reset() {
      state = 'idle';
      clearTimeout(timer);
      stage.classList.remove('is-fishing', 'is-bite');
      if (fish) fish.textContent = '釣りをする';
    }
    function writeLog() {
      if (!log) return;
      var names = got.slice(-4).join('、');
      log.textContent = '本日の釣果：' + names + (got.length > 4 ? ' ほか' : '') + '（計' + got.length + '）';
    }
    if (fish) {
      fish.addEventListener('click', function () {
        if (state === 'idle') {
          state = 'wait';
          stage.classList.add('is-fishing');
          fish.textContent = 'あたりを待つ……';
          if (pop) pop.hidden = true;
          UC.sound.play('splash');
          timer = setTimeout(function () {
            state = 'bite';
            stage.classList.add('is-bite');
            fish.textContent = 'いまだ！ 引き上げる';
            UC.sound.play('tick');
            timer = setTimeout(function () {
              reset();
              showPop('にげられました。魚は、待ってくれません。');
            }, 1500);
          }, UC.rand(1400, 3800));
        } else if (state === 'wait') {
          reset();
          showPop('早すぎました。魚は、まだ考え中でした。');
          UC.sound.play('deny');
        } else if (state === 'bite') {
          var total = CATCH.reduce(function (s, c) { return s + c[2]; }, 0), x = Math.random() * total, i = 0;
          while (i < CATCH.length - 1 && (x -= CATCH[i][2]) > 0) i++;
          reset();
          got.push(CATCH[i][0]);
          showPop(CATCH[i][1]);
          writeLog();
          UC.sound.play(i === 4 ? 'fanfare' : 'ok');
          if (i === 8) UC.sound.play('gull');
          UC.give('port');
        }
      });
    }
  }

  /* ---------- そのほかの地区（調査中） ---------- */
  var MEMO = ['調査員が、まだ戻ってきていません。', '資料は、あります。開けたら、白紙でした。', 'この地区は、きょうは見つかりませんでした。'];
  function unknown() {
    $$('.unknown').forEach(function (b) {
      b.addEventListener('click', function () {
        var open = b.classList.toggle('is-open'), q = $('.unknown-q', b), t = $('.unknown-t', b);
        var idx = parseInt(b.getAttribute('data-unknown'), 10) || 0;
        if (q) UC.setText(q, open ? '調査メモ' : '？');
        if (t) UC.setText(t, open ? MEMO[idx % MEMO.length] : '調査中');
        UC.sound.play('tick');
      });
    });
  }

  UC.town = {
    init: function () {
      mayor();
      map();
      rabbits();
      alpaca();
      port();
      unknown();
    }
  };
})();
