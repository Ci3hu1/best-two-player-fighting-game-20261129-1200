// Duel Bangau vs Komodo — rendering (browser only). All art is procedural
// canvas drawing: no image files, no network. Fighters are drawn as
// distinct silhouettes (tall pale heron vs bulky dark-green komodo) with
// per-state poses; the HUD keeps health bars, names, round pips and the
// timer large and readable at the 768x480 contact-sheet size.
import { W, H, GROUND_Y } from './config.js';
import { buildStage, drawStageFx } from './stage.js';

function outlined(ctx, text, x, y, font, fill, stroke = '#140b1e', lw = 6, align = 'center') {
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

function ellipse(ctx, x, y, rx, ry, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fill();
}

// ---------------------------------------------------------------------------
// Bangau (heron): tall, slim, long neck and beak, long legs, red crest.
// Drawn in local space: origin at the feet, +x forward, -y up.
// `t` is the fighter's own frame counter (pose phase).
// ---------------------------------------------------------------------------
function drawBangau(ctx, f, t) {
  const d = f.def;
  const bob = f.state === 'idle' ? Math.sin(t * 0.08) * 3 : 0;
  const walkSwing = f.state === 'walk' ? Math.sin(t * 0.35) * 22 : 0;
  const lean = f.state === 'hit' ? -0.36 : f.state === 'block' ? 0.12 : 0;
  ctx.save();
  ctx.translate(0, bob);
  ctx.rotate(lean);

  // Legs (long, thin, dark grey).
  ctx.strokeStyle = '#6d675a';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  const legA = f.state === 'walk' ? walkSwing : 0;
  const legB = f.state === 'walk' ? -walkSwing : 0;
  ctx.beginPath(); ctx.moveTo(-6, -92); ctx.lineTo(-8 + legA * 0.4, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, -92); ctx.lineTo(10 + legB * 0.4, -4); ctx.stroke();
  // Feet.
  ctx.strokeStyle = '#8f8a7a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-8 + legA * 0.4, -4); ctx.lineTo(-16 + legA * 0.4, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(10 + legB * 0.4, -4); ctx.lineTo(18 + legB * 0.4, 0); ctx.stroke();

  // Body: slim torso, tilted.
  ctx.fillStyle = d.color;
  ctx.save();
  ctx.translate(0, -128);
  ctx.rotate(-0.18);
  ellipse(ctx, 0, 0, 26, 44);
  ctx.restore();
  // Tail feathers.
  ctx.fillStyle = d.dark;
  ctx.beginPath();
  ctx.moveTo(-22, -150); ctx.lineTo(-52, -118); ctx.lineTo(-46, -138);
  ctx.lineTo(-58, -112); ctx.lineTo(-30, -128);
  ctx.closePath(); ctx.fill();

  // Kick: one leg extended straight forward — drawn AFTER the body so
  // the extended leg reads over the opponent at contact range.
  if (f.state === 'attack' && f.move === 'kick') {
    const ext = Math.min(1, f.moveFrame / 6);
    ctx.strokeStyle = d.color; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(6, -92);
    ctx.lineTo(6 + 96 * ext, -52); ctx.stroke();
    ctx.strokeStyle = d.accent; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(6 + 96 * ext, -52); ctx.lineTo(6 + 110 * ext, -52); ctx.stroke();
  }

  // Wings.
  const wingOut = f.state === 'attack' && f.move === 'special'
    ? 1 : f.state === 'win' ? 1 : f.state === 'block' ? 0.35 : 0;
  const wingUp = f.state === 'win' ? -1 : f.state === 'hit' ? -0.6 : 0;
  ctx.fillStyle = d.color;
  ctx.save();
  ctx.translate(-4, -140);
  ctx.rotate(-0.5 - wingOut * 0.9 + wingUp * 0.5);
  ellipse(ctx, -26 - wingOut * 22, -6, 34, 12, -0.3);
  ctx.restore();
  ctx.save();
  ctx.translate(4, -138);
  ctx.rotate(0.4 + wingOut * 0.7);
  ellipse(ctx, 20 + wingOut * 18, -4, 30, 11, 0.25);
  ctx.restore();

  // Block: wings crossed in front as a guard.
  if (f.state === 'block' || f.state === 'blockstun') {
    ctx.strokeStyle = d.color; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-14, -150); ctx.lineTo(34, -108); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(16, -152); ctx.lineTo(36, -104); ctx.stroke();
  }

  // Neck + head + beak. Jab = neck snaps forward; special = neck up.
  const jabExt = f.state === 'attack' && f.move === 'jab'
    ? Math.sin(Math.min(1, f.moveFrame / 4) * Math.PI) * 46 : 0;
  const specialLift = f.state === 'attack' && f.move === 'special' ? -18 : 0;
  const neckTopX = 16 + jabExt;
  const neckTopY = -196 + specialLift + (f.state === 'win' ? -8 : 0);
  ctx.strokeStyle = d.color;
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(6, -158);
  ctx.quadraticCurveTo(26, -180, neckTopX, neckTopY);
  ctx.stroke();
  // Head.
  ctx.fillStyle = d.color;
  ellipse(ctx, neckTopX + 6, neckTopY - 2, 13, 10);
  // Beak: long, pointed, amber.
  ctx.fillStyle = d.beak;
  ctx.beginPath();
  ctx.moveTo(neckTopX + 14, neckTopY - 6);
  ctx.lineTo(neckTopX + 52 + jabExt * 0.4, neckTopY + 1);
  ctx.lineTo(neckTopX + 14, neckTopY + 3);
  ctx.closePath(); ctx.fill();
  // Crest (red) + eye.
  ctx.fillStyle = d.accent;
  ctx.beginPath();
  ctx.moveTo(neckTopX - 2, neckTopY - 10);
  ctx.lineTo(neckTopX - 12, neckTopY - 20);
  ctx.lineTo(neckTopX + 6, neckTopY - 12);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#140b1e';
  ctx.beginPath(); ctx.arc(neckTopX + 10, neckTopY - 4, 2.5, 0, Math.PI * 2); ctx.fill();

  // Special swoosh arc (range reads in the screenshot).
  if (f.state === 'attack' && f.move === 'special') {
    const p = Math.min(1, f.moveFrame / (f.def.moves.special.startup + 4));
    ctx.strokeStyle = 'rgba(255,210,62,0.85)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(10, -140, 60 + p * 110, -0.9, 0.7);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(10, -140, 52 + p * 110, -0.9, 0.7);
    ctx.stroke();
  }
  ctx.restore();
}

// Fallen heron: body flat on the floor, neck limp, legs kicked up.
function drawBangauKO(ctx, f) {
  const d = f.def;
  ctx.fillStyle = d.color;
  ellipse(ctx, 0, -16, 52, 18, 0.06); // body flat
  ctx.fillStyle = d.dark;
  ctx.beginPath(); ctx.moveTo(-48, -22); ctx.lineTo(-78, -8); ctx.lineTo(-52, -6); ctx.closePath(); ctx.fill();
  // Neck limp on the ground, beak forward.
  ctx.strokeStyle = d.color; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(44, -20); ctx.quadraticCurveTo(78, -14, 96, -6); ctx.stroke();
  ctx.fillStyle = d.beak;
  ctx.beginPath(); ctx.moveTo(94, -10); ctx.lineTo(128, -4); ctx.lineTo(94, -2); ctx.closePath(); ctx.fill();
  // Legs kicked up.
  ctx.strokeStyle = '#6d675a'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-14, -26); ctx.lineTo(-26, -64); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4, -28); ctx.lineTo(10, -58); ctx.stroke();
  // Dizzy stars.
  ctx.fillStyle = '#ffd23e';
  for (const [sx, sy] of [[-30, -52], [8, -62], [38, -50]]) {
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(0.4);
    ctx.fillRect(-4, -1.5, 8, 3); ctx.fillRect(-1.5, -4, 3, 8);
    ctx.restore();
  }
}

// ---------------------------------------------------------------------------
// Komodo: bulky, low, big jawed head, thick tail, short legs, amber belly.
// ---------------------------------------------------------------------------
function drawKomodo(ctx, f, t) {
  const d = f.def;
  const bob = f.state === 'idle' ? Math.sin(t * 0.06 + 1) * 2 : 0;
  const walkSwing = f.state === 'walk' ? Math.sin(t * 0.3) * 10 : 0;
  const lean = f.state === 'hit' ? -0.3 : f.state === 'block' ? 0.1 : 0;
  ctx.save();
  ctx.translate(0, bob);
  ctx.rotate(lean);

  // Tail: thick, trailing back; special = sweeps around to the front.
  const special = f.state === 'attack' && f.move === 'special';
  const sweep = special ? Math.min(1, f.moveFrame / 14) : 0;
  ctx.strokeStyle = d.dark;
  ctx.lineWidth = 22;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-40, -72);
  if (special) ctx.quadraticCurveTo(-70, -40, -30 + sweep * 150, -30 - sweep * 10);
  else ctx.quadraticCurveTo(-80, -46, -104, -18);
  ctx.stroke();
  ctx.strokeStyle = d.color;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(-40, -72);
  if (special) ctx.quadraticCurveTo(-70, -40, -30 + sweep * 150, -30 - sweep * 10);
  else ctx.quadraticCurveTo(-80, -46, -104, -18);
  ctx.stroke();

  // Legs: short, sturdy.
  ctx.strokeStyle = d.dark; ctx.lineWidth = 12; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-30, -58); ctx.lineTo(-34 + walkSwing, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(28, -58); ctx.lineTo(32 - walkSwing, -4); ctx.stroke();
  // Kick: front leg stomps forward.
  if (f.state === 'attack' && f.move === 'kick') {
    const ext = Math.min(1, f.moveFrame / 7);
    ctx.beginPath(); ctx.moveTo(28, -58); ctx.lineTo(28 + 82 * ext, -26); ctx.stroke();
  }

  // Body: big horizontal torso.
  ctx.fillStyle = d.color;
  ellipse(ctx, 0, -84, 62, 42, -0.06);
  // Belly (amber).
  ctx.fillStyle = d.accent;
  ellipse(ctx, 6, -58, 46, 14, -0.04);
  // Dorsal spikes.
  ctx.fillStyle = d.dark;
  for (let i = 0; i < 5; i++) {
    const sx = -44 + i * 20;
    ctx.beginPath();
    ctx.moveTo(sx - 7, -112); ctx.lineTo(sx, -130); ctx.lineTo(sx + 7, -112);
    ctx.closePath(); ctx.fill();
  }

  // Head: big jawed skull at the front; jab = headbutt lunge.
  const jabExt = f.state === 'attack' && f.move === 'jab'
    ? Math.sin(Math.min(1, f.moveFrame / 5) * Math.PI) * 30 : 0;
  const winLift = f.state === 'win' ? -22 : 0;
  const hx = 58 + jabExt;
  const hy = -104 + winLift;
  ctx.fillStyle = d.color;
  ellipse(ctx, hx, hy, 34, 24, 0.08);
  // Snout + jaw.
  ellipse(ctx, hx + 26, hy + 6, 24, 13, 0.05);
  // Teeth.
  ctx.fillStyle = d.beak;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(hx + 12 + i * 9, hy + 14);
    ctx.lineTo(hx + 16 + i * 9, hy + 20);
    ctx.lineTo(hx + 20 + i * 9, hy + 14);
    ctx.closePath(); ctx.fill();
  }
  // Eye (amber, angry brow).
  ctx.fillStyle = '#ffb02e';
  ctx.beginPath(); ctx.arc(hx + 8, hy - 8, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#140b1e';
  ctx.beginPath(); ctx.arc(hx + 9, hy - 8, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = d.dark; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(hx - 2, hy - 16); ctx.lineTo(hx + 18, hy - 12); ctx.stroke();
  // Forked tongue when winning / special.
  if (f.state === 'win' || special) {
    ctx.strokeStyle = '#d43d5a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(hx + 48, hy + 8);
    ctx.lineTo(hx + 66, hy + 12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hx + 66, hy + 12); ctx.lineTo(hx + 74, hy + 6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hx + 66, hy + 12); ctx.lineTo(hx + 74, hy + 18); ctx.stroke();
  }
  // Block: forelegs guard the head.
  if (f.state === 'block' || f.state === 'blockstun') {
    ctx.strokeStyle = d.color; ctx.lineWidth = 11;
    ctx.beginPath(); ctx.moveTo(20, -70); ctx.lineTo(72, -96); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(34, -66); ctx.lineTo(78, -78); ctx.stroke();
  }
  // Special swoosh arc.
  if (special) {
    const p = Math.min(1, f.moveFrame / (f.def.moves.special.startup + 5));
    ctx.strokeStyle = 'rgba(255,120,40,0.8)';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(0, -70, 60 + p * 120, -0.7, 0.9);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -70, 50 + p * 120, -0.7, 0.9);
    ctx.stroke();
  }
  ctx.restore();
}

// Komodo on its back: belly up, legs in the air, tail limp.
function drawKomodoKO(ctx, f) {
  const d = f.def;
  ctx.fillStyle = d.accent;
  ellipse(ctx, 0, -22, 58, 26, -0.05); // belly up
  ctx.fillStyle = d.color;
  ellipse(ctx, 0, -34, 56, 20, -0.05);
  // Legs pointing up.
  ctx.strokeStyle = d.dark; ctx.lineWidth = 11; ctx.lineCap = 'round';
  for (const [lx, ltx] of [[-34, -52], [-12, -58], [16, -56], [36, -48]]) {
    ctx.beginPath(); ctx.moveTo(lx, -40); ctx.lineTo(ltx, -72); ctx.stroke();
  }
  // Head tilted back.
  ctx.fillStyle = d.color;
  ellipse(ctx, 62, -30, 28, 18, 0.4);
  ctx.fillStyle = '#140b1e';
  ctx.beginPath(); ctx.arc(66, -36, 3, 0, Math.PI * 2); ctx.fill(); // X eye
  ctx.beginPath(); ctx.arc(60, -30, 3, 0, Math.PI * 2); ctx.fill();
  // Tail limp.
  ctx.strokeStyle = d.dark; ctx.lineWidth = 14;
  ctx.beginPath(); ctx.moveTo(-52, -30); ctx.quadraticCurveTo(-86, -20, -104, -8); ctx.stroke();
  // Dizzy stars.
  ctx.fillStyle = '#ffd23e';
  for (const [sx, sy] of [[-20, -70], [18, -78], [48, -66]]) {
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(0.4);
    ctx.fillRect(-4, -1.5, 8, 3); ctx.fillRect(-1.5, -4, 3, 8);
    ctx.restore();
  }
}

function drawFighter(ctx, f, frame) {
  const feetY = GROUND_Y - f.y;
  ctx.save();
  ctx.translate(f.x, feetY);
  ctx.scale(f.facing * 1.12, 1.12); // fighters read at the 768px contact-sheet size
  // Shadow.
  ctx.fillStyle = 'rgba(10,6,14,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 2, f.def.width * 0.75, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  if (f.state === 'ko') {
    if (f.defId === 'bangau') drawBangauKO(ctx, f);
    else drawKomodoKO(ctx, f);
  } else if (f.defId === 'bangau') {
    drawBangau(ctx, f, f.frame);
  } else {
    drawKomodo(ctx, f, f.frame);
  }
  ctx.restore();

  // Attack reach marker: faint range arc while a move is active.
  if (f.state === 'attack') {
    const move = f.def.moves[f.move];
    const active = f.moveFrame >= move.startup && f.moveFrame < move.startup + move.active;
    if (active) {
      const front = f.x + f.facing * (f.def.width / 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(front + f.facing * move.reach, feetY - f.def.height * move.y1);
      ctx.lineTo(front + f.facing * move.reach, feetY - f.def.height * move.y0);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
}

// ---------------------------------------------------------------------------
// Particles, HUD, banners
// ---------------------------------------------------------------------------
function drawParticles(ctx, match) {
  for (const p of match.particles) {
    const a = Math.max(0, p.life / p.maxLife);
    if (p.kind === 'spark') {
      // Star-cross burst: reads at small sizes, unlike a 2px dot.
      const px = p.x, py = GROUND_Y - p.y;
      const len = p.size * 2.4;
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = a;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(px - p.vx * 1.2, py - p.vy * 1.2);
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px - len, py); ctx.lineTo(px + len, py);
      ctx.moveTo(px, py - len); ctx.lineTo(px, py + len);
      ctx.stroke();
    } else {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = a * 0.6;
      ctx.beginPath();
      ctx.arc(p.x, GROUND_Y - p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function healthBar(ctx, x, y, w, h, hp, max, fill, flip) {
  ctx.fillStyle = '#1c1026';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#7a1f1f';
  ctx.fillRect(x, y, w, h);
  const fw = Math.max(0, (hp / max) * w);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  if (flip) { grad.addColorStop(0, fill); grad.addColorStop(1, '#ffffff'); }
  else { grad.addColorStop(0, '#ffffff'); grad.addColorStop(1, fill); }
  ctx.fillStyle = grad;
  if (flip) ctx.fillRect(x + w - fw, y, fw, h);
  else ctx.fillRect(x, y, fw, h);
  ctx.strokeStyle = '#f5ead0';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  // Segment ticks every 25 hp.
  ctx.strokeStyle = 'rgba(20,11,30,0.6)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    const tx = x + (w * i) / 4;
    ctx.beginPath(); ctx.moveTo(tx, y); ctx.lineTo(tx, y + h); ctx.stroke();
  }
}

function drawHUD(ctx, match) {
  const [a, b] = match.fighters;
  healthBar(ctx, 40, 24, 520, 24, a.hp, a.def.hp, '#2ec4b6', false);
  healthBar(ctx, 720, 24, 520, 24, b.hp, b.def.hp, '#e8a13c', true);
  outlined(ctx, a.def.name, 44, 66, 'bold 30px system-ui, sans-serif', '#e8f4f0', '#140b1e', 6, 'left');
  outlined(ctx, b.def.name, 1236, 66, 'bold 30px system-ui, sans-serif', '#ffe9c4', '#140b1e', 6, 'right');
  // Round pips beside the names (not under them — nothing overlaps).
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = a.wins > i ? '#ffd23e' : 'rgba(245,234,208,0.25)';
    ctx.beginPath(); ctx.arc(196 + i * 26, 66, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f5ead0'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = b.wins > i ? '#ffd23e' : 'rgba(245,234,208,0.25)';
    ctx.beginPath(); ctx.arc(1084 - i * 26, 66, 9, 0, Math.PI * 2); ctx.fill();
    ctx.stroke();
  }
  // Timer.
  ctx.fillStyle = '#1c1026';
  ctx.beginPath(); ctx.arc(640, 36, 32, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#e8a13c'; ctx.lineWidth = 3; ctx.stroke();
  outlined(ctx, String(Math.max(0, Math.ceil(match.timer / 60))), 640, 37, 'bold 30px system-ui, sans-serif', '#ffd682');
  // Mode label.
  outlined(ctx, match.mode === 'cpu' ? 'LAWAN CPU' : 'VERSUS 2P', 640, 88, 'bold 14px system-ui, sans-serif', 'rgba(245,234,208,0.85)', '#140b1e', 4);
  // Special cooldown pips under each name (bar + label on their own rows).
  const cool = (f, x, align) => {
    const mv = f.def.moves.special;
    const ready = f.cooldown <= 0;
    const frac = ready ? 1 : 1 - f.cooldown / mv.cooldown;
    ctx.fillStyle = 'rgba(20,11,30,0.7)';
    ctx.fillRect(x, 88, 120, 6);
    ctx.fillStyle = ready ? '#ffd23e' : '#8a7f6a';
    const w = 120 * frac;
    if (align === 'left') ctx.fillRect(x, 88, w, 6);
    else ctx.fillRect(x + 120 - w, 88, w, 6);
    outlined(ctx, ready ? `${mv.name.toUpperCase()} SIAP` : mv.name.toUpperCase(), align === 'left' ? x : x + 120, 106, 'bold 11px system-ui, sans-serif', ready ? '#ffd23e' : 'rgba(245,234,208,0.6)', '#140b1e', 3, align);
  };
  cool(a, 40, 'left');
  cool(b, 1120, 'right');
}

function banner(ctx, match) {
  if (match.phase === 'intro') {
    if (match.phaseFrame < 45) outlined(ctx, `ROUND ${match.round}`, 640, 300, 'bold 84px system-ui, sans-serif', '#ffd682');
    else outlined(ctx, 'FIGHT!', 640, 300, 'bold 96px system-ui, sans-serif', '#ff5a2a');
  } else if (match.phase === 'roundEnd') {
    if (match.phaseFrame < 45) {
      outlined(ctx, 'K.O.!', 640, 300, 'bold 110px system-ui, sans-serif', '#ff3b2a');
    } else if (match.roundWinner) {
      outlined(ctx, `ROUND ${match.round} — ${match.roundWinner.def.name} WINS`, 640, 300, 'bold 54px system-ui, sans-serif', '#ffd682');
    } else {
      outlined(ctx, 'DRAW — ROUND REPLAY', 640, 300, 'bold 54px system-ui, sans-serif', '#ffd682');
    }
  } else if (match.phase === 'matchEnd' && match.winner) {
    outlined(ctx, `${match.winner.def.name} WINS THE DUEL!`, 640, 280, 'bold 64px system-ui, sans-serif', '#ffd23e');
    outlined(ctx, 'Tekan R untuk main lagi', 640, 360, 'bold 24px system-ui, sans-serif', '#f5ead0');
  }
}

function drawControlsHint(ctx) {
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(245,234,208,0.75)';
  ctx.fillText('P1: A/D gerak · W lompat · S block · F jab · G tendang · H special      P2: ←/→ gerak · ↑ lompat · ↓ block · , jab · . tendang · / special      M: suara', 640, 706);
}

export function render(ctx, match, screen) {
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  if (match.shake > 0) {
    const s = match.shake;
    const dx = Math.sin(match.frame * 12.9898) * s;
    const dy = Math.cos(match.frame * 7.233) * s * 0.7;
    ctx.translate(dx, dy);
  }
  ctx.drawImage(buildStage(), 0, 0);
  drawStageFx(ctx, match.frame);
  for (const f of match.fighters) drawFighter(ctx, f, match.frame);
  drawParticles(ctx, match);
  ctx.restore();
  drawHUD(ctx, match);
  if (screen === 'title') {
    ctx.fillStyle = 'rgba(20,11,30,0.55)';
    ctx.fillRect(0, 0, W, H);
    outlined(ctx, 'DUEL BANGAU vs KOMODO', 640, 210, 'bold 72px system-ui, sans-serif', '#ffd682');
    outlined(ctx, 'Fighting game 2 pemain — satu keyboard', 640, 272, 'bold 26px system-ui, sans-serif', '#f5ead0');
    outlined(ctx, '1 — VERSUS 2P        2 — LAWAN CPU', 640, 360, 'bold 34px system-ui, sans-serif', '#ffffff');
    outlined(ctx, 'P1: A/D · W · S · F/G/H      P2: ←/→ · ↑ · ↓ · , . /', 640, 420, 'bold 20px system-ui, sans-serif', '#f5ead0');
    outlined(ctx, 'Best of 3 · 60 detik per ronde · Tekan 1 atau 2 untuk mulai', 640, 470, 'bold 20px system-ui, sans-serif', '#ffd682');
  } else {
    banner(ctx, match);
    drawControlsHint(ctx);
  }
}
