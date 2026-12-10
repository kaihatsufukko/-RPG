/* ==========================================================================
   トップ：定点カメラ「ふんばり坂上」と、横にスライドする入口
   風景はここで組み立てる。坂の上から、港のほうを見下ろしている。
   ・消失点：道路は (600, 396)、水平な線は水平線 y=352 に向かう
   ・奥行き s：手前の画面下端が 1、遠くへ行くほど 0 に近づく
   色は css/sections.css の --h-* で、季節と時間帯ごとに切り替わる。
   ========================================================================== */
(function () {
  'use strict';

  var UC = window.UC, S = UC.svg;
  var VX = 600, VY = 396, HZ = 352, DROP = 244, SB = 0.2, ROAD = 270, WALK = 330;

  function gy(s) { return VY + DROP * s; }
  function n1(v) { return Math.round(v * 10) / 10; }
  function withExtra(o, extra) { if (extra) Object.keys(extra).forEach(function (k) { o[k] = extra[k]; }); return o; }
  function poly(cls, a, extra) {
    return S('polygon', withExtra({ 'class': cls || null, points: a.map(function (p) { return n1(p[0]) + ',' + n1(p[1]); }).join(' ') }, extra));
  }
  function rect(cls, x, y, w, h, extra) { return S('rect', withExtra({ 'class': cls || null, x: n1(x), y: n1(y), width: n1(w), height: n1(h) }, extra)); }
  function circ(cls, cx, cy, r, extra) { return S('circle', withExtra({ 'class': cls || null, cx: n1(cx), cy: n1(cy), r: n1(r) }, extra)); }
  function line(cls, x1, y1, x2, y2, extra) { return S('line', withExtra({ 'class': cls || null, x1: n1(x1), y1: n1(y1), x2: n1(x2), y2: n1(y2) }, extra)); }
  function path(cls, d, extra) { return S('path', withExtra({ 'class': cls || null, d: d }, extra)); }
  function smooth(p) {
    var d = 'L' + n1(p[0][0]) + ' ' + n1(p[0][1]);
    for (var i = 1; i < p.length - 1; i++) {
      d += ' Q' + n1(p[i][0]) + ' ' + n1(p[i][1]) + ' ' + n1((p[i][0] + p[i + 1][0]) / 2) + ' ' + n1((p[i][1] + p[i + 1][1]) / 2);
    }
    var l = p[p.length - 1];
    return d + ' L' + n1(l[0]) + ' ' + n1(l[1]);
  }
  function interp(p, x) {
    for (var i = 0; i < p.length - 1; i++) {
      if (x >= p[i][0] && x <= p[i + 1][0]) return p[i][1] + (p[i + 1][1] - p[i][1]) * (x - p[i][0]) / (p[i + 1][0] - p[i][0]);
    }
    return p[p.length - 1][1];
  }

  var clockHands = null, orbWrap = null, farLayer = null;

  /* ---------- 風景を組み立てる ---------- */
  function build(host) {
    var rnd = UC.rng(20261210); // いつ見ても同じ街なみになるよう、種は固定
    function rr(a, b) { return a + rnd() * (b - a); }
    function rpick(arr) { return arr[Math.floor(rnd() * arr.length)]; }

    var svg = S('svg', { viewBox: '0 0 1200 640', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': 'true', focusable: 'false' });
    svg.appendChild(S('defs', null, [
      S('linearGradient', { id: 'hg-sky', gradientUnits: 'userSpaceOnUse', x1: 0, y1: 0, x2: 0, y2: 360 }, [
        S('stop', { offset: 0, style: 'stop-color:var(--h-sky1)' }), S('stop', { offset: 1, style: 'stop-color:var(--h-sky2)' })]),
      S('linearGradient', { id: 'hg-water', gradientUnits: 'userSpaceOnUse', x1: 0, y1: 352, x2: 0, y2: 440 }, [
        S('stop', { offset: 0, style: 'stop-color:var(--h-water1)' }), S('stop', { offset: 1, style: 'stop-color:var(--h-water2)' })])
    ]));

    /* ===== 遠景：空・山・海・港の沖 ===== */
    var far = S('g', { 'class': 'h-far' });
    farLayer = far;
    far.appendChild(rect(null, -80, -40, 1360, 440, { fill: 'url(#hg-sky)' }));
    var i;
    for (i = 0; i < 48; i++) far.appendChild(circ('h-star', rr(0, 1200), rr(6, 290), rr(0.7, 1.7)));

    orbWrap = S('g', { 'class': 'h-orbwrap' }, [circ('h-orb-glow', 0, 0, 66), circ('h-orb', 0, 0, 30)]);
    far.appendChild(orbWrap);

    [['h-cloud', 74, 1], ['h-cloud c2', 134, 0.78], ['h-cloud c3', 204, 0.56]].forEach(function (c) {
      var y = c[1], k = c[2];
      far.appendChild(S('g', { 'class': c[0] }, [
        S('ellipse', { cx: 0, cy: y, rx: 62 * k, ry: 18 * k }), S('ellipse', { cx: -36 * k, cy: y + 6 * k, rx: 38 * k, ry: 13 * k }),
        S('ellipse', { cx: 40 * k, cy: y + 7 * k, rx: 44 * k, ry: 14 * k }), S('ellipse', { cx: 6 * k, cy: y - 11 * k, rx: 34 * k, ry: 14 * k })
      ]));
    });

    /* 海のむこうの、うすい円すい形の山 */
    far.appendChild(path('h-cone', 'M500 352Q586 304 626 250L634 240H654L662 250Q704 304 800 352Z'));
    far.appendChild(path('h-cap', 'M620 258L634 240H654L668 258L660 254L652 262L644 254L636 262L628 254Z'));
    var range = [[-80, 334], [20, 322], [110, 336], [200, 324], [300, 338], [400, 330], [500, 341], [600, 336], [700, 340], [800, 328], [900, 338], [980, 324], [1080, 336], [1170, 322], [1280, 334]];
    far.appendChild(path('h-mt', 'M-80 352' + smooth(range) + 'L1280 352Z'));

    /* 展望台の山とロープウェイ */
    var hill = [[-80, 262], [30, 205], [110, 172], [170, 152], [215, 146], [250, 156], [290, 196], [330, 250], [375, 305], [420, 340], [452, 352]];
    var hillD = 'M-80 352' + smooth(hill) + 'Z';
    far.appendChild(path('h-mt', hillD));
    far.appendChild(path(null, hillD, { fill: '#0d2540', opacity: 0.14 }));
    far.appendChild(path('h-cap', 'M196 150Q150 230 96 352L150 352Q196 240 226 152Z'));
    far.appendChild(path('h-cap', 'M250 160Q262 230 248 300L268 300Q284 228 262 162Z'));
    for (i = 0; i < 30; i++) {
      var tx = rr(-40, 430), ty = rr(interp(hill, tx) + 12, 348);
      far.appendChild(poly(null, [[tx - 3.5, ty], [tx, ty - 11], [tx + 3.5, ty]], { fill: '#12314a', opacity: 0.26 }));
    }
    far.appendChild(rect(null, 196, 136, 34, 11, { fill: '#c9d3da', rx: 2 }));
    far.appendChild(rect('h-win on', 199, 139, 28, 4));
    far.appendChild(line('h-pole', 213, 136, 213, 108, { 'stroke-width': 1.4 }));
    far.appendChild(circ(null, 213, 107, 2, { fill: '#e0566b' }));
    far.appendChild(line('h-pole', 318, 286, 222, 160, { 'stroke-width': 1.1 }));
    far.appendChild(line('h-pole', 286, 244, 286, 262, { 'stroke-width': 1.6 }));
    far.appendChild(line('h-pole', 254, 202, 254, 220, { 'stroke-width': 1.6 }));
    far.appendChild(rect(null, 307, 284, 22, 11, { fill: '#8e9aa5', rx: 1.5 }));
    far.appendChild(rect(null, 212, 156, 20, 10, { fill: '#8e9aa5', rx: 1.5 }));
    far.appendChild(S('g', { 'class': 'h-cabin' }, [
      line('h-pole', 318, 286, 318, 293, { 'stroke-width': 1.2 }),
      rect(null, 311, 293, 14, 10, { fill: '#c8372d', rx: 3 }), rect(null, 313, 295, 10, 4, { fill: '#fbfbf8', rx: 1 })
    ]));

    /* 海 */
    far.appendChild(rect(null, -80, 352, 1360, 100, { fill: 'url(#hg-water)' }));
    for (i = 0; i < 9; i++) {
      var sx = rr(360, 1160), sy = rr(360, 390), sl = rr(14, 40);
      far.appendChild(line('h-shine', sx, sy, sx + sl, sy));
    }
    /* 防波堤と灯台 */
    far.appendChild(rect(null, 846, 381, 96, 4, { fill: '#8e9aa5' }));
    far.appendChild(path('h-beam', 'M906 347L716 326L716 368Z'));
    far.appendChild(poly(null, [[901, 381], [903, 350], [909, 350], [911, 381]], { fill: '#fbfbf8' }));
    far.appendChild(poly(null, [[901.6, 372], [902.2, 363], [909.8, 363], [910.4, 372]], { fill: '#c8372d' }));
    far.appendChild(rect('h-lamphead', 902.5, 344, 7, 6));
    far.appendChild(poly(null, [[901, 344], [911, 344], [906, 338]], { fill: '#18222d' }));
    /* 船 */
    far.appendChild(S('g', { 'class': 'h-ship' }, [
      path(null, 'M560 380h84l-9 11h-66z', { fill: '#1d3a4f' }), path(null, 'M567 388.500h70l-2 2.500h-66z', { fill: '#c8372d' }),
      rect(null, 578, 371, 44, 9, { fill: '#fbfbf8', rx: 1.5 }), rect(null, 588, 364, 24, 7, { fill: '#fbfbf8', rx: 1.5 }),
      rect(null, 600, 354, 8, 10, { fill: '#c8372d' }), rect(null, 600, 354, 8, 3, { fill: '#18222d' }),
      rect('h-win on', 582, 374, 5, 3), rect('h-win on', 590, 374, 5, 3), rect('h-win on', 598, 374, 5, 3), rect('h-win on', 606, 374, 5, 3), rect('h-win on', 614, 374, 5, 3)
    ]));
    far.appendChild(path('h-gull', 'M0 210q7-8 14 0q7-8 14 0'));
    far.appendChild(path('h-gull g2', 'M0 150q6-7 12 0q6-7 12 0'));
    far.appendChild(path('h-gull g3', 'M0 262q5-6 10 0q5-6 10 0'));
    svg.appendChild(far);

    /* ===== 中景：坂の下の平らなところ（港と市電の通り） ===== */
    var mid = S('g');
    mid.appendChild(rect('h-walk', -80, 394, 1360, 53));
    mid.appendChild(rect(null, -80, 394, 1360, 3, { fill: '#8e9aa5', opacity: 0.8 }));
    /* 観覧車 */
    mid.appendChild(path(null, 'M462 398L474 366L486 398', { fill: 'none', stroke: '#5c6a76', 'stroke-width': 2.4 }));
    var wheel = S('g', { 'class': 'h-wheel' }, [circ(null, 474, 366, 27, { fill: 'none', stroke: '#5c6a76', 'stroke-width': 2 })]);
    var gcol = ['#e9a61c', '#c8372d', '#3f7fae', '#7ee0a0'];
    for (i = 0; i < 8; i++) {
      var an = i * Math.PI / 4, wx = 474 + Math.cos(an) * 27, wy = 366 + Math.sin(an) * 27;
      if (i < 4) wheel.appendChild(line(null, wx, wy, 948 - wx, 732 - wy, { stroke: '#5c6a76', 'stroke-width': 1.1 }));
      wheel.appendChild(circ(null, wx, wy, 3.3, { fill: gcol[i % 4] }));
    }
    mid.appendChild(wheel);
    /* 鋳物の工房・れんがの倉庫・朝市 */
    mid.appendChild(rect(null, 668, 386, 6, 30, { fill: '#6b7783' }));
    mid.appendChild(circ('h-smoke', 671, 383, 5)); mid.appendChild(circ('h-smoke s2', 671, 383, 5)); mid.appendChild(circ('h-smoke s3', 671, 383, 5));
    mid.appendChild(poly(null, [[662, 430], [662, 412], [674, 406], [674, 412], [686, 406], [686, 412], [698, 406], [698, 430]], { fill: '#7c8a96' }));
    mid.appendChild(poly('h-shade', [[662, 430], [662, 412], [674, 406], [674, 412], [686, 406], [686, 412], [698, 406], [698, 430]]));
    mid.appendChild(rect('h-win on', 668, 418, 6, 5)); mid.appendChild(rect('h-win on', 684, 418, 6, 5));
    [714, 750, 786].forEach(function (x) {
      mid.appendChild(rect(null, x, 414, 32, 16, { fill: '#a3463a' }));
      mid.appendChild(poly(null, [[x - 1, 414], [x + 16, 404], [x + 33, 414]], { fill: '#7d342b' }));
      mid.appendChild(poly('h-roofsnow', [[x - 1, 414], [x + 16, 404], [x + 33, 414], [x + 28, 414], [x + 16, 407.5], [x + 4, 414]]));
      mid.appendChild(poly('h-shade', [[x - 1, 414], [x + 16, 404], [x + 33, 414], [x + 32, 414], [x + 32, 430], [x, 430], [x, 414]]));
      mid.appendChild(path('h-win' + (rnd() < 0.7 ? ' on' : ''), 'M' + (x + 12) + ' 430v-7a4 4 0 018 0v7z'));
    });
    [[832, '#e9a61c'], [852, '#fbfbf8'], [872, '#c8372d']].forEach(function (t) {
      mid.appendChild(rect(null, t[0] + 2, 419, 14, 11, { fill: '#6a4526', opacity: 0.55 }));
      mid.appendChild(poly(null, [[t[0], 420], [t[0] + 18, 420], [t[0] + 15, 413], [t[0] + 3, 413]], { fill: t[1] }));
    });
    mid.appendChild(rect('h-mark', -80, 436.5, 1360, 1.2));
    mid.appendChild(rect('h-mark', -80, 441.5, 1360, 1.2));

    /* 道路と歩道 */
    var S1 = 1.35;
    mid.appendChild(poly('h-walk', [[VX - WALK * S1, gy(S1)], [VX - ROAD * S1, gy(S1)], [VX - ROAD * SB, gy(SB)], [VX - WALK * SB, gy(SB)]]));
    mid.appendChild(poly('h-walk', [[VX + WALK * S1, gy(S1)], [VX + ROAD * S1, gy(S1)], [VX + ROAD * SB, gy(SB)], [VX + WALK * SB, gy(SB)]]));
    mid.appendChild(poly('h-road', [[VX - ROAD * S1, gy(S1)], [VX + ROAD * S1, gy(S1)], [VX + ROAD * SB, gy(SB)], [VX - ROAD * SB, gy(SB)]]));
    [-1, 1].forEach(function (side) {
      mid.appendChild(poly(null, [[VX + side * ROAD * S1, gy(S1)], [VX + side * (ROAD + 7) * S1, gy(S1)], [VX + side * (ROAD + 7) * SB, gy(SB)], [VX + side * ROAD * SB, gy(SB)]], { fill: '#0c1b2e', opacity: 0.1 }));
    });
    [[1.3, 1.02], [0.84, 0.72], [0.62, 0.55], [0.49, 0.44], [0.395, 0.36], [0.33, 0.305], [0.28, 0.262], [0.243, 0.23], [0.216, 0.207]].forEach(function (m) {
      mid.appendChild(poly('h-mark', [[VX - 5 * m[0], gy(m[0])], [VX + 5 * m[0], gy(m[0])], [VX + 5 * m[1], gy(m[1])], [VX - 5 * m[1], gy(m[1])]]));
    });

    /* 市電（坂の下を横切る） */
    var tram = S('g', { 'class': 'h-tram' }, [
      line('h-pole', 462, 423, 470, 415, { 'stroke-width': 1.2 }), line('h-pole', 470, 415, 478, 423, { 'stroke-width': 1.2 }),
      rect(null, 440, 423, 58, 17, { fill: '#e9a61c', rx: 3 }), rect(null, 440, 433, 58, 7, { fill: '#1c6247', rx: 2 }),
      rect(null, 446, 439, 9, 3, { fill: '#20282f' }), rect(null, 483, 439, 9, 3, { fill: '#20282f' })
    ]);
    for (i = 0; i < 6; i++) tram.appendChild(rect('h-win on', 444 + i * 9, 426, 6, 5.5));
    tram.appendChild(circ('h-lamphead', 496, 436.5, 1.6));
    mid.appendChild(tram);

    /* 右手：坂の下に広がる家なみ */
    var slopeR = [[VX + WALK * SB, gy(SB)], [1280, gy(SB)], [1280, 730], [VX + WALK * S1, gy(S1)]];
    mid.appendChild(poly('h-ground', slopeR));
    mid.appendChild(poly('h-bank', slopeR));
    var BODY = ['#e8d9bf', '#d8674f', '#7fa7c4', '#e7c36a', '#cfe0c0', '#f1c9c0', '#b7c0c8', '#c98f5a'];
    var ROOF = ['#7d342b', '#3f4a55', '#5a6b7a', '#6a4526', '#2f6f6a'];
    [[466, 36], [492, 46], [528, 60], [580, 82], [662, 118]].forEach(function (row) {
      var y = row[0], w = row[1], x = VX + WALK * (y - VY) / DROP + w * rr(0.3, 0.5);
      while (x < 1290) {
        if (rnd() < 0.16) { x += w * rr(0.4, 0.8); continue; }
        var hw = w * rr(0.85, 1.15), bh = w * rr(0.5, 0.72), rh = w * rr(0.3, 0.42), top = y - bh, g = S('g');
        var gable = rnd() < 0.6, roof, snow, outline;
        if (gable) {
          roof = [[x - hw * 0.06, top], [x + hw / 2, top - rh], [x + hw * 1.06, top]];
          snow = roof.concat([[x + hw * 0.9, top], [x + hw / 2, top - rh * 0.7], [x + hw * 0.1, top]]);
        } else {
          roof = [[x - hw * 0.05, top], [x + hw * 0.1, top - rh * 0.8], [x + hw * 0.9, top - rh * 0.8], [x + hw * 1.05, top]];
          snow = [[x + hw * 0.02, top - rh * 0.36], [x + hw * 0.1, top - rh * 0.8], [x + hw * 0.9, top - rh * 0.8], [x + hw * 0.98, top - rh * 0.36]];
        }
        outline = [[x, y + 2], [x, top]].concat(roof, [[x + hw, top], [x + hw, y + 2]]);
        g.appendChild(rect(null, x, top, hw, bh + 2, { fill: rpick(BODY) }));
        g.appendChild(poly(null, roof, { fill: rpick(ROOF) }));
        g.appendChild(poly('h-roofsnow', snow));
        g.appendChild(poly('h-shade', outline));
        var nwin = hw > 44 ? 3 : 2, ww = hw * 0.15, wh = bh * 0.3, k;
        for (k = 0; k < nwin; k++) {
          g.appendChild(rect('h-win' + (rnd() < 0.62 ? ' on' : ''), x + hw * (k + 0.5) / nwin - ww / 2, top + bh * 0.24, ww, wh));
        }
        mid.appendChild(g);
        x += hw + w * rr(0.1, 0.42);
      }
    });

    /* 左手：坂にそって並ぶ建物（奥から順に描く） */
    var LEFT = [
      { n: 1.3, f: 0.9, h: 330, col: '#b65a44' },
      { n: 0.84, f: 0.66, h: 285, col: '#e9dcc0', awning: '#c8372d' },
      { n: 0.64, f: 0.49, h: 300, col: '#5f8fa6', clock: true },
      { n: 0.47, f: 0.37, h: 240, col: '#d9a24b' },
      { n: 0.36, f: 0.29, h: 215, col: '#a9534a', awning: '#1c6247' },
      { n: 0.28, f: 0.235, h: 190, col: '#dfe5e8' },
      { n: 0.23, f: 0.2, h: 170, col: '#7d9a78' }
    ];
    LEFT.slice().reverse().forEach(function (b) {
      var g = S('g');
      var xn = VX - WALK * b.n, xf = VX - WALK * b.f, gyn = gy(b.n), gyf = gy(b.f), rn = gyn - b.h * b.n;
      function roofAt(s) { return HZ + (rn - HZ) * s / b.n; }
      function baseAt(s) { return HZ + (gyn - HZ) * s / b.n; }
      function sAt(u) { return 1 / (1 / b.n + u * (1 / b.f - 1 / b.n)); }
      function pt(u, v) { var s = sAt(u), r = roofAt(s); return [VX - WALK * s, r + v * (baseAt(s) - r)]; }
      var floors = Math.max(2, Math.round(b.h / 100));
      var cols = Math.min(b.n > 0.4 ? 5 : 3, Math.max(2, Math.round((1 / b.f - 1 / b.n) / 0.11)));
      var bottom = Math.max(gyn, 700), j, c;

      /* カメラのほうを向いた壁 */
      g.appendChild(rect(null, -80, rn, xn + 80, bottom - rn, { fill: b.col }));
      g.appendChild(rect(null, -80, rn, xn + 80, bottom - rn, { fill: '#0c1b2e', opacity: 0.16 }));
      g.appendChild(rect('h-shade', -80, rn, xn + 80, bottom - rn));
      g.appendChild(rect('h-roofsnow', -80, rn - 5 * b.n, xn + 80, 5 * b.n + 1));
      for (j = 0; j < floors; j++) {
        for (c = 0; c < 6; c++) {
          var fx = xn - (30 + c * 46) * b.n - 20 * b.n;
          if (fx < -60) break;
          g.appendChild(rect('h-win' + (rnd() < 0.5 ? ' on' : ''), fx, rn + (j + 0.22) / floors * (gyn - rn), 20 * b.n, (gyn - rn) / floors * 0.48));
        }
      }
      /* 通りに面した壁 */
      var face = [[xn, rn], [xf, roofAt(b.f)], [xf, gyf], [xn, bottom]];
      g.appendChild(poly(null, face, { fill: b.col }));
      g.appendChild(poly(null, [[xn, gyn], [xf, baseAt(b.f)], [xf, gyf]], { fill: '#0c1b2e', opacity: 0.2 }));
      g.appendChild(poly(null, [[xn, rn], [xf, roofAt(b.f)], [xf, roofAt(b.f) + 3.5 * b.f], [xn, rn + 3.5 * b.n]], { fill: '#0c1b2e', opacity: 0.22 }));
      g.appendChild(poly('h-shade', face));
      g.appendChild(poly('h-roofsnow', [[xn, rn - 5 * b.n], [xf, roofAt(b.f) - 5 * b.f], [xf, roofAt(b.f) + 1], [xn, rn + 1]]));
      for (j = 0; j < floors; j++) {
        var shop = j === floors - 1;
        for (c = 0; c < cols; c++) {
          var u0 = (c + (shop ? 0.12 : 0.24)) / cols, u1 = (c + (shop ? 0.88 : 0.76)) / cols;
          var v0 = (j + (shop ? 0.2 : 0.2)) / floors, v1 = (j + (shop ? 0.9 : 0.7)) / floors;
          g.appendChild(poly('h-win' + (rnd() < (shop ? 0.85 : 0.55) ? ' on' : ''), [pt(u0, v0), pt(u1, v0), pt(u1, v1), pt(u0, v1)]));
        }
      }
      if (b.awning) {
        var a0 = (floors - 1) / floors, a1 = (floors - 1 + 0.15) / floors;
        g.appendChild(poly(null, [pt(0.02, a0), pt(0.98, a0), pt(0.98, a1), pt(0.02, a1)], { fill: b.awning }));
      }
      /* 時計台 */
      if (b.clock) {
        var tw = 44 * b.n, th = 72 * b.n, ty0 = rn - th, s2 = b.n - 0.04, x2 = VX - WALK * s2;
        var apex = [xn - tw / 2 + 6, ty0 - 24 * b.n], cx = xn - tw / 2, cy = rn - th * 0.56;
        g.appendChild(rect(null, xn - tw, ty0, tw, th + 2, { fill: '#f4f1e8' }));
        g.appendChild(poly(null, [[xn, ty0], [x2, HZ + (ty0 - HZ) * s2 / b.n], [x2, roofAt(s2)], [xn, rn]], { fill: '#d6d1c4' }));
        g.appendChild(poly('h-shade', [[xn - tw, rn], [xn - tw, ty0], [xn, ty0], [x2, HZ + (ty0 - HZ) * s2 / b.n], [x2, roofAt(s2)], [xn, rn]]));
        g.appendChild(poly(null, [[xn - tw - 2, ty0], apex, [xn + 1, ty0]], { fill: '#a3463a' }));
        g.appendChild(poly(null, [[xn + 1, ty0], apex, [x2 + 1.5, HZ + (ty0 - HZ) * s2 / b.n]], { fill: '#863a30' }));
        g.appendChild(poly('h-roofsnow', [[xn - tw - 2, ty0], apex, [xn + 1, ty0], [xn - 4, ty0], [apex[0], apex[1] + 7], [xn - tw + 3, ty0]]));
        g.appendChild(circ('h-lamphead', cx, cy, 9.4, { stroke: '#2a3642', 'stroke-width': 1.6 }));
        var hh = line(null, cx, cy, cx, cy - 4.8, { stroke: '#18222d', 'stroke-width': 1.8, 'stroke-linecap': 'round' });
        var mh = line(null, cx, cy, cx, cy - 7.2, { stroke: '#18222d', 'stroke-width': 1.1, 'stroke-linecap': 'round' });
        g.appendChild(hh); g.appendChild(mh);
        clockHands = { h: hh, m: mh, cx: n1(cx), cy: n1(cy) };
      }
      mid.appendChild(g);
    });

    /* 雪の山（冬だけ見える） */
    [-1, 1].forEach(function (side) {
      mid.appendChild(poly('h-bank', [[VX + side * 246 * S1, gy(S1)], [VX + side * 278 * S1, gy(S1)], [VX + side * 278 * SB, gy(SB)], [VX + side * 246 * SB, gy(SB)]]));
      [1.22, 1.02, 0.86, 0.72, 0.6, 0.5, 0.42, 0.35, 0.29, 0.245].forEach(function (s) {
        mid.appendChild(S('ellipse', { 'class': 'h-bank', cx: n1(VX + side * 262 * s), cy: n1(gy(s) - 5 * s), rx: n1(22 * s), ry: n1(13 * s) }));
      });
    });

    /* 右手の柵 */
    function railPt(s, up) { return [VX + WALK * s, gy(s) - up * s]; }
    mid.appendChild(poly('h-pole', [railPt(S1, 46), railPt(SB, 46), railPt(SB, 42.5), railPt(S1, 42.5)]));
    mid.appendChild(poly('h-pole', [railPt(S1, 25), railPt(SB, 25), railPt(SB, 22.5), railPt(S1, 22.5)]));
    [1.3, 1.1, 0.93, 0.8, 0.69, 0.6, 0.52, 0.45, 0.39, 0.34, 0.3, 0.265, 0.235, 0.21].forEach(function (s) {
      mid.appendChild(rect('h-pole', VX + WALK * s - 1.7 * s, gy(s) - 46 * s, 3.4 * s, 46 * s));
    });

    /* 街灯 */
    function lamp(side, s) {
      var x = VX + side * 318 * s, y = gy(s), top = y - 132 * s, hx = x - side * 14 * s;
      mid.appendChild(S('ellipse', { 'class': 'h-lampglow', cx: n1(x - side * 70 * s), cy: n1(y), rx: n1(78 * s), ry: n1(13 * s) }));
      mid.appendChild(rect('h-pole', x - 1.8 * s, top, 3.6 * s, 132 * s));
      mid.appendChild(line('h-pole', x, top + 2 * s, hx, top, { 'stroke-width': n1(3 * s) }));
      mid.appendChild(circ('h-lampglow', hx, top + 3 * s, 36 * s));
      mid.appendChild(S('ellipse', { 'class': 'h-lamphead', cx: n1(hx), cy: n1(top + 3 * s), rx: n1(8 * s), ry: n1(5 * s) }));
    }
    [0.225, 0.28, 0.36, 0.48, 0.68, 1.02].forEach(function (s) { lamp(1, s); });
    [0.26, 0.4].forEach(function (s) { lamp(-1, s); });

    /* 街路樹（左の歩道） */
    [0.26, 0.32, 0.41, 0.54, 0.74, 1.08].forEach(function (s) {
      var x = VX - 288 * s, y = gy(s), k = s, t = S('g');
      t.appendChild(line('h-trunk', x, y, x, y - 78 * k, { 'stroke-width': n1(7 * k), 'stroke-linecap': 'round' }));
      var tips = [[-28, -98], [26, -102], [-11, -126], [13, -130]];
      tips.forEach(function (p, idx) {
        var fy = y - (idx < 2 ? 52 : 74) * k;
        t.appendChild(line('h-trunk', x, fy, x + p[0] * k, y + p[1] * k, { 'stroke-width': n1(3.2 * k), 'stroke-linecap': 'round' }));
        t.appendChild(S('ellipse', { 'class': 'h-tsnow', cx: n1(x + p[0] * k), cy: n1(y + p[1] * k - 2 * k), rx: n1(9 * k), ry: n1(4.2 * k) }));
      });
      t.appendChild(circ('h-leaf', x - 24 * k, y - 92 * k, 27 * k));
      t.appendChild(circ('h-leaf', x + 24 * k, y - 94 * k, 28 * k));
      t.appendChild(circ('h-leaf', x, y - 112 * k, 38 * k));
      t.appendChild(circ('h-leaf2', x + 8 * k, y - 98 * k, 22 * k));
      for (var d = 0; d < 11; d++) {
        var tip = tips[d % 4], q = rr(0.25, 1), by = y - (d % 4 < 2 ? 52 : 74) * k;
        t.appendChild(circ('h-illum' + (d % 3 === 1 ? ' b' : d % 3 === 2 ? ' c' : ''), x + tip[0] * k * q, by + (y + tip[1] * k - by) * q, Math.max(1.1, 2.4 * k)));
      }
      mid.appendChild(t);
    });

    /* 雪だるま（冬）・花の鉢（夏） */
    mid.appendChild(S('g', { 'class': 'only-winter' }, [
      circ(null, 300, 610, 22, { fill: '#ffffff' }), circ(null, 300, 577, 15, { fill: '#ffffff' }),
      circ(null, 300, 610, 22, { fill: '#9db3c8', opacity: 0.18 }),
      circ(null, 295, 574, 1.8, { fill: '#18222d' }), circ(null, 305, 574, 1.8, { fill: '#18222d' }),
      poly(null, [[300, 578], [311, 581], [300, 583]], { fill: '#e9a61c' }),
      poly(null, [[289, 564], [311, 564], [308, 549], [292, 549]], { fill: '#c8372d' }),
      line(null, 280, 600, 262, 588, { stroke: '#6b5646', 'stroke-width': 2.4, 'stroke-linecap': 'round' }),
      line(null, 320, 600, 338, 590, { stroke: '#6b5646', 'stroke-width': 2.4, 'stroke-linecap': 'round' })
    ]));
    mid.appendChild(S('g', { 'class': 'only-summer' }, [
      rect(null, 278, 600, 46, 22, { fill: '#a9753f', rx: 3 }),
      circ(null, 286, 596, 7, { fill: '#e0566b' }), circ(null, 300, 592, 8, { fill: '#f0b429' }), circ(null, 314, 596, 7, { fill: '#fbfbf8' }),
      circ(null, 293, 600, 6, { fill: '#3b8a4f' }), circ(null, 308, 600, 6, { fill: '#3b8a4f' })
    ]));

    /* 住民 */
    var walker = S('g', { 'class': 'h-res h-walker' }, UC.chr('rabbit', { x: -30, y: -57, w: 62, h: 58, fur: '#fbfbf8' }));
    mid.appendChild(walker);
    mid.appendChild(S('g', { 'class': 'h-res h-bob' }, UC.chr('alpaca', { x: 733, y: 476, w: 38, h: 44, fur: '#f3e6cf', cloth: '#3f7fae', flip: true })));

    /* 「ふんばり坂」の標識と、ながめている住民 */
    mid.appendChild(rect('h-pole', 815.5, 464, 4, 128));
    mid.appendChild(rect(null, 750, 430, 136, 36, { fill: '#14506b', stroke: '#fbfbf8', 'stroke-width': 2.4, rx: 4 }));
    mid.appendChild(S('text', { x: 818, y: 455.5, 'text-anchor': 'middle', 'font-size': 21, 'font-weight': 700, fill: '#ffffff', style: 'font-family:var(--font-body);letter-spacing:.12em', text: 'ふんばり坂' }));
    mid.appendChild(rect('h-roofsnow', 752, 425, 132, 6, { rx: 3 }));
    mid.appendChild(S('g', { 'class': 'h-res' }, UC.chr('gull', { x: 850, y: 403, w: 32, h: 24 })));
    mid.appendChild(S('g', { 'class': 'h-res h-bob b2' }, UC.chr('unko', { x: 828, y: 562, w: 66, h: 74 })));

    svg.appendChild(mid);
    host.appendChild(svg);
  }

  /* ---------- 時計・天気・太陽の位置 ---------- */
  var ORB = { morning: [330, 262], day: [680, 150], evening: [392, 300], night: [680, 150] };
  function recTime() {
    var w = UC.season() === 'winter';
    return { morning: [7, 30], day: [12, 0], evening: w ? [16, 40] : [18, 40], night: [21, 0] }[UC.tod()] || [12, 0];
  }
  function refresh() {
    var auto = UC.todMode() === 'auto', now = new Date();
    var hm = auto ? [now.getHours(), now.getMinutes()] : recTime();
    var t = UC.$('#cam-time');
    if (t) t.textContent = UC.pad2(hm[0]) + ':' + UC.pad2(hm[1]) + (auto ? '' : '（録画）');
    var w = UC.weather(), cw = UC.$('#cam-weather');
    if (cw) cw.textContent = w.label + '　' + UC.temp(w.now);
    if (clockHands) {
      var cx = clockHands.cx, cy = clockHands.cy;
      clockHands.h.setAttribute('transform', 'rotate(' + n1((hm[0] % 12 + hm[1] / 60) * 30) + ' ' + cx + ' ' + cy + ')');
      clockHands.m.setAttribute('transform', 'rotate(' + n1(hm[1] * 6) + ' ' + cx + ' ' + cy + ')');
    }
    if (orbWrap) {
      var p = ORB[UC.tod()] || ORB.day;
      orbWrap.style.transform = 'translate(' + p[0] + 'px,' + p[1] + 'px)';
    }
  }

  /* ---------- カーソルに合わせて、遠くの景色がわずかにずれる ---------- */
  function initParallax(hero) {
    if (UC.reduced || !farLayer) return;
    var queued = false, px = 0.5, py = 0.5;
    hero.addEventListener('pointermove', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      var r = hero.getBoundingClientRect();
      px = (e.clientX - r.left) / r.width; py = (e.clientY - r.top) / r.height;
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(function () {
        queued = false;
        farLayer.style.transform = 'translate(' + n1((0.5 - px) * 18) + 'px,' + n1((0.5 - py) * 7) + 'px)';
      });
    });
    hero.addEventListener('pointerleave', function () { farLayer.style.transform = ''; });
  }

  /* ---------- 横にスライドする入口 ---------- */
  function initSlider() {
    var track = UC.$('#spots-track'), dotsBox = UC.$('#spots-dots');
    if (!track) return;
    var cards = UC.$$('.spot-card', track);
    if (!cards.length) return;
    var prev = UC.$('#spots-prev'), next = UC.$('#spots-next'), pauseBtn = UC.$('#spots-pause');
    var paused = UC.reduced, holdUntil = 0, hover = false, don = false, queued = false;
    var dots = [];

    /* 点の数は、カードの数ではなく「止まる位置の数」に合わせる */
    function buildDots() {
      if (!dotsBox) return;
      var n = Math.min(cards.length, Math.ceil(maxScroll() / step() - 0.05) + 1);
      if (n === dots.length) return;
      dotsBox.textContent = '';
      dots = [];
      for (var k = 0; k < n; k++) { var d = UC.el('i'); dotsBox.appendChild(d); dots.push(d); }
    }
    function prevIndex() { return atEnd() ? Math.round(track.scrollLeft / step()) - 1 : index() - 1; }
    function step() { return cards.length > 1 ? (cards[1].offsetLeft - cards[0].offsetLeft) || 1 : track.clientWidth; }
    function maxScroll() { return Math.max(0, track.scrollWidth - track.clientWidth); }
    function atEnd() { return track.scrollLeft >= maxScroll() - 4; }
    function index() { return atEnd() && maxScroll() > 0 ? cards.length - 1 : UC.clamp(Math.round(track.scrollLeft / step()), 0, cards.length - 1); }
    function go(i) {
      var x = UC.clamp(i * step(), 0, maxScroll());
      try { track.scrollTo({ left: x, behavior: UC.reduced ? 'auto' : 'smooth' }); } catch (e) { track.scrollLeft = x; }
    }
    function mark() {
      queued = false;
      var i = atEnd() && maxScroll() > 0 ? dots.length - 1 : Math.min(dots.length - 1, index());
      dots.forEach(function (d, k) { d.classList.toggle('on', k === i); });
      /* 市長のスライドは、真顔で、いきなり出てくる */
      if (!don) {
        var m = UC.$('.spot-mayor', track);
        if (m) {
          var a = m.getBoundingClientRect(), b = track.getBoundingClientRect();
          if (a.left >= b.left - 4 && a.right <= b.right + 4 && track.scrollLeft > 8) {
            don = true;
            m.classList.add('is-don');
            UC.sound.play('pop');
          }
        }
      }
    }
    function hold(ms) { holdUntil = Date.now() + (ms || 9000); }
    function syncPause() {
      if (!pauseBtn) return;
      pauseBtn.setAttribute('aria-pressed', String(paused));
      pauseBtn.setAttribute('aria-label', paused ? 'スライドを再生する' : 'スライドを一時停止する');
    }

    track.addEventListener('scroll', function () { if (!queued) { queued = true; window.requestAnimationFrame(mark); } }, { passive: true });
    ['pointerdown', 'wheel', 'touchstart', 'focusin'].forEach(function (ev) {
      track.addEventListener(ev, function () { hold(); }, { passive: true });
    });
    track.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') hover = true; });
    track.addEventListener('pointerleave', function () { hover = false; });
    track.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      hold();
      go(e.key === 'ArrowRight' ? index() + 1 : prevIndex());
    });
    if (prev) prev.addEventListener('click', function () { hold(); go(prevIndex()); });
    if (next) next.addEventListener('click', function () { hold(); go(atEnd() ? 0 : index() + 1); });
    if (pauseBtn) pauseBtn.addEventListener('click', function () { paused = !paused; syncPause(); });
    syncPause();
    buildDots();
    mark();
    window.addEventListener('resize', function () { buildDots(); mark(); });

    setInterval(function () {
      if (paused || hover || document.hidden || Date.now() < holdUntil || UC.dialogOpen()) return;
      var r = track.getBoundingClientRect();
      if (r.bottom < 60 || r.top > window.innerHeight - 60) return;
      go(atEnd() ? 0 : index() + 1);
    }, 4600);
  }

  UC.hero = {
    init: function () {
      var host = UC.$('#hero-scene'), hero = UC.$('#home');
      if (host) {
        build(host);
        refresh();
        UC.on('tod', refresh);
        UC.on('season', refresh);
        UC.on('minute', refresh);
        if (hero) initParallax(hero);
      }
      initSlider();
    }
  };
})();
