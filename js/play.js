/* ==========================================================================
   あそび：ふんばり坂、焼き鳥、食べ歩き、漫画・ゲーム（準備中）、検定
   ========================================================================== */
(function () {
  'use strict';

  var UC = window.UC, $ = UC.$, $$ = UC.$$, el = UC.el;
  function knowsDeep() { return document.documentElement.classList.contains('knows-deep'); }

  /* ---------- ふんばり坂 ---------- */
  function slope() {
    var btn = $('#slope-btn'), chr = $('#slope-char'), view = $('#slope-view'), msg = $('#slope-msg');
    var stBar = $('#slope-stamina'), prBar = $('#slope-progress'), art = $('#slope');
    if (!btn || !chr) return;

    var p = 0, stamina = 1, held = false, spent = 0, done = false, running = false, last = 0;
    var best = 0, tries = 0, slipTold = false, climbs = 0, viewTimer = 0;

    function winter() { return UC.season() === 'winter'; }
    function say(t) { if (msg) msg.textContent = t; }
    function render() {
      chr.style.left = UC.lerp(9.375, 87.5, p).toFixed(2) + '%';
      chr.style.top = UC.lerp(85.29, 27.06, p).toFixed(2) + '%';
      if (stBar) {
        stBar.style.width = Math.round(stamina * 100) + '%';
        stBar.classList.toggle('is-low', stamina < 0.28);
      }
      if (prBar) prBar.style.width = Math.round(p * 100) + '%';
      chr.classList.toggle('is-push', held && !spent && !done);
      chr.classList.toggle('is-slip', !held && !spent && !done && p > 0.004);
      chr.classList.toggle('is-spent', spent > 0);
    }
    function finish() {
      done = true; held = false; climbs++;
      btn.classList.remove('is-held');
      chr.classList.remove('is-push', 'is-slip', 'is-spent');
      chr.classList.add('is-top');
      UC.sound.play('fanfare');
      UC.fx.confetti(70);
      say(winter() ? '登頂です。凍った坂を、ふんばりきりました。' : '登頂です。ふんばった甲斐が、ありました。');
      viewTimer = setTimeout(function () {
        if (view) view.hidden = false;
        btn.textContent = 'もう一度登る';
      }, 900);
      UC.give('slope');
    }
    function step(now) {
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      var slick = winter();
      if (spent > 0) {
        spent -= dt;
        p = Math.max(0, p - dt * (slick ? 0.34 : 0.22));
        stamina = Math.min(1, stamina + dt * 0.5);
        if (spent <= 0) { spent = 0; say('体力が、少し戻りました。もう一度、ふんばってください。'); }
      } else if (held) {
        p += dt * (slick ? 0.165 : 0.185);
        stamina -= dt * (slick ? 0.4 : 0.34);
        if (p > best) best = p;
        if (stamina <= 0) {
          stamina = 0; spent = 1.3; held = false;
          btn.classList.remove('is-held');
          UC.sound.play('deny');
          say(slick ? '体力が切れました。凍った坂を、すべり落ちています。' : '体力が切れました。坂を、ころがり落ちています。');
        } else if (p >= 1) {
          p = 1; render(); running = false; finish(); return;
        }
      } else {
        if (p > 0) {
          p = Math.max(0, p - dt * (slick ? 0.11 : 0.045));
          if (!slipTold && p > 0.08) { slipTold = true; say(slick ? '離すと、すべります。冬は、とくに。' : '離すと、少しずつ、すべります。'); }
        }
        stamina = Math.min(1, stamina + dt * 0.62);
      }
      render();
      if (held || spent > 0 || p > 0 || stamina < 1) window.requestAnimationFrame(step);
      else {
        running = false;
        if (best > 0.05) say('ふりだしです。最高到達点は、' + Math.round(best * 100) + '%でした。');
      }
    }
    function run() {
      if (running) return;
      running = true;
      last = window.performance.now();
      window.requestAnimationFrame(step);
    }
    function restart() {
      clearTimeout(viewTimer);
      done = false; p = 0; stamina = 1; best = 0; slipTold = false; spent = 0;
      chr.classList.remove('is-top');
      if (view) view.hidden = true;
      btn.textContent = 'ふんばる（長押し）';
      say(climbs >= 2 ? '何度登っても、坂は坂です。' : 'もう一度、ふもとからです。');
      render();
    }
    function press() {
      if (done) { restart(); return; }
      if (spent > 0 || held) return;
      held = true; tries++;
      btn.classList.add('is-held');
      if (tries === 1) say('ふんばっています。体力に、ご注意ください。');
      UC.sound.play('tick');
      run();
    }
    function release() {
      if (!held) return;
      held = false;
      btn.classList.remove('is-held');
    }

    btn.addEventListener('pointerdown', function (e) {
      if (e.button) return;
      try { btn.setPointerCapture(e.pointerId); } catch (err) { /* 対応していない環境 */ }
      press();
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (ev) { btn.addEventListener(ev, release); });
    btn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    btn.addEventListener('keydown', function (e) {
      if (e.key !== ' ' && e.key !== 'Enter') return;
      e.preventDefault();
      if (!e.repeat) press();
    });
    btn.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') release(); });
    btn.addEventListener('blur', release);
    document.addEventListener('visibilitychange', function () { if (document.hidden) release(); });
    UC.on('season', function () {
      if (done || p > 0) return;
      if (msg && art) say(winter() ? '本日の路面：凍結。たいへんすべります。' : '本日の路面：乾燥。登りやすい状態です。');
    });
    render();
  }

  /* ---------- 焼き鳥 ---------- */
  function hex(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
  function mix(a, b, t) {
    var x = hex(a), y = hex(b);
    return 'rgb(' + Math.round(UC.lerp(x[0], y[0], t)) + ',' + Math.round(UC.lerp(x[1], y[1], t)) + ',' + Math.round(UC.lerp(x[2], y[2], t)) + ')';
  }
  function yakitori() {
    var btn = $('#yaki-btn'), needle = $('#yaki-needle'), stage = $('#yaki-stage'), skewer = $('#yaki-skewer');
    var msg = $('#yaki-msg'), sizeEl = $('#yaki-size');
    if (!btn || !needle || !skewer) return;
    var grilling = false, pos = 0, speed = 30, last = 0, stopSizzle = null;
    var size = 82, scale = 1, good = 0, burnt = 0, raw = 0;

    function say(t) { if (msg) msg.textContent = t; }
    function paint() {
      needle.style.left = pos.toFixed(1) + '%';
      var meat, negi;
      if (pos < 58) { meat = mix('#f0b7a8', '#c9792e', pos / 58); negi = mix('#b7d97a', '#9bbf5a', pos / 58); }
      else if (pos < 76) { meat = mix('#c9792e', '#a85f22', (pos - 58) / 18); negi = mix('#9bbf5a', '#86a544', (pos - 58) / 18); }
      else { meat = mix('#a85f22', '#2a1c16', (pos - 76) / 24); negi = mix('#86a544', '#33301c', (pos - 76) / 24); }
      skewer.style.setProperty('--meat', meat);
      skewer.style.setProperty('--negi', negi);
    }
    function stop(auto) {
      grilling = false;
      if (stage) stage.classList.remove('is-grilling');
      if (stopSizzle) { stopSizzle(); stopSizzle = null; }
      btn.textContent = 'もう一本焼く';
      if (pos < 58) {
        raw++;
        UC.sound.play('deny');
        say(pos < 20 ? '焼き加減：ほぼ生です。火に、当てただけです。' : raw >= 3 ? '焼き加減：生です。あせらないでください。鳥は、逃げません。' : '焼き加減：生です。もう少し、待ってあげてください。');
      } else if (pos <= 76) {
        good++;
        var perfect = pos >= 64 && pos <= 70;
        if (scale < 1.44) {
          scale = Math.min(1.45, scale + 0.09);
          size += 14;
          skewer.style.setProperty('--sk', scale.toFixed(2));
          if (sizeEl) sizeEl.textContent = '全長 ' + size + 'cm';
          say((perfect ? '焼き加減：絶妙です。' : '焼き加減：ちょうどよいです。') + 'うまく焼けたので、全長が14cm伸びました。理由は、不明です。');
        } else {
          say('焼き加減：ちょうどよいです。これ以上大きくすると、お店に入りません。');
        }
        UC.sound.play(perfect ? 'fanfare' : 'ok');
        if (perfect) UC.fx.confetti(30);
        UC.give('arcade');
      } else {
        burnt++;
        UC.sound.play('deny');
        say(auto ? '焼き加減：炭です。市の木炭として、登録されました。' : burnt >= 2 ? '焼き加減：焦げです。店主が、無言でこちらを見ています。' : '焼き加減：焦げです。香ばしい、とも言えます。');
      }
    }
    function tick(now) {
      if (!grilling) return;
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      pos += speed * dt * (pos > 50 ? 1.25 : 1);
      if (pos >= 100) { pos = 100; paint(); stop(true); return; }
      paint();
      window.requestAnimationFrame(tick);
    }
    btn.addEventListener('click', function () {
      if (grilling) { stop(false); return; }
      grilling = true; pos = 0;
      speed = UC.rand(26, 40) + Math.min(10, good * 2.5);
      paint();
      if (stage) stage.classList.add('is-grilling');
      btn.textContent = '上げる';
      say('焼いています……');
      stopSizzle = UC.sound.loop('sizzle');
      last = window.performance.now();
      window.requestAnimationFrame(tick);
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && grilling) { pos = 100; paint(); stop(true); }
    });
  }

  /* ---------- 本日の食べ歩き ---------- */
  function eat() {
    var tray = $('#eat-tray'), items = $$('.eat-item');
    if (!tray || !items.length) return;
    var eaten = {}, order = [], total = 0;
    items.forEach(function (b) {
      b.addEventListener('click', function () {
        var name = b.getAttribute('data-eat');
        b.classList.remove('is-bite');
        void b.offsetWidth;
        b.classList.add('is-bite');
        if (!eaten[name]) { eaten[name] = 0; order.push(name); }
        eaten[name]++; total++;
        UC.sound.play('pop');
        var list = order.map(function (n) { return n + (eaten[n] > 1 ? '×' + eaten[n] : ''); }).join('、');
        var tail = total >= 12 ? '食べすぎです。ふんばり坂を登ると、ちょうどよくなります。'
          : total >= 7 ? 'そろそろ、歩いてください。食べ「歩き」です。'
          : total >= 4 ? 'よく食べますね。' : '';
        tray.textContent = '本日の食べ歩き：' + list + '（計' + total + '品）' + (tail ? ' ' + tail : '');
      });
    });
  }

  /* ---------- 漫画・ゲーム（準備中） ---------- */
  function teasers() {
    var comic = $('#comic'), screen = $('#gamescreen'), press = $('#gs-press');
    if (comic) {
      var peeks = 0, komas = $$('.koma svg', comic);
      comic.addEventListener('click', function () {
        peeks++;
        comic.classList.remove('is-shake');
        void comic.offsetWidth;
        comic.classList.add('is-shake');
        UC.sound.play('rattle');
        if (peeks % 3 === 0 && komas.length) {
          var k = komas[(peeks / 3 - 1) % komas.length];
          k.style.filter = 'none';
          k.style.opacity = '1';
          setTimeout(function () { k.style.filter = ''; k.style.opacity = ''; }, 650);
          UC.toast('一瞬だけ、見えました。見なかったことに、してください。');
        } else {
          UC.toast(peeks === 1 ? '準備中です。中身は、まだお見せできません。' : 'のぞかないでください。ネームが、恥ずかしがっています。');
        }
      });
    }
    if (screen && press) {
      var LINES = ['NOW LOADING...', '…… まだ できていません', 'コマンドは しっていますか', 'したの ほうに あります', 'PRESS START'];
      var n = 0;
      screen.addEventListener('click', function () {
        press.textContent = LINES[n % LINES.length];
        n++;
        UC.sound.play('padkey', 'A');
      });
    }
  }

  /* ---------- うんこシティ検定（初級） ---------- */
  var QUIZ = [
    ['うんこシティ名物の坂の名前は、どれですか。', ['ふんばり坂', 'がんばり坂', 'ねばり坂'], 'ふんばると、登れます。'],
    ['一角アルパカの名言は、どれですか。', ['モフモフ・ビー・アンビシャス', 'フワフワ・ビー・アンビシャス', 'モフモフ・イズ・ビューティフル'], 'モフモフよ、大志を抱け。'],
    ['一角アルパカが成し遂げたことは、何ですか。', ['誰も覚えていない', '坂を平らにした', '焼き鳥を発明した'], '名言だけが、残っています。'],
    ['市長の名字が、市の名前と同じ理由は、どれですか。', ['偶然', '条例で決まっている', '先祖代々の決まり'], '偶然です。'],
    ['公式の地下街は、地下何階までありますか。', ['B1だけ', 'B2まで', 'B3まで'], 'B2より下は、未開発です。'],
    ['食べ歩き通り商店街の名物は、どれですか。', ['大きな焼き鳥', '小さな焼き鳥', 'ふつうの焼き鳥'], '「ふつう」は、ありません。'],
    ['ウサギが多い地区の住民について、正しいものはどれですか。', ['全員がウサギというわけではない', '全員がウサギである', 'ウサギは一名もいない'], 'あくまで、多め、です。'],
    ['一角種の角は、どこから生えていますか。', ['おでこ', 'しっぽ', '背中'], 'どの種類の動物にも、たまに現れます。'],
    ['雪の日に、市がおすすめしていることは、どれですか。', ['地下街（B1）の利用', '坂でのそり遊び', '港での水泳'], '冬でも、歩きやすい通路です。'],
    ['トップページで、市がみなさまにたずねていることは、どれですか。', ['気になること、ありますか。', 'お元気ですか。', 'どちらさまですか。'], '気になることは、たくさんあるはずです。'],
    ['市長は、どのようにして市長になりましたか。', ['たまたま当選した', '前の市長に指名された', '立候補者が一名だけだった'], '選挙は、公正に行われました。']
  ];
  function quiz() {
    var body = $('#quiz-body'), startBtn = $('#quiz-start');
    if (!body) return;
    var set = [], idx = 0, score = 0, fails = 0;

    function clear() { body.textContent = ''; }
    function intro(retry) {
      clear();
      body.appendChild(el('p', { text: retry ? 'もう一度、挑戦できます。問題は、入れ替わります。' : 'このホームページの内容から、5問出題します。4問以上の正解で合格です。' }));
      body.appendChild(el('p', { 'class': 'btn-row' }, el('button', { type: 'button', 'class': 'btn btn-civic', text: '検定をはじめる', on: { click: begin } })));
    }
    function begin() {
      set = UC.shuffle(QUIZ.slice()).slice(0, 5);
      idx = 0; score = 0;
      UC.sound.play('ding');
      ask();
    }
    function ask() {
      clear();
      var q = set[idx], right = q[1][0], choices = UC.shuffle(q[1].slice());
      var note = el('p', { 'class': 'quiz-note', role: 'status' });
      var box = el('div', { 'class': 'quiz-choices' });
      var buttons = choices.map(function (c) {
        var b = el('button', { type: 'button', 'class': 'quiz-choice', text: c });
        b.addEventListener('click', function () {
          buttons.forEach(function (x) {
            x.disabled = true;
            if (x.textContent === right) x.classList.add('is-right');
          });
          var ok = c === right;
          if (ok) { score++; UC.sound.play('ok'); }
          else { b.classList.add('is-wrong'); UC.sound.play('deny'); }
          var extra = q[2];
          if (q[1][0] === 'B1だけ' && knowsDeep()) extra = '……公式には、そうなっています。';
          note.textContent = (ok ? '正解です。' : '不正解です。正解は「' + right + '」です。') + extra;
          var next = el('button', { type: 'button', 'class': 'btn btn-civic', text: idx >= set.length - 1 ? '結果を見る' : '次の問題へ', on: { click: function () { idx++; if (idx >= set.length) result(); else ask(); } } });
          body.appendChild(el('p', { 'class': 'btn-row' }, next));
          try { next.focus({ preventScroll: true }); } catch (err) { /* 古い環境 */ }
        });
        return b;
      });
      buttons.forEach(function (b) { box.appendChild(b); });
      body.appendChild(el('p', { 'class': 'quiz-count', text: '第' + (idx + 1) + '問／全' + set.length + '問' }));
      body.appendChild(el('p', { 'class': 'quiz-q', text: q[0] }));
      body.appendChild(box);
      body.appendChild(note);
    }
    function result() {
      clear();
      var pass = score >= 4;
      body.appendChild(el('p', { 'class': 'quiz-score', text: set.length + '問中 ' + score + '問正解　' + (pass ? '合格' : '不合格') }));
      if (pass) {
        body.appendChild(el('p', { text: score === set.length ? '満点です。あなたは、もう、ほとんど市民です。' : '合格です。うんこシティ検定（初級）の合格を、ここに認めます。' }));
        UC.sound.play('fanfare');
        UC.fx.confetti(80);
        UC.give('quiz');
      } else {
        fails++;
        body.appendChild(el('p', { text: score === 0 ? '0点です。逆に、むずかしいことです。ホームページを、ゆっくりご覧ください。' : fails >= 2 ? '不合格です。答えは、すべて、このホームページに書いてあります。' : '不合格です。あと少しです。' }));
        UC.sound.play('deny');
      }
      body.appendChild(el('p', { 'class': 'btn-row' }, el('button', { type: 'button', 'class': 'btn ' + (pass ? 'btn-ghost' : 'btn-civic'), text: 'もう一度受ける', on: { click: function () { intro(true); begin(); } } })));
    }
    if (startBtn) startBtn.addEventListener('click', begin);
  }

  UC.play = {
    init: function () {
      slope();
      yakitori();
      eat();
      teasers();
      quiz();
    }
  };
})();
