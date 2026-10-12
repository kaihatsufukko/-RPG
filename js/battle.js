'use strict';
// ============================================================
//  battle.js — サイドビューATBバトル
// ============================================================

const BW = { y: 148, h: 74 };

class Battler {
  constructor(o) { Object.assign(this, o); this.atb = 0; this.st = {}; this.flashT = 0; this.offX = 0; this.offY = 0; this.hurtT = 0; this.dissolve = 0; this.pose = null; }
  get alive() { return this.hp > 0; }
}

class ActorB extends Battler {
  constructor(actor, i, n) {
    super({ actor, isActor: true, name: actor.name });
    const ys = n === 1 ? [74] : n === 2 ? [56, 92] : n === 3 ? [44, 72, 100] : [36, 60, 84, 108];
    this.hx = 196 + i * 8; this.hy = ys[i];
    this.atb = 0.3 + Math.random() * 0.45;
  }
  get hp() { return this.actor.hp; } set hp(v) { this.actor.hp = clamp(Math.round(v), 0, this.actor.mhp); }
  get mp() { return this.actor.mp; } set mp(v) { this.actor.mp = clamp(Math.round(v), 0, this.actor.mmp); }
  get mhp() { return this.actor.mhp; }
  get mmp() { return this.actor.mmp; }
  get atk() { return this.actor.atk; }
  get dfn() { return this.actor.dfn; }
  get mag() { return this.actor.mag; }
  get mdef() { return Math.floor((this.actor.dfn + this.actor.mag) / 3); }
  get spd() { return this.actor.spd; }
  get eva() { return 0.03; }
  get cx() { return this.hx + 8 + this.offX; }
  get cy() { return this.hy + 12 + this.offY; }
}

class EnemyB extends Battler {
  constructor(id, i) {
    const d = DB.enemies[id];
    super({ id, def: d, isActor: false, name: d.name, hp: d.hp, mhp: d.hp, mp: 99, atk: d.atk, dfn: d.def, mag: d.mag, mdef: d.mdef, spd: d.spd, eva: d.eva || 0.02 });
    this.img = SPR.enemies[d.sprite];
    this.atb = Math.random() * 0.4;
  }
  get cx() { return this.ex + this.img.width / 2 + this.offX; }
  get cy() { return this.ey + this.img.height / 2 + this.offY; }
}

// ------------------------------------------------------------
const Battle = {
  party: [], enemies: [], all: [],
  phase: 'intro', queue: [],
  pops: [], parts: [], fxList: [],
  topText: null, topT: 0,
  bgCv: null, bgKind: 'cave',
  opts: {},
  cursorTargets: null,
  activeActor: null,
  t: 0,
  raged: false,

  setup(troop, opts) {
    this.opts = opts;
    this.party = Game.party.map((a, i) => new ActorB(a, i, Game.party.length));
    this.enemies = troop.map((id, i) => new EnemyB(id, i));
    // 同名の敵に Ａ・Ｂ をつける
    const cnt = {};
    for (const e of this.enemies) cnt[e.name] = (cnt[e.name] || 0) + 1;
    const seen = {};
    for (const e of this.enemies) if (cnt[e.name] > 1) { seen[e.name] = (seen[e.name] || 0) + 1; e.name += 'ＡＢＣＤ'[seen[e.name] - 1]; }
    this.layoutEnemies();
    this.all = [...this.party, ...this.enemies];
    this.queue = []; this.pops = []; this.parts = []; this.fxList = [];
    this.topText = null; this.cursorTargets = null; this.activeActor = null;
    this.phase = 'intro'; this.t = 0; this.raged = false;
    this.bgKind = opts.bg || 'cave';
    this.bgCv = makeBattleBg(this.bgKind);
    for (const a of Game.party) a.status = {};
  },

  layoutEnemies() {
    const es = this.enemies, n = es.length;
    const area = { x: 12, w: 150, top: 18, bottom: 136 };
    if (n === 1) {
      const e = es[0];
      e.ex = Math.round(area.x + (area.w - e.img.width) / 2 + 6);
      e.ey = Math.round(Math.min(area.bottom - e.img.height, 96 - e.img.height / 2));
      if (e.def.boss) e.ey = Math.max(4, area.bottom - e.img.height - 4);
    } else {
      const slots = n === 2 ? [[0.32, 0.38], [0.7, 0.72]] : [[0.25, 0.3], [0.72, 0.42], [0.36, 0.8]];
      es.forEach((e, i) => {
        const [sx, sy] = slots[i] || [0.5, 0.5];
        e.ex = Math.round(area.x + sx * area.w - e.img.width / 2);
        e.ey = Math.round(area.top + sy * (area.bottom - area.top) - e.img.height / 2);
        if (e.def.fly) e.ey -= 8;
      });
    }
  },

  livingEnemies() { return this.enemies.filter(e => e.alive); },
  livingParty() { return this.party.filter(a => a.alive); },

  // ----------------------------------------------------------
  update() {
    this.t++;
    for (const b of this.all) {
      if (b.flashT > 0) b.flashT--;
      if (b.hurtT > 0) b.hurtT--;
    }
    this.pops = this.pops.filter(p => ++p.t < 70);
    this.parts = this.parts.filter(p => {
      p.t++; p.x += p.vx; p.y += p.vy; p.vx += p.ax || 0; p.vy += p.ay || 0;
      return p.t < p.life;
    });
    if (this.topT > 0 && --this.topT === 0) this.topText = null;
    if (this.phase === 'atb') {
      for (const b of this.all) {
        if (!b.alive || this.queue.includes(b)) continue;
        b.atb += (b.spd + 20) / 3000 * (b.st.slow ? 0.5 : 1);
        if (b.atb >= 1) { b.atb = 1; this.queue.push(b); }
      }
    }
  },

  waitReady() {
    return new Promise(res => {
      const check = () => {
        const b = this.queue.find(x => x.alive);
        this.queue = this.queue.filter(x => x.alive);
        if (b) { this.queue.splice(this.queue.indexOf(b), 1); this.phase = 'busy'; res(b); return true; }
        return false;
      };
      this.phase = 'atb';
      Engine.waiters.push({ until: check, r: () => { } });
    });
  },

  async main() {
    await this.intro();
    for (;;) {
      const b = await this.waitReady();
      if (b.isActor) {
        b.st.defend = false;
        if (b.st.poison) {
          const d = Math.max(2, Math.floor(b.mhp / 10));
          Snd.se('poison');
          this.tint(b, '#a050c0');
          b.hp -= d; this.pop(b, d, '#d890ff');
          await wait(30);
          if (!b.alive) { await this.koActor(b); const r = this.checkEnd(); if (r) return this.finish(r); continue; }
        }
        const act = await this.command(b);
        const r0 = await this.execute(b, act);
        if (r0 === 'escape') return this.finish('escape');
      } else {
        await this.enemyTurn(b);
      }
      b.atb = 0;
      const r = this.checkEnd();
      if (r) return this.finish(r);
    }
  },

  checkEnd() {
    if (!this.livingEnemies().length) return 'win';
    if (!this.livingParty().length) return 'lose';
    return null;
  },

  async intro() {
    // パーティが右から入ってくる
    for (const a of this.party) a.offX = 60;
    for (let i = 0; i < 20; i++) {
      for (const a of this.party) a.offX = Math.round(60 * (1 - ease((i + 1) / 20)));
      await wait(1);
    }
    for (const a of this.party) a.offX = 0;
    if (this.opts.boss) {
      Snd.se('roar'); shake(4, 24);
      this.top(`${this.enemies[0].name}が おそいかかってきた！`, 70);
      await wait(60);
    } else {
      const names = [...new Set(this.enemies.map(e => e.def.name))];
      this.top(names.length === 1 && this.enemies.length > 1 ? `${names[0]}たちが あらわれた！` : `${names.join('と ')}が あらわれた！`, 60);
      await wait(40);
    }
  },

  // ----------------------------------------------------------
  //  コマンド入力
  // ----------------------------------------------------------
  async command(b) {
    this.activeActor = b;
    Snd.se('cursor');
    // いっぽ まえへ
    for (let i = 1; i <= 6; i++) { b.offX = -i * 2; await wait(1); }
    const cmds = [
      { label: 'たたかう', k: 'attack' },
      { label: b.actor.def.cmd, k: 'skill', disabled: !b.actor.skills.length },
      { label: 'アイテム', k: 'item' },
      { label: 'ぼうぎょ', k: 'defend' },
      { label: 'にげる', k: 'escape', disabled: !!this.opts.noEscape },
    ];
    const cw = new ListWin({ x: 2, y: BW.y, w: 80, h: BW.h, items: cmds, rowH: 13, pad: 4, size: 11, cancel: false, persist: true, textX: 18 });
    cw.cursor = b.lastCmd || 0;
    let act = null;
    while (!act) {
      const r = await UI.run(cw);
      const k = r.item.k;
      b.lastCmd = r.index;
      if (k === 'attack') {
        const t = await this.pickTarget('enemy', b);
        if (t) act = { type: 'attack', targets: t };
      } else if (k === 'skill') {
        const s = await this.pickSkill(b);
        if (s) {
          const sk = DB.skills[s];
          const t = await this.pickTarget(sk.scope, b);
          if (t) act = { type: 'skill', skill: s, targets: t };
        }
      } else if (k === 'item') {
        const it = await this.pickItem(b);
        if (it) {
          const t = await this.pickTarget(DB.items[it].scope, b);
          if (t) act = { type: 'item', item: it, targets: t };
        }
      } else if (k === 'defend') act = { type: 'defend' };
      else if (k === 'escape') act = { type: 'escape' };
    }
    cw.close();
    this.activeActor = null;
    return act;
  },

  async pickSkill(b) {
    const skills = b.actor.skills;
    const lw = new ListWin({
      x: 0, y: BW.y, w: W, h: BW.h, cols: 2, rowH: 13, pad: 5, size: 11, persist: false, textX: 18,
      items: skills.map(s => ({ label: DB.skills[s].name, right: DB.skills[s].mp, s, disabled: DB.skills[s].mp > b.mp })),
    });
    const help = new InfoWin(4, 4, W - 8, 34, (ctx, x, y) => {
      const it = lw.item && DB.skills[lw.item.s];
      if (it) Gfx.text(ctx, it.desc || '', x + 10, y + 6, { size: 11 });
      Gfx.text(ctx, `ＭＰ ${b.mp}／${b.mmp}`, x + W - 20, y + 19, { size: 10, align: 'right', color: '#a8c0ff' });
    });
    UI.push(help);
    const r = await UI.run(lw);
    UI.remove(help);
    return r ? r.item.s : null;
  },

  async pickItem() {
    const ids = Game.itemList(it => it.type === 'item');
    if (!ids.length) { Snd.se('buzzer'); this.top('アイテムを もっていない', 50); return null; }
    const lw = new ListWin({
      x: 0, y: BW.y, w: W, h: BW.h, cols: 2, rowH: 13, pad: 5, size: 11, textX: 18,
      items: ids.map(id => ({ label: DB.items[id].name, right: Game.count(id), id })),
    });
    const help = new InfoWin(4, 4, W - 8, 22, (ctx, x, y) => {
      const it = lw.item && DB.items[lw.item.id];
      if (it) Gfx.text(ctx, it.desc || '', x + 10, y + 5, { size: 11 });
    });
    UI.push(help);
    const r = await UI.run(lw);
    UI.remove(help);
    return r ? r.item.id : null;
  },

  // 対象をえらぶ（scope: enemy/enemies/ally/allies/self/dead）
  pickTarget(scope, user) {
    if (scope === 'self') return Promise.resolve([user]);
    return new Promise(res => {
      const self = this;
      const side0 = (scope === 'enemy' || scope === 'enemies') ? 'enemy' : 'ally';
      const w = new Widget();
      w.side = side0;
      w.all = scope === 'enemies' || scope === 'allies';
      w.idx = 0;
      const list = () => {
        if (w.side === 'enemy') return self.livingEnemies();
        if (scope === 'dead') return self.party.filter(a => !a.alive);
        return self.party.filter(a => a.alive);
      };
      if (side0 === 'ally') { const l = list(); w.idx = Math.max(0, l.indexOf(user)); if (scope === 'dead') w.idx = 0; }
      w.update = () => {
        const l = list();
        if (!l.length) { w.finish(null); return; }
        w.idx = clamp(w.idx, 0, l.length - 1);
        const d = Input.menuDir();
        if (d === 'up' || d === 'down') {
          if (!w.all) { w.idx = (w.idx + (d === 'down' ? 1 : -1) + l.length) % l.length; Snd.se('cursor'); }
        }
        if (d === 'left' || d === 'right') {
          const ns = d === 'left' ? 'enemy' : 'ally';
          if (ns !== w.side && scope !== 'dead') { w.side = ns; w.idx = 0; Snd.se('cursor'); }
          else if (!w.all && w.side === 'enemy') {
            // 左右で敵を移動
            const sorted = [...l].sort((a, b) => a.cx - b.cx);
            const cur = l[w.idx];
            const k = sorted.indexOf(cur) + (d === 'right' ? 1 : -1);
            if (sorted[k]) { w.idx = l.indexOf(sorted[k]); Snd.se('cursor'); }
          }
        }
        self.cursorTargets = w.all ? l : [l[w.idx]];
        if (Input.pressed.a) { Snd.se('ok'); w.finish(self.cursorTargets.slice()); }
        else if (Input.pressed.b) { Snd.se('cancel'); w.finish(null); }
      };
      w.draw = () => { };
      UI.run(w).then(r => { self.cursorTargets = null; res(r); });
    });
  },

  // ----------------------------------------------------------
  //  行動の実行
  // ----------------------------------------------------------
  async execute(b, act) {
    if (act.type === 'defend') {
      b.st.defend = true;
      Snd.se('defend');
      this.top(`${b.name}は みを まもっている`, 40);
      await this.stepBack(b);
      await wait(20);
      return;
    }
    if (act.type === 'escape') {
      const ps = this.livingParty().reduce((s, a) => s + a.spd, 0) / this.livingParty().length;
      const es = this.livingEnemies().reduce((s, e) => s + e.spd, 0) / this.livingEnemies().length;
      const ok = Math.random() < clamp(0.55 + (ps - es) * 0.04, 0.25, 0.95);
      if (ok) {
        Snd.se('escape');
        this.top('うまく にげきれた！', 60);
        for (const a of this.party) a.runAway = true;
        for (let i = 0; i < 30; i++) { for (const a of this.livingParty()) a.offX += 3; await wait(1); }
        return 'escape';
      }
      Snd.se('buzzer');
      this.top('しかし まわりこまれて しまった！', 50);
      await this.stepBack(b);
      await wait(40);
      return;
    }
    // 対象がたおれていたら、かわりをさがす
    let targets = act.targets.filter(t => t.alive || act.type === 'item' && DB.items[act.item].revive);
    if (!targets.length) {
      const enemySide = act.targets[0] && !act.targets[0].isActor;
      const pool = enemySide ? this.livingEnemies() : this.livingParty();
      if (!pool.length) { await this.stepBack(b); return; }
      targets = [pick(pool)];
    }
    if (act.type === 'attack') {
      await this.physical(b, targets, DB.skills.attack, true);
    } else if (act.type === 'skill') {
      const sk = DB.skills[act.skill];
      b.mp -= sk.mp;
      this.top(sk.name, 60);
      if (sk.type === 'phys') await this.physical(b, targets, sk, true);
      else if (sk.type === 'buff') { await this.castAnim(b, '#ffd060'); b.st.kiai = true; Snd.se('defend'); this.top(`${b.name}は きあいを ためた！`, 50); await wait(30); }
      else if (sk.type === 'heal') await this.healSkill(b, targets, sk);
      else await this.magic(b, targets, sk);
    } else if (act.type === 'item') {
      const it = DB.items[act.item];
      Game.addItem(act.item, -1);
      this.top(it.name, 50);
      await this.useItem(b, targets, it);
    }
    await this.stepBack(b);
  },

  async stepBack(b) {
    if (!b.isActor) return;
    b.pose = null;
    const s = b.offX;
    for (let i = 1; i <= 6; i++) { b.offX = Math.round(s * (1 - i / 6)); await wait(1); }
    b.offX = 0;
  },

  async physical(b, targets, sk, isPlayer) {
    const t0 = targets[0];
    if (b.isActor) {
      // まえに でる
      for (let i = 1; i <= 8; i++) { b.offX = -12 - i * 2; await wait(1); }
      b.pose = 'atk';
      Snd.se('slash');
    } else {
      await this.enemyBlink(b);
      Snd.se('enemyAtk');
    }
    const hits = sk.hits || 1;
    const list = sk.scope === 'enemies' || sk.scope === 'allies' ? targets : [t0];
    for (let h = 0; h < hits; h++) {
      if (sk.fx === 'spin') await this.fx('spin', list);
      for (const t of list) {
        if (!t.alive) continue;
        if (sk.fx !== 'spin') this.fx(b.isActor ? (sk.fx === 'heavy' ? 'heavy' : 'slash') : sk.fx, [t]);
        await wait(sk.fx === 'spin' ? 2 : 8);
        const hit = Math.random() < (sk.hit || 0.97) - (t.eva || 0);
        if (!hit) { Snd.se('miss'); this.pop(t, 'Miss', '#e0e0ff'); continue; }
        let mult = sk.mult || 1;
        if (b.st.kiai) { mult *= 2; }
        let d = (b.atk - t.dfn / 2) * mult;
        const crit = b.isActor && Math.random() < 0.07;
        if (crit) d = b.atk * mult * 1.6;
        d *= 0.875 + Math.random() * 0.15;
        if (t.st.defend) d /= 2;
        d = Math.max(1, Math.floor(d));
        Snd.se(crit ? 'crit' : 'hit');
        if (crit) flash('#fff', 0.5);
        if (sk.fx === 'heavy') shake(3, 10);
        this.damage(t, d);
        if (sk.drain && b.alive) { b.hp = Math.min(b.mhp, b.hp + Math.floor(d / 2)); }
        if (sk.poison && t.alive && t.isActor && Math.random() < sk.poison) {
          t.st.poison = true; Snd.se('poison'); this.top(`${t.name}は どくを うけた！`, 50);
        }
      }
      await wait(hits > 1 ? 10 : 16);
    }
    b.st.kiai = false;
    await wait(10);
    await this.afterHits(list);
  },

  async magic(b, targets, sk) {
    if (b.isActor) { b.pose = 'cast'; await this.castAnim(b, ELEM_COL[sk.elem] || '#fff'); }
    else { await this.enemyBlink(b); }
    const list = sk.scope === 'enemies' || sk.scope === 'allies' ? targets : [targets[0]];
    await this.fx(sk.fx, list);
    for (const t of list) {
      if (!t.alive) continue;
      let d = (sk.power + b.mag * sk.rate) - t.mdef / 2;
      d *= 0.9 + Math.random() * 0.15;
      let weak = false;
      if (!t.isActor && t.def.weak && t.def.weak.includes(sk.elem)) { d *= 2; weak = true; }
      if (t.st.defend) d /= 2;
      d = Math.max(1, Math.floor(d));
      this.damage(t, d);
      if (weak) this.pop(t, 'じゃくてん！', '#ffe060', -14);
      if (sk.poison && t.alive && t.isActor && Math.random() < sk.poison) { t.st.poison = true; this.top(`${t.name}は どくを うけた！`, 50); }
    }
    Snd.se('hit');
    await wait(24);
    await this.afterHits(list);
  },

  async healSkill(b, targets, sk) {
    b.pose = 'cast';
    await this.castAnim(b, '#a0ffb0');
    await this.fx('heal', targets);
    Snd.se('heal');
    for (const t of targets) {
      if (!t.alive) continue;
      const v = Math.floor((sk.power + b.mag * sk.rate) * (0.95 + Math.random() * 0.1));
      this.heal(t, v);
    }
    await wait(30);
  },

  async useItem(b, targets, it) {
    for (let i = 1; i <= 6; i++) { b.offX = -12 - i; await wait(1); }
    await this.fx('heal', targets);
    for (const t of targets) {
      if (it.revive) {
        if (!t.alive) { t.hp = Math.max(1, Math.floor(t.mhp * it.revive)); Snd.se('revive'); this.pop(t, Math.floor(t.mhp * it.revive), '#80ff98'); t.atb = 0; }
        continue;
      }
      if (!t.alive) continue;
      if (it.hp) { const v = Math.min(it.hp, t.mhp - t.hp); t.hp += it.hp; this.pop(t, v, '#80ff98'); }
      if (it.mp) { const v = Math.min(it.mp, t.mmp - t.mp); t.mp += it.mp; this.pop(t, v, '#80c8ff'); }
      if (it.cure) { t.st[it.cure] = false; this.pop(t, 'どく かいふく', '#e0d0ff'); }
    }
    Snd.se('heal');
    await wait(30);
  },

  async castAnim(b, col) {
    Snd.se('cast');
    for (let i = 0; i < 26; i++) {
      if (i % 2 === 0) {
        const a = Math.random() * Math.PI * 2, r = 14 + Math.random() * 6;
        this.parts.push({ x: b.cx + Math.cos(a) * r, y: b.cy + Math.sin(a) * r, vx: -Math.cos(a) * 0.7, vy: -Math.sin(a) * 0.7, life: 18, t: 0, col, size: 2 });
      }
      await wait(1);
    }
  },

  async enemyBlink(e) {
    for (let i = 0; i < 2; i++) { e.flashT = 5; await wait(9); }
  },

  damage(t, d) {
    t.hp -= d;
    this.pop(t, d, '#ffffff');
    t.hurtT = 12;
    if (!t.isActor) t.flashT = 4;
  },

  heal(t, v) {
    const real = Math.min(v, t.mhp - t.hp);
    t.hp += v;
    this.pop(t, real, '#80ff98');
  },

  async afterHits(list) {
    for (const t of list) {
      if (t.alive) continue;
      if (t.isActor) await this.koActor(t);
      else if (!t.dying) this.killEnemy(t);
    }
    if (list.some(t => !t.isActor && !t.alive)) await wait(26);
  },

  killEnemy(e) {
    e.dying = true;
    Snd.se('die');
    const f = () => { e.dissolve += 1 / 28; return e.dissolve < 1; };
    addTicker(f);
  },
  async koActor(a) {
    a.st = {};
    a.atb = 0;
    Snd.se('pdie');
    this.top(`${a.name}は たおれた！`, 50);
    await wait(20);
  },

  // ----------------------------------------------------------
  //  まものの こうどう
  // ----------------------------------------------------------
  async enemyTurn(e) {
    const d = e.def;
    if (d.rage && !this.raged && e.hp < e.mhp / 2) {
      this.raged = true;
      Snd.se('roar'); shake(4, 24); flash('#ff2020', 0.4);
      this.top(`${d.name}の いかりが ばくはつした！`, 70);
      await wait(60);
      e.spd += 3;
    }
    const acts = (this.raged && d.rage) ? d.rage : d.acts;
    const sid = weightedPick(acts);
    const sk = DB.skills[sid];
    const party = this.livingParty();
    if (!party.length) return;
    let targets;
    if (sk.scope === 'enemies') targets = party;
    else if (sk.scope === 'self') targets = [e];
    else {
      // ひくい HP の キャラを すこし ねらいやすい
      targets = [weightedPick(party.map(a => [a, 1 + (a.hp < a.mhp / 3 ? 0.5 : 0)]))];
    }
    if (sid !== 'attack') this.top(sk.name, 60);
    if (sk.type === 'phys') await this.physical(e, targets, sk, false);
    else if (sk.type === 'magic') await this.magic(e, targets, sk);
    else { await this.enemyBlink(e); await wait(20); }
  },

  // ----------------------------------------------------------
  //  しょうり・はいぼく
  // ----------------------------------------------------------
  async finish(r) {
    this.phase = 'end';
    if (r === 'win') {
      await wait(20);
      Snd.bgm('victory');
      for (const a of this.livingParty()) a.pose = 'win';
      const exp = this.enemies.reduce((s, e) => s + e.def.exp, 0);
      const gold = this.enemies.reduce((s, e) => s + e.def.gold, 0);
      const drops = [];
      for (const e of this.enemies) for (const [id, p] of (e.def.drops || [])) if (Math.random() < p) drops.push(id);
      Game.gold += gold;
      for (const id of drops) Game.addItem(id, 1);
      await say(null, `${this.enemies.length === 1 ? this.enemies[0].def.name + 'を' : 'まものたちを'} やっつけた！\nけいけんち ${exp} ポイントを かくとく！\n${gold}Ｇ を てにいれた！`, { pos: 'top' });
      for (const id of drops) { Snd.se('item'); await say(null, `${DB.items[id].name} を てにいれた！`, { pos: 'top' }); }
      for (const a of this.livingParty()) {
        const ups = a.actor.gainExp(exp);
        for (const u of ups) {
          Snd.se('levelup');
          await say(null, `${a.name}は レベル ${u.lv} に あがった！`, { pos: 'top' });
          for (const s of u.learned) { Snd.se('item'); await say(null, `${a.name}は ${DB.skills[s].name} を おぼえた！`, { pos: 'top' }); }
        }
      }
      return 'win';
    }
    if (r === 'lose') {
      Snd.stopBgm(1);
      await wait(30);
      await say(null, 'ルーシたちは ぜんめつ してしまった……。', { pos: 'top' });
      return 'lose';
    }
    return r;
  },

  // ----------------------------------------------------------
  //  表示
  // ----------------------------------------------------------
  top(text, t = 60) { this.topText = text; this.topT = t; },
  pop(t, v, col, dy = 0) {
    this.pops.push({ x: t.cx, y: t.cy - 6 + dy, text: String(v), col, t: 0 });
  },
  tint(b, col) { b.tintCol = col; b.tintT = 20; },

  drawLow(ctx) {
    ctx.drawImage(this.bgCv, 0, 0);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 148, W, H - 148);
    // まもの
    for (const e of this.enemies) {
      if (!e.alive && e.dissolve >= 1) continue;
      let img = e.img;
      const x = e.ex + e.offX + (e.hurtT > 0 ? ((e.hurtT >> 1) & 1 ? 2 : -2) : 0), y = e.ey + e.offY;
      if (e.dying) {
        // FF風に、むらさきに なって きえる
        const k = e.dissolve;
        ctx.globalAlpha = 1 - k;
        ctx.drawImage(img, x, y);
        ctx.globalAlpha = (1 - k) * 0.8;
        ctx.drawImage(Gfx.silhouette(img, '#a040c0'), x, y);
        ctx.globalAlpha = 1;
        // 下から けずれる
        continue;
      }
      if (e.def.fly) {
        const bob = Math.round(Math.sin((this.t + e.ex) / 10) * 2);
        ctx.drawImage(e.flashT > 0 ? SPR.whiteOf(img) : img, x, y + bob);
      } else ctx.drawImage(e.flashT > 0 ? SPR.whiteOf(img) : img, x, y);
    }
    // なかま
    for (const a of this.party) {
      const c = SPR.chars[a.actor.def.sprite];
      let img;
      const low = a.alive && a.hp < a.mhp / 4;
      if (!a.alive) img = c.dead;
      else if (a.runAway) img = c.right[(Math.floor(this.t / 4) % 2) + 1];
      else if (a.pose === 'atk') img = c.atk;
      else if (a.pose === 'cast') img = c.cast;
      else if (a.pose === 'win') img = (this.t >> 4) & 1 ? c.cast : c.down[0];
      else if (this.activeActor === a || (a.offX < -1 && !a.pose)) img = c.left[(Math.floor(this.t / 6) % 2) + 1];
      else if (low || a.st.poison && (this.t >> 5) & 1) img = c.kneel;
      else img = c.left[0];
      let x = a.hx + a.offX + (a.hurtT > 0 ? 3 : 0), y = a.hy + a.offY;
      if (!a.alive) { y += 12; x -= 2; ctx.globalAlpha = 0.85; }
      ctx.fillStyle = 'rgba(0,0,0,.28)';
      ctx.beginPath(); ctx.ellipse(a.hx + a.offX + 8, a.hy + 23, 7, 2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.drawImage(a.hurtT > 8 ? SPR.whiteOf(img) : img, x, y);
      ctx.globalAlpha = 1;
      if (a.pose === 'atk') {
        const w = SPR.objs[a.actor.def.weapon];
        if (w) ctx.drawImage(w, x - 13, y + 1);
      }
      if (a.st.poison && a.alive) {
        ctx.fillStyle = '#b060e0';
        if ((this.t >> 3) & 1) ctx.fillRect(x + 12, y - 2, 2, 2); else ctx.fillRect(x + 3, y, 2, 2);
      }
    }
    // パーティクル
    for (const p of this.parts) {
      ctx.globalAlpha = p.fade === false ? 1 : clamp(1 - p.t / p.life, 0, 1) * (p.alpha || 1);
      ctx.fillStyle = p.col;
      const s = p.size || 2;
      ctx.fillRect(Math.round(p.x - s / 2), Math.round(p.y - s / 2), s, s);
    }
    ctx.globalAlpha = 1;
    for (const f of this.fxList) f.draw(ctx);
  },

  drawHigh(ctx) {
    // 下のウィンドウ
    Gfx.window(ctx, 2, BW.y, 88, BW.h);
    const names = [];
    for (const e of this.enemies) if (e.alive && !names.includes(e.name)) names.push(e.name);
    names.slice(0, 4).forEach((n, i) => Gfx.text(ctx, n, 10, BW.y + 7 + i * 15, { size: 11 }));
    Gfx.window(ctx, 92, BW.y, 162, BW.h);
    Gfx.text(ctx, 'ＨＰ', 160, BW.y + 4, { size: 9, color: '#a8b8f0' });
    Gfx.text(ctx, 'ＭＰ', 205, BW.y + 4, { size: 9, color: '#a8b8f0' });
    this.party.forEach((a, i) => {
      const y = BW.y + 16 + i * 14;
      const col = !a.alive ? '#ff7070' : (this.activeActor === a ? '#ffe878' : '#f4f4fc');
      Gfx.text(ctx, a.name, 100, y, { size: 11, color: col });
      const hpCol = !a.alive ? '#ff7070' : a.hp < a.mhp / 4 ? '#ffe060' : '#f4f4fc';
      Gfx.text(ctx, `${a.hp}`, 176, y, { size: 11, align: 'right', color: hpCol });
      Gfx.text(ctx, `/${a.mhp}`, 178, y + 1, { size: 9, color: '#b8c0e0' });
      Gfx.text(ctx, `${a.mp}`, 218, y, { size: 11, align: 'right', color: '#c8d8ff' });
      Gfx.gauge(ctx, 224, y + 4, 24, 4, a.atb, 1, a.atb >= 1 ? '#ffe060' : '#60a0ff');
    });
    // ダメージ数字
    for (const p of this.pops) {
      const t = p.t;
      let dy = 0;
      if (t < 8) dy = -t * 1.5; else if (t < 14) dy = -12 + (t - 8) * 2; else if (t < 18) dy = -(18 - t) * 0.8; else dy = 0;
      if (t > 55) ctx.globalAlpha = (70 - t) / 15;
      Gfx.textOutline(ctx, p.text, p.x, p.y + dy, { size: p.text.length > 4 ? 10 : 13, color: p.col, align: 'center', lw: 2.6 });
      ctx.globalAlpha = 1;
    }
    // 上のメッセージ
    if (this.topText) {
      const w = Math.min(W - 12, Gfx.measure(ctx, this.topText, 11) + 26);
      Gfx.window(ctx, (W - w) / 2, 6, w, 22);
      Gfx.text(ctx, this.topText, W / 2, 11, { size: 11, align: 'center' });
    }
    // ターゲットカーソル
    if (this.cursorTargets) {
      for (const t of this.cursorTargets) {
        const x = t.isActor ? t.hx + t.offX - 4 : t.ex + t.offX - 2;
        Gfx.cursor(ctx, x, t.cy - 4);
      }
    }
  },

  // ----------------------------------------------------------
  //  エフェクト
  // ----------------------------------------------------------
  async fx(kind, targets) {
    const P2 = (o) => this.parts.push(Object.assign({ t: 0, vx: 0, vy: 0, life: 20, size: 2 }, o));
    const n = 26;
    if (kind === 'slash' || kind === 'claw' || kind === 'bite' || kind === 'heavy' || kind === 'wrap') {
      const t = targets[0];
      const col = kind === 'claw' || kind === 'bite' ? '#ffe0e0' : '#ffffff';
      const lines = kind === 'heavy' ? 1 : kind === 'claw' ? 3 : 2;
      const f = {
        t: 0, draw: (ctx) => {
          const k = f.t / 8;
          ctx.strokeStyle = col; ctx.lineWidth = kind === 'heavy' ? 3 : 1.5;
          for (let i = 0; i < lines; i++) {
            const o = (i - (lines - 1) / 2) * 6;
            ctx.beginPath();
            const sx = t.cx - 12 + o, sy = t.cy - 12;
            ctx.moveTo(sx, sy);
            ctx.lineTo(sx + 24 * Math.min(1, k * 1.5), sy + 24 * Math.min(1, k * 1.5));
            ctx.globalAlpha = clamp(2 - k * 1.6, 0, 1);
            ctx.stroke();
            ctx.globalAlpha = 1;
          }
        },
      };
      this.fxList.push(f);
      for (let i = 0; i < 10; i++) { f.t++; await wait(1); }
      this.fxList = this.fxList.filter(x => x !== f);
      for (let i = 0; i < 6; i++) P2({ x: t.cx, y: t.cy, vx: (Math.random() - 0.5) * 3, vy: (Math.random() - 0.5) * 3, col: '#fff', life: 10 });
      return;
    }
    if (kind === 'spin') {
      Snd.se('slash');
      for (let i = 0; i < 16; i++) {
        for (const t of targets) P2({ x: t.cx + Math.cos(i / 3) * 16, y: t.cy + Math.sin(i / 3) * 10, col: '#ffffff', life: 10, size: 2 });
        await wait(1);
      }
      return;
    }
    if (kind === 'fire') {
      Snd.se('fire');
      for (let i = 0; i < n; i++) {
        for (const t of targets) for (let k = 0; k < 3; k++) {
          P2({ x: t.cx + (Math.random() - 0.5) * 22, y: t.cy + 10 - Math.random() * 6, vy: -0.6 - Math.random() * 1.2, vx: (Math.random() - 0.5) * 0.4, col: pick(['#ffe070', '#ff9a30', '#ff5a20', '#d02810']), life: 16 + rnd(0, 10), size: rnd(2, 3) });
        }
        await wait(1);
      }
      return;
    }
    if (kind === 'ice') {
      Snd.se('ice');
      for (let i = 0; i < n; i++) {
        for (const t of targets) {
          if (i % 2 === 0) P2({ x: t.cx + (Math.random() - 0.5) * 26, y: t.cy - 26, vy: 2.2, col: pick(['#e0f8ff', '#90d8ff', '#58a8f0']), life: 14, size: 3 });
          if (i > 12) P2({ x: t.cx + (Math.random() - 0.5) * 20, y: t.cy + (Math.random() - 0.5) * 16, vx: (Math.random() - 0.5) * 2, vy: (Math.random() - 0.5) * 2, col: '#ffffff', life: 8, size: 1 });
        }
        await wait(1);
      }
      return;
    }
    if (kind === 'wind') {
      Snd.se('wind');
      for (let i = 0; i < n + 6; i++) {
        for (const t of targets) for (let k = 0; k < 2; k++) {
          const a = i / 3 + k * Math.PI;
          P2({ x: t.cx + Math.cos(a) * (18 - i * 0.4), y: t.cy + Math.sin(a) * 9, col: pick(['#c8ffd0', '#70e090', '#ffffff']), life: 10, size: 2 });
        }
        await wait(1);
      }
      return;
    }
    if (kind === 'thunder') {
      Snd.se('thunder');
      for (const t of targets) {
        const f = { draw: (ctx) => {
          ctx.strokeStyle = (Engine.frame & 2) ? '#ffffa0' : '#ffffff'; ctx.lineWidth = 2;
          ctx.beginPath(); let x = t.cx, y = 0; ctx.moveTo(x, y);
          while (y < t.cy) { x += (Math.random() - 0.5) * 12; y += 8; ctx.lineTo(x, y); }
          ctx.stroke();
        } };
        this.fxList.push(f);
        flash('#ffffc0', 0.6);
        await wait(14);
        this.fxList = this.fxList.filter(x => x !== f);
      }
      return;
    }
    if (kind === 'heal') {
      for (let i = 0; i < n; i++) {
        for (const t of targets) if (i % 2 === 0) P2({ x: t.cx + (Math.random() - 0.5) * 18, y: t.cy + 10, vy: -1 - Math.random(), col: pick(['#a0ffb0', '#ffffff', '#60e080']), life: 18, size: 2 });
        await wait(1);
      }
      return;
    }
    if (kind === 'sand') {
      Snd.se('sand');
      for (let i = 0; i < 40; i++) {
        for (let k = 0; k < 4; k++) P2({ x: 120 + Math.random() * 20, y: 30 + Math.random() * 100, vx: 3 + Math.random() * 3, vy: (Math.random() - 0.5) * 0.6, col: pick(['#d8b878', '#b89058', '#f0d8a0']), life: 30, size: 2 });
        await wait(1);
      }
      return;
    }
    if (kind === 'curse') {
      Snd.se('poison');
      for (let i = 0; i < 30; i++) {
        for (const t of targets) if (i % 3 === 0) {
          const a = Math.random() * Math.PI * 2;
          P2({ x: t.cx + Math.cos(a) * 16, y: t.cy + Math.sin(a) * 16, vx: -Math.cos(a) * 0.8, vy: -Math.sin(a) * 0.8, col: pick(['#a040e0', '#6020a0', '#e080ff']), life: 18, size: 2 });
        }
        await wait(1);
      }
      return;
    }
    await wait(10);
  },
};

const ELEM_COL = { fire: '#ff9040', ice: '#90e0ff', wind: '#80f0a0', thunder: '#ffff80' };

// ------------------------------------------------------------
//  戦闘の背景（スーファミ風の段々グラデーション）
// ------------------------------------------------------------
function makeBattleBg(kind) {
  const c = Gfx.canvas(W, 148), g = c.getContext('2d');
  const band = (y0, y1, c0, c1, steps = 8) => {
    const [r0, g0, b0] = Gfx.rgba(c0), [r1, g1, b1] = Gfx.rgba(c1);
    for (let i = 0; i < steps; i++) {
      const t = i / (steps - 1);
      g.fillStyle = `rgb(${Math.round(lerp(r0, r1, t))},${Math.round(lerp(g0, g1, t))},${Math.round(lerp(b0, b1, t))})`;
      const ya = Math.round(lerp(y0, y1, i / steps)), yb = Math.round(lerp(y0, y1, (i + 1) / steps));
      g.fillRect(0, ya, W, yb - ya);
    }
  };
  const floorLines = (y0, col) => {
    g.strokeStyle = col; g.lineWidth = 1;
    for (let i = -8; i <= 8; i++) { g.beginPath(); g.moveTo(W / 2 + i * 14, y0); g.lineTo(W / 2 + i * 60, 148); g.stroke(); }
    for (let k = 0; k < 6; k++) { const y = y0 + Math.pow(k / 6, 1.8) * (148 - y0); g.beginPath(); g.moveTo(0, Math.round(y) + 0.5); g.lineTo(W, Math.round(y) + 0.5); g.stroke(); }
  };
  if (kind === 'cave' || kind === 'boss') {
    const boss = kind === 'boss';
    band(0, 64, boss ? '#140808' : '#1a120a', boss ? '#3a1810' : '#4a3420', 10);
    band(64, 148, boss ? '#4a2416' : '#6a4c2c', boss ? '#a06030' : '#b08850', 10);
    floorLines(64, boss ? 'rgba(40,10,0,.35)' : 'rgba(40,24,8,.35)');
    // 壁のレンガ
    for (let y = 0; y < 62; y += 6) {
      for (let x = ((y / 6) & 1) * 10; x < W; x += 20) {
        g.fillStyle = `rgba(${boss ? '120,60,30' : '160,120,70'},${0.1 + (y / 62) * 0.25})`;
        g.fillRect(x, y, 18, 5);
      }
    }
    // 柱
    for (const px of [18, 220]) {
      g.fillStyle = boss ? '#5a3020' : '#7a5a34'; g.fillRect(px, 0, 18, 70);
      g.fillStyle = boss ? '#7a4630' : '#9a7a4c'; g.fillRect(px, 0, 5, 70);
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(px + 14, 0, 4, 70);
      g.fillStyle = boss ? '#3a1a10' : '#5a3e20'; g.fillRect(px - 2, 66, 22, 5);
    }
    if (boss) {
      const gr = g.createRadialGradient(80, 60, 5, 80, 60, 90);
      gr.addColorStop(0, 'rgba(255,80,20,.25)'); gr.addColorStop(1, 'rgba(255,80,20,0)');
      g.fillStyle = gr; g.fillRect(0, 0, W, 148);
    }
  } else if (kind === 'desert') {
    band(0, 70, '#f0a860', '#ffe0a0', 10);
    g.fillStyle = '#d8a060';
    for (let x = 0; x < W; x++) { const y = 64 + Math.sin(x / 30) * 6 + Math.sin(x / 11) * 2; g.fillRect(x, y, 1, 10); }
    band(70, 148, '#e8c078', '#c89048', 10);
    floorLines(70, 'rgba(120,70,20,.18)');
  } else if (kind === 'forest') {
    band(0, 70, '#204a30', '#3a7a48', 10);
    for (let i = 0; i < 18; i++) {
      const x = i * 15 + (i % 3) * 4, h = 30 + (i * 37) % 25;
      g.fillStyle = i % 2 ? '#1a3a24' : '#24502e';
      g.beginPath(); g.moveTo(x - 10, 72); g.lineTo(x, 72 - h); g.lineTo(x + 10, 72); g.fill();
    }
    band(70, 148, '#3a7a3a', '#5aa04a', 10);
    floorLines(70, 'rgba(10,40,10,.2)');
  } else {
    band(0, 66, '#3a78e0', '#a8d8ff', 12);
    // くも
    g.fillStyle = 'rgba(255,255,255,.8)';
    for (const [cx, cy, r] of [[40, 20, 8], [52, 18, 10], [64, 21, 7], [180, 30, 7], [192, 27, 10], [204, 31, 6]]) { g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill(); }
    // やま
    g.fillStyle = '#6a8ab0';
    for (let x = 0; x < W; x++) { const y = 50 + Math.abs(Math.sin(x / 26)) * -14 + Math.sin(x / 9) * 2; g.fillRect(x, y, 1, 70 - y); }
    band(66, 148, '#58a848', '#88c868', 10);
    floorLines(66, 'rgba(20,60,20,.18)');
  }
  return c;
}

// ------------------------------------------------------------
//  戦闘をはじめる（フィールドから）
// ------------------------------------------------------------
async function battle(troop, opts = {}) {
  const prevBgm = Snd.songName;
  Snd.stopBgm(0.1);
  Snd.se('encounter');
  // モザイク＋フラッシュ
  for (let i = 0; i < 3; i++) { flash('#fff', 0.7); await wait(5); }
  for (let i = 0; i < 18; i++) { Fx.mosaic = 1 + i * 0.9; await wait(1); }
  await fadeOut(6, '#fff');
  Battle.setup(troop, opts);
  setScene(Battle);
  Fx.mosaic = 0;
  Snd.bgm(opts.bgm || 'battle', { restart: true });
  Fx.fadeColor = '#fff';
  await fadeIn(12);
  Fx.fadeColor = '#000';
  const res = await Battle.main();
  if (res === 'lose') {
    await fadeOut(60);
    UI.clear();
    await gameOver();
    return 'lose';
  }
  await fadeOut(20);
  UI.clear();
  for (const a of Game.party) { a.status = {}; if (a.hp <= 0) a.hp = 0; }
  setScene(Field);
  Field.refreshEvents();
  const m = Field.map;
  const bgm = typeof m.bgm === 'function' ? m.bgm() : m.bgm;
  Snd.bgm(bgm || prevBgm, { restart: true });
  await fadeIn(16);
  return res;
}
