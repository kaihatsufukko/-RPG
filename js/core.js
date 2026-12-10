/* ==========================================================================
   うんこシティ公式ホームページ　共通の道具
   ほかのファイルは、すべて window.UC を通じてやりとりする。
   ・UC.store      端末の中だけに残す記録（localStorage が使えなければメモリ）
   ・UC.on / emit  ファイルどうしの連絡
   ・季節と時間帯  html[data-season] / html[data-tod] を切り替える
   ========================================================================== */
(function () {
  'use strict';

  var doc = document, root = doc.documentElement;
  var UC = window.UC = {};

  /* ---------- 小さな道具 ---------- */
  UC.$ = function (sel, ctx) { return (ctx || doc).querySelector(sel); };
  UC.$$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); };
  UC.rand = function (a, b) { return a + Math.random() * (b - a); };
  UC.randInt = function (a, b) { return Math.floor(UC.rand(a, b + 1)); };
  UC.pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
  UC.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  UC.lerp = function (a, b, t) { return a + (b - a) * t; };
  UC.pad2 = function (n) { return (n < 10 ? '0' : '') + n; };
  UC.shuffle = function (arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i];
      a[i] = a[j]; a[j] = t;
    }
    return a;
  };
  /* 種から同じ並びを作る乱数（その日の天気など、リロードしても変わらないものに使う） */
  UC.rng = function (seed) {
    var t = seed >>> 0;
    return function () {
      t += 0x6D2B79F5;
      var r = Math.imul(t ^ (t >>> 15), 1 | t);
      r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  };
  UC.reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function setAttrs(node, attrs) {
    if (!attrs) return;
    Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === 'text') node.textContent = v;
      else if (k === 'html') node.innerHTML = v; // 固定の文面だけに使う。入力された文字は必ず text で入れる
      else if (k === 'on') Object.keys(v).forEach(function (ev) { node.addEventListener(ev, v[ev]); });
      else node.setAttribute(k, v === true ? '' : v);
    });
  }
  function append(node, kids) {
    if (kids == null) return;
    (Array.isArray(kids) ? kids : [kids]).forEach(function (c) {
      if (c == null || c === false) return;
      node.appendChild(typeof c === 'string' ? doc.createTextNode(c) : c);
    });
  }
  UC.el = function (tag, attrs, kids) {
    var n = doc.createElement(tag);
    setAttrs(n, attrs); append(n, kids);
    return n;
  };
  var SVG_NS = 'http://www.w3.org/2000/svg';
  UC.svg = function (tag, attrs, kids) {
    var n = doc.createElementNS(SVG_NS, tag);
    setAttrs(n, attrs); append(n, kids);
    return n;
  };

  /* 住民の絵（index.html の <symbol> を呼び出す） */
  var CHR = { unko: [64, 72], rabbit: [64, 60], alpaca: [72, 84], gull: [40, 30], mayor: [120, 140] };
  UC.chrBox = CHR;
  UC.chr = function (name, o) {
    o = o || {};
    var box = CHR[name] || CHR.unko, style = '';
    if (o.fur) style += '--fur:' + o.fur + ';';
    if (o.cloth) style += '--cloth:' + o.cloth + ';';
    if (o.unko) style += '--unko:' + o.unko + ';';
    if (o.horn) style += '--horn:1;';
    if (o.bare) style += '--scarf:0;';
    var use = UC.svg('use', { href: '#chr-' + name });
    var kid = o.flip ? UC.svg('g', { transform: 'translate(' + box[0] + ' 0) scale(-1 1)' }, use) : use;
    return UC.svg('svg', {
      viewBox: '0 0 ' + box[0] + ' ' + box[1], 'aria-hidden': 'true',
      'class': o.cls || null, style: style || null,
      x: o.x, y: o.y, width: o.w, height: o.h
    }, kid);
  };

  /* ---------- 連絡 ---------- */
  var handlers = {};
  UC.on = function (name, fn) { (handlers[name] = handlers[name] || []).push(fn); };
  UC.emit = function (name, data) {
    (handlers[name] || []).slice().forEach(function (fn) {
      try { fn(data); } catch (e) { if (window.console) console.error(e); }
    });
  };
  UC.give = function (id) { UC.emit('give', id); };

  /* ---------- 記録 ---------- */
  var KEY = 'unkocity.v1', mem = {}, canStore = true, raw = null;
  try { raw = window.localStorage.getItem(KEY); } catch (e) { canStore = false; }
  try { mem = raw ? JSON.parse(raw) : {}; } catch (e) { mem = {}; }
  if (!mem || typeof mem !== 'object' || Array.isArray(mem)) mem = {};
  function persist() {
    if (!canStore) return;
    try { window.localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { canStore = false; }
  }
  UC.store = {
    get: function (k, def) { return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : def; },
    set: function (k, v) { mem[k] = v; persist(); },
    remove: function (k) { delete mem[k]; persist(); },
    reset: function () { mem = {}; try { window.localStorage.removeItem(KEY); } catch (e) { /* 使えない環境 */ } }
  };

  /* ---------- 季節と時間帯 ---------- */
  function autoSeason(d) { var m = d.getMonth() + 1; return (m >= 11 || m <= 3) ? 'winter' : 'summer'; }
  function autoTod(d, season) {
    var h = d.getHours() + d.getMinutes() / 60, w = season === 'winter';
    return h < (w ? 6.5 : 4.5) ? 'night' : h < (w ? 9.5 : 9) ? 'morning' : h < (w ? 15.5 : 17) ? 'day' : h < (w ? 17.5 : 19.5) ? 'evening' : 'night';
  }
  var seasonMode = UC.store.get('season', 'auto');
  if (seasonMode !== 'summer' && seasonMode !== 'winter') seasonMode = 'auto';
  var todMode = 'auto';

  UC.season = function () { return root.getAttribute('data-season') === 'summer' ? 'summer' : 'winter'; };
  UC.tod = function () { return root.getAttribute('data-tod') || 'day'; };
  UC.seasonMode = function () { return seasonMode; };
  UC.todMode = function () { return todMode; };

  function applyTime() {
    var now = new Date();
    var season = seasonMode === 'auto' ? autoSeason(now) : seasonMode;
    var tod = todMode === 'auto' ? autoTod(now, season) : todMode;
    var ps = root.getAttribute('data-season'), pt = root.getAttribute('data-tod');
    if (ps !== season) root.setAttribute('data-season', season);
    if (pt !== tod) root.setAttribute('data-tod', tod);
    if (ps !== season) UC.emit('season', season);
    if (pt !== tod || ps !== season) UC.emit('tod', tod);
  }
  function syncTimeUI() {
    UC.$$('[data-season-set]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-season-set') === seasonMode));
    });
    UC.$$('.tod-switch [data-tod]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-tod') === todMode));
    });
  }
  UC.setSeason = function (mode) {
    seasonMode = (mode === 'summer' || mode === 'winter') ? mode : 'auto';
    UC.store.set('season', seasonMode);
    applyTime(); syncTimeUI();
  };
  UC.setTod = function (mode) {
    todMode = mode || 'auto';
    applyTime(); syncTimeUI();
    UC.emit('minute');
  };

  /* その日の天気。日付と季節から決まるので、同じ日は何度見ても同じ */
  UC.weather = function () {
    var now = new Date(), winter = UC.season() === 'winter';
    var r = UC.rng(now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate() + (winter ? 7 : 13));
    r();
    var x = r(), w;
    if (winter) {
      w = x < .34 ? { key: 'snow', label: '雪', level: 1 }
        : x < .56 ? { key: 'heavy', label: '大雪', level: 1.8 }
        : x < .72 ? { key: 'flurry', label: 'くもり時々雪', level: .6 }
        : x < .86 ? { key: 'clear', label: '晴れ', level: .25 }
        : { key: 'blizzard', label: 'ふぶき', level: 2.3 };
      w.hi = Math.round(-6 + r() * 7);
      w.lo = w.hi - Math.round(3 + r() * 6);
      w.snow = Math.round(40 + r() * 90);
    } else {
      w = x < .5 ? { key: 'clear', label: '晴れ', level: 1 }
        : x < .78 ? { key: 'partly', label: '晴れ時々くもり', level: .8 }
        : x < .92 ? { key: 'cloud', label: 'くもり', level: .5 }
        : { key: 'breeze', label: '晴れ（風が気持ちよい）', level: 1.2 };
      w.hi = Math.round(21 + r() * 5);
      w.lo = w.hi - Math.round(6 + r() * 4);
      w.snow = 0;
    }
    var h = now.getHours() + now.getMinutes() / 60;
    var k = Math.max(0, Math.cos((h - 14) / 24 * 2 * Math.PI)); // 14時ごろが一番あたたかい
    w.now = Math.round(w.lo + (w.hi - w.lo) * k);
    return w;
  };
  UC.temp = function (n) { return (n < 0 ? '−' + Math.abs(n) : String(n)) + '℃'; };

  /* ---------- 画面の中にあるか・いまいる階 ---------- */
  function initLive() {
    var els = UC.$$('[data-live]');
    if (!('IntersectionObserver' in window)) {
      els.forEach(function (e) { e.classList.add('is-inview'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        en.target.classList.toggle('is-inview', en.isIntersecting);
        UC.emit('inview', { el: en.target, on: en.isIntersecting });
      });
    }, { rootMargin: '80px 0px' });
    els.forEach(function (e) { io.observe(e); });
  }

  var guideEls = [], floorEls = [], curGuide = null, curFloor = null, queued = false;
  function measure() {
    queued = false;
    var mid = window.innerHeight * 0.5, i, r, g = '', gh = Infinity, f = '';
    for (i = 0; i < guideEls.length; i++) {
      r = guideEls[i].getBoundingClientRect();
      if (r.height && r.top <= mid && r.bottom > mid && r.height < gh) { gh = r.height; g = guideEls[i].getAttribute('data-guide'); }
    }
    for (i = 0; i < floorEls.length; i++) {
      r = floorEls[i].getBoundingClientRect();
      if (r.height && r.top <= mid && r.bottom > mid) { f = floorEls[i].getAttribute('data-floor'); break; }
    }
    if (!f) f = curFloor || 'g';
    if (g && g !== curGuide) { curGuide = g; UC.emit('guide', g); }
    if (f !== curFloor) { curFloor = f; UC.emit('floor', f); }
    UC.emit('scroll', window.pageYOffset || root.scrollTop || 0);
  }
  function queueMeasure() {
    if (queued) return;
    queued = true;
    window.requestAnimationFrame(measure);
  }
  UC.floor = function () { return curFloor || 'g'; };
  UC.guide = function () { return curGuide || 'home'; };
  UC.remeasure = queueMeasure;

  /* 指定の場所までスクロールする（階の移動・落下後の移動などに使う） */
  UC.scrollTo = function (target, instant) {
    var el = typeof target === 'string' ? UC.$(target) : target;
    if (!el) return;
    var nav = UC.$('#gnav'), off = (nav ? nav.offsetHeight : 52) + 10;
    var y = Math.max(0, el.getBoundingClientRect().top + (window.pageYOffset || 0) - off);
    try { window.scrollTo({ top: y, behavior: (instant || UC.reduced) ? 'auto' : 'smooth' }); }
    catch (e) { window.scrollTo(0, y); }
  };

  /* ---------- お知らせ（トースト） ---------- */
  UC.toast = function (msg, o) {
    o = o || {};
    var box = UC.$('#toasts');
    if (!box) return function () {};
    var t = UC.el('div', { 'class': 'toast' + (o.kind ? ' is-' + o.kind : '') });
    var timer = 0;
    function close() {
      clearTimeout(timer);
      if (!t.parentNode) return;
      t.classList.add('is-out');
      setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 320);
    }
    if (o.icon) t.appendChild(o.icon);
    t.appendChild(UC.el('span', { text: msg }));
    if (o.action) {
      t.appendChild(UC.el('button', { type: 'button', text: o.action.label, on: { click: function () { close(); o.action.fn(); } } }));
    }
    /* 同じ文面が続いたら、前のものは片づける。せまい画面では、2つまで */
    var last = box.lastElementChild;
    if (last && last._msg === msg) box.removeChild(last);
    t._msg = msg;
    box.appendChild(t);
    var cap = window.innerWidth <= 560 ? 2 : 3;
    while (box.children.length > cap) box.removeChild(box.firstChild);
    timer = setTimeout(close, o.ms || (o.action ? 7000 : 4200));
    return close;
  };

  /* ---------- ダイアログ ---------- */
  UC.openDialog = function (id) {
    var d = doc.getElementById(id);
    if (!d) return null;
    if (!d.open) {
      try { d.showModal(); } catch (e) { d.setAttribute('open', ''); }
    }
    /* 開いている窓の上にお知らせが出るように、置き場所を窓の中へ移す */
    var tb = UC.$('#toasts');
    if (tb && tb.parentNode !== d) d.appendChild(tb);
    return d;
  };
  UC.closeDialog = function (d) {
    if (typeof d === 'string') d = doc.getElementById(d);
    if (!d) return;
    try { d.close(); } catch (e) { d.removeAttribute('open'); }
  };
  UC.dialogOpen = function () { return !!UC.$('dialog[open]'); };

  /* ---------- 一文字ずつ出す ---------- */
  UC.type = function (el, text, o) {
    o = o || {};
    if (el._ucStop) el._ucStop();
    if (UC.reduced || o.instant) {
      el.textContent = text;
      if (o.done) o.done();
      return;
    }
    var i = 0, stopped = false, speed = o.speed || 40;
    el.setAttribute('aria-busy', 'true');
    el.textContent = '';
    el._ucStop = function () { stopped = true; el._ucStop = null; el.removeAttribute('aria-busy'); };
    (function step() {
      if (stopped) return;
      i++;
      el.textContent = text.slice(0, i);
      if (o.tick && i % 3 === 1) o.tick();
      if (i < text.length) {
        setTimeout(step, /[、。…！？]/.test(text.charAt(i - 1)) ? speed * 4 : speed);
      } else {
        el._ucStop = null;
        el.removeAttribute('aria-busy');
        if (o.done) o.done();
      }
    })();
  };

  /* ---------- ことば（文末だけが変わる） ---------- */
  var LANGS = { ja: '', rabbit: 'ぴょん', alpaca: 'モフ', unko: '、うん' };
  var LANG_NAMES = { ja: '標準語', rabbit: 'ウサギ語', alpaca: 'アルパカ語', unko: 'うんこ語' };
  var lang = UC.store.get('lang', 'ja');
  if (!Object.prototype.hasOwnProperty.call(LANGS, lang)) lang = 'ja';
  var origText = (typeof WeakMap === 'function') ? new WeakMap() : null;

  UC.say = function (text) {
    var suf = LANGS[lang];
    if (!suf) return text;
    return String(text).replace(/([^。！？\s「（、])([。！？])/g, function (m, a, b) { return a + suf + b; });
  };
  /* あとから書きかえる文章は、これで入れると「ことば」の切り替えについてくる */
  UC.setText = function (el, text) {
    if (!el) return;
    el.textContent = UC.say(text);
    if (origText && el.firstChild) origText.set(el.firstChild, text);
  };
  function applyLang() {
    if (!origText || !doc.createTreeWalker) return;
    var walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT, null), n, list = [];
    while ((n = walker.nextNode())) {
      if (!origText.has(n) && !/[。！？]/.test(n.nodeValue)) continue;
      var p = n.parentNode;
      if (!p || !p.closest) continue;
      if (/^(SCRIPT|STYLE|TEXTAREA|OPTION|SELECT|TITLE)$/.test(p.nodeName)) continue;
      if (p.closest('[data-nolang]')) continue;
      list.push(n);
    }
    list.forEach(function (node) {
      var o = origText.get(node);
      if (o === undefined) { o = node.nodeValue; origText.set(node, o); }
      var v = UC.say(o);
      if (node.nodeValue !== v) node.nodeValue = v;
    });
  }
  UC.lang = {
    current: function () { return lang; },
    init: function () {
      var sel = UC.$('#lang');
      if (sel) {
        sel.value = lang;
        sel.addEventListener('change', function () {
          lang = Object.prototype.hasOwnProperty.call(LANGS, sel.value) ? sel.value : 'ja';
          UC.store.set('lang', lang);
          doc.documentElement.setAttribute('data-lang', lang);
          applyLang();
          UC.emit('lang', lang);
          UC.toast(lang === 'ja' ? '表示のことばを、標準語に戻しました。' : '表示のことばを「' + LANG_NAMES[lang] + '」に切り替えました。内容は同じです。');
        });
      }
      doc.documentElement.setAttribute('data-lang', lang);
      if (lang !== 'ja') applyLang();
    }
  };

  /* ---------- はじめに一度だけ ---------- */
  UC.ready = function (fn) {
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', fn);
    else fn();
  };

  UC.core = {
    init: function () {
      UC.visits = (UC.store.get('visits', 0) | 0) + 1;
      UC.store.set('visits', UC.visits);

      applyTime();
      syncTimeUI();
      UC.$$('[data-season-set]').forEach(function (b) {
        b.addEventListener('click', function () {
          var mode = b.getAttribute('data-season-set');
          UC.setSeason(mode);
          UC.toast(mode === 'auto' ? '季節の表示を、実際の季節に合わせました。' : mode === 'summer' ? '夏の表示に切り替えました。過ごしやすい季節です。' : '冬の表示に切り替えました。足もとに、ご注意ください。');
        });
      });
      UC.$$('[data-soon]').forEach(function (b) {
        b.addEventListener('click', function () {
          UC.toast(b.getAttribute('data-soon') === '春' ? '春は、準備中です。雪どけを、お待ちください。' : '秋は、準備中です。落ち葉を、集めているところです。');
        });
      });
      UC.$$('.tod-switch [data-tod]').forEach(function (b) {
        b.addEventListener('click', function () { UC.setTod(b.getAttribute('data-tod')); });
      });

      UC.$$('dialog').forEach(function (d) {
        d.addEventListener('click', function (e) {
          if (e.target === d || (e.target.closest && e.target.closest('[data-close]'))) UC.closeDialog(d);
        });
        d.addEventListener('close', function () {
          var tb = UC.$('#toasts');
          if (!tb || tb.parentNode !== d) return;
          var open = UC.$$('dialog[open]');
          (open[open.length - 1] || doc.body).appendChild(tb);
        });
      });

      initLive();
      guideEls = UC.$$('[data-guide]');
      floorEls = UC.$$('[data-floor]');
      window.addEventListener('scroll', queueMeasure, { passive: true });
      window.addEventListener('resize', queueMeasure);
      measure();

      /* 時計。30秒ごとに、時間帯の切り替わりも確かめる */
      setInterval(function () {
        if (doc.hidden) return;
        applyTime();
        UC.emit('minute');
      }, 30000);
      doc.addEventListener('visibilitychange', function () {
        if (!doc.hidden) { applyTime(); UC.emit('minute'); }
      });
    }
  };
})();
