'use strict';
// ───────────── 道のくみたて ─────────────
// stages.js の配置に「ひとやすみ・わかれみち・かくしちかみち・もりつち・コインの列・じゃんけんの手」を足して、1本の道にする。
// 数字は「何番目の群れの あとに 入れるか」。side が +1 なら 右がわが キケンな道
const EXTRA = {
  1: { rest: [2], fork: [[3, 1]], sec: [5, [-150, 140, -150]], dig: 105 },
  2: { rest: [2, 5], fork: [[3, -1], [6, 1]], sec: [5, [150, -140, 150]], dig: -105 },
  3: { rest: [2, 5], fork: [[3, 1], [6, -1]], sec: [5, [-150, 20, 150]], dig: 105 },
  4: { rest: [2, 5], fork: [[3, -1], [6, 1]], sec: [5, [150, -20, -150]], dig: -105 },
  5: { rest: [2, 5], fork: [[3, 1], [6, -1]], sec: [5, [0, -150, 150]], dig: 105 },
  6: { rest: [2, 5], fork: [[3, -1], [6, 1]], sec: [5, [150, 0, 150]], dig: -105 },
  7: { rest: [2, 5], fork: [[3, 1], [6, -1]], sec: [5, [-150, 150, 0]], dig: 105 },
  8: { rest: [2, 5], fork: [[3, -1], [6, 1]], sec: [5, [150, -150, 0]], dig: -105 },
  9: { rest: [2, 5], fork: [[3, 1], [6, -1]], sec: [5, [-120, 60, -120]], dig: 105 },
  10: { rest: [2, 5], fork: [[3, -1], [6, 1]], sec: [5, [150, -150, 150]], dig: -105 },
};
const REST_LEN = 450, FORK_LEN = 1120, SEC_LEN = 640;

// わかれみち：キケンな道は、あぶないもののすぐ横に大きいコイン。ぬけた先に「なかまカプセル」
function forkAt(d, s) {
  const a = [{ d: d + 60, fork: s, len: 900 }];
  for (let j = 0; j < 3; j++) {
    const z = d + 350 + j * 230, near = j % 2 === 0, cx = s * (near ? 118 : 42);
    a.push({ d: z, haz: s * (near ? 18 : 142) }, { d: z - 50, coin: cx, big: 1 }, { d: z + 45, coin: cx, big: 1 }, { d: z, coin: -s * 125 });
  }
  a.push({ d: d + 900, item: 'pack', x: s * 75 });
  return a;
}
function layout(st) {
  if (st.lv) return st.lv;
  const X = EXTRA[st.id] || { rest: [], fork: [] }, src = st.level, WV = src.filter(l => l.en), endOf = l => l.d + Math.max.apply(null, l.en.map(e => e.dz));
  const after = k => endOf(WV[k - 1]) + 130, lastG = src.filter(l => l.gate).pop(), ins = [];
  for (const k of X.rest) ins.push({ at: after(k), len: REST_LEN, mk: d => [{ d: d + 170, rest: 1 }] });
  ins.push({ at: lastG.d + 130, len: REST_LEN, mk: d => [{ d: d + 170, rest: 2 }] });          // ボスの前にも ひとやすみ
  for (const f of X.fork) ins.push({ at: after(f[0]), len: FORK_LEN, mk: d => forkAt(d, f[1]) });
  if (X.sec) ins.push({ at: after(X.sec[0]) + 1, len: SEC_LEN, mk: d => X.sec[1].map((x, i) => ({ d: d + 150 + i * 190, paw: i, x })) });
  ins.sort((a, b) => a.at - b.at);
  const at = d => ins.reduce((s, q) => s + (q.at <= d ? q.len : 0), d);        // 足したぶんだけ 後ろへずらす
  const list = src.map(l => Object.assign({}, l, { d: at(l.d) }));
  let acc = 0; for (const q of ins) { list.push.apply(list, q.mk(q.at + acc)); acc += q.len; }

  // もりつち（スコップで ほれる場所）と、そこへつづくコイン
  const e1 = endOf(WV[0]);
  if (X.dig) { list.push({ d: at(e1 + 330), mound: X.dig }); for (let i = 0; i < 3; i++) list.push({ d: at(e1 + 100 + i * 72), coin: X.dig * (0.1 + i * 0.35) }); }
  // コインの列：群れとゲートのあいだを コンボでつなぐ
  const trail = (d0, d1, n, seed) => {
    n = Math.min(n, Math.floor((d1 - d0) / 82) + 1); const x0 = (hash(seed) - 0.5) * 240, x1 = (hash(seed + 5) - 0.5) * 240;
    for (let i = 0; i < n; i++) list.push({ d: at(d0) + i * 82, coin: n > 1 ? lerp(x0, x1, i / (n - 1)) : x0 });
  };
  const nextOf = d => src.find(l => l.d > d);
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
  list.sort((a, b) => a.d - b.d);
  const waves = WV.map(l => ({ d0: at(l.d), d1: at(l.d) + endOf(l) - l.d, exp: l.exp }));
  return st.lv = { list, waves, bossD: at(st.bossD), bossHd, sec: X.sec ? { from: 0, to: waves[X.sec[0]].d1 - 350, end: waves[X.sec[0]].d1 + 20 } : null };
}
