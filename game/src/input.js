// input.js — one job: turn key presses into game turns.
// One key, one turn: the player acts, the mountain answers, then the
// screen is redrawn. No real-time anything — this is a roguelike.
var MTN = window.MTN || (window.MTN = {});

MTN.KEY_DIRS = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0],
  k: [0, -1], j: [0, 1], h: [-1, 0], l: [1, 0],
  K: [0, -1], J: [0, 1], H: [-1, 0], L: [1, 0],
};

/** Log a line to the trail log. */
MTN.log = function log(game, text) {
  game.log.push(text);
};

/** After the player acts: enemies move, the cold bites, death is checked. */
MTN.afterTurn = function afterTurn(game) {
  var p = game.player;
  p.turns++;
  p.stamina = Math.min(p.maxStamina, p.stamina + 1);
  var region = MTN.regionOf(p.x, p.y);
  if (p.regionsSeen.indexOf(region) === -1) {
    p.regionsSeen.push(region);
    MTN.log(game, 'You enter region ' + region + ' — ' + MTN.REGION_NAMES[region - 1] + '.');
  }
  var msgs = MTN.enemyTurn(game, game.rng);
  msgs.forEach(function (m) { MTN.log(game, m); });
  var bite = MTN.coldBite(game.world, p);
  if (bite) MTN.log(game, bite);
  if (p.hp <= 0 && !p.dead) {
    p.dead = true;
    p.cause = 'Slain in region ' + region + ' (' + MTN.REGION_NAMES[region - 1] + ') after ' + p.turns + ' turns.';
    MTN.log(game, p.cause);
  }
  MTN.drawMap(game);
  MTN.drawPanel(game);
  if (p.dead || p.won) MTN.showEnd(game);
};

/** Try to step the player by (dx, dy). Bump-attacking an enemy is a move. */
MTN.tryMove = function tryMove(game, dx, dy) {
  var p = game.player;
  if (p.dead || p.won) return;
  var nx = p.x + dx;
  var ny = p.y + dy;
  var foe = null;
  game.enemies.forEach(function (e) {
    if (e.alive && e.x === nx && e.y === ny) foe = e;
  });
  if (foe) {
    MTN.log(game, MTN.attack(game, foe));
    MTN.afterTurn(game);
    return;
  }
  var blocked = MTN.blockReason(game.world, p, nx, ny);
  if (blocked) {
    MTN.log(game, 'Blocked: ' + blocked + '.');
    MTN.drawPanel(game);
    return;
  }
  p.x = nx;
  p.y = ny;
  p.stamina = Math.max(0, p.stamina - 1);
  var item = null;
  game.world.items.forEach(function (it) {
    if (!it.taken && it.x === nx && it.y === ny) item = it;
  });
  if (item) MTN.log(game, 'Something glints here — press G to take the ' + item.name + '.');
  MTN.afterTurn(game);
};

/** Take gear (or a ration) on the player's tile. */
MTN.takeHere = function takeHere(game) {
  var p = game.player;
  if (p.dead || p.won) return;
  var item = null;
  game.world.items.forEach(function (it) {
    if (!it.taken && it.x === p.x && it.y === p.y) item = it;
  });
  if (!item) { MTN.log(game, 'Nothing to take here.'); MTN.drawPanel(game); return; }
  item.taken = true;
  game.world.grid[item.y][item.x] = '.';
  if (item.kind === 'ration') {
    p.rations++;
    MTN.log(game, 'Picked up a Trail Ration (' + item.note + '). Rations: ' + p.rations + '.');
  } else {
    p.gear.push(item.kind);
    MTN.log(game, 'Picked up the ' + item.name + ' — ' + item.note + '.');
  }
  MTN.afterTurn(game);
};

/** The quest action at the goal: relic, curse or beast. */
MTN.questAction = function questAction(game) {
  var p = game.player;
  var w = game.world;
  if (p.dead || p.won) return;
  if (p.x !== w.goalPos.x || p.y !== w.goalPos.y) {
    MTN.log(game, 'The quest lies at ' + w.quest.goalWord + ' in region 9. You are in region ' + MTN.regionOf(p.x, p.y) + '.');
    MTN.drawPanel(game);
    return;
  }
  if (p.questDone) { MTN.log(game, 'Already done — now get back to Base Camp.'); MTN.drawPanel(game); return; }
  if (w.quest.key === 'beast') {
    var beast = null;
    game.enemies.forEach(function (e) { if (e.alive && e.kind === 'beast') beast = e; });
    if (beast) {
      MTN.log(game, 'The Pale Beast still lives — drive it out first (attack it).');
      MTN.drawPanel(game);
      return;
    }
  }
  p.questDone = true;
  p.returning = true;
  MTN.log(game, 'QUEST COMPLETE — ' + w.quest.name + '! Now return to Base Camp (region 1).');
  MTN.changePass(w, game.rng);
  MTN.log(game, w.changeNote);
  MTN.afterTurn(game);
};

/** Check for arrival back at Base Camp after the quest. */
MTN.checkReturn = function checkReturn(game) {
  var p = game.player;
  if (p.returning && !p.won && MTN.regionOf(p.x, p.y) === 1) {
    p.won = true;
    MTN.log(game, 'You step back into Base Camp. The run is complete.');
    MTN.drawMap(game);
    MTN.drawPanel(game);
    MTN.showEnd(game);
  }
};

/** One key press, dispatched. */
MTN.handleKey = function handleKey(game, key) {
  var p = game.player;
  if (key === 'n' || key === 'N') {
    if (p.dead || p.won || game.log.length > 40) { MTN.newRun(game, null); return; }
    MTN.log(game, 'Press N again after the run ends to start a new seed.');
    MTN.drawPanel(game);
    return;
  }
  if (p.dead || p.won) return;
  var dir = MTN.KEY_DIRS[key];
  if (dir) {
    MTN.tryMove(game, dir[0], dir[1]);
    MTN.checkReturn(game);
    return;
  }
  if (key === 'g' || key === 'G') { MTN.takeHere(game); return; }
  if (key === 'q' || key === 'Q') { MTN.questAction(game); return; }
  if (key === 't' || key === 'T') {
    var e = MTN.adjacentEnemy(game);
    if (e) { MTN.log(game, MTN.torchScare(game, e)); MTN.afterTurn(game); }
    else { MTN.log(game, 'No enemy close enough to scare.'); MTN.drawPanel(game); }
    return;
  }
  if (key === 'e' || key === 'E') { MTN.log(game, MTN.eatRation(game)); MTN.afterTurn(game); return; }
  if (key === 'r' || key === 'R') { MTN.log(game, MTN.rest(game)); MTN.afterTurn(game); return; }
};

/** Wire the keyboard up to a game. */
MTN.bindKeys = function bindKeys(game) {
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'ArrowUp' || ev.key === 'ArrowDown' || ev.key === 'ArrowLeft' || ev.key === 'ArrowRight' || ev.key === ' ') ev.preventDefault();
    MTN.handleKey(game, ev.key);
  });
};
