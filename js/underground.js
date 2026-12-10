/* ==========================================================================
   地面から下：土の中、B1地下街、看板、コントローラー、そして……
   （この先の内容は、公式には「未開発」ということになっている）
   ========================================================================== */
(function () {
  'use strict';

  var UC = window.UC, $ = UC.$, $$ = UC.$$, el = UC.el;
  var root = document.documentElement;
  function knowsDeep() { return root.classList.contains('knows-deep'); }

  /* ---------- 土の中のもの ---------- */
  var BURIED = {
    fossil: ['アンモナイトの化石です。うんこでは、ありません。よく、まちがえられます。', '何度見ても、化石です。'],
    capsule: ['金属の筒です。中に、手紙が入っていました。「うえは、まだ、ありますか」。差出人は、不明です。', '手紙の裏には「へんじは、いりません」と、あります。'],
    pipe: ['土管です。奥で、何かが光りました。……気のせいです。', '土管です。のぞきこむと、向こうも、のぞいている気がします。'],
    stone: ['石です。目が合った気がしますが、石に、目はありません。', '石です。地上の石は、まばたきをしません。']
  };
  var BURIED_DEEP = {
    pipe: '土管です。下の人たちの、通り道だったようです。',
    stone: '石です。会釈されました。会釈を、返しておきました。'
  };
  function buried() {
    var msg = $('#buried-msg'), timer = 0, count = {};
    $$('.buried').forEach(function (b) {
      var k = b.getAttribute('data-buried');
      b.addEventListener('click', function () {
        var n = count[k] || 0;
        count[k] = n + 1;
        var lines = BURIED[k] || ['土です。'];
        var text = (knowsDeep() && BURIED_DEEP[k]) ? BURIED_DEEP[k] : lines[Math.min(n, lines.length - 1)];
        if (k === 'capsule') b.classList.add('is-open');
        if (k === 'pipe' || k === 'stone') {
          b.classList.add('is-peek');
          setTimeout(function () { b.classList.remove('is-peek'); }, 1500);
        }
        UC.sound.play('pop');
        if (!msg) return;
        msg.textContent = text;
        msg.hidden = false;
        clearTimeout(timer);
        timer = setTimeout(function () { msg.hidden = true; }, 6000);
      });
    });
  }

  /* ---------- 階段を降りる住民（スクロールに合わせて一段ずつ） ---------- */
  function stairs() {
    var strata = $('#strata'), w = $('#stair-walker'), ground = $('#ground');
    if (!strata || !w) return;
    var lastK = -1;
    function update() {
      var r = strata.getBoundingClientRect();
      if (!r.height) return;
      var p = UC.clamp((window.innerHeight * 0.62 - r.top) / r.height, 0, 1);
      var k = Math.min(19, Math.floor(p * 20));
      if (k === lastK) return;
      lastK = k;
      w.style.left = (70.6 + 1.2 * k).toFixed(1) + '%';
      w.style.top = (5 * (k + 1)) + '%';
    }
    UC.on('scroll', update);
    window.addEventListener('resize', update);
    update();
  }

  /* ---------- B1のお店 ---------- */
  function shops() {
    var list = $$('.shop'), opened = {}, allTold = false;
    list.forEach(function (shop) {
      var sh = $('.shutter', shop), key = shop.getAttribute('data-shop');
      if (!sh) return;
      sh.addEventListener('click', function () {
        var open = shop.classList.toggle('is-open');
        sh.setAttribute('aria-expanded', String(open));
        sh.setAttribute('aria-label', String(sh.getAttribute('aria-label') || '').replace(/を(開ける|閉める)$/, open ? 'を閉める' : 'を開ける'));
        UC.sound.play('shutter');
        if (!open) return;
        opened[key] = true;
        var n = Object.keys(opened).length;
        if (n >= 3) UC.give('b1');
        if (n >= list.length && !allTold) {
          allTold = true;
          UC.toast('全店、開店しました。地下街が、にぎわっています。');
        }
      });
    });
  }
  function infoLine() {
    var line = $('.shop[data-shop="info"] .shop-line');
    if (line) UC.setText(line, knowsDeep() ? 'B2ですか。……ございません、ということに、なっております。' : 'B2ですか。ございません。エレベーターにも、ボタンはございません。');
  }

  /* ---------- 看板とコントローラー ---------- */
  var SEQ = ['U', 'U', 'D', 'D', 'L', 'R', 'L', 'R', 'B', 'A'];
  var MARK = { U: '↑', D: '↓', L: '←', R: '→', B: 'B', A: 'A' };
  var SMALL = ['※ 看板には、さわらないでください。', '※ 看板には、さわらないでください。（2回目です）', '※ 本当に、さわらないでください。', '※ ボルトが、ゆるんでいます。', '※ ……何か、出てきました。'];
  var sign, bubble, pad, lcd, deadend, small, note, footer, deepEl, world;
  var taps = 0, buf = [], clears = 0, misses = 0, inputs = 0, falling = false, bubbleTimer = 0, lcdTimer = 0;

  function say(text, ms) {
    if (!bubble) return;
    bubble.hidden = true;
    void bubble.offsetWidth;
    bubble.textContent = text;
    bubble.hidden = false;
    /* 画面の低い端末では、せりふがメニューの裏に入るので、見えるところまで戻す */
    var bt = bubble.getBoundingClientRect().top, lim = navOffset() + 6;
    if (!falling && bt < lim) {
      try { window.scrollBy({ top: bt - lim, behavior: UC.reduced ? 'auto' : 'smooth' }); } catch (e) { window.scrollBy(0, bt - lim); }
    }
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(function () { bubble.hidden = true; }, ms || 3200);
  }
  function wob() {
    sign.classList.remove('is-wob');
    void sign.offsetWidth;
    sign.classList.add('is-wob');
  }
  function lcdShow(text, hit) {
    if (!lcd) return;
    lcd.textContent = text;
    if (hit) {
      lcd.classList.remove('is-hit');
      void lcd.offsetWidth;
      lcd.classList.add('is-hit');
    }
  }
  function lcdIdle() {
    clearTimeout(lcdTimer);
    lcdTimer = setTimeout(function () {
      if (falling || matched() > 0) return;
      lcdShow(hint());
    }, 2600);
  }
  /* まちがえるほど、だんだん親切になる（誰でも、いつかは入れる） */
  function hint() {
    var wasted = inputs - clears * SEQ.length;   /* 正しく入れたぶんは、数えない */
    if (misses >= 22 || wasted >= 70) return '↑↑↓↓←→←→BA';
    if (misses >= 12 || wasted >= 40) return '↑↑↓↓←→←→ ト…';
    if (misses >= 5 || wasted >= 16) return 'ヒント：ゲームコーナー';
    return clears === 0 ? 'コマンド ヲ ドウゾ' : clears === 1 ? 'モウ イチド？' : 'ホントウニ？';
  }
  function matched() {
    for (var n = Math.min(buf.length, SEQ.length); n > 0; n--) {
      var ok = true;
      for (var i = 0; i < n; i++) if (buf[buf.length - n + i] !== SEQ[i]) { ok = false; break; }
      if (ok) return n;
    }
    return 0;
  }
  function showPad() {
    if (!pad || !pad.hidden) return;
    pad.hidden = false;
    UC.sound.play('padin');
    lcdShow(hint());
    var first = $('.dk-u', pad);
    if (first) { try { first.focus({ preventScroll: true }); } catch (e) { /* 古い環境 */ } }
    setTimeout(function () {
      var r = pad.getBoundingClientRect();
      if (r.bottom > window.innerHeight - 10) {
        /* 看板が、メニューの裏に隠れるところまでは動かさない */
        var room = sign ? sign.getBoundingClientRect().top - (navOffset() + 80) : 9999;
        var dy = Math.min(r.bottom - window.innerHeight + 90, Math.max(0, room));
        if (dy > 0) { try { window.scrollBy({ top: dy, behavior: UC.reduced ? 'auto' : 'smooth' }); } catch (e) { window.scrollBy(0, dy); } }
      }
    }, 120);
  }
  function tapSign() {
    if (falling) return;
    taps++;
    wob();
    UC.sound.play('rattle');
    if (taps <= 5) {
      sign.setAttribute('data-tap', String(taps));
      var bolt = $('.sb' + (taps - 1), sign);
      if (bolt) bolt.classList.add('is-gone');
      if (small) UC.setText(small, SMALL[taps - 1]);
      if (taps === 5) showPad();
      return;
    }
    if (clears >= 1) say(clears === 1 ? 'さわるな' : 'やめろと いっている', 2000);
    else if (taps === 9) say('……', 1600);
  }
  function press(k) {
    if (falling || !pad || pad.hidden) return;
    var key = $('[data-k="' + k + '"]', pad);
    if (key) {
      key.classList.add('is-down');
      setTimeout(function () { key.classList.remove('is-down'); }, 130);
    }
    UC.sound.play('padkey', k);
    inputs++;
    buf.push(k);
    if (buf.length > SEQ.length) buf.shift();
    var m = matched();
    if (m === SEQ.length) { buf = []; complete(); return; }
    if (m > 0) {
      lcdShow(SEQ.slice(0, m).map(function (c) { return MARK[c]; }).join(''));
      clearTimeout(lcdTimer);
    } else {
      misses++;
      lcdShow('……');
      lcdIdle();
    }
  }
  function complete() {
    clears++;
    clearTimeout(lcdTimer);
    if (clears === 1) {
      sign.classList.add('is-awake');
      wob();
      say('何をする', 3600);
      lcdShow('1/3 …ナニカ イッタ', true);
      if (deadend) deadend.setAttribute('data-stage', '1');
      if (small) UC.setText(small, '※ 看板が、何か言いました。気のせいです。');
      UC.sound.play('rumble', 0.5);
      lcdIdle();
    } else if (clears === 2) {
      sign.classList.remove('is-angry');
      void sign.offsetWidth;
      sign.classList.add('is-angry');
      say('やめろ', 3600);
      lcdShow('2/3 …ユカガ ナッタ', true);
      if (deadend) deadend.setAttribute('data-stage', '2');
      var b1 = $('#b1');
      if (b1) b1.classList.add('is-flicker');
      if (small) UC.setText(small, '※ これ以上は、本当に、おやめください。');
      UC.sound.play('rumble', 0.9);
      if (world && !UC.reduced) {
        world.classList.add('is-quake');
        setTimeout(function () { if (!falling) world.classList.remove('is-quake'); }, 600);
      }
      lcdIdle();
    } else {
      fall();
    }
  }

  /* ---------- 落下 ---------- */
  function reveal() {
    if (deepEl) deepEl.hidden = false;
    root.classList.add('knows-deep');
    UC.store.set('deep', true);
    applyDeep();
    UC.remeasure();
  }
  /* B2を知ったあとの、地上のようす */
  function applyDeep() {
    var on = knowsDeep();
    var news = $('#news-after');
    if (news) {
      news.hidden = !on;
      if (on && news.parentNode && news.parentNode.firstElementChild !== news) news.parentNode.insertBefore(news, news.parentNode.firstElementChild);
    }
    var hole = $('#footer-hole');
    if (hole) hole.hidden = !on;
    if (footer) footer.classList.toggle('is-broken', on);
    if (deadend) {
      if (on) deadend.setAttribute('data-stage', '3'); else deadend.removeAttribute('data-stage');
    }
    if (sign) sign.hidden = on;
    if (pad && on) pad.hidden = true;
    if (bubble) bubble.hidden = true;
    if (small) UC.setText(small, on ? '※ 看板は、現在、行方がわかっていません。' : SMALL[0]);
    if (note) UC.setText(note, on ? 'これより下層（B2〜）は、未開発です。床の穴は、気にしないでください。' : 'これより下層（B2〜）は、未開発です。');
    var pop = $('#pop-note');
    if (pop) UC.setText(pop, on ? '地下には誰も住んでいないため、0人です。くりかえします。0人です。' : '地下には誰も住んでいないため、0人です。');
    $$('.elev-key.is-sealed').forEach(function (k) {
      var f = String(k.getAttribute('data-floor-go') || '').toUpperCase();
      k.setAttribute('aria-label', on ? f : f + '（ふさがれている）');
    });
    var b1 = $('#b1');
    if (b1 && !on) b1.classList.remove('is-flicker');
    infoLine();
  }
  function navOffset() {
    var nav = $('#gnav');
    return (nav ? nav.offsetHeight : 52) + 10;
  }
  function fall() {
    falling = true;
    clearTimeout(lcdTimer);
    lcdShow('！！！', true);
    say('あっ', 1200);
    if (deadend) deadend.setAttribute('data-stage', '3');
    if (footer) footer.classList.add('is-broken');
    if (world && !UC.reduced) world.classList.add('is-quake');
    UC.sound.play('rumble', 1.4);
    var overlay = $('#fall-overlay');

    setTimeout(function () {
      sign.classList.remove('is-wob', 'is-angry');
      sign.classList.add('is-fallen');
      if (deepEl) deepEl.hidden = false;
      UC.sound.play('fall');
    }, 900);

    setTimeout(function () {
      if (world) world.classList.remove('is-quake');
      var b2 = $('#b2');
      var y0 = window.pageYOffset || 0;
      var y1 = b2 ? Math.max(0, b2.getBoundingClientRect().top + y0 - navOffset()) : y0;
      var prev = root.style.scrollBehavior;
      root.style.scrollBehavior = 'auto';
      function land() {
        /* 先に地上の表示を切り替える（看板が消えるなどして、B2の位置がずれるため）。そのあとで、着地点を測りなおす */
        reveal();
        if (b2) y1 = Math.max(0, b2.getBoundingClientRect().top + (window.pageYOffset || 0) - navOffset());
        window.scrollTo(0, y1);
        root.style.scrollBehavior = prev;
        if (overlay) overlay.hidden = true;
        falling = false;
        UC.sound.play('thud');
        if (world && !UC.reduced) {
          world.classList.add('is-thud');
          setTimeout(function () { world.classList.remove('is-thud'); }, 600);
        }
        var bt2 = $('#b2-title');
        if (bt2) { try { bt2.focus({ preventScroll: true }); } catch (e) { /* 古い環境 */ } }
        var fs = $('#fallen-say');
        if (fs) UC.type(fs, '「……だから、やめろと言った。」', { speed: 70, tick: function () { UC.sound.play('type'); } });
        UC.give('b2');
        if (UC.civic && UC.civic.emergency) UC.civic.emergency('緊急ではない情報：B1付近の地響きは、気のせいでした。B2は、ありません。', 120000);
      }
      if (UC.reduced) { land(); return; }
      if (overlay) overlay.hidden = false;
      var t0 = window.performance.now(), dur = 2700;
      (function frame(now) {
        var t = UC.clamp(((now || window.performance.now()) - t0) / dur, 0, 1);
        window.scrollTo(0, y0 + (y1 - y0) * t * t);
        if (t < 1) window.requestAnimationFrame(frame); else land();
      })(t0);
    }, 1900);
  }

  function signAndPad() {
    sign = $('#sign'); bubble = $('#sign-bubble'); pad = $('#pad'); lcd = $('#pad-lcd');
    deadend = $('#deadend'); small = $('.deadend-small'); note = $('.deadend-note');
    footer = $('#footer'); deepEl = $('#deep'); world = $('#world');
    if (!sign) return;
    sign.addEventListener('click', tapSign);
    if (pad) {
      $$('[data-k]', pad).forEach(function (b) {
        b.addEventListener('click', function () { press(b.getAttribute('data-k')); });
      });
      /* キーボードは、コントローラーにフォーカスがあるときだけ（ページのスクロールをじゃましない） */
      var KEYS = { ArrowUp: 'U', ArrowDown: 'D', ArrowLeft: 'L', ArrowRight: 'R', b: 'B', B: 'B', a: 'A', A: 'A' };
      pad.addEventListener('keydown', function (e) {
        var k = KEYS[e.key];
        if (!k || e.ctrlKey || e.metaKey || e.altKey) return;
        e.preventDefault();
        press(k);
      });
    }
    /* コントローラーのないところでコマンドを打った人には、場所だけ、そっと教える */
    var loose = [], told = 0;
    document.addEventListener('keydown', function (e) {
      var k = KEYS[e.key], t = e.target;
      if (!k || e.ctrlKey || e.metaKey || e.altKey) return;
      if (t && t.closest && t.closest('#pad, input, textarea, select, dialog')) return;
      loose.push(k);
      if (loose.length > SEQ.length) loose.shift();
      if (loose.join('') !== SEQ.join('')) return;
      loose = [];
      if (knowsDeep()) UC.toast('もう、降りたはずです。足もとの穴から、どうぞ。');
      else UC.toast(told++ === 0 ? 'そのコマンドは、ここでは使えません。……どこで、それを。' : 'ここでは、使えません。使えるところは、B1のいちばん下です。看板には、さわらないでください。');
      UC.sound.play('deny');
    });
  }

  /* ---------- B2：商店街のひとびと ---------- */
  function todWord() {
    var t = UC.tod();
    return t === 'morning' ? '朝' : t === 'day' ? '昼' : t === 'evening' ? '夕方' : '夜';
  }
  var OBJ = {
    vending: { name: 'ジハン', lines: ['……あ、あの。あまり、見ないでください。', '……どうぞ。お金は、いりません。地上のお金は、使えませんから。', '地上の方に、買っていただけるなんて。……いえ、なんでもないです。'], fx: [null, 'vend', null] },
    lamp: { name: 'アカリ', lines: ['この通りは、わたしが照らしている。', '消してみせようか。ほら。', '……どうだ。ありがたみが、わかっただろう。'], fx: [null, 'dark', null] },
    kettle: { name: 'ピー', lines: ['なに見てんだ！', 'わかすぞ！ いいのか！ わかすぞ！', '……お茶、のむか。'], fx: [null, 'boil', null] },
    clock: { name: 'コチ', lines: ['', '時間は、だいじだ。上の人たちは、すぐ忘れる。', 'ここでは、ずっと昔から、同じ時計が動いている。わたしだ。'], fx: [null, null, null] },
    chair: { name: 'スワル', lines: ['……すわるか。', '一日じゅう、すわられている。', 'いつか、すわる側に、なってみたい。'], fx: [null, null, null] },
    folk: { name: '地下で暮らす人', lines: ['見分けが、つかないだろう。それで、いい。', '角は、ない。でも、これくらいは、できる。', ''], fx: [null, 'levitate', null] }
  };
  var FALLEN = ['「……だから、やめろと言った。」', '「痛い。かどが、欠けた。看板にも、かどはある。四つある。」', '「立入禁止と、書いてあっただろう。字は、読めるのか。」', '「上には、言うな。未開発ということに、なっている。」',
    '「わたしは、ここの生まれだ。上で、番をしていた。長いこと。」', '「……まあ、来てしまったものは、しかたがない。ゆっくりしていけ。」'];
  /* せりふの箱が画面の外にあるときも読めるように、話しているあいだだけ画面の下についてこさせる */
  function live(box) {
    box.classList.add('is-live');
    clearTimeout(box._liveTimer);
    box._liveTimer = setTimeout(function () { box.classList.remove('is-live'); }, 9000);
  }
  function b2() {
    var say2 = $('#obj-say'), b2El = $('#b2'), objs = $('#objs');
    var count = {}, met = {}, allTold = false;
    function clockLine() {
      var d = new Date();
      return 'いま、' + d.getHours() + '時' + UC.pad2(d.getMinutes()) + '分だ。地上は、もう' + todWord() + 'だろう。帰らなくて、いいのか。';
    }
    function folkLine() { return UC.season() === 'winter' ? '地上は、まだ、雪か。……そうか。' : '地上は、いま、夏か。……そうか。'; }
    $$('.obj').forEach(function (b) {
      var k = b.getAttribute('data-obj'), o = OBJ[k];
      if (!o) return;
      b.addEventListener('click', function () {
        var n = (count[k] || 0) % o.lines.length;
        count[k] = (count[k] || 0) + 1;
        met[k] = true;
        var text = o.lines[n] || (k === 'clock' ? clockLine() : folkLine());
        b.classList.remove('is-talk');
        void b.offsetWidth;
        b.classList.add('is-talk');
        setTimeout(function () { b.classList.remove('is-talk'); }, 700);
        if (say2) { live(say2); UC.type(say2, o.name + '「' + text + '」', { speed: 34, tick: function () { UC.sound.play('type'); } }); }
        var fx = o.fx[n];
        if (fx === 'vend') {
          b.classList.remove('is-vend');
          void b.offsetWidth;
          b.classList.add('is-vend');
          UC.sound.play('thud');
          setTimeout(function () { b.classList.remove('is-vend'); }, 2600);
        } else if (fx === 'dark' && b2El) {
          b2El.classList.add('is-dark');
          setTimeout(function () { b2El.classList.remove('is-dark'); }, 1900);
        } else if (fx === 'boil') {
          b.classList.add('is-boil');
          UC.sound.play('whistle');
          setTimeout(function () { b.classList.remove('is-boil'); }, 2200);
        } else if (fx === 'levitate' && objs) {
          objs.classList.remove('is-levitate');
          void objs.offsetWidth;
          objs.classList.add('is-levitate');
          UC.sound.play('psy');
          setTimeout(function () { objs.classList.remove('is-levitate'); }, 3300);
        } else {
          UC.sound.play('pop');
        }
        if (!allTold && Object.keys(met).length >= Object.keys(OBJ).length) {
          allTold = true;
          setTimeout(function () { UC.toast('商店街の全員と、話しました。地上では、ご内密に。'); }, 1600);
        }
      });
    });

    var fsBtn = $('#fallen-sign'), fsSay = $('#fallen-say'), fi = 0;
    if (fsBtn && fsSay) {
      fsBtn.addEventListener('click', function () {
        fi = (fi + 1) % FALLEN.length;
        fsBtn.classList.remove('is-talk');
        void fsBtn.offsetWidth;
        fsBtn.classList.add('is-talk');
        UC.type(fsSay, FALLEN[fi], { speed: 40, tick: function () { UC.sound.play('type'); } });
      });
    }

    /* コチの針は、本当の時刻を指す */
    var hh = $('#clock-h'), mm = $('#clock-m');
    function hands() {
      if (!hh || !mm) return;
      var d = new Date(), m = d.getMinutes(), h = (d.getHours() % 12) + m / 60;
      hh.setAttribute('transform', 'rotate(' + (h * 30).toFixed(1) + ' 50 50)');
      mm.setAttribute('transform', 'rotate(' + (m * 6) + ' 50 50)');
    }
    hands();
    UC.on('minute', hands);
  }

  /* ---------- B3：生活空間 ---------- */
  var WIN = ['ばんごはんの、においがする。', '誰かが、本を読んでいる。ページをめくる音がする。', 'やかんが、わいている。たぶん、ピーの親戚だ。', 'テレビの音がする。地上の天気予報を、見ているらしい。',
    '子どもが、宿題をしている。表紙に「ちじょうの くらし」と書いてある。', '窓ぎわに、角のない影が、ふたつ。', '洗濯物が、干してある。地下でも、かわくらしい。', '誰かが、小さく歌っている。知らない歌なのに、なつかしい。',
    '食器を洗う音がする。', 'いすが、ひとりで、すわっている。', '湯気で、窓がくもっている。', '笑い声がする。何がおかしいのかは、わからない。'];
  var MIRROR = ['鏡に、あなたが映っている。', 'うしろに、どこかで見たことのある街が、映った気がした。', '鏡は、何も言わない。', '……。'];
  function b3() {
    var box = $('#b3-windows'), winSay = $('#win-say');
    if (box) {
      var wins = [], order = UC.shuffle(WIN), wi = 0, allTold = false;
      for (var i = 0; i < 24; i++) {
        (function (idx) {
          var w = el('button', { type: 'button', 'class': 'win' + (idx % 3 === 1 ? ' s2' : idx % 3 === 2 ? ' s3' : ''), 'aria-label': '窓 ' + (idx + 1), 'aria-pressed': 'false' });
          w.addEventListener('click', function () {
            var lit = w.classList.toggle('is-lit');
            w.setAttribute('aria-pressed', String(lit));
            UC.sound.play('tick');
            var text = lit ? order[wi++ % order.length] : '明かりが、消えた。おやすみなさい。';
            if (lit && !allTold && wins.every(function (x) { return x.classList.contains('is-lit'); })) {
              allTold = true;
              text = 'ぜんぶの窓に、明かりがついた。地上の誰も、このことを知らない。';
            }
            if (winSay) { live(winSay); UC.type(winSay, text, { speed: 34 }); }
          });
          wins.push(w);
          box.appendChild(w);
        })(i);
      }
      UC.shuffle(wins).slice(0, 7).forEach(function (w) { w.classList.add('is-lit'); w.setAttribute('aria-pressed', 'true'); });
    }

    var mirror = $('#mirror'), ref = $('#mirror-ref'), mSay = $('#mirror-say'), mi = 0;
    function reflect() {
      if (!ref) return;
      ref.textContent = '';
      var res = UC.store.get('resident', null), art;
      if (res && res.sp) {
        art = UC.chr(res.sp, { fur: res.fur, cloth: res.cloth, horn: res.horn, flip: true });
      } else {
        art = UC.svg('svg', { viewBox: '0 0 64 72', 'aria-hidden': 'true' }, [
          UC.svg('circle', { cx: 32, cy: 24, r: 13, fill: '#c9d3da' }),
          UC.svg('path', { d: 'M8 72c0-18 10-28 24-28s24 10 24 28z', fill: '#c9d3da' })
        ]);
      }
      ref.appendChild(art);
    }
    if (mirror && mSay) {
      mirror.addEventListener('click', function () {
        if (mi === 0) reflect();
        mirror.classList.add('is-on');
        UC.type(mSay, MIRROR[Math.min(mi, MIRROR.length - 1)], { speed: 60 });
        if (mi < MIRROR.length) mi++;
        UC.sound.play(mi === 2 ? 'psy' : 'tick');
      });
    }

    var back = $('#deep-return'), forget = $('#deep-forget');
    if (back) back.addEventListener('click', function () {
      UC.sound.play('ding');
      try { window.scrollTo({ top: 0, behavior: UC.reduced ? 'auto' : 'smooth' }); } catch (e) { window.scrollTo(0, 0); }
    });
    if (forget) forget.addEventListener('click', function () {
      UC.store.remove('deep');
      root.classList.remove('knows-deep', 'in-deep');
      if (deepEl) deepEl.hidden = true;
      /* 看板とコントローラーを、元どおりにする */
      taps = 0; buf = []; clears = 0; misses = 0; inputs = 0; falling = false;
      if (sign) {
        sign.classList.remove('is-fallen', 'is-awake', 'is-angry', 'is-wob');
        sign.removeAttribute('data-tap');
        $$('.sign-bolt', sign).forEach(function (b) { b.classList.remove('is-gone'); });
      }
      if (pad) pad.hidden = true;
      applyDeep();
      UC.remeasure();
      window.scrollTo(0, 0);
      UC.toast('何も、見なかったことになりました。看板も、元の場所に戻っています。');
    });
  }

  UC.underground = {
    init: function () {
      buried();
      stairs();
      shops();
      signAndPad();
      b2();
      b3();

      /* 以前に落ちたことがある場合は、穴があいたままになっている */
      if (UC.store.get('deep', false)) {
        root.classList.add('knows-deep');
        if (deepEl) deepEl.hidden = false;
        applyDeep();
        UC.remeasure();
      }
      var hole = $('#footer-hole');
      if (hole) hole.addEventListener('click', function () {
        UC.sound.play('fall');
        UC.scrollTo('#b2');
      });
      function onFloor(f) { root.classList.toggle('in-deep', f === 'b2' || f === 'b3'); if (f === 'b3') UC.give('b3'); }
      UC.on('floor', onFloor);
      onFloor(UC.floor());
    },
    knows: knowsDeep
  };
})();
