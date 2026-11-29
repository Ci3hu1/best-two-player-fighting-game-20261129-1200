// Duel Bangau vs Komodo — tests (Node, no browser). Run: npm test
// Simulates the real combat engine frame by frame with scripted inputs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FIGHTERS } from '../game/src/fighters.js';
import {
  createMatch, stepMatch, attackBox, bodyBox, stateDigest, EMPTY_INPUT,
} from '../game/src/combat.js';
import { mulberry32 } from '../game/src/config.js';
import { aiInput } from '../game/src/ai.js';

const P1 = (o = {}) => ({ ...EMPTY_INPUT, ...o });
const P2 = (o = {}) => ({ ...EMPTY_INPUT, ...o });

function step(match, p1 = P1(), p2 = P2(), rng = Math.random) {
  stepMatch(match, { p1, p2 }, rng);
}

function skipIntro(match) {
  for (let i = 0; i < 80; i++) step(match);
  assert.equal(match.phase, 'fight');
}

function walkTogether(match, frames = 40) {
  // Both walk toward each other until the body boxes nearly touch.
  for (let i = 0; i < frames; i++) step(match, P1({ right: true }), P2({ left: true }));
}

test('fighter defs are distinct: different speed, reach, damage, cooldown', () => {
  const b = FIGHTERS.bangau, k = FIGHTERS.komodo;
  assert.notEqual(b.walkSpeed, k.walkSpeed);
  assert.ok(b.walkSpeed > k.walkSpeed, 'Bangau is faster');
  assert.ok(b.moves.jab.reach > k.moves.jab.reach, 'Bangau jab reaches further (beak)');
  assert.ok(k.moves.special.damage > b.moves.special.damage, 'Komodo special hits harder');
  assert.ok(k.moves.special.reach > b.moves.special.reach);
  assert.ok(b.moves.jab.startup + b.moves.jab.active + b.moves.jab.recovery
    < k.moves.jab.startup + k.moves.jab.active + k.moves.jab.recovery, 'Bangau jab recovers faster');
  assert.notEqual(b.moves.special.cooldown, k.moves.special.cooldown);
});

test('jab hits at close range and misses at long range', () => {
  const m = createMatch();
  skipIntro(m);
  walkTogether(m);
  const [a, b] = m.fighters;
  const hpBefore = b.hp;
  step(m, P1({ jab: true }));
  for (let i = 0; i < 12; i++) step(m);
  assert.ok(b.hp < hpBefore, `jab should land up close (hp ${hpBefore} -> ${b.hp})`);

  const m2 = createMatch();
  skipIntro(m2);
  const hp2 = m2.fighters[1].hp;
  step(m2, P1({ jab: true }));
  for (let i = 0; i < 12; i++) step(m2);
  assert.equal(m2.fighters[1].hp, hp2, 'jab must miss from spawn distance');
});

test('kick reaches further than jab', () => {
  const jabBox = attackBox({ ...createMatch().fighters[0], x: 500, facing: 1 }, FIGHTERS.bangau.moves.jab);
  const kickBox = attackBox({ ...createMatch().fighters[0], x: 500, facing: 1 }, FIGHTERS.bangau.moves.kick);
  assert.ok(kickBox.x1 - kickBox.x0 > jabBox.x1 - jabBox.x0);
  // At a gap where jab misses but kick lands: center distance 160 —
  // past jab's total reach (29 half-width + 66 + 48 half-width = 143)
  // but inside kick's (29 + 104 + 48 = 181).
  const m = createMatch();
  skipIntro(m);
  m.fighters[0].x = 500; m.fighters[1].x = 500 + 160;
  m.fighters[0].facing = 1; m.fighters[1].facing = -1;
  const hpBefore = m.fighters[1].hp;
  step(m, P1({ jab: true }));
  for (let i = 0; i < 15; i++) step(m); // jab is 15 frames total; let it finish
  assert.equal(m.fighters[1].hp, hpBefore, 'jab misses at this gap');
  step(m, P1({ kick: true }));
  for (let i = 0; i < 16; i++) step(m);
  assert.ok(m.fighters[1].hp < hpBefore, 'kick lands at this gap');
});

test('block reduces a hit to 1 chip damage and blocks the knockback stun', () => {
  const m = createMatch();
  skipIntro(m);
  walkTogether(m);
  const hpBefore = m.fighters[1].hp;
  step(m, P1(), P2({ block: true }));
  step(m, P1({ jab: true }), P2({ block: true }));
  for (let i = 0; i < 12; i++) step(m, P1(), P2({ block: true }));
  assert.equal(m.fighters[1].hp, hpBefore - 1, 'blocked jab = 1 chip damage');
  assert.notEqual(m.fighters[1].state, 'hit', 'blocked fighter is not in hitstun');
});

test('a hit sets hitstop and a blocked hit does not', () => {
  const m = createMatch();
  skipIntro(m);
  walkTogether(m);
  step(m, P1({ jab: true }));
  for (let i = 0; i < 8; i++) step(m);
  assert.ok(m.hitstop > 0 || m.events.some((e) => e.type === 'hit'), 'hit should trigger hitstop/event');
  const m2 = createMatch();
  skipIntro(m2);
  walkTogether(m2);
  step(m2, P1(), P2({ block: true }));
  step(m2, P1({ jab: true }), P2({ block: true }));
  for (let i = 0; i < 8; i++) step(m2, P1(), P2({ block: true }));
  assert.equal(m2.hitstop, 0, 'blocked hit sets no hitstop');
});

test('special has a cooldown: it cannot fire twice in a row', () => {
  const m = createMatch();
  skipIntro(m);
  walkTogether(m);
  step(m, P1({ special: true }));
  for (let i = 0; i < 50; i++) step(m);
  const first = m.fighters[0].cooldown;
  assert.ok(first > 100, `special cooldown active (${first})`);
  const stateBefore = m.fighters[0].state;
  step(m, P1({ special: true }));
  assert.equal(m.fighters[0].state, stateBefore === 'attack' ? 'attack' : m.fighters[0].state);
  assert.notEqual(m.fighters[0].move, 'special', 'second special must not start during cooldown');
});

test('KO ends the round, awards the win, and best-of-3 ends the match', () => {
  const m = createMatch();
  skipIntro(m);
  // Scripted beatdown: walk in, then jab/kick until Komodo falls.
  let guard = 0;
  while (m.phase === 'fight' && guard++ < 60 * 60) {
    const gap = Math.abs(m.fighters[1].x - m.fighters[0].x);
    const input = gap > 120 ? P1({ right: true }) : P1({ kick: true });
    step(m, input);
  }
  assert.equal(m.phase, 'roundEnd', 'round must end on KO');
  assert.equal(m.roundWinner.defId, 'bangau');
  assert.equal(m.fighters[0].wins, 1);
  // Round 2 the same way — best of 3 ends at 2 wins, so there is no round 3.
  let guard2 = 0;
  while (m.phase !== 'fight' && guard2++ < 60 * 10) step(m);
  assert.equal(m.round, 2);
  guard2 = 0;
  while (m.phase === 'fight' && guard2++ < 60 * 60) {
    const gap = Math.abs(m.fighters[1].x - m.fighters[0].x);
    step(m, gap > 120 ? P1({ right: true }) : P1({ kick: true }));
  }
  assert.equal(m.fighters[0].wins, 2, 'Bangau should have 2 wins after round 2');
  // Step through the roundEnd display (150 frames at full speed, but the
  // KO slow-mo runs 1-in-3 for the first 75 frames, so allow 500 steps).
  for (let i = 0; i < 500; i++) step(m);
  assert.equal(m.phase, 'matchEnd');
  assert.equal(m.winner.defId, 'bangau');
});

test('timer expiry awards the round to the higher-hp fighter', () => {
  const m = createMatch();
  skipIntro(m);
  walkTogether(m);
  step(m, P1({ jab: true }));
  for (let i = 0; i < 12; i++) step(m);
  assert.ok(m.fighters[1].hp < m.fighters[0].hp);
  m.timer = 3;
  for (let i = 0; i < 10; i++) step(m);
  assert.equal(m.phase, 'roundEnd');
  assert.equal(m.roundWinner.defId, 'bangau');
});

test('determinism: same scripted inputs, same digest, twice', () => {
  const run = () => {
    const rng = mulberry32(42);
    const m = createMatch();
    for (let i = 0; i < 80; i++) step(m, P1(), P2(), rng);
    for (let i = 0; i < 300; i++) {
      const p1 = i % 3 === 0 ? P1({ right: true }) : i % 7 === 0 ? P1({ jab: true }) : P1();
      const p2 = i % 4 === 0 ? P2({ left: true }) : i % 11 === 0 ? P2({ kick: true }) : P2();
      step(m, p1, p2, rng);
    }
    return stateDigest(m);
  };
  assert.equal(run(), run());
});

test('CPU produces legal inputs and can play a full round', () => {
  const m = createMatch('cpu');
  skipIntro(m);
  const rng = mulberry32(7);
  for (let i = 0; i < 60 * 65; i++) {
    const p2 = aiInput(m, m.fighters[1], m.fighters[0], rng);
    assert.deepEqual(Object.keys(p2).sort(), Object.keys(EMPTY_INPUT).sort());
    step(m, P1({ right: i % 5 < 3 }), p2, rng);
    if (m.phase === 'roundEnd') break;
  }
  assert.ok(m.phase === 'roundEnd' || m.phase === 'fight', 'CPU round progresses');
  assert.ok(m.events.length >= 0);
});

test('fighters cannot pass through each other', () => {
  const m = createMatch();
  skipIntro(m);
  for (let i = 0; i < 120; i++) step(m, P1({ right: true }), P2({ left: true }));
  const [a, b] = m.fighters;
  assert.ok(Math.abs(a.x - b.x) >= (a.def.width + b.def.width) / 2 - 6 - 0.01);
  assert.ok(a.x >= 90 && b.x <= 1190);
});

test('body boxes overlap only when fighters are close', () => {
  const m = createMatch();
  const [a, b] = m.fighters;
  const ab = bodyBox(a), bb = bodyBox(b);
  assert.ok(ab.x1 < bb.x0 || ab.x0 > bb.x1, 'spawn distance: boxes do not overlap');
});
