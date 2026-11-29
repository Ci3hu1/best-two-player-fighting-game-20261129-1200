// Duel Bangau vs Komodo — the stage: an original dusk temple courtyard
// ("pelataran candi senja"). Pre-rendered once to an offscreen canvas;
// the render loop only draws it plus animated torch flames and drifting
// embers. Palette and silhouettes are chosen to contrast with both
// fighters (pale heron, dark-green komodo) — nothing here copies a
// commercial game's level.
import { W, H, GROUND_Y } from './config.js';

let stageCanvas = null;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function buildStage() {
  if (stageCanvas) return stageCanvas;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');

  // Sky: deep violet dusk to ember orange at the horizon.
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#241536');
  sky.addColorStop(0.45, '#5b2a52');
  sky.addColorStop(0.75, '#c65a3a');
  sky.addColorStop(1, '#f08a3e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, GROUND_Y);

  // Low sun + glow.
  const sun = ctx.createRadialGradient(640, 470, 10, 640, 470, 190);
  sun.addColorStop(0, 'rgba(255,214,130,0.95)');
  sun.addColorStop(0.25, 'rgba(255,166,88,0.55)');
  sun.addColorStop(1, 'rgba(255,166,88,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(380, 240, 520, 460);
  ctx.fillStyle = '#ffd682';
  ctx.beginPath(); ctx.arc(640, 470, 46, 0, Math.PI * 2); ctx.fill();

  // Thin clouds.
  ctx.fillStyle = 'rgba(90,40,80,0.55)';
  for (const [x, y, w] of [[120, 120, 260], [820, 90, 320], [480, 190, 200], [1020, 210, 220]]) {
    ctx.beginPath();
    ctx.ellipse(x, y, w / 2, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Far mountains (dark violet, low contrast — they must not fight the sprites).
  ctx.fillStyle = '#3a2350';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.lineTo(0, 470); ctx.lineTo(180, 380); ctx.lineTo(360, 470);
  ctx.lineTo(560, 400); ctx.lineTo(760, 480); ctx.lineTo(980, 390);
  ctx.lineTo(1150, 470); ctx.lineTo(1280, 430); ctx.lineTo(1280, GROUND_Y);
  ctx.closePath(); ctx.fill();

  // Temple silhouette band: meru towers + candi bentar split gate.
  ctx.fillStyle = '#2c1a3e';
  const tower = (x, w, h) => {
    ctx.fillRect(x - w / 2, GROUND_Y - h, w, h);
    for (let i = 0; i < 3; i++) {
      const tw = w * (0.8 - i * 0.18);
      const ty = GROUND_Y - h - 14 - i * 22;
      ctx.beginPath();
      ctx.moveTo(x - tw / 2, ty + 22); ctx.lineTo(x, ty); ctx.lineTo(x + tw / 2, ty + 22);
      ctx.closePath(); ctx.fill();
      ctx.fillRect(x - tw / 2, ty + 22, tw, 8);
    }
  };
  tower(180, 90, 150);
  tower(1100, 90, 150);
  tower(60, 60, 100);
  tower(1220, 60, 100);
  // Candi bentar: two halves of a split gate framing the sun.
  ctx.fillRect(540, GROUND_Y - 190, 56, 190);
  ctx.fillRect(684, GROUND_Y - 190, 56, 190);
  ctx.beginPath();
  ctx.moveTo(540, GROUND_Y - 190); ctx.lineTo(568, GROUND_Y - 228); ctx.lineTo(596, GROUND_Y - 190);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(684, GROUND_Y - 190); ctx.lineTo(712, GROUND_Y - 228); ctx.lineTo(740, GROUND_Y - 190);
  ctx.closePath(); ctx.fill();
  // Stone terrace wall.
  ctx.fillStyle = '#3d2b52';
  ctx.fillRect(0, GROUND_Y - 34, W, 34);
  ctx.fillStyle = 'rgba(255,190,120,0.25)';
  ctx.fillRect(0, GROUND_Y - 34, W, 3);

  // Floor: warm stone slabs with perspective seams.
  const floor = ctx.createLinearGradient(0, GROUND_Y, 0, H);
  floor.addColorStop(0, '#6b4a3a');
  floor.addColorStop(1, '#3a2a26');
  ctx.fillStyle = floor;
  ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
  ctx.strokeStyle = 'rgba(20,12,10,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 8; i++) {
    const y = GROUND_Y + i * 15;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  for (let i = -6; i <= 6; i++) {
    ctx.beginPath();
    ctx.moveTo(640 + i * 130, GROUND_Y);
    ctx.lineTo(640 + i * 320, H);
    ctx.stroke();
  }
  // Moss patches between slabs (muted, low contrast).
  ctx.fillStyle = 'rgba(96,110,60,0.35)';
  for (const [x, y, w, h] of [[180, 640, 90, 14], [900, 668, 120, 16], [560, 690, 70, 12], [1080, 630, 80, 12]]) {
    ctx.beginPath(); ctx.ellipse(x, y, w / 2, h / 2, 0, 0, Math.PI * 2); ctx.fill();
  }

  // Offerings: small flower piles at the floor edges (static colour pops).
  const offering = (x, y) => {
    ctx.fillStyle = '#c98a2e';
    ctx.beginPath(); ctx.ellipse(x, y, 26, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e25a7a';
    for (const dx of [-12, 0, 12]) { ctx.beginPath(); ctx.arc(x + dx, y - 4, 5, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#7fb069';
    for (const dx of [-6, 6]) { ctx.beginPath(); ctx.arc(x + dx, y - 8, 4, 0, Math.PI * 2); ctx.fill(); }
  };
  offering(150, 668); offering(1130, 668);

  // Torch posts (flames are drawn animated in render.js).
  const torch = (x) => {
    ctx.fillStyle = '#241a12';
    ctx.fillRect(x - 4, GROUND_Y - 96, 8, 96);
    ctx.fillStyle = '#3a2c1c';
    rr(ctx, x - 12, GROUND_Y - 108, 24, 16, 4); ctx.fill();
  };
  torch(120); torch(1160);

  stageCanvas = c;
  return c;
}

// Animated layer over the pre-rendered stage: torch flames + embers.
export function drawStageFx(ctx, frame) {
  for (const x of [120, 1160]) {
    const flick = Math.sin(frame * 0.35 + x) * 2 + Math.sin(frame * 0.9) * 1.5;
    const fy = GROUND_Y - 108;
    const g = ctx.createRadialGradient(x, fy - 10, 2, x, fy - 10, 26);
    g.addColorStop(0, 'rgba(255,200,90,0.85)');
    g.addColorStop(1, 'rgba(255,120,30,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, fy - 10, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffcf5e';
    ctx.beginPath();
    ctx.moveTo(x - 7, fy);
    ctx.quadraticCurveTo(x - 9, fy - 16 + flick, x, fy - 26 + flick);
    ctx.quadraticCurveTo(x + 9, fy - 16 + flick, x + 7, fy);
    ctx.closePath(); ctx.fill();
  }
  // Drifting embers (deterministic positions from frame).
  ctx.fillStyle = 'rgba(255,180,90,0.5)';
  for (let i = 0; i < 14; i++) {
    const ex = (i * 97 + frame * 0.4) % W;
    const ey = GROUND_Y - 40 - ((i * 53 + frame * 0.7) % 260);
    ctx.fillRect(ex, ey, 2, 2);
  }
}
