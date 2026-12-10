// main.js — one job: start a run and keep it running.
// Reads ?seed= and ?shot= from the URL, builds the world, wires the
// keyboard, and draws the first frame. Nothing here knows about the
// dossier or the submission — it only plays the game.
var MTN = window.MTN || (window.MTN = {});

/** Start (or restart) a run on a seed. Null seed means a fresh random one. */
MTN.newRun = function newRun(game, seedText) {
  if (!seedText) {
    var n = 1000 + Math.floor(Math.random() * 9000);
    seedText = 'MTN-' + n;
  }
  var world = MTN.buildWorld(seedText);
  var rng = MTN.makeRng(world.seedNum);
  game.world = world;
  game.rng = rng;
  game.player = MTN.newPlayer(world.start);
  game.enemies = MTN.spawnEnemies(world, rng);
  game.log = [];
  MTN.hideEnd();
  MTN.log(game, 'Seed ' + seedText + ' — the mountain calls.');
  MTN.log(game, 'Quest: ' + world.quest.name + '.');
  MTN.log(game, world.clue);
  MTN.log(game, 'Move with arrows / WASD. G takes gear. Q works the quest.');
  MTN.drawMap(game);
  MTN.drawPanel(game);
  return game;
};

/** Boot the game from the page's URL parameters. */
MTN.boot = function boot() {
  var params = new URLSearchParams(window.location.search);
  var seed = params.get('seed') || 'MTN-3607';
  var shot = params.get('shot') || '';
  var game = { world: null, rng: null, player: null, enemies: [], log: [] };
  MTN.newRun(game, seed);
  if (shot) MTN.stageShot(game, shot);
  MTN.bindKeys(game);
  window.__game = game;
  document.title = 'When the Mountain Calls — seed ' + seed;
  return game;
};

document.addEventListener('DOMContentLoaded', function () {
  MTN.boot();
});
