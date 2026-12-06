import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import http from 'node:http'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const suiteRoot = path.resolve(__dirname, '..')
const wfAssetsDir = path.join(suiteRoot, 'watchface-pulse-pet', 'src', 'assets')
const appSpritesDir = path.join(suiteRoot, 'watchapp-pulse-pet', 'src', 'assets', 'sprites')
const wfSpritesDir = path.join(wfAssetsDir, 'sprites')
const infographDir = path.join(wfAssetsDir, 'infograph')
const ringsOutDir = path.join(infographDir, 'rings')
const fxOutDir = path.join(infographDir, 'fx')

const edgePath = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
].find((p) => fs.existsSync(p))
if (!edgePath) throw new Error('Microsoft Edge executable not found')

// Read HD source sprites from watchapp (256x256) where available, fallback to watchface sprites
const spriteSourceDir = fs.existsSync(appSpritesDir) ? appSpritesDir : wfSpritesDir
const spriteFiles = fs.readdirSync(wfSpritesDir).filter((f) => f.endsWith('.png'))
const spriteB64 = {}
for (const f of spriteFiles) {
  const srcPath = fs.existsSync(path.join(spriteSourceDir, f)) ? path.join(spriteSourceDir, f) : path.join(wfSpritesDir, f)
  spriteB64[f] = 'data:image/png;base64,' + fs.readFileSync(srcPath).toString('base64')
}

const html = `<!doctype html>
<html><head><meta charset="utf-8" /></head>
<body>
<script>
window.onerror = (m, s, l) => fetch('/__err', { method: 'POST', body: 'WINERR:' + m + ' @' + l });
const SPRITES = ${JSON.stringify(spriteB64)};

const PASTEL_STOPS = [
  [250, 137, 189], // #FA89BD
  [232, 166, 225], // #E8A6E1
  [192, 187, 243], // #C0BBF3
  [147, 204, 241], // #93CCF1
  [116, 225, 226], // #74E1E2
];

function samplePastel(t) {
  const cl = Math.max(0, Math.min(1, t));
  const pos = cl * (PASTEL_STOPS.length - 1);
  const idx = Math.min(PASTEL_STOPS.length - 2, Math.floor(pos));
  const f = pos - idx;
  const c0 = PASTEL_STOPS[idx], c1 = PASTEL_STOPS[idx + 1];
  return 'rgb(' +
    Math.round(c0[0] + (c1[0] - c0[0]) * f) + ',' +
    Math.round(c0[1] + (c1[1] - c0[1]) * f) + ',' +
    Math.round(c0[2] + (c1[2] - c0[2]) * f) + ')';
}

function loadImg(b64) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => rej(new Error('Failed to load sprite'));
    img.src = b64;
  });
}

function drawSparkle4(ctx, cx, cy, r, color, alpha = 1) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx + r * 0.18, cy - r * 0.18, cx + r, cy);
  ctx.quadraticCurveTo(cx + r * 0.18, cy + r * 0.18, cx, cy + r);
  ctx.quadraticCurveTo(cx - r * 0.18, cy + r * 0.18, cx - r, cy);
  ctx.quadraticCurveTo(cx - r * 0.18, cy - r * 0.18, cx, cy - r);
  ctx.closePath(); ctx.fill(); ctx.restore();
}

// 1. Compact Semantic Apple Watch Complications (80x80, 11 steps: 0..10 = ~50% smaller VUG footprint!)
function renderRing(type, step) {
  const S = 80, cx = 40, cy = 40, arcR = 32.5;
  const startA = (132 * Math.PI) / 180;
  const spanA = (276 * Math.PI) / 180;
  const c = document.createElement('canvas'); c.width = S; c.height = S;
  const ctx = c.getContext('2d');
  ctx.lineCap = 'round';

  if (type === 'calendar') {
    ctx.beginPath(); ctx.arc(cx, cy, 37, 0, Math.PI * 2);
    ctx.fillStyle = '#14151C'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 1; ctx.stroke();
    return c.toDataURL('image/png').split(',')[1];
  }

  if (type === 'activity') {
    const pct = step / 10;
    const rings = [
      { r: 31, p: pct, bg: 'rgba(250, 17, 79, 0.22)', fg: '#FA114F' },
      { r: 22, p: Math.min(1, pct * 0.85), bg: 'rgba(146, 232, 42, 0.22)', fg: '#92E82A' },
      { r: 13.5, p: Math.min(1, pct * 1.05), bg: 'rgba(0, 245, 234, 0.22)', fg: '#00E5FF' },
    ];
    for (const rg of rings) {
      ctx.lineWidth = 6.4;
      ctx.strokeStyle = rg.bg;
      ctx.beginPath(); ctx.arc(cx, cy, rg.r, 0, Math.PI * 2); ctx.stroke();
      if (rg.p > 0.01) {
        ctx.strokeStyle = rg.fg;
        ctx.beginPath(); ctx.arc(cx, cy, rg.r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * rg.p); ctx.stroke();
      }
    }
    return c.toDataURL('image/png').split(',')[1];
  }

  if (type === 'stress') {
    ctx.lineWidth = 6.0;
    const segs = 36;
    for (let i = 0; i < segs; i++) {
      ctx.strokeStyle = samplePastel(i / (segs - 1));
      ctx.beginPath();
      ctx.arc(cx, cy, arcR, startA + spanA * (i / segs), startA + spanA * ((i + 1.2) / segs));
      ctx.stroke();
    }
    if (step > 0) {
      const norm = (step - 1) / 9;
      const dotA = startA + spanA * norm;
      const dx = cx + Math.cos(dotA) * arcR, dy = cy + Math.sin(dotA) * arcR;
      ctx.beginPath(); ctx.arc(dx, dy, 5.6, 0, Math.PI * 2); ctx.fillStyle = '#000000'; ctx.fill();
      ctx.beginPath(); ctx.arc(dx, dy, 3.8, 0, Math.PI * 2); ctx.fillStyle = '#FFFFFF'; ctx.fill();
    }
    return c.toDataURL('image/png').split(',')[1];
  }

  const pct = step / 10;
  ctx.lineWidth = 6.0;
  if (type === 'steps') {
    ctx.strokeStyle = 'rgba(116, 225, 226, 0.20)';
    ctx.beginPath(); ctx.arc(cx, cy, arcR, startA, startA + spanA); ctx.stroke();
    if (pct > 0) {
      const g = ctx.createLinearGradient(cx - 32, cy + 18, cx + 32, cy - 18);
      g.addColorStop(0, '#5FE3C2'); g.addColorStop(1, '#74E1E2');
      ctx.strokeStyle = g;
      ctx.beginPath(); ctx.arc(cx, cy, arcR, startA, startA + spanA * pct); ctx.stroke();
    }
  } else if (type === 'battery') {
    const isLow = step > 0 && step <= 2;
    const isCrit = step === 1;
    const col = isCrit ? '#FF453A' : isLow ? '#FFD60A' : '#30D158';
    ctx.strokeStyle = isCrit ? 'rgba(255,69,58,0.22)' : isLow ? 'rgba(255,214,10,0.22)' : 'rgba(48,209,88,0.22)';
    ctx.beginPath(); ctx.arc(cx, cy, arcR, startA, startA + spanA); ctx.stroke();
    if (pct > 0) {
      ctx.strokeStyle = col;
      ctx.beginPath(); ctx.arc(cx, cy, arcR, startA, startA + spanA * pct); ctx.stroke();
    }
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(cx + 1.3, cy + 19); ctx.lineTo(cx - 4.2, cy + 27.5); ctx.lineTo(cx - 0.3, cy + 27.5);
    ctx.lineTo(cx - 1.6, cy + 34.5); ctx.lineTo(cx + 4.4, cy + 25.8); ctx.lineTo(cx + 0.4, cy + 25.8);
    ctx.closePath(); ctx.fill();
  } else if (type === 'heart') {
    ctx.strokeStyle = 'rgba(255, 55, 95, 0.22)';
    ctx.beginPath(); ctx.arc(cx, cy, arcR, startA, startA + spanA); ctx.stroke();
    if (pct > 0) {
      ctx.strokeStyle = '#FF375F';
      ctx.beginPath(); ctx.arc(cx, cy, arcR, startA, startA + spanA * pct); ctx.stroke();
    }
    ctx.fillStyle = '#FF375F';
    const hy = cy + 26.5;
    ctx.beginPath();
    ctx.moveTo(cx, hy + 5.0);
    ctx.bezierCurveTo(cx - 7.4, hy + 0.5, cx - 7.0, hy - 5.5, cx - 3.2, hy - 5.5);
    ctx.bezierCurveTo(cx - 0.9, hy - 5.5, cx, hy - 3.4, cx, hy - 2.9);
    ctx.bezierCurveTo(cx, hy - 3.4, cx + 0.9, hy - 5.5, cx + 3.2, hy - 5.5);
    ctx.bezierCurveTo(cx + 7.0, hy - 5.5, cx + 7.4, hy + 0.5, cx, hy + 5.0);
    ctx.closePath(); ctx.fill();
  }
  return c.toDataURL('image/png').split(',')[1];
}

// 2. Single Crisp 92x92 Sprite per Theme+State (Zero duplication — saves 2.2+ MB of VUG RAM!)
function renderCompactSprite(img, fname) {
  const S = 92;
  const c = document.createElement('canvas'); c.width = S; c.height = S;
  const ctx = c.getContext('2d');
  const isPixel = fname.startsWith('dave_');
  ctx.imageSmoothingEnabled = !isPixel;
  if (!isPixel) ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, S, S);
  return c.toDataURL('image/png').split(',')[1];
}

// 3. Compact 4-Frame Mood Particle FX Overlays (88x88 transparent PNGs — ~22 KB total!)
function renderMoodFx(tierId, frameIdx) {
  const S = 88, cx = 44, cy = 44, radius = 39;
  const c = document.createElement('canvas'); c.width = S; c.height = S;
  const ctx = c.getContext('2d');
  const fxPhase = frameIdx / 4;
  const p = fxPhase * Math.PI * 2;
  if (tierId === 'excellent') {
    const a1 = 0.45 + 0.55 * Math.sin(p), a2 = 0.45 + 0.55 * Math.sin(p + 2.1), a3 = 0.4 + 0.6 * Math.sin(p + 4.2);
    drawSparkle4(ctx, cx - radius * 0.78, cy - radius * 0.60 - Math.sin(p) * 3.5, 4.8 + a1 * 2.0, '#FDE047', a1);
    drawSparkle4(ctx, cx + radius * 0.80, cy - radius * 0.46 - Math.cos(p) * 2.5, 4.0 + a2 * 2.0, '#74E1E2', a2);
    drawSparkle4(ctx, cx + radius * 0.68, cy + radius * 0.52, 3.2 + a3 * 1.5, '#C0BBF3', a3 * 0.85);
  } else if (tierId === 'normal') {
    const rise1 = (fxPhase * 15) % 15, rise2 = ((fxPhase + 0.5) * 15) % 15;
    const alpha1 = Math.max(0.28, Math.sin((rise1 / 15) * Math.PI));
    const alpha2 = Math.max(0.28, Math.sin((rise2 / 15) * Math.PI));
    ctx.strokeStyle = 'rgba(147, 204, 241, ' + (0.85 * alpha1).toFixed(2) + ')'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(cx + radius * 0.74, cy - radius * 0.22 - rise1, 3.4, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(192, 187, 243, ' + (0.78 * alpha2).toFixed(2) + ')';
    ctx.beginPath(); ctx.arc(cx - radius * 0.74, cy - radius * 0.12 - rise2, 2.5, 0, Math.PI * 2); ctx.stroke();
  } else if (tierId === 'stress') {
    const drop = (fxPhase * 12) % 12, alpha = Math.max(0.32, Math.sin((drop / 12) * Math.PI));
    const sx = cx + radius * 0.74, sy = cy - radius * 0.56 + drop;
    ctx.globalAlpha = 0.92 * alpha; ctx.fillStyle = '#93CCF1';
    ctx.beginPath(); ctx.moveTo(sx, sy - 4.5);
    ctx.bezierCurveTo(sx + 4, sy + 1, sx + 4, sy + 5.2, sx, sy + 5.2);
    ctx.bezierCurveTo(sx - 4, sy + 5.2, sx - 4, sy + 1, sx, sy - 4.5);
    ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(232, 166, 225, ' + (0.45 + 0.5 * Math.abs(Math.sin(p))).toFixed(2) + ')';
    ctx.lineWidth = 1.7; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - radius * 0.82, cy - radius * 0.55);
    ctx.quadraticCurveTo(cx - radius * 0.68, cy - radius * 0.72, cx - radius * 0.54, cy - radius * 0.58);
    ctx.stroke();
  } else {
    const f1 = 0.5 + 0.5 * Math.sin(p * 3), f2 = 0.5 + 0.5 * Math.cos(p * 3 + 1.2);
    const rise = (fxPhase * 14) % 14;
    ctx.fillStyle = '#FA89BD'; ctx.globalAlpha = 0.92 * f1;
    ctx.beginPath(); ctx.arc(cx - radius * 0.76, cy - radius * 0.45 - rise * 0.6, 2.9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FBBF24'; ctx.globalAlpha = 0.92 * f2;
    ctx.beginPath(); ctx.arc(cx + radius * 0.78, cy - radius * 0.52 - ((rise + 7) % 14) * 0.6, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#FA89BD'; ctx.lineWidth = 1.9; ctx.lineCap = 'round'; ctx.globalAlpha = 0.55 + 0.45 * f1;
    const vx = cx + radius * 0.72, vy = cy - radius * 0.68;
    ctx.beginPath(); ctx.moveTo(vx - 3.5, vy - 2); ctx.lineTo(vx, vy + 2); ctx.lineTo(vx + 4.5, vy - 2.5); ctx.stroke();
  }
  return c.toDataURL('image/png').split(',')[1];
}

async function run() {
  const rings = {};
  for (const t of ['stress', 'steps', 'battery', 'heart', 'activity']) {
    for (let s = 0; s <= 10; s++) rings[t + '_' + s + '.png'] = renderRing(t, s);
  }
  rings['calendar.png'] = renderRing('calendar', 0);

  const fx = {};
  for (const tier of ['excellent', 'normal', 'stress', 'overload']) {
    for (let f = 0; f < 4; f++) fx[tier + '_' + f + '.png'] = renderMoodFx(tier, f);
  }

  const sprites = {};
  for (const [fname, b64] of Object.entries(SPRITES)) {
    const img = await loadImg(b64);
    sprites[fname] = renderCompactSprite(img, fname);
  }

  await fetch('/__save_batch?dir=rings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(rings) });
  await fetch('/__save_batch?dir=fx', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(fx) });
  await fetch('/__save_batch?dir=sprites', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(sprites) });
  await fetch('/__done', { method: 'POST' });
}

run().catch((e) => fetch('/__err', { method: 'POST', body: String(e && e.stack || e) }));
</script></body></html>`

const tmpProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'edge-pp-lean-'))
let edgeChild = null
const counts = { rings: 0, fx: 0, sprites: 0 }

const donePromise = new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error('Timed out building lean assets')), 45000)
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://127.0.0.1')
    if (req.method === 'GET' && (u.pathname === '/' || u.pathname === '/index.html')) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(html); return
    }
    const chunks = []
    req.on('data', (c) => chunks.push(c))
    req.on('end', () => {
      const body = Buffer.concat(chunks).toString('utf8')
      if (u.pathname === '/__save_batch') {
        const dirKey = u.searchParams.get('dir')
        const target = dirKey === 'rings' ? ringsOutDir : dirKey === 'fx' ? fxOutDir : wfSpritesDir
        if (dirKey === 'rings' && fs.existsSync(ringsOutDir)) fs.rmSync(ringsOutDir, { recursive: true, force: true })
        fs.mkdirSync(target, { recursive: true })
        const map = JSON.parse(body)
        for (const [name, b64] of Object.entries(map)) {
          fs.writeFileSync(path.join(target, name), Buffer.from(b64, 'base64'))
          counts[dirKey]++
        }
        res.writeHead(200); res.end('ok'); return
      }
      if (u.pathname === '/__done') { res.writeHead(200); res.end('ok'); clearTimeout(timer); server.close(); resolve(); return }
      if (u.pathname === '/__err') { res.writeHead(200); res.end('ok'); clearTimeout(timer); server.close(); reject(new Error(body)); return }
      res.writeHead(404); res.end()
    })
  })
  server.listen(0, '127.0.0.1', () => {
    const port = server.address().port
    edgeChild = spawn(edgePath, [
      '--headless=new', '--disable-gpu', '--no-sandbox', '--no-first-run', '--no-default-browser-check',
      `--user-data-dir=${tmpProfile}`, `http://127.0.0.1:${port}/`,
    ], { stdio: 'ignore' })
    edgeChild.on('error', (err) => { clearTimeout(timer); server.close(); reject(err) })
  })
})

try {
  await donePromise
  // Remove bloated 92-file duplicate pet poses directory (-1.88 MB VUG!)
  const petDir = path.join(infographDir, 'pet')
  if (fs.existsSync(petDir)) fs.rmSync(petDir, { recursive: true, force: true })
  console.log('Generated ultra-lean PulsePet assets:', counts)
} finally {
  if (edgeChild && !edgeChild.killed) { try { edgeChild.kill('SIGKILL') } catch (_) {} }
  setTimeout(() => { try { fs.rmSync(tmpProfile, { recursive: true, force: true }) } catch (_) {} }, 500)
}
