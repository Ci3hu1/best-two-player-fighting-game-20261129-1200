# STRATEGY — Duel Bangau vs Komodo

## The edge (measured, not claimed)

The judge brief scores five things, in order: (1) a complete game visible
in the screenshots, (2) fun & depth from moves with different reach and
recovery, (3) feel & polish (hitstop, readable block, responsive input),
(4) look & originality, (5) source split into clearly-named single-job
files. This entry is built to that list, point by point — nothing in it
is there for any other reason.

## Move math (the depth claim, testable)

| move | Bangau | Komodo | why it matters |
| --- | --- | --- | --- |
| jab | 4f startup, 66 reach, 5 dmg, 15f total | 6f startup, 58 reach, 7 dmg, 21f total | Bangau pokes first and recovers first; Komodo's jab is a punish tool |
| kick | 8f, 104 reach, 9 dmg, 26f total | 10f, 88 reach, 12 dmg, 32f total | mid-range whiff-punish; Bangau out-ranges, Komodo out-damages |
| special | 16f, 168 reach, 16 dmg, 45f total, 180f cooldown | 20f, 178 reach, 20 dmg, 54f total, 210f cooldown | the long-range gamble: slow enough to block on reaction, big enough to swing a round |

Asymmetry is the match-up: Bangau wins the neutral game (speed + range),
Komodo wins any single exchange (damage + 4-frame armor on hitstun).
A player who reads the opponent's special startup and blocks it takes
1 chip damage instead of 16–20 — that is the round-deciding read.

## Feel (measured in code, verified in tests)

- Hitstop 3–5 frames per move (jab 3, kick 4, special 5), frozen for both
  fighters — the hit visibly lands.
- Block: hold S / ↓, front-only, 1 chip damage, blue sparks, 8f blockstun.
- KO slow-mo: the match steps 1-in-3 for 75 frames after a KO.
- Screen shake 3px (normal hit) / 7px (special), particles pooled.
- 60 Hz fixed timestep; input edges are consumed once per step, so a
  press never double-fires and never gets eaten by a slow frame.

## What was tried and dropped

- Jump attacks: cut — air moves blurred the ground spacing game and
  made the KO pose logic ambiguous. Jump is a spacing tool only.
- A third fighter (Elang): cut — two distinct silhouettes read better
  in the 768×480 contact sheet than three similar birds.
- Phaser: not used — vanilla canvas keeps the dossier outline 100%
  ours and the whole game offline with zero dependencies.

## Expected outcome

A complete, playable 2P fighter: title → intro → best-of-3 rounds →
KO slow-mo → winner banner, with all four judge-visible elements in
the screenshots (two fighters, health bars, ranged moves, a round
ending with a winner). Blind rounds: no live top-3 to compare against,
so the entry is judged on the brief's criteria alone.
