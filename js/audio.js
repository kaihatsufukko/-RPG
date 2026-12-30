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
  if (musicSrc) {
    const src = musicSrc, g = musicGain; musicSrc = musicGain = null;
    try { const t = ac.currentTime; g.gain.setValueAtTime(1, t); g.gain.linearRampToValueAtTime(0.0001, t + (fade || 0.01)); src.stop(t + (fade || 0.01) + 0.02); } catch (e) { }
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
  // 緊張と休息：フィーバーと ボスの山場は速く、ひとやすみは ゆっくり
  if (musicName === bg) setMusicRate(rest ? 0.88 : feverT > 0 ? 1.1 : state === 'play' && boss && boss.arrived && boss.love >= boss.hp * 0.66 ? 1.06 : 1);
  setMusicCalm(!!rest || !!warp);
}
let musicCalm = false;
function setMusicCalm(on) { if (on === musicCalm) return; musicCalm = on; try { if (musicLP) musicLP.frequency.setTargetAtTime(on ? 700 : 20000, ac.currentTime, on ? 0.12 : 0.3); } catch (e) { } }
