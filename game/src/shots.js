// Duel Bangau vs Komodo — deterministic screenshot scenes (?shot=...).
// Each scene builds a REAL match through the real combat helpers, then
// poses it at a fixed frame with a seeded RNG, so the same seed always
// gives the same frame. Nothing is hand-drawn: the frame is what a short
// game really looks like.
import { createMatch, spawnSparks } from './combat.js';
import { mulberry32 } from './config.js';

function setAttack(f, move, frameInMove) {
  f.state = 'attack';
  f.move = move;
  f.moveFrame = frameInMove;
  f.frame = frameInMove;
  f.hitDone = false;
}

export function applyShot(match, name, seed = 1) {
  const rng = mulberry32(seed * 7919 + name.length * 131);
  const [a, b] = match.fighters;
  match.phase = 'fight';
  match.phaseFrame = 0;
  match.hitstop = 0;
  match.slowmo = 0;
  match.shake = 0;

  if (name === 'cover') {
    // Both fighters mid-fight, full health, Bangau's jab about to land.
    match.round = 1;
    match.timer = 52 * 60;
    a.x = 460; a.facing = 1; a.hp = 100;
    b.x = 700; b.facing = -1; b.hp = 100;
    setAttack(a, 'jab', 5); // active frame: beak extended
    b.state = 'idle'; b.frame = 12;
    match.frame = 240;
  } else if (name === 'special') {
    // Bangau's Sayap Senja connects: Komodo in hitstun, sparks bursting.
    match.round = 1;
    match.timer = 38 * 60;
    a.x = 470; a.facing = 1; a.hp = 88; a.cooldown = 150;
    b.x = 640; b.facing = -1; b.hp = 61;
    setAttack(a, 'special', 18); // active frame, wings wide
    b.state = 'hit'; b.hitstun = 22; b.frame = 6; b.vx = 6;
    spawnSparks(match, 610, 120, 30, '#ffd23e', rng);
    spawnSparks(match, 640, 90, 14, '#ff7a2a', rng);
    match.shake = 4;
    match.frame = 620;
  } else if (name === 'ko') {
    // End of round 2: Bangau KO'd on the floor, Komodo wins the round.
    match.round = 2;
    match.timer = 12 * 60;
    match.phase = 'roundEnd';
    match.phaseFrame = 60; // past the K.O.! flash: banner reads
    a.x = 430; a.facing = 1; a.hp = 0;
    a.state = 'ko'; a.frame = 40; a.wins = 0;
    b.x = 700; b.facing = -1; b.hp = 54; b.wins = 1;
    b.state = 'win'; b.frame = 30;
    match.roundWinner = b;
    spawnSparks(match, 430, 40, 8, '#ff5a2a', rng);
    match.frame = 1500;
  } else if (name === 'block') {
    // Komodo blocks Bangau's kick: blue block sparks, range marker visible.
    // Gap 170: the kick leg (tip ~x 614) reaches Komodo's guard (front ~622).
    match.round = 1;
    match.timer = 44 * 60;
    a.x = 500; a.facing = 1; a.hp = 100;
    b.x = 670; b.facing = -1; b.hp = 97; // 3 chip hits taken earlier
    setAttack(a, 'kick', 9); // active frame: leg extended
    b.state = 'block'; b.frame = 8;
    spawnSparks(match, 626, 62, 18, '#7fd4ff', rng);
    spawnSparks(match, 640, 90, 8, '#ffffff', rng);
    match.frame = 400;
  }
  return match;
}

export function createShotMatch(name, seed = 1) {
  const match = createMatch('versus');
  return applyShot(match, name, seed);
}
