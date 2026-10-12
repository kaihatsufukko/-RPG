'use strict';
// ============================================================
//  main.js — きどう
// ============================================================

async function loadFonts() {
  if (!document.fonts || !document.fonts.load) return;
  const chars = (typeof CHARSET === 'string' ? CHARSET : '') + 'あいうえおアイウエオ０１２３４５６７８９ＡＢＣ';
  const chunks = [];
  for (let i = 0; i < chars.length; i += 120) chunks.push(chars.slice(i, i + 120));
  const all = Promise.all(chunks.map(c => document.fonts.load(`16px "DotGothic16"`, c).catch(() => null)));
  await Promise.race([all, new Promise(r => setTimeout(r, 4000))]);
}

async function boot() {
  Gfx.init();
  Input.init();
  SPR.init();
  Game.loadSettings();
  Store.init();
  await loadFonts();
  const bootEl = document.getElementById('boot');
  if (bootEl) bootEl.remove();
  Gfx.resize();
  const hot = window.claude && window.claude.hot;
  if (hot && typeof hot.snapshot === 'function') {
    try { hot.snapshot(() => ({ save: Game.running && Engine.scene === Field && !Field.busy ? Game.makeSave() : null })); } catch (e) { /* ignore */ }
  }
  const start = (data) => {
    if (data && data.save) {
      Game.applySave(data.save);
      setScene(Field);
      Field.load(data.save.mapId, data.save.x, data.save.y, data.save.dir);
    } else setScene(Title);
    startLoop();
  };
  if (hot && typeof hot.ready === 'function') {
    try { hot.ready(start); } catch (e) { start({}); }
  } else start((hot && hot.data) || {});
}

// テスト用：任意の場所から はじめる
function debugWarp(mapId, x, y, dir = 'down', setup) {
  UI.clear();
  Snd.unlock();
  if (!Game.running) Game.newGame();
  if (setup) setup();
  setScene(Field);
  Field.busy = false;
  Field.load(mapId, x, y, dir);
  Fx.fade = 0; Fx.mosaic = 0;
}

window.addEventListener('load', () => {
  boot().catch(e => {
    console.error(e);
    const el = document.getElementById('boot');
    if (el) el.textContent = 'エラー: ' + e.message;
  });
});
