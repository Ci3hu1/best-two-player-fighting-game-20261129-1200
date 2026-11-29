// Duel Bangau vs Komodo — entry point (browser). Fixed 60 Hz timestep,
// title screen -> versus / CPU match, event-driven sound. In ?shot= mode
// it renders one deterministic frame and sets window.__shotReady (the
// screenshot driver waits on it). window.__duel exposes the live match
// for the Playwright play-test.
import { STEP_MS, W, H } from './config.js';
import { createMatch, stepMatch } from './combat.js';
import { aiInput } from './ai.js';
import { render } from './render.js';
import { attachInput, readInputs, beginFrame, wasPressed } from './input.js';
import {
  ensureAudio, toggleMute, playHit, playBlock, playSwing, playJump,
  playLand, playKO, playBell, playRoundWin,
} from './audio.js';
import { createShotMatch } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const dpr = Math.min(window.devicePixelRatio || 1, 2);
canvas.width = W * dpr;
canvas.height = H * dpr;
ctx.scale(dpr, dpr);

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? 1) || 1;

attachInput();

let screen = 'title';
let match = createMatch('versus');

function playEvents() {
  for (const ev of match.events) {
    if (ev.type === 'hit') playHit(ev.damage);
    else if (ev.type === 'block') playBlock();
    else if (ev.type === 'swing') playSwing();
    else if (ev.type === 'jump') playJump();
    else if (ev.type === 'land') playLand();
    else if (ev.type === 'ko') playKO();
    else if (ev.type === 'fight') playBell();
    else if (ev.type === 'roundWin' || ev.type === 'matchWin') playRoundWin();
  }
  match.events.length = 0;
}

function startMatch(mode) {
  ensureAudio();
  match = createMatch(mode);
  screen = 'game';
  window.__duel = { match, screen: () => screen, start: startMatch };
}

window.__duel = { match, screen: () => screen, start: startMatch };

if (shot) {
  // Screenshot mode: one deterministic frame, no loop.
  match = createShotMatch(shot, seed);
  render(ctx, match, 'game');
  window.__shotReady = true;
} else {
  let last = performance.now();
  let acc = 0;
  function loop(now) {
    const dt = Math.min(now - last, 250);
    last = now;
    acc += dt;
    while (acc >= STEP_MS) {
      acc -= STEP_MS;
      if (screen === 'title') {
        if (wasPressed('Digit1') || wasPressed('Enter')) startMatch('versus');
        else if (wasPressed('Digit2')) startMatch('cpu');
        match.frame++;
      } else {
        const inputs = readInputs();
        if (match.mode === 'cpu') inputs.p2 = aiInput(match, match.fighters[1], match.fighters[0]);
        stepMatch(match, inputs);
        playEvents();
        if (wasPressed('KeyM')) toggleMute();
        if (wasPressed('KeyR') && match.phase === 'matchEnd') startMatch(match.mode);
        if (wasPressed('Escape')) { match = createMatch(match.mode); screen = 'title'; window.__duel.match = match; }
      }
      beginFrame();
    }
    render(ctx, match, screen);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
