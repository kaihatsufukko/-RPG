'use strict';
// ============================================================
//  sprites.js — ドット絵データ
//  キャラは「からだ＋かお＋かみ＋かざり」を重ねて自動でふちどりする
// ============================================================

// 行データの開始位置をずらすヘルパー
const L = (y, rows, x = 0) => ({ y, x, rows });

// ---------- かお（16x24 のうち 0〜11行） ----------
const HEAD = {
  down: L(3, [
    '....ssssssss....',
    '...ssssssssss...',
    '...ssssssssss...',
    '...ssssssssss...',
    '...sseesseess...',
    '...sseissiess...',
    '...SssssssssS...',
    '....SssssssS....',
    '......SSSS......',
  ]),
  up: L(3, [
    '....ssssssss....',
    '...ssssssssss...',
    '...ssssssssss...',
    '...ssssssssss...',
    '...ssssssssss...',
    '...ssssssssss...',
    '...SssssssssS...',
    '....SssssssS....',
    '......SSSS......',
  ]),
  left: L(3, [
    '.....sssssss....',
    '....ssssssss....',
    '...sssssssss....',
    '...sssssssss....',
    '...seessssss....',
    '...seisssss.....',
    '...Sssssssss....',
    '....SSsssss.....',
    '......SSS.......',
  ]),
};
// 目をとじた顔（ししょう・おばあさん用）
const HEAD_CLOSED = {
  down: L(3, [
    '....ssssssss....',
    '...ssssssssss...',
    '...ssssssssss...',
    '...ssssssssss...',
    '...ssssssssss...',
    '...sseesseess...',
    '...SssssssssS...',
    '....SssssssS....',
    '......SSSS......',
  ]),
  up: HEAD.up,
  left: L(3, [
    '.....sssssss....',
    '....ssssssss....',
    '...sssssssss....',
    '...sssssssss....',
    '...ssssssss.....',
    '...seesssss.....',
    '...Sssssssss....',
    '....SSsssss.....',
    '......SSS.......',
  ]),
};

// ---------- からだ ----------
// pants: ズボン型 / robe: ローブ・ワンピース型
const BODY = {
  pants: {
    down0: L(12, [
      '....cccccccc....',
      '...cccccccccc...',
      '...cCccccccCc...',
      '...cCccccccCc...',
      '...sCccccccCs...',
      '...saaaaaaaas...',
      '....pppppppp....',
      '....pppPPppp....',
      '....ppp..ppp....',
      '....bbb..bbb....',
      '....bbB..Bbb....',
    ]),
    down1: L(12, [
      '....cccccccc....',
      '...cccccccccc...',
      '...cCccccccCc...',
      '...sCccccccCc...',
      '...sCccccccCs...',
      '....aaaaaaaas...',
      '....pppppppp....',
      '....ppp..ppp....',
      '....ppp..bbb....',
      '....bbb..bbB....',
      '....bbB.........',
    ]),
    up0: L(12, [
      '....cccccccc....',
      '...cccccccccc...',
      '...cCccccccCc...',
      '...cCccccccCc...',
      '...sCccccccCs...',
      '...saaaaaaaas...',
      '....pppppppp....',
      '....pppPPppp....',
      '....ppp..ppp....',
      '....bbb..bbb....',
      '....Bbb..bbB....',
    ]),
    up1: L(12, [
      '....cccccccc....',
      '...cccccccccc...',
      '...cCccccccCc...',
      '...sCccccccCc...',
      '...sCccccccCs...',
      '....aaaaaaaas...',
      '....pppppppp....',
      '....ppp..ppp....',
      '....ppp..bbb....',
      '....bbb..Bbb....',
      '....Bbb.........',
    ]),
    left0: L(12, [
      '.....cccccc.....',
      '.....cccccc.....',
      '.....cCCccc.....',
      '.....cCCccc.....',
      '.....cCCccc.....',
      '.....asSaaa.....',
      '.....pppppp.....',
      '......pppp......',
      '......pPpp......',
      '.....bbbbb......',
      '.....bbbbB......',
    ]),
    left1: L(12, [
      '.....cccccc.....',
      '.....cccccc.....',
      '.....CCcccc.....',
      '....CCccccc.....',
      '....sSccccc.....',
      '.....aaaaaa.....',
      '.....pppppp.....',
      '....pppPppp.....',
      '...ppp..Pppp....',
      '..bbb.....bbb...',
      '..bbbB....bbbB..',
    ]),
    left2: L(12, [
      '.....cccccc.....',
      '.....cccccc.....',
      '.....cccCCc.....',
      '.....ccccCCc....',
      '.....cccccSs....',
      '.....aaaaaa.....',
      '.....pppppp.....',
      '.....ppPppp.....',
      '....pppPPpp.....',
      '...bbb...bbb....',
      '...bbbB..bbbB...',
    ]),
    atk: L(12, [
      '....cccccc......',
      '.sSCCcccccc.....',
      '....cccccc......',
      '....cccccc......',
      '....cccccc......',
      '....aaaaaa......',
      '....pppppp......',
      '...pppPpppp.....',
      '..ppp....ppp....',
      '.bbb......bbb...',
      '.bbbB.....bbbB..',
    ]),
    cast: {
      ...L(12, [
        '.....cccccc.....',
        '.....cccccc.....',
        '.....cccccc.....',
        '.....cccccc.....',
        '.....cccccc.....',
        '.....aaaaaa.....',
        '.....pppppp.....',
        '.....pp..pp.....',
        '....ppp..ppp....',
        '...bbb...bbb....',
        '...bbbB..bbbB...',
      ]),
      front: L(7, [
        '.ss.............',
        '.sSs............',
        '..CC............',
        '..cCC...........',
        '...cCC..........',
        '....cC..........',
      ]),
    },
    kneel: L(15, [
      '.....cccccc.....',
      '.....cCCccc.....',
      '.....cCCccc.....',
      '.....asSaaa.....',
      '....pppppp......',
      '..ppppp.pppp....',
      '..pp....pppbb...',
      '.bbb.....pPbbB..',
    ]),
  },
  robe: {
    down0: L(12, [
      '....cccccccc....',
      '...cccccccccc...',
      '...cCccccccCc...',
      '...cCccccccCc...',
      '...sCccccccCs...',
      '...sCcaaaacCs...',
      '....cccccccc....',
      '....cccCcccc....',
      '...cccccCcccc...',
      '...cccccccccc...',
      '...CCbb..bbCC...',
    ]),
    down1: L(12, [
      '....cccccccc....',
      '...cccccccccc...',
      '...cCccccccCc...',
      '...sCccccccCc...',
      '...sCccccccCs...',
      '....Ccaaaacs....',
      '....cccccccc....',
      '....cccCcccc....',
      '...ccccccCccc...',
      '...ccccccccCc...',
      '...CCbb...CCC...',
    ]),
    up0: L(12, [
      '....cccccccc....',
      '...cccccccccc...',
      '...cCccccccCc...',
      '...cCccccccCc...',
      '...sCccccccCs...',
      '...sCcaaaacCs...',
      '....cccccccc....',
      '....cccCcccc....',
      '...cccccCcccc...',
      '...cccccccccc...',
      '...CCCbbbbCCC...',
    ]),
    up1: L(12, [
      '....cccccccc....',
      '...cccccccccc...',
      '...cCccccccCc...',
      '...sCccccccCc...',
      '...sCccccccCs...',
      '....Ccaaaacs....',
      '....cccccccc....',
      '....cccCcccc....',
      '...ccccccCccc...',
      '...ccccccccCc...',
      '...CCCbb..CCC...',
    ]),
    left0: L(12, [
      '.....cccccc.....',
      '.....cccccc.....',
      '.....cCCccc.....',
      '.....cCCccc.....',
      '.....cCCccc.....',
      '.....asSaaa.....',
      '.....cccccc.....',
      '.....ccccccc....',
      '....cccccCcc....',
      '....ccccccCcc...',
      '...bbCCCCCCC....',
    ]),
    left1: L(12, [
      '.....cccccc.....',
      '.....cccccc.....',
      '.....CCcccc.....',
      '....CCccccc.....',
      '....sSccccc.....',
      '.....aaaaaa.....',
      '.....cccccc.....',
      '....ccccccc.....',
      '...ccccccCcc....',
      '..bbcccccccCc...',
      '..bbBCCCCCCCC...',
    ]),
    left2: L(12, [
      '.....cccccc.....',
      '.....cccccc.....',
      '.....cccCCc.....',
      '.....ccccCCc....',
      '.....cccccSs....',
      '.....aaaaaa.....',
      '.....cccccc.....',
      '.....ccccccc....',
      '....cccccCccc...',
      '....ccccccCccc..',
      '...bbCCCCCCCC...',
    ]),
  },
};

// ---------- かみがた・かざり ----------
const HAIR = {
  short: {
    down: L(1, [
      '.....hhhhhh.....',
      '...hhhhjjhhhh...',
      '..hhhhjjhhhhhh..',
      '..hhhhhhhhhhhh..',
      '..hhhhhhhhhhhh..',
      '..hhhHhhhhHhhh..',
      '..hH........Hh..',
      '..H..........H..',
    ]),
    up: L(1, [
      '.....hhhhhh.....',
      '...hhhhjjhhhh...',
      '..hhhhjjhhhhhh..',
      '..hhhhhhhhhhhh..',
      '..hhhhhhhhhhhh..',
      '..hhhhhhhhhhhh..',
      '..hhhhhhhhhhhh..',
      '..HhhhhhhhhhhH..',
      '...HhhhhhhhhH...',
      '....HHHHHHHH....',
    ]),
    left: L(1, [
      '......hhhhh.....',
      '....hhhhhhhhh...',
      '...hhjjhhhhhhh..',
      '..hhjjhhhhhhhh..',
      '..hhhhhhhhhhhh..',
      '..hhHhhhhhhhhh..',
      '..h.....hhhhhh..',
      '........hhhhhH..',
      '.........hhhH...',
      '..........HH....',
    ]),
  },
  // ルーシ：ツンツンのおおきな髪
  rushi: {
    down: L(1, [
      '..h..hh..hh..h..',
      '..hhhhhhhhhhhh..',
      '.hhhhhjjhhhhhhh.',
      'hhhhhjjhhhhhhhhh',
      '.hhhhhhhhhhhhhh.',
      '.hhhhHhhhhHhhhh.',
      'hhhH.H.hh.H.Hhhh',
      '.hH..........Hh.',
      '.hH..........Hh.',
      'hH............Hh',
      '.h............h.',
    ]),
    up: L(1, [
      '..h..hh..hh..h..',
      '..hhhhhhhhhhhh..',
      '.hhhhhjjhhhhhhh.',
      'hhhhhjjhhhhhhhhh',
      '.hhhhhhhhhhhhhh.',
      '.hhhhhhhhhhhhhh.',
      'hhhhhhhhhhhhhhhh',
      '.hhhhhhhhhhhhhh.',
      '.hhHhhhhhhhHhhh.',
      'hhH.hHhhhhH.hHhh',
      '.H..hH.hH..Hh.H.',
      '....H...H...H...',
    ]),
    left: L(1, [
      '.....h..hh..h...',
      '....hhhhhhhhhh..',
      '...hhjjhhhhhhhh.',
      '..hhjjhhhhhhhhhh',
      '.hhhhhhhhhhhhhh.',
      '..hhHhhhhhhhhhhh',
      '..hH....hhhhhhh.',
      '........hhhhhhhh',
      '.........hhhhhh.',
      '.........hhHhhhh',
      '..........hH.hH.',
    ]),
  },
  // ディーン：くろい長髪
  dean: {
    down: L(1, [
      '.....hhhhhh.....',
      '...hhhhjjhhhh...',
      '..hhhhjjhhhhhh..',
      '..hhhhhhhhhhhh..',
      '..hhhhhhhhhhhh..',
      '..hhhhhhHhhhhh..',
      '..hhH...hH..Hh..',
      '..hh........hh..',
      '..hh........hh..',
      '..hH........Hh..',
      '..H..........H..',
    ]),
    up: L(1, [
      '.....hhhhhh.....',
      '...hhhhjjhhhh...',
      '..hhhhjjhhhhhh..',
      '..hhhhhhhhhhhh..',
      '..hhhhhhhhhhhh..',
      '..hhhhhhhhhhhh..',
      '..hhhhhhhhhhhh..',
      '..hhhhhhhhhhhh..',
      '..hhhhhhhhhhhh..',
      '..hhhhhhhhhhhh..',
      '...hhhhhhhhhh...',
      '....hhhhhhhh....',
      '.....hhhhhh.....',
      '......HHHH......',
    ]),
    left: L(1, [
      '......hhhhh.....',
      '....hhhhhhhhh...',
      '...hhjjhhhhhhh..',
      '..hhjjhhhhhhhhh.',
      '..hhhhhhhhhhhhh.',
      '..hhhhHhhhhhhhh.',
      '..hH...hhhhhhhh.',
      '.......hhhhhhhh.',
      '........hhhhhhh.',
      '........hhhhhhh.',
      '.........hhhhhh.',
      '..........hhhhh.',
      '...........HHH..',
    ]),
  },
  long: {
    down: L(1, [
      '.....hhhhhh.....',
      '...hhhhjjhhhh...',
      '..hhhhjjhhhhhh..',
      '..hhhhhhhhhhhh..',
      '..hhhhhhhhhhhh..',
      '..hhhhhH.hhhhh..',
      '..hhH......Hhh..',
      '..hh........hh..',
      '..hh........hh..',
      '..hh........hh..',
      '..hH........Hh..',
      '..HH........HH..',
      '...H........H...',
    ]),
    up: L(1, [
      '.....hhhhhh.....',
      '...hhhhjjhhhh...',
      '..hhhhjjhhhhhh..',
      '..hhhhhhhhhhhh..',
      '..hhhhhhhhhhhh..',
      '..hhhhhhhhhhhh..',
      '..hhhhhhhhhhhh..',
      '..hhhhhhhhhhhh..',
      '..hhhhhhhhhhhh..',
      '..hhhhhhhhhhhh..',
      '..hhhhhhhhhhhh..',
      '...hhhhhhhhhh...',
      '...hhhhhhhhhh...',
      '....HhhhhhhH....',
      '.....HHHHHH.....',
    ]),
    left: L(1, [
      '......hhhhh.....',
      '....hhhhhhhhh...',
      '...hhjjhhhhhhh..',
      '..hhjjhhhhhhhhh.',
      '..hhhhhhhhhhhhh.',
      '..hhhHhhhhhhhhh.',
      '..hH...hhhhhhhh.',
      '.......hhhhhhhh.',
      '........hhhhhhh.',
      '........hhhhhhh.',
      '........hhhhhhh.',
      '.........hhhhhh.',
      '.........hhhhhh.',
      '..........HHHH..',
    ]),
  },
  bun: {
    down: L(1, [
      '......hhhh......',
      '.....hjjhhh.....',
      '...hhhhhhhhhh...',
      '..hhhjjhhhhhhh..',
      '..hhhhhhhhhhhh..',
      '..hhhhhhhhhhhh..',
      '..hh........hh..',
      '..h..........h..',
    ]),
    up: L(1, [
      '......hhhh......',
      '.....hjjhhh.....',
      '...hhhHHHHhhh...',
      '..hhhhhhhhhhhh..',
      '..hhhhhhhhhhhh..',
      '..hhhhhhhhhhhh..',
      '..hhhhhhhhhhhh..',
      '..hhhhhhhhhhhh..',
      '...HhhhhhhhhH...',
      '....HHHHHHHH....',
    ]),
    left: L(1, [
      '..........hhh...',
      '.........hhjhh..',
      '....hhhhhhhhhh..',
      '..hhjjhhhhhhhh..',
      '..hhhhhhhhhhhh..',
      '..hhhhhhhhhhhh..',
      '..h.....hhhhhh..',
      '........hhhhhH..',
      '.........hhhH...',
    ]),
  },
  bald: {
    down: L(5, [
      '..hh........hh..',
      '..hhh......hhh..',
      '..hH........Hh..',
      '..H..........H..',
    ]),
    up: L(4, [
      '...H........H...',
      '..hh........hh..',
      '..hhhhhhhhhhhh..',
      '..hhhhhhhhhhhh..',
      '..HhhhhhhhhhhH..',
      '...HhhhhhhhhH...',
      '....HHHHHHHH....',
    ]),
    left: L(5, [
      '.........hhhh...',
      '.........hhhhh..',
      '.........hhhhH..',
      '..........hhH...',
    ]),
  },
  mummy: {
    down: L(1, [
      '.....hhhhhh.....',
      '...hhxhhhhxhh...',
      '..hhhhhhxhhhhh..',
      '..hxhhhhhhhhxh..',
      '..hhhhxhhhhhhh..',
      '..hhhhhhhhhxhh..',
      '..hh........hh..',
      '..hx........xh..',
      '..hhxhhhhhhxhh..',
      '...hhhhxhhhhh...',
    ]),
    up: L(1, [
      '.....hhhhhh.....',
      '...hhxhhhhxhh...',
      '..hhhhhhxhhhhh..',
      '..hxhhhhhhhhxh..',
      '..hhhhxhhhhhhh..',
      '..hhhhhhhhhxhh..',
      '..hhxhhhhhhhhh..',
      '..hhhhhhhxhhhh..',
      '..hhhhxhhhhhhh..',
      '...hhhhhhxhhh...',
    ]),
    left: L(1, [
      '......hhhhh.....',
      '....hhxhhhhhh...',
      '...hhhhhxhhhhh..',
      '..hxhhhhhhhhxh..',
      '..hhhhxhhhhhhh..',
      '..hhhhhhhhxhhh..',
      '..h.....hhhhhh..',
      '..h.....hxhhhh..',
      '..hhxhhhhhhhhh..',
      '...hhhhxhhhh....',
    ]),
  },
};

const DECO = {
  // ルーシのペンダント（かたみの宝石）
  pendant: {
    front: {
      down0: L(13, ['.......gg.......']),
      down1: L(13, ['.......gg.......']),
    },
  },
  // ディーンのマント
  cape: {
    back: {
      down: L(12, [
        '...rrrrrrrrrr...',
        '..rrrrrrrrrrrr..',
        '..Rrrrrrrrrrrr..',
        '..Rrrrrrrrrrrr..',
        '..Rrrrrrrrrrrr..',
        '..Rrrrrrrrrrrr..',
        '..Rrrrrrrrrrrr..',
        '..RrrrrrrrrrrR..',
        '..RrrrrrrrrrrR..',
        '...RRRRRRRRRR...',
      ]),
      left: L(12, [
        '......rrrrr.....',
        '......rrrrrr....',
        '......rrrrrrr...',
        '.......rrrrrrr..',
        '.......rrrrrrr..',
        '........rrrrrrr.',
        '........rrrrrrr.',
        '.........rrrrrR.',
        '.........rrrrR..',
        '..........RRR...',
      ]),
      kneel: L(14, [
        '......rrrrr.....',
        '......rrrrrrr...',
        '.......rrrrrrr..',
        '.......rrrrrrrr.',
        '........rrrrrrr.',
        '........rrrrrrR.',
        '.........RRRRR..',
      ]),
    },
    front: {
      up: L(12, [
        '....rrrrrrrr....',
        '...rrrrrrrrrr...',
        '...rrrRrrRrrr...',
        '...rrrRrrRrrr...',
        '..rrrrRrrRrrrr..',
        '..rrrrRrrRrrrr..',
        '..rrrRrrrrRrrr..',
        '..rrrRrrrrRrrr..',
        '..rrRrrrrrrRrr..',
        '...RRRRRRRRRR...',
      ]),
    },
  },
  // まほうつかいの帽子とひげ（ししょう）
  wizard: {
    front: {
      down: [
        L(0, [
          '................',
          '........mMm.....',
          '......mmmM......',
          '.....mmmmmM.....',
          '....mmmmmmmM....',
          '.nnnnnnnnnnnnnn.',
          '..nnnnnnnnnnnn..',
        ]),
        L(6, [
          '..w..........w..',
          '..ww........ww..',
          '...ww......ww...',
          '...wwwwwwwwww...',
          '....wwwwwwww....',
          '....wwwwwwww....',
          '.....wwwwww.....',
          '......wWWw......',
          '.......ww.......',
        ]),
      ],
      up: [
        L(0, [
          '................',
          '.....mMm........',
          '......Mmmm......',
          '.....Mmmmmm.....',
          '....Mmmmmmmm....',
          '.nnnnnnnnnnnnnn.',
          '..nnnnnnnnnnnn..',
          '..wwwwwwwwwwww..',
          '..wwwwwwwwwwww..',
          '...wwwwwwwwww...',
          '....WwwwwwwW....',
        ]),
      ],
      left: [
        L(0, [
          '................',
          '...........Mmm..',
          '.........mmM....',
          '.......mmmmmM...',
          '.....mmmmmmmM...',
          '.nnnnnnnnnnnnn..',
          '...nnnnnnnnnn...',
        ]),
        L(6, [
          '.........wwww...',
          '.........wwww...',
          '..w.....wwww....',
          '..wwwwww........',
          '..wwwwwww.......',
          '...wwwwww.......',
          '....wwwww.......',
          '.....wwW........',
          '......w.........',
        ]),
      ],
    },
  },
  beard: {
    front: {
      down: L(9, [
        '...ww......ww...',
        '...wwwwwwwwww...',
        '....wwwwwwww....',
        '.....wwwwww.....',
        '......wWWw......',
      ]),
      left: L(9, [
        '..w.............',
        '..wwwwww........',
        '...wwwww........',
        '....wwww........',
        '.....ww.........',
      ]),
    },
  },
  apron: {
    front: {
      down: L(14, [
        '.....uuuuuu.....',
        '.....uuuuuu.....',
        '....uuuuuuuu....',
        '....uuuuuuuu....',
        '....uuuuuuuu....',
        '....uUuuuuUu....',
      ]),
      left: L(14, [
        '.....uuu........',
        '.....uuu........',
        '.....uuu........',
        '.....uuu........',
        '....uuuu........',
        '....uUuu........',
      ]),
    },
  },
  helmet: {
    front: {
      down: L(1, [
        '.....tttttt.....',
        '...ttttTTtttt...',
        '..tttttTTttttt..',
        '..tttttTTttttt..',
        '..tTTTTTTTTTTt..',
        '..T..........T..',
        '..t..........t..',
        '..T..........T..',
      ]),
      up: L(1, [
        '.....tttttt.....',
        '...ttttTTtttt...',
        '..tttttTTttttt..',
        '..tttttTTttttt..',
        '..tttttTTttttt..',
        '..tTTTTTTTTTTt..',
        '..tttttttttttt..',
        '..TtttttttttT...',
        '...TTTTTTTTT....',
      ]),
      left: L(1, [
        '......ttttt.....',
        '....tttTTtttt...',
        '...ttttTTttttt..',
        '..tttttTTttttt..',
        '..TTTTTTTTTTTt..',
        '........Tttttt..',
        '........tttttT..',
        '.........TTTT...',
      ]),
    },
  },
  // ミイラのほうたい
  wraps: {
    front: {
      down: L(12, [
        '................',
        '....x.....x.....',
        '......x......x..',
        '...x......x.....',
        '........x.......',
        '................',
        '.....x....x.....',
        '................',
        '....x.....x.....',
      ]),
      left: L(12, [
        '................',
        '.......x........',
        '.....x....x.....',
        '........x.......',
        '......x.........',
        '................',
        '.......x........',
        '................',
        '......x.........',
      ]),
    },
  },
};

// ポーズ → 向き・頭のずれ
const POSE_INFO = {
  down0: ['down', 0, 0], down1: ['down', 0, 0],
  up0: ['up', 0, 0], up1: ['up', 0, 0],
  left0: ['left', 0, 0], left1: ['left', 0, 0], left2: ['left', 0, 0],
  atk: ['left', -1, 1], cast: ['left', 0, 0], kneel: ['left', 0, 3],
};

// ---------- キャラクター定義 ----------
const SKIN = { s: '#f8c8a0', S: '#d89870', e: '#28203a', i: '#5a78d0' };
const CHARS = {
  rushi: {
    body: 'pants', hair: 'rushi', deco: ['pendant'],
    pal: {
      ...SKIN, i: '#3a8ad0',
      h: '#f08a30', H: '#b84e18', j: '#ffc878',
      c: '#f4ecd8', C: '#c8b48c', a: '#d83848',
      p: '#3a5aa8', P: '#283c78', b: '#8a5430', B: '#5a3420', g: '#ff3858',
    },
  },
  dean: {
    body: 'pants', hair: 'dean', deco: ['cape'],
    pal: {
      ...SKIN, i: '#a83040',
      h: '#2c2c48', H: '#181828', j: '#5a5a88',
      c: '#5a6478', C: '#3a4256', a: '#a88a48',
      p: '#3a3448', P: '#262234', b: '#4a3428', B: '#2e2018',
      r: '#a82838', R: '#701828',
    },
  },
  raharuto: {
    body: 'robe', hair: null, head: 'closed', deco: ['wizard'],
    pal: {
      ...SKIN,
      c: '#6a4ab8', C: '#46308a', a: '#e8c048',
      b: '#5a3c28', m: '#6a4ab8', M: '#46308a', n: '#e8c048',
      w: '#f4f0f8', W: '#b8b0c8',
    },
  },
  man: {
    body: 'pants', hair: 'short',
    pal: {
      ...SKIN,
      h: '#7a4a28', H: '#4e2c18', j: '#a87048',
      c: '#4a9a5a', C: '#2e6a3c', a: '#6a4a2a',
      p: '#7a5a3a', P: '#523a24', b: '#3a2a1e', B: '#22180e',
    },
  },
  woman: {
    body: 'robe', hair: 'long',
    pal: {
      ...SKIN, i: '#3a8a5a',
      h: '#e8c058', H: '#b0882c', j: '#fff0a0',
      c: '#d85a78', C: '#a0384e', a: '#f4e0b0', b: '#6a3a2a',
    },
  },
  oldwoman: {
    body: 'robe', hair: 'bun', head: 'closed',
    pal: {
      ...SKIN,
      h: '#c8c8d4', H: '#8a8a9c', j: '#f0f0f8',
      c: '#7a5a8a', C: '#523a60', a: '#c8a060', b: '#4a3428',
    },
  },
  oldman: {
    body: 'robe', hair: 'bald', head: 'closed', deco: ['beard'],
    pal: {
      ...SKIN,
      h: '#d0d0dc', H: '#9090a4', w: '#e8e8f0', W: '#a8a8b8',
      c: '#8a6a48', C: '#5e4630', a: '#3a6a3a', b: '#4a3428',
    },
  },
  kid: {
    body: 'pants', hair: 'short', short: true,
    pal: {
      ...SKIN,
      h: '#3a2a20', H: '#22160e', j: '#6a4a38',
      c: '#e8c040', C: '#b08a20', a: '#c05030',
      p: '#4a6aa8', P: '#2e4878', b: '#6a3a24', B: '#40220e',
    },
  },
  girl: {
    body: 'robe', hair: 'long', short: true,
    pal: {
      ...SKIN,
      h: '#a85a30', H: '#703818', j: '#d88850',
      c: '#58a8d8', C: '#3878a8', a: '#f4f4f4', b: '#a04050',
    },
  },
  merchant: {
    body: 'pants', hair: 'short', deco: ['apron'],
    pal: {
      ...SKIN,
      h: '#5a3a28', H: '#3a2418', j: '#8a6040',
      c: '#3a7ac0', C: '#285890', a: '#6a4a2a',
      p: '#4a3a30', P: '#30241c', b: '#3a2a1e', B: '#22180e',
      u: '#f4f0e4', U: '#c8c0ac',
    },
  },
  smith: {
    body: 'pants', hair: 'bald', deco: ['apron', 'beard'],
    pal: {
      ...SKIN, s: '#e0a878', S: '#b07850',
      h: '#5a3020', H: '#3a1c10', w: '#7a4028', W: '#5a2c18',
      c: '#a84a3a', C: '#783226', a: '#3a2a20',
      p: '#3a3440', P: '#26222c', b: '#2a201a', B: '#18120e',
      u: '#7a5a3a', U: '#523c24',
    },
  },
  innkeeper: {
    body: 'robe', hair: 'long', deco: ['apron'],
    pal: {
      ...SKIN,
      h: '#8a3a28', H: '#5a2216', j: '#b86a48',
      c: '#4a8a6a', C: '#2e5e48', a: '#f4f0e4', b: '#4a3428',
      u: '#f4f0e4', U: '#c8c0ac',
    },
  },
  soldier: {
    body: 'pants', hair: null, deco: ['helmet'],
    pal: {
      ...SKIN,
      t: '#b8c0d0', T: '#7a8298',
      c: '#8a92a8', C: '#5a6278', a: '#a87a38',
      p: '#4a4a6a', P: '#32324a', b: '#3a3030', B: '#221c1c',
    },
  },
  mummy: {
    body: 'pants', hair: 'mummy', deco: ['wraps'],
    pal: {
      s: '#d8c8a0', S: '#a89470', e: '#ff3020', i: '#ffb040',
      h: '#e0d0a8', x: '#8a7450',
      c: '#d8c8a0', C: '#a89470', a: '#8a7450',
      p: '#c8b890', P: '#988460', b: '#a89470', B: '#7a6648',
    },
  },
};

// ============================================================
//  組み立て
// ============================================================
const SPR = {
  chars: {},   // name -> { down:[f0,f1,f2], up:[...], left:[...], right:[...], atk, cast, kneel, dead, battle... }
  objs: {},
  enemies: {},
  icons: {},

  stamp(grid, layer, pal, dx = 0, dy = 0) {
    if (!layer) return;
    const list = Array.isArray(layer) ? layer : [layer];
    for (const l of list) {
      for (let j = 0; j < l.rows.length; j++) {
        const row = l.rows[j];
        const y = l.y + j + dy;
        if (y < 0 || y >= grid.length) continue;
        for (let i = 0; i < row.length; i++) {
          const ch = row[i];
          if (ch === '.' || ch === ' ') continue;
          if (!pal[ch]) continue;
          const x = (l.x || 0) + i + dx;
          if (x < 0 || x >= 16) continue;
          grid[y][x] = ch;
        }
      }
    }
  },

  composePose(def, pose) {
    const [dir, hdx, hdy] = POSE_INFO[pose];
    const grid = Array.from({ length: 24 }, () => Array(16).fill('.'));
    const body = BODY[def.body];
    let b = body[pose] || body[dir + '0'];
    const pal = def.pal;
    const decos = (def.deco || []).map(n => DECO[n]);
    const pick = (set) => set && (set[pose] || set[dir]);
    // うしろ
    for (const d of decos) this.stamp(grid, pick(d.back), pal);
    // からだ
    this.stamp(grid, b, pal);
    // かお
    const heads = def.head === 'closed' ? HEAD_CLOSED : HEAD;
    this.stamp(grid, heads[dir], pal, hdx, hdy);
    // かみ
    if (def.hair) this.stamp(grid, HAIR[def.hair][dir], pal, hdx, hdy);
    // まえ
    for (const d of decos) {
      const f = pick(d.front);
      if (!f) continue;
      const headish = (d === DECO.wizard || d === DECO.beard || d === DECO.helmet);
      this.stamp(grid, f, pal, headish ? hdx : 0, headish ? hdy : 0);
    }
    if (b && b.front) this.stamp(grid, b.front, pal);
    let rows = grid.map(r => r.join(''));
    if (def.short) {
      // こども：胴と脚をちぢめる
      const drop = new Set([14, 15, 19, 20]);
      rows = rows.filter((_, i) => !drop.has(i));
      while (rows.length < 24) rows.unshift('................');
    }
    const cv = Gfx.sprite(rows, pal);
    return Gfx.outline(cv, def.outline || '#181020');
  },

  buildChar(name) {
    const def = CHARS[name];
    const f = p => this.composePose(def, p);
    const d0 = f('down0'), d1 = f('down1'), u0 = f('up0'), u1 = f('up1');
    const l0 = f('left0'), l1 = f('left1'), l2 = f('left2');
    const c = {
      down: [d0, d1, Gfx.flipH(d1)],
      up: [u0, u1, Gfx.flipH(u1)],
      left: [l0, l1, l2],
    };
    c.right = c.left.map(x => Gfx.flipH(x));
    if (def.body === 'pants') {
      c.atk = f('atk');
      c.cast = f('cast');
      c.kneel = f('kneel');
    } else {
      c.atk = l0; c.cast = l0; c.kneel = l0;
    }
    c.dead = Gfx.rotate(l0, -1);
    c.white = {};
    return c;
  },

  init() {
    for (const n in CHARS) this.chars[n] = this.buildChar(n);
    this.buildObjects();
    this.buildEnemies();
  },

  // 白くひかったスプライト（キャッシュ）
  whiteOf(cv) {
    if (!cv._white) cv._white = Gfx.silhouette(cv, '#ffffff');
    return cv._white;
  },

  cursor() {
    return Gfx.outline(Gfx.sprite([
      '..............',
      '..wwww........',
      '.wwwwwwwwwwww.',
      '.wwwwggggggg..',
      '.wwwwwwwg.....',
      '.wwwwggwwg....',
      '.wwwwwwwg.....',
      '..wwwwgwg.....',
      '...gggggg.....',
      '..............',
    ], { w: '#ffffff', g: '#a8a8c0' }), '#101018');
  },

  // ---------- オブジェクト ----------
  buildObjects() {
    const O = this.objs;
    const chestPal = { k: '#2a1408', w: '#a8642c', W: '#7a4018', d: '#5a2c10', g: '#f0c840', G: '#b08418', l: '#d8904c', h: '#3a1c0c' };
    O.chest = Gfx.outline(Gfx.sprite([
      '................',
      '................',
      '................',
      '..wlllllllllllw.',
      '.wllwwwwwwwwwllw',
      '.wwwwwwwwwwwwwww',
      '.ggggggggggggggg',
      '.GGGGGGgGGGGGGGG',
      '.wwwwwwggwwwwwww',
      '.wwwwwwGGwwwwwww',
      '.WWWWWWWWWWWWWWW',
      '.wwwwwwwwwwwwwww',
      '.WWWWWWWWWWWWWWW',
      '.ddddddddddddddd',
      '................',
      '................',
    ].map(r => r.slice(0, 16)), chestPal), '#1a0c04');
    O.chestOpen = Gfx.outline(Gfx.sprite([
      '................',
      '.lllllllllllllll',
      '.wwwwwwwwwwwwwww',
      '.ggggggggggggggg',
      '.GhhhhhhhhhhhhhG',
      '.ghhhhhhhhhhhhhg',
      '.GGGGGGGGGGGGGGG',
      '.ggggggggggggggg',
      '.wwwwwwwwwwwwwww',
      '.wwwwwwwwwwwwwww',
      '.WWWWWWWWWWWWWWW',
      '.wwwwwwwwwwwwwww',
      '.WWWWWWWWWWWWWWW',
      '.ddddddddddddddd',
      '................',
      '................',
    ], chestPal), '#1a0c04');

    // セーブポイント（うかぶクリスタル）
    const cr = (a, b, c) => Gfx.outline(Gfx.sprite([
      '.......w........',
      '......wLw.......',
      '.....wLLlw......',
      '....wLLlllw.....',
      '...wLLlllllw....',
      '...LLlllllmm....',
      '...Llllllmmm....',
      '....llllmmm.....',
      '.....llmmm......',
      '......lmm.......',
      '.......m........',
    ], { w: '#ffffff', L: a, l: b, m: c }), '#103040');
    O.crystal = [
      cr('#c8f8ff', '#58c8f0', '#2878c0'),
      cr('#e8ffff', '#78e0ff', '#3890d8'),
      cr('#ffffff', '#a0f0ff', '#58b0f0'),
      cr('#e8ffff', '#78e0ff', '#3890d8'),
    ];

    O.rope = Gfx.outline(Gfx.sprite([
      '.......rR.......',
      '.......Rr.......',
      '.......rR.......',
      '.......Rr.......',
      '.......rR.......',
      '.......Rr.......',
      '.......rR.......',
      '......rRrR......',
      '.......Rr.......',
      '.......rR.......',
      '.......Rr.......',
      '.......rR.......',
      '......rRrR......',
      '.......Rr.......',
      '.......rR.......',
      '................',
    ], { r: '#d8b070', R: '#9a7038' }), '#2a1a08');

    O.tablet = Gfx.outline(Gfx.sprite([
      '................',
      '....gggggggg....',
      '...gGGGGGGGGg...',
      '...gGddGddGGg...',
      '...gGGGGGGGGg...',
      '...gGdGddGdGg...',
      '...gGGGGGGGGg...',
      '...gGddGGddGg...',
      '...gGGGGGGGGg...',
      '...gGdGdGddGg...',
      '...gGGGGGGGGg...',
      '...gGGGGGGGGg...',
      '..hhhhhhhhhhhh..',
      '..HHHHHHHHHHHH..',
      '................',
      '................',
    ], { g: '#a8a090', G: '#8a8274', d: '#4a4438', h: '#7a7262', H: '#5a5446' }), '#1a1814');

    O.sign = Gfx.outline(Gfx.sprite([
      '................',
      '................',
      '..wwwwwwwwwwww..',
      '..wddddddddddW..',
      '..wwwwwwwwwwwW..',
      '..wddddddddddW..',
      '..wwwwwwwwwwwW..',
      '..WWWWWWWWWWWW..',
      '.......pp.......',
      '.......pP.......',
      '.......pP.......',
      '.......pP.......',
      '......PPPP......',
      '................',
      '................',
      '................',
    ], { w: '#c89458', W: '#8a5a2c', d: '#5a3818', p: '#8a5a2c', P: '#5a3818' }), '#1a0c04');

    // ふきだし用は描画時に作る
    // 宝石（タイトル・アイコン用）
    O.gem = Gfx.outline(Gfx.sprite([
      '......wwww......',
      '....wwLLLLww....',
      '...wLLlllllLw...',
      '..wLlllwwllllw..',
      '.wLllllwwllllmw.',
      '.LlllllllllllmL.',
      '.Lllllllllllmmm.',
      '.LlllllllllmmmM.',
      '..LlllllllmmmM..',
      '...LllllmmmmM...',
      '....LllmmmMM....',
      '.....LmmmMM.....',
      '......MMMM......',
    ], { w: '#ffffff', L: '#ff90a8', l: '#ff3a5a', m: '#c81838', M: '#801028' }), '#300810');

    // ぶき（戦闘用）
    O.spear = Gfx.outline(Gfx.sprite([
      'ww..............',
      'wWw.............',
      '.WWg............',
      '..ggb...........',
      '...bbb..........',
      '....bbb.........',
      '.....bbb........',
      '......bbb.......',
      '.......bbb......',
      '........bbb.....',
      '.........bbb....',
      '..........bb....',
    ], { w: '#f0f4ff', W: '#a8b0c8', g: '#e8c040', b: '#9a6a38' }), '#181020');
    O.sword = Gfx.outline(Gfx.sprite([
      'w...............',
      'ww..............',
      '.wW.............',
      '..wW............',
      '...wW...........',
      '....wW..........',
      '.....wW.........',
      '......wW.g......',
      '.......wWg......',
      '.......gggg.....',
      '.........hh.....',
      '..........hh....',
      '...........g....',
    ], { w: '#f4f8ff', W: '#9aa4c0', g: '#e8c040', h: '#6a3a28' }), '#181020');
  },

  // ---------- 敵 ----------
  buildEnemies() {
    const E = this.enemies;
    const rat = Gfx.sprite([
      '..........................',
      '................LA........',
      '...............LaaA.LA....',
      '...............LaAaLaaA...',
      '..............LaaaaaaAaA..',
      '.............LaaaaaaaaaAa.',
      '............Laaaaaaaaeeaaa',
      '...t.......Laaaaaaaaaeiaaan',
      '..t.......Laaaaaaaaaaaaaann',
      '.t......LLaaaaaaaaaaaaaaww.',
      '.t.....Laaaaaaaaaaaaaaww...',
      '.t....Laaaaaaaaaaaaaaa.....',
      '.tt..LaaaaaaaaaaaaabbA.....',
      '..t..AaaaaaaaaaaaabbbA.....',
      '..tt.AAaaaaaaaaabbbbA......',
      '...ttAAAAaaaaaabbbAA.......',
      '.....AAAAAAAAAAAAAA........',
      '......ff.....ff..ff........',
      '.....fff....fff.fff........',
    ], { a: '#c8a060', A: '#8a6a38', L: '#e8c890', b: '#f0dcb0', e: '#200808', i: '#ff6040', n: '#e87878', w: '#ffffff', t: '#a07848', f: '#e0a080' });
    E.rat = Gfx.outline(rat, '#1a1008');

    const bat = Gfx.sprite([
      '..............................',
      '.ww......................ww...',
      '.wWw.....................wWw..',
      '.wWWw........e..e.......wWWw..',
      '.wWWWw......aaaaaa.....wWWWw..',
      '..wWWWww...aaaaaaaa..wwWWWw...',
      '..wWWWWWwwaaRaaaaRaawwWWWWw...',
      '...wWWWWWWaaaaaaaaaaWWWWWw....',
      '...wWWwWWWWaaaaaaaaWWWwWWw....',
      '....wW.wWWWWaaiiaaWWWw.Ww.....',
      '....w...wWW.aaaaaa.WWw..w.....',
      '.........w...aaaa...w.........',
      '..............aa..............',
    ], { w: '#5a3a7a', W: '#3a2458', a: '#6a4a8a', e: '#6a4a8a', R: '#ffe040', i: '#f4f4f4' });
    E.bat = Gfx.outline(bat, '#100818');

    const scorp = Gfx.sprite([
      '..........ttt...................',
      '.........tTTTt..................',
      '........tT...tt.................',
      '.......tT.....t.................',
      '.......tT.....s.................',
      '.......tT....sS.................',
      '........tT......................',
      '........tTT.....................',
      '.........tTT...........cc..cc...',
      '..........tTT.........cCCccCCc..',
      '...........tTaaaaaa..cC....Cc...',
      '..........aaAAaaaaaaacc.........',
      '.........aAAaaaaaaaaaaaa..cc....',
      '........aAaaaaaaaaaaeaeaacCCc...',
      '........aaaaaaaaaaaaaaaaaacc....',
      '.........AaAaAaAaAaAaaaa........',
      '........l.l.l.l.l.l.l...........',
      '.......l.l.l.l.l.l.l............',
      '......l..l..l..l..l.............',
    ], { t: '#b04838', T: '#782418', s: '#f0e060', S: '#a89020', a: '#c85a40', A: '#882e1e', c: '#d86848', C: '#a03824', e: '#ffff60', l: '#782418' });
    E.scorpion = Gfx.outline(scorp, '#1a0806');

    const slime = Gfx.sprite([
      '..........mm..........',
      '.........mMm..........',
      '.......gggggg.........',
      '.....ggGGGGGGgg.......',
      '....gGGLLGGGGGGg......',
      '...gGGLLGGGGGGGGg.....',
      '..gGGGGGGGGGGGGGGg....',
      '..gGGGGeeGGGeeGGGg....',
      '.gGGGGGewGGGewGGGGg...',
      '.gGGGGGGGGGGGGGGGGg...',
      '.gGGGGGGGddddGGGGGg...',
      '.gGGGGGGGGGGGGGGGGgg..',
      '.ggGGGGGGGGGGGGGGGGg..',
      '..gggGGGGGGGGGGGGggg..',
      '....ggggggggggggg.....',
    ], { g: '#2a7a3a', G: '#4ab858', L: '#b8f8a8', e: '#102010', w: '#ffffff', d: '#1a4a20', m: '#8a5a2a', M: '#c08040' });
    E.slime = Gfx.outline(slime, '#08180a');
    E.slimeBlue = Gfx.recolor(E.slime, { '#2a7a3a': '#2a4a9a', '#4ab858': '#5a8ae8', '#b8f8a8': '#c8e0ff', '#1a4a20': '#1a2a6a' });
    E.ratGray = Gfx.recolor(E.rat, { '#c8a060': '#9a98a8', '#8a6a38': '#62606e', '#e8c890': '#c8c8d4', '#f0dcb0': '#e0e0e8', '#a07848': '#6e6a78' });

    const wolf = Gfx.sprite([
      '...................................',
      '........................L..L.......',
      '.......................LgLLgL......',
      '......................LgggggGg.....',
      '.....................LgggggeggG....',
      '....................LggggggggggGGG.',
      '..............LLLLLLggggggggggggggn',
      '.....t.....LLLgggggggggggggggGGGww.',
      '....tT...LLgggggggggggggggggGwwww..',
      '...tTT..LgggggggggggggggggggGG.....',
      '...tT..LggggggggggggggggggggG......',
      '...tTLLgggggggggggggggggggggG......',
      '....tTgggggggggggggggggbbbggG......',
      '.....TGgggggggggggggggbbbbgGG......',
      '......GGgggGGGGGGGGgggbbbgGG.......',
      '.......GGGG......GGGgggGGG.........',
      '.......Ggg.......Ggg..Ggg..........',
      '......Ggg.......Ggg...Ggg..........',
      '......Gg........Gg.....Gg..........',
      '.....ww........ww.....ww...........',
    ], { g: '#8a8aa0', G: '#5a5a70', L: '#b8b8cc', t: '#8a8aa0', T: '#5a5a70', e: '#ffd040', n: '#201818', w: '#e8e8f0', b: '#d8d8e4' });
    E.wolf = Gfx.outline(wolf, '#101018');

    // サンドマミー（ボス）
    const mummy = Gfx.sprite([
      '..................................................',
      '...................gggggggggg.....................',
      '.................ggGGGGGGGGGGgg...................',
      '................gGbbbbbbbbbbbbGg..................',
      '...............gGbbbbxbbbbbbbbbGg.................',
      '...............gbbbbbbbbbbbxbbbbg.................',
      '..............gbbxbbbbbbbbbbbbbbbg................',
      '..............gbbbbbbbhhhhbbbhhhhbg...............',
      '..............gbbbbbbhhrRhbbbhrRhbg...............',
      '..............gbbbbbbhhrrhbbbhrrhbg...............',
      '..............ggbbbbbbhhhbbbbbhhhgg...............',
      '...............gbbxbbbbbbbbbbbbbbg................',
      '................bbbbbbbbhhhhhbbbb.................',
      '................BbbbbbbhhwhwhhbbB.................',
      '.................BbbbbbbhhhhhbbB..................',
      '..............bbbbBBbbbbbbbbbbBbbbb...............',
      '...........bbbbbbbbbbbbbbbbbbbbbbbbbbb............',
      '.........bbbbxbbbbbbbbbbbbbbbbbbbbbbbbbb..........',
      '........bbbbbbbbbbbbbbbbbbbbbbbbbbbxbbbbbb........',
      '.......bbbbbbbBbbbbxbbbbbbbbbbbbbbbbbbbbbbbb......',
      '......bbbbbbBBbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb....',
      '.....bbbbbBBbbbbbbbbbbbbxbbbbbbbbbbbbBbbbbbbbbbb..',
      '.....bbbbBBbbbbbbbbbbbbbbbbbbbbbbbbbbBBbbbbbbxbbb.',
      '....bbbbBBbbbbbbxbbbbbbbbbbbbbbxbbbbbbBBbbbbbbbbbb',
      '....bbbBB.bbbbbbbbbbbbbbbbbbbbbbbbbbbb.BBbbbbbbbbb',
      '...bbbBB..bbbbbbbbbbbbbbbbbbbbbbbbbbbb..BBbbbbcbcb',
      '...bbBB...bbbbbbbbbbbxbbbbbbbbbbbbbbbb...Bbbbccccc',
      '..bbbB....BbbbbbbbbbbbbbbbbbbbbbbbbbbB....bbbbcbcb',
      '..bbB.....BbbbbbxbbbbbbbbbbbbxbbbbbbbB.....bbbb.b.',
      '..bbB.....BBbbbbbbbbbbbbbbbbbbbbbbbbBB......c.c...',
      '..bbb.....BBbbbbbbbbbbbbbbbbbbbbbbbbBB............',
      '..bbbb.....BBbbbbbbbbbbxbbbbbbbbbbbBB.............',
      '..ccccc....BBBbbbbbbbbbbbbbbbbbbbbBBB.............',
      '..c.c.c.....BBBbbbbxbbbbbbbbbbbbbBBB..............',
      '............ddddddddddddddddddddddd...............',
      '............gGGGGGGGGGGGGGGGGGGGGGg...............',
      '............dbbbbbbbbbbddbbbbbbbbbd...............',
      '............bbbbbbbbbbb..bbbbbbbbbb...............',
      '............bbbbxbbbbbb..bbbbbbxbbb...............',
      '............bbbbbbbbbbb..bbbbbbbbbb...............',
      '............Bbbbbbbbbbb..bbbbbbbbbB...............',
      '............BbbbbbbxbbB..BbbbbbbbbB...............',
      '............BBbbbbbbbbB..Bbbbbbbbbb...............',
      '.............BbbbbbbbbB..BbbbbxbbBB...............',
      '.............BbbbbbbbBB..BBbbbbbbB................',
      '.............BBbbxbbbB....BbbbbbbB................',
      '.............BBbbbbbbB....BbbbbbbBB...............',
      '............BBbbbbbbbB....BbbbbbbbBB..............',
      '...........BBbbbbbbbbB....BbbbbbbbbBB.............',
      '..........ssssssssssss....sssssssssssss...........',
      '........ssssssssssssssssssssssssssssssssss........',
    ], {
      b: '#e4d4ac', B: '#a89064', x: '#7a6440', h: '#2a1810', r: '#ff2a1a', R: '#ffd060',
      w: '#f0e8d0', g: '#e8b838', G: '#a87818', d: '#6a5434', c: '#d8c49a', s: '#c8a058',
    });
    E.mummy = Gfx.outline(mummy, '#1a1208');
  },
};
