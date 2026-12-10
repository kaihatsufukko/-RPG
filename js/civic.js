/* ==========================================================================
   役所まわりの機能
   あいさつ、お知らせの日付、天気、人口、検索、文字サイズ、おみくじ、
   住民登録（仮）、夕方のチャイム、市民の声、フッターの各種ご案内。
   入力された文字は、どこにも送信しない。
   ========================================================================== */
(function () {
  'use strict';

  var UC = window.UC, $ = UC.$, $$ = UC.$$, el = UC.el;
  var root = document.documentElement;

  function iso(d) { return d.getFullYear() + '-' + UC.pad2(d.getMonth() + 1) + '-' + UC.pad2(d.getDate()); }
  function jdate(d) { return (d.getMonth() + 1) + '月' + d.getDate() + '日'; }
  function knowsDeep() { return root.classList.contains('knows-deep'); }
  function coat() { return { fur: UC.pick(UC.fx.coats), cloth: UC.pick(UC.fx.cloths) }; }

  /* ---------- あいさつ ---------- */
  function greet(fresh) {
    var g = $('#greet');
    if (!g) return;
    var h = new Date().getHours();
    var hello = (h < 4 || h >= 18) ? 'こんばんは' : h < 11 ? 'おはようございます' : 'こんにちは';
    var res = UC.store.get('resident', null), v = UC.visits || 1;
    g.textContent = (res && res.name) ? hello + '、' + res.name + (fresh ? 'さん。ようこそ、うんこシティへ。' : 'さん。おかえりなさい。')
      : v > 1 ? hello + '。' + v + '回目のご来庁、ありがとうございます。'
      : hello + '。ようこそ、うんこシティへ。';
  }

  /* ---------- お知らせの日付・天気・人口 ---------- */
  function newsDates() {
    $$('time[data-days-ago]').forEach(function (t) {
      var d = new Date();
      d.setDate(d.getDate() - (parseInt(t.getAttribute('data-days-ago'), 10) || 0));
      t.textContent = jdate(d);
      t.setAttribute('datetime', iso(d));
    });
  }
  function weatherBox() {
    var w = UC.weather(), winter = UC.season() === 'winter';
    var main = $('#wx-main'), dl = $('#wx-detail'), up = $('#b1-up');
    if (main) main.textContent = w.label;
    if (dl) {
      dl.textContent = '';
      [['最高気温', UC.temp(w.hi)], ['最低気温', UC.temp(w.lo)], winter ? ['積雪', w.snow + 'cm'] : ['風', 'そよそよ'], ['いまの気温', UC.temp(w.now)]].forEach(function (r) {
        dl.appendChild(el('div', null, [el('dt', { text: r[0] }), el('dd', { text: r[1] })]));
      });
    }
    if (up) up.textContent = UC.temp(w.now);
  }
  function population() {
    var p = $('#pop-total'), n = 108642;
    if (!p) return;
    setInterval(function () {
      if (document.hidden) return;
      n += UC.pick([-1, 1, 1, 0, 1, -1, 2]);
      p.textContent = n.toLocaleString('ja-JP');
    }, 8000);
  }

  /* ---------- 緊急情報（緊急ではない） ---------- */
  var EMG = '現在、緊急情報はありません。', emgIdx = 0, emgLock = 0;
  function emgList() {
    return [EMG, '緊急ではない情報：食べ歩き通りで、焼き鳥が焼けています。', EMG,
      UC.season() === 'winter' ? (UC.weather().key === 'clear' ? '緊急ではない情報：雪は、やんでいます。いまのところ。' : '緊急ではない情報：雪が、降っています。') : '緊急ではない情報：風が、気持ちよく吹いています。', EMG,
      '緊急ではない情報：市長は、在庁しています。', EMG, '緊急ではない情報：一角アルパカの功績は、まだ思い出されていません。'];
  }
  function emergency(msg, ms) {
    emgLock = Date.now() + (ms || 20000);
    UC.setText($('#emg-text'), msg);
  }

  /* ---------- 来庁者カウンター ---------- */
  function counter() {
    var c = $('#counter'), note = $('#kiriban');
    if (!c) return;
    var n = UC.store.get('counter', 0) | 0;
    n = n > 0 ? n + 1 : UC.randInt(120, 980) * 100 - UC.randInt(3, 7);
    UC.store.set('counter', n);
    function show() {
      c.textContent = ('000000' + n).slice(-6);
      if (!note) return;
      var next = Math.ceil(n / 100) * 100;
      note.textContent = n % 100 === 0 ? 'キリ番です。おめでとうございます。記念品は、ありません。'
        : '次のキリ番（' + next + '人目）まで、あと' + (next - n) + '人です。数字を押すと、人が来ます。';
    }
    function bump() {
      n += 1;
      UC.store.set('counter', n);
      show();
      UC.sound.play('tick');
      UC.fx.runner(UC.pick(['unko', 'rabbit', 'alpaca']), { dur: 3.2, chr: coat() });
      if (n % 100 === 0) {
        UC.fx.confetti(70);
        UC.sound.play('fanfare');
        UC.toast('キリ番 ' + n + ' を踏みました。おめでとうございます。');
      }
    }
    c.setAttribute('role', 'button');
    c.setAttribute('tabindex', '0');
    c.setAttribute('aria-label', '来庁者カウンター。押すと、1人ふえます。');
    c.addEventListener('click', bump);
    c.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); bump(); }
    });
    show();
  }

  /* ---------- サイト内検索 ---------- */
  var RULES = [
    { re: /^$/, fn: function () { return { lines: ['検索することばを、入れてください。'] }; } },
    { re: /上上下下|↑↑|コマンド|裏技|裏ワザ|うらわざ|konami|コナミ/i, fn: function () {
      return { lines: ['そのようなコマンドは、公式には存在しません。', 'むかしのゲームのことでしたら、B1のゲームコーナーでお尋ねください。'], link: ['#b1', 'B1へ行く'] };
    } },
    { re: /b\s*[2-9２-９]|ｂ\s*[2-9２-９]|地下\s*[2-9２-９二三]|地底|地下の人|地下人|未開発|立入禁止|看板/i, fn: function () {
      if (knowsDeep()) return { lines: ['……ご内密に、とお願いしたはずです。'], link: ['#b2', 'こっそり降りる'] };
      UC.sound.play('deny');
      return { lines: ['B2は、ありません。', 'くりかえします。B2は、ありません。看板にも、さわらないでください。'] };
    } },
    { re: /隠し|かくし|ひみつ|秘密|シークレット/, fn: function () { return { lines: ['隠しページは、ありません。', 'ないものは、探さないでください。'] }; } },
    { re: /焼き?鳥|やきとり|ヤキトリ|とり大|串/, fn: function () {
      return { lines: ['1件見つかりました：食べ歩き通り商店街「とり大」', '名物の大きな焼き鳥は、ご自分で焼けます。'], link: ['#arcade', '焼き鳥を焼きに行く'] };
    } },
    { re: /吹雪|ふぶき|雪|ゆき|スノー|snow|除雪/i, fn: function (q) {
      if (UC.season() === 'winter') {
        if (/除雪/.test(q)) return { lines: ['1件見つかりました：除雪のお願い'], act: ['除雪車を呼ぶ', function () { UC.toast('除雪車が、出動しました。'); UC.fx.plow(); }] };
        UC.fx.blizzard(6000);
        return { lines: ['雪は、冬のあいだ、よく降ります。', 'ただいま、少し強めに降らせました。'] };
      }
      return { lines: ['雪は、冬に降ります。', '上の「季節」で冬に切り替えると、降ります。'] };
    } },
    { re: /市長|しちょう|mayor/i, fn: function () { return { lines: ['1件見つかりました：市長あいさつ', '市長は、在庁しています。'], link: ['#mayor', '市長に会いに行く'] }; } },
    { re: /アルパカ|あるぱか|モフ|もふ/, fn: function () {
      UC.fx.parade('alpaca', 4);
      return { lines: ['1件見つかりました：一角アルパカ', '「モフモフ・ビー・アンビシャス」（モフモフよ、大志を抱け）'], link: ['#district-alpaca', '像を見に行く'] };
    } },
    { re: /一角|いっかく|ユニコーン|つの|角/, fn: function () {
      setTimeout(UC.fx.rare, 500);
      return { lines: ['検索結果は、角を曲がって逃げました。', '見かけたら、そっと見守ってください。'] };
    } },
    { re: /ウサギ|うさぎ|兎|ぴょん/, fn: function () {
      UC.fx.parade('rabbit', 6);
      return { lines: ['1件見つかりました：ウサギが多い地区', 'ただいま、何名かがこちらへ向かいました。'], link: ['#district-rabbit', '地区のようすを見る'] };
    } },
    { re: /検定|クイズ|くいず/, fn: function () { return { lines: ['1件見つかりました：うんこシティ検定（初級）'], link: ['#quiz', '検定を受ける'] }; } },
    { re: /商店街|食べ歩き|たべあるき/, fn: function () { return { lines: ['1件見つかりました：食べ歩き通り商店街', '歩きながら食べるための通りです。'], link: ['#arcade', '商店街へ行く'] }; } },
    { re: /観光|名所|かんこう/, fn: function () { return { lines: ['1件見つかりました：観光・商店街案内'], link: ['#sights', '観光案内を見る'] }; } },
    { re: /お知らせ|おしらせ|ニュース|広報/, fn: function () { return { lines: ['1件見つかりました：お知らせ'], link: ['#news', 'お知らせを読む'] }; } },
    { re: /市民の声|意見|要望|苦情/, fn: function () { return { lines: ['1件見つかりました：市民の声', 'ご意見は、紙ひこうきでお届けします。'], link: ['#voice', '意見を書く'] }; } },
    { re: /質問|しつもん|faq|ＦＡＱ/i, fn: function () { return { lines: ['1件見つかりました：よくある質問'], link: ['#faq', '質問を見る'] }; } },
    { re: /地区|ちく/, fn: function () { return { lines: ['1件見つかりました：地区紹介', 'そのほかの地区は、調査中です。'], link: ['#districts', '地区を見る'] }; } },
    { re: /チャイム|ちゃいむ|防災|放送/, fn: function () { return { lines: ['1件見つかりました：夕方のチャイム'], act: ['チャイムを鳴らす', chime] }; } },
    { re: /打ち?水|うちみず/, fn: function () {
      if (UC.season() !== 'summer') return { lines: ['打ち水は、夏の業務です。', '上の「季節」で夏に切り替えると、お願いできます。'] };
      return { lines: ['1件見つかりました：打ち水のお願い'], act: ['打ち水をお願いする', function () { UC.toast('打ち水係が、出動しました。'); UC.fx.water(); }] };
    } },
    { re: /人口|じんこう/, fn: function () { return { lines: ['1件見つかりました：人口と世帯', '地下の人口は、0人です。'], link: ['#news', '数字を見る'] }; } },
    { re: /市章|ししょう|マーク|ロゴ/, fn: function () { return { lines: ['1件見つかりました：市章について'], act: ['市章を見る', function () { info('emblem'); }] }; } },
    { re: /季節|きせつ|夏|冬|春|秋/, fn: function () { return { lines: ['季節は、ページのいちばん上の「季節」で切り替えられます。', '春と秋は、準備中です。'] }; } },
    { re: /エレベーター|えれべーたー|昇降/, fn: function () { return { lines: ['エレベーターは、画面の左下にあります。', '行き先は、地上とB1です。それ以外のボタンは、ふさがれています。'] }; } },
    { re: /うんこ|ウンコ|unko|うんち/i, fn: function () {
      UC.fx.parade('unko', 7);
      return { lines: ['住民のおよそ半数が、該当します。', '市の名前、および市長も、該当します。'] };
    } },
    { re: /トイレ|といれ|便所|お手洗い/, fn: function () { return { lines: ['検索結果：0件', '本市では、たいへん繊細な話題です。お答えを差し控えます。'] }; } },
    { re: /人間|にんげん|ヒト/, fn: function () { return { lines: ['該当する住民は、見つかりませんでした。'] }; } },
    { re: /坂|さか|ふんば/, fn: function () { return { lines: ['1件見つかりました：ふんばり坂'], link: ['#slope', '坂を登りに行く'] }; } },
    { re: /港|みなと|船|ふね|海|かもめ|カモメ|釣り|つり|灯台/, fn: function () { UC.sound.play('gull'); return { lines: ['1件見つかりました：港エリア'], link: ['#district-port', '港へ行く'] }; } },
    { re: /地図|ちず|マップ|map/i, fn: function () { return { lines: ['1件見つかりました：街の地図'], link: ['#map', '地図をひらく'] }; } },
    { re: /地下|ちか|b1|ｂ１/i, fn: function () { return { lines: ['1件見つかりました：地下街案内（B1）', '本市の公式の地下は、B1だけです。'], link: ['#b1', 'B1へ降りる'] }; } },
    { re: /おみくじ|運勢|うん勢|占い/, fn: function () { return { lines: ['1件見つかりました：本日のうん勢'], act: ['おみくじを引く', fortune] }; } },
    { re: /住民|登録|引っ?越/, fn: function () { return { lines: ['1件見つかりました：住民登録（仮）'], act: ['登録の窓口へ', resident] }; } },
    { re: /スタンプ|すたんぷ|名誉/, fn: function () { return { lines: ['1件見つかりました：スタンプラリー'], act: ['スタンプ帳をひらく', function () { UC.emit('stamps-open'); }] }; } },
    { re: /天気|てんき|気温/, fn: function () { var w = UC.weather(); return { lines: ['きょうの天気：' + w.label, '最高 ' + UC.temp(w.hi) + '／最低 ' + UC.temp(w.lo) + '。地下街は、18℃です。'] }; } },
    { re: /漫画|まんが|マンガ|ゲーム|げーむ/, fn: function () { return { lines: ['1件見つかりました：漫画・ゲーム（準備中）'], link: ['#comics-games', '準備のようすを見る'] }; } }
  ];
  function search() {
    var form = $('#search-form'), input = $('#search-q'), box = $('#search-result');
    if (!form || !input || !box) return;
    var timer = 0;
    function hide() { clearTimeout(timer); box.hidden = true; }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var q = input.value.replace(/\s+/g, ' ').trim(), res = null;
      for (var i = 0; i < RULES.length; i++) {
        if (RULES[i].re.test(q)) { res = RULES[i].fn(q); break; }
      }
      if (!res) res = { lines: ['「' + q + '」に一致する情報は、見つかりませんでした。', 'うんこシティは、まだ調査中のことが多いまちです。'] };
      box.textContent = '';
      res.lines.forEach(function (l, k) { box.appendChild(el(k === 0 ? 'p' : 'p', { text: l, style: k === 0 ? 'font-weight:700' : null })); });
      if (res.link) box.appendChild(el('p', null, el('a', { 'class': 'btn btn-civic', href: res.link[0], text: res.link[1], on: { click: hide } })));
      if (res.act) box.appendChild(el('p', null, el('button', { type: 'button', 'class': 'btn btn-civic', text: res.act[0], on: { click: function () { hide(); res.act[1](); } } })));
      box.hidden = false;
      clearTimeout(timer);
      timer = setTimeout(hide, 12000);
    });
    document.addEventListener('click', function (e) { if (!box.hidden && !form.contains(e.target)) hide(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hide(); });
  }

  /* ---------- 文字サイズ ---------- */
  function fontSize() {
    var btns = $$('.util-group [data-fs]');
    function apply(v, say) {
      if (v === 'lg' || v === 'xl') root.setAttribute('data-fs', v); else { v = 'std'; root.removeAttribute('data-fs'); }
      UC.store.set('fs', v);
      btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-fs') === v)); });
      if (say) {
        UC.toast(v === 'xl' ? '文字を「特大」にしました。焼き鳥は、はじめから特大です。' : v === 'lg' ? '文字を「大」にしました。' : '文字を「標準」に戻しました。');
        UC.remeasure();
      }
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { apply(b.getAttribute('data-fs'), true); }); });
    apply(UC.store.get('fs', 'std'), false);
  }

  /* ---------- 本日のうん勢 ---------- */
  var RANKS = [
    { r: '大うん', y: 'だいうん', t: 'たいへんよい運です。ふんばらなくても、うまくいきます。', w: 14 },
    { r: '中うん', y: 'ちゅううん', t: 'よい運です。ほどよくふんばると、さらによくなります。', w: 24 },
    { r: '小うん', y: 'しょううん', t: 'ささやかな運です。小さなものほど、大事にしましょう。', w: 22 },
    { r: 'うん', y: 'うん', t: 'ふつうの運です。うん、とうなずいて過ごしましょう。', w: 20 },
    { r: '末うん', y: 'すえうん', t: '運は、あとから来ます。坂の上で、待ちましょう。', w: 14 },
    { r: 'ふうん', y: 'ふうん', t: '運勢に、あまり興味を持たれていないようです。そういう日もあります。', w: 6 }
  ];
  var LUCKY_SPOTS = [['ふんばり坂', '#slope'], ['食べ歩き通り商店街', '#arcade'], ['一角アルパカの像の前', '#district-alpaca'], ['港の埠頭', '#district-port'], ['地下街（B1）', '#b1'], ['ウサギが多い地区', '#district-rabbit'], ['市長の肖像の前', '#mayor']];
  var LUCKY_ITEMS = ['片方だけの手袋', '大きな焼き鳥の串', 'えりまき', 'マンホールのふた（見るだけ）', '紙ひこうき', '雪だんご', 'モフモフしたもの', '方位磁針', 'あたたかいミルク', 'スタンプ帳'];
  var BOX_SVG = '<svg class="fortune-box" viewBox="0 0 120 150" aria-hidden="true"><rect fill="#e9d3a4" x="55" y="6" width="10" height="30" rx="2"/>' +
    '<rect fill="#b9342a" x="28" y="26" width="64" height="116" rx="8"/><rect fill="#e9a61c" x="28" y="40" width="64" height="7"/><rect fill="#e9a61c" x="28" y="120" width="64" height="7"/>' +
    '<ellipse fill="#5a1a14" cx="60" cy="28" rx="13" ry="4"/><rect fill="#fbfbf8" x="46" y="56" width="28" height="56" rx="3"/>' +
    '<g font-size="15" font-weight="700" fill="#b9342a" text-anchor="middle" style="font-family:var(--font-display)"><text x="60" y="73">う</text><text x="60" y="90">ん</text><text x="60" y="107">勢</text></g></svg>';

  function fortuneResult(body, f, fresh) {
    var rank = RANKS[f.i] || RANKS[3], spot = LUCKY_SPOTS[f.s] || LUCKY_SPOTS[0];
    body.textContent = '';
    body.appendChild(el('p', { 'class': 'fortune-rank', text: rank.r }));
    body.appendChild(el('p', { 'class': 'fortune-yomi', text: '（' + rank.y + '）' }));
    body.appendChild(el('p', { 'class': 'fortune-text', text: rank.t }));
    body.appendChild(el('dl', { 'class': 'kv' }, [
      el('div', null, [el('dt', { text: 'ラッキースポット' }), el('dd', null, el('a', { href: spot[1], text: spot[0], on: { click: function () { UC.closeDialog('dlg-fortune'); } } }))]),
      el('div', null, [el('dt', { text: 'ラッキーアイテム' }), el('dd', { text: LUCKY_ITEMS[f.m] || LUCKY_ITEMS[0] })])
    ]));
    body.appendChild(el('p', { 'class': 'note', text: fresh ? '本日のうん勢は、1日1回です。あしたも、どうぞ。' : '本日は、すでにひいています。うん勢は、1日1回です。' }));
  }
  function fortune() {
    var body = $('#fortune-body');
    if (!body) return;
    var today = iso(new Date()), f = UC.store.get('fortune', null);
    UC.openDialog('dlg-fortune');
    if (f && f.d === today) { fortuneResult(body, f, false); return; }
    body.textContent = '';
    var boxWrap = el('div', { html: BOX_SVG });
    var btn = el('button', { type: 'button', 'class': 'btn btn-gold btn-big', text: 'おみくじを引く' });
    body.appendChild(el('p', { text: '本日の運勢を、おみくじで占います。箱をふって、1本ひいてください。' }));
    body.appendChild(boxWrap);
    body.appendChild(el('p', { 'class': 'btn-row', style: 'justify-content:center' }, btn));
    btn.addEventListener('click', function () {
      btn.disabled = true;
      var box = $('.fortune-box', boxWrap);
      if (box) box.classList.add('is-shake');
      UC.sound.play('rattle');
      setTimeout(function () { UC.sound.play('rattle'); }, 500);
      setTimeout(function () {
        var total = RANKS.reduce(function (s, r) { return s + r.w; }, 0), x = Math.random() * total, i = 0;
        while (i < RANKS.length - 1 && (x -= RANKS[i].w) > 0) i++;
        f = { d: today, i: i, s: UC.randInt(0, LUCKY_SPOTS.length - 1), m: UC.randInt(0, LUCKY_ITEMS.length - 1) };
        UC.store.set('fortune', f);
        fortuneResult(body, f, true);
        UC.sound.play(i === 0 ? 'fanfare' : 'ok');
        if (i === 0) UC.fx.confetti(50);
        UC.give('fortune');
      }, UC.reduced ? 200 : 1350);
    });
  }

  /* ---------- 住民登録（仮） ---------- */
  var JOBS = ['除雪車の運転手', '焼き鳥の串うち', '灯台もり', '地下街の案内係', '坂のふんばり指導員', 'かもめの世話係', 'モフモフ測定士', '市電の運転士', '市章のみがき係', '雪だるまの監督'];
  var SP_NAME = { unko: 'うんこ', rabbit: 'ウサギ', alpaca: 'アルパカ' };
  var SEAL = '<svg class="res-seal" viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="26" fill="none" stroke="currentColor" stroke-width="3"/>' +
    '<g font-size="12" font-weight="700" fill="currentColor" text-anchor="middle"><text x="30" y="27">うんこ</text><text x="30" y="42">シティ</text></g></svg>';

  function residentCard(res, msg) {
    var card = $('#res-card'), wrap = $('#res-card-wrap'), form = $('#resident-form');
    if (!card || !wrap || !form) return;
    card.textContent = '';
    card.appendChild(el('p', { 'class': 'res-card-title' }, [el('span', { text: 'うんこシティ住民カード（仮）' }), el('span', { 'class': 'res-card-no', text: 'No. ' + res.no })]));
    card.appendChild(el('div', { 'class': 'res-avatar' }, UC.chr(res.sp, { fur: res.fur, cloth: res.cloth, horn: res.horn })));
    card.appendChild(el('dl', { 'class': 'kv' }, [
      ['お名前', res.name], ['種族', (SP_NAME[res.sp] || 'うんこ') + (res.horn ? '（一角種）' : '')], ['お住まい', res.home], ['おしごと', res.job], ['登録日', res.date]
    ].map(function (r) { return el('div', null, [el('dt', { text: r[0] }), el('dd', { text: r[1] })]); })));
    card.appendChild(el('div', { html: SEAL }));
    var old = $('.res-msg', wrap);
    if (old) old.parentNode.removeChild(old);
    if (msg) wrap.insertBefore(el('p', { 'class': 'res-msg', text: msg }), wrap.firstChild);
    form.hidden = true;
    wrap.hidden = false;
  }
  function resident() {
    var form = $('#resident-form'), wrap = $('#res-card-wrap');
    if (!form || !wrap) return;
    var res = UC.store.get('resident', null);
    UC.openDialog('dlg-resident');
    if (res && res.name) residentCard(res, '登録ずみです。おかえりなさい。');
    else { form.hidden = false; wrap.hidden = true; }
  }
  function residentInit() {
    var form = $('#resident-form'), redo = $('#res-redo'), wrap = $('#res-card-wrap');
    if (!form) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = ($('#res-name').value || '').replace(/\s+/g, ' ').trim().slice(0, 12) || '名無しの住民';
      var checked = $('input[name="species"]:checked', form), sp = checked ? checked.value : 'random', lottery = sp === 'random';
      if (lottery) { var x = Math.random(); sp = x < 0.44 ? 'unko' : x < 0.72 ? 'rabbit' : 'alpaca'; }
      if (!SP_NAME[sp]) sp = 'unko';
      var d = new Date();
      var res = {
        name: name, sp: sp, horn: sp !== 'unko' && Math.random() < 0.08,
        fur: UC.pick(UC.fx.coats), cloth: UC.pick(UC.fx.cloths),
        no: 'U-' + ('00000' + UC.randInt(1, 99999)).slice(-5),
        home: sp === 'rabbit' ? 'ウサギが多い地区' : sp === 'alpaca' ? '一角アルパカ' : UC.pick(['中央（ふんばり坂下）', '港エリア', '食べ歩き通り']),
        job: UC.pick(JOBS),
        date: d.getFullYear() + '年' + jdate(d)
      };
      UC.store.set('resident', res);
      var msg = res.horn ? 'おでこに、角が生えています。一角種です。たいへん、めずらしいことです。'
        : lottery ? '抽選の結果、あなたは「' + SP_NAME[sp] + '」になりました。' : '届出を受け付けました。ようこそ、うんこシティへ。';
      residentCard(res, msg);
      UC.sound.play('stamp');
      UC.give('resident');
      if (res.horn) UC.emit('horn-seen');
      greet(true);
      UC.emit('resident', res);
    });
    if (redo) {
      redo.addEventListener('click', function () {
        UC.store.remove('resident');
        form.hidden = false;
        wrap.hidden = true;
        greet();
        UC.emit('resident', null);
        UC.toast('届出を取り消しました。いつでも、また登録できます。');
      });
    }
  }

  /* ---------- 夕方のチャイム（防災無線） ---------- */
  var chimeBusy = false;
  function chime() {
    var panel = $('#chime-panel'), text = $('#chime-text');
    if (!panel || !text || chimeBusy) return;
    chimeBusy = true;
    panel.hidden = false;
    panel.classList.add('is-playing');
    text.textContent = '';
    if (UC.sound.isOn()) UC.sound.play('chime'); else UC.sound.offer(function () { UC.sound.play('chime'); });
    var lines = ['こちらは、ぼうさい、うんこシティ、です。', '夕方の、チャイムを、お知らせします。', 'よいこの、みなさんは、ふんばって、おうちへ、帰りましょう。', '……こちらは、ぼうさい、うんこシティ、でした。'];
    var i = 0;
    (function next() {
      if (i >= lines.length) {
        setTimeout(function () { panel.classList.remove('is-playing'); chimeBusy = false; }, 1200);
        return;
      }
      var span = el('span', { style: 'display:block' });
      text.appendChild(span);
      UC.type(span, lines[i++], { speed: 75, done: function () { setTimeout(next, UC.reduced ? 0 : 700); } });
    })();
  }

  /* ---------- フッターのご案内 ---------- */
  var INFO = {
    about: ['このサイトについて',
      '<p>このサイトは、架空の自治体「うんこシティ」の公式ホームページです。うんこシティを舞台にした漫画・ゲームの世界を、ひと足先にご案内しています。</p>' +
      '<p>実在の自治体・団体・人物とは、関係ありません。</p>' +
      '<p>ページの内容は、季節と時刻に合わせて変わります。いちばん上の設定から、季節・文字サイズ・ことば・音を切り替えられます。</p>'],
    emblem: ['市章について',
      '<svg class="info-emblem" viewBox="0 0 48 48" aria-hidden="true"><use href="#emblem"/></svg>' +
      '<p>うんこシティの市章は、ひらがなの「う」を図案化したものです（と、説明されています）。</p><p>制定の経緯は、調査中です。</p>'],
    access: ['アクセシビリティ',
      '<ul><li>キーボードだけでも、すべての操作ができるようにしています。</li><li>「動きを減らす」設定の端末では、動きをひかえめにします。</li>' +
      '<li>音は、はじめは鳴りません。いちばん上の「音：切」を押すと、鳴ります。</li><li>文字の大きさは、いちばん上の「文字サイズ」で変えられます。</li></ul>'],
    privacy: ['個人情報の取り扱い',
      '<p>このサイトは、入力された内容を、外部へ送信しません。</p>' +
      '<p>訪問の回数、スタンプ、住民登録（仮）、おみくじの結果などは、お使いの端末の中だけに保存されます。フッターの「訪問の記録を消す」で、いつでも消せます。</p>']
  };
  function info(key) {
    var d = INFO[key], t = $('#info-title'), b = $('#info-body');
    if (!d || !t || !b) return;
    t.textContent = d[0];
    b.innerHTML = d[1];
    UC.openDialog('dlg-info');
  }
  function resetAsk() {
    var t = $('#info-title'), b = $('#info-body');
    if (!t || !b) return;
    t.textContent = '訪問の記録を消す';
    b.textContent = '';
    b.appendChild(el('p', { text: 'この端末に保存されている、訪問の回数、スタンプ、住民登録（仮）、おみくじの結果などを、すべて消します。' }));
    b.appendChild(el('p', { text: '消したあとは、はじめての来庁者として、あらためてお迎えします。' }));
    b.appendChild(el('p', { 'class': 'btn-row' }, [
      el('button', { type: 'button', 'class': 'btn btn-civic', text: 'すべて消す', on: { click: function () {
        UC.store.reset();
        UC.closeDialog('dlg-info');
        UC.toast('訪問の記録を消しました。');
        setTimeout(function () {
          try { window.scrollTo({ top: 0, behavior: 'instant' }); } catch (e) { window.scrollTo(0, 0); }
          try { window.location.reload(); } catch (e) { /* 読み込み直せない環境では、そのまま */ }
        }, 700);
      } } }),
      el('button', { type: 'button', 'class': 'btn btn-ghost', text: 'やめる', 'data-close': true })
    ]));
    UC.openDialog('dlg-info');
  }

  /* ---------- 市民の声・アンケート ---------- */
  function voice() {
    var form = $('#voice-form'), ta = $('#voice-text'), reply = $('#voice-reply');
    if (!form || !ta || !reply) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = ta.value.trim();
      if (!v) { reply.textContent = '何か書いてから、届けてください。白紙は、すでにたくさん届いています。'; return; }
      var r = ta.getBoundingClientRect();
      UC.fx.plane(r.left + r.width / 2, r.top + r.height / 2);
      UC.sound.play('pop');
      ta.value = '';
      reply.textContent = /焼き?鳥|やきとり/.test(v) ? 'ご意見は、紙ひこうきで市長室へ飛びました。焼き鳥の大きさについては、来年度も検討します。'
        : /市長/.test(v) ? 'ご意見は、紙ひこうきで市長室へ飛びました。市長は、真顔で読みます。'
        : /b\s*2|地下/i.test(v) ? 'ご意見は、紙ひこうきで市長室へ飛びました。地下については、お答えできません。'
        : UC.pick(['ご意見は、紙ひこうきで市長室へ飛びました。風向きによっては、届きます。', 'ご意見は、紙ひこうきで市長室へ飛びました。ただいま、かもめと並んで飛んでいます。', 'ご意見は、紙ひこうきで市長室へ飛びました。市長が、窓を開けて待っています。']);
    });
    var fb = $('#feedback-reply'), chips = $$('[data-fb]');
    chips.forEach(function (c) {
      c.addEventListener('click', function () {
        var k = c.getAttribute('data-fb');
        chips.forEach(function (o) { o.setAttribute('aria-pressed', String(o === c)); });
        if (fb) fb.textContent = k === 'yes' ? 'ありがとうございます。市長に伝えます。市長は、表情には出しませんが、喜びます。'
          : k === 'mid' ? 'どちらともいえないご意見として、どちらともいえない棚に保管します。'
          : '申し訳ありません。役に立つ情報は、現在調査中です。';
        UC.sound.play('tick');
      });
    });
  }

  /* ---------- メニュー（現在地・スマートフォン用の開閉） ---------- */
  var NAV = { home: '#top', spots: '#top', news: '#news', services: '#news', mayor: '#mayor', map: '#map', districts: '#districts', sights: '#sights', 'comics-games': '#comics-games', faq: '#comics-games', ground: '#b1', b1: '#b1', deadend: '#b1' };
  function navCurrent(g) {
    var href = NAV[g] || '';
    $$('#gnav-list a').forEach(function (a) {
      var on = a.getAttribute('href') === href;
      a.classList.toggle('is-current', on);
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }
  function menus() {
    var nav = $('#gnav'), nt = $('#nav-toggle'), ut = $('#util-toggle'), util = $('.utility');
    if (nav && nt) {
      nt.addEventListener('click', function () { nt.setAttribute('aria-expanded', String(nav.classList.toggle('is-open'))); });
      $$('#gnav-list a').forEach(function (a) {
        a.addEventListener('click', function () { nav.classList.remove('is-open'); nt.setAttribute('aria-expanded', 'false'); });
      });
      var shut = function () {
        if (!nav.classList.contains('is-open')) return;
        nav.classList.remove('is-open');
        nt.setAttribute('aria-expanded', 'false');
      };
      document.addEventListener('click', function (e) { if (!nav.contains(e.target)) shut(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') shut(); });
    }
    if (ut && util) ut.addEventListener('click', function () { ut.setAttribute('aria-expanded', String(util.classList.toggle('is-open'))); });
    UC.on('guide', navCurrent);
    navCurrent(UC.guide());
  }

  UC.civic = {
    init: function () {
      greet();
      newsDates();
      weatherBox();
      population();
      counter();
      search();
      fontSize();
      residentInit();
      voice();
      menus();

      UC.on('season', weatherBox);
      UC.on('minute', weatherBox);
      setInterval(function () {
        if (document.hidden || Date.now() < emgLock) return;
        var list = emgList();
        emgIdx = (emgIdx + 1) % list.length;
        UC.setText($('#emg-text'), list[emgIdx]);
      }, 9000);

      var actions = {
        resident: resident, fortune: fortune, chime: chime,
        stamps: function () { UC.emit('stamps-open'); },
        plow: function () { UC.toast('除雪車が、出動しました。'); UC.fx.plow(); },
        water: function () { UC.toast('打ち水係が、出動しました。'); UC.fx.water(); },
        ad: function () { UC.toast('バナー広告を募集しています。掲載料は、焼き鳥3本からです。'); }
      };
      $$('[data-action]').forEach(function (b) {
        var fn = actions[b.getAttribute('data-action')];
        if (fn) b.addEventListener('click', fn);
      });
      $$('[data-info]').forEach(function (b) { b.addEventListener('click', function () { info(b.getAttribute('data-info')); }); });
      var rl = $('#reset-link');
      if (rl) rl.addEventListener('click', resetAsk);
    },
    emergency: emergency,
    greet: greet
  };
})();
