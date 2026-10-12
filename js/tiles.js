'use strict';
// ============================================================
//  tiles.js — 手続き生成のマップチップ
// ============================================================

function hash2(x, y, s = 0) {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = (h ^ (h >>> 13)) * 1274126177 | 0;
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967295;
}

const TILE = {};
function defTile(id, props) { TILE[id] = Object.assign({ id, solid: false, enc: false }, props); }

// 描画ヘルパー
const P = {
  px(g, x, y, c) { g.fillStyle = c; g.fillRect(x, y, 1, 1); },
  rect(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); },
  noise(g, x0, y0, w, h, cols, density, seed) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const r = hash2(x0 + i, y0 + j, seed);
      if (r < density) { g.fillStyle = cols[Math.floor(hash2(i + x0, j + y0, seed + 7) * cols.length)]; g.fillRect(x0 + i, y0 + j, 1, 1); }
    }
  },
  circle(g, cx, cy, r, c) {
    g.fillStyle = c;
    for (let j = -r; j <= r; j++) {
      const w = Math.floor(Math.sqrt(r * r - j * j + r * 0.8));
      g.fillRect(cx - w, cy + j, w * 2 + 1, 1);
    }
  },
};

// ------------------------------------------------------------
//  洞窟・遺跡（チャーボ）
// ------------------------------------------------------------
const CAVE = {
  floor: '#94744c', floorD: '#7a5e3c', floorL: '#ac8c5e', grout: '#5c4630',
  sand: '#c0a066', sandD: '#a8884e', sandL: '#d8bc84',
  wallTop: '#2e2218', wallTopL: '#40301f', wallTopD: '#1e160e',
  brick: '#9c7444', brickL: '#b88c58', brickD: '#7a5832', mortar: '#4a3622',
  moss: '#4a7a34', mossL: '#6aa048', mossD: '#2e5422',
};

function caveFloorBase(g, x, y, wx, wy) {
  P.rect(g, x, y, 16, 16, CAVE.floor);
  // 石だたみ 2x2
  const off = (wy & 1) ? 4 : 0;
  for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
    const gx = (i + off) % 8, gy = j % 8;
    if (gx === 0 || gy === 0) P.px(g, x + i, y + j, CAVE.grout);
    else if (gx === 1 || gy === 1) P.px(g, x + i, y + j, CAVE.floorL);
    else if (gx === 7 || gy === 7) P.px(g, x + i, y + j, CAVE.floorD);
  }
  P.noise(g, x, y, 16, 16, [CAVE.floorD, CAVE.floorL], 0.06, wx * 16 + wy * 7);
  if (hash2(wx, wy, 3) < 0.15) {
    // ひび
    const cx = x + 3 + Math.floor(hash2(wx, wy, 4) * 9), cy = y + 3 + Math.floor(hash2(wx, wy, 5) * 9);
    P.px(g, cx, cy, CAVE.grout); P.px(g, cx + 1, cy + 1, CAVE.grout); P.px(g, cx + 1, cy + 2, CAVE.grout); P.px(g, cx + 2, cy + 3, CAVE.grout);
  }
}

function isWallAt(ctx, dx, dy) {
  const t = ctx.tileAt(ctx.x + dx, ctx.y + dy);
  return !t || t.wall;
}

// 床に壁の影をおとす
function wallShadows(g, x, y, ctx) {
  g.fillStyle = 'rgba(20,10,0,.35)';
  if (isWallAt(ctx, 0, -1)) g.fillRect(x, y, 16, 3);
  if (isWallAt(ctx, -1, 0)) g.fillRect(x, y, 2, 16);
  if (isWallAt(ctx, 1, 0)) g.fillRect(x + 15, y, 1, 16);
}

defTile('cfloor', {
  draw(g, x, y, c) { caveFloorBase(g, x, y, c.x, c.y); wallShadows(g, x, y, c); },
  enc: true,
});
defTile('csand', {
  draw(g, x, y, c) {
    caveFloorBase(g, x, y, c.x, c.y);
    // 砂だまり
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
      const d = Math.hypot(i - 8 + (hash2(c.x, c.y, 1) - 0.5) * 6, (j - 9) * 1.3);
      const n = hash2(c.x * 16 + i, c.y * 16 + j, 9);
      if (d < 7 + n * 2) P.px(g, x + i, y + j, n < 0.15 ? CAVE.sandD : n > 0.85 ? CAVE.sandL : CAVE.sand);
    }
    wallShadows(g, x, y, c);
  },
  enc: true,
});
defTile('cmoss', {
  draw(g, x, y, c) {
    caveFloorBase(g, x, y, c.x, c.y);
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
      const n = hash2(c.x * 16 + i, c.y * 16 + j, 11);
      const blob = Math.sin((c.x * 16 + i) * 0.5) + Math.cos((c.y * 16 + j) * 0.45) + n;
      if (blob > 0.6) P.px(g, x + i, y + j, n < 0.25 ? CAVE.mossD : n > 0.8 ? CAVE.mossL : CAVE.moss);
    }
    wallShadows(g, x, y, c);
  },
  enc: true,
});

function drawWallFace(g, x, y, c) {
  P.rect(g, x, y, 16, 16, CAVE.brick);
  for (let row = 0; row < 4; row++) {
    const by = y + row * 4;
    P.rect(g, x, by + 3, 16, 1, CAVE.mortar);
    const off = ((row + c.x) & 1) ? 0 : 4;
    for (let i = off; i < 16; i += 8) P.rect(g, x + i, by, 1, 3, CAVE.mortar);
    P.rect(g, x, by, 16, 1, CAVE.brickL);
  }
  P.noise(g, x, y, 16, 16, [CAVE.brickD, CAVE.brickL], 0.07, c.x * 31 + c.y);
  // 上のふち
  P.rect(g, x, y, 16, 1, CAVE.brickL);
  P.rect(g, x, y + 1, 16, 1, '#c89a64');
  // 下に影
  P.rect(g, x, y + 15, 16, 1, '#3a2814');
  // 左右の柱っぽいふち
  if (!isWallAt(c, -1, 0)) P.rect(g, x, y, 1, 16, CAVE.brickD);
  if (!isWallAt(c, 1, 0)) P.rect(g, x + 15, y, 1, 16, CAVE.brickD);
}
function drawWallTop(g, x, y, c) {
  P.rect(g, x, y, 16, 16, CAVE.wallTop);
  P.noise(g, x, y, 16, 16, [CAVE.wallTopL, CAVE.wallTopD], 0.22, c.x * 13 + c.y * 5);
  // 床に接するふちを明るく
  const edge = '#5a442c';
  if (!isWallAt(c, -1, 0)) P.rect(g, x, y, 1, 16, edge);
  if (!isWallAt(c, 1, 0)) P.rect(g, x + 15, y, 1, 16, edge);
  if (!isWallAt(c, 0, -1)) P.rect(g, x, y, 16, 1, edge);
}
defTile('cwall', {
  solid: true, wall: true,
  draw(g, x, y, c) {
    const below = c.tileAt(c.x, c.y + 1);
    if (below && !below.wall) drawWallFace(g, x, y, c);
    else drawWallTop(g, x, y, c);
  },
});
defTile('cpillar', {
  solid: true,
  draw(g, x, y, c) {
    caveFloorBase(g, x, y, c.x, c.y);
    P.rect(g, x + 3, y + 12, 10, 3, 'rgba(0,0,0,.35)');
    P.rect(g, x + 4, y, 8, 14, CAVE.brick);
    P.rect(g, x + 4, y, 2, 14, CAVE.brickL);
    P.rect(g, x + 10, y, 2, 14, CAVE.brickD);
    P.rect(g, x + 3, y + 12, 10, 2, CAVE.brickD);
    P.rect(g, x + 3, y, 10, 2, CAVE.brickL);
    for (let j = 3; j < 12; j += 3) P.rect(g, x + 4, y + j, 8, 1, CAVE.mortar);
  },
});
defTile('cstairsD', {
  draw(g, x, y, c) {
    caveFloorBase(g, x, y, c.x, c.y);
    for (let i = 0; i < 5; i++) {
      const sh = 70 - i * 14;
      P.rect(g, x + 1, y + 2 + i * 3, 14, 3, `rgb(${sh + 40},${sh + 26},${sh + 10})`);
      P.rect(g, x + 1, y + 2 + i * 3, 14, 1, `rgb(${sh + 70},${sh + 54},${sh + 30})`);
    }
    P.rect(g, x, y + 1, 1, 15, CAVE.wallTop); P.rect(g, x + 15, y + 1, 1, 15, CAVE.wallTop);
  },
});
defTile('cstairsU', {
  draw(g, x, y, c) {
    P.rect(g, x, y, 16, 16, CAVE.wallTopD);
    for (let i = 0; i < 5; i++) {
      const sh = 90 + i * 16;
      P.rect(g, x + 2, y + i * 3, 12, 3, `rgb(${sh + 30},${sh + 14},${sh - 10})`);
      P.rect(g, x + 2, y + i * 3 + 2, 12, 1, `rgb(${sh - 20},${sh - 34},${sh - 50})`);
    }
    P.rect(g, x + 1, y, 1, 16, CAVE.brickD); P.rect(g, x + 14, y, 1, 16, CAVE.brickD);
  },
});
// 外のひかりがさしこむ出口
defTile('cexit', {
  draw(g, x, y, c) {
    P.rect(g, x, y, 16, 16, '#fff4d0');
    for (let i = 0; i < 5; i++) {
      const v = 255 - i * 20;
      P.rect(g, x + 1, y + 1 + i * 3, 14, 3, `rgb(${v},${v - 20},${v - 70})`);
      P.rect(g, x + 1, y + 3 + i * 3, 14, 1, `rgb(${v - 80},${v - 100},${v - 140})`);
    }
  },
});
defTile('chole', {
  solid: false,
  draw(g, x, y, c) {
    caveFloorBase(g, x, y, c.x, c.y);
    P.circle(g, x + 8, y + 8, 7, '#3a2a18');
    P.circle(g, x + 8, y + 9, 6, '#0c0804');
    P.rect(g, x + 3, y + 3, 10, 1, '#5a4228');
  },
});
defTile('crubble', {
  solid: true,
  draw(g, x, y, c) {
    caveFloorBase(g, x, y, c.x, c.y);
    const rocks = [[4, 9, 4], [10, 10, 3], [7, 5, 3], [12, 5, 2]];
    for (const [rx, ry, r] of rocks) {
      P.circle(g, x + rx, y + ry + 1, r, '#2a1e12');
      P.circle(g, x + rx, y + ry, r, CAVE.brickD);
      P.circle(g, x + rx - 1, y + ry - 1, Math.max(1, r - 2), CAVE.brickL);
    }
  },
});
// たいまつ（壁の正面に）
defTile('ctorch', {
  solid: true, wall: true, anim: true,
  draw(g, x, y, c) {
    drawWallFace(g, x, y, c);
    P.rect(g, x + 7, y + 7, 2, 7, '#5a3418');
    P.rect(g, x + 6, y + 6, 4, 2, '#8a8a8a');
    const f = c.frame % 3;
    const fl = [['#ffe080', '#ff9a30', '#d83a10'], ['#fff0a0', '#ffb040', '#e85020'], ['#ffd060', '#ff8020', '#c83010']][f];
    P.rect(g, x + 6, y + 2 - (f === 1 ? 1 : 0), 4, 4, fl[2]);
    P.rect(g, x + 6, y + 3, 4, 3, fl[1]);
    P.rect(g, x + 7, y + 3 - (f === 2 ? 1 : 0), 2, 3, fl[0]);
  },
});
defTile('cvoid', { solid: true, wall: true, draw(g, x, y) { P.rect(g, x, y, 16, 16, '#000'); } });

// ------------------------------------------------------------
//  むら・フィールド共通の草地
// ------------------------------------------------------------
const TOWN = {
  grass: '#5aa848', grassD: '#438a36', grassL: '#7cc45c', grassDD: '#2e6a28',
  path: '#d0b078', pathD: '#b0905a', pathL: '#e4c890',
  water: '#3a78d8', waterD: '#2a58b0', waterL: '#8ac0ff',
  leaf: '#2e7a34', leafD: '#1c5428', leafL: '#4ea044', trunk: '#7a4a28', trunkD: '#4e2c16',
};
function grassBase(g, x, y, wx, wy) {
  P.rect(g, x, y, 16, 16, TOWN.grass);
  for (let k = 0; k < 7; k++) {
    const i = Math.floor(hash2(wx, wy, k * 3) * 15), j = Math.floor(hash2(wx, wy, k * 3 + 1) * 14);
    P.px(g, x + i, y + j, TOWN.grassD); P.px(g, x + i + 1, y + j + 1, TOWN.grassD);
    P.px(g, x + i, y + j + 1, TOWN.grassL);
  }
  P.noise(g, x, y, 16, 16, [TOWN.grassD, TOWN.grassL], 0.05, wx * 5 + wy * 17);
}
defTile('grass', { enc: true, draw(g, x, y, c) { grassBase(g, x, y, c.x, c.y); } });
defTile('flowers', {
  draw(g, x, y, c) {
    grassBase(g, x, y, c.x, c.y);
    const cols = ['#ff6a8a', '#ffe060', '#ffffff', '#a080ff'];
    for (let k = 0; k < 4; k++) {
      const i = 2 + Math.floor(hash2(c.x, c.y, k + 50) * 11), j = 2 + Math.floor(hash2(c.x, c.y, k + 60) * 11);
      const col = cols[Math.floor(hash2(c.x, c.y, k + 70) * cols.length)];
      P.px(g, x + i, y + j - 1, col); P.px(g, x + i - 1, y + j, col); P.px(g, x + i + 1, y + j, col); P.px(g, x + i, y + j + 1, col);
      P.px(g, x + i, y + j, '#ffd040');
    }
  },
});
function pathBase(g, x, y, c) {
  P.rect(g, x, y, 16, 16, TOWN.path);
  P.noise(g, x, y, 16, 16, [TOWN.pathD, TOWN.pathL], 0.12, c.x * 3 + c.y * 11);
  // 草とのさかい目
  const isPath = (dx, dy) => { const t = c.tileAt(c.x + dx, c.y + dy); return t && (t.id === 'path' || t.id === 'bridge' || t.road); };
  g.fillStyle = TOWN.grass;
  for (let i = 0; i < 16; i++) {
    const n = hash2(c.x * 16 + i, c.y, 21) * 3 | 0;
    if (!isPath(0, -1)) g.fillRect(x + i, y, 1, n);
    if (!isPath(0, 1)) g.fillRect(x + i, y + 16 - n, 1, n);
    const m = hash2(c.x, c.y * 16 + i, 22) * 3 | 0;
    if (!isPath(-1, 0)) g.fillRect(x, y + i, m, 1);
    if (!isPath(1, 0)) g.fillRect(x + 16 - m, y + i, m, 1);
  }
}
defTile('path', { road: true, draw(g, x, y, c) { pathBase(g, x, y, c); } });
function waterBase(g, x, y, c, deep) {
  P.rect(g, x, y, 16, 16, deep ? '#2a5ac0' : TOWN.water);
  const f = c.frame;
  for (let j = 0; j < 16; j += 4) {
    const wx = (c.x * 16 + j * 3 + f * 2) % 16;
    const o = ((j / 4 + c.y) & 1) ? 6 : 0;
    P.rect(g, x + ((wx + o) % 13), y + j + 1, 3, 1, TOWN.waterL);
  }
  // 岸
  const land = (dx, dy) => { const t = c.tileAt(c.x + dx, c.y + dy); return t && !t.water; };
  g.fillStyle = '#e8f4ff';
  if (land(0, -1)) { g.fillRect(x, y, 16, 1); g.fillStyle = 'rgba(232,244,255,.5)'; g.fillRect(x, y + 1, 16, 1); g.fillStyle = '#e8f4ff'; }
  if (land(-1, 0)) g.fillRect(x, y, 1, 16);
  if (land(1, 0)) g.fillRect(x + 15, y, 1, 16);
  if (land(0, 1)) g.fillRect(x, y + 15, 16, 1);
}
defTile('water', { solid: true, water: true, anim: true, draw(g, x, y, c) { waterBase(g, x, y, c, false); } });
defTile('ocean', { solid: true, water: true, anim: true, draw(g, x, y, c) { waterBase(g, x, y, c, true); } });
defTile('bridge', {
  road: true,
  draw(g, x, y, c) {
    waterBase(g, x, y, c, false);
    const horiz = (() => { const t = c.tileAt(c.x - 1, c.y); return t && !t.water; })() || (() => { const t = c.tileAt(c.x + 1, c.y); return t && (t.id === 'bridge'); })();
    if (horiz) {
      P.rect(g, x, y + 2, 16, 12, '#a06a38');
      for (let i = 0; i < 16; i += 4) { P.rect(g, x + i, y + 2, 1, 12, '#6a4220'); P.rect(g, x + i + 1, y + 2, 1, 12, '#c08a50'); }
      P.rect(g, x, y + 2, 16, 1, '#6a4220'); P.rect(g, x, y + 13, 16, 1, '#4a2c14');
    } else {
      P.rect(g, x + 2, y, 12, 16, '#a06a38');
      for (let j = 0; j < 16; j += 4) { P.rect(g, x + 2, y + j, 12, 1, '#6a4220'); P.rect(g, x + 2, y + j + 1, 12, 1, '#c08a50'); }
      P.rect(g, x + 2, y, 1, 16, '#6a4220'); P.rect(g, x + 13, y, 1, 16, '#4a2c14');
    }
  },
});
function treeTop(g, x, y, s) {
  P.circle(g, x + 8, y + 7, 7, TOWN.leafD);
  P.circle(g, x + 8, y + 6, 6, TOWN.leaf);
  P.circle(g, x + 6, y + 4, 3, TOWN.leafL);
  P.noise(g, x + 2, y + 1, 12, 11, [TOWN.leafD, TOWN.leafL], 0.12, s);
}
defTile('tree', {
  solid: true,
  draw(g, x, y, c) {
    grassBase(g, x, y, c.x, c.y);
    P.rect(g, x + 3, y + 13, 10, 2, 'rgba(0,0,0,.25)');
    P.rect(g, x + 7, y + 10, 3, 5, TOWN.trunk);
    P.rect(g, x + 9, y + 10, 1, 5, TOWN.trunkD);
    treeTop(g, x, y, c.x * 7 + c.y);
  },
});
defTile('bush', {
  solid: true,
  draw(g, x, y, c) {
    grassBase(g, x, y, c.x, c.y);
    P.circle(g, x + 8, y + 10, 5, TOWN.leafD);
    P.circle(g, x + 8, y + 9, 4, TOWN.leafL);
    P.px(g, x + 6, y + 8, '#a8e070');
  },
});
defTile('fence', {
  solid: true,
  draw(g, x, y, c) {
    grassBase(g, x, y, c.x, c.y);
    const f = (dx) => { const t = c.tileAt(c.x + dx, c.y); return t && t.id === 'fence'; };
    P.rect(g, x + (f(-1) ? 0 : 6), y + 6, (f(-1) ? 6 : 0) + (f(1) ? 10 : 4), 2, '#c89058');
    P.rect(g, x + (f(-1) ? 0 : 6), y + 10, (f(-1) ? 6 : 0) + (f(1) ? 10 : 4), 2, '#c89058');
    P.rect(g, x + 6, y + 3, 4, 11, '#a06a38');
    P.rect(g, x + 6, y + 3, 1, 11, '#d0a070');
    P.rect(g, x + 9, y + 3, 1, 11, '#6a4220');
  },
});
defTile('well', {
  solid: true,
  draw(g, x, y, c) {
    grassBase(g, x, y, c.x, c.y);
    P.circle(g, x + 8, y + 9, 6, '#8a8a98');
    P.circle(g, x + 8, y + 8, 6, '#b8b8c4');
    P.circle(g, x + 8, y + 8, 4, '#2a4a8a');
    P.rect(g, x + 2, y + 1, 1, 8, '#7a4a28'); P.rect(g, x + 13, y + 1, 1, 8, '#7a4a28');
    P.rect(g, x + 1, y + 1, 14, 2, '#a83a30');
  },
});
defTile('barrel', {
  solid: true,
  draw(g, x, y, c) {
    const base = c.tileset === 'interior' ? TILE.wfloor : TILE.path;
    base.draw(g, x, y, c);
    P.rect(g, x + 3, y + 3, 10, 12, '#a06a38');
    P.rect(g, x + 3, y + 3, 2, 12, '#c08a50');
    P.rect(g, x + 11, y + 3, 2, 12, '#6a4220');
    P.rect(g, x + 3, y + 5, 10, 1, '#4a3a30'); P.rect(g, x + 3, y + 12, 10, 1, '#4a3a30');
    P.rect(g, x + 4, y + 2, 8, 2, '#d0a070');
  },
});
defTile('crate', {
  solid: true,
  draw(g, x, y, c) {
    const base = c.tileset === 'interior' ? TILE.wfloor : TILE.path;
    base.draw(g, x, y, c);
    P.rect(g, x + 2, y + 3, 12, 12, '#b07a40');
    P.rect(g, x + 2, y + 3, 12, 1, '#d8a868'); P.rect(g, x + 2, y + 14, 12, 1, '#5a3a1a');
    P.rect(g, x + 2, y + 3, 1, 12, '#d8a868'); P.rect(g, x + 13, y + 3, 1, 12, '#5a3a1a');
    for (let i = 0; i < 10; i++) P.px(g, x + 3 + i, y + 4 + i, '#7a4e24');
  },
});

// いえ（屋根・かべ・ドア・まど）
const ROOFS = {
  r: ['#c84a3a', '#982e24', '#e8786a'],
  b: ['#4a6ac8', '#2e4a98', '#7a9ae8'],
  g: ['#4a9a5a', '#2e6a3c', '#78c888'],
  p: ['#8a5ac8', '#5e3a98', '#b08ae8'],
};
function roofTile(color) {
  return {
    solid: true, roof: true,
    draw(g, x, y, c) {
      const [m, d, l] = ROOFS[color];
      const same = (dx, dy) => { const t = c.tileAt(c.x + dx, c.y + dy); return t && t.roof; };
      P.rect(g, x, y, 16, 16, m);
      for (let j = 0; j < 16; j += 4) {
        P.rect(g, x, y + j + 3, 16, 1, d);
        const o = ((j / 4 + c.y) & 1) ? 0 : 4;
        for (let i = o; i < 16; i += 8) P.rect(g, x + i, y + j, 1, 3, d);
        P.rect(g, x, y + j, 16, 1, l);
      }
      if (!same(0, -1)) { P.rect(g, x, y, 16, 2, l); P.rect(g, x, y + 2, 16, 1, d); }
      if (!same(-1, 0)) { P.rect(g, x, y, 2, 16, d); P.rect(g, x, y, 1, 16, '#201418'); }
      if (!same(1, 0)) { P.rect(g, x + 14, y, 2, 16, d); P.rect(g, x + 15, y, 1, 16, '#201418'); }
      if (!same(0, 1)) { P.rect(g, x, y + 13, 16, 3, d); P.rect(g, x, y + 15, 16, 1, '#201418'); }
    },
  };
}
for (const k in ROOFS) defTile('roof' + k, roofTile(k));
function houseWall(g, x, y, c) {
  P.rect(g, x, y, 16, 16, '#efe0c0');
  P.noise(g, x, y, 16, 16, ['#d8c8a4', '#fff4dc'], 0.1, c.x + c.y * 9);
  P.rect(g, x, y, 16, 2, '#6a4224');
  P.rect(g, x, y + 2, 16, 1, 'rgba(0,0,0,.2)');
  P.rect(g, x, y + 14, 16, 2, '#8a6a4a');
  const side = (dx) => { const t = c.tileAt(c.x + dx, c.y); return t && (t.hwall); };
  if (!side(-1)) P.rect(g, x, y, 2, 16, '#7a4e2c');
  if (!side(1)) P.rect(g, x + 14, y, 2, 16, '#7a4e2c');
}
defTile('hwall', { solid: true, hwall: true, draw: houseWall });
defTile('hwindow', {
  solid: true, hwall: true,
  draw(g, x, y, c) {
    houseWall(g, x, y, c);
    P.rect(g, x + 3, y + 4, 10, 8, '#7a4e2c');
    P.rect(g, x + 4, y + 5, 8, 6, '#78b0e8');
    P.rect(g, x + 4, y + 5, 3, 2, '#d0f0ff');
    P.rect(g, x + 7, y + 5, 2, 6, '#7a4e2c'); P.rect(g, x + 4, y + 7, 8, 1, '#7a4e2c');
  },
});
defTile('hdoor', {
  solid: false, hwall: true, door: true,
  draw(g, x, y, c) {
    houseWall(g, x, y, c);
    P.rect(g, x + 3, y + 2, 10, 14, '#4a2c16');
    P.rect(g, x + 4, y + 3, 8, 13, '#9a5e30');
    P.rect(g, x + 4, y + 3, 8, 1, '#c0844c');
    P.rect(g, x + 7, y + 3, 1, 13, '#6a3e1e');
    P.px(g, x + 10, y + 10, '#f0d060');
  },
});
defTile('hsign', {
  solid: true, hwall: true,
  draw(g, x, y, c) {
    houseWall(g, x, y, c);
    P.rect(g, x + 1, y + 3, 14, 10, '#6a4224');
    P.rect(g, x + 2, y + 4, 12, 8, '#e8c878');
    const kind = c.tileCh;
    if (kind === 'I') { // どうぐ屋：つぼ
      P.rect(g, x + 6, y + 5, 4, 1, '#3a6ac8'); P.rect(g, x + 5, y + 6, 6, 5, '#3a6ac8'); P.rect(g, x + 6, y + 6, 1, 3, '#a0c8ff');
    } else if (kind === 'A') { // ぶき屋：けん
      for (let i = 0; i < 6; i++) P.px(g, x + 4 + i, y + 10 - i, '#606878');
      P.rect(g, x + 4, y + 8, 3, 1, '#a07020');
    } else { // やどや：ベッド
      P.rect(g, x + 4, y + 7, 8, 3, '#d04848'); P.rect(g, x + 4, y + 6, 3, 2, '#ffffff'); P.rect(g, x + 4, y + 10, 1, 1, '#6a4224'); P.rect(g, x + 11, y + 10, 1, 1, '#6a4224');
    }
  },
});
// 石の地面（広場）
defTile('stone', {
  draw(g, x, y, c) {
    P.rect(g, x, y, 16, 16, '#b8b0a0');
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
      const gx = (i + ((Math.floor(j / 8) + c.y) & 1) * 4) % 8, gy = j % 8;
      if (gx === 0 || gy === 0) P.px(g, x + i, y + j, '#8a8474');
      else if (gx === 1 || gy === 1) P.px(g, x + i, y + j, '#d4ccbc');
    }
  },
});

// ------------------------------------------------------------
//  ワールドマップ
// ------------------------------------------------------------
defTile('wgrass', {
  enc: true,
  draw(g, x, y, c) {
    P.rect(g, x, y, 16, 16, '#5aa848');
    for (let k = 0; k < 4; k++) {
      const i = 1 + Math.floor(hash2(c.x, c.y, k + 3) * 13), j = 2 + Math.floor(hash2(c.x, c.y, k + 9) * 12);
      P.px(g, x + i, y + j, '#3e8a34'); P.px(g, x + i + 2, y + j, '#3e8a34'); P.px(g, x + i + 1, y + j - 1, '#3e8a34');
    }
    P.noise(g, x, y, 16, 16, ['#4e9a40', '#6cbc56'], 0.08, c.x * 7 + c.y * 3);
  },
});
defTile('wforest', {
  enc: true,
  draw(g, x, y, c) {
    P.rect(g, x, y, 16, 16, '#2e6a2c');
    const tr = (tx, ty) => {
      P.circle(g, x + tx, y + ty + 1, 4, '#164a1c');
      P.circle(g, x + tx, y + ty, 4, '#2e7a34');
      P.circle(g, x + tx - 1, y + ty - 1, 2, '#4ea044');
      P.rect(g, x + tx, y + ty + 4, 1, 2, '#4e2c16');
    };
    tr(4, 4); tr(12, 5); tr(8, 11);
  },
});
defTile('wmount', {
  solid: true,
  draw(g, x, y, c) {
    P.rect(g, x, y, 16, 16, '#5aa848');
    g.fillStyle = '#6a5a48';
    for (let j = 0; j < 14; j++) { const w = Math.floor(j * 0.62) + 1; g.fillRect(x + 8 - w, y + 1 + j, w * 2, 1); }
    g.fillStyle = '#8a7a64';
    for (let j = 0; j < 14; j++) { const w = Math.floor(j * 0.62) + 1; g.fillRect(x + 8 - w, y + 1 + j, w, 1); }
    g.fillStyle = '#f4f4fc';
    for (let j = 0; j < 4; j++) { const w = Math.floor(j * 0.62) + 1; g.fillRect(x + 8 - w, y + 1 + j, w * 2, 1); }
    P.rect(g, x + 1, y + 15, 14, 1, '#3e2e20');
  },
});
defTile('wdesert', {
  enc: true,
  draw(g, x, y, c) {
    P.rect(g, x, y, 16, 16, '#e0c078');
    for (let k = 0; k < 2; k++) {
      const j = 3 + Math.floor(hash2(c.x, c.y, k + 30) * 10);
      const i = Math.floor(hash2(c.x, c.y, k + 40) * 8);
      P.rect(g, x + i, y + j, 6, 1, '#c8a058'); P.rect(g, x + i + 1, y + j - 1, 4, 1, '#f4dca0');
    }
    P.noise(g, x, y, 16, 16, ['#c8a860', '#f0d898'], 0.08, c.x * 5 + c.y * 13);
  },
});
defTile('wroad', { road: true, draw(g, x, y, c) { pathBase(g, x, y, c); } });
defTile('wvillage', {
  draw(g, x, y, c) {
    TILE.wgrass.draw(g, x, y, c);
    const house = (hx, hy, roof) => {
      P.rect(g, x + hx, y + hy + 3, 6, 4, '#f0e0c0');
      P.rect(g, x + hx + 2, y + hy + 5, 2, 2, '#6a3e1e');
      g.fillStyle = roof;
      for (let j = 0; j < 4; j++) g.fillRect(x + hx - 1 + (3 - j > 0 ? 0 : 0) + (3 - j) * 0, y + hy + j, 8, 1);
      P.rect(g, x + hx - 1, y + hy + 2, 8, 1, '#5a1a14');
    };
    house(1, 2, '#c84a3a'); house(9, 1, '#4a6ac8'); house(5, 8, '#8a5ac8');
  },
});
defTile('wruins', {
  draw(g, x, y, c) {
    TILE.wdesert.draw(g, x, y, c);
    P.rect(g, x + 2, y + 6, 12, 9, '#a07848');
    P.rect(g, x + 2, y + 6, 12, 1, '#c8a068');
    P.rect(g, x + 1, y + 4, 3, 11, '#b88c58'); P.rect(g, x + 12, y + 4, 3, 11, '#b88c58');
    P.rect(g, x + 1, y + 3, 3, 1, '#d8b080'); P.rect(g, x + 12, y + 3, 3, 1, '#d8b080');
    P.rect(g, x + 5, y + 9, 6, 6, '#1a1008');
    P.rect(g, x + 5, y + 9, 6, 1, '#5a4028');
  },
});
defTile('wcastle', {
  solid: true,
  draw(g, x, y, c) {
    P.rect(g, x, y, 16, 16, '#5a5a6a');
    P.rect(g, x + 2, y + 5, 12, 10, '#8a8aa0');
    P.rect(g, x + 1, y + 2, 4, 13, '#a0a0b8'); P.rect(g, x + 11, y + 2, 4, 13, '#a0a0b8');
    P.rect(g, x + 1, y + 1, 1, 1, '#a0a0b8'); P.rect(g, x + 3, y + 1, 1, 1, '#a0a0b8');
    P.rect(g, x + 11, y + 1, 1, 1, '#a0a0b8'); P.rect(g, x + 13, y + 1, 1, 1, '#a0a0b8');
    P.rect(g, x + 6, y + 9, 4, 6, '#2a1a2a');
    P.rect(g, x + 7, y, 1, 5, '#3a3a3a'); P.rect(g, x + 8, y, 3, 2, '#c83a3a');
  },
});

// ------------------------------------------------------------
//  家の中
// ------------------------------------------------------------
defTile('wfloor', {
  draw(g, x, y, c) {
    P.rect(g, x, y, 16, 16, '#b8824a');
    for (let j = 0; j < 16; j += 4) {
      P.rect(g, x, y + j + 3, 16, 1, '#8a5a2e');
      P.rect(g, x, y + j, 16, 1, '#cc9660');
      const o = Math.floor(hash2(c.x, c.y * 4 + j, 2) * 16);
      P.rect(g, x + o, y + j, 1, 3, '#8a5a2e');
    }
    g.fillStyle = 'rgba(30,10,0,.3)';
    const w = (dx, dy) => { const t = c.tileAt(c.x + dx, c.y + dy); return !t || t.wall; };
    if (w(0, -1)) g.fillRect(x, y, 16, 3);
    if (w(-1, 0)) g.fillRect(x, y, 2, 16);
  },
});
defTile('rug', {
  draw(g, x, y, c) {
    TILE.wfloor.draw(g, x, y, c);
    const r = (dx, dy) => { const t = c.tileAt(c.x + dx, c.y + dy); return t && t.id === 'rug'; };
    const l = r(-1, 0) ? 0 : 2, rr = r(1, 0) ? 16 : 14, t = r(0, -1) ? 0 : 2, b = r(0, 1) ? 16 : 14;
    P.rect(g, x + l, y + t, rr - l, b - t, '#a83a48');
    if (!r(-1, 0)) P.rect(g, x + l, y + t, 1, b - t, '#e8c048');
    if (!r(1, 0)) P.rect(g, x + rr - 1, y + t, 1, b - t, '#e8c048');
    if (!r(0, -1)) P.rect(g, x + l, y + t, rr - l, 1, '#e8c048');
    if (!r(0, 1)) P.rect(g, x + l, y + b - 1, rr - l, 1, '#e8c048');
    if ((c.x + c.y) & 1) P.rect(g, x + 7, y + 7, 2, 2, '#e8c048');
  },
});
function iWallFace(g, x, y, c) {
  P.rect(g, x, y, 16, 16, '#e8d4a8');
  for (let i = 0; i < 16; i += 4) P.rect(g, x + i, y, 1, 10, '#d4bc8c');
  P.rect(g, x, y + 10, 16, 6, '#8a5a30');
  P.rect(g, x, y + 10, 16, 1, '#b07a44');
  P.rect(g, x, y + 15, 16, 1, '#4a2c14');
  const above = c.tileAt(c.x, c.y - 1);
  if (!above || !above.wall) P.rect(g, x, y, 16, 2, '#6a4224');
}
defTile('iwall', {
  solid: true, wall: true,
  draw(g, x, y, c) {
    const below = c.tileAt(c.x, c.y + 1);
    if (below && !below.wall) iWallFace(g, x, y, c);
    else {
      P.rect(g, x, y, 16, 16, '#3a2618');
      P.noise(g, x, y, 16, 16, ['#4a3220', '#2a1a10'], 0.1, c.x + c.y * 3);
    }
  },
});
defTile('iwindow', {
  solid: true, wall: true,
  draw(g, x, y, c) {
    iWallFace(g, x, y, c);
    P.rect(g, x + 3, y + 1, 10, 8, '#6a4224');
    P.rect(g, x + 4, y + 2, 8, 6, '#9ad0f8');
    P.rect(g, x + 4, y + 2, 3, 2, '#e0f4ff');
    P.rect(g, x + 7, y + 2, 2, 6, '#6a4224');
  },
});
defTile('ishelf', {
  solid: true, wall: true,
  draw(g, x, y, c) {
    iWallFace(g, x, y, c);
    P.rect(g, x + 1, y, 14, 16, '#6a4224');
    P.rect(g, x + 2, y + 1, 12, 14, '#3a2414');
    const cols = ['#c83a3a', '#3a6ac8', '#3a9a5a', '#e8c048', '#8a5ac8', '#d8d8d8'];
    for (const sy of [1, 6, 11]) {
      P.rect(g, x + 2, y + sy + 4, 12, 1, '#8a5a30');
      let bx = 2;
      while (bx < 13) {
        const w = 1 + Math.floor(hash2(c.x * 16 + bx, c.y + sy, 5) * 2);
        P.rect(g, x + bx, y + sy + 1 + Math.floor(hash2(bx, sy, c.x) * 1.5), w, 3, cols[Math.floor(hash2(c.x + bx, c.y + sy, 7) * cols.length)]);
        bx += w + 0;
      }
    }
  },
});
defTile('fireplace', {
  solid: true, wall: true, anim: true,
  draw(g, x, y, c) {
    iWallFace(g, x, y, c);
    P.rect(g, x + 1, y + 2, 14, 14, '#8a8494');
    P.rect(g, x + 1, y + 2, 14, 2, '#b8b4c4');
    P.rect(g, x + 4, y + 7, 8, 9, '#1a1010');
    const f = c.frame % 3;
    P.rect(g, x + 5, y + 11 - f, 6, 5 + f, '#e85020');
    P.rect(g, x + 6, y + 12 - (2 - f), 4, 4 + (2 - f), '#ffb040');
    P.rect(g, x + 7, y + 13, 2, 3, '#fff0a0');
  },
});
defTile('counter', {
  solid: true, counter: true,
  draw(g, x, y, c) {
    TILE.wfloor.draw(g, x, y, c);
    P.rect(g, x, y + 2, 16, 12, '#8a5a30');
    P.rect(g, x, y + 2, 16, 4, '#c08a50');
    P.rect(g, x, y + 2, 16, 1, '#e0b070');
    P.rect(g, x, y + 13, 16, 1, '#4a2c14');
  },
});
defTile('table', {
  solid: true,
  draw(g, x, y, c) {
    TILE.wfloor.draw(g, x, y, c);
    P.rect(g, x + 1, y + 4, 14, 8, '#a06a38');
    P.rect(g, x + 1, y + 4, 14, 2, '#c8904e');
    P.rect(g, x + 2, y + 12, 2, 3, '#5a3418'); P.rect(g, x + 12, y + 12, 2, 3, '#5a3418');
    if ((c.x + c.y) % 2 === 0) { P.rect(g, x + 5, y + 3, 4, 3, '#f0f0f0'); P.rect(g, x + 6, y + 2, 2, 1, '#d0d0d0'); }
  },
});
defTile('bed', {
  solid: true,
  draw(g, x, y, c) {
    TILE.wfloor.draw(g, x, y, c);
    const top = (() => { const t = c.tileAt(c.x, c.y - 1); return !(t && t.id === 'bed'); })();
    P.rect(g, x + 1, y, 14, 16, '#7a4a24');
    if (top) {
      P.rect(g, x + 1, y, 14, 3, '#a06a38');
      P.rect(g, x + 2, y + 3, 12, 13, '#f4f4f4');
      P.rect(g, x + 3, y + 4, 10, 5, '#ffffff');
      P.rect(g, x + 2, y + 11, 12, 5, '#4a7ad8');
    } else {
      P.rect(g, x + 2, y, 12, 13, '#4a7ad8');
      P.rect(g, x + 2, y, 12, 1, '#7aa0f0');
      P.rect(g, x + 1, y + 13, 14, 3, '#a06a38');
    }
  },
});
defTile('pot', {
  solid: true,
  draw(g, x, y, c) {
    TILE.wfloor.draw(g, x, y, c);
    P.circle(g, x + 8, y + 10, 5, '#7a4a7a');
    P.circle(g, x + 7, y + 9, 2, '#b07ab0');
    P.rect(g, x + 6, y + 3, 4, 3, '#5a3a5a');
  },
});
defTile('plant', {
  solid: true,
  draw(g, x, y, c) {
    TILE.wfloor.draw(g, x, y, c);
    P.rect(g, x + 5, y + 10, 6, 5, '#a8543a');
    P.rect(g, x + 5, y + 10, 6, 1, '#d07a5a');
    P.circle(g, x + 8, y + 6, 4, TOWN.leaf);
    P.circle(g, x + 7, y + 5, 2, TOWN.leafL);
  },
});
defTile('mat', {
  draw(g, x, y, c) {
    TILE.wfloor.draw(g, x, y, c);
    P.rect(g, x + 2, y + 4, 12, 10, '#5a8a4a');
    P.rect(g, x + 3, y + 5, 10, 8, '#7aaa5a');
  },
});
defTile('stool', {
  solid: true,
  draw(g, x, y, c) {
    TILE.wfloor.draw(g, x, y, c);
    P.circle(g, x + 8, y + 8, 4, '#c08a50');
    P.rect(g, x + 5, y + 11, 1, 3, '#5a3418'); P.rect(g, x + 10, y + 11, 1, 3, '#5a3418');
  },
});
defTile('ivoid', { solid: true, wall: true, draw(g, x, y) { P.rect(g, x, y, 16, 16, '#000'); } });

// ------------------------------------------------------------
//  タイルセット（マップ文字 → タイル）
// ------------------------------------------------------------
const TILESETS = {
  cave: {
    '#': 'cwall', '.': 'cfloor', ',': 'csand', 'm': 'cmoss', 'I': 'cpillar', 'v': 'cstairsD', '^': 'cstairsU',
    'E': 'cexit', 'O': 'chole', 'r': 'crubble', 't': 'ctorch', ' ': 'cvoid',
  },
  town: {
    '.': 'grass', '*': 'flowers', '=': 'path', '~': 'water', 'T': 'tree', 'b': 'bush', 'f': 'fence', 'o': 'well',
    'R': 'roofr', 'B': 'roofb', 'G': 'roofg', 'P': 'roofp', 'w': 'hwall', 'n': 'hwindow', 'd': 'hdoor',
    'I': 'hsign', 'A': 'hsign', 'Y': 'hsign', 'k': 'barrel', 'x': 'crate', 's': 'stone', 'h': 'bridge',
  },
  world: {
    '.': 'wgrass', 'F': 'wforest', 'M': 'wmount', ',': 'wdesert', '~': 'ocean', '-': 'water', '=': 'wroad',
    'V': 'wvillage', 'C': 'wruins', 'K': 'wcastle', 'h': 'bridge',
  },
  interior: {
    '#': 'iwall', '.': 'wfloor', 'r': 'rug', 'n': 'iwindow', 'S': 'ishelf', 'F': 'fireplace', '=': 'counter',
    'T': 'table', 'B': 'bed', 'p': 'pot', 'l': 'plant', 'm': 'mat', 'c': 'stool', 'k': 'barrel', 'x': 'crate', ' ': 'ivoid',
  },
};
