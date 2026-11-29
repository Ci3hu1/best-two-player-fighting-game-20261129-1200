// Duel Bangau vs Komodo — synthesised Web Audio effects (browser only).
// No audio files, no network. The context is created on the first user
// gesture (autoplay policy) and every call is guarded so a headless run
// without audio never throws.
let ctx = null;
let muted = false;

export function ensureAudio() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
  } catch { /* audio unavailable — the game plays silent */ }
}

export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || muted) return;
  try {
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(ctx.destination);
    o.start(t); o.stop(t + dur);
  } catch { /* ignore */ }
}

function noise(dur, vol, filterFreq) {
  if (!ctx || muted) return;
  try {
    const t = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = filterFreq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f).connect(g).connect(ctx.destination);
    src.start(t);
  } catch { /* ignore */ }
}

export function playHit(damage) {
  noise(0.08, 0.5, 900);
  tone(140, 0.12, 'sine', 0.5, 55);
  if (damage >= 16) { noise(0.2, 0.4, 500); tone(70, 0.25, 'sine', 0.5, 35); }
}
export function playBlock() { tone(1200, 0.06, 'square', 0.18, 700); noise(0.05, 0.2, 4000); }
export function playSwing() { noise(0.07, 0.15, 1800); }
export function playJump() { tone(300, 0.12, 'sine', 0.12, 520); }
export function playLand() { noise(0.06, 0.2, 400); }
export function playKO() { tone(60, 0.7, 'sine', 0.6, 28); noise(0.5, 0.5, 300); }
export function playBell() { tone(880, 0.5, 'sine', 0.3); tone(1318, 0.4, 'sine', 0.15); }
export function playRoundWin() { tone(523, 0.15, 'triangle', 0.25); tone(659, 0.15, 'triangle', 0.25); tone(784, 0.35, 'triangle', 0.3); }
