const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');

const EDGE = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
].find((p) => fs.existsSync(p));

const projectRoot = path.resolve(__dirname, '../watchface-modular-ultra');
const themesSrc = fs.readFileSync(path.join(projectRoot, 'src\\watchface\\themes.js'), 'utf8');
const THEMES = eval(themesSrc.match(/export const THEMES = (\[[\s\S]*?\n\])/)[1]);

const ttfB64 = fs.readFileSync(path.join(__dirname, 'barlow600.ttf')).toString('base64');
const htmlPath = path.join(os.tmpdir(), 'gen_wf2_assets.html');

const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<style>
@font-face {
  font-family: 'BarlowSemi';
  src: url('data:font/ttf;base64,${ttfB64}') format('truetype');
  font-weight: 600;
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

// Parametric curved side ruler point (t = 0 bottom -> t = 1 top)
function sideRulerPoint(side, t) {
  const r = 82, cyBot = 352, cyTop = 98, cxL = 92;
  const aSpan = (38 * Math.PI) / 180; // 142 deg -> 180 deg at bottom, 180 -> 218 at top
  const arcLen = r * aSpan;
  const midLen = cyBot - cyTop;
  const total = arcLen * 2 + midLen;
  let d = Math.max(0, Math.min(1, t)) * total;
  let x, y, nx, ny;
  if (d < arcLen) {
    const a = (142 * Math.PI) / 180 + d / r;
    x = cxL + Math.cos(a) * r;
    y = cyBot + Math.sin(a) * r;
    nx = -Math.cos(a);
    ny = -Math.sin(a);
  } else if (d < arcLen + midLen) {
    x = cxL - r;
    y = cyBot - (d - arcLen);
    nx = 1;
    ny = 0;
  } else {
    const a = Math.PI + (d - arcLen - midLen) / r;
    x = cxL + Math.cos(a) * r;
    y = cyTop + Math.sin(a) * r;
    nx = -Math.cos(a);
    ny = -Math.sin(a);
  }
  if (side === 'right') {
    return { x: 390 - x, y, nx: -nx, ny };
  }
  return { x, y, nx, ny };
}

function drawCurvedRuler(ctx, side, ratio, litColor, dimColor) {
  const count = 48;
  const activeIdx = Math.round(Math.max(0, Math.min(1, ratio)) * count);
  ctx.lineCap = 'round';
  for (let i = 0; i <= count; i++) {
    const pt = sideRulerPoint(side, i / count);
    const isNeedle = i === activeIdx;
    const isMajor = i % 6 === 0;
    const isLit = i <= activeIdx;
    const len = isNeedle ? 17 : (isMajor ? 11 : 6.5);
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    ctx.lineTo(pt.x + pt.nx * len, pt.y + pt.ny * len);
    ctx.lineWidth = isNeedle ? 3.4 : (isMajor ? 1.8 : 1.15);
    ctx.strokeStyle = isNeedle ? '#FF944D' : (isLit ? litColor : dimColor);
    ctx.stroke();
  }
}

function renderBg(theme) {
  const c = document.createElement('canvas');
  c.width = 390;
  c.height = 450;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, 390, 450);

  // Middle Minimalist Frosted Diet Card (x=46, y=172, w=298, h=110, r=22)
  buildRoundedRectPath(ctx, 46, 172, 298, 110, 22);
  ctx.fillStyle = theme.cardBg;
  ctx.fill();

  // Bottom 3 large 92px circular subdial surfaces (cx=84, 195, 306; cy=348; r=46)
  for (const cx of [84, 195, 306]) {
    ctx.beginPath();
    ctx.arc(cx, 348, 46, 0, Math.PI * 2);
    ctx.fillStyle = theme.circleBg;
    ctx.fill();
  }
  return c.toDataURL('image/png').split(',')[1];
}

function renderDigit(ch, colorTop, colorBot) {
  const w = ch === ':' ? 20 : (ch === '1' ? 42 : 60);
  const h = 92;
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
    const r = 4.4;
    ctx.beginPath();
    ctx.arc(w / 2, 32, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(w / 2, 60, r, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.save();
    ctx.translate(w / 2, h / 2 + 3);
    ctx.scale(0.98, 1.0);
    ctx.font = '600 100px BarlowSemi';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ch, 0, 0);
    ctx.restore();
  }
  return c.toDataURL('image/png').split(',')[1];
}

function drawThermalRing(ctx, cx, cy, r, pct) {
  const startA = (135 * Math.PI) / 180;
  const spanA = (270 * Math.PI) / 180;
  const colors = ['#30D158','#5ED84E','#9BE03B','#D4E228','#FFD60A','#FFB80A','#FF9F0A','#FF7A1A','#FF453A'];
  ctx.lineWidth = 5.6;
  ctx.lineCap = 'round';
  const segs = colors.length;
  for (let i = 0; i < segs; i++) {
    const a0 = startA + (spanA * i) / segs;
    const a1 = startA + (spanA * (i + 1)) / segs;
    ctx.beginPath();
    ctx.strokeStyle = colors[i];
    ctx.arc(cx, cy, r, a0, a1, false);
    ctx.stroke();
  }
  const dotA = startA + spanA * Math.max(0.05, Math.min(0.95, pct));
  const dx = cx + Math.cos(dotA) * r;
  const dy = cy + Math.sin(dotA) * r;
  ctx.beginPath();
  ctx.arc(dx, dy, 5.2, 0, Math.PI * 2);
  ctx.fillStyle = '#161618';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(dx, dy, 3.6, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
}

function renderComposedPreview(theme) {
  const c = document.createElement('canvas');
  c.width = 390;
  c.height = 450;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, 390, 450);

  // Dynamic curved side rulers: Left AQI 58% (轻度), Right UV 42% (适中)
  drawCurvedRuler(ctx, 'left', 0.58, theme.rulerColor, theme.rulerDim);
  drawCurvedRuler(ctx, 'right', 0.42, theme.rulerColor, theme.rulerDim);

  // Top & Bottom ruler labels (Metric on Top, Status on Bottom!)
  ctx.font = '600 13px sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = theme.secondary;
  ctx.textAlign = 'left';
  ctx.fillText('空气', 48, 28);
  ctx.textAlign = 'right';
  ctx.fillText('紫外', 342, 28);

  ctx.fillStyle = theme.rulerColor;
  ctx.textAlign = 'left';
  ctx.fillText('轻度', 48, 420);
  ctx.textAlign = 'right';
  ctx.fillText('适中', 342, 420);

  // Date
  ctx.fillStyle = theme.secondary;
  ctx.font = '600 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('12月4日周五', 195, 52);

  // Time 10:09
  const grad = ctx.createLinearGradient(0, 74, 0, 154);
  grad.addColorStop(0, theme.primaryTop);
  grad.addColorStop(1, theme.primaryBot);
  ctx.fillStyle = grad;
  ctx.font = '600 100px BarlowSemi';
  ctx.fillText('10:09', 195, 118);

  // Minimalist Diet Card
  buildRoundedRectPath(ctx, 46, 172, 298, 110, 22);
  ctx.fillStyle = theme.cardBg;
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.fillStyle = theme.primaryTop;
  ctx.font = '700 18px sans-serif';
  ctx.fillText('1240 / 1800 kcal', 62, 200);
  ctx.textAlign = 'right';
  ctx.fillStyle = theme.primary;
  ctx.font = '600 13px sans-serif';
  ctx.fillText('剩 560', 328, 200);
  buildRoundedRectPath(ctx, 62, 222, 266, 5, 3);
  ctx.fillStyle = theme.track;
  ctx.fill();
  buildRoundedRectPath(ctx, 62, 222, 184, 5, 3);
  ctx.fillStyle = theme.primary;
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.fillStyle = theme.secondary;
  ctx.font = '500 13px sans-serif';
  ctx.fillText('碳 140g  ·  蛋 95g  ·  脂 42g', 62, 252);

  // Bottom 3 circles (Multi-color Apple style!)
  for (const cx of [84, 195, 306]) {
    ctx.beginPath();
    ctx.arc(cx, 348, 46, 0, Math.PI * 2);
    ctx.fillStyle = theme.circleBg;
    ctx.fill();
  }
  drawThermalRing(ctx, 84, 348, 40, 0.72);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 26px sans-serif';
  ctx.fillText('20', 84, 346);
  ctx.fillStyle = '#FFD60A';
  ctx.font = '600 12px sans-serif';
  ctx.fillText('13  22', 84, 382);

  const startA = (135 * Math.PI) / 180;
  const spanA = (270 * Math.PI) / 180;
  ctx.lineWidth = 5.6;
  ctx.lineCap = 'round';
  // Battery (Vibrant Cyan-Blue)
  ctx.beginPath(); ctx.strokeStyle = '#1B2D3D'; ctx.arc(195, 348, 40, startA, startA + spanA); ctx.stroke();
  ctx.beginPath(); ctx.strokeStyle = '#32ADE6'; ctx.arc(195, 348, 40, startA, startA + spanA * 0.93); ctx.stroke();
  ctx.fillStyle = '#FFFFFF'; ctx.font = '700 26px sans-serif'; ctx.fillText('93', 195, 346);
  ctx.fillStyle = '#5AC8FA'; ctx.font = '600 12px sans-serif'; ctx.fillText('电量', 195, 382);

  // Heart Rate (Vibrant Crimson-Coral)
  ctx.beginPath(); ctx.strokeStyle = '#331920'; ctx.arc(306, 348, 40, startA, startA + spanA); ctx.stroke();
  ctx.beginPath(); ctx.strokeStyle = '#FF375F'; ctx.arc(306, 348, 40, startA, startA + spanA * 0.48); ctx.stroke();
  ctx.fillStyle = '#FFFFFF'; ctx.font = '700 26px sans-serif'; ctx.fillText('61', 306, 346);
  ctx.fillStyle = '#FF6984'; ctx.font = '600 12px sans-serif'; ctx.fillText('BPM', 306, 382);

  return c.toDataURL('image/png').split(',')[1];
}

async function run() {
  await document.fonts.load('600 100px BarlowSemi');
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
    result['aod/d' + d + '.png'] = renderDigit(String(d), '#A85022', '#823D1A');
  }
  result['aod/dc.png'] = renderDigit(':', '#A85022', '#823D1A');
  result['__preview__'] = renderComposedPreview(THEMES[0]);
  document.getElementById('out').textContent = JSON.stringify(result);
}
run();
</script>
</body>
</html>`;

fs.writeFileSync(htmlPath, html, 'utf8');
const dom = execFileSync(EDGE, [
  '--headless=new', '--disable-gpu', '--no-sandbox',
  `--user-data-dir=${path.join(os.tmpdir(), 'edge_wf2')}`,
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
  if (rel === '__preview__') {
    fs.writeFileSync(path.join(projectRoot, 'src\\assets\\images\\preview.png'), Buffer.from(b64, 'base64'));
    continue;
  }
  const full = path.join(outBase, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  const buf = Buffer.from(b64, 'base64');
  fs.writeFileSync(full, buf);
  count++; total += buf.length;
}
console.log(`WF2 assets generated: ${count} PNGs (${total} bytes raw)`);
