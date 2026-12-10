/* ==========================================================================
   音（すべてその場で合成。音声ファイルは使わない）
   はじめは「切」。上の「音：切」を押すか、音の出るボタンで案内から入れる。
   ========================================================================== */
(function () {
  'use strict';

  var UC = window.UC;
  var AC = window.AudioContext || window.webkitAudioContext;
  var ctx = null, master = null, noiseBuf = null;
  var on = false, offered = false;

  function ensure() {
    if (ctx) return true;
    if (!AC) return false;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      var comp = ctx.createDynamicsCompressor();
      master.connect(comp);
      comp.connect(ctx.destination);
      var len = Math.floor(ctx.sampleRate * 2);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ctx = null; }
    return !!ctx;
  }

  function env(g, t, a, d, peak) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  /* o: {t, f, f2, d, a, g, type, lp} */
  function tone(o) {
    var a = o.a || 0.006, osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, o.t);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, o.t + a + (o.glide || o.d));
    env(g, o.t, a, o.d, o.g || 0.2);
    osc.connect(g);
    if (o.lp) {
      var fl = ctx.createBiquadFilter();
      fl.type = 'lowpass'; fl.frequency.value = o.lp;
      g.connect(fl); fl.connect(master);
    } else g.connect(master);
    osc.start(o.t);
    osc.stop(o.t + a + o.d + 0.05);
  }
  /* o: {t, d, a, g, type, f, f2, q} */
  function noise(o) {
    var a = o.a || 0.005, src = ctx.createBufferSource(), g = ctx.createGain(), fl = ctx.createBiquadFilter();
    src.buffer = noiseBuf; src.loop = true;
    fl.type = o.type || 'lowpass';
    fl.frequency.setValueAtTime(o.f || 1200, o.t);
    if (o.f2) fl.frequency.exponentialRampToValueAtTime(o.f2, o.t + a + o.d);
    fl.Q.value = o.q || 0.7;
    env(g, o.t, a, o.d, o.g || 0.2);
    src.connect(fl); fl.connect(g); g.connect(master);
    src.start(o.t, Math.random());
    src.stop(o.t + a + o.d + 0.05);
  }
  function bell(t, f, d, g) {
    tone({ t: t, f: f, d: d, g: g, a: 0.004 });
    tone({ t: t, f: f * 2, d: d * 0.7, g: g * 0.32, a: 0.004 });
    tone({ t: t, f: f * 3.01, d: d * 0.4, g: g * 0.12, a: 0.004 });
  }

  /* 夕方のチャイム（このサイトのために作った短い旋律） */
  var CHIME = [
    [587.33, 1], [493.88, 1], [440, 1], [392, 2],
    [440, 1], [493.88, 1], [587.33, 1], [493.88, 2],
    [659.25, 1], [587.33, 1], [493.88, 1], [440, 2],
    [392, 1], [440, 1], [392, 3]
  ];
  var CHIME_BEAT = 0.44;
  var chimeLen = CHIME.reduce(function (s, n) { return s + n[1]; }, 0) * CHIME_BEAT + 1.2;

  var PAD = { U: 880, D: 587.33, L: 659.25, R: 739.99, B: 440, A: 987.77 };

  var FX = {
    tick: function (t) { tone({ t: t, f: 1500, d: 0.03, g: 0.05, type: 'square' }); },
    type: function (t) { tone({ t: t, f: 1100 + Math.random() * 300, d: 0.02, g: 0.025, type: 'square' }); },
    pop: function (t) { tone({ t: t, f: 420, f2: 900, d: 0.09, g: 0.16 }); },
    hop: function (t) { tone({ t: t, f: 520, f2: 1040, d: 0.11, g: 0.11, type: 'triangle' }); },
    ok: function (t) {
      tone({ t: t, f: 659.25, d: 0.12, g: 0.14, type: 'triangle' });
      tone({ t: t + 0.11, f: 987.77, d: 0.22, g: 0.14, type: 'triangle' });
    },
    deny: function (t) {
      tone({ t: t, f: 150, d: 0.16, g: 0.16, type: 'square', lp: 900 });
      tone({ t: t + 0.17, f: 120, d: 0.24, g: 0.16, type: 'square', lp: 900 });
    },
    ding: function (t) { bell(t, 1318.5, 0.9, 0.16); },
    stamp: function (t) {
      tone({ t: t, f: 170, f2: 55, d: 0.16, g: 0.4 });
      noise({ t: t, d: 0.06, g: 0.2, f: 2400 });
    },
    fanfare: function (t) {
      [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
        tone({ t: t + i * 0.12, f: f, d: 0.3, g: 0.15, type: 'triangle' });
      });
      tone({ t: t + 0.5, f: 1318.5, d: 0.8, g: 0.14, type: 'triangle' });
      tone({ t: t + 0.5, f: 783.99, d: 0.8, g: 0.1, type: 'triangle' });
    },
    chime: function (t) {
      var at = t;
      CHIME.forEach(function (n) { bell(at, n[0], 1.5, 0.15); at += n[1] * CHIME_BEAT; });
    },
    horn: function (t) {
      [[98, 0.2], [98.8, 0.14], [147, 0.12]].forEach(function (v) {
        var osc = ctx.createOscillator(), g = ctx.createGain(), fl = ctx.createBiquadFilter();
        osc.type = 'sawtooth'; osc.frequency.value = v[0];
        fl.type = 'lowpass'; fl.frequency.value = 520;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(v[1], t + 0.14);
        g.gain.setValueAtTime(v[1], t + 1.25);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.75);
        osc.connect(fl); fl.connect(g); g.connect(master);
        osc.start(t); osc.stop(t + 1.85);
      });
    },
    gull: function (t) {
      tone({ t: t, f: 1500, f2: 900, d: 0.16, g: 0.07, type: 'sawtooth', lp: 2600 });
      tone({ t: t + 0.2, f: 1400, f2: 820, d: 0.2, g: 0.07, type: 'sawtooth', lp: 2600 });
    },
    splash: function (t) { noise({ t: t, d: 0.3, g: 0.2, type: 'bandpass', f: 1800, f2: 500, q: 0.9 }); },
    mofu: function (t) { noise({ t: t, d: 0.13, a: 0.03, g: 0.07, type: 'lowpass', f: 700 }); },
    alpaca: function (t) {
      tone({ t: t, f: 300, f2: 430, d: 0.2, g: 0.14, type: 'sawtooth', lp: 1400 });
      tone({ t: t + 0.2, f: 430, f2: 250, d: 0.32, g: 0.14, type: 'sawtooth', lp: 1100 });
    },
    whistle: function (t) {
      tone({ t: t, f: 2100, d: 1.1, g: 0.07, a: 0.08 });
      tone({ t: t, f: 2140, d: 1.1, g: 0.05, a: 0.08 });
      noise({ t: t, d: 1.1, a: 0.08, g: 0.03, type: 'highpass', f: 5000 });
    },
    shutter: function (t) {
      for (var i = 0; i < 9; i++) noise({ t: t + i * 0.055, d: 0.04, g: 0.1, type: 'bandpass', f: 900 + i * 160, q: 2 });
    },
    rattle: function (t) {
      for (var i = 0; i < 4; i++) noise({ t: t + i * 0.07, d: 0.035, g: 0.12, type: 'bandpass', f: 2600, q: 3 });
    },
    padkey: function (t, k) { tone({ t: t, f: PAD[k] || 660, d: 0.09, g: 0.1, type: 'square', lp: 3000 }); },
    padin: function (t) {
      [392, 523.25, 659.25, 783.99].forEach(function (f, i) { tone({ t: t + i * 0.07, f: f, d: 0.1, g: 0.09, type: 'square', lp: 3000 }); });
    },
    rumble: function (t, d) {
      d = d || 1.2;
      noise({ t: t, d: d, a: 0.15, g: 0.5, type: 'lowpass', f: 110 });
      tone({ t: t, f: 46, d: d, a: 0.1, g: 0.3 });
    },
    fall: function (t) {
      tone({ t: t, f: 1500, f2: 160, d: 2.3, a: 0.05, g: 0.12, type: 'triangle' });
      noise({ t: t, d: 2.3, a: 0.4, g: 0.06, type: 'bandpass', f: 600, f2: 2400, q: 0.6 });
    },
    thud: function (t) {
      tone({ t: t, f: 110, f2: 38, d: 0.4, g: 0.55 });
      noise({ t: t, d: 0.22, g: 0.3, f: 500 });
    },
    psy: function (t) {
      tone({ t: t, f: 300, f2: 900, d: 1.2, a: 0.3, g: 0.06 });
      tone({ t: t, f: 453, f2: 1350, d: 1.2, a: 0.3, g: 0.04 });
    }
  };

  function play(name, arg) {
    if (!on || !FX[name]) return;
    /* 音は、来庁者が一度でも画面を操作してからにする（自動で動く部品からは、鳴らしはじめない） */
    if (!ctx && navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    if (!ensure()) return;
    try {
      if (ctx.state === 'suspended') ctx.resume();
      FX[name](ctx.currentTime + 0.015, arg);
    } catch (e) { /* 音が出せなくても、動作は続ける */ }
  }

  /* 鳴らしつづける音（焼き鳥の焼ける音）。止める関数を返す */
  function loop(name) {
    if (!on || name !== 'sizzle' || !ensure()) return function () {};
    try {
      if (ctx.state === 'suspended') ctx.resume();
      var t = ctx.currentTime, src = ctx.createBufferSource(), g = ctx.createGain(), fl = ctx.createBiquadFilter();
      var lfo = ctx.createOscillator(), lg = ctx.createGain();
      src.buffer = noiseBuf; src.loop = true;
      fl.type = 'bandpass'; fl.frequency.value = 5200; fl.Q.value = 0.6;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.06, t + 0.2);
      lfo.frequency.value = 9; lg.gain.value = 0.025;
      lfo.connect(lg); lg.connect(g.gain);
      src.connect(fl); fl.connect(g); g.connect(master);
      src.start(t, Math.random()); lfo.start(t);
      var stopped = false;
      return function () {
        if (stopped) return;
        stopped = true;
        try {
          var e = ctx.currentTime;
          g.gain.cancelScheduledValues(e);
          g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), e);
          g.gain.exponentialRampToValueAtTime(0.0001, e + 0.18);
          src.stop(e + 0.25); lfo.stop(e + 0.25);
        } catch (err) { /* すでに止まっている */ }
      };
    } catch (e) { return function () {}; }
  }

  function syncButton() {
    var b = UC.$('#sound-toggle');
    if (!b) return;
    b.textContent = on ? '音：入' : '音：切';
    b.setAttribute('aria-pressed', String(on));
  }
  function set(v, silent) {
    on = !!v;
    UC.store.set('sound', on);
    if (on) {
      if (!ensure()) {
        on = false;
        UC.toast('この環境では、音を出せないようです。');
      } else if (!silent) {
        play('ding');
      }
    }
    syncButton();
  }

  UC.sound = {
    init: function () {
      on = UC.store.get('sound', false) === true && !!AC;
      syncButton();
      var b = UC.$('#sound-toggle');
      if (b) {
        b.addEventListener('click', function () {
          set(!on);
          UC.toast(on ? '音を入れました。' : '音を切りました。');
        });
      }
      document.addEventListener('visibilitychange', function () {
        if (!ctx) return;
        try { if (document.hidden) ctx.suspend(); else if (on) ctx.resume(); } catch (e) { /* 何もしない */ }
      });
    },
    isOn: function () { return on; },
    set: set,
    play: play,
    loop: loop,
    chimeLength: chimeLen,
    /* 音が主役のボタンが、音「切」のまま押されたときの案内（1回だけ） */
    offer: function (then) {
      if (on || offered || !AC) return;
      offered = true;
      UC.toast('音は「切」になっています。', {
        action: { label: '音を入れる', fn: function () { set(true, true); if (then) then(); } }
      });
    }
  };
})();
