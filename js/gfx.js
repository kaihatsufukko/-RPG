'use strict';
// ============================================================
//  gfx.js — 描画まわり（低解像度レイヤー＋高解像度UIレイヤー）
// ============================================================

const FONT = '"DotGothic16", "Hiragino Kaku Gothic ProN", "Noto Sans JP", "Yu Gothic", monospace';

const Gfx = {
  lo: null, lctx: null,      // 256x224 ドット絵レイヤー
  screen: null, sctx: null,  // 表示用（UIはここに高解像度で描く）
  k: 1,
  mosaicCv: null, mosaicCtx: null,
  winColor: 0,

  init() {
    this.lo = this.canvas(W, H);
    this.lctx = this.lo.getContext('2d');
    this.lctx.imageSmoothingEnabled = false;
    this.mosaicCv = this.canvas(W, H);
    this.mosaicCtx = this.mosaicCv.getContext('2d');
    this.screen = document.getElementById('screen');
    this.sctx = this.screen.getContext('2d');
    this.resize();
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 200));
  },

  canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  },

  resize() {
    const dpr = window.devicePixelRatio || 1;
    const touch = document.body.classList.contains('touch');
    const landscape = window.innerWidth > window.innerHeight;
    let availW = window.innerWidth - 24;
    let availH = window.innerHeight - 24;
    if (touch && !landscape) availH = window.innerHeight - 190;
    else if (touch && landscape) availW = window.innerWidth - 2 * 190;
    else availH = window.innerHeight - 56;
    availW = Math.max(160, availW); availH = Math.max(140, availH);
    const fit = Math.min(availW / W, availH / H);
    let cssW, cssH, pxW, pxH;
    if (dpr >= 2 || fit < 1) {
      cssW = Math.floor(W * fit); cssH = Math.floor(H * fit);
      pxW = Math.round(cssW * dpr); pxH = Math.round(cssH * dpr);
    } else {
      const k = Math.max(1, Math.floor(fit * dpr));
      pxW = W * k; pxH = H * k;
      cssW = pxW / dpr; cssH = pxH / dpr;
    }
    this.screen.width = pxW; this.screen.height = pxH;
    this.screen.style.width = cssW + 'px';
    this.screen.style.height = cssH + 'px';
    this.k = pxW / W;
    this.sctx.imageSmoothingEnabled = false;
  },

  render() {
    const L = this.lctx, S = this.sctx, k = this.k;
    L.setTransform(1, 0, 0, 1, 0, 0);
    L.fillStyle = '#000';
    L.fillRect(0, 0, W, H);
    const sc = Engine.scene;
    if (sc && sc.drawLow) sc.drawLow(L);

    S.setTransform(1, 0, 0, 1, 0, 0);
    S.imageSmoothingEnabled = false;
    S.fillStyle = '#000';
    S.fillRect(0, 0, this.screen.width, this.screen.height);
    let src = this.lo;
    if (Fx.mosaic > 1) {
      const m = Fx.mosaic | 0;
      const mw = Math.ceil(W / m), mh = Math.ceil(H / m);
      const M = this.mosaicCtx;
      M.imageSmoothingEnabled = false;
      M.clearRect(0, 0, W, H);
      M.drawImage(this.lo, 0, 0, W, H, 0, 0, mw, mh);
      S.drawImage(this.mosaicCv, 0, 0, mw, mh, Fx.sx * k, Fx.sy * k, mw * m * k, mh * m * k);
    } else {
      S.drawImage(src, 0, 0, W, H, Math.round(Fx.sx * k), Math.round(Fx.sy * k), W * k, H * k);
    }
    S.setTransform(k, 0, 0, k, 0, 0);
    S.imageSmoothingEnabled = false;
    if (sc && sc.drawHigh) sc.drawHigh(S);
    UI.draw(S);
    if (Fx.flashA > 0) {
      S.globalAlpha = Fx.flashA;
      S.fillStyle = Fx.flashColor;
      S.fillRect(0, 0, W, H);
      S.globalAlpha = 1;
    }
    if (Fx.fade > 0) {
      S.globalAlpha = Fx.fade;
      S.fillStyle = Fx.fadeColor;
      S.fillRect(0, 0, W, H);
      S.globalAlpha = 1;
    }
    if (UI.topDraw) UI.topDraw(S);
  },

  // ----------------------------------------------------------
  //  ドット絵の生成
  // ----------------------------------------------------------
  // rows: 文字列の配列, pal: {文字: '#rrggbb'}  '.'と' 'は透明
  sprite(rows, pal) {
    const h = rows.length, w = Math.max(...rows.map(r => r.length));
    const c = this.canvas(w, h), x = c.getContext('2d');
    const img = x.createImageData(w, h);
    for (let j = 0; j < h; j++) {
      const r = rows[j];
      for (let i = 0; i < r.length; i++) {
        const ch = r[i];
        if (ch === '.' || ch === ' ') continue;
        const col = pal[ch];
        if (!col) continue;
        const [R, G, B, A] = this.rgba(col);
        const o = (j * w + i) * 4;
        img.data[o] = R; img.data[o + 1] = G; img.data[o + 2] = B; img.data[o + 3] = A;
      }
    }
    x.putImageData(img, 0, 0);
    return c;
  },

  _rgbaCache: {},
  rgba(col) {
    let v = this._rgbaCache[col];
    if (v) return v;
    let s = col.replace('#', '');
    if (s.length === 3) s = s.split('').map(c => c + c).join('');
    const n = parseInt(s.slice(0, 6), 16);
    v = [(n >> 16) & 255, (n >> 8) & 255, n & 255, s.length === 8 ? parseInt(s.slice(6), 16) : 255];
    this._rgbaCache[col] = v;
    return v;
  },

  // ふちどり（透明ピクセルのうち、となりに色があるところを塗る）
  outline(src, color = '#141020', diag = false) {
    const w = src.width, h = src.height;
    const c = this.canvas(w, h), x = c.getContext('2d');
    x.drawImage(src, 0, 0);
    const img = x.getImageData(0, 0, w, h), d = img.data;
    const a = (i, j) => (i < 0 || j < 0 || i >= w || j >= h) ? 0 : d[(j * w + i) * 4 + 3];
    const [R, G, B] = this.rgba(color);
    const out = new Uint8ClampedArray(d);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      if (a(i, j) > 0) continue;
      let n = a(i - 1, j) || a(i + 1, j) || a(i, j - 1) || a(i, j + 1);
      if (!n && diag) n = a(i - 1, j - 1) || a(i + 1, j - 1) || a(i - 1, j + 1) || a(i + 1, j + 1);
      if (n) {
        const o = (j * w + i) * 4;
        out[o] = R; out[o + 1] = G; out[o + 2] = B; out[o + 3] = 255;
      }
    }
    img.data.set(out);
    x.putImageData(img, 0, 0);
    return c;
  },

  flipH(src) {
    const c = this.canvas(src.width, src.height), x = c.getContext('2d');
    x.translate(src.width, 0); x.scale(-1, 1);
    x.drawImage(src, 0, 0);
    return c;
  },

  // 90度回転（たおれたポーズ用）
  rotate(src, dir = -1) {
    const c = this.canvas(src.height, src.width), x = c.getContext('2d');
    x.translate(c.width / 2, c.height / 2);
    x.rotate(dir * Math.PI / 2);
    x.drawImage(src, -src.width / 2, -src.height / 2);
    return c;
  },

  // 単色シルエット（白フラッシュなど）
  silhouette(src, color) {
    const c = this.canvas(src.width, src.height), x = c.getContext('2d');
    x.drawImage(src, 0, 0);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = color;
    x.fillRect(0, 0, c.width, c.height);
    return c;
  },

  // 色味をかえる（パレット置換）
  recolor(src, map) {
    const c = this.canvas(src.width, src.height), x = c.getContext('2d');
    x.drawImage(src, 0, 0);
    const img = x.getImageData(0, 0, c.width, c.height), d = img.data;
    const m = {};
    for (const k in map) {
      const [r, g, b] = this.rgba(k);
      m[(r << 16) | (g << 8) | b] = this.rgba(map[k]);
    }
    for (let i = 0; i < d.length; i += 4) {
      const key = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
      const t = m[key];
      if (t && d[i + 3]) { d[i] = t[0]; d[i + 1] = t[1]; d[i + 2] = t[2]; }
    }
    x.putImageData(img, 0, 0);
    return c;
  },

  // グレースケール＋暗く（せきか・戦闘不能など）
  gray(src, dark = 0.6) {
    const c = this.canvas(src.width, src.height), x = c.getContext('2d');
    x.drawImage(src, 0, 0);
    const img = x.getImageData(0, 0, c.width, c.height), d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = (d[i] * 0.3 + d[i + 1] * 0.55 + d[i + 2] * 0.15) * dark;
      d[i] = v; d[i + 1] = v; d[i + 2] = v * 1.1;
    }
    x.putImageData(img, 0, 0);
    return c;
  },

  // ----------------------------------------------------------
  //  文字（UIレイヤー用・論理座標）
  // ----------------------------------------------------------
  font(ctx, size) { ctx.font = `${size}px ${FONT}`; },

  text(ctx, str, x, y, opt = {}) {
    const size = opt.size || 12;
    this.font(ctx, size);
    ctx.textBaseline = 'top';
    ctx.textAlign = opt.align || 'left';
    if (opt.shadow !== false) {
      ctx.fillStyle = opt.shadowColor || 'rgba(8,8,24,.85)';
      ctx.fillText(str, x + 0.8, y + 0.8);
    }
    ctx.fillStyle = opt.color || '#f4f4fc';
    ctx.fillText(str, x, y);
    ctx.textAlign = 'left';
  },

  // ふちどり文字（ダメージ数字・タイトルなど）
  textOutline(ctx, str, x, y, opt = {}) {
    const size = opt.size || 12;
    this.font(ctx, size);
    ctx.textBaseline = 'top';
    ctx.textAlign = opt.align || 'left';
    ctx.lineJoin = 'round';
    ctx.lineWidth = opt.lw || 2.2;
    ctx.strokeStyle = opt.stroke || '#100818';
    ctx.strokeText(str, x, y);
    ctx.fillStyle = opt.color || '#fff';
    ctx.fillText(str, x, y);
    ctx.textAlign = 'left';
  },

  measure(ctx, str, size = 12) {
    this.font(ctx, size);
    return ctx.measureText(str).width;
  },

  // ----------------------------------------------------------
  //  ウィンドウ（スーファミ風の青グラデーション）
  // ----------------------------------------------------------
  WIN_COLORS: [
    ['#4a62d8', '#1a2a8a', '#0c1250'], // あお
    ['#3a9a6a', '#14583a', '#08301c'], // みどり
    ['#c04a5a', '#701a2c', '#3c0a16'], // あか
    ['#7a4ac8', '#3c1a7a', '#1c0a44'], // むらさき
    ['#5a5a6a', '#2a2a36', '#121218'], // くろ
  ],

  rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  },

  window(ctx, x, y, w, h, opt = {}) {
    const c = this.WIN_COLORS[opt.color != null ? opt.color : this.winColor] || this.WIN_COLORS[0];
    const alpha = opt.alpha != null ? opt.alpha : 1;
    ctx.save();
    ctx.globalAlpha = alpha * 0.55;
    ctx.fillStyle = '#000';
    this.rr(ctx, x - 0.5, y + 0.5, w + 1.5, h + 1.5, 3.5); ctx.fill();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#eceaf6';
    this.rr(ctx, x, y, w, h, 3); ctx.fill();
    ctx.fillStyle = '#8e8ca8';
    this.rr(ctx, x + 1, y + 1, w - 2, h - 2, 2.4); ctx.fill();
    const g = ctx.createLinearGradient(0, y + 2, 0, y + h - 2);
    g.addColorStop(0, c[0]); g.addColorStop(0.55, c[1]); g.addColorStop(1, c[2]);
    ctx.fillStyle = g;
    this.rr(ctx, x + 1.75, y + 1.75, w - 3.5, h - 3.5, 1.8); ctx.fill();
    ctx.restore();
  },

  // ゆびカーソル
  cursorImg: null,
  cursor(ctx, x, y) {
    if (!this.cursorImg) this.cursorImg = SPR.cursor();
    const bob = (Engine.frame >> 3) & 1;
    ctx.drawImage(this.cursorImg, Math.round(x - 14 + bob), Math.round(y));
  },

  // ゲージ
  gauge(ctx, x, y, w, h, v, max, col, back = '#20203a') {
    ctx.fillStyle = '#0a0a14';
    ctx.fillRect(x - 0.5, y - 0.5, w + 1, h + 1);
    ctx.fillStyle = back;
    ctx.fillRect(x, y, w, h);
    const f = max > 0 ? clamp(v / max, 0, 1) : 0;
    ctx.fillStyle = col;
    ctx.fillRect(x, y, w * f, h);
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    ctx.fillRect(x, y, w * f, h * 0.35);
  },
};
