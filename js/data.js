'use strict';
// ============================================================
//  data.js — キャラ・アイテム・とくぎ・まもののデータ
// ============================================================

const DB = {};

// 経験値テーブル（そのレベルになるのに必要な累計EXP）
DB.expFor = lv => (lv <= 1 ? 0 : Math.round(8 * Math.pow(lv - 1, 2.2) + 12 * (lv - 1)));
DB.MAX_LV = 30;

// ------------------------------------------------------------
//  なかま（ノートの設定より）
// ------------------------------------------------------------
DB.actors = {
  rushi: {
    name: 'ルーシ', color: '#ffb878', sprite: 'rushi', cmd: 'まほう',
    base: { hp: 38, mp: 16, atk: 8, def: 6, mag: 13, spd: 11 },
    growth: { hp: 7, mp: 3, atk: 1.2, def: 1, mag: 2, spd: 1 },
    learn: [[1, 'heal'], [1, 'flame'], [3, 'frost'], [5, 'gale'], [7, 'heal2'], [9, 'thunder']],
    equip: { weapon: 'shortspear', armor: 'tunic', acc: null },
    weapon: 'spear',
    profile: [
      '今作の主人公　15才',
      '子供あつかいされるのを嫌うが、ときどき子供っぽい行動をとる。',
      '大魔導士ラーハルトの弟子。ものごころついたときから、ラーハルトに育てられてきた。じつのおやは、顔すら知らない。',
      '大切なもの：おやのかたみの宝石',
      'きらいなもの：海（およげないから）',
      'すきなこと：りょうり（あまりうまくない）',
    ],
  },
  dean: {
    name: 'ディーン', color: '#9ab0ff', sprite: 'dean', cmd: 'わざ',
    base: { hp: 70, mp: 6, atk: 13, def: 7, mag: 3, spd: 10 },
    growth: { hp: 12, mp: 1, atk: 2, def: 1.2, mag: 0.4, spd: 1 },
    learn: [[1, 'rengeki'], [1, 'kabuto'], [7, 'senpu'], [10, 'kiai']],
    equip: { weapon: 'longsword', armor: 'leather', acc: null },
    weapon: 'sword',
    profile: [
      'じゅん主人公　18才',
      '強いとよばれる者がいれば、たたかわねば気がすまない。',
      'つねに強さをもとめる男。',
      'しかし、それにはわけがある……。',
    ],
  },
};

// ------------------------------------------------------------
//  まほう・わざ
//  type: magic(属性攻撃) / heal / phys(物理わざ) / enemy専用
//  scope: enemy / enemies / ally / allies / self
// ------------------------------------------------------------
DB.skills = {
  heal: { name: 'ヒール', mp: 4, type: 'heal', power: 20, rate: 0.8, scope: 'ally', field: true, fx: 'heal', desc: 'なかま１人のＨＰをかいふくする' },
  flame: { name: 'フレイム', mp: 4, type: 'magic', elem: 'fire', power: 14, rate: 1.0, scope: 'enemy', fx: 'fire', desc: 'てき１体を ほのおで やく' },
  frost: { name: 'フロスト', mp: 5, type: 'magic', elem: 'ice', power: 20, rate: 1.0, scope: 'enemy', fx: 'ice', desc: 'てき１体を こおりの やいばで きりさく' },
  gale: { name: 'ウインド', mp: 7, type: 'magic', elem: 'wind', power: 12, rate: 0.8, scope: 'enemies', fx: 'wind', desc: 'てき全体を かぜで きりきざむ' },
  heal2: { name: 'ハイヒール', mp: 9, type: 'heal', power: 60, rate: 1.5, scope: 'ally', field: true, fx: 'heal', desc: 'なかま１人のＨＰを おおきく かいふく' },
  thunder: { name: 'サンダー', mp: 10, type: 'magic', elem: 'thunder', power: 40, rate: 1.2, scope: 'enemy', fx: 'thunder', desc: 'てき１体に いかずちを おとす' },

  rengeki: { name: 'れんげき', mp: 3, type: 'phys', hits: 2, mult: 0.75, scope: 'enemy', fx: 'slash', desc: 'すばやく ２かい きりつける' },
  kabuto: { name: 'かぶとわり', mp: 4, type: 'phys', mult: 1.7, scope: 'enemy', fx: 'heavy', desc: 'ちからを こめた いちげき' },
  senpu: { name: 'せんぷうぎり', mp: 6, type: 'phys', mult: 0.9, scope: 'enemies', fx: 'spin', desc: 'てき全体を なぎはらう' },
  kiai: { name: 'きあい', mp: 2, type: 'buff', scope: 'self', fx: 'heal', desc: 'つぎの こうげきの いりょくが ２ばいに' },

  // まものの わざ
  attack: { name: 'こうげき', type: 'phys', mult: 1.0, scope: 'enemy', fx: 'claw' },
  drain: { name: 'きゅうけつ', type: 'phys', mult: 0.8, drain: true, scope: 'enemy', fx: 'bite' },
  sting: { name: 'どくばり', type: 'phys', mult: 0.9, poison: 0.5, scope: 'enemy', fx: 'bite' },
  tackle: { name: 'たいあたり', type: 'phys', mult: 1.45, hit: 0.8, scope: 'enemy', fx: 'heavy' },
  bite: { name: 'かみつく', type: 'phys', mult: 1.3, scope: 'enemy', fx: 'bite' },
  howl: { name: 'とおぼえ', type: 'buff', scope: 'self', fx: 'none' },
  punch: { name: 'なぐりつけ', type: 'phys', mult: 1.0, scope: 'enemy', fx: 'heavy' },
  wrap: { name: 'まきつき', type: 'phys', mult: 1.5, scope: 'enemy', fx: 'wrap' },
  sandstorm: { name: 'すなあらし', type: 'magic', elem: 'earth', power: 9, rate: 0.6, scope: 'enemies', fx: 'sand' },
  curse: { name: 'のろいのさけび', type: 'magic', elem: 'dark', power: 6, rate: 0.5, scope: 'enemies', fx: 'curse', poison: 0.35 },
};

// ------------------------------------------------------------
//  アイテム・そうび
// ------------------------------------------------------------
DB.items = {
  potion: { name: 'ポーション', type: 'item', price: 30, hp: 40, scope: 'ally', field: true, desc: 'ＨＰを ４０ かいふくする' },
  hipotion: { name: 'ハイポーション', type: 'item', price: 150, hp: 120, scope: 'ally', field: true, desc: 'ＨＰを １２０ かいふくする' },
  ether: { name: 'エーテル', type: 'item', price: 200, mp: 15, scope: 'ally', field: true, desc: 'ＭＰを １５ かいふくする' },
  antidote: { name: 'どくけし', type: 'item', price: 15, cure: 'poison', scope: 'ally', field: true, desc: 'どくを なおす' },
  revive: { name: 'きつけぐすり', type: 'item', price: 120, revive: 0.25, scope: 'dead', field: true, desc: 'たおれた なかまを いきかえらせる' },

  shortspear: { name: 'ショートスピア', type: 'weapon', for: ['rushi'], atk: 6, price: 80, desc: 'みじかい やり。かるくて あつかいやすい' },
  ironspear: { name: 'アイアンスピア', type: 'weapon', for: ['rushi'], atk: 12, price: 350, desc: 'てつの やり' },
  longsword: { name: 'ロングソード', type: 'weapon', for: ['dean'], atk: 12, price: 200, desc: 'ディーンの あいけん' },
  broadsword: { name: 'ブロードソード', type: 'weapon', for: ['dean'], atk: 19, price: 600, desc: 'はばひろの つるぎ' },
  tunic: { name: 'たびびとのふく', type: 'armor', for: ['rushi', 'dean'], def: 3, price: 40, desc: 'うごきやすい ふく' },
  robe: { name: 'まどうしのローブ', type: 'armor', for: ['rushi'], def: 6, mag: 3, price: 320, desc: 'まりょくを たかめる ローブ' },
  leather: { name: 'レザーアーマー', type: 'armor', for: ['dean', 'rushi'], def: 6, price: 150, desc: 'かわの よろい' },
  chain: { name: 'チェインメイル', type: 'armor', for: ['dean'], def: 11, price: 500, desc: 'くさりを あんだ よろい' },
  guardring: { name: 'まもりのうでわ', type: 'acc', def: 3, price: 400, desc: 'ぼうぎょりょく＋３' },
  starear: { name: 'ほしのイヤリング', type: 'acc', mag: 4, price: 500, desc: 'まりょく＋４' },
  swiftboots: { name: 'はやてのくつ', type: 'acc', spd: 4, price: 450, desc: 'すばやさ＋４' },
  powerring: { name: 'ちからのゆびわ', type: 'acc', atk: 4, price: 500, desc: 'こうげき＋４' },

  gem: { name: 'かたみの宝石', type: 'key', desc: 'ルーシの おやの かたみ。あかく すきとおった ふしぎな いし' },
  mummycloth: { name: 'ミイラのほうたい', type: 'key', desc: 'サンドマミーを たおした あかし' },
};

// ------------------------------------------------------------
//  まもの
// ------------------------------------------------------------
DB.enemies = {
  rat: { name: 'スナネズミ', sprite: 'rat', hp: 12, atk: 8, def: 2, mag: 2, mdef: 2, spd: 12, exp: 5, gold: 4, acts: [['attack', 1]], drops: [['potion', 0.08]] },
  bat: { name: 'ケイブバット', sprite: 'bat', hp: 11, atk: 7, def: 1, mag: 2, mdef: 2, spd: 16, eva: 0.08, exp: 6, gold: 3, fly: true, acts: [['attack', 0.7], ['drain', 0.3]] },
  scorpion: { name: 'ドクサソリ', sprite: 'scorpion', hp: 22, atk: 10, def: 6, mag: 2, mdef: 3, spd: 8, exp: 9, gold: 8, weak: ['ice'], acts: [['attack', 0.65], ['sting', 0.35]], drops: [['antidote', 0.18]] },
  slime: { name: 'コケスライム', sprite: 'slime', hp: 18, atk: 8, def: 7, mag: 3, mdef: 1, spd: 6, exp: 8, gold: 6, weak: ['fire'], acts: [['attack', 0.7], ['tackle', 0.3]], drops: [['potion', 0.12]] },
  mummy: {
    name: 'サンドマミー', sprite: 'mummy', boss: true, hp: 380, atk: 18, def: 10, mag: 12, mdef: 6, spd: 9, exp: 160, gold: 250, weak: ['fire'],
    acts: [['punch', 0.45], ['wrap', 0.25], ['sandstorm', 0.3]],
    rage: [['punch', 0.3], ['wrap', 0.25], ['sandstorm', 0.3], ['curse', 0.15]],
    drops: [['hipotion', 1]],
  },
  wolf: { name: 'はぐれウルフ', sprite: 'wolf', hp: 30, atk: 13, def: 5, mag: 2, mdef: 3, spd: 15, exp: 12, gold: 10, acts: [['attack', 0.7], ['bite', 0.3]], drops: [['potion', 0.1]] },
  slimeB: { name: 'アオスライム', sprite: 'slimeBlue', hp: 24, atk: 10, def: 7, mag: 3, mdef: 2, spd: 7, exp: 9, gold: 8, weak: ['thunder'], acts: [['attack', 0.7], ['tackle', 0.3]], drops: [['ether', 0.04]] },
  ratG: { name: 'ノネズミ', sprite: 'ratGray', hp: 20, atk: 11, def: 3, mag: 2, mdef: 2, spd: 13, exp: 7, gold: 6, acts: [['attack', 1]], drops: [['potion', 0.1]] },
};

// まものの むれ
DB.encounters = {
  cave: [
    [['rat'], 3], [['rat', 'rat'], 3], [['bat'], 2], [['bat', 'bat'], 1], [['slime'], 2],
    [['rat', 'bat'], 2], [['scorpion'], 2], [['slime', 'rat'], 1], [['scorpion', 'bat'], 1],
  ],
  grass: [[['wolf'], 2], [['slimeB'], 3], [['slimeB', 'slimeB'], 2], [['ratG', 'ratG'], 2], [['wolf', 'slimeB'], 1], [['ratG'], 2]],
  desert: [[['rat', 'rat'], 2], [['scorpion'], 2], [['scorpion', 'rat'], 2], [['rat', 'rat', 'rat'], 1], [['ratG'], 1]],
  forest: [[['wolf'], 2], [['wolf', 'wolf'], 1], [['bat', 'bat'], 2], [['slimeB', 'bat'], 2]],
};

// おみせ
DB.shops = {
  item: ['potion', 'hipotion', 'antidote', 'revive', 'ether'],
  arms: ['ironspear', 'broadsword', 'robe', 'leather', 'chain', 'guardring', 'swiftboots'],
};

DB.mapNames = {
  chaabo1: 'チャーボの いせき　１Ｆ',
  chaabo2: 'チャーボの いせき　ちか１Ｆ',
  chaabo3: 'チャーボの いせき　ちか２Ｆ',
  world: 'ミルテ地方',
  village: 'ミントの村',
  rhouse: 'ラーハルトの家',
  shopItem: 'どうぐや',
  shopArms: 'ぶきや',
  inn: 'やどや',
};
