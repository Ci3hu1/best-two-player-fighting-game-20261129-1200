// Duel Bangau vs Komodo — combat engine. Pure logic, no DOM, no audio:
// the same module runs in the browser and in `node --test tests/`.
// Fixed 60 Hz step; hitstop freezes both fighters; KO slow-mo is a
// match-level timescale applied in stepMatch.
import { FIGHTERS } from './fighters.js';
import {
  FPS, GRAVITY, ROUNDS_TO_WIN, ROUND_TIME_S,
  STAGE_LEFT, STAGE_RIGHT, mulberry32,
} from './config.js';

export function createFighter(defId, x, facing) {
  const def = FIGHTERS[defId];
  return {
    defId, def, x, y: 0, vx: 0, vy: 0, facing,
    hp: def.hp, state: 'idle', frame: 0,
    move: null, moveFrame: 0, hitDone: false,
    cooldown: 0, hitstun: 0, blockstun: 0,
    wins: 0, onGround: true,
  };
}

export function createMatch(mode = 'versus') {
  return {
    mode, round: 1, phase: 'intro', phaseFrame: 0,
    timer: ROUND_TIME_S * FPS, hitstop: 0, slowmo: 0,
    fighters: [
      createFighter('bangau', 470, 1),
      createFighter('komodo', 810, -1),
    ],
    particles: [], shake: 0, winner: null, roundWinner: null,
    events: [], frame: 0, rngSeed: 1,
  };
}

// Body box in world coords (x horizontal, y = height above ground).
export function bodyBox(f) {
  return { x0: f.x - f.def.width / 2, x1: f.x + f.def.width / 2, y0: 0, y1: f.def.height };
}

// Attack box: starts at the fighter's front edge and extends `reach`
// forward, in the move's height band.
export function attackBox(f, move) {
  const front = f.x + f.facing * (f.def.width / 2);
  const far = front + f.facing * move.reach;
  return {
    x0: Math.min(front, far), x1: Math.max(front, far),
    y0: f.def.height * move.y0, y1: f.def.height * move.y1,
  };
}

function overlap(a, b) {
  return a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
}

export function spawnSparks(match, x, y, n, color, rng) {
  const r = rng ?? Math.random;
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2;
    const sp = 2 + r() * 5;
    match.particles.push({
      kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.5,
      life: 10 + Math.floor(r() * 10), maxLife: 20, color, size: 2 + r() * 3,
    });
  }
}

function spawnDust(match, x, y, n, rng) {
  const r = rng ?? Math.random;
  for (let i = 0; i < n; i++) {
    match.particles.push({
      kind: 'dust', x: x + (r() - 0.5) * 40, y: y - r() * 6,
      vx: (r() - 0.5) * 2, vy: -0.5 - r(), life: 14 + Math.floor(r() * 10),
      maxLife: 24, color: '#b8a88a', size: 3 + r() * 4,
    });
  }
}

function updateParticles(match) {
  for (const p of match.particles) {
    p.x += p.vx; p.y += p.vy; p.vy += p.kind === 'spark' ? 0.25 : -0.02;
    p.life--;
  }
  match.particles = match.particles.filter((p) => p.life > 0);
  if (match.shake > 0) match.shake = Math.max(0, match.shake - 0.6);
}

// --- hit resolution -------------------------------------------------------

function tryHit(match, att, def, move, rng) {
  if (def.state === 'ko' || att.hitDone) return;
  if (!overlap(attackBox(att, move), bodyBox(def))) return;
  att.hitDone = true;
  const facingAttacker = Math.sign(att.x - def.x) || 1;
  const blocked = def.state === 'block' && def.facing === facingAttacker;
  const cx = (Math.max(attackBox(att, move).x0, bodyBox(def).x0)
    + Math.min(attackBox(att, move).x1, bodyBox(def).x1)) / 2;
  const cy = def.def.height * ((move.y0 + move.y1) / 2);
  if (blocked) {
    def.hp = Math.max(0, def.hp - 1); // chip damage
    def.blockstun = 8;
    def.state = 'blockstun';
    def.frame = 0;
    spawnSparks(match, cx, cy, 8, '#7fd4ff', rng);
    match.events.push({ type: 'block', x: cx, y: cy });
    return;
  }
  def.hp = Math.max(0, def.hp - move.damage);
  const stun = Math.max(6, 10 + move.damage - (def.def.armor || 0));
  def.state = 'hit';
  def.hitstun = stun;
  def.frame = 0;
  def.vx = move.knock * att.facing;
  match.hitstop = move.hitstop;
  match.shake = move.damage >= 16 ? 7 : 3;
  spawnSparks(match, cx, cy, 12 + move.damage, '#ffd23e', rng);
  match.events.push({ type: 'hit', damage: move.damage, x: cx, y: cy });
  if (def.hp <= 0) {
    def.state = 'ko';
    def.frame = 0;
    def.vx = move.knock * 1.5 * att.facing;
    spawnSparks(match, def.x, def.def.height * 0.6, 26, '#ff5a2a', rng);
    match.events.push({ type: 'ko', x: def.x, y: def.def.height * 0.6 });
  }
}

// --- per-fighter step -----------------------------------------------------

function startMove(f, key) {
  const move = f.def.moves[key];
  if (!move) return false;
  if (key === 'special' && f.cooldown > 0) return false;
  f.state = 'attack';
  f.move = key;
  f.moveFrame = 0;
  f.hitDone = false;
  f.frame = 0;
  if (key === 'special') f.cooldown = move.cooldown;
  return true;
}

function stepFighter(match, f, foe, input, rng) {
  if (f.cooldown > 0) f.cooldown--;
  if (f.state === 'ko') {
    f.frame++;
    f.x += f.vx;
    f.vx *= 0.86;
    f.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, f.x));
    return;
  }
  if (f.state === 'win') { f.frame++; return; }
  if (f.state === 'hit' || f.state === 'blockstun') {
    const stun = f.state === 'hit' ? f.hitstun : f.blockstun;
    if (f.state === 'hit') f.hitstun--;
    else f.blockstun--;
    f.x += f.vx;
    f.vx *= 0.82;
    f.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, f.x));
    f.frame++;
    if (stun <= 1) { f.state = 'idle'; f.frame = 0; f.vx = 0; }
    return;
  }
  if (f.state === 'attack') {
    const move = f.def.moves[f.move];
    f.moveFrame++;
    f.frame++;
    // Special lunges forward during startup.
    if (move.lunge && f.moveFrame <= move.startup) f.x += f.facing * move.lunge;
    if (f.moveFrame >= move.startup && f.moveFrame < move.startup + move.active) {
      tryHit(match, f, foe, move, rng);
    }
    if (f.moveFrame >= move.startup + move.active + move.recovery) {
      f.state = 'idle'; f.move = null; f.moveFrame = 0; f.frame = 0;
    }
    f.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, f.x));
    return;
  }
  // Grounded, free: face the opponent, then move / jump / block / attack.
  if (f.onGround) f.facing = foe.x >= f.x ? 1 : -1;
  if (f.state === 'jump') {
    f.vy += GRAVITY;
    f.y += f.vy;
    f.x += f.vx;
    if (f.y <= 0) {
      f.y = 0; f.vy = 0; f.vx = 0; f.onGround = true;
      f.state = 'idle'; f.frame = 0;
      spawnDust(match, f.x, 0, 5, rng);
      match.events.push({ type: 'land', x: f.x });
    }
    f.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, f.x));
    f.frame++;
    return;
  }
  if (input.block && f.onGround) {
    if (f.state !== 'block') { f.state = 'block'; f.frame = 0; }
    f.frame++;
    return;
  }
  if (input.jump && f.onGround) {
    f.state = 'jump'; f.onGround = false; f.vy = f.def.jumpVel;
    f.vx = (input.right ? 1 : 0 - (input.left ? 1 : 0)) * f.def.walkSpeed * 0.8;
    f.frame = 0;
    match.events.push({ type: 'jump', x: f.x });
    return;
  }
  if (input.jab) { if (startMove(f, 'jab')) match.events.push({ type: 'swing', move: 'jab', x: f.x }); return; }
  if (input.kick) { if (startMove(f, 'kick')) match.events.push({ type: 'swing', move: 'kick', x: f.x }); return; }
  if (input.special) { if (startMove(f, 'special')) match.events.push({ type: 'swing', move: 'special', x: f.x }); return; }
  const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (dir !== 0) {
    f.state = 'walk';
    f.x += dir * f.def.walkSpeed;
    f.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, f.x));
    f.frame++;
  } else if (f.state !== 'idle') {
    f.state = 'idle'; f.frame = 0;
  } else {
    f.frame++;
  }
}

// --- round / match flow ---------------------------------------------------

function resetRound(match) {
  const [a, b] = match.fighters;
  const wa = a.wins, wb = b.wins;
  match.fighters = [
    createFighter('bangau', 470, 1),
    createFighter('komodo', 810, -1),
  ];
  match.fighters[0].wins = wa;
  match.fighters[1].wins = wb;
  match.timer = ROUND_TIME_S * FPS;
  match.hitstop = 0;
  match.slowmo = 0;
  match.particles = [];
  match.shake = 0;
  match.roundWinner = null;
}

function endRound(match, winnerIdx) {
  // winnerIdx: 0 | 1, or null for a draw (replay the round).
  match.phase = 'roundEnd';
  match.phaseFrame = 0;
  match.slowmo = 75; // KO slow-mo: step every 3rd tick for ~1.25 s
  if (winnerIdx === null) {
    match.roundWinner = null;
    match.events.push({ type: 'draw' });
    return;
  }
  const w = match.fighters[winnerIdx];
  const l = match.fighters[1 - winnerIdx];
  w.wins++;
  w.state = 'win';
  w.frame = 0;
  match.roundWinner = w;
  match.events.push({ type: 'roundWin', winner: w.defId });
  if (l.hp > 0) { l.state = 'hit'; l.hitstun = 999; l.frame = 0; }
}

// --- top-level step ---------------------------------------------------------

export const EMPTY_INPUT = Object.freeze({
  left: false, right: false, jump: false, block: false,
  jab: false, kick: false, special: false,
});

export function stepMatch(match, inputs, rng) {
  const r = rng ?? Math.random;
  match.frame++;
  updateParticles(match);
  if (match.hitstop > 0) { match.hitstop--; return; }
  if (match.slowmo > 0) {
    match.slowmo--;
    if (match.frame % 3 !== 0) return; // slow motion: 1 step in 3
  }
  if (match.phase === 'intro') {
    match.phaseFrame++;
    if (match.phaseFrame >= 75) { match.phase = 'fight'; match.phaseFrame = 0; match.events.push({ type: 'fight' }); }
    return;
  }
  if (match.phase === 'fight') {
    match.timer--;
    if (match.timer <= 0) {
      const [a, b] = match.fighters;
      endRound(match, a.hp === b.hp ? null : (a.hp > b.hp ? 0 : 1));
      return;
    }
    const [a, b] = match.fighters;
    stepFighter(match, a, b, inputs?.p1 ?? EMPTY_INPUT, r);
    stepFighter(match, b, a, inputs?.p2 ?? EMPTY_INPUT, r);
    // Keep fighters from walking through each other.
    const minGap = (a.def.width + b.def.width) / 2 - 6;
    if (Math.abs(a.x - b.x) < minGap && a.y < 40 && b.y < 40) {
      const mid = (a.x + b.x) / 2;
      const dir = a.x < b.x ? -1 : 1;
      a.x = mid + dir * minGap / 2;
      b.x = mid - dir * minGap / 2;
    }
    const loserIdx = match.fighters.findIndex((f) => f.hp <= 0);
    if (loserIdx !== -1) {
      const loser = match.fighters[loserIdx];
      if (loser.state !== 'ko') { loser.state = 'ko'; loser.frame = 0; loser.vx = 0; }
      endRound(match, 1 - loserIdx);
    }
    return;
  }
  if (match.phase === 'roundEnd') {
    match.phaseFrame++;
    if (match.phaseFrame >= 150) {
      if (match.roundWinner && match.roundWinner.wins >= ROUNDS_TO_WIN) {
        match.phase = 'matchEnd';
        match.phaseFrame = 0;
        match.winner = match.roundWinner;
        match.events.push({ type: 'matchWin', winner: match.winner.defId });
      } else {
        if (match.roundWinner) match.round++;
        resetRound(match);
        match.phase = 'intro';
        match.phaseFrame = 0;
      }
    }
    return;
  }
  if (match.phase === 'matchEnd') {
    match.phaseFrame++;
  }
}

// Serialize the parts that decide a replay (for the determinism test).
export function stateDigest(match) {
  return JSON.stringify({
    round: match.round, phase: match.phase, timer: match.timer,
    f: match.fighters.map((f) => ({
      x: Math.round(f.x * 100) / 100, y: Math.round(f.y * 100) / 100,
      hp: f.hp, state: f.state, wins: f.wins, cooldown: f.cooldown,
    })),
    particles: match.particles.length,
  });
}

export { mulberry32 };
