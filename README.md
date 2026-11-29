# Duel Bangau vs Komodo

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Ci3hu1/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Ci3hu1/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

A two-player fighting game in one keyboard — an original duel between a
white heron (**Bangau**) and a giant Komodo dragon (**Komodo**) on a dusk
temple courtyard. Vanilla JavaScript + HTML5 Canvas, no libraries, no
network, synthesised Web Audio.

## Play

```bash
node serve.ts   # then open http://localhost:8080
```

- **1** — Versus 2P · **2** — vs CPU · **M** mute · **R** replay · **Esc** menu
- **P1 (Bangau):** A/D move · W jump · S block · F jab · G kick · H special
- **P2 (Komodo):** ←/→ move · ↑ jump · ↓ block · , jab · . kick · / special

Best of 3 rounds, 60 seconds per round. Each fighter has 3 moves with
different reach and recovery: a fast short jab, a mid-range kick, and a
slow long-range special on a cooldown. Blocking (hold) cuts a hit to
1 chip damage. Hits freeze both fighters for a few frames (hitstop);
a KO plays in slow motion.

## The match-up

Bangau is faster with a longer jab (the beak) but hits lighter; Komodo
is slower, hits harder, and its thick hide shortens hitstun. Bangau
wins the neutral game, Komodo wins any single exchange — the round
turns on reading the opponent's special startup and blocking it.

## Structure

- `game/src/fighters.js` — fighter data + move sets
- `game/src/combat.js` — hitboxes, hitstop, damage, block, rounds (pure logic, Node-tested)
- `game/src/ai.js` — CPU opponent
- `game/src/stage.js` — dusk temple courtyard (pre-rendered)
- `game/src/render.js` — fighters, HUD, particles, banners
- `game/src/audio.js` — synthesised Web Audio effects
- `game/src/input.js` — two-player keyboard maps
- `game/src/shots.js` — deterministic screenshot scenes
- `game/src/main.js` — fixed 60 Hz loop

Tests: `npm test` (Node, no browser). Screenshots: `node shoot.mjs`.

Built for the [make.fun bounty](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
"Make the best two-player fighting game" ($100, closes 30 Nov 2026).
See [STRATEGY.md](STRATEGY.md) for the measured move math.
