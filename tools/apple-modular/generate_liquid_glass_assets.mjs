import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import http from 'node:http'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const suiteRoot = path.resolve(__dirname, '..')
const assetsRoot = path.join(suiteRoot, 'watchface-apple-studio', 'src', 'assets', 's')
const sfFontPath = path.join(suiteRoot, 'tools', 'fonts', 'SF-Pro-Rounded-Medium.otf')
const sfFontB64 = fs.readFileSync(sfFontPath).toString('base64')

const edgePath = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
].find((p) => fs.existsSync(p))

if (!edgePath) throw new Error('Microsoft Edge executable not found')

const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
@font-face {
  font-family: 'SFProRound';
  src: url(data:font/otf;base64,${sfFontB64}) format('opentype');
  font-weight: 100 900;
  font-style: normal;
}
</style>
</head>
<body>
<script>
window.onerror = (msg, src, line) => {
  fetch('/__err', { method: 'POST', body: 'WINERR:' + msg + ' @' + line });
};
function makeLiquidGlassBg() {
  const c = document.createElement('canvas');
  c.width = 130; c.height = 150;
  const ctx = c.getContext('2d');
  ctx.scale(130 / 195, 150 / 225);

  // Deep OLED obsidian-indigo base
  const base = ctx.createLinearGradient(0, 0, 195, 225);
  base.addColorStop(0, '#050814');
  base.addColorStop(0.45, '#070C1C');
  base.addColorStop(1, '#04060E');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 195, 225);

  // Prismatic Apple Liquid Glass ambient light folds (refracted behind floating glass cards)
  const blobs = [
    { x: 42, y: 48, r: 108, stops: [[0, 'rgba(34, 134, 255, 0.44)'], [0.55, 'rgba(20, 82, 196, 0.16)'], [1, 'rgba(0,0,0,0)']] },
    { x: 162, y: 88, r: 112, stops: [[0, 'rgba(116, 196, 255, 0.34)'], [0.45, 'rgba(98, 86, 245, 0.22)'], [1, 'rgba(0,0,0,0)']] },
    { x: 96, y: 128, r: 96, stops: [[0, 'rgba(72, 168, 255, 0.22)'], [0.55, 'rgba(148, 86, 232, 0.14)'], [1, 'rgba(0,0,0,0)']] },
    { x: 30, y: 165, r: 92, stops: [[0, 'rgba(255, 134, 72, 0.22)'], [0.55, 'rgba(220, 74, 130, 0.10)'], [1, 'rgba(0,0,0,0)']] },
    { x: 158, y: 196, r: 88, stops: [[0, 'rgba(56, 206, 232, 0.22)'], [0.6, 'rgba(24, 92, 180, 0.08)'], [1, 'rgba(0,0,0,0)']] },
  ];
  for (const b of blobs) {
    const g = ctx.createRadialGradient(b.x, b.y, 4, b.x, b.y, b.r);
    for (const [stop, col] of b.stops) g.addColorStop(stop, col);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 195, 225);
  }

  // Soft optical Apple Liquid Glass silk light ribbon (heavily blurred so zero hard vector edges)
  ctx.save();
  ctx.filter = 'blur(16px)';
  ctx.beginPath();
  ctx.moveTo(-24, 122);
  ctx.bezierCurveTo(48, 72, 134, 146, 222, 86);
  ctx.lineTo(222, 142);
  ctx.bezierCurveTo(132, 190, 50, 124, -24, 168);
  ctx.closePath();
  const wave = ctx.createLinearGradient(0, 74, 195, 168);
  wave.addColorStop(0, 'rgba(64, 184, 255, 0.26)');
  wave.addColorStop(0.42, 'rgba(138, 218, 255, 0.34)');
  wave.addColorStop(0.72, 'rgba(138, 108, 255, 0.28)');
  wave.addColorStop(1, 'rgba(255, 152, 108, 0.20)');
  ctx.fillStyle = wave;
  ctx.fill();
  ctx.restore();

  // Gentle vignette near edges so outer sweeping seconds bezel has razor-sharp contrast
  const vig = ctx.createRadialGradient(97.5, 112.5, 58, 97.5, 112.5, 138);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(0.75, 'rgba(0,0,0,0.28)');
  vig.addColorStop(1, 'rgba(0,0,0,0.72)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, 195, 225);

  return c.toDataURL('image/png').split(',')[1];
}

function makeLiquidGlassDigit(ch, w, h, fontPx) {
  const scale = 2;
  const hi = document.createElement('canvas');
  hi.width = w * scale; hi.height = h * scale;
  const ctx = hi.getContext('2d');
  ctx.scale(scale, scale);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 ' + fontPx + 'px "SFProRound", -apple-system, sans-serif';
  const cx = w / 2;
  const cy = ch === ':' ? (h * 0.45) : (h * 0.525);

  // 1. Subtle floating lift shadow
  ctx.save();
  ctx.shadowColor = 'rgba(2, 8, 24, 0.58)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2.5;
  ctx.fillStyle = 'rgba(220, 238, 255, 0.30)';
  ctx.fillText(ch, cx, cy);
  ctx.restore();

  // 2. Translucent frosted Liquid Glass crystal body
  const bodyG = ctx.createLinearGradient(0, h * 0.08, w, h * 0.92);
  bodyG.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
  bodyG.addColorStop(0.32, 'rgba(226, 242, 255, 0.72)');
  bodyG.addColorStop(0.62, 'rgba(196, 224, 255, 0.58)');
  bodyG.addColorStop(1, 'rgba(244, 250, 255, 0.86)');
  ctx.fillStyle = bodyG;
  ctx.fillText(ch, cx, cy);

  // 3. Upper curved glass specular sheen clipped inside glyph
  const mask = document.createElement('canvas');
  mask.width = hi.width; mask.height = hi.height;
  const mctx = mask.getContext('2d');
  mctx.scale(scale, scale);
  mctx.textAlign = 'center';
  mctx.textBaseline = 'middle';
  mctx.font = ctx.font;
  mctx.fillStyle = '#FFFFFF';
  mctx.fillText(ch, cx, cy);
  mctx.globalCompositeOperation = 'source-in';
  const sheen = mctx.createLinearGradient(0, h * 0.05, 0, h * 0.52);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.62)');
  sheen.addColorStop(0.55, 'rgba(255, 255, 255, 0.16)');
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
  mctx.fillStyle = sheen;
  mctx.fillRect(0, 0, w, h * 0.55);
  ctx.drawImage(mask, 0, 0, w, h);

  // 4. Prismatic Liquid Glass dual-corner specular rim stroke
  const rimG = ctx.createLinearGradient(0, 0, w, h);
  rimG.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
  rimG.addColorStop(0.38, 'rgba(182, 228, 255, 0.42)');
  rimG.addColorStop(0.72, 'rgba(255, 255, 255, 0.22)');
  rimG.addColorStop(1, 'rgba(230, 246, 255, 0.85)');
  ctx.lineWidth = 1.25;
  ctx.strokeStyle = rimG;
  ctx.strokeText(ch, cx, cy);

  // Downsample cleanly to target pixel size
  const out = document.createElement('canvas');
  out.width = w; out.height = h;
  const octx = out.getContext('2d');
  octx.imageSmoothingEnabled = true;
  octx.imageSmoothingQuality = 'high';
  octx.drawImage(hi, 0, 0, w, h);
  return out.toDataURL('image/png').split(',')[1];
}

function racetrackFrame(tNorm) {
  const L = 8, T = 8, R = 382, B = 442, cr = 86;
  const halfTop = 195 - (L + cr);
  const topW = R - L - 2 * cr;
  const sideH = B - T - 2 * cr;
  const arcLen = (Math.PI / 2) * cr;
  const total = 2 * topW + 2 * sideH + 4 * arcLen;
  let d = (tNorm % 1) * total;
  if (d < 0) d += total;
  if (d < halfTop) return { x: 195 + d, y: T, nx: 0, ny: 1 };
  d -= halfTop;
  if (d < arcLen) { const a = -Math.PI / 2 + d / cr; return { x: R - cr + Math.cos(a) * cr, y: T + cr + Math.sin(a) * cr, nx: -Math.cos(a), ny: -Math.sin(a) }; }
  d -= arcLen;
  if (d < sideH) return { x: R, y: T + cr + d, nx: -1, ny: 0 };
  d -= sideH;
  if (d < arcLen) { const a = d / cr; return { x: R - cr + Math.cos(a) * cr, y: B - cr + Math.sin(a) * cr, nx: -Math.cos(a), ny: -Math.sin(a) }; }
  d -= arcLen;
  if (d < topW) return { x: R - cr - d, y: B, nx: 0, ny: -1 };
  d -= topW;
  if (d < arcLen) { const a = Math.PI / 2 + d / cr; return { x: L + cr + Math.cos(a) * cr, y: B - cr + Math.sin(a) * cr, nx: -Math.cos(a), ny: -Math.sin(a) }; }
  d -= arcLen;
  if (d < sideH) return { x: L, y: B - cr - d, nx: 1, ny: 0 };
  d -= sideH;
  if (d < arcLen) { const a = Math.PI + d / cr; return { x: L + cr + Math.cos(a) * cr, y: T + cr + Math.sin(a) * cr, nx: -Math.cos(a), ny: -Math.sin(a) }; }
  d -= arcLen;
  return { x: L + cr + d, y: T, nx: 0, ny: 1 };
}

function makeSecondsBase() {
  const c = document.createElement('canvas');
  c.width = 390; c.height = 450;
  const ctx = c.getContext('2d');
  ctx.lineCap = 'round';
  const totalTicks = 120;
  for (let i = 0; i < totalTicks; i++) {
    const pt = racetrackFrame(i / totalTicks);
    const isMajor = i % 10 === 0;
    const isSec = i % 2 === 0;
    const len = isMajor ? 12.2 : (isSec ? 7.8 : 4.2);
    const lw = isMajor ? 1.9 : (isSec ? 1.2 : 0.85);
    ctx.strokeStyle = isMajor
      ? 'rgba(255,255,255,0.62)'
      : (isSec ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.12)');
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    ctx.lineTo(pt.x + pt.nx * len, pt.y + pt.ny * len);
    ctx.stroke();
  }
  return c.toDataURL('image/png').split(',')[1];
}

async function run() {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.load('600 84px SFProRound');
      await document.fonts.ready;
    } catch (_) {}
  }

  const files = {};
  files['bezel/liquid_glass_bg.png'] = makeLiquidGlassBg();
  files['bezel/seconds_base.png'] = makeSecondsBase();

  const chars = ['0','1','2','3','4','5','6','7','8','9',':'];
  for (const ch of chars) {
    const name = ch === ':' ? 'dc.png' : ('d' + ch + '.png');
    const stdW = ch === ':' ? 20 : (ch === '1' ? 40 : 58);
    const smW = ch === ':' ? 16 : (ch === '1' ? 32 : 44);
    files['std/glass/' + name] = makeLiquidGlassDigit(ch, stdW, 90, ch === ':' ? 78 : 84);
    files['sm/glass/' + name] = makeLiquidGlassDigit(ch, smW, 72, ch === ':' ? 62 : 67);
  }

  await fetch('/__save', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(files),
  });
}

run().catch((e) => {
  fetch('/__err', { method: 'POST', body: String(e && e.stack || e) });
});
</script>
</body>
</html>`

const tmpProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'edge-lg-gen-'))
let edgeChild = null

const donePromise = new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error('Timed out generating Liquid Glass assets')), 25000)
  const server = http.createServer((req, res) => {
    if (req.method === 'GET' && (req.url === '/' || req.url === '/index.html')) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
      res.end(html)
      return
    }
    if (req.method === 'POST' && req.url === '/__save') {
      const chunks = []
      req.on('data', (c) => chunks.push(c))
      req.on('end', () => {
        res.writeHead(200); res.end('ok'); clearTimeout(timer)
        try {
          const payload = JSON.parse(Buffer.concat(chunks).toString('utf8'))
          server.close(); resolve(payload)
        } catch (err) { server.close(); reject(err) }
      })
      return
    }
    if (req.method === 'POST' && req.url === '/__err') {
      const chunks = []
      req.on('data', (c) => chunks.push(c))
      req.on('end', () => {
        res.writeHead(200); res.end('ok'); clearTimeout(timer); server.close()
        reject(new Error(Buffer.concat(chunks).toString('utf8')))
      })
      return
    }
    res.writeHead(404); res.end()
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
  const files = await donePromise
  let count = 0
  for (const [rel, b64] of Object.entries(files)) {
    const full = path.join(assetsRoot, rel)
    fs.mkdirSync(path.dirname(full), { recursive: true })
    fs.writeFileSync(full, Buffer.from(b64, 'base64'))
    count++
  }
  console.log('Generated', count, 'Liquid Glass PNG assets under', assetsRoot)
} finally {
  if (edgeChild && !edgeChild.killed) {
    try { edgeChild.kill('SIGKILL') } catch (_) {}
  }
  setTimeout(() => { try { fs.rmSync(tmpProfile, { recursive: true, force: true }) } catch (_) {} }, 500)
}
