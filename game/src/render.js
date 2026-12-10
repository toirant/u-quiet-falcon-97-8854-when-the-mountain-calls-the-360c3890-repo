// render.js — one job: draw the pass and the side panel.
// The map is drawn on a canvas, one ASCII glyph per cell; the panel is
// plain HTML so the seed, region, quest, clue and gear stay readable.
var MTN = window.MTN || (window.MTN = {});

MTN.CELL_W = 12;
MTN.CELL_H = 18;

MTN.TILE_COLORS = {
  '.': '#8a7f6a', ',': '#6f6a5e', '#': '#5d5348', '^': '#cfd6dd',
  '~': '#5aa9e6', '=': '#c9a86a', 'T': '#4e9a51', 'o': '#9a938a',
  '*': '#e8f1f8', 'i': '#9fd8ef', 'X': '#b0483e',
  'R': '#ffd75e', 'C': '#ffd75e', 'F': '#ff9d4e', 'W': '#c9b8ff',
  'P': '#e8e0cc', '%': '#a8e6a1', 'A': '#ff6b9d', 'B': '#ff6b6b',
};

MTN.TILE_BG = {
  '~': '#12242f', '=': '#2a2118', 'i': '#0e2430', 'X': '#2a1210',
};

/** Draw the whole map for the current game state. */
MTN.drawMap = function drawMap(game) {
  var canvas = document.getElementById('map');
  var ctx = canvas.getContext('2d');
  ctx.fillStyle = '#11141b';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.font = '14px "DejaVu Sans Mono", "Courier New", monospace';
  ctx.textBaseline = 'middle';
  var world = game.world;
  var player = game.player;
  var dark = MTN.isDark(world, player);
  var px = player.x;
  var py = player.y;

  for (var y = 0; y < MTN.HEIGHT; y++) {
    for (var x = 0; x < MTN.WIDTH; x++) {
      var cx = x * MTN.CELL_W;
      var cy = y * MTN.CELL_H;
      if (dark) {
        var d = Math.abs(x - px) + Math.abs(y - py);
        if (d > 3) { ctx.fillStyle = '#0a0c10'; ctx.fillRect(cx, cy, MTN.CELL_W, MTN.CELL_H); continue; }
      }
      var t = world.grid[y][x];
      var bg = MTN.TILE_BG[t];
      if (bg) { ctx.fillStyle = bg; ctx.fillRect(cx, cy, MTN.CELL_W, MTN.CELL_H); }
      ctx.fillStyle = MTN.TILE_COLORS[t] || '#d8d3c3';
      ctx.fillText(t, cx + 2, cy + MTN.CELL_H / 2 + 1);
    }
  }

  // Creatures, then the goal marker, then the adventurer on top.
  game.enemies.forEach(function (e) {
    if (!e.alive) return;
    if (dark && Math.abs(e.x - px) + Math.abs(e.y - py) > 3) return;
    ctx.fillStyle = e.kind === 'beast' ? '#ff6b6b' : '#ff9d7a';
    ctx.fillText(e.glyph, e.x * MTN.CELL_W + 2, e.y * MTN.CELL_H + MTN.CELL_H / 2 + 1);
  });
  ctx.fillStyle = '#ffd75e';
  ctx.fillText('@', px * MTN.CELL_W + 2, py * MTN.CELL_H + MTN.CELL_H / 2 + 1);
};

/** Refresh every panel box from the game state. */
MTN.drawPanel = function drawPanel(game) {
  var world = game.world;
  var p = game.player;
  var region = MTN.regionOf(p.x, p.y);
  document.getElementById('seed-line').textContent = 'Seed ' + world.seedText + '  ·  ' + world.seedNum;
  document.getElementById('region-line').textContent =
    region + ' / 9 — ' + MTN.REGION_NAMES[region - 1] + (world.changed ? '  ·  PASS CHANGED' : '');
  document.getElementById('region-fill').style.width = Math.round((region / 9) * 100) + '%';
  document.getElementById('quest-line').textContent =
    (p.questDone ? 'DONE — ' : '') + world.quest.name + (p.returning ? '  ·  RETURN TO BASE CAMP' : '');
  document.getElementById('clue-line').textContent = world.clue;
  var gear = p.gear.length ? p.gear.join(', ') : 'none yet — search the caches (R C F W P)';
  document.getElementById('gear-line').textContent = 'Gear: ' + gear + '  ·  Rations: ' + p.rations;
  document.getElementById('vitals-line').textContent =
    'HP ' + Math.max(0, p.hp) + '/' + p.maxHp + '  ·  Stamina ' + p.stamina + '/' + p.maxStamina +
    '  ·  Turns ' + p.turns + '  ·  Foes beaten ' + p.kills +
    '  ·  Regions seen ' + p.regionsSeen.length + '/9';
  document.getElementById('choice-line').textContent = MTN.choiceText(game);
  var logEl = document.getElementById('log-line');
  logEl.textContent = game.log.slice(-5).join('\n');
  var banner = document.getElementById('banner');
  if (world.changed && p.returning) {
    banner.textContent = world.changeNote;
    banner.classList.remove('hidden');
  } else if (p.questDone && !p.returning) {
    banner.textContent = 'QUEST DONE — now get back to Base Camp alive.';
    banner.classList.remove('hidden');
  } else {
    banner.classList.add('hidden');
  }
};

/** Show the end-of-run card with the run's outcome. */
MTN.showEnd = function showEnd(game) {
  var p = game.player;
  var w = game.world;
  var title = document.getElementById('end-title');
  var outcome = document.getElementById('end-outcome');
  if (p.won) {
    title.textContent = 'YOU MADE IT DOWN';
    outcome.textContent = 'Quest complete: ' + w.quest.name + '. You carried the mountain\'s answer ' +
      'back to Base Camp through a pass that had changed behind you.';
  } else {
    title.textContent = 'THE MOUNTAIN KEEPS YOU';
    outcome.textContent = 'Death ends the run. ' + (p.cause || 'The pass was too much.');
  }
  var lines = [
    'Seed: ' + w.seedText + '  ·  Quest: ' + w.quest.name,
    'Turns: ' + p.turns + '  ·  Regions reached: ' + p.regionsSeen.length + '/9 (farthest: region ' +
      Math.max.apply(null, p.regionsSeen) + ' — ' + MTN.REGION_NAMES[Math.max.apply(null, p.regionsSeen) - 1] + ')',
    'Foes beaten: ' + p.kills + '  ·  Gear found: ' + (p.gear.length ? p.gear.join(', ') : 'none'),
    'Quest: ' + (p.questDone ? 'completed' : 'unfinished') + '  ·  Returned: ' + (p.won ? 'yes' : 'no'),
    'Outcome: ' + (p.won ? 'VICTORY — the run is complete.' : 'DEFEAT — ' + (p.cause || 'the run ends here.')),
  ];
  document.getElementById('end-stats').textContent = lines.join('\n');
  document.getElementById('endscreen').classList.remove('hidden');
};

/** Hide the end card (a new run starts). */
MTN.hideEnd = function hideEnd() {
  document.getElementById('endscreen').classList.add('hidden');
};
