'use strict';
// ============================================================
//  maps.js — マップとイベント
//  ノートの「ダンジョンその１ チャーボ」とイベント台本をもとに
// ============================================================

const MAPS = {};

// ---------- イベント用のみじかい部品 ----------
function chest(x, y, item, n = 1) { return { x, y, kind: 'chest', item, n }; }
function crystal(x, y) { return { x, y, kind: 'crystal' }; }
function door(x, y, map, tx, ty, dir = 'down', opts = {}) {
  return { x, y, trigger: 'touch', through: true, run: () => transfer(map, tx, ty, dir, { sfx: opts.sfx || 'door' }) };
}
function npc(x, y, sprite, dir, talk, extra = {}) {
  return Object.assign({ x, y, sprite, dir, trigger: 'action', run: talk }, extra);
}
// なかまの人数で台詞をかえる
const withDean = () => !!Game.actor('dean');

// ============================================================
//  チャーボの いせき １Ｆ（スタート地点）
// ============================================================
MAPS.chaabo1 = {
  tileset: 'cave', bgm: 'dungeon', battleBg: 'cave', enc: null,
  rows: [
    '#############',
    '#####EEE#####',
    '####.....####',
    '###.......###',
    '##t.......t##',
    '##.........##',
    '##.........##',
    '##..,......##',
    '##.....,...##',
    '###.......###',
    '###.......###',
    '####.....####',
    '####..O..####',
    '#####...#####',
    '#############',
  ],
  events: [
    chest(6, 6, 'potion'),
    // 出口
    ...[5, 6, 7].map(x => ({
      x, y: 1, trigger: 'touch', through: true,
      run: async () => {
        if (!Game.flag('bossDone')) {
          await say('ルーシ', 'まだ かえらないもん！\nサンドマミーを たおして、ししょうに みとめて もらうんだから！');
          await walk('player', 'down', 1);
        } else {
          await transfer('world', 8, 22, 'down', { sfx: 'stairs' });
        }
      },
    })),
    // イベント１：あなから おりる
    {
      id: 'hole', x: 6, y: 12, trigger: 'touch', through: false,
      run: async () => {
        if (!Game.flag('ev1')) {
          await say('ルーシ', 'ひゃあ、ここから おりるの？');
          await balloon('player', '…');
          await say('ルーシ', 'かんがえても しかたないか。いこ！');
          Game.setFlag('ev1');
        } else {
          const r = await ask(null, 'あなに とびおりますか？');
          if (r !== 0) return;
        }
        await jumpIntoHole();
        await transfer('chaabo2', 39, 32, 'down', { sfx: null, fadeOut: 30, afterIn: landed });
      },
    },
    // ゲーム開始時
    {
      trigger: 'auto', cond: () => !Game.flag('intro'),
      run: async () => {
        Game.setFlag('intro');
        await wait(30);
        await say('ルーシ', 'ここが チャーボの いせき……。');
        turn('player', 'left'); await wait(16);
        turn('player', 'right'); await wait(16);
        turn('player', 'down'); await wait(10);
        await say('ルーシ', 'この おくに、サンドマミーって いう\nつよい まものが いるはず。');
        await say('ルーシ', 'そいつを たおして、ししょうに みとめて もらうんだ！\nもう 子供じゃないって！');
        await narrate('（Ｘボタン／Ｃキーで メニュー。\n　Ｂボタン／Shiftキーを おしながら あるくと ダッシュ）');
      },
    },
  ],
};

async function jumpIntoHole() {
  const p = Field.player;
  turn('player', 'down');
  await wait(8);
  Snd.se('fall');
  // ぴょんと とんで おちる
  for (let i = 0; i < 16; i++) { p.jumpY = -Math.sin(i / 16 * Math.PI) * 10; p.offY = i; await wait(1); }
  p.jumpY = 0;
  for (let i = 0; i < 20; i++) { p.offY = 16 + i; p.scale = 1 - i / 22; await wait(1); }
  p.hidden = true; p.offY = 0; p.scale = 1;
}
async function landed() {
  const p = Field.player;
  p.hidden = false;
  Snd.se('land'); shake(3, 14);
  await wait(20);
  if (!Game.flag('landed')) {
    Game.setFlag('landed');
    await say('ルーシ', 'いたたた……。');
    await say('ルーシ', 'けっこう ふかいなあ。\n……あ、ロープが たれてる。これで もどれそう。');
  }
}

// ============================================================
//  チャーボの いせき ちか１Ｆ（めいろ）
// ============================================================
MAPS.chaabo2 = {
  tileset: 'cave', bgm: 'dungeon', battleBg: 'cave', enc: 'cave', encRate: [16, 34],
  rows: [
    '######################################################',
    '######################t####t##########################',
    '#####################........#########################',
    '#####################.......,#########################',
    '#####################.....,.,#########################',
    '#####################..,.....########t####t###########',
    '#####################.I....I.#######........##########',
    '#####################....,...#######........##########',
    '########################..##########...,....##########',
    '##.......#.....#########..##########........##########',
    '######.#.#.#.#.#########..##########.I....I.##########',
    '##.....#...#.#.#######...,..########.......,##########',
    '##.#.#####.###.######...,..,.##########..#############',
    '##.#.#...#...,,#####...#,.#...#########..#############',
    '##.###.#.###.######...##..##...######......###########',
    '##...#.#...#.#..##...###,.###...####....,...##########',
    '##.#.#.###.###......####..####...##...#..#...#########',
    '##.#.....#.#....,.,.####..#####.,..,.##..##,..########',
    '##.#######.#.###########..######...,###..###...#######',
    '##.....#...#.#.#########..######...####..####...######',
    '########.#.#.#.#########..######.,,####..#####...#####',
    '##.......#,#.,.#########..######,,.####..######..#####',
    '##.#######.###.#########..#############..######..#####',
    '##.......#.#...#########..#############..#####t.,t####',
    '##.#####.#.#.###########..#############.,####......###',
    '##...#...#.#.#.#########..#############,.####......###',
    '####.#.#.#.#.#.#########..#############..####......###',
    '##v....#.#.#...#######t#..#t##########t..t###......###',
    '######.#.#####.######mmm.,...########......##...,..###',
    '##........,....######mmm....,########......##...,..###',
    '##.#######.##########mmmmm...########......###########',
    '##.............######mmmmm,m.########......###########',
    '#####################mmmmmmmm########......###########',
    '#####################mmmmmmmm########...,..###########',
    '######################################################',
  ],
  events: [
    // ロープ（１Ｆへ）
    {
      x: 39, y: 31, sprite: 'rope', trigger: 'action',
      run: async () => {
        const r = await ask(null, 'ロープを のぼって １Ｆへ もどりますか？');
        if (r === 0) await transfer('chaabo1', 6, 11, 'up', { sfx: 'stairs' });
      },
    },
    // 同じかたちの部屋（左）のたから
    chest(22, 3, 'guardring'),
    // 右の部屋の石版
    ...[39, 40].map(x => ({
      x, y: 7, sprite: x === 39 ? 'tablet' : null, trigger: 'action',
      run: async () => {
        await narrate('石版に なにか きざまれている……。');
        await narrate('『さばくの 王 ここに ねむる。\n　その ねむりを さまたげる ものに\n　わざわい あれ』');
        if (!Game.flag('tablet')) {
          Game.setFlag('tablet');
          await say('ルーシ', 'さばくの 王……？\nまさか、サンドマミーって……。');
        }
      },
    })),
    // 100G（ノートより）
    chest(49, 28, 'gold', 100),
    // めいろのたから
    chest(2, 9, 'ether'),
    chest(12, 15, 'powerring'),
    chest(8, 17, 'antidote'),
    chest(10, 27, 'potion'),
    // セーブポイント
    crystal(22, 31),
    crystal(14, 31),
    // イベント２：ルーシひとりごと
    ...[16, 17].map(y => ({
      x: 17, y, trigger: 'touch', through: true, cond: () => !Game.flag('ev2'),
      run: async () => {
        Game.setFlag('ev2');
        await wait(10);
        turn('player', 'up'); await wait(14);
        turn('player', 'down'); await wait(14);
        turn('player', 'left'); await wait(10);
        await balloon('player', '？');
        await say('ルーシ', 'ここは……？\nだれが つくったの……？');
      },
    })),
    // ちか２Ｆへ
    { x: 2, y: 27, trigger: 'touch', through: true, run: () => transfer('chaabo3', 7, 13, 'up', { sfx: 'stairs' }) },
  ],
};

// ============================================================
//  チャーボの いせき ちか２Ｆ（ボスのへや）
// ============================================================
MAPS.chaabo3 = {
  tileset: 'cave', bgm: () => (Game.flag('bossDone') ? 'dungeon' : 'mystery'), battleBg: 'boss', enc: null,
  rows: [
    '################',
    '###t########t###',
    '##............##',
    '##............##',
    '##..I......I..##',
    '##............##',
    '##.....,......##',
    '##............##',
    '##......,.....##',
    '##..I......I..##',
    '##............##',
    '##............##',
    '#######..#######',
    '#######..#######',
    '#######^^#######',
    '################',
  ],
  events: [
    chest(2, 2, 'hipotion'),
    chest(13, 2, 'starear'),
    chest(2, 11, 'potion'),
    chest(13, 11, 'ether'),
    ...[7, 8].map(x => ({ x, y: 14, trigger: 'touch', through: true, run: () => transfer('chaabo2', 3, 27, 'right', { sfx: 'stairs' }) })),
    // ボスとディーン
    { id: 'mummy', x: 7, y: 5, sprite: 'mummy', dir: 'down', cond: () => !Game.flag('bossDone'), trigger: 'action', run: () => {} },
    { id: 'dean', x: 7, y: 7, sprite: 'dean', dir: 'up', cond: () => !Game.flag('bossDone'), trigger: 'action', run: () => {} },
    // ボスイベント
    ...[5, 6, 7, 8, 9, 10].map(x => ({
      x, y: 10, trigger: 'touch', through: true, cond: () => !Game.flag('bossDone'),
      run: bossEvent,
    })),
  ],
};

async function bossEvent() {
  const p = Field.player;
  Snd.stopBgm(0.5);
  Snd.se('slash'); flash('#fff', 0.5);
  await wait(10);
  await balloon('player', '！');
  // ルーシを ディーンの うしろまで
  while (p.x !== 7) await walk('player', p.x < 7 ? 'right' : 'left', 1);
  turn('player', 'up');
  while (p.y > 9) await walk('player', 'up', 1);
  await wait(10);
  await say('ディーン', 'なかなか やるな！ サンドマミー！\nだが しかし！ この オレが……');
  // バキッ
  await walk('mummy', 'down', 1, 4);
  Snd.se('hit'); shake(4, 16); flash('#fff', 0.6);
  const d = Field.ev('dean');
  await knockback(d, 'down');
  await walk('mummy', 'up', 1, 1);
  turn('mummy', 'down');
  await wait(20);
  await say('ディーン', 'って 人の 話は きけーっ!!\nいてえっ バカ!!');
  await say('ルーシ', '……。');
  await wait(10);
  turn('dean', 'down');
  await wait(16);
  await say('ディーン', 'ん？ なんだ？ 君は。');
  await say('ルーシ', 'え？ あ……いや その、\nあなたを たすけに……');
  await say('ディーン', 'なに!? よけいな まね するな！\nこいつは オレの てきだ！\n子供の たすけは いらない！');
  await balloon('player', '💢');
  await say('ルーシ', 'あ！ なにそれ！ ひど～い!!\nいっとくけど、あなたより\nわたしの ほうが 強いわよ！');
  await say('ディーン', 'なにい!?\nじゃあ 君の 強さって やつを\nみせて もらおうじゃないか!!');
  turn('dean', 'up');
  Snd.se('roar'); shake(5, 30);
  await wait(30);
  // ディーンを なかまに（ノートより）
  Game.join('dean', Math.max(5, Game.leader().lv + 1));
  const res = await battle(['mummy'], { boss: true, bgm: 'boss', noEscape: true, bg: 'boss' });
  if (res !== 'win') return;
  // サンドマミーを けす
  Game.setFlag('mummyDown');
  Field.ev('mummy').hidden = true;
  await wait(20);
  await say('ルーシ', 'ふう、やったぁ！');
  turn('dean', 'down');
  await wait(10);
  await say('ディーン', 'う～ん。サンドマミーも この ていどか……。\nまた 強い やつを さがすか……。');
  turn('player', 'up');
  await say('ルーシ', 'なに？ なんで 強い やつって のを\nさがしてんの？');
  await say('ディーン', '剣の しゅぎょうの ためさ。\nオレは 強く なりたい！');
  await say('ルーシ', '……。');
  await say('ディーン', 'な、なんだ？');
  await say('ルーシ', 'ね、わたしも つれてってよ！');
  await balloon('dean', '！');
  await say('ディーン', 'な、なにい!?');
  await say('ルーシ', 'なんか おもしろそう だし！\nね！ おねがい！');
  await balloon('dean', '…');
  await say('ディーン', '…………。');
  await say('ルーシ', 'えっ？');
  await say('ディーン', '君、ここいらの じゅうにんか？');
  await say('ルーシ', 'うん。');
  await say('ディーン', 'ここらへんの 村とか よく しらなくてさ。\nあんない してくれよ。');
  await balloon('player', '♪');
  await say('ルーシ', 'わーい！ いいよ！\nじゃあ まず いくとこは\nししょうの いえに きまり！\nさあ いこう！ すぐ いこう！');
  await say('ディーン', 'よし！ そういえば\nじこしょうかいが まだだったな。\nオレは ディーン。よろしくな。');
  await say('ルーシ', 'わたしは ルーシ！ よろしくね！');
  Snd.se('levelup');
  await narrate('ディーンが なかまに くわわった！');
  Field.ev('dean').hidden = true;
  // 画面、ゆっくりと黒く
  await fadeOut(90);
  await wait(30);
  await say('ディーン', '……オレに ほれるなよ。');
  await wait(20);
  Snd.se('slap'); shake(6, 18); flash('#fff', 0.8);
  await wait(30);
  await say('ルーシ', 'だれが ほれるかーっ!!');
  await wait(20);
  // スイッチ２ ON → ばしょいどう
  Game.setFlag('bossDone');
  await transfer('world', 8, 22, 'down', { fadeOut: 1, sfx: null, afterIn: afterBossWorld });
}

async function afterBossWorld() {
  await wait(20);
  await say('ディーン', 'いてて……。\nで、ししょうの いえって どこなんだ？');
  await say('ルーシ', 'ひがしの ミントの村だよ！\nはしを わたって すぐ！');
}

async function knockback(ev, dir) {
  const [dx, dy] = DIRS[dir];
  for (let i = 1; i <= 8; i++) { ev.offX = dx * i * 2; ev.offY = dy * i * 2; ev.jumpY = -Math.sin(i / 8 * Math.PI) * 6; await wait(1); }
  ev.x += dx; ev.y += dy; ev.offX = 0; ev.offY = 0; ev.jumpY = 0;
}

// ============================================================
//  ワールドマップ（ミルテ地方）
// ============================================================
MAPS.world = {
  tileset: 'world', bgm: 'world', battleBg: 'field', enc: 'world', encRate: [24, 48],
  rows: [
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    '~~~~~~MMMMMMMMMMMMMMMMMMMMMMMMMMMMM~~~~~',
    '~~~~~~MMMMMMMMMMMMMMKMMMMMMMMMMMMMM~~~~~',
    '~~~~~~MMMMMMMMMMMMMM=MMMMMMMMMMMMMM~~~~~',
    '~~~~~~MMMMMMMMMMMMMM=MMMMMMMMMMMMMM~~~~~',
    '~~~~~~MMMMMMMMMMMMMM=MMMMMMMMMMMMMM~~~~~',
    '~~~~~~MM.MMMMMMMMMMM=MMMMMMMMMMM~~~~~~~~',
    '~~~~~~~~FF...-......=.......FFFFF~~~~~~~',
    '~~~~~~~FFFFF.-......=.......FFFFFFF.~~~~',
    '~~~~~~FFFFFF.-......=.......FFFFFFF.~~~~',
    '~~~~.FFFFFFF.-......=...............~~~~',
    '~~~....FFF...-......=................~~~',
    '~~~,,,,,,,,,,-......=.................~~',
    '~~~,,,,,,,,,,--.....=.................~~',
    '~~~,,,,,,,,,,.-.....=======V.....FFF..~~',
    '~~~,,,,,,,,,,.-.....=............FFF..~~',
    '~~.,,,,,,,,,,.-.....=............FFF..~~',
    '~~.,,,,,,,,,,.-.....=............FFF..~~',
    '~~~,,,,,,,,,,.-.....=............FFF..~~',
    '~~~~~,,,,,,,,--.....=.................~~',
    '~~~~~,,,,,,,,-......=................~~~',
    '~~~~~,,,C====h=======......FFF......~~~~',
    '~~~~~~,,,,,,,-...........FFFFFFF..~~~~~~',
    '~~~~~~~,,,,,,-...........FFFFFFF.~~~~~~~',
    '~~~~~~~~,,,,,-...........FFFFFFF~~~~~~~~',
    '~~~~~~~~~,,,,-.............FFF..~~~~~~~~',
    '~~~~~~~~~~~~.-.................~~~~~~~~~',
    '~~~~~~~~~~~~~~~~..~~......~~~~~~~~~~~~~~',
    '~~~~~~~~~~~~~~~~~~~~~~..~~~~~~~~~~~~~~~~',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
  ],
  events: [
    { x: 8, y: 21, trigger: 'touch', through: true, run: () => transfer('chaabo1', 6, 2, 'down', { sfx: 'stairs' }) },
    { x: 27, y: 14, trigger: 'touch', through: true, run: () => transfer('village', 15, 21, 'up', { sfx: null }) },
    npc(20, 6, 'soldier', 'down', async () => {
      await say('へいし', 'ここから きたは ノルド王国。\nいまは 「ぼうくん」と よばれる 王が\nおさめている。');
      await say('へいし', 'よそものは とおせないな。\nかえった かえった！');
      if (withDean()) await say('ディーン', '……ノルド王国、か。');
    }),
  ],
};

// ============================================================
//  ミントの村
// ============================================================
MAPS.village = {
  tileset: 'town', bgm: 'village', enc: null,
  rows: [
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    'TT*.T.......TTTTTT..........*T',
    'T*.........PPPPPPPP....b....*T',
    'T..........PPPPPPPP..........T',
    'T...b....*.wnwwwwnw.*.....b..T',
    'T..........wwwdwwww..........T',
    'T.fff.........==.............T',
    'T..RRRRRR......=.....BBBBBB..T',
    'T..RRRRRR.k....=.....BBBBBB..T',
    'T..wnwwIw.x....=...k.wAwwnwT.T',
    'TT.wwdwww......=.....wwwdwwT.T',
    'TT...=.........=........=....T',
    'T....=====================...T',
    'T.......**.....=..o..........T',
    'T.*............=......~~~~...T',
    'T..GGGGGGG..T..=......~~~~~~.T',
    'T..GGGGGGG.....=.....~~~~~~..T',
    'T..wnwYwnw.k...=..T....~~~...T',
    'T..wwwdwww.....=.............T',
    'T.....=........=.........*...T',
    'T.....==========............bT',
    'T*.........b...=...b.......**T',
    'TTTTTTTTTTTTTT===TTTTTTTTTTTTT',
    'TTTTTTTTTTTTTT===TTTTTTTTTTTTT',
  ],
  events: [
    door(14, 5, 'rhouse', 6, 8, 'up'),
    door(5, 10, 'shopItem', 4, 6, 'up'),
    door(24, 10, 'shopArms', 4, 6, 'up'),
    door(6, 18, 'inn', 5, 6, 'up'),
    ...[14, 15, 16].map(x => ({ x, y: 23, trigger: 'touch', through: true, run: () => transfer('world', 27, 15, 'down', { sfx: null }) })),
    npc(16, 19, 'man', 'down', async () => {
      if (!Game.flag('chapterDone')) {
        await say('むらびと', 'ミントの村へ ようこそ！\n……って、ルーシちゃんか。');
        await say('むらびと', 'どこへ いってたんだい？\nラーハルトさまが さがしてたよ。\nいえは 村の いちばん おくだ。');
      } else {
        await say('むらびと', 'たびに でるんだって？\nルーシちゃんも おおきく なったなあ。');
      }
    }, { move: 'random' }),
    npc(9, 14, 'woman', 'down', async () => {
      if (withDean() && !Game.flag('womanDean')) {
        Game.setFlag('womanDean');
        await say('むすめ', 'あら、ルーシ。\nそちらの すてきな かたは どなた？');
        await say('ディーン', '……ディーンだ。');
        await say('むすめ', 'まあ、クールね！');
        await balloon('player', '💢');
        return;
      }
      await say('むすめ', 'チャーボの いせきって、\nむかし さばくの 王さまの おはか だったって\nおばあちゃんが いってたわ。');
    }, { move: 'random' }),
    npc(19, 15, 'kid', 'left', async () => {
      await say('こども', 'ルーシねえちゃん、\nまた りょうり しっぱい したって ほんと？');
      await say('こども', 'きのうの スープ、\nむらさきいろ だったよね！');
      await say('ルーシ', 'う、うるさいなあ！\nあじは わるくなかったでしょ！');
    }, { move: 'random' }),
    npc(20, 19, 'girl', 'up', async () => {
      await say('おんなのこ', 'ルーシおねえちゃんって、\nうみが きらいなんでしょ？');
      await say('おんなのこ', 'およげない からって\nママが いってたよ！');
      await say('ルーシ', '……ないしょに してって いったのに。');
    }),
    npc(11, 13, 'oldwoman', 'down', async () => {
      await say('おばあさん', 'きたの ノルド王国では、\nぼうくんに さからう\n「レジスタンス」が いるそうな……。');
      await say('おばあさん', 'その リーダーは、まだ\n子供だと いう うわさじゃ。');
    }),
    npc(3, 12, 'oldman', 'right', async () => {
      await say('おじいさん', 'さいきん ひがしの もりで、\nくろい はだの エルフを みた\nと いう ものが おってな。');
      await say('おじいさん', 'ダークエルフ……いや、\nまぞくの けはいも した とか。\nぶっそうな よの なかじゃ。');
    }),
  ],
};

// ============================================================
//  家の中
// ============================================================
MAPS.rhouse = {
  tileset: 'interior', bgm: 'house', enc: null,
  rows: [
    '##############',
    '#SSnS##F##nSS#',
    '#............#',
    '#.TT.....rrr.#',
    '#.......rrrr.#',
    '#.......rrrr.#',
    '#B...........#',
    '#B......p..l.#',
    '#............#',
    '######mm######',
    '##############',
  ],
  events: [
    ...[6, 7].map(x => ({ x, y: 9, trigger: 'touch', through: true, run: () => transfer('village', 14, 6, 'down', { sfx: 'door' }) })),
    npc(10, 4, 'raharuto', 'down', raharutoTalk, { id: 'raharuto' }),
    {
      x: 1, y: 6, trigger: 'action', run: async () => {
        const r = await ask('ルーシ', 'わたしの ベッドだ。\nすこし やすんで いこうかな？');
        if (r !== 0) return;
        await fadeOut(30); Snd.se('heal'); Game.recoverAll(); await wait(40); await fadeIn(30);
        await narrate('ぐっすり ねむった。\nＨＰと ＭＰが かいふくした！');
      },
    },
    { x: 1, y: 1, trigger: 'action', run: () => narrate('まどうしょが ぎっしり つまっている。\nルーシには まだ むずかしそうだ……。') },
    { x: 2, y: 1, trigger: 'action', run: () => narrate('『はじめての まほう』\n……ルーシが ちいさいころに よんだ ほんだ。') },
    { x: 11, y: 1, trigger: 'action', run: () => narrate('『せかいの ちり』\nノルド王国、シーナの みなと……\nしらない 地名が たくさん のっている。') },
    { x: 12, y: 1, trigger: 'action', run: () => narrate('『やさしい りょうり』\n……なぜか ページが こげている。') },
    { x: 7, y: 1, trigger: 'action', run: () => narrate('だんろの ひが あたたかい。') },
  ],
};

async function raharutoTalk() {
  if (Game.flag('chapterDone')) {
    await say('ラーハルト', 'たびの したくが できたら、\nいつでも でかけるが よい。');
    await say('ラーハルト', 'つかれたら いつでも かえって くるのじゃぞ。\nここは おまえの いえなのじゃから。');
    return;
  }
  Snd.bgm('sad');
  await say('ラーハルト', 'ルーシ！\nいったい どこへ いって おったのじゃ！');
  await say('ルーシ', 'えへへ……。\nチャーボの いせきで、\nサンドマミーを たおして きたの！');
  await balloon('raharuto', '！');
  await say('ラーハルト', 'なんと……！\nひとりで あの いせきへ いったのか！\nまったく、おまえと いう こは……。');
  await say('ルーシ', 'ひとりじゃ ないよ。\nディーンも いっしょ だったの。');
  await say('ディーン', '……どうも。ディーンだ。');
  await wait(20);
  await say('ラーハルト', 'ふむ……。');
  await balloon('raharuto', '…');
  await say('ラーハルト', 'その 剣の かまえ……。\nおぬし、ただの たびびとでは\nなさそうじゃな。');
  await say('ディーン', '…………。');
  await say('ラーハルト', 'まあ よい。\nルーシが せわに なったようじゃな。\nれいを いうぞ。');
  await say('ルーシ', 'ねえ ししょう！\nわたし、ディーンと たびに でる！');
  await balloon('raharuto', '！');
  await say('ラーハルト', 'な、なんじゃと!?');
  await say('ルーシ', 'もう 子供じゃ ないもん！\nサンドマミーだって たおしたんだから！');
  await wait(30);
  await say('ラーハルト', '……………。');
  await say('ラーハルト', '……そうか。\nいつか この日が くるとは\nおもって おったが……。');
  await say('ラーハルト', 'ルーシ。\nおまえが いつも もっている その宝石……\nそれは おまえの おやの かたみじゃ。');
  await say('ルーシ', 'うん。しってるよ。');
  await say('ラーハルト', 'せかいを みて まわれば、いつか\nおまえの おやの ことも\nわかるかも しれん。');
  await say('ラーハルト', 'じゃが……どんな こたえが まって いても、\nおまえは おまえじゃ。\nそれを わすれるでないぞ。');
  await say('ルーシ', '……？\nへんな ししょう。');
  await say('ラーハルト', 'ディーンどの。\nこの こを たのみましたぞ。');
  await say('ディーン', '……ああ。まかせて おけ。');
  await wait(20);
  // 宝石がひかる
  Snd.se('sparkle');
  for (let i = 0; i < 3; i++) { flash('#ff5070', 0.45); await wait(16); }
  await balloon('player', '！');
  await say('ルーシ', 'あれ？\n宝石が……ひかってる……？');
  await wait(30);
  Game.setFlag('chapterDone');
  await chapterEnd();
}

MAPS.shopItem = {
  tileset: 'interior', bgm: 'village', enc: null,
  rows: [
    '##########',
    '#SSnSSnSS#',
    '#..p..p..#',
    '#=======.#',
    '#........#',
    '#k......x#',
    '#........#',
    '####mm####',
    '##########',
  ],
  events: [
    ...[4, 5].map(x => ({ x, y: 7, trigger: 'touch', through: true, run: () => transfer('village', 5, 11, 'down', { sfx: 'door' }) })),
    npc(4, 2, 'merchant', 'down', () => shop('item', 'どうぐや')),
    npc(7, 5, 'woman', 'left', async () => {
      await say('おきゃく', 'ポーションは いくつ あっても こまらないわ。\nいせきに いくなら たくさん かっていきなさい。');
    }),
  ],
};

MAPS.shopArms = {
  tileset: 'interior', bgm: 'village', enc: null,
  rows: [
    '##########',
    '#SSnFFnSS#',
    '#..x..k..#',
    '#=======.#',
    '#........#',
    '#x......k#',
    '#........#',
    '####mm####',
    '##########',
  ],
  events: [
    ...[4, 5].map(x => ({ x, y: 7, trigger: 'touch', through: true, run: () => transfer('village', 24, 11, 'down', { sfx: 'door' }) })),
    npc(4, 2, 'smith', 'down', () => shop('arms', 'ぶきや')),
  ],
};

MAPS.inn = {
  tileset: 'interior', bgm: 'house', enc: null,
  rows: [
    '############',
    '#n##F##nS#S#',
    '#..........#',
    '#=====.....#',
    '#.......BB.#',
    '#.p.....BB.#',
    '#......T...#',
    '#####mm#####',
    '############',
  ],
  events: [
    ...[5, 6].map(x => ({ x, y: 7, trigger: 'touch', through: true, run: () => transfer('village', 6, 19, 'down', { sfx: 'door' }) })),
    npc(3, 2, 'innkeeper', 'down', async () => {
      const r = await ask('やどや', 'いらっしゃい！\nひとばん １０Ｇだよ。とまって いくかい？');
      if (r !== 0) { await say('やどや', 'また どうぞ！'); return; }
      if (Game.gold < 10) { Snd.se('buzzer'); await say('やどや', 'おや、おかねが たりないみたいだね。'); return; }
      Game.gold -= 10;
      Snd.stopBgm(0.5);
      await fadeOut(40);
      Snd.se('save');
      Game.recoverAll();
      await wait(80);
      await fadeIn(40);
      Snd.bgm('house', { restart: true });
      await say('やどや', 'おはよう！ よく ねむれたかい？\nいってらっしゃい！');
    }),
    crystal(10, 5),
  ],
};
