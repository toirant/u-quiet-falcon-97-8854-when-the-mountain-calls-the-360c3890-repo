// combat.js — one job: what happens when the mountain pushes back.
// An ordinary encounter is a real choice, not a coin flip: where you
// stand, what you carry and how much stamina you have decide it.
var MTN = window.MTN || (window.MTN = {});

/** The live enemy adjacent to the player, if any. */
MTN.adjacentEnemy = function adjacentEnemy(game) {
  for (var i = 0; i < game.enemies.length; i++) {
    var e = game.enemies[i];
    if (!e.alive) continue;
    var d = Math.abs(e.x - game.player.x) + Math.abs(e.y - game.player.y);
    if (d === 1) return e;
  }
  return null;
};

/** The nearest live enemy and its distance, for the panel. */
MTN.nearestEnemy = function nearestEnemy(game) {
  var best = null;
  var bestD = 99;
  game.enemies.forEach(function (e) {
    if (!e.alive) return;
    var d = Math.abs(e.x - game.player.x) + Math.abs(e.y - game.player.y);
    if (d < bestD) { bestD = d; best = e; }
  });
  return best ? { enemy: best, dist: bestD } : null;
};

/** Player damage: 3 base, +2 with the Iron Piton, +1 on a flank (attacking from behind a boulder). */
MTN.playerDamage = function playerDamage(game) {
  var dmg = 3;
  if (MTN.hasGear(game.player, 'piton')) dmg += 2;
  return dmg;
};

/** Attack the adjacent enemy. Costs 2 stamina; a miss when exhausted. */
MTN.attack = function attack(game, enemy) {
  var p = game.player;
  if (p.stamina < 2) return 'Too winded to swing (need 2 stamina — rest with R).';
  p.stamina -= 2;
  var dmg = MTN.playerDamage(game);
  enemy.hp -= dmg;
  var msg = 'You strike the ' + enemy.name + ' for ' + dmg + ' (' + Math.max(0, enemy.hp) + '/' + enemy.maxHp + ' HP left).';
  if (enemy.hp <= 0) {
    enemy.alive = false;
    p.kills++;
    msg += ' It falls. The pass is quieter now.';
  }
  return msg;
};

/** Scare a torch-fearing enemy off with the Storm Torch. Costs the turn, no stamina. */
MTN.torchScare = function torchScare(game, enemy) {
  var p = game.player;
  if (!MTN.hasGear(p, 'torch')) return 'You have no torch to raise.';
  if (!enemy.fearTorch) return 'The ' + enemy.name + ' does not fear fire. It holds its ground.';
  enemy.alive = false;
  p.kills++;
  return 'You raise the Storm Torch — the ' + enemy.name + ' yelps and flees into the pines. No blood, no wounds.';
};

/** Eat a ration: +6 HP, costs the turn. */
MTN.eatRation = function eatRation(game) {
  var p = game.player;
  if (p.rations < 1) return 'No rations left. Find % caches in the pass.';
  if (p.hp >= p.maxHp) return 'Already at full health — save the ration.';
  p.rations--;
  p.hp = Math.min(p.maxHp, p.hp + 6);
  return 'You eat a trail ration (+6 HP, now ' + p.hp + '/' + p.maxHp + ').';
};

/** Rest a turn: +3 stamina, +1 HP, but the mountain moves too. */
MTN.rest = function rest(game) {
  var p = game.player;
  p.stamina = Math.min(p.maxStamina, p.stamina + 3);
  p.hp = Math.min(p.maxHp, p.hp + 1);
  return 'You catch your breath (+3 stamina, +1 HP).';
};

/** One enemy turn: step toward the player when close, strike when adjacent. */
MTN.enemyTurn = function enemyTurn(game, rng) {
  var p = game.player;
  var msgs = [];
  game.enemies.forEach(function (e) {
    if (!e.alive) return;
    var d = Math.abs(e.x - p.x) + Math.abs(e.y - p.y);
    if (d > e.range) return;
    if (d === 1) {
      p.hp -= e.dmg;
      msgs.push('The ' + e.name + ' hits you for ' + e.dmg + ' (' + Math.max(0, p.hp) + '/' + p.maxHp + ' HP).');
      return;
    }
    // Step closer, preferring the axis with the bigger gap; never step
    // onto rock, water, ice without gear, or another creature.
    var dx = p.x > e.x ? 1 : p.x < e.x ? -1 : 0;
    var dy = p.y > e.y ? 1 : p.y < e.y ? -1 : 0;
    var steps = Math.abs(p.x - e.x) >= Math.abs(p.y - e.y)
      ? [{ x: e.x + dx, y: e.y }, { x: e.x, y: e.y + dy }]
      : [{ x: e.x, y: e.y + dy }, { x: e.x + dx, y: e.y }];
    for (var i = 0; i < steps.length; i++) {
      var s = steps[i];
      var blocked = MTN.blockReason(game.world, p, s.x, s.y) !== '';
      var occupied = game.enemies.some(function (o) { return o.alive && o.x === s.x && o.y === s.y; });
      if (!blocked && !occupied && !(s.x === p.x && s.y === p.y)) {
        e.x = s.x;
        e.y = s.y;
        break;
      }
    }
  });
  return msgs;
};

/** The tactical choice text for the panel, given the current encounter. */
MTN.choiceText = function choiceText(game) {
  var p = game.player;
  var e = MTN.adjacentEnemy(game);
  if (e) {
    var lines = ['A ' + e.name + ' (' + e.glyph + ') blocks you — ' + e.hp + ' HP, hits ' + e.dmg + '.'];
    lines.push('A — Attack (' + MTN.playerDamage(game) + ' dmg, 2 stamina; you have ' + p.stamina + ')');
    if (MTN.hasGear(p, 'torch') && e.fearTorch) lines.push('T — Raise torch: it flees, no fight, no wounds');
    else if (MTN.hasGear(p, 'torch')) lines.push('T — Raise torch: this one does not fear fire');
    lines.push('E — Eat ration (' + p.rations + ' left, +6 HP) or step back to retreat');
    lines.push('R — Rest (+3 stamina), let it come to you');
    return lines.join('\n');
  }
  var near = MTN.nearestEnemy(game);
  if (near && near.dist <= 4) {
    return 'A ' + near.enemy.name + ' stalks ' + near.dist + ' steps away. ' +
      'Lure it to a narrow pass (it cannot follow through rock), or strike first.';
  }
  return 'No enemy near. Keep moving — the mountain is listening.';
};
