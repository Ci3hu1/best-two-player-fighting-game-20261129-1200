// Dev-only screenshot + playtest driver for Duel Bangau vs Komodo (NOT
// part of the entry). Serves game/ with serve.ts, opens each ?shot= mode in
// headless Chromium (Playwright cache), waits for window.__shotReady, and
// saves a 1280x720 JPEG per shot. Then play-checks the live 2P game: start
// Versus with key 1, move both fighters together with BOTH key maps at
// once, land hits with both players, and confirm a round ends with a
// winner. Usage: node shoot.mjs [--port 8905] [--out <dir>]
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const repo = here;
const port = Number(process.argv.find((a, i, arr) => arr[i - 1] === '--port') ?? 8905);
const outDir = process.argv.find((a, i, arr) => arr[i - 1] === '--out') ?? join(repo, 'screenshots');
const shots = JSON.parse(readFileSync(join(repo, 'shots.json'), 'utf8'));
mkdirSync(outDir, { recursive: true });

const exe = process.env.HOME + '/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
if (!existsSync(exe)) {
  console.error('NO CHROMIUM at', exe);
  process.exit(1);
}

const server = spawn('node', ['serve.ts', '--port', String(port)], { cwd: repo, stdio: 'pipe' });
await new Promise((r) => setTimeout(r, 1500));
const pre = await fetch(`http://localhost:${port}/`).then((r) => r.text()).catch(() => '');
if (!pre.includes('Duel Bangau vs Komodo')) {
  console.error(`PREFLIGHT FAILED on port ${port}: served page is not Duel Bangau vs Komodo (got ${pre.length} chars)`);
  server.kill();
  process.exit(1);
}
let browser;
try {
  browser = await chromium.launch({
    executablePath: exe,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
} catch (e) {
  console.error('LAUNCH FAILED:', e.message);
  server.kill();
  process.exit(1);
}
const page = await browser.newPage({ viewport: { width: 1400, height: 820 } });
const errors = [];
const requests = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('requestfailed', (r) => errors.push('reqfail: ' + r.url() + ' ' + (r.failure()?.errorText ?? '')));
page.on('request', (r) => requests.push(r.url()));

for (const shot of shots) {
  const url = `http://localhost:${port}/${shot.query}`;
  console.log('shot:', shot.name, url);
  await page.goto(url, { waitUntil: 'load', timeout: 30000 });
  try {
    await page.waitForFunction(() => window.__shotReady === true, { timeout: 60000 });
  } catch {
    console.error('  TIMEOUT waiting for __shotReady');
    continue;
  }
  await page.waitForTimeout(400);
  // Screenshot the canvas only (exact 1280x720), not the page around it.
  // Element screenshots include the 3px border, so clip inside it.
  const box = await page.locator('#game').boundingBox();
  await page.screenshot({
    path: join(outDir, shot.name), type: 'jpeg', quality: 82,
    clip: { x: box.x + 3, y: box.y + 3, width: 1280, height: 720 },
  });
  console.log('  saved', shot.name);
}

// Live 2P play check: title -> Versus (key 1) -> both players walk in
// together (P1 KeyD + P2 ArrowLeft held at once) -> P1 jabs, P2 kicks ->
// keep attacking until a round ends with a winner.
await page.goto(`http://localhost:${port}/`, { waitUntil: 'load', timeout: 30000 });
await page.waitForTimeout(800);
await page.keyboard.press('Digit1');
await page.waitForTimeout(1600); // intro counts down to FIGHT
const state0 = await page.evaluate(() => {
  const m = window.__duel.match;
  return { phase: m.phase, hp: m.fighters.map((f) => f.hp), x: m.fighters.map((f) => Math.round(f.x)) };
});
console.log('after start:', JSON.stringify(state0));
// Walk both fighters together: hold D (P1 right) and ArrowLeft (P2 left).
await page.keyboard.down('KeyD');
await page.keyboard.down('ArrowLeft');
await page.waitForTimeout(1500);
await page.keyboard.up('KeyD');
await page.keyboard.up('ArrowLeft');
const state1 = await page.evaluate(() => {
  const m = window.__duel.match;
  return { phase: m.phase, hp: m.fighters.map((f) => f.hp), x: m.fighters.map((f) => Math.round(f.x)) };
});
console.log('after walk-in:', JSON.stringify(state1));
// Trade blows until a round ends: P1 kick (G) / special (H), P2 kick
// (Period) / special (Slash), alternating, both key maps live. A kick
// cycle is ~433 ms, so press every ~300 ms and keep going until the
// round ends (cap 160 iterations ≈ 100 s worst case).
for (let i = 0; i < 160; i++) {
  await page.keyboard.press(i % 5 === 0 ? 'KeyH' : 'KeyG');
  await page.waitForTimeout(300);
  await page.keyboard.press(i % 5 === 2 ? 'Slash' : 'Period');
  await page.waitForTimeout(300);
  const s = await page.evaluate(() => {
    const m = window.__duel.match;
    return { phase: m.phase, hp: m.fighters.map((f) => f.hp), wins: m.fighters.map((f) => f.wins) };
  });
  if (s.phase === 'roundEnd' || s.phase === 'matchEnd') {
    console.log('round ended at trade', i, JSON.stringify(s));
    break;
  }
  if (i === 159) console.log('after 160 trades:', JSON.stringify(s));
}
const final = await page.evaluate(() => {
  const m = window.__duel.match;
  return { phase: m.phase, round: m.round, hp: m.fighters.map((f) => f.hp), wins: m.fighters.map((f) => f.wins) };
});
console.log('final live state:', JSON.stringify(final));
const external = requests.filter((u) => !u.startsWith(`http://localhost:${port}`) && !u.startsWith('data:'));
console.log('requests:', requests.length, 'external:', external.length, JSON.stringify(external.slice(0, 5)));
console.log('errors:', errors.length, JSON.stringify(errors.slice(0, 10)));
await browser.close();
server.kill();
const roundEnded = final.phase === 'roundEnd' || final.phase === 'matchEnd' || final.wins.some((w) => w > 0);
const hpMoved = final.hp.some((hp) => hp < 100) || final.wins.some((w) => w > 0);
if (errors.length > 0 || external.length > 0 || !hpMoved || !roundEnded) {
  console.error('SHOOT FAIL: errors=', errors.length, 'external=', external.length, 'hpMoved=', hpMoved, 'roundEnded=', roundEnded);
  process.exit(2);
}
console.log('SHOOT OK');
