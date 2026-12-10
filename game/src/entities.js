// entities.js — one job: the living things in the pass.
// The player (@), the mountain's creatures, and what a tile does to you.
var MTN = window.MTN || (window.MTN = {});

MTN.ENEMY_KINDS = {
  wolf: { glyph: 'w', name: 'Snow Wolf', hp: 6, dmg: 3, speed: 1, range: 7, fearTorch: true },
  goat: { glyph: 'g', name: 'Rock Goat', hp: 4, dmg: 2, speed: 1, range: 5, fearTorch: false },
  sprite: { glyph: 's', name: 'Stone Sprite', hp: 5, dmg: 2, speed: 1, range: 6, fearTorch: false },
};

/** Spawn the pass's creatures, spread by region. */
MTN.spawnEnemies = function spawnEnemies(world, rng) {
  var enemies = [];
  var plan = [
    { kind: 'goat', region: 2 }, { kind: 'goat', region: 3 },
    { kind: 'wolf', region: 4 }, { kind: 'goat', region: 5 },
    { kind: 'wolf', region: 6 }, { kind: 'sprite', region: 6 },
    { kind: 'sprite', region: 7 }, { kind: 'wolf', region: 8 },
    { kind: 'sprite', region: 8 }, { kind: 'wolf', region: 9 },
  ];
  plan.forEach(function (p) {
    var c = MTN.regionCentre(p.region);
    var x = Math.max(2, Math.min(MTN.WIDTH - 3, c.x + MTN.randInt(rng, -9, 9)));
    var y = Math.max(2, Math.min(MTN.HEIGHT - 3, c.y + MTN.randInt(rng, -3, 3)));
    var base = MTN.ENEMY_KINDS[p.kind];
    enemies.push({
      kind: p.kind, glyph: base.glyph, name: base.name,
      hp: base.hp, maxHp: base.hp, dmg: base.dmg, range: base.range,
      fearTorch: base.fearTorch, x: x, y: y, alive: true,
    });
  });
  // The quest beast, if the seed set one, dens in the Summit Shrine.
  if (world.quest.key === 'beast') {
    enemies.push({
      kind: 'beast', glyph: 'B', name: 'the Pale Beast',
      hp: 12, maxHp: 12, dmg: 4, range: 8, fearTorch: false,
      x: world.goalPos.x, y: world.goalPos.y, alive: true,
    });
  }
  return enemies;
};

/** A fresh adventurer at the start of a run. */
MTN.newPlayer = function newPlayer(start) {
  return {
    x: start.x, y: start.y,
    hp: 20, maxHp: 20,
    stamina: 10, maxStamina: 10,
    gear: [], rations: 0,
    turns: 0, kills: 0, regionsSeen: [1],
    questDone: false, returning: false, won: false, dead: false,
    cause: '',
  };
};

/** Does the player carry gear of this kind? */
MTN.hasGear = function hasGear(player, kind) {
  return player.gear.indexOf(kind) !== -1;
};

/** What blocks movement onto a tile, and why. Returns '' when passable. */
MTN.blockReason = function blockReason(world, player, x, y) {
  if (x < 0 || y < 0 || x >= MTN.WIDTH || y >= MTN.HEIGHT) return 'the edge of the world';
  var t = world.grid[y][x];
  if (t === '#' || t === '^' || t === 'o' || t === 'T') return 'rock in the way';
  if (t === '~') return MTN.hasGear(player, 'rope') ? '' : 'meltwater — needs the Climbing Rope';
  if (t === 'i') return MTN.hasGear(player, 'crampons') ? '' : 'slick ice — needs Crampons';
  if (t === 'X') return 'rockfall — the pass is sealed here';
  return '';
};

/** The cold wind of region 8 bites a climber without the Wind Cloak. */
MTN.coldBite = function coldBite(world, player) {
  if (MTN.regionOf(player.x, player.y) === 8 && !MTN.hasGear(player, 'cloak')) {
    player.hp -= 1;
    return 'The cold wind bites (-1 HP). The Wind Cloak would stop it.';
  }
  return '';
};

/** Darkness in the Dark Hollow (region 7) without a torch. */
MTN.isDark = function isDark(world, player) {
  return MTN.regionOf(player.x, player.y) === 7 && !MTN.hasGear(player, 'torch');
};
