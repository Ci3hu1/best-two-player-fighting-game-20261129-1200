// Duel Bangau vs Komodo — two-player keyboard input (browser only).
// P1: A/D move, W jump, S block, F jab, G kick, H special.
// P2: Arrow keys move/jump/block, Comma jab, Period kick, Slash special.
// Arrow keys and Space are preventDefaulted so the page never scrolls.
// `read()` returns held + edge-pressed actions per player for one 60 Hz
// step; call `beginFrame()` after each step to clear the edge set.
const P1 = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  jab: 'KeyF', kick: 'KeyG', special: 'KeyH',
};
const P2 = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  jab: 'Comma', kick: 'Period', special: 'Slash',
};
const GAME_KEYS = new Set([
  ...Object.values(P1), ...Object.values(P2),
  'Space', 'Enter', 'Digit1', 'Digit2', 'KeyM', 'KeyR',
]);

const down = new Set();
const pressed = new Set();
let attached = false;

export function attachInput() {
  if (attached) return;
  attached = true;
  window.addEventListener('keydown', (e) => {
    if (GAME_KEYS.has(e.code)) e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    down.add(e.code);
  });
  window.addEventListener('keyup', (e) => down.delete(e.code));
  window.addEventListener('blur', () => { down.clear(); pressed.clear(); });
}

function map(table) {
  return {
    left: down.has(table.left), right: down.has(table.right),
    jump: pressed.has(table.jump), block: down.has(table.block),
    jab: pressed.has(table.jab), kick: pressed.has(table.kick),
    special: pressed.has(table.special),
  };
}

export function readInputs() {
  return { p1: map(P1), p2: map(P2) };
}

export function beginFrame() { pressed.clear(); }

export function wasPressed(code) { return pressed.has(code); }
export function isDown(code) { return down.has(code); }
