/* ==========================================================================
   演出（雪・綿毛、紙ふぶき、画面を横切る住民、除雪車、紙ひこうき）
   雪は地上にだけ降る。地面より下にスクロールすると、見えなくなる。
   ========================================================================== */
(function () {
  'use strict';

  var UC = window.UC;
  var cv, c2d, W = 0, H = 0, flakes = [], raf = 0, last = 0, time = 0;
  var gust = 0, gustTarget = 0, extra = 0, groundY = 1e9, streetEl = null;
  var pile = 0.35, pileEls = [];

  function layer() { return UC.$('#fx-layer'); }
  function winter() { return UC.season() === 'winter'; }

  /* ---------- 雪（冬）と綿毛（夏） ---------- */
  function makeFlake(fromTop) {
    var w = winter(), depth = Math.random();
    return {
      x: Math.random() * W,
      y: fromTop ? -10 - Math.random() * 60 : Math.random() * H,
      r: w ? 0.9 + depth * 2.3 : 1.3 + depth * 1.5,
      vy: w ? 22 + depth * 52 : 5 + depth * 9,
      vx: w ? 0 : 12 + depth * 18,
      ph: Math.random() * 6.28,
      sw: w ? 8 + Math.random() * 16 : 14 + Math.random() * 12,
      a: w ? 0.55 + depth * 0.4 : 0.8
    };
  }
  function wanted() {
    var base = Math.min(110, Math.round(W * H / 14000));
    if (!winter()) return Math.round(base * 0.13);
    return Math.round(base * UC.clamp(UC.weather().level, 0.3, 2.3)) + extra;
  }
  function seed() {
    var n = wanted();
    while (flakes.length < n) flakes.push(makeFlake(flakes.length > 0 && extra > 0));
    if (flakes.length > n) flakes.length = n;
  }
  function resize() {
    if (!cv) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    c2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    flakes = [];
    seed();
    readGround();
  }
  function readGround() {
    if (streetEl) groundY = streetEl.getBoundingClientRect().bottom;
    sync();
  }
  function frame(now) {
    raf = 0;
    var dt = Math.min(0.05, (now - last) / 1000) || 0.016;
    last = now; time += dt;
    gust += (gustTarget - gust) * Math.min(1, dt * 2.5);
    var wind = Math.sin(time / 6) * 14 + gust;
    var clipH = Math.min(H, groundY), speed = 1 + Math.abs(gust) / 200, i, f;
    c2d.clearRect(0, 0, W, H);
    c2d.fillStyle = '#ffffff';
    c2d.strokeStyle = 'rgba(105, 135, 165, .4)';
    c2d.lineWidth = 0.6;
    for (i = 0; i < flakes.length; i++) {
      f = flakes[i];
      f.ph += dt * 1.6;
      f.x += (f.vx + wind * (0.4 + f.r * 0.3) + Math.sin(f.ph) * f.sw) * dt;
      f.y += f.vy * speed * dt;
      if (f.y > clipH + 6) { f.y = -8 - Math.random() * 30; f.x = Math.random() * W; }
      if (f.x > W + 10) f.x = -8; else if (f.x < -10) f.x = W + 8;
      if (f.y < clipH) {
        c2d.globalAlpha = f.a;
        c2d.beginPath();
        c2d.arc(f.x, f.y, f.r, 0, 6.2832);
        c2d.fill();
        if (f.r > 1.5) c2d.stroke();
      }
    }
    c2d.globalAlpha = 1;
    if (shouldRun()) raf = window.requestAnimationFrame(frame);
  }
  function shouldRun() { return !!cv && !UC.reduced && !document.hidden && groundY > 0 && flakes.length > 0; }
  function sync() {
    if (!cv) return;
    if (shouldRun()) {
      if (!raf) { last = performance.now(); raf = window.requestAnimationFrame(frame); }
    } else if (!raf) {
      c2d.clearRect(0, 0, W, H);
    }
  }
  function blizzard(ms) {
    if (!winter() || UC.reduced) return false;
    gustTarget = (Math.random() < 0.5 ? -1 : 1) * 260;
    extra = Math.round(Math.min(110, W * H / 14000));
    seed(); sync();
    setTimeout(function () { gustTarget = 0; extra = 0; seed(); }, ms || 6000);
    return true;
  }

  /* ---------- 雪が積もる ---------- */
  function setPile(v) {
    pile = UC.clamp(v, 0, 1);
    pileEls.forEach(function (e) { e.style.setProperty('--pile', pile.toFixed(2)); });
  }

  /* ---------- 紙ふぶき ---------- */
  function confetti(n) {
    var box = layer();
    if (UC.reduced || !box || !box.animate) return;
    var colors = ['#e9a61c', '#c23a2b', '#14506b', '#7ee0a0', '#ffffff', '#8a5a2c', '#f3b7b0'];
    n = n || 70;
    for (var i = 0; i < n; i++) {
      (function () {
        var p = UC.el('i', {
          style: 'position:absolute;top:-16px;left:' + (Math.random() * 100).toFixed(1) + 'vw;width:' + UC.randInt(6, 10) + 'px;height:' + UC.randInt(9, 15) +
            'px;border-radius:2px;background:' + UC.pick(colors) + ';box-shadow:0 0 0 1px rgba(0,0,0,.06)'
        });
        box.appendChild(p);
        var a = p.animate([
          { transform: 'translate(0,0) rotate(0deg)' },
          { transform: 'translate(' + UC.randInt(-120, 120) + 'px,' + (window.innerHeight + 60) + 'px) rotate(' + UC.randInt(-720, 720) + 'deg)' }
        ], { duration: UC.randInt(1600, 3200), delay: UC.randInt(0, 500), easing: 'cubic-bezier(.25,.5,.6,1)', fill: 'both' });
        a.onfinish = function () { if (p.parentNode) p.parentNode.removeChild(p); };
      })();
    }
  }

  /* ---------- 画面の下を横切る住民 ---------- */
  function runner(name, o) {
    o = o || {};
    var box = layer();
    if (!box) return null;
    var dur = o.dur || 5, delay = o.delay || 0;
    var node = UC.el(o.onClick ? 'button' : 'span', {
      'class': 'runner' + (o.big ? ' is-big' : '') + (o.onClick ? ' is-rare' : ''),
      type: o.onClick ? 'button' : null,
      'aria-label': o.label || null,
      style: '--dur:' + dur + 's;animation-fill-mode:both;' + (delay ? 'animation-delay:' + delay + 's;' : '') +
        (o.rev ? 'animation-direction:reverse;' : '') + (o.bottom != null ? 'bottom:' + o.bottom + 'px;' : '')
    });
    var copt = {};
    Object.keys(o.chr || {}).forEach(function (k) { copt[k] = o.chr[k]; });
    if (o.rev) copt.flip = !copt.flip;
    node.appendChild(UC.chr(name, copt));
    function remove() { if (node.parentNode) node.parentNode.removeChild(node); }
    node.addEventListener('animationend', function (e) { if (e.target === node) remove(); });
    setTimeout(remove, (dur + delay) * 1000 + 1200);
    if (o.onClick) node.addEventListener('click', function () { o.onClick(node); });
    box.appendChild(node);
    return node;
  }
  var COATS = ['#fbfbf8', '#d9c2a6', '#b7bcc4', '#8d6e57', '#f3e6cf'];
  var CLOTHS = ['#c8402f', '#3f7fae', '#e0a526', '#5a9a6a', '#7b4a90'];
  function parade(kind, n) {
    if (UC.reduced) return;
    n = n || 6;
    for (var i = 0; i < n; i++) {
      var name = kind === 'mix' ? UC.pick(['unko', 'rabbit', 'alpaca']) : kind;
      runner(name, {
        dur: UC.rand(3.6, 5.6), delay: i * 0.32, bottom: UC.randInt(4, 26),
        chr: { fur: UC.pick(COATS), cloth: UC.pick(CLOTHS) }
      });
    }
  }

  /* 一角種。たまに、何も言わずに通りすぎる */
  function rare() {
    if (UC.reduced || document.hidden || UC.dialogOpen() || document.documentElement.classList.contains('in-deep')) return;
    var name = UC.pick(['rabbit', 'alpaca', 'rabbit']);
    runner(name, {
      dur: 6.5, bottom: 6, rev: Math.random() < 0.5,
      chr: { horn: true, fur: UC.pick(COATS), cloth: UC.pick(CLOTHS) },
      label: '通りすぎる一角種',
      onClick: function (node) {
        node.classList.add('is-seen');
        UC.sound.play('ding');
        UC.emit('horn-seen');
      }
    });
  }
  function scheduleRare(first) {
    setTimeout(function () { rare(); scheduleRare(false); }, first ? UC.rand(28000, 46000) : UC.rand(50000, 110000));
  }

  /* ---------- 除雪車と打ち水 ---------- */
  var PLOW = '<svg viewBox="0 0 180 96" aria-hidden="true">' +
    '<g fill="#fff"><circle cx="172" cy="62" r="7"/><circle cx="176" cy="46" r="5"/><circle cx="165" cy="78" r="6"/></g>' +
    '<path fill="#e9a61c" stroke="#9a6805" stroke-width="2" d="M146 34q22 24 2 56h-12q14-28 0-56z"/>' +
    '<rect fill="#5c6a76" x="126" y="62" width="18" height="6"/>' +
    '<path fill="#e06a1b" d="M84 14h40l8 28H84z"/><path fill="#cfe6f2" d="M90 19h30l6 20H90z"/>' +
    '<svg x="95" y="21" width="26" height="18" viewBox="0 0 64 44"><use href="#chr-unko"/></svg>' +
    '<rect fill="#e06a1b" x="26" y="40" width="106" height="36" rx="5"/><rect fill="#c9551a" x="26" y="64" width="106" height="12" rx="4"/>' +
    '<rect fill="#ffd23a" x="98" y="5" width="12" height="9" rx="2" style="animation:rec .4s steps(2) infinite"/>' +
    '<text x="58" y="60" font-size="14" font-weight="700" fill="#fff" style="font-family:var(--font-body)">除雪</text>' +
    '<g fill="#20282f"><circle cx="52" cy="80" r="13"/><circle cx="110" cy="80" r="13"/></g>' +
    '<g fill="#8e9aa5"><circle cx="52" cy="80" r="5"/><circle cx="110" cy="80" r="5"/></g></svg>';
  var plowBusy = false;
  function plow() {
    if (plowBusy) return;
    plowBusy = true;
    var box = layer(), node = UC.el('div', { 'class': 'plow', html: PLOW });
    UC.sound.play('rumble', 1.6);
    if (box && !UC.reduced) {
      box.appendChild(node);
      setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 4600);
    }
    setTimeout(function () { setPile(0); }, UC.reduced ? 0 : 1900);
    setTimeout(function () {
      plowBusy = false;
      UC.toast('除雪が完了しました。ご依頼から出動まで、1秒でした。');
    }, UC.reduced ? 300 : 4300);
  }
  function water() {
    var box = layer(), node = UC.el('div', { 'class': 'mist' });
    UC.sound.play('splash');
    if (box && !UC.reduced) {
      box.appendChild(node);
      setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 2800);
    }
    setTimeout(function () { UC.toast('打ち水が完了しました。体感温度が、気持ち下がりました。'); }, UC.reduced ? 200 : 1500);
  }

  /* ---------- 紙ひこうき ---------- */
  function plane(x, y) {
    var box = layer();
    if (!box || UC.reduced) return;
    var node = UC.el('div', {
      'class': 'plane', style: '--x:' + Math.round(x) + 'px;--y:' + Math.round(y) + 'px',
      html: '<svg viewBox="0 0 44 30" aria-hidden="true"><path fill="#fff" stroke="#8e9aa5" stroke-width="1.2" stroke-linejoin="round" d="M2 14L42 2 28 28 20 18z"/>' +
        '<path fill="#dfe6ea" stroke="#8e9aa5" stroke-width="1.2" stroke-linejoin="round" d="M20 18L42 2 16 23z"/></svg>'
    });
    box.appendChild(node);
    setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 2200);
  }

  UC.fx = {
    init: function () {
      cv = UC.$('#weather');
      streetEl = UC.$('#ground .street');
      if (cv && cv.getContext) {
        c2d = cv.getContext('2d');
        resize();
        window.addEventListener('resize', resize);
        UC.on('scroll', readGround);
        UC.on('season', function () { flakes = []; seed(); sync(); });
        document.addEventListener('visibilitychange', sync);
      } else cv = null;

      pileEls = UC.$$('.news-side .box, .map-info, .quiz, .voice, .feedback, .soon');
      pileEls.forEach(function (e) { e.classList.add('snowcap'); });
      setPile(pile);
      setInterval(function () {
        if (!winter() || document.hidden) return;
        setPile(pile + 0.05 * UC.clamp(UC.weather().level, 0.4, 2));
      }, 7000);

      scheduleRare(true);
    },
    confetti: confetti,
    runner: runner,
    parade: parade,
    rare: rare,
    plow: plow,
    water: water,
    plane: plane,
    blizzard: blizzard,
    coats: COATS,
    cloths: CLOTHS
  };
})();
