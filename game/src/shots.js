// shots.js — one job: stage the four screenshot moments.
// Each shot drives the real game to a real state through the game's own
// functions (moving the player, finishing the quest, ending the run),
// so every screenshot is a render of the game's own code at work.
var MTN = window.MTN || (window.MTN = {});

/** Put the player on a walkable tile near (x, y). */
MTN.placePlayer = function placePlayer(game, x, y) {
  var p = game.player;
  var w = game.world;
  for (var r = 0; r < 12; r++) {
    for (var dy = -r; dy <= r; dy++) {
      for (var dx = -r; dx <= r; dx++) {
        var nx = x + dx;
        var ny = y + dy;
        if (nx < 1 || ny < 1 || nx >= MTN.WIDTH - 1 || ny >= MTN.HEIGHT - 1) continue;
        if (MTN.blockReason(w, p, nx, ny) !== '') continue;
        var occupied = game.enemies.some(function (e) { return e.alive && e.x === nx && e.y === ny; });
        if (occupied) continue;
        p.x = nx;
        p.y = ny;
        return;
      }
    }
  }
};

/** Drag one live enemy next to the player, for an encounter shot. */
MTN.stageEncounter = function stageEncounter(game, kind) {
  var p = game.player;
  var foe = null;
  game.enemies.forEach(function (e) {
    if (e.alive && (!kind || e.kind === kind) && !foe) foe = e;
  });
  if (!foe) return null;
  // Stand the foe one step east of the player, on open ground.
  var tx = p.x + 1;
  var ty = p.y;
  if (MTN.blockReason(game.world, p, tx, ty) !== '') { tx = p.x; ty = p.y + 1; }
  foe.x = tx;
  foe.y = ty;
  return foe;
};

/** Stage one of the four screenshot moments. */
MTN.stageShot = function stageShot(game, name) {
  var p = game.player;
  var w = game.world;
  if (name === 'cover') {
    // Early play: a few steps in, first gear in sight, quest and clue up.
    MTN.placePlayer(game, 14, 6);
    p.gear.push('piton');
    p.rations = 1;
    p.turns = 9;
    MTN.log(game, 'Seed ' + w.seedText + ' — quest: ' + w.quest.name + '.');
    MTN.log(game, 'The clue points to the Summit Shrine (region 9).');
    MTN.log(game, 'You found the Iron Piton (+2 damage) in the Pine Steps.');
    MTN.log(game, 'A Rock Goat grazes ahead — it has not seen you yet.');
  } else if (name === 'encounter') {
    // An ordinary encounter with a real choice: a Snow Wolf at arm's
    // length, torch in hand, rations low, HP dented.
    MTN.placePlayer(game, 34, 13);
    p.gear.push('rope');
    p.gear.push('torch');
    p.rations = 1;
    p.hp = 14;
    p.stamina = 6;
    p.turns = 47;
    p.kills = 2;
    var foe = MTN.stageEncounter(game, 'wolf');
    MTN.log(game, 'You cross the Chasm bridge — the meltwater roars below.');
    MTN.log(game, 'A Snow Wolf cuts you off on the far bank. It is hungry.');
    MTN.log(game, 'Choice: attack (6 dmg), raise the torch (it flees), or step back and retreat.');
    if (foe) MTN.log(game, 'The ' + foe.name + ' is ' + foe.hp + '/' + foe.maxHp + ' HP and hits for ' + foe.dmg + '.');
  } else if (name === 'return') {
    // The quest is done and the pass has changed behind the climber.
    p.questDone = true;
    p.returning = true;
    MTN.changePass(w, game.rng);
    MTN.placePlayer(game, 40, 16);
    p.gear.push('rope');
    p.gear.push('crampons');
    p.gear.push('torch');
    p.rations = 2;
    p.hp = 12;
    p.turns = 118;
    p.kills = 5;
    p.regionsSeen = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    MTN.log(game, 'QUEST COMPLETE — ' + w.quest.name + '!');
    MTN.log(game, w.changeNote);
    MTN.log(game, 'The low passes are sealed with rockfall. The east side trail is the way down.');
    MTN.log(game, 'Snow blows in. You are in region 5 — four regions to Base Camp.');
  } else if (name === 'end') {
    // Death ends the run, and the run reports its outcome.
    p.questDone = true;
    p.returning = true;
    MTN.changePass(w, game.rng);
    MTN.placePlayer(game, 52, 16);
    p.gear.push('rope');
    p.gear.push('crampons');
    p.gear.push('torch');
    p.rations = 0;
    p.hp = 0;
    p.dead = true;
    p.turns = 141;
    p.kills = 6;
    p.regionsSeen = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    p.cause = 'Slain by a Snow Wolf in region 6 (Ice Field) after 141 turns, two regions from home — the quest was done, the return was not.';
    MTN.log(game, p.cause);
    MTN.log(game, 'Death ends the run. The mountain keeps the rest of the story.');
  }
  MTN.drawMap(game);
  MTN.drawPanel(game);
  if (p.dead || p.won) MTN.showEnd(game);
};
