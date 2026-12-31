'use strict';
// ───────────── 道のくみたて ─────────────
// stages.js の配置に「ひとやすみ・おさんぽ・わかれみち・かくしちかみち・もりつち・コインの列・じゃんけんの手」を足して、1本の道にする。
// 数字は「何番目の群れの あとに 入れるか」。side が +1 なら 右がわが キケンな道。walk は カードなしの おさんぽだけ。sec の にくきゅうは、同じ番号の おさんぽの中に ある
// soft：はじめての面は スキルが 1つ少ないので、うしろの山場を すこし やさしくする
// more：ほかの しぜんの力を まぜる場所（かぜ・ひ・みず・こおりが おたがいに きく。きまりは rules.js の「しぜんの ルール」）
const EXTRA = {
  1: { soft: 0.75, rest: [2], walk: [5], fork: [[3, 1]], sec: [5, [-150, 140, -150]], dig: 105 },
  2: { rest: [2, 5], fork: [[3, -1], [6, 1]], sec: [5, [150, -140, 150]], dig: -105 },
  3: { rest: [2, 5], fork: [[3, 1], [6, -1]], sec: [5, [-150, 20, 150]], dig: 105 },
  4: { rest: [2, 5], fork: [[3, -1], [6, 1]], sec: [5, [150, -20, -150]], dig: -105 },
  5: { rest: [2, 5], fork: [[3, 1], [6, -1]], sec: [5, [0, -150, 150]], dig: 105 },
  6: { rest: [2, 5], fork: [[3, -1], [6, 1]], sec: [5, [150, 0, 150]], dig: -105 },
  7: { rest: [2, 5], fork: [[3, 1], [6, -1]], sec: [5, [-150, 150, 0]], dig: 105, more: [{ d: 6900, wind: 1, len: 900 }, { d: 14450, wind: -1, len: 850 }] },          // てんぐの かぜ：ひとだまが とばされる
  8: { rest: [2, 5], fork: [[3, -1], [6, 1]], sec: [5, [150, -150, 0]], dig: -105, more: [{ d: 10380, wind: 1, len: 850 }] },                                          // キャンディが かぜに ながされる
  9: { rest: [2, 5], fork: [[3, 1], [6, -1]], sec: [5, [-120, 60, -120]], dig: 105, more: [{ d: 5250, wisp: [-80] }, { d: 8380, wisp: [90] }, { d: 12720, wisp: [0] }, { d: 16600, wisp: [-90] }] },   // ひの まわりは こおりが とける
  10: { rest: [2, 5], fork: [[3, -1], [6, 1]], sec: [5, [150, -150, 150]], dig: -105, more: [{ d: 1250, wisp: [80] }, { d: 6150, wisp: [-110, 110] }, { d: 13150, wisp: [120] }] },                        // なみが ひを けす
};
const FORK_LEN = 1120, CALM_LEN = 1320;                     // おさんぽ：相手が ひとりも出ない 4〜5秒
// 山場の強さ（群れの番号ごと）：「うてる時間のうち、どれだけ うちつづければ 群れぜんぶを メロメロにできるか」。
// ひとやすみで スキルが ふえて 強くなるぶんも 見こんで、かならず 前の山場より きつく感じるように 自動プレイで はかって決めた
const PEAK = [0.12, 0.12, 0.54, 0.7, 1.03, 1.05, 1.14, 1.3];
const SHORT = [0.1, 0.125, 0.15], WARP_SEC = 1.55;          // ちかみちで ちぢむ時間（クリアまでの時間に対して。さいしょう・ねらい・さいだい） / トンネルを くぐる秒数

// わかれみち：キケンな道は はやくて、ごほうびが あんぜんな道の 3ばい（大きいコイン 6まい と 2まい、なかまも 3ばい）。あぶないものの すぐ横に置く
function forkAt(d, s) {
  const a = [{ d: d + 60, fork: s, len: 900 }];
  for (let j = 0; j < 3; j++) {
    const z = d + 350 + j * 230, near = j % 2 === 0, cx = s * (near ? 118 : 42);
    a.push({ d: z, haz: s * (near ? 18 : 142) }, { d: z - 50, coin: cx, big: 1, rk: 1 }, { d: z + 45, coin: cx, big: 1, rk: 1 });
  }
  a.push({ d: d + 430, coin: -s * 125, big: 1, rk: -1 }, { d: d + 710, coin: -s * 125, big: 1, rk: -1 }, { d: d + 900, item: 'pack', x: -s * 125, k: 1 / 3, rk: -1 }, { d: d + 900, item: 'pack', x: s * 75, k: 1, rk: 1 });
  return a;
}
// おさんぽ：けしきを見ながら、ゆるいカーブの コインを たどるだけ。paw が あれば、とちゅうに うっすら にくきゅうの あと
function calmAt(d, seed, boss, paw) {
  const a = [{ d, calm: CALM_LEN - 40, boss: !!boss }], ph = hash(seed) * TAU, n = paw ? 4 : boss ? 6 : 9;
  for (let i = 0; i < n; i++) a.push({ d: d + 260 + i * 112, coin: Math.sin(ph + i * 0.72) * 105 });
  if (paw) paw.forEach((x, i) => a.push({ d: d + 740 + i * 180, paw: i, x }));
  return a;
}
function layout(st) {
  if (st.lv) return st.lv;
  const X = EXTRA[st.id] || { rest: [], fork: [] }, src = st.level.concat(X.more || []).map(l => Object.assign({}, l)).sort((a, b) => a.d - b.d), WV = src.filter(l => l.en), lenOf = l => Math.max.apply(null, l.en.map(e => e.dz)), endOf = l => l.d + lenOf(l);
  // 山場は かならず 前より大きく：人数の少ない ならびから順にして、体力も だんだん きつくする
  const rows = WV.map(l => l.en).sort((a, b) => a.length - b.length);
  WV.forEach((l, k) => { l.en = rows[k]; l.u = k / (WV.length - 1); const need = PEAK[k] * lerp(1, X.soft || 1, l.u) * ((HEART_RANGE - 30 + lenOf(l)) / SPEED), f = need * l.exp * DPS_PER_DOG / l.en.reduce((s, e) => s + e.hp, 0); l.en = l.en.map(e => Object.assign({}, e, { hp: e.hp * f })); });

  const after = k => endOf(WV[k - 1]) + 130, lastG = src.filter(l => l.gate).pop(), ins = [], S = X.sec || [];
  const restAt = (d, last, k) => [{ d: d + 170, rest: last ? 2 : 1 }].concat(calmAt(d + 170, st.id * 7 + (k || 0), last, k === S[0] && S[1]));
  for (const k of X.rest) ins.push({ at: after(k), len: CALM_LEN + 240, mk: d => restAt(d, false, k) });
  for (const k of X.walk || []) ins.push({ at: after(k), len: CALM_LEN + 80, mk: d => calmAt(d + 40, st.id * 7 + k, false, k === S[0] && S[1]) });
  ins.push({ at: lastG.d + 130, len: CALM_LEN + 240, mk: d => restAt(d, true) });          // ボスの前にも ひとやすみ
  for (const f of X.fork) ins.push({ at: after(f[0]), len: FORK_LEN, mk: d => forkAt(d, f[1]) });
  ins.sort((a, b) => a.at - b.at);
  const at = d => ins.reduce((s, q) => s + (q.at <= d ? q.len : 0), d);        // 足したぶんだけ 後ろへずらす
  const list = src.map(l => Object.assign({}, l, { d: at(l.d) }));
  let acc = 0; for (const q of ins) { list.push.apply(list, q.mk(q.at + acc)); acc += q.len; }

  // もりつち（スコップで ほれる場所）と、そこへつづくコイン。dash は 群れの手前にある「もぐれる土」
  const e1 = endOf(WV[0]);
  if (X.dig) {
    list.push({ d: at(e1 + 330), mound: X.dig }); for (let i = 0; i < 3; i++) list.push({ d: at(e1 + 100 + i * 72), coin: X.dig * (0.1 + i * 0.35) });
    [3, WV.length > 7 ? 7 : 6].forEach((k, i) => list.push({ d: at(WV[k].d) - 130, mound: (i ? 1 : -1) * X.dig, dash: 1 }));
  }
  // コインの列：群れとゲートのあいだを コンボでつなぐ
  const trail = (d0, d1, n, seed) => {
    n = Math.min(n, Math.floor((d1 - d0) / 82) + 1); const x0 = (hash(seed) - 0.5) * 240, x1 = (hash(seed + 5) - 0.5) * 240;
    for (let i = 0; i < n; i++) list.push({ d: at(d0) + i * 82, coin: n > 1 ? lerp(x0, x1, i / (n - 1)) : x0 });
  };
  const nextOf = d => src.find(l => l.d > d && (l.gate || l.item || l.en));
  for (const k of [4, 7]) if (WV[k - 1] && k < WV.length) { const e = endOf(WV[k - 1]), nx = nextOf(e); if (nx.d - e > 420) trail(e + 170, nx.d - 150, 5, st.id * 17 + k); }
  src.forEach((l, i) => {
    if (!l.gate) return;
    const nx = src[i + 1]; if (!nx || !nx.en || nx.d - l.d < 650) return;
    trail(l.d + 240, l.d + 420, 3, st.id * 29 + i);
  });

  // じゃんけん（ステージ2から）：群れごとに「おおい手」を決め、ゲートの片方に かてる手をつける
  const hs = n => hash(st.id * 53 + n * 7.3), h3 = n => Math.floor(hs(n) * 2.999);
  const bossHd = st.id >= 2 ? h3(901) : -1;
  if (st.id >= 2) {
    const main = WV.map((l, k) => h3(k * 3 + 1));
    list.forEach(l => { if (l.en) { const k = WV.findIndex(w => w.en === l.en); l.main = main[k]; l.hd = l.en.map((e, j) => hs(k * 40 + j + 300) < 0.62 ? main[k] : (main[k] + 1 + Math.floor(hs(k * 40 + j + 600) * 1.999)) % 3); } });
    let gi = 0;
    list.forEach(l => {
      if (!l.gate) return;
      const nx = list.filter(q => q.en && q.d > l.d).sort((a, b) => a.d - b.d)[0], m = nx ? nx.main : bossHd, w = handFor(m), o = hs(gi + 40) < 0.5 ? m : handFor(w);
      l.gh = hs(gi * 5 + 11) < 0.5 ? [w, o] : [o, w]; l.nh = m; gi++;          // nh：つぎの相手に おおい手
    });
  }
  for (const l of list) if (l.ice || l.wind) for (const q of list) if (q.rest && q.d > l.d && q.d < l.d + (l.ice || l.len) + 60) l[l.ice ? 'ice' : 'len'] = q.d - l.d - 60;      // こおりと かぜは ひとやすみの 前まで
  list.sort((a, b) => a.d - b.d);
  const waves = WV.map(l => ({ d0: at(l.d), d1: at(l.d) + lenOf(l), exp: l.exp })), bossD = at(st.bossD);

  // 「この道のりなら このくらい いてほしい」なかまの数：ゲートを くぐるたびに、つぎの群れの めやすへ ちかづく
  const steps = [{ d: -1e9, e: waves[0].exp }];
  waves.forEach((w, k) => { const nx = waves[k + 1]; if (!nx) return; const gs = list.filter(l => l.gate && l.d > w.d0 && l.d < nx.d0), n = gs.length; gs.forEach((g, j) => steps.push({ d: g.d, e: w.exp * Math.pow(nx.exp / w.exp, (j + 1) / n) })); });

  // かくしちかみちの 出口：クリアまでの時間の 10〜15% が ちぢんで、ほかのものと かさならない場所
  let sec = null;
  if (X.sec) {
    const last = Math.max.apply(null, list.filter(l => l.paw != null).map(l => l.d)), total = (bossD - BOSS_Z) / SPEED + 14, p = u => last + (total * u + WARP_SEC) * SPEED, mid = p(SHORT[1]);
    const free = q => !list.some(l => l.en ? q > l.d - 820 && q < l.d + lenOf(l) + 90 : l.gate ? q > l.d - 430 && q < l.d + 40 : l.fork ? q > l.d - 330 && q < l.d + l.len + 60 : false);
    let to = 0; for (let k = 0; !to && k < 400; k++) for (const q of [mid + k * 10, mid - k * 10]) if (!to && q > last + 900 && free(q)) to = q;
    sec = { from: last, to, save: ((to - last) / SPEED - WARP_SEC) / total };
  }
  return st.lv = { list, waves, steps, bossD, bossHd, sec, calms: list.filter(l => l.calm).map(l => ({ d0: l.d, d1: l.d + l.calm, boss: l.boss })) };
}
