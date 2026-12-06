const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const EDGE = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
].find((p) => fs.existsSync(p));
if (!EDGE) throw new Error('Edge not found');

const projectRoot = path.resolve(__dirname, '../watchface-siri-modular');
const themesSrc = fs.readFileSync(path.join(projectRoot, 'src\\watchface\\themes.js'), 'utf8');
const themesMatch = themesSrc.match(/export const THEMES = (\[[\s\S]*?\n\])/);
const THEMES = eval(themesMatch[1]);

const scratchDir = __dirname;
const ttfB64 = fs.readFileSync(path.join(scratchDir, 'barlow500.ttf')).toString('base64');
const htmlPath = path.join(require('os').tmpdir(), 'gen_wf1_assets.html');

const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<style>
@font-face {
  font-family: 'BarlowMed';
  src: url('data:font/ttf;base64,${ttfB64}') format('truetype');
  font-weight: 500;
}
</style>
</head>
<body>
<pre id="out"></pre>
<script>
const THEMES = ${JSON.stringify(THEMES)};

function buildRoundedRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.arcTo(x + w, y, x + w, y + rr, rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
  ctx.lineTo(x + rr, y + h);
  ctx.arcTo(x, y + h, x, y + h - rr, rr);
  ctx.lineTo(x, y + rr);
  ctx.arcTo(x, y, x + rr, y, rr);
  ctx.closePath();
}

// Refined WATCH GT glass-hugging racetrack (cr = 92)
function racetrackPoint(tNorm) {
  const L = 8, T = 8, R = 382, B = 442, cr = 92;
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

function drawLightningIcon(ctx, cx, cy, color) {
  ctx.beginPath();
  ctx.moveTo(cx + 1.4, cy - 6.2);
  ctx.lineTo(cx - 4.2, cy + 0.7);
  ctx.lineTo(cx - 0.3, cy + 0.7);
  ctx.lineTo(cx - 1.5, cy + 6.2);
  ctx.lineTo(cx + 4.2, cy - 0.9);
  ctx.lineTo(cx + 0.3, cy - 0.9);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function drawWaveRingIcon(ctx, cx, cy, color, mutedColor) {
  const r = 7.8;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = color;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - r + 1.5, cy + 1.5);
  ctx.quadraticCurveTo(cx - 3.2, cy - 3.6, cx, cy);
  ctx.quadraticCurveTo(cx + 3.2, cy + 3.6, cx + r - 1.5, cy - 1.5);
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = color;
  ctx.stroke();
}

function drawHeartIcon(ctx, cx, cy, color) {
  ctx.beginPath();
  ctx.moveTo(cx, cy + 4.8);
  ctx.quadraticCurveTo(cx - 6.8, cy + 0.3, cx - 5.6, cy - 3.2);
  ctx.quadraticCurveTo(cx - 4.5, cy - 5.8, cx - 2.0, cy - 5.4);
  ctx.quadraticCurveTo(cx - 0.6, cy - 5.0, cx, cy - 3.2);
  ctx.quadraticCurveTo(cx + 0.6, cy - 5.0, cx + 2.0, cy - 5.4);
  ctx.quadraticCurveTo(cx + 4.5, cy - 5.8, cx + 5.6, cy - 3.2);
  ctx.quadraticCurveTo(cx + 6.8, cy + 0.3, cx, cy + 4.8);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function renderBg(theme) {
  const c = document.createElement('canvas');
  c.width = 390;
  c.height = 450;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, 390, 450);

  // 120-tick continuous precision base ruler (always subtly visible, clean notch at top-center for red notification dot)
  ctx.lineCap = 'round';
  for (let i = 0; i < 120; i++) {
    const pt = racetrackPoint(i / 120);
    if (pt.y < 18 && Math.abs(pt.x - 195) < 19) continue; // breathing room for system red dot
    const isMajor = i % 10 === 0;
    const isSec = i % 2 === 0;
    const len = isMajor ? 12 : (isSec ? 7.5 : 4.5);
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    ctx.lineTo(pt.x + pt.nx * len, pt.y + pt.ny * len);
    ctx.lineWidth = isMajor ? 2.2 : (isSec ? 1.5 : 1.0);
    ctx.strokeStyle = isMajor ? theme.muted : theme.track;
    ctx.stroke();
  }

  // Frosted warm-charcoal middle Diet Diary card (x=28, y=174, w=334, h=116, r=24, no harsh border)
  buildRoundedRectPath(ctx, 28, 174, 334, 116, 24);
  ctx.fillStyle = theme.cardBg;
  ctx.fill();

  // Larger 94px bottom 3 circular subdials (cx=76, 195, 314; cy=356; r=47)
  const dials = [
    { cx: 76, icon: 'battery' },
    { cx: 195, icon: 'wave' },
    { cx: 314, icon: 'heart' },
  ];
  for (const d of dials) {
    ctx.beginPath();
    ctx.arc(d.cx, 356, 47, 0, Math.PI * 2);
    ctx.fillStyle = theme.circleBg;
    ctx.fill();

    if (d.icon === 'battery') drawLightningIcon(ctx, d.cx, 332, theme.primary);
    else if (d.icon === 'wave') drawWaveRingIcon(ctx, d.cx, 333, theme.primary, theme.muted);
    else drawHeartIcon(ctx, d.cx, 332, theme.primary);
  }
  return c.toDataURL('image/png').split(',')[1];
}

function renderDigit(ch, colorTop, colorBot) {
  const w = ch === ':' ? 18 : (ch === '1' ? 40 : 56);
  const h = 88;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  const grad = ctx.createLinearGradient(0, 6, 0, h - 6);
  grad.addColorStop(0, colorTop);
  grad.addColorStop(1, colorBot);
  ctx.fillStyle = grad;

  if (ch === ':') {
    const r = 3.9;
    ctx.beginPath();
    ctx.arc(w / 2, 31, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(w / 2, 57, r, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.save();
    ctx.translate(w / 2, h / 2 + 3);
    ctx.scale(0.95, 1.0);
    ctx.font = '500 96px BarlowMed';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ch, 0, 0);
    ctx.restore();
  }
  return c.toDataURL('image/png').split(',')[1];
}

async function run() {
  await document.fonts.load('500 96px BarlowMed');
  await document.fonts.ready;
  const result = {};
  for (const t of THEMES) {
    result[t.id + '/bg.png'] = renderBg(t);
    for (let d = 0; d <= 9; d++) {
      result[t.id + '/d' + d + '.png'] = renderDigit(String(d), t.primaryTop, t.primaryBot);
    }
    result[t.id + '/dc.png'] = renderDigit(':', t.primaryTop, t.primaryBot);
  }
  for (let d = 0; d <= 9; d++) {
    result['aod/d' + d + '.png'] = renderDigit(String(d), '#947F63', '#7A6850');
  }
  result['aod/dc.png'] = renderDigit(':', '#947F63', '#7A6850');
  document.getElementById('out').textContent = JSON.stringify(result);
}
run();
</script>
</body>
</html>`;

fs.writeFileSync(htmlPath, html, 'utf8');
const dom = execFileSync(EDGE, [
  '--headless=new', '--disable-gpu', '--no-sandbox',
  `--user-data-dir=${path.join(require('os').tmpdir(), 'edge_wf1')}`,
  '--virtual-time-budget=4000', '--dump-dom',
  'file:///' + htmlPath.replace(/\\/g, '/'),
], { maxBuffer: 64 * 1024 * 1024, encoding: 'utf8' });

const m = dom.match(/<pre id="out">([\s\S]*?)<\/pre>/);
if (!m) throw new Error('Edge output missing');
const assets = JSON.parse(m[1]);
const outBase = path.join(projectRoot, 'src\\assets\\t');
fs.rmSync(outBase, { recursive: true, force: true });
let count = 0, total = 0;
for (const [rel, b64] of Object.entries(assets)) {
  const full = path.join(outBase, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  const buf = Buffer.from(b64, 'base64');
  fs.writeFileSync(full, buf);
  count++; total += buf.length;
}
console.log(`WF1 assets generated: ${count} PNGs (${total} bytes raw)`);
