'use strict';
// ───────────── サウンド（audio/*.mp3 は ElevenLabs で生成。無くても合成音で動く） ─────────────
const MUSIC_VOL = 0.36;
let ac = null, master = null, musicG = null, musicLP = null, sfxG = null, voiceG = null, soundOn = true;
const SND = {};
// いつも使う音。ステージごとの曲やボイスは、そのステージを遊ぶ時に読む
const COMMON_SND = [
  'jingle',
  'title', 'melt1', 'melt2', 'melt3', 'march', 'clear', 'boss_in', 'boss_melt', 'bark',
  'v_nice', 'v_sugoi', 'v_saikou', 'v_yabai', 'v_fever', 'v_jackpot', 'v_hyaku', 'v_sen', 'v_perfect', 'v_muteki', 'v_kuro', 'v_again',
  'boss_half', 'boss_atk', 'g1_melt', 'g2_melt', 'g3_melt', 'g4_melt',
  's_coin', 's_sparkle', 's_pop', 's_gate', 's_bad', 's_melt', 's_fever', 's_whoosh', 's_boom', 's_cheer', 's_puppies', 's_stamp', 's_jackpot', 's_kyun',
];
const COMMON_SND_SET = new Set(COMMON_SND);
const decoder = (() => { try { return new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100); } catch (e) { return null; } })();
const useFetch = location.protocol !== 'file:' && decoder && window.fetch;
function needSnd(list) {
  for (const n of list) {
    if (SND[n]) continue;
    const s = SND[n] = { buf: null, el: null, last: -9, done: false }, url = 'audio/' + n + '.mp3';
    const viaElement = () => { if (SND[n] !== s) return; try { const a = new Audio(url); a.preload = 'auto'; s.el = a; } catch (e) { } s.done = true; };
    if (useFetch) {
      fetch(url).then(r => r.ok ? r.arrayBuffer() : Promise.reject())
        .then(b => new Promise((res, rej) => decoder.decodeAudioData(b, res, rej)))
        .then(d => { if (SND[n] === s) { s.buf = d; s.done = true; } }).catch(viaElement);
    } else viaElement();
  }
}
function sndProgress(list) { let d = 0; for (const n of list) { const s = SND[n]; if (s && s.done) d++; } return list.length ? d / list.length : 1; }
// ほかのステージの曲は大きいので手放す
function releaseSnd(keep) {
  for (const n in SND) {
    if (COMMON_SND_SET.has(n) || keep.has(n)) continue;
    if (musicName === n) stopMusic(0);
    delete SND[n];
  }
}
needSnd(COMMON_SND);

function initAudio() {
  if (ac) { if (ac.state === 'suspended' && !paused) ac.resume(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = soundOn ? 1 : 0;
    try {                             // 音が重なっても割れないようにリミッターを通す
      const comp = ac.createDynamicsCompressor();
      comp.threshold.value = -12; comp.knee.value = 12; comp.ratio.value = 8; comp.attack.value = 0.003; comp.release.value = 0.2;
      master.connect(comp); comp.connect(ac.destination);
    } catch (e) { master.connect(ac.destination); }
    musicG = ac.createGain(); musicG.gain.value = MUSIC_VOL;
    try { musicLP = ac.createBiquadFilter(); musicLP.type = 'lowpass'; musicLP.frequency.value = 20000; musicG.connect(musicLP); musicLP.connect(master); } catch (e) { musicLP = null; musicG.connect(master); }   // ひとやすみの時は こもった やさしい音にする
    sfxG = ac.createGain(); sfxG.gain.value = 0.85; sfxG.connect(master);
    voiceG = ac.createGain(); voiceG.gain.value = 1.05; voiceG.connect(master);
  } catch (e) { ac = null; }
}
function toggleSound() {
  soundOn = !soundOn;
  if (master) master.gain.value = soundOn ? 1 : 0;
  if (musicEl) musicEl.volume = soundOn ? 0.4 : 0;
}
function audioPause(p) {
  try {
    if (ac) { if (p) ac.suspend(); else ac.resume(); }
    if (musicEl) { if (p) musicEl.pause(); else musicEl.play().catch(() => { }); }
  } catch (e) { }
}

// 1音鳴らす。鳴らせたら長さ(秒)、鳴らせなければ 0
function playSnd(n, dest, vol, rate) {
  const s = SND[n]; if (!s) return 0;
  vol = vol == null ? 1 : vol; rate = rate || 1;
  try {
    if (ac && s.buf) {
      const src = ac.createBufferSource(), g = ac.createGain();
      src.buffer = s.buf; src.playbackRate.value = rate; g.gain.value = vol;
      src.connect(g); g.connect(dest); src.start();
      return s.buf.duration / rate;
    }
    const a = s.el; if (!a || a.error || a.readyState < 2) return 0;
    const b = a.cloneNode(); b.volume = Math.min(1, vol); b.playbackRate = rate; b.play().catch(() => { });
    return (isFinite(a.duration) ? a.duration : 1.5) / rate;
  } catch (e) { return 0; }
}
// 効果音。gap はその音の最短間隔(秒)
function sfx(n, vol, rate, gap) {
  if (!soundOn) return false;
  const s = SND[n]; if (!s) return false;
  const now = performance.now() / 1000;
  if (gap && now - s.last < gap) return false;
  if (!playSnd(n, sfxG, vol, rate)) return false;
  s.last = now; return true;
}
// ボイス。同時に2つ喋らないように、優先度の高いものだけ割り込める
let voiceEnd = 0, voicePrio = 0;
function voice(n, prio, vol) {
  if (!soundOn) return false;
  const now = performance.now() / 1000; prio = prio || 1;
  if (now < voiceEnd && prio <= voicePrio) return false;
  const d = playSnd(n, voiceG, vol, 1); if (!d) return false;
  voiceEnd = now + d * 0.92; voicePrio = prio;
  if (ac && musicG) {                 // 喋っている間は BGM を少し下げる
    const t = ac.currentTime;
    try { musicG.gain.cancelScheduledValues(t); musicG.gain.setTargetAtTime(MUSIC_VOL * 0.45, t, 0.04); musicG.gain.setTargetAtTime(MUSIC_VOL, t + d, 0.25); } catch (e) { }
  }
  return true;
}

// ───────────── フィーバー・こいぬパワーの曲（オリジナル。ファイルではなく その場で 合成して 12秒の ループにする） ─────────────
// 160 BPM・8小節。イ長調の A E F#m D / A E D E に、はねる 8分音符の メロディ
const FV_MEL = [73, 76, 81, 76, 83, 81, 76, 73, 71, 76, 80, 76, 81, 80, 76, 71, 69, 73, 78, 73, 80, 78, 73, 69, 74, 78, 81, 83, 81, 78, 76, 74, 73, 76, 81, 85, 83, 81, 76, 81, 80, 83, 88, 83, 81, 80, 78, 76, 78, 81, 86, 81, 78, 81, 86, 88, 88, 0, 86, 83, 80, 83, 88, 0];
const FV_BASS = [45, 40, 42, 38, 45, 40, 38, 40], FV_CHORD = [[57, 61, 64], [56, 59, 64], [57, 61, 66], [57, 62, 66], [57, 61, 64], [56, 59, 64], [57, 62, 66], [56, 59, 64]];
let fvReady = false, fvBuf = null, fvLv = 1;
function renderFever() {
  if (fvReady) return; fvReady = true;
  try {
    const rate = 44100, b = 60 / 160, len = 32 * b, o = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, Math.round(len * rate), rate), out = o.createGain(); out.gain.value = 0.62;
    try { const k = o.createDynamicsCompressor(); k.threshold.value = -26; k.knee.value = 14; k.ratio.value = 5; k.attack.value = 0.004; k.release.value = 0.12; out.connect(k); k.connect(o.destination); } catch (e) { out.connect(o.destination); }
    const hz = m => 440 * Math.pow(2, (m - 69) / 12), nz = o.createBuffer(1, Math.round(rate / 4), rate), nd = nz.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const note = (m, t, d, type, v, lp) => { const q = o.createOscillator(), g = o.createGain(); q.type = type; q.frequency.value = hz(m); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t + d); let n = q; if (lp) { const f = o.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; q.connect(f); n = f; } n.connect(g); g.connect(out); q.start(t); q.stop(Math.min(len, t + d + 0.02)); };
    const hit = (t, d, v, hp) => { const q = o.createBufferSource(), f = o.createBiquadFilter(), g = o.createGain(); q.buffer = nz; f.type = 'highpass'; f.frequency.value = hp; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + d); q.connect(f); f.connect(g); g.connect(out); q.start(t); q.stop(Math.min(len, t + d + 0.01)); };
    const kick = t => { const q = o.createOscillator(), g = o.createGain(); q.frequency.setValueAtTime(150, t); q.frequency.exponentialRampToValueAtTime(48, t + 0.11); g.gain.setValueAtTime(0.75, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.17); q.connect(g); g.connect(out); q.start(t); q.stop(Math.min(len, t + 0.19)); };
    FV_MEL.forEach((m, i) => { if (m) { note(m, i * b / 2, b * 0.62, 'square', 0.13, 4200); note(m + 12, i * b / 2, b * 0.34, 'triangle', 0.1); } });
    for (let k = 0; k < 8; k++) for (let j = 0; j < 8; j++) {
      const t = (k * 4 + j / 2) * b; note(FV_BASS[k] + (j & 1 ? 12 : 0), t, b * 0.44, 'sawtooth', 0.2, 900); if (j & 1) for (const m of FV_CHORD[k]) note(m + 12, t, b * 0.3, 'triangle', 0.075);
      hit(t + b / 4, 0.035, 0.07, 8000); hit(t, 0.05, j & 1 ? 0.13 : 0.05, 7000); if (!(j & 1)) kick(t); if (j === 2 || j === 6) hit(t, 0.13, 0.26, 1500);
    }
    // ステージの曲より 小さくならないように、できあがった曲の 大きさを はかって そろえる
    o.oncomplete = e => { const d = e.renderedBuffer.getChannelData(0); let pk = 0.01, s = 0; for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > pk) pk = v; s += v * v; } fvLv = Math.min(0.2 / Math.max(0.01, Math.sqrt(s / d.length)), 1.5 / pk); fvBuf = e.renderedBuffer; }; const p = o.startRendering(); if (p && p.catch) p.catch(() => { });
  } catch (e) { }
}
let fvSrc = null, fvGain = null;
function feverMusic(on, rate) {                                       // はじまったら ステージの曲を 消して、これだけを 流す
  if (!ac) return;
  try {
    const t = ac.currentTime;
    if (on && !fvSrc) {
      if (!fvBuf || !musicGain) return;
      fvSrc = ac.createBufferSource(); fvGain = ac.createGain(); fvSrc.buffer = fvBuf; fvSrc.loop = true; fvSrc.connect(fvGain); fvGain.connect(musicG); fvGain.gain.setValueAtTime(0.0001, t); fvGain.gain.linearRampToValueAtTime(fvLv, t + 0.06); fvSrc.start();
      musicGain.gain.cancelScheduledValues(t); musicGain.gain.setTargetAtTime(0, t, 0.04);
    } else if (!on && fvSrc) {
      fvGain.gain.cancelScheduledValues(t); fvGain.gain.setTargetAtTime(0, t, 0.12); fvSrc.stop(t + 0.7); fvSrc = fvGain = null;
      if (musicGain) { musicGain.gain.cancelScheduledValues(t); musicGain.gain.setTargetAtTime(1, t + 0.1, 0.25); }
    }
    if (fvSrc && rate) fvSrc.playbackRate.setTargetAtTime(rate, t, 0.08);
  } catch (e) { fvSrc = fvGain = null; }
}

// ───────────── BGM ─────────────
let musicSrc = null, musicGain = null, musicEl = null, musicName = '';
function startMusic(n) {
  if (musicName === n) return true;
  const s = SND[n]; if (!s) return false;
  if (ac && s.buf) {
    stopMusic(0.2);
    const src = ac.createBufferSource(), g = ac.createGain();
    src.buffer = s.buf; src.loop = true; src.connect(g); g.connect(musicG); src.start();
    musicSrc = src; musicGain = g; musicName = n; musicRate = 1; return true;
  }
  if (s.el && s.el.readyState >= 2 && !s.el.error) {
    stopMusic(0);
    const a = s.el; a.loop = true; a.volume = soundOn ? 0.4 : 0; musicRate = 1;
    try { a.currentTime = 0; } catch (e) { }
    a.play().catch(() => { }); musicEl = a; musicName = n; return true;
  }
  return false;
}
function stopMusic(fade) {
  if (fvSrc) { try { fvSrc.stop(); } catch (e) { } fvSrc = fvGain = null; }
  if (musicSrc) {
    const src = musicSrc, g = musicGain; musicSrc = musicGain = null;
    try { const t = ac.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(Math.max(0.0001, Math.min(1, g.gain.value)), t); g.gain.linearRampToValueAtTime(0.0001, t + (fade || 0.01)); src.stop(t + (fade || 0.01) + 0.02); } catch (e) { }
  }
  if (musicEl) { try { musicEl.pause(); } catch (e) { } musicEl = null; }
  musicName = '';
}
let musicRate = 1;
function setMusicRate(r) {
  if (r === musicRate) return;
  musicRate = r;
  try {
    if (musicSrc) musicSrc.playbackRate.setTargetAtTime(r, ac.currentTime, 0.25);
    if (musicEl) musicEl.playbackRate = r;
  } catch (e) { }
}

// ───────────── 合成音（効果音の重ねがけ・ファイルが無い時の代役） ─────────────
function tone(f, dur, type, vol, slide, delay) {
  if (!ac || !soundOn) return;
  const t = ac.currentTime + (delay || 0), o = ac.createOscillator(), g = ac.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(sfxG); o.start(t); o.stop(t + dur + 0.02);
}
let lastPew = 0;
const SYN = {
  pew() { if (!ac || ac.currentTime - lastPew < 0.085) return; lastPew = ac.currentTime; tone(rnd(900, 1300), 0.07, 'sine', 0.03, 1700); },
  good() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 'triangle', 0.1, 0, i * 0.055)); },
  bad() { tone(260, 0.25, 'sawtooth', 0.06, 120); tone(200, 0.3, 'triangle', 0.07, 90, 0.05); },
  melt() { tone(880, 0.12, 'sine', 0.09, 1320); tone(1320, 0.2, 'sine', 0.08, 1760, 0.09); },
  bark() { tone(620, 0.07, 'square', 0.05, 380); tone(700, 0.09, 'square', 0.05, 400, 0.11); },
  item() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.14, 'square', 0.045, 0, i * 0.05)); },
  pop(i) { tone(500 + i * 55, 0.06, 'triangle', 0.055, 0, i * 0.028); },
  tick(p) { tone(1200 + (p || 0) * 40, 0.035, 'square', 0.02); },
  combo(n) { const f = 520 * Math.pow(2, Math.min(n, 24) / 12); tone(f, 0.11, 'square', 0.05); tone(f * 1.5, 0.16, 'triangle', 0.05, 0, 0.05); },
  perfect() { [1319, 1976, 2637, 3951].forEach((f, i) => { tone(f, 0.34 - i * 0.03, 'triangle', 0.12, 0, i * 0.045); tone(f * 1.005, 0.4, 'sine', 0.05, 0, i * 0.045); }); tone(330, 0.3, 'sawtooth', 0.05, 1320); },      // ぴったりの時だけの とくべつな音
  coin() { tone(1568, 0.05, 'square', 0.03); tone(2093, 0.09, 'square', 0.03, 0, 0.04); },
  star(i) { tone(660 + i * 220, 0.3, 'triangle', 0.12); tone(1320 + i * 440, 0.4, 'sine', 0.08, 0, 0.04); },
  fanfare() { [523, 523, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, i === 7 ? 0.6 : 0.16, 'triangle', 0.11, 0, i * 0.13)); },
};
// ファイルの BGM が使えない時の簡易メロディ
const MEL = [72, 0, 76, 0, 79, 76, 72, 0, 74, 0, 77, 0, 81, 77, 74, 0, 72, 0, 76, 79, 84, 0, 79, 0, 77, 76, 74, 0, 72, 0, 67, 0];
const BAS = [48, 55, 48, 55, 50, 57, 50, 57, 48, 55, 52, 55, 53, 55, 48, 43];
const mf = m => 440 * Math.pow(2, (m - 69) / 12);
let nextNote = 0, synStep = 0;
function synthBgm(fast) {
  const sp = fast ? 0.105 : 0.125;
  if (nextNote < ac.currentTime) nextNote = ac.currentTime + 0.05;
  while (nextNote < ac.currentTime + 0.15) {
    const d = nextNote - ac.currentTime, m = MEL[synStep % 32];
    if (m) tone(mf(m), sp * 1.6, 'triangle', 0.04, 0, d);
    if (synStep % 2 === 0) tone(mf(BAS[(synStep / 2) % 16]), sp * 1.8, 'sine', 0.055, 0, d);
    nextNote += sp; synStep++;
  }
}
// 毎フレーム呼ぶ：場面に合った曲を流す
function musicTick() {
  if (!ac || paused) return;
  const bg = ST.bgm, want = (state === 'play' || state === 'finale') ? bg : state === 'clear' ? 'jingle' : '';
  if (!want) { if (musicName) stopMusic(0.3); return; }
  if (musicName !== want && !startMusic(want)) {
    if (musicName) stopMusic(0.3);
    if (want === bg) synthBgm(feverT > 0);
  }
  // 緊張と休息：フィーバーと こいぬパワーの間は べつの曲。ボスの山場は速く、ひとやすみと おさんぽは ゆっくり やさしく
  const hot = state === 'play' && mighty() && !rest, left = Math.max(feverT, inv);
  if (musicName === bg) { feverMusic(hot && !!musicSrc, left < 3 ? 1.12 : 1); setMusicRate(rest ? 0.88 : hot && !fvSrc ? 1.1 : calmOn && state === 'play' ? 0.94 : state === 'play' && boss && boss.arrived && boss.love >= boss.hp * 0.66 ? 1.06 : 1); }
  setMusicCalm(rest || warp ? 700 : calmOn && state === 'play' && !hot ? 2200 : 20000);
}
let musicCalm = 20000;
function setMusicCalm(f) { if (f === musicCalm) return; const on = f < musicCalm; musicCalm = f; try { if (musicLP) musicLP.frequency.setTargetAtTime(f, ac.currentTime, on ? 0.12 : 0.3); } catch (e) { } }
