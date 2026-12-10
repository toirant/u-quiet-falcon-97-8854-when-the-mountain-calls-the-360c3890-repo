// world.js — one job: build the seeded mountain pass.
// The pass is a 72 x 30 grid split into nine regions (a 3 x 3 board).
// Region borders are rock walls with one or two passes each; gear found
// in the pass gates the dangers ahead; the seed fixes one quest.
var MTN = window.MTN || (window.MTN = {});

MTN.WIDTH = 72;
MTN.HEIGHT = 30;
MTN.REGION_W = 24;
MTN.REGION_H = 10;

MTN.REGION_NAMES = [
  'Base Camp', 'Pine Steps', 'Wind Gap',
  'Old Quarry', 'The Chasm', 'Ice Field',
  'Dark Hollow', 'Cold Crown', 'Summit Shrine',
];

/** Region number (1-9) of a grid cell. */
MTN.regionOf = function regionOf(x, y) {
  var col = Math.min(2, Math.floor(x / MTN.REGION_W));
  var row = Math.min(2, Math.floor(y / MTN.REGION_H));
  return row * 3 + col + 1;
};

/** The centre cell of a region, for placement. */
MTN.regionCentre = function regionCentre(region) {
  var col = (region - 1) % 3;
  var row = Math.floor((region - 1) / 3);
  return { x: col * MTN.REGION_W + 12, y: row * MTN.REGION_H + 5 };
};

MTN.QUESTS = [
  {
    key: 'relic',
    name: 'Recover the Sun Relic',
    goalGlyph: '*',
    goalWord: 'the Sun Relic',
    brief: 'Recover the Sun Relic from the Summit Shrine (region 9) and carry it back to Base Camp.',
  },
  {
    key: 'curse',
    name: 'Break the Stone Curse',
    goalGlyph: 'A',
    goalWord: 'the Cursed Altar',
    brief: 'Break the Stone Curse at the altar in the Summit Shrine (region 9), then return to Base Camp.',
  },
  {
    key: 'beast',
    name: 'Drive Out the Pale Beast',
    goalGlyph: 'B',
    goalWord: 'the Pale Beast',
    brief: 'Drive out the Pale Beast denning in the Summit Shrine (region 9), then return to Base Camp.',
  },
];

/** Build a whole pass from a seed string. Returns the world object. */
MTN.buildWorld = function buildWorld(seedText) {
  var seedNum = MTN.seedNumber(seedText);
  var rng = MTN.makeRng(seedNum);
  var W = MTN.WIDTH;
  var H = MTN.HEIGHT;
  var grid = [];
  for (var y = 0; y < H; y++) {
    var row = [];
    for (var x = 0; x < W; x++) row.push('.');
    grid.push(row);
  }

  // Border mountains around the whole pass.
  for (var x = 0; x < W; x++) { grid[0][x] = '#'; grid[H - 1][x] = '#'; }
  for (var yy = 0; yy < H; yy++) { grid[yy][0] = '#'; grid[yy][W - 1] = '#'; }

  // Scatter terrain: pines in the low regions, boulders and peaks higher up,
  // snow from region 6 on, scree everywhere.
  for (var y2 = 1; y2 < H - 1; y2++) {
    for (var x2 = 1; x2 < W - 1; x2++) {
      var region = MTN.regionOf(x2, y2);
      var roll = rng();
      if (region <= 3 && roll < 0.07) grid[y2][x2] = 'T';
      else if (region >= 4 && region <= 6 && roll < 0.06) grid[y2][x2] = 'o';
      else if (region >= 7 && roll < 0.08) grid[y2][x2] = '^';
      else if (region >= 6 && roll < 0.16) grid[y2][x2] = '*';
      else if (roll < 0.10) grid[y2][x2] = ',';
    }
  }

  // Region border walls with passes. Vertical borders at x=24 and x=48,
  // horizontal borders at y=10 and y=20. Each border gets one pass gap
  // per region segment, so every region stays reachable from its neighbours.
  var passes = [];
  function carveVertical(bx) {
    for (var y3 = 1; y3 < H - 1; y3++) {
      if (y3 % MTN.REGION_H === 0) continue; // border corners stay open
      grid[y3][bx] = '#';
    }
    [[2, 9], [11, 19], [21, 28]].forEach(function (seg) {
      var yy = seg[0] + MTN.randInt(rng, 0, seg[1] - seg[0]);
      grid[yy][bx] = '.';
      passes.push({ x: bx, y: yy });
    });
  }
  function carveHorizontal(by) {
    for (var x3 = 1; x3 < W - 1; x3++) {
      if (x3 % MTN.REGION_W === 0) continue;
      grid[by][x3] = '#';
    }
    [[2, 23], [25, 47], [49, 70]].forEach(function (seg) {
      var xx = seg[0] + MTN.randInt(rng, 0, seg[1] - seg[0]);
      grid[by][xx] = '.';
      passes.push({ x: xx, y: by });
    });
  }
  carveVertical(24);
  carveVertical(48);
  carveHorizontal(10);
  carveHorizontal(20);

  // A pass is only a pass if you can step through it: clear any rock,
  // boulder or pine standing directly in front of a gap on either side.
  var BLOCKERS = { '#': 1, '^': 1, o: 1, T: 1 };
  passes.forEach(function (p) {
    var vertical = p.x === 24 || p.x === 48;
    [[vertical ? -1 : 0, vertical ? 0 : -1], [vertical ? 1 : 0, vertical ? 0 : 1]].forEach(function (d) {
      var nx = p.x + d[0];
      var ny = p.y + d[1];
      if (nx > 0 && ny > 0 && nx < W - 1 && ny < H - 1 && BLOCKERS[grid[ny][nx]]) grid[ny][nx] = '.';
    });
  });

  // The Chasm (region 5): a river of meltwater cuts across it; one bridge.
  var riverY = 14 + MTN.randInt(rng, 0, 2);
  for (var rx = 25; rx < 48; rx++) {
    if (grid[riverY][rx] === '.') grid[riverY][rx] = '~';
  }
  var bridgeX = 30 + MTN.randInt(rng, 0, 12);
  grid[riverY][bridgeX] = '=';

  // Ice Field (region 6): a sheet of slick ice blocks the far pass.
  for (var ix = 50; ix < 70; ix++) {
    for (var iy = 11; iy < 19; iy++) {
      if (grid[iy][ix] === '.' && rng() < 0.35) grid[iy][ix] = 'i';
    }
  }

  // The quest: the seed picks exactly one.
  var quest = MTN.QUESTS[seedNum % 3];
  var goalPos = { x: 66 + MTN.randInt(rng, 0, 3), y: 24 + MTN.randInt(rng, 0, 3) };
  grid[goalPos.y][goalPos.x] = quest.goalGlyph;

  // The true clue: it names the region and the gear the pass demands.
  var gearNeed = quest.key === 'beast' ? 'torch and rope' : quest.key === 'curse' ? 'torch and crampons' : 'rope and crampons';
  var clue = 'TRUE CLUE — a guide-mark reads: "' + quest.goalWord +
    ' waits in the Summit Shrine (region 9). Bring ' + gearNeed +
    ', or the mountain turns you back."';

  // Gear scattered along the route, one per cache.
  var gearSpots = [
    { kind: 'rope', glyph: 'R', name: 'Climbing Rope', region: 4, note: 'cross meltwater anywhere' },
    { kind: 'crampons', glyph: 'C', name: 'Crampons', region: 5, note: 'walk the ice of region 6' },
    { kind: 'torch', glyph: 'F', name: 'Storm Torch', region: 7, note: 'light the Dark Hollow (region 7)' },
    { kind: 'cloak', glyph: 'W', name: 'Wind Cloak', region: 8, note: 'stand the cold wind of region 8' },
    { kind: 'piton', glyph: 'P', name: 'Iron Piton', region: 3, note: '+2 damage in a fight' },
    { kind: 'ration', glyph: '%', name: 'Trail Ration', region: 2, note: 'eat to heal 6 HP' },
    { kind: 'ration', glyph: '%', name: 'Trail Ration', region: 6, note: 'eat to heal 6 HP' },
    { kind: 'ration', glyph: '%', name: 'Trail Ration', region: 8, note: 'eat to heal 6 HP' },
  ];
  var items = [];
  gearSpots.forEach(function (g) {
    var c = MTN.regionCentre(g.region);
    var px = c.x + MTN.randInt(rng, -8, 8);
    var py = c.y + MTN.randInt(rng, -3, 3);
    px = Math.max(2, Math.min(W - 3, px));
    py = Math.max(2, Math.min(H - 3, py));
    if (grid[py][px] !== '.') { px = c.x; py = c.y; }
    grid[py][px] = g.glyph;
    items.push({ kind: g.kind, glyph: g.glyph, name: g.name, note: g.note, x: px, y: py, taken: false });
  });

  // The start: Base Camp, region 1.
  var start = { x: 4, y: 4 };
  grid[start.y][start.x] = '.';

  return {
    seedText: seedText,
    seedNum: seedNum,
    grid: grid,
    quest: quest,
    clue: clue,
    goalPos: goalPos,
    items: items,
    start: start,
    passes: passes,
    changed: false,
    changeNote: '',
  };
};

/** After the quest is done, the pass changes behind the climber. */
MTN.changePass = function changePass(world, rng) {
  if (world.changed) return;
  world.changed = true;
  var grid = world.grid;
  // Rockfall seals up to two low passes — but only where the mountain
  // stays passable: a sealed pass must never cut the way home.
  function connectedAfterSeal(x, y) {
    var saved = grid[y][x];
    grid[y][x] = 'X';
    var blocked = { '#': 1, '^': 1, o: 1, T: 1, X: 1 };
    var seen = {};
    var stack = [[world.start.x, world.start.y]];
    while (stack.length) {
      var cell = stack.pop();
      var cx = cell[0];
      var cy = cell[1];
      var key = cx + ',' + cy;
      if (seen[key]) continue;
      seen[key] = 1;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var nx = cx + d[0];
        var ny = cy + d[1];
        if (nx < 0 || ny < 0 || nx >= MTN.WIDTH || ny >= MTN.HEIGHT) return;
        if (blocked[grid[ny][nx]]) return;
        stack.push([nx, ny]);
      });
    }
    var ok = !!seen[world.goalPos.x + ',' + world.goalPos.y];
    grid[y][x] = saved;
    return ok;
  }
  var sealed = 0;
  world.passes.forEach(function (p) {
    if (sealed < 2 && MTN.regionOf(p.x, p.y) <= 4 && connectedAfterSeal(p.x, p.y)) {
      grid[p.y][p.x] = 'X';
      sealed++;
    }
  });
  // A new side trail opens along the eastern wall.
  for (var y = 21; y <= 28; y++) {
    if (grid[y][70] === '#') grid[y][70] = '.';
    if (grid[y][69] === '^' || grid[y][69] === 'o') grid[y][69] = '.';
  }
  grid[28][70] = '.';
  // Snow blows in over the high regions; the wind rises.
  for (var yy = 21; yy < 29; yy++) {
    for (var xx = 50; xx < 70; xx++) {
      if (grid[yy][xx] === '.' && rng() < 0.12) grid[yy][xx] = '*';
    }
  }
  world.changeNote = 'THE PASS HAS CHANGED — rockfall sealed the low passes; a new side trail runs down the eastern wall, and snow blows in behind you.';
};
