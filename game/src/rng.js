// rng.js — one job: a small seeded random number generator.
// Every run of the game is fixed by its seed, so the same seed always
// builds the same mountain pass, quest and clue.
var MTN = window.MTN || (window.MTN = {});

/** Mulberry32: a tiny fast seeded PRNG. seed is a 32-bit integer. */
MTN.makeRng = function makeRng(seed) {
  var a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** A random integer in [min, max] from rng. */
MTN.randInt = function randInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
};

/** Pick one element of arr using rng. */
MTN.pick = function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
};

/** Shuffle a copy of arr in place order using rng (Fisher-Yates). */
MTN.shuffle = function shuffle(rng, arr) {
  var out = arr.slice();
  for (var i = out.length - 1; i > 0; i--) {
    var j = Math.floor(rng() * (i + 1));
    var tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
};

/** Turn a seed string like "MTN-3607" into a 32-bit number. */
MTN.seedNumber = function seedNumber(seedText) {
  var h = 2166136261;
  for (var i = 0; i < seedText.length; i++) {
    h ^= seedText.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};
