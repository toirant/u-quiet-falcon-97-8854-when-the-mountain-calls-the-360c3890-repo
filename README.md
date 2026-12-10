[![make.fun](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/toirant/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890-repo/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/toirant/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890-repo/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

# When the Mountain Calls — an ASCII roguelike

An original desktop-browser ASCII roguelike, built for the
[make.fun bounty](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
($8, one place, deadline Wed Dec 16 13:00 UTC).

One adventurer, shown as `@`, crosses a seeded mountain pass of nine
connected regions, one keyboard turn at a time. Each seed sets exactly one
quest — recover the Sun Relic, break the Stone Curse, or drive out the Pale
Beast — and a true clue points the way. Gear found in the pass gates the
danger: the Climbing Rope crosses meltwater, Crampons walk the ice of
region 6, the Storm Torch lights the Dark Hollow, the Wind Cloak stands the
cold wind of region 8, and the Iron Piton hits harder. When the quest is
done, the pass changes behind you — rockfall seals the low passes, a new
side trail opens down the eastern wall, and snow blows in. Death ends the
run, and the run reports its outcome.

## How to play

Open `game/index.html` in desktop Chrome (no network needed, no build step).

- Move: arrows / WASD / HJKL — one key, one turn; enemies move after you.
- `G`: take gear or a ration on your tile. `Q`: the quest action at the goal.
- `T`: raise the torch at an adjacent enemy. `E`: eat a ration (+6 HP).
- `R`: rest (+3 stamina, +1 HP). `N`: a new seed after the run ends.

An ordinary encounter is a real choice: attack (stamina costs), scare a
torch-fearing wolf off with no fight, eat and hold, or step back and
retreat — a wolf only chases within its range, and a narrow pass stops it
following.

## Layout

- `game/index.html` — page shell and panel layout
- `game/style.css` — the look: dark mountain, gold type
- `game/src/rng.js` — seeded random numbers (mulberry32)
- `game/src/world.js` — the seeded pass: nine regions, quest, clue, gear, the changed pass
- `game/src/entities.js` — the adventurer, the creatures, what a tile does to you
- `game/src/combat.js` — encounters: attack, torch, rations, rest, enemy turns
- `game/src/render.js` — canvas map and side panel (seed, region, quest, clue, gear)
- `game/src/input.js` — keyboard turns
- `game/src/shots.js` — the four screenshot moments, staged through the game's own functions
- `game/src/main.js` — boot: seed and shot from the URL, keyboard wired up
- `main.ts` — the entry program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json` with the kit's `buildDossier`
- `vendor/makefun-game.ts` — make.fun's game library, unchanged

Art & code: original ASCII work by toirant — mountain glyphs drawn in-game,
no external assets.

## Screenshots

1. `1-cover.png` — the pass at the start: seed, region 1/9, quest, true clue, gear
2. `2-encounter.png` — an ordinary encounter: a Snow Wolf at arm's length, attack / torch / ration / rest
3. `3-return.png` — the quest done, the pass changed: rockfall, the new side trail
4. `4-end.png` — death ends the run, with its outcome reported
