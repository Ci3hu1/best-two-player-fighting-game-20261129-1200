// Duel Bangau vs Komodo — shared constants (browser + Node tests).
export const W = 1280;
export const H = 720;
export const GROUND_Y = 600; // screen y of the stone floor
export const FPS = 60;
export const STEP_MS = 1000 / FPS;
export const ROUND_TIME_S = 60;
export const ROUNDS_TO_WIN = 2; // best of 3
export const STAGE_LEFT = 90;
export const STAGE_RIGHT = 1190;
export const GRAVITY = 0.85;

// Deterministic RNG (mulberry32) — used by shots and tests; live play may
// pass Math.random instead.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
