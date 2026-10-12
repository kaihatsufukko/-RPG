'use strict';
// ============================================================
//  audio.js — Web Audio シンセ＋MMLシーケンサー（スーファミ風エコーつき）
// ============================================================

const Snd = {
  ctx: null,
  master: null, music: null, sfx: null,
  noiseBuf: null, waves: {},
  song: null, songName: null, pendingSong: null,
  bgmOn: true, seOn: true,
  timer: null,

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try { this.ctx = new AC(); } catch (e) { return; }
      this.setup();
    }
    const kick = () => {
      if (this.ctx.state === 'running' && this.pendingSong && !this.song) {
        const n = this.pendingSong; this.pendingSong = null;
        this.bgm(n);
      }
    };
    if (this.ctx.state !== 'running') this.ctx.resume().then(kick, () => { });
    else kick();
  },

  setup() {
    const c = this.ctx;
    this.master = c.createGain(); this.master.gain.value = 0.9;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    this.master.connect(comp); comp.connect(c.destination);
    this.music = c.createGain(); this.music.gain.value = this.bgmOn ? 1.0 : 0;
    this.sfx = c.createGain(); this.sfx.gain.value = this.seOn ? 1.0 : 0;
    this.music.connect(this.master); this.sfx.connect(this.master);
    // エコー（SPC700っぽいやつ）
    const dly = c.createDelay(1); dly.delayTime.value = 0.21;
    const fb = c.createGain(); fb.gain.value = 0.38;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400;
    const wet = c.createGain(); wet.gain.value = 0.32;
    this.echoIn = c.createGain();
    this.echoIn.connect(dly); dly.connect(lp); lp.connect(fb); fb.connect(dly);
    lp.connect(wet); wet.connect(this.music);
    // ノイズ
    const len = c.sampleRate;
    this.noiseBuf = c.createBuffer(1, len, c.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    // パルス波
    this.waves.p25 = this.pulseWave(0.25);
    this.waves.p12 = this.pulseWave(0.125);
    this.timer = setInterval(() => this.schedule(), 40);
    c.onstatechange = () => {
      if (c.state === 'running' && this.pendingSong && !this.song) { const n = this.pendingSong; this.pendingSong = null; this.bgm(n); }
    };
  },

  pulseWave(duty) {
    const n = 48, re = new Float32Array(n), im = new Float32Array(n);
    for (let k = 1; k < n; k++) {
      re[k] = (2 / (k * Math.PI)) * Math.sin(2 * Math.PI * k * duty);
      im[k] = (2 / (k * Math.PI)) * (1 - Math.cos(2 * Math.PI * k * duty));
    }
    return this.ctx.createPeriodicWave(re, im);
  },

  setBgmOn(v) {
    this.bgmOn = v;
    if (this.music) this.music.gain.setTargetAtTime(v ? 1.0 : 0, this.ctx.currentTime, 0.05);
  },
  setSeOn(v) {
    this.seOn = v;
    if (this.sfx) this.sfx.gain.setTargetAtTime(v ? 1.0 : 0, this.ctx.currentTime, 0.05);
  },

  // ----------------------------------------------------------
  //  楽器
  // ----------------------------------------------------------
  osc(type, f, t, dest) {
    const o = this.ctx.createOscillator();
    if (this.waves[type]) o.setPeriodicWave(this.waves[type]); else o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.connect(dest);
    return o;
  },
  env(t, dur, peak, a, d, s, r) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.setTargetAtTime(peak * s, t + a, d);
    const end = t + Math.max(dur, a + 0.01);
    g.gain.setTargetAtTime(0.0001, end, r);
    return { g, stop: end + r * 6 };
  },

  voice(inst, midi, t, dur, vol, bus, echo = true) {
    const c = this.ctx;
    const f = 440 * Math.pow(2, (midi - 69) / 12);
    const out = c.createGain(); out.gain.value = vol;
    out.connect(bus);
    if (echo && this.echoIn) out.connect(this.echoIn);
    const I = INSTRUMENTS[inst] || INSTRUMENTS.square;
    const stopAt = I(this, f, t, dur, out);
    setTimeout(() => { try { out.disconnect(); } catch (_) { /* ok */ } }, Math.max(0, (stopAt - c.currentTime) * 1000 + 200));
  },

  drum(kind, t, vol, bus) {
    const c = this.ctx;
    const out = c.createGain(); out.gain.value = vol; out.connect(bus);
    if (this.echoIn && (kind === 'snare' || kind === 'crash')) out.connect(this.echoIn);
    const noise = (dur, type, freq, q = 1) => {
      const s = c.createBufferSource(); s.buffer = this.noiseBuf;
      const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = freq; fl.Q.value = q;
      s.connect(fl);
      s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
      return fl;
    };
    if (kind === 'kick') {
      const o = c.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
      const g = c.createGain(); g.gain.setValueAtTime(1, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.25);
    } else if (kind === 'snare') {
      const n = noise(0.18, 'bandpass', 1800, 0.8);
      const g = c.createGain(); g.gain.setValueAtTime(0.8, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      n.connect(g); g.connect(out);
      const o = c.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(120, t + 0.08);
      const g2 = c.createGain(); g2.gain.setValueAtTime(0.6, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      o.connect(g2); g2.connect(out); o.start(t); o.stop(t + 0.12);
    } else if (kind === 'hat' || kind === 'ohat') {
      const len = kind === 'hat' ? 0.04 : 0.18;
      const n = noise(len, 'highpass', 7500);
      const g = c.createGain(); g.gain.setValueAtTime(0.35, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
      n.connect(g); g.connect(out);
    } else if (kind === 'tom') {
      const o = c.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(200, t); o.frequency.exponentialRampToValueAtTime(90, t + 0.2);
      const g = c.createGain(); g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.3);
    } else if (kind === 'crash') {
      const n = noise(1.2, 'highpass', 4000);
      const g = c.createGain(); g.gain.setValueAtTime(0.4, t); g.gain.exponentialRampToValueAtTime(0.001, t + 1.2);
      n.connect(g); g.connect(out);
    }
    setTimeout(() => { try { out.disconnect(); } catch (_) { /* ok */ } }, Math.max(0, (t - c.currentTime) * 1000 + 1600));
  },

  // ----------------------------------------------------------
  //  BGM
  // ----------------------------------------------------------
  bgm(name, opts = {}) {
    if (!name) { this.stopBgm(); return; }
    if (this.songName === name && this.song && !opts.restart) return;
    if (!this.ctx || this.ctx.state !== 'running') {
      if (this.song) this.stopBgm(0.1);
      this.pendingSong = name;
      this.songName = null;
      if (this.ctx) this.ctx.resume().catch(() => { });
      return;
    }
    this.stopBgm(0.15);
    const def = SONGS[name];
    if (!def) return;
    const data = compileSong(def);
    const gain = this.ctx.createGain();
    gain.gain.value = def.vol || 1;
    gain.connect(this.music);
    this.song = {
      name, data, gain,
      t0: this.ctx.currentTime + 0.08,
      spb: 60 / data.tempo,
      ptr: data.channels.map(() => 0),
      loopN: data.channels.map(() => 0),
    };
    this.songName = name;
    this.pendingSong = null;
  },

  stopBgm(fade = 0.4) {
    this.pendingSong = null;
    if (!this.song) { this.songName = null; return; }
    const s = this.song;
    this.song = null; this.songName = null;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    s.gain.gain.cancelScheduledValues(t);
    s.gain.gain.setValueAtTime(s.gain.gain.value, t);
    s.gain.gain.linearRampToValueAtTime(0, t + Math.max(0.02, fade));
    setTimeout(() => { try { s.gain.disconnect(); } catch (_) { /* ok */ } }, fade * 1000 + 600);
  },

  schedule() {
    const s = this.song;
    if (!s || !this.ctx) return;
    const now = this.ctx.currentTime, ahead = now + 0.3;
    const d = s.data;
    d.channels.forEach((ch, ci) => {
      for (let guard = 0; guard < 256; guard++) {
        const evs = ch.events;
        if (!evs.length) return;
        let idx = s.ptr[ci];
        if (idx >= evs.length) {
          if (!d.loop) return;
          // ループ
          s.loopN[ci]++;
          idx = ch.loopIdx;
          s.ptr[ci] = idx;
        }
        const e = evs[idx];
        const beatOff = s.loopN[ci] * (d.length - d.loopStart);
        const t = s.t0 + (e.t + beatOff) * s.spb;
        if (t > ahead) return;
        s.ptr[ci] = idx + 1;
        if (t < now - 0.05) continue;
        const vol = (e.v / 15) * 0.22 * (ch.vol || 1);
        if (e.drum) this.drum(e.drum, t, vol * 2.2, s.gain);
        else {
          const ms = Array.isArray(e.m) ? e.m : [e.m];
          for (const m of ms) this.voice(e.inst, m, t, e.d * s.spb * e.q, vol / Math.sqrt(ms.length), s.gain, ch.echo !== false);
        }
      }
    });
  },

  // ----------------------------------------------------------
  //  効果音
  // ----------------------------------------------------------
  se(name) {
    if (!this.ctx || !this.seOn) return;
    if (this.ctx.state !== 'running') return;
    const f = SFX[name];
    if (f) f(this, this.ctx.currentTime + 0.005);
  },

  // 効果音用の小さな部品
  tone(type, f0, f1, t, dur, vol, curve = 'exp') {
    const c = this.ctx;
    const o = this.osc(type, f0, t, c.createGain());
    o.disconnect();
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.sfx);
    if (f1 && f1 !== f0) {
      if (curve === 'exp') o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      else o.frequency.linearRampToValueAtTime(f1, t + dur);
    }
    o.start(t); o.stop(t + dur + 0.02);
  },
  nz(type, f0, f1, t, dur, vol, q = 1) {
    const c = this.ctx;
    const s = c.createBufferSource(); s.buffer = this.noiseBuf;
    const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f0, t); fl.Q.value = q;
    if (f1 && f1 !== f0) fl.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(this.sfx);
    s.start(t, Math.random() * 0.4); s.stop(t + dur + 0.02);
  },
  bell(f, t, dur, vol) {
    this.tone('sine', f, f, t, dur, vol);
    this.tone('sine', f * 2.01, f * 2.01, t, dur * 0.5, vol * 0.35);
  },
};

// ------------------------------------------------------------
//  楽器の音色（f:周波数, t:開始, dur:長さ, out:出力）→ 停止時刻を返す
// ------------------------------------------------------------
const INSTRUMENTS = {
  square(S, f, t, dur, out) {
    const lp = S.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200; lp.connect(out);
    const e = S.env(t, dur, 0.5, 0.004, 0.08, 0.7, 0.04); e.g.connect(lp);
    const o = S.osc('square', f, t, e.g); o.start(t); o.stop(e.stop);
    return e.stop;
  },
  pulse(S, f, t, dur, out) {
    const lp = S.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3600; lp.connect(out);
    const e = S.env(t, dur, 0.55, 0.004, 0.1, 0.6, 0.05); e.g.connect(lp);
    const o = S.osc('p25', f, t, e.g); o.start(t); o.stop(e.stop);
    return e.stop;
  },
  thin(S, f, t, dur, out) {
    const e = S.env(t, dur, 0.4, 0.003, 0.05, 0.5, 0.03); e.g.connect(out);
    const o = S.osc('p12', f, t, e.g); o.start(t); o.stop(e.stop);
    return e.stop;
  },
  tri(S, f, t, dur, out) {
    const e = S.env(t, dur, 0.9, 0.004, 0.15, 0.8, 0.05); e.g.connect(out);
    const o = S.osc('triangle', f, t, e.g); o.start(t); o.stop(e.stop);
    return e.stop;
  },
  bass(S, f, t, dur, out) {
    const lp = S.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.connect(out);
    const e = S.env(t, dur, 1.0, 0.004, 0.18, 0.55, 0.05); e.g.connect(lp);
    const o = S.osc('triangle', f, t, e.g); o.start(t); o.stop(e.stop);
    const e2 = S.env(t, dur, 0.25, 0.004, 0.06, 0.2, 0.04); e2.g.connect(lp);
    const o2 = S.osc('sawtooth', f, t, e2.g); o2.start(t); o2.stop(e2.stop);
    return e.stop;
  },
  strings(S, f, t, dur, out) {
    const lp = S.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1900; lp.connect(out);
    const e = S.env(t, dur, 0.32, 0.09, 0.4, 0.85, 0.22); e.g.connect(lp);
    for (const det of [-7, 7]) {
      const o = S.osc('sawtooth', f, t, e.g); o.detune.value = det; o.start(t); o.stop(e.stop);
    }
    return e.stop;
  },
  pad(S, f, t, dur, out) {
    const lp = S.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1200; lp.connect(out);
    const e = S.env(t, dur, 0.28, 0.25, 0.6, 0.9, 0.4); e.g.connect(lp);
    for (const det of [-9, 0, 9]) {
      const o = S.osc('sawtooth', f, t, e.g); o.detune.value = det; o.start(t); o.stop(e.stop);
    }
    return e.stop;
  },
  brass(S, f, t, dur, out) {
    const c = S.ctx;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2;
    lp.frequency.setValueAtTime(500, t); lp.frequency.linearRampToValueAtTime(2800, t + 0.06);
    lp.frequency.setTargetAtTime(1500, t + 0.08, 0.2);
    lp.connect(out);
    const e = S.env(t, dur, 0.5, 0.025, 0.2, 0.8, 0.07); e.g.connect(lp);
    for (const det of [-5, 5]) {
      const o = S.osc('sawtooth', f, t, e.g); o.detune.value = det; o.start(t); o.stop(e.stop);
    }
    return e.stop;
  },
  flute(S, f, t, dur, out) {
    const c = S.ctx;
    const e = S.env(t, dur, 0.6, 0.05, 0.3, 0.85, 0.12); e.g.connect(out);
    const o = S.osc('sine', f, t, e.g);
    const o2 = S.osc('triangle', f * 2, t, e.g);
    const g2 = c.createGain(); g2.gain.value = 0.15; o2.disconnect(); o2.connect(g2); g2.connect(e.g);
    if (dur > 0.3) {
      const lfo = c.createOscillator(); lfo.frequency.value = 5.2;
      const lg = c.createGain(); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.012, t + 0.4);
      lfo.connect(lg); lg.connect(o.frequency); lfo.start(t); lfo.stop(e.stop);
    }
    o.start(t); o.stop(e.stop); o2.start(t); o2.stop(e.stop);
    return e.stop;
  },
  bell(S, f, t, dur, out) {
    const c = S.ctx;
    const g = c.createGain(); g.connect(out);
    g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 1.6);
    const car = S.osc('sine', f, t, g);
    const mod = c.createOscillator(); mod.frequency.value = f * 3.5;
    const mg = c.createGain(); mg.gain.setValueAtTime(f * 2.2, t); mg.gain.exponentialRampToValueAtTime(f * 0.1, t + 0.6);
    mod.connect(mg); mg.connect(car.frequency);
    car.start(t); car.stop(t + 1.7); mod.start(t); mod.stop(t + 1.7);
    return t + 1.7;
  },
  harp(S, f, t, dur, out) {
    const lp = S.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; lp.connect(out);
    const g = S.ctx.createGain(); g.connect(lp);
    g.gain.setValueAtTime(0.7, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
    const o = S.osc('triangle', f, t, g); o.start(t); o.stop(t + 0.95);
    const o2 = S.osc('p25', f, t, S.ctx.createGain());
    const g2 = S.ctx.createGain(); g2.gain.setValueAtTime(0.12, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    o2.disconnect(); o2.connect(g2); g2.connect(lp); o2.start(t); o2.stop(t + 0.3);
    return t + 0.95;
  },
  piano(S, f, t, dur, out) {
    const g = S.ctx.createGain(); g.connect(out);
    const end = t + Math.min(1.4, dur + 0.5);
    g.gain.setValueAtTime(0.6, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.15);
    g.gain.exponentialRampToValueAtTime(0.001, end);
    const o = S.osc('triangle', f, t, g); o.start(t); o.stop(end);
    const g2 = S.ctx.createGain(); g2.gain.value = 0.2; g2.connect(g);
    const o2 = S.osc('sine', f * 2, t, g2); o2.start(t); o2.stop(end);
    return end;
  },
};

// ------------------------------------------------------------
//  MML → イベント
//  o4 l8 v12 @flute  c d e f+ g- a4. r  > <  ^4(タイ)  [ ... ]3  $(ループ位置)
//  ドラム: K=キック S=スネア X=ハット O=オープンハット T=タム C=クラッシュ
// ------------------------------------------------------------
const NOTE_PC = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const DRUMS = { K: 'kick', S: 'snare', X: 'hat', O: 'ohat', T: 'tom', C: 'crash' };

function parseMML(src, inst = 'square') {
  const evs = [];
  let i = 0, t = 0, oct = 4, len = 4, vol = 12, q = 0.9, loopAt = null, tempo = null;
  const s = src.replace(/\|/g, ' ');
  const stack = [];
  const num = () => { let n = ''; while (i < s.length && /[0-9]/.test(s[i])) n += s[i++]; return n ? parseInt(n, 10) : null; };
  const dur = () => {
    const n = num();
    let d = 4 / (n || len);
    let add = d / 2;
    while (s[i] === '.') { d += add; add /= 2; i++; }
    return d;
  };
  while (i < s.length) {
    const ch = s[i++];
    if (/\s/.test(ch)) continue;
    if (ch === 'o') { oct = num(); continue; }
    if (ch === '>') { oct++; continue; }
    if (ch === '<') { oct--; continue; }
    if (ch === 'l') { len = num(); continue; }
    if (ch === 'v') { vol = num(); continue; }
    if (ch === 'q') { q = num() / 8; continue; }
    if (ch === 't') { tempo = num(); continue; }
    if (ch === '$') { loopAt = t; continue; }
    if (ch === '@') { let n = ''; while (i < s.length && /[a-z0-9]/i.test(s[i])) n += s[i++]; inst = n; continue; }
    if (ch === '[') { stack.push({ start: evs.length, t }); continue; }
    if (ch === ']') {
      const n = num() || 2;
      const fr = stack.pop();
      const seg = evs.slice(fr.start);
      const segLen = t - fr.t;
      for (let k = 1; k < n; k++) {
        for (const e of seg) evs.push({ ...e, t: e.t + segLen * k });
      }
      t += segLen * (n - 1);
      continue;
    }
    if (ch === '^') {
      const d = dur();
      const last = evs[evs.length - 1];
      if (last) last.d += d;
      t += d;
      continue;
    }
    if (ch === 'r') { t += dur(); continue; }
    if (DRUMS[ch]) { const d = dur(); evs.push({ t, d, drum: DRUMS[ch], v: vol }); t += d; continue; }
    if (NOTE_PC[ch] != null) {
      let pc = NOTE_PC[ch];
      while (s[i] === '+' || s[i] === '#' || s[i] === '-') { pc += s[i] === '-' ? -1 : 1; i++; }
      const d = dur();
      evs.push({ t, d, m: 12 * (oct + 1) + pc, v: vol, inst, q });
      t += d;
      continue;
    }
  }
  return { events: evs, length: t, loopAt, tempo };
}

// コード名 → 構成音
function chordTones(name) {
  const m = name.match(/^([A-G])([#b]?)(.*)$/);
  let root = NOTE_PC[m[1].toLowerCase()] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  const q = m[3];
  let iv = [0, 4, 7];
  if (/^m7/.test(q)) iv = [0, 3, 7, 10];
  else if (/^maj7/.test(q)) iv = [0, 4, 7, 11];
  else if (/^m/.test(q)) iv = [0, 3, 7];
  else if (/^7/.test(q)) iv = [0, 4, 7, 10];
  else if (/^sus4/.test(q)) iv = [0, 5, 7];
  else if (/^dim/.test(q)) iv = [0, 3, 6];
  else if (/^aug/.test(q)) iv = [0, 4, 8];
  return { root: (root + 12) % 12, iv };
}
// 1小節ごとのコード列（"Dm7 G" のように空白で分割）→ [{t, d, name}]
function chordTimeline(bars, beats = 4) {
  const out = [];
  bars.forEach((b, bi) => {
    const parts = b.split(/\s+/);
    const d = beats / parts.length;
    parts.forEach((p, pi) => out.push({ t: bi * beats + pi * d, d, ...chordTones(p) }));
  });
  return out;
}

// 伴奏ジェネレーター
const GEN = {
  bass(bars, style, opt = {}) {
    const inst = opt.inst || 'bass', v = opt.v || 13, base = 12 * ((opt.oct || 2) + 1);
    const evs = [];
    for (const c of chordTimeline(bars, opt.beats)) {
      const r = base + c.root, fifth = r + 7, oct = r + 12;
      const add = (t, d, m) => evs.push({ t: c.t + t, d, m, v, inst, q: opt.q || 0.85 });
      if (style === 'half') { for (let k = 0; k < c.d; k += 2) add(k, Math.min(2, c.d - k), k % 4 === 0 ? r : fifth); }
      else if (style === 'whole') add(0, c.d, r);
      else if (style === 'walk') { const p = [r, fifth, oct, fifth]; for (let k = 0; k < c.d; k++) add(k, 1, p[k % 4]); }
      else if (style === 'eighth') { for (let k = 0; k < c.d; k += 0.5) add(k, 0.5, r); }
      else if (style === 'drive') { const p = [r, r, oct, r, r, oct, r, oct]; for (let k = 0; k < c.d * 2; k++) add(k * 0.5, 0.5, p[k % 8]); }
      else if (style === 'ostinato') { const p = [r, r, fifth, r, oct, r, fifth, r]; for (let k = 0; k < c.d * 2; k++) add(k * 0.5, 0.5, p[k % 8]); }
      else if (style === 'oompah') { for (let k = 0; k < c.d; k += 2) { add(k, 1, k % 4 === 0 ? r : fifth); } }
    }
    return evs;
  },
  arp(bars, style, opt = {}) {
    const inst = opt.inst || 'harp', v = opt.v || 9, base = 12 * ((opt.oct || 4) + 1);
    const evs = [];
    for (const c of chordTimeline(bars, opt.beats)) {
      const tones = c.iv.map(x => base + ((c.root + x) % 12) + (c.root + x >= 12 ? 0 : 0));
      // 音域をそろえる
      const ns = tones.map(m => (m - base >= 12 ? m - 12 : m)).sort((a, b) => a - b);
      const seq = style === 'updown' ? [ns[0], ns[1], ns[2], ns[0] + 12, ns[2], ns[1]] :
        style === 'up16' ? [ns[0], ns[1], ns[2], ns[0] + 12] :
          [ns[0], ns[1], ns[2], ns[1]];
      const step = style === 'up16' ? 0.25 : 0.5;
      let k = 0;
      for (let tt = 0; tt < c.d - 1e-6; tt += step, k++) evs.push({ t: c.t + tt, d: step, m: seq[k % seq.length], v: v - (k % 2), inst, q: 0.9 });
    }
    return evs;
  },
  pad(bars, opt = {}) {
    const inst = opt.inst || 'strings', v = opt.v || 8, base = 12 * ((opt.oct || 4) + 1);
    const evs = [];
    for (const c of chordTimeline(bars, opt.beats)) {
      const ns = c.iv.slice(0, 3).map(x => base + ((c.root + x) % 12)).map(m => (m - base >= 9 ? m - 12 : m));
      evs.push({ t: c.t, d: c.d, m: ns, v, inst, q: 0.97 });
    }
    return evs;
  },
  stab(bars, pattern, opt = {}) {
    // pattern: 拍の配列 [0, 1.5, ...]
    const inst = opt.inst || 'brass', v = opt.v || 9, base = 12 * ((opt.oct || 4) + 1);
    const evs = [];
    for (const c of chordTimeline(bars, opt.beats)) {
      const ns = c.iv.slice(0, 3).map(x => base + ((c.root + x) % 12)).map(m => (m - base >= 9 ? m - 12 : m));
      for (const p of pattern) if (p < c.d) evs.push({ t: c.t + p, d: opt.len || 0.4, m: ns, v, inst, q: 0.8 });
    }
    return evs;
  },
};

function compileSong(def) {
  if (def._compiled) return def._compiled;
  const chs = [];
  let length = 0, loopStart = 0, tempo = def.tempo;
  for (const c of def.channels) {
    let events, len, loopAt = null;
    if (c.mml) {
      const p = parseMML(c.mml, c.inst);
      events = p.events; len = p.length; loopAt = p.loopAt;
      if (p.tempo) tempo = p.tempo;
    } else {
      events = c.events.map(e => ({ ...e }));
      if (c.offset) events.forEach(e => { e.t += c.offset; });
      len = events.reduce((m, e) => Math.max(m, e.t + e.d), 0);
      if (c.len) len = c.len;
    }
    events.sort((a, b) => a.t - b.t);
    if (loopAt != null) loopStart = Math.max(loopStart, loopAt);
    length = Math.max(length, len);
    chs.push({ events, vol: c.vol || 1, echo: c.echo });
  }
  if (def.loopStart != null) loopStart = def.loopStart;
  if (def.length) length = def.length;
  for (const ch of chs) {
    ch.loopIdx = ch.events.findIndex(e => e.t >= loopStart - 1e-6);
    if (ch.loopIdx < 0) ch.loopIdx = ch.events.length;
  }
  def._compiled = { channels: chs, length, loopStart, tempo, loop: def.loop !== false };
  return def._compiled;
}

// 小節単位でずらすヘルパー
const shift = (evs, beats) => evs.map(e => ({ ...e, t: e.t + beats }));
const drumLoop = (mml, bars) => `[${mml}]${bars}`;

// ------------------------------------------------------------
//  曲
// ------------------------------------------------------------
const TITLE_CH = ['F', 'G', 'Em', 'Am', 'F', 'G', 'C', 'C', 'Dm', 'Em', 'F', 'G', 'Am', 'F', 'Dm7 G', 'C'];
const VILLAGE_CH = ['F', 'C', 'Dm', 'Bb', 'F', 'C', 'Bb', 'C', 'Dm', 'Am', 'Bb', 'F', 'Gm', 'C', 'F', 'F'];
const WORLD_CH = ['G', 'D', 'Em', 'C', 'G', 'D', 'C', 'D', 'Em', 'C', 'G', 'D', 'C', 'D', 'G', 'G'];
const DUNGEON_CH = ['Dm', 'Dm', 'C', 'C', 'Bb', 'Bb', 'A', 'A', 'Dm', 'Dm', 'Gm', 'Gm', 'Bb', 'C', 'A', 'A'];
const BATTLE_CH = ['Em', 'Em', 'C', 'D', 'Em', 'Em', 'C', 'D', 'Am', 'Am', 'Em', 'Em', 'C', 'D', 'B', 'B'];
const BOSS_CH = ['Cm', 'Cm', 'Ab', 'Bb', 'Cm', 'Cm', 'Ab', 'G', 'Fm', 'Fm', 'Cm', 'Cm', 'Ab', 'Bb', 'G', 'G'];
const SAD_CH = ['Am', 'F', 'C', 'G', 'Am', 'F', 'Dm', 'E', 'F', 'G', 'Em', 'Am', 'Dm', 'F', 'E', 'E'];

const SONGS = {
  title: {
    tempo: 84,
    channels: [
      { mml: 'o5 l4 v13 @flute a2 g a | b2. g | g e b a | a2. r | a >c< a g | g f g b | >c2 e d | c2. r< | f a >d c< | b g e g | a >c f e | d2. <b | >c <b a e | f a >c f | e d d. <b8 | >c1<' },
      { events: GEN.pad(TITLE_CH, { oct: 4, v: 7 }) },
      { events: GEN.arp(TITLE_CH, 'updown', { oct: 4, v: 7, inst: 'harp' }), vol: 0.8 },
      { events: GEN.bass(TITLE_CH, 'half', { oct: 2, v: 12, inst: 'tri' }) },
    ],
    length: 64,
  },
  sad: {
    tempo: 72,
    channels: [
      { mml: 'o5 l4 v12 @flute e2 a b | >c2 <a2 | g2 e g | d2. r | e2 a b | >c2 d c | <a2 f d | e2. r | f e f a | g f g b | g e b a | a2. r | f a >d c | <a2 >c <a | g+2 b2 | g+1' },
      { events: GEN.pad(SAD_CH, { oct: 4, v: 7, inst: 'strings' }) },
      { events: GEN.arp(SAD_CH, 'updown', { oct: 4, v: 6, inst: 'piano' }), vol: 0.7 },
      { events: GEN.bass(SAD_CH, 'whole', { oct: 2, v: 11, inst: 'tri' }) },
    ],
    length: 64,
  },
  dungeon: {
    tempo: 92,
    channels: [
      { mml: 'o5 l4 v11 @flute r1 | d2 e2 | f2. e | e2 g2 | e1 | d2 f2 | d2. c | c+1 | e1 | a2 >c2< | a2. g | b-2 a2 | g1 | f2 g2 | a2 g2 | e1 | c+1' },
      { events: shift(GEN.bass(DUNGEON_CH, 'ostinato', { oct: 2, v: 11, inst: 'bass' }), 4) },
      { events: shift(GEN.pad(DUNGEON_CH, { oct: 4, v: 6, inst: 'pad' }), 4) },
      { mml: 'o6 l2 v7 @bell r1 [r1 d4 r4 a4 r4]8' },
    ],
    loopStart: 4,
    length: 68,
  },
  village: {
    tempo: 104,
    channels: [
      { mml: 'o5 l4 v12 @flute c f a g | g2 e c | d f a >c< | b-2 a g | a >c< a f | g2. e | f g a b- | g2. r | a >d c <a | >c2 <a e | f b- a g | a2 f2 | g b- >d c< | b- a g e | f2 a2 | f2. r' },
      { events: GEN.arp(VILLAGE_CH, 'basic', { oct: 4, v: 7, inst: 'harp' }) },
      { events: GEN.bass(VILLAGE_CH, 'oompah', { oct: 2, v: 12, inst: 'tri' }) },
      { mml: 'v6 [r4 X8 X8 r4 X8 X8]16' },
    ],
    length: 64,
  },
  world: {
    tempo: 118,
    channels: [
      { mml: 'o5 l4 v12 @brass d. g8 g a | f+2 d2 | e. g8 b >d< | >c2< g e | d. g8 g a | b2 a f+ | g e c e | d2. r | b. a8 g b | >c2 <g2 | b. a8 g d | a2 f+2 | e g >c e | d c <b a | g2 b2 | g2. r' },
      { events: GEN.stab(WORLD_CH, [0, 1.5, 2, 3.5], { oct: 4, v: 6, inst: 'strings', len: 0.45 }) },
      { events: GEN.bass(WORLD_CH, 'walk', { oct: 2, v: 12, inst: 'bass' }) },
      { mml: 'v9 [K4 X8 X8 S4 X8 K8 K4 X8 X8 S4 X8 X8]8' },
    ],
    length: 64,
  },
  battle: {
    tempo: 152,
    channels: [
      { mml: 'o5 l4 v13 @brass r1 r1 $ e. f+8 g a | b2 a g | e. f+8 g e | f+2. r | e. f+8 g a | b >e d <b | >c <b a g | a2. r | a. b8 >c d | e2 d c | <b. a8 g a | b2. r | >c <b a g | f+ g a f+ | d+2 f+2 | b2. r' },
      { events: GEN.bass(['Em', 'B'], 'eighth', { oct: 2, v: 13 }).concat(shift(GEN.bass(BATTLE_CH, 'drive', { oct: 2, v: 13 }), 8)) },
      { events: shift(GEN.arp(BATTLE_CH, 'up16', { oct: 4, v: 6, inst: 'thin' }), 8), vol: 0.8 },
      { events: GEN.stab(['Em', 'B'], [0, 0.75, 1.5, 3], { oct: 4, v: 10, inst: 'brass', len: 0.3 }).concat(shift(GEN.stab(BATTLE_CH, [0, 1.5, 3], { oct: 4, v: 6, inst: 'strings', len: 0.35 }), 8)) },
      { mml: 'v11 K8 K8 r8 K8 r8 K8 S8 S16 S16 | K8 K8 r8 K8 S8 S8 S8 S8 $ [K8 X8 S8 X8 K8 K8 S8 X8]15 K8 S8 S8 S8 S16 S16 S16 S16 C4' },
    ],
    loopStart: 8,
    length: 72,
  },
  boss: {
    tempo: 164,
    channels: [
      { mml: 'o5 l4 v13 @brass r1 r1 $ c d e- g | f+2 g2 | a- g f e- | f2. d | c d e- g | >c2 <b- g | a-. g8 f a- | g2 b2 | a- >c f e- | d-2 c2 | <b- >c <g e- | c1 | e- f g a- | b- a- b- >d | <b2 >d2 | g2 f d<' },
      { events: GEN.bass(['Cm', 'Cm'], 'eighth', { oct: 2, v: 14 }).concat(shift(GEN.bass(BOSS_CH, 'drive', { oct: 2, v: 14 }), 8)) },
      { events: shift(GEN.arp(BOSS_CH, 'up16', { oct: 4, v: 6, inst: 'thin' }), 8), vol: 0.8 },
      { events: GEN.stab(['Cm', 'Db'], [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5], { oct: 4, v: 8, inst: 'strings', len: 0.25 }).concat(shift(GEN.pad(BOSS_CH, { oct: 4, v: 6, inst: 'strings' }), 8)) },
      { mml: 'v12 [K8 K8 S8 K8]2 C4 r4 S8 S8 S8 S8 | $ [K8 X8 S8 K8 K8 X8 S8 X16 X16]15 T8 T8 T8 T8 S8 S8 C4' },
    ],
    loopStart: 8,
    length: 72,
  },
  victory: {
    tempo: 140,
    channels: [
      { mml: 'o5 l8 v13 @brass g g g >c4 <g >c e | g2. r4 $ < l4 e g e c | f a >c <a | g f e d | c2 g2 | e g >c <b | a f a >c< | b g a b | >c2. r <' },
      { events: GEN.stab(['C', 'C'], [0, 0.5, 1, 1.5], { oct: 4, v: 9, inst: 'brass', len: 0.3 }).concat(shift(GEN.arp(['C', 'F', 'G', 'C', 'C', 'F', 'G', 'C'], 'basic', { oct: 4, v: 7, inst: 'harp' }), 8)) },
      { events: GEN.bass(['C', 'C'], 'whole', { oct: 2, v: 12 }).concat(shift(GEN.bass(['C', 'F', 'G', 'C', 'C', 'F', 'G', 'C'], 'oompah', { oct: 2, v: 12, inst: 'tri' }), 8)) },
      { mml: 'v9 S16 S16 S16 S16 S8 S8 S4 C4 | r1 $ [K4 X4 S4 X4]8' },
    ],
    loopStart: 8,
    length: 40,
  },
  gameover: {
    tempo: 66,
    loop: false,
    channels: [
      { mml: 'o5 l4 v12 @flute a2 g2 | f2 e2 | d1 | c+1' },
      { events: GEN.pad(['Am', 'F', 'Dm', 'A'], { oct: 4, v: 8 }) },
      { events: GEN.bass(['Am', 'F', 'Dm', 'A'], 'whole', { oct: 2, v: 11, inst: 'tri' }) },
    ],
    length: 16,
  },
  house: {
    tempo: 88,
    channels: [
      { mml: 'o5 l8 v11 @piano [c4 e g >c4 <g e | d4 f a >c4 <a f | e4 g b >d4 <b g | c4 e g >c2 <]2' },
      { events: GEN.bass(['C', 'Dm', 'Em', 'C', 'C', 'Dm', 'Em', 'C'], 'half', { oct: 2, v: 10, inst: 'tri' }) },
      { events: GEN.pad(['C', 'Dm', 'Em', 'C', 'C', 'Dm', 'Em', 'C'], { oct: 4, v: 5, inst: 'pad' }) },
    ],
    length: 32,
  },
  mystery: {
    tempo: 70,
    channels: [
      { mml: 'o4 l2 v9 @pad [d f e c+]4' },
      { mml: 'o6 l8 v6 @bell [a r r d r r r r r r e r r r r r]4' },
      { events: GEN.bass(['Dm', 'Dm', 'A', 'A'], 'whole', { oct: 2, v: 10, inst: 'tri' }).concat(shift(GEN.bass(['Dm', 'Dm', 'A', 'A'], 'whole', { oct: 2, v: 10, inst: 'tri' }), 16)) },
    ],
    length: 32,
  },
};

// ------------------------------------------------------------
//  効果音
// ------------------------------------------------------------
const SFX = {
  cursor(S, t) { S.tone('square', 1760, 1760, t, 0.035, 0.2); },
  ok(S, t) { S.tone('square', 1320, 1320, t, 0.04, 0.2); S.tone('square', 1980, 1980, t + 0.045, 0.06, 0.18); },
  cancel(S, t) { S.tone('square', 990, 660, t, 0.08, 0.18); },
  buzzer(S, t) { S.tone('square', 140, 120, t, 0.18, 0.18); S.tone('square', 148, 126, t, 0.18, 0.1); },
  talk(S, t) { S.tone('square', 900, 900, t, 0.02, 0.07); },
  chest(S, t) {
    S.nz('lowpass', 800, 300, t, 0.08, 0.3);
    [523, 659, 784, 1047, 1319].forEach((f, i) => S.tone('square', f, f, t + 0.08 + i * 0.06, 0.12, 0.16));
  },
  item(S, t) { [784, 988, 1175, 1568].forEach((f, i) => S.bell(f, t + i * 0.07, 0.4, 0.12)); },
  coin(S, t) { S.tone('square', 988, 988, t, 0.07, 0.12); S.tone('square', 1319, 1319, t + 0.07, 0.25, 0.12); },
  door(S, t) { S.nz('lowpass', 600, 200, t, 0.15, 0.5); S.tone('sine', 110, 70, t, 0.12, 0.3); },
  stairs(S, t) { for (let i = 0; i < 3; i++) { S.nz('lowpass', 900, 400, t + i * 0.11, 0.06, 0.35); S.tone('sine', 160 - i * 20, 100, t + i * 0.11, 0.06, 0.2); } },
  fall(S, t) { S.tone('sine', 1400, 180, t, 0.7, 0.18); S.tone('triangle', 1420, 190, t, 0.7, 0.08); },
  land(S, t) { S.nz('lowpass', 500, 100, t, 0.25, 0.6); S.tone('sine', 90, 40, t, 0.2, 0.5); },
  encounter(S, t) {
    S.nz('bandpass', 400, 6000, t, 0.5, 0.7, 2);
    for (let i = 0; i < 8; i++) S.tone('square', 300 + i * 160, 600 + i * 200, t + i * 0.035, 0.08, 0.11);
  },
  slash(S, t) { S.nz('highpass', 3000, 8000, t, 0.12, 0.45); S.tone('sawtooth', 900, 200, t, 0.1, 0.06); },
  hit(S, t) { S.nz('lowpass', 2400, 300, t, 0.14, 0.7); S.tone('sine', 180, 50, t, 0.12, 0.5); },
  crit(S, t) { SFX.hit(S, t); S.tone('square', 2200, 2200, t, 0.05, 0.12); S.tone('square', 2900, 2900, t + 0.05, 0.12, 0.1); },
  miss(S, t) { S.nz('bandpass', 2000, 800, t, 0.15, 0.25, 3); },
  enemyAtk(S, t) { S.nz('bandpass', 1200, 300, t, 0.12, 0.5, 2); S.tone('sawtooth', 300, 120, t, 0.1, 0.12); },
  cast(S, t) { for (let i = 0; i < 6; i++) S.tone('sine', 600 + i * 150, 900 + i * 220, t + i * 0.04, 0.12, 0.08); },
  fire(S, t) { S.nz('bandpass', 300, 1800, t, 0.5, 0.6, 1.5); for (let i = 0; i < 6; i++) S.nz('highpass', 3000, 3000, t + 0.05 + i * 0.06, 0.03, 0.25); },
  ice(S, t) { for (let i = 0; i < 9; i++) { const f = 2000 + Math.random() * 2500; S.bell(f, t + i * 0.04, 0.3, 0.06); } S.nz('highpass', 6000, 9000, t, 0.4, 0.15); },
  wind(S, t) { S.nz('bandpass', 400, 2400, t, 0.6, 0.6, 4); S.nz('bandpass', 2400, 600, t + 0.3, 0.5, 0.4, 4); },
  thunder(S, t) { S.nz('lowpass', 6000, 200, t, 0.6, 0.8); S.nz('highpass', 4000, 1000, t, 0.15, 0.6); },
  heal(S, t) { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => S.bell(f, t + i * 0.06, 0.6, 0.09)); },
  revive(S, t) { [392, 523, 659, 784, 1047].forEach((f, i) => S.bell(f, t + i * 0.1, 0.8, 0.1)); },
  poison(S, t) { for (let i = 0; i < 4; i++) S.tone('sine', 300 - i * 30, 120, t + i * 0.07, 0.08, 0.2); },
  die(S, t) { S.nz('lowpass', 3000, 100, t, 0.6, 0.5); S.tone('sawtooth', 400, 60, t, 0.5, 0.1); },
  pdie(S, t) { S.tone('square', 600, 100, t, 0.5, 0.12); },
  levelup(S, t) { [523, 659, 784, 1047].forEach((f, i) => S.tone('square', f, f, t + i * 0.08, 0.1, 0.1)); S.tone('square', 1319, 1319, t + 0.34, 0.4, 0.12); S.bell(2637, t + 0.34, 0.6, 0.08); },
  save(S, t) { [1047, 1319, 1568, 2093].forEach((f, i) => S.bell(f, t + i * 0.09, 0.8, 0.1)); },
  escape(S, t) { for (let i = 0; i < 5; i++) S.nz('bandpass', 1500, 1500, t + i * 0.07, 0.04, 0.3, 3); },
  slap(S, t) { S.nz('highpass', 2500, 1500, t, 0.09, 1.0); S.nz('bandpass', 1200, 600, t, 0.12, 0.8, 2); S.tone('sine', 300, 120, t, 0.06, 0.4); },
  sparkle(S, t) { [2093, 2637, 3136, 2637, 3520].forEach((f, i) => S.bell(f, t + i * 0.08, 0.5, 0.07)); },
  roar(S, t) {
    const c = S.ctx;
    const o = S.osc('sawtooth', 90, t, c.createGain()); o.disconnect();
    const lfo = c.createOscillator(); lfo.frequency.value = 22;
    const lg = c.createGain(); lg.gain.value = 30; lfo.connect(lg); lg.connect(o.frequency);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
    const g = c.createGain(); g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.5, t + 0.1); g.gain.exponentialRampToValueAtTime(0.001, t + 1.0);
    o.connect(lp); lp.connect(g); g.connect(S.sfx);
    o.frequency.linearRampToValueAtTime(60, t + 1);
    o.start(t); o.stop(t + 1.05); lfo.start(t); lfo.stop(t + 1.05);
    S.nz('lowpass', 400, 100, t, 1.0, 0.4);
  },
  quake(S, t) { S.nz('lowpass', 200, 60, t, 1.2, 0.9); },
  sand(S, t) { S.nz('bandpass', 800, 3000, t, 0.8, 0.5, 1); S.nz('highpass', 5000, 5000, t + 0.1, 0.7, 0.2); },
  defend(S, t) { S.tone('square', 600, 600, t, 0.05, 0.1); S.tone('square', 900, 900, t + 0.05, 0.08, 0.1); },
  step(S, t) { S.nz('lowpass', 600, 300, t, 0.04, 0.15); },
};
