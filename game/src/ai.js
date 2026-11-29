// Duel Bangau vs Komodo — simple CPU opponent (bonus mode, P1 vs CPU).
// No learning, no memorised patterns: approach when far, pick the move
// whose reach fits the gap, block sometimes when the opponent winds up,
// jump occasionally. rng is injected so tests can seed it.
import { EMPTY_INPUT } from './combat.js';

export function aiInput(match, me, foe, rng) {
  const r = rng ?? Math.random;
  const out = { ...EMPTY_INPUT };
  if (match.phase !== 'fight') return out;
  if (me.state === 'attack' || me.state === 'hit' || me.state === 'blockstun' || me.state === 'ko') return out;
  const gap = Math.abs(foe.x - me.x) - (me.def.width + foe.def.width) / 2;
  const toward = foe.x > me.x;
  const foeAttacking = foe.state === 'attack' && foe.moveFrame < (foe.def.moves[foe.move]?.startup ?? 99);

  if (foeAttacking && gap < 150 && r() < 0.45) { out.block = true; return out; }
  if (gap > 170) {
    if (toward) out.right = true; else out.left = true;
    if (r() < 0.02) out.jump = true;
    return out;
  }
  if (gap > 110) {
    if (r() < 0.12) { out.special = true; return out; }
    if (r() < 0.5) { out.kick = true; return out; }
    if (toward) out.right = true; else out.left = true;
    return out;
  }
  // In close: jab mostly, kick sometimes, back off rarely.
  const roll = r();
  if (roll < 0.55) out.jab = true;
  else if (roll < 0.8) out.kick = true;
  else if (roll < 0.88) { if (toward) out.left = true; else out.right = true; }
  else if (roll < 0.93) out.jump = true;
  return out;
}
