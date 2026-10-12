'use strict';
// ============================================================
//  menu.js — メインメニュー（スーファミ風）
// ============================================================

const MENU = { partyX: 4, partyY: 4, partyW: 164, partyH: 216, blockH: 52 };

function drawMember(ctx, a, x, y, opt = {}) {
  const c = SPR.chars[a.def.sprite];
  const img = a.alive ? c.down[0] : c.dead;
  if (a.alive) ctx.drawImage(img, x, y, 32, 48);
  else ctx.drawImage(img, x - 4, y + 18, 48, 32);
  const nx = x + 38;
  Gfx.text(ctx, a.name, nx, y + 3, { color: a.def.color });
  Gfx.text(ctx, 'ＬＶ', nx + 66, y + 4, { size: 10, color: '#a8b8f0' });
  Gfx.text(ctx, String(a.lv), nx + 102, y + 3, { align: 'right' });
  Gfx.text(ctx, 'ＨＰ', nx, y + 20, { size: 10, color: '#a8b8f0' });
  const hpCol = !a.alive ? '#ff7070' : a.hp < a.mhp / 4 ? '#ffe060' : '#f4f4fc';
  Gfx.text(ctx, `${a.hp}`, nx + 56, y + 19, { align: 'right', color: hpCol });
  Gfx.text(ctx, `／${a.mhp}`, nx + 58, y + 19);
  Gfx.text(ctx, 'ＭＰ', nx, y + 34, { size: 10, color: '#a8b8f0' });
  Gfx.text(ctx, `${a.mp}`, nx + 56, y + 33, { align: 'right' });
  Gfx.text(ctx, `／${a.mmp}`, nx + 58, y + 33);
  if (!a.alive) Gfx.text(ctx, 'せんとうふのう', nx + 54, y + 21, { size: 9, color: '#ff8080' });
  else if (a.status && a.status.poison) Gfx.text(ctx, 'どく', nx + 102, y + 21, { size: 9, color: '#d890ff', align: 'right' });
}

class Backdrop extends Widget {
  draw(ctx) { ctx.fillStyle = 'rgba(0,0,10,.55)'; ctx.fillRect(0, 0, W, H); }
}
class PartyWin extends Widget {
  constructor() { super(); this.cursor = -1; this.multi = false; }
  draw(ctx) {
    Gfx.window(ctx, MENU.partyX, MENU.partyY, MENU.partyW, MENU.partyH);
    Game.party.forEach((a, i) => {
      const y = MENU.partyY + 10 + i * MENU.blockH;
      drawMember(ctx, a, MENU.partyX + 18, y);
      if (this.cursor === i || this.multi) Gfx.cursor(ctx, MENU.partyX + 16, y + 18);
    });
  }
}
// なかまを えらぶ
class PartyPick extends Widget {
  constructor(pw, opts = {}) { super(); this.pw = pw; this.i = opts.start || 0; this.opts = opts; }
  update() {
    const n = Game.party.length;
    const d = Input.menuDir();
    if (d === 'up' || d === 'down') {
      if (this.opts.all) return;
      this.i = (this.i + (d === 'down' ? 1 : -1) + n) % n; Snd.se('cursor');
    }
    this.pw.cursor = this.i; this.pw.multi = !!this.opts.all;
    if (Input.pressed.a) { Snd.se('ok'); this.done2(this.i); }
    else if (Input.pressed.b) { Snd.se('cancel'); this.done2(null); }
  }
  done2(r) { this.pw.cursor = -1; this.pw.multi = false; this.finish(r); }
}

async function openMenu() {
  const bd = new Backdrop();
  const pw = new PartyWin();
  const info = new InfoWin(172, 150, 80, 70, (ctx, x, y) => {
    Gfx.text(ctx, 'じかん', x + 8, y + 6, { size: 10, color: '#a8b8f0' });
    Gfx.text(ctx, Game.timeStr(), x + 70, y + 18, { align: 'right' });
    Gfx.text(ctx, 'Ｇ', x + 8, y + 36, { size: 10, color: '#ffe080' });
    Gfx.text(ctx, String(Game.gold), x + 70, y + 48, { align: 'right' });
  });
  const place = new InfoWin(4, 4, 0, 0, () => { });
  UI.push(bd); UI.push(pw); UI.push(info);
  const cmds = [
    { label: 'アイテム', k: 'item' },
    { label: 'とくぎ', k: 'skill' },
    { label: 'そうび', k: 'equip' },
    { label: 'ステータス', k: 'status' },
    { label: 'セーブ', k: 'save' },
    { label: 'せってい', k: 'config' },
  ];
  const cw = new ListWin({ x: 172, y: 4, w: 80, h: 104, items: cmds, rowH: 15, pad: 7, persist: true, textX: 18, idleCursor: true });
  const placeWin = new InfoWin(172, 112, 80, 34, (ctx, x, y) => {
    const nm = DB.mapNames[Field.mapId] || '';
    const parts = nm.split('　');
    if (parts.length > 1) {
      Gfx.text(ctx, parts[0].replace('の いせき', ''), x + 40, y + 5, { size: 9, align: 'center' });
      Gfx.text(ctx, parts[1], x + 40, y + 18, { size: 9, align: 'center' });
    } else Gfx.text(ctx, nm, x + 40, y + 11, { size: 9, align: 'center' });
  });
  UI.push(placeWin);
  for (;;) {
    const r = await UI.run(cw);
    if (!r) break;
    const k = r.item.k;
    if (k === 'item') await menuItems(pw);
    else if (k === 'skill') await menuSkills(pw);
    else if (k === 'equip') await menuEquip(pw);
    else if (k === 'status') await menuStatus(pw);
    else if (k === 'save') {
      const q = await ask(null, 'いまの きろくを セーブしますか？');
      if (q === 0) await doSave();
    } else if (k === 'config') await menuConfig();
  }
  cw.close();
  for (const w of [bd, pw, info, placeWin, place]) UI.remove(w);
  Field.player.sprite = Game.leader().def.sprite;
}

// ------------------------------------------------------------
//  アイテム
// ------------------------------------------------------------
function useItemOn(id, a) {
  const it = DB.items[id];
  if (it.revive) {
    if (a.alive) return false;
    a.hp = Math.max(1, Math.floor(a.mhp * it.revive)); return true;
  }
  if (!a.alive) return false;
  let used = false;
  if (it.hp && a.hp < a.mhp) { a.hp = Math.min(a.mhp, a.hp + it.hp); used = true; }
  if (it.mp && a.mp < a.mmp) { a.mp = Math.min(a.mmp, a.mp + it.mp); used = true; }
  if (it.cure && a.status[it.cure]) { a.status[it.cure] = false; used = true; }
  return used;
}

async function menuItems(pw) {
  const desc = new InfoWin(4, 4, W - 8, 24, (ctx, x, y) => {
    const it = lw.item && DB.items[lw.item.id];
    if (it) Gfx.text(ctx, it.desc || '', x + 10, y + 6, { size: 11 });
  });
  const lw = new ListWin({ x: 4, y: 32, w: W - 8, h: 188, cols: 2, rowH: 15, pad: 8, persist: true, textX: 18, size: 11 });
  const refresh = () => {
    lw.setItems(Game.itemList().map(id => {
      const it = DB.items[id];
      return {
        label: it.name, id,
        right: it.type === 'key' ? '' : Game.count(id),
        color: it.type === 'key' ? '#ffe8a0' : it.type === 'item' ? '#f4f4fc' : '#c8d0ff',
      };
    }));
  };
  refresh();
  const bg = new Backdrop();
  UI.push(bg); UI.push(desc);
  for (;;) {
    const r = await UI.run(lw);
    if (!r) break;
    const it = DB.items[r.item.id];
    if (it.type !== 'item' || !it.field) { Snd.se('buzzer'); continue; }
    // つかう相手
    UI.remove(lw); UI.remove(desc); UI.remove(bg);
    UI.push(pw);
    for (;;) {
      if (!Game.count(r.item.id)) break;
      const tw = new InfoWin(172, 4, 80, 40, (ctx, x, y) => {
        Gfx.text(ctx, it.name, x + 40, y + 7, { size: 10, align: 'center' });
        Gfx.text(ctx, `のこり ${Game.count(r.item.id)}`, x + 40, y + 22, { size: 10, align: 'center', color: '#c8d0ff' });
      });
      UI.push(tw);
      const i = await UI.run(new PartyPick(pw));
      UI.remove(tw);
      if (i == null) break;
      const a = Game.party[i];
      if (useItemOn(r.item.id, a)) { Game.addItem(r.item.id, -1); Snd.se(it.revive ? 'revive' : 'heal'); }
      else Snd.se('buzzer');
    }
    UI.push(bg); UI.push(desc); refresh(); UI.push(lw);
  }
  lw.close(); UI.remove(desc); UI.remove(bg);
}

// ------------------------------------------------------------
//  とくぎ
// ------------------------------------------------------------
async function menuSkills(pw) {
  for (;;) {
    const i = await UI.run(new PartyPick(pw));
    if (i == null) return;
    const a = Game.party[i];
    const skills = a.skills;
    if (!skills.length) { Snd.se('buzzer'); continue; }
    const bg = new Backdrop();
    const lw = new ListWin({
      x: 4, y: 58, w: W - 8, h: 162, cols: 2, rowH: 15, pad: 8, persist: true, textX: 18, size: 11,
      items: skills.map(s => ({ label: DB.skills[s].name, right: DB.skills[s].mp, s, color: DB.skills[s].field ? '#f4f4fc' : '#9aa0c0' })),
    });
    const head = new InfoWin(4, 4, W - 8, 50, (ctx, x, y) => {
      Gfx.text(ctx, a.name, x + 10, y + 7, { color: a.def.color });
      Gfx.text(ctx, `ＭＰ ${a.mp}／${a.mmp}`, x + W - 20, y + 7, { align: 'right', color: '#c8d8ff' });
      const sk = lw.item && DB.skills[lw.item.s];
      if (sk) Gfx.text(ctx, sk.desc || '', x + 10, y + 26, { size: 11 });
    });
    UI.push(bg); UI.push(head);
    for (;;) {
      const r = await UI.run(lw);
      if (!r) break;
      const sk = DB.skills[r.item.s];
      if (!sk.field) { Snd.se('buzzer'); continue; }
      UI.remove(lw); UI.remove(head); UI.remove(bg);
      for (;;) {
        if (a.mp < sk.mp || !a.alive) { Snd.se('buzzer'); break; }
        const t = await UI.run(new PartyPick(pw));
        if (t == null) break;
        const target = Game.party[t];
        if (!target.alive || target.hp >= target.mhp) { Snd.se('buzzer'); continue; }
        a.mp -= sk.mp;
        target.hp = Math.min(target.mhp, target.hp + Math.floor(sk.power + a.mag * sk.rate));
        Snd.se('heal');
      }
      UI.push(bg); UI.push(head); UI.push(lw);
    }
    lw.close(); UI.remove(head); UI.remove(bg);
  }
}

// ------------------------------------------------------------
//  そうび
// ------------------------------------------------------------
const SLOTS = [['weapon', 'ぶき'], ['armor', 'よろい'], ['acc', 'アクセ']];
const STAT_LABELS = [['atk', 'こうげき'], ['def', 'ぼうぎょ'], ['mag', 'まりょく'], ['spd', 'すばやさ'], ['hp', 'さいだいＨＰ'], ['mp', 'さいだいＭＰ']];

async function menuEquip(pw) {
  for (;;) {
    const i = await UI.run(new PartyPick(pw));
    if (i == null) return;
    const a = Game.party[i];
    let preview = null; // {slot, id}
    const bg = new Backdrop();
    const statWin = new InfoWin(132, 4, 120, 108, (ctx, x, y) => {
      Gfx.text(ctx, a.name, x + 10, y + 6, { color: a.def.color });
      STAT_LABELS.forEach(([k, lbl], j) => {
        const cur = a.stat(k);
        let nv = cur;
        if (preview) {
          const old = a.equip[preview.slot];
          a.equip[preview.slot] = preview.id;
          nv = a.stat(k);
          a.equip[preview.slot] = old;
        }
        const yy = y + 22 + j * 13;
        Gfx.text(ctx, lbl, x + 10, yy, { size: 10, color: '#a8b8f0' });
        Gfx.text(ctx, String(cur), x + 86, yy, { size: 11, align: 'right' });
        if (preview) {
          const col = nv > cur ? '#90ff90' : nv < cur ? '#ff9090' : '#f4f4fc';
          Gfx.text(ctx, '→', x + 90, yy, { size: 10, color: '#a8b8f0' });
          Gfx.text(ctx, String(nv), x + 114, yy, { size: 11, align: 'right', color: col });
        }
      });
    });
    const slotW = new ListWin({ x: 4, y: 4, w: 124, h: 108, rowH: 30, pad: 8, persist: true, textX: 18, idleCursor: true });
    const refreshSlots = () => slotW.setItems(SLOTS.map(([k, lbl]) => ({ label: lbl, k, sub: a.equip[k] ? DB.items[a.equip[k]].name : '－－－' })));
    refreshSlots();
    slotW.draw = function (ctx, active) {
      Gfx.window(ctx, this.x, this.y, this.w, this.h);
      this.items.forEach((it, j) => {
        const yy = this.y + 8 + j * 32;
        Gfx.text(ctx, it.label, this.x + 18, yy, { size: 10, color: '#a8b8f0' });
        Gfx.text(ctx, it.sub, this.x + 18, yy + 13, { size: 11 });
        if (j === this.cursor && (active || this.idleCursor)) { ctx.globalAlpha = active ? 1 : 0.6; Gfx.cursor(ctx, this.x + 16, yy + 13); ctx.globalAlpha = 1; }
      });
    };
    const descW = new InfoWin(4, 196, W - 8, 24, (ctx, x, y) => {
      const id = preview ? preview.id : (slotW.item && a.equip[slotW.item.k]);
      if (id) Gfx.text(ctx, DB.items[id].desc || '', x + 10, y + 6, { size: 11 });
    });
    UI.push(bg); UI.push(statWin); UI.push(descW);
    for (;;) {
      const r = await UI.run(slotW);
      if (!r) break;
      const slot = r.item.k;
      const cands = Game.itemList(it => it.type === slot && (!it.for || it.for.includes(a.id)));
      const lw = new ListWin({ x: 4, y: 116, w: W - 8, h: 78, cols: 2, rowH: 15, pad: 7, textX: 18, size: 11 });
      lw.setItems([{ label: 'はずす', id: null }].concat(cands.map(id => ({ label: DB.items[id].name, right: Game.count(id), id }))));
      lw.onMove = (it) => { preview = { slot, id: it.id }; };
      preview = { slot, id: lw.item.id };
      const s = await UI.run(lw);
      preview = null;
      if (!s) continue;
      const old = a.equip[slot];
      if (s.item.id === old) continue;
      if (old) Game.addItem(old, 1);
      a.equip[slot] = s.item.id;
      if (s.item.id) Game.addItem(s.item.id, -1);
      a.clamp();
      Snd.se('defend');
      refreshSlots();
    }
    slotW.close(); UI.remove(statWin); UI.remove(descW); UI.remove(bg);
  }
}

// ------------------------------------------------------------
//  ステータス（ノートのプロフィールつき）
// ------------------------------------------------------------
class StatusWin extends Widget {
  constructor(a) { super(); this.a = a; this.page = 0; }
  update() {
    const d = Input.menuDir();
    if (d === 'left' || d === 'right') { this.page ^= 1; Snd.se('cursor'); }
    if (d === 'up' || d === 'down') {
      const n = Game.party.length, i = Game.party.indexOf(this.a);
      this.a = Game.party[(i + (d === 'down' ? 1 : -1) + n) % n]; Snd.se('cursor');
    }
    if (Input.pressed.b || Input.pressed.a) { Snd.se('cancel'); this.finish(); }
  }
  draw(ctx) {
    const a = this.a;
    ctx.fillStyle = 'rgba(0,0,10,.7)'; ctx.fillRect(0, 0, W, H);
    Gfx.window(ctx, 4, 4, W - 8, H - 8);
    const c = SPR.chars[a.def.sprite];
    ctx.drawImage(c.down[0], 14, 14, 48, 72);
    Gfx.text(ctx, a.name, 74, 16, { size: 14, color: a.def.color });
    Gfx.text(ctx, `ＬＶ ${a.lv}`, 74, 36);
    Gfx.text(ctx, `ＨＰ ${a.hp}／${a.mhp}`, 74, 52);
    Gfx.text(ctx, `ＭＰ ${a.mp}／${a.mmp}`, 74, 68);
    Gfx.text(ctx, `けいけんち ${a.exp}`, 160, 36, { size: 11 });
    Gfx.text(ctx, `つぎの LVまで ${a.nextExp}`, 160, 52, { size: 11 });
    Gfx.text(ctx, this.page === 0 ? '◀ プロフィール ▶' : '◀ のうりょく ▶', W - 14, 16, { size: 9, align: 'right', color: '#a8b8f0' });
    if (this.page === 0) {
      // ノートの設定
      let y = 92;
      for (const line of a.def.profile) {
        const ls = wrapText(line, W - 36, 10);
        for (const l of ls) { Gfx.text(ctx, l, 16, y, { size: 10 }); y += 13; }
        y += 2;
      }
    } else {
      STAT_LABELS.slice(0, 4).forEach(([k, lbl], j) => {
        Gfx.text(ctx, lbl, 18, 96 + j * 16, { size: 11, color: '#a8b8f0' });
        Gfx.text(ctx, String(a.stat(k)), 110, 96 + j * 16, { align: 'right' });
      });
      SLOTS.forEach(([k, lbl], j) => {
        Gfx.text(ctx, lbl, 128, 96 + j * 16, { size: 11, color: '#a8b8f0' });
        Gfx.text(ctx, a.equip[k] ? DB.items[a.equip[k]].name : '－－－', 160, 96 + j * 16, { size: 11 });
      });
      Gfx.text(ctx, a.def.cmd === 'まほう' ? 'おぼえた まほう' : 'おぼえた わざ', 18, 166, { size: 10, color: '#a8b8f0' });
      a.skills.forEach((s, j) => Gfx.text(ctx, DB.skills[s].name, 18 + (j % 3) * 76, 180 + Math.floor(j / 3) * 14, { size: 11 }));
    }
  }
}
async function menuStatus(pw) {
  const i = await UI.run(new PartyPick(pw));
  if (i == null) return;
  await UI.run(new StatusWin(Game.party[i]));
}

// ------------------------------------------------------------
//  せってい
// ------------------------------------------------------------
async function menuConfig() {
  const s = Game.settings;
  const opts = [
    { label: 'メッセージ', vals: ['おそい', 'ふつう', 'はやい'], k: 'msgSpeed' },
    { label: 'ＢＧＭ', vals: ['オフ', 'オン'], k: 'bgm', bool: true },
    { label: 'こうかおん', vals: ['オフ', 'オン'], k: 'se', bool: true },
    { label: 'ウィンドウ', vals: ['あお', 'みどり', 'あか', 'むらさき', 'くろ'], k: 'winColor' },
  ];
  const get = o => (o.bool ? (s[o.k] ? 1 : 0) : s[o.k]);
  const set = (o, v) => { s[o.k] = o.bool ? !!v : v; Game.applySettings(); Game.saveSettings(); };
  const lw = new ListWin({ x: 16, y: 40, w: W - 32, h: 96, rowH: 18, pad: 10, textX: 22 });
  const mk = () => lw.setItems(opts.map(o => ({ label: o.label, right: '◀ ' + o.vals[get(o)] + ' ▶', o })));
  mk();
  lw.colW = W - 32 - 12 + 6;
  lw.onLR = (d) => {
    const o = lw.item.o;
    const n = o.vals.length;
    set(o, (get(o) + (d === 'right' ? 1 : -1) + n) % n);
    mk();
    Snd.se('cursor');
  };
  const help = new InfoWin(16, 140, W - 32, 22, (ctx, x, y) => Gfx.text(ctx, '←→で かえる　Ｂで もどる', x + 10, y + 5, { size: 10, color: '#c8d0ff' }));
  UI.push(help);
  for (;;) {
    const r = await UI.run(lw);
    if (!r) break;
    lw.onLR('right');
  }
  UI.remove(help);
}
