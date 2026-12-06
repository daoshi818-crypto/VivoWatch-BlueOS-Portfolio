const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');

const EDGE = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
].find((p) => fs.existsSync(p));

const projectRoot = path.resolve(__dirname, '../watchface-ultra-tall');
const themesSrc = fs.readFileSync(path.join(projectRoot, 'src\\watchface\\themes.js'), 'utf8');
const THEMES = eval(themesSrc.match(/export const THEMES = (\[[\s\S]*?\n\])/)[1]);

const ttfB64 = fs.readFileSync(path.join(__dirname, 'barlow500.ttf')).toString('base64');
const htmlPath = path.join(os.tmpdir(), 'gen_wf3_assets.html');

const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<style>
@font-face {
  font-family: 'BarlowTall';
  src: url('data:font/ttf;base64,${ttfB64}') format('truetype');
  font-weight: 500;
}
</style>
</head>
<body>
<pre id="out"></pre>
<script>
const THEMES = ${JSON.stringify(THEMES)};

function sideRulerPoint(side, t) {
  const r = 82, cyBot = 352, cyTop = 98, cxL = 92;
  const aSpan = (38 * Math.PI) / 180;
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
  if (side === 'right') return { x: 390 - x, y, nx: -nx, ny };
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
    ctx.strokeStyle = isNeedle ? '#FFB074' : (isLit ? litColor : dimColor);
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

  // Bottom 3 large 92px circular subdial surfaces (cx=84, 195, 306; cy=342; r=46)
  for (const cx of [84, 195, 306]) {
    ctx.beginPath();
    ctx.arc(cx, 342, 46, 0, Math.PI * 2);
    ctx.fillStyle = theme.circleBg;
    ctx.fill();
  }
  return c.toDataURL('image/png').split(',')[1];
}

// Apple Watch Ultra iconic ultra-tall condensed numerals (height=188px)
function renderTallDigit(ch, colorTop, colorBot) {
  const w = ch === ':' ? 22 : (ch === '1' ? 38 : 58);
  const h = 188;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  const grad = ctx.createLinearGradient(0, 12, 0, h - 12);
  grad.addColorStop(0, colorTop);
  grad.addColorStop(1, colorBot);
  ctx.fillStyle = grad;

  if (ch === ':') {
    const r = 5.2;
    ctx.beginPath(); ctx.arc(w / 2, 66, r, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(w / 2, 122, r, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.save();
    ctx.translate(w / 2, h / 2 + 5);
    ctx.scale(0.70, 1.62);
    ctx.font = '500 132px BarlowTall';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ch, 0, 0);
    ctx.restore();
  }
  return c.toDataURL('image/png').split(',')[1];
}

function drawSilkyThermalRing(ctx, cx, cy, r, pct) {
  const startA = (135 * Math.PI) / 180;
  const spanA = (270 * Math.PI) / 180;
  const stops = [
    [48, 209, 88],   // green
    [168, 224, 54],  // lime
    [255, 214, 10],  // yellow
    [255, 159, 10],  // orange
    [255, 69, 58],   // red
  ];
  const segs = 24;
  ctx.lineWidth = 5.8;
  for (let i = 0; i < segs; i++) {
    const t = i / (segs - 1);
    const pos = t * (stops.length - 1);
    const idx = Math.min(stops.length - 2, Math.floor(pos));
    const f = pos - idx;
    const R = Math.round(stops[idx][0] + (stops[idx + 1][0] - stops[idx][0]) * f);
    const G = Math.round(stops[idx][1] + (stops[idx + 1][1] - stops[idx][1]) * f);
    const B = Math.round(stops[idx][2] + (stops[idx + 1][2] - stops[idx][2]) * f);
    const a0 = startA + (spanA * i) / segs;
    const a1 = startA + (spanA * (i + 1.15)) / segs;
    ctx.lineCap = (i === 0 || i === segs - 1) ? 'round' : 'butt';
    ctx.beginPath();
    ctx.strokeStyle = 'rgb(' + R + ',' + G + ',' + B + ')';
    ctx.arc(cx, cy, r, a0, Math.min(startA + spanA, a1), false);
    ctx.stroke();
  }
  const dotA = startA + spanA * Math.max(0.05, Math.min(0.95, pct));
  const dx = cx + Math.cos(dotA) * r;
  const dy = cy + Math.sin(dotA) * r;
  ctx.beginPath(); ctx.arc(dx, dy, 5.4, 0, Math.PI * 2); ctx.fillStyle = '#161618'; ctx.fill();
  ctx.beginPath(); ctx.arc(dx, dy, 3.8, 0, Math.PI * 2); ctx.fillStyle = '#FFFFFF'; ctx.fill();
}

function renderComposedPreview(theme) {
  const c = document.createElement('canvas');
  c.width = 390;
  c.height = 450;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, 390, 450);

  // Curved dynamic orange rulers (Left AQI 66% 轻度, Right UV 42% 适中)
  drawCurvedRuler(ctx, 'left', 0.66, theme.rulerColor, theme.rulerDim);
  drawCurvedRuler(ctx, 'right', 0.42, theme.rulerColor, theme.rulerDim);

  // Top & Bottom ruler labels
  ctx.font = '600 13px sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = theme.secondary;
  ctx.textAlign = 'left'; ctx.fillText('空气', 48, 28);
  ctx.textAlign = 'right'; ctx.fillText('紫外', 342, 28);

  ctx.fillStyle = theme.rulerColor;
  ctx.textAlign = 'left'; ctx.fillText('轻度', 48, 420);
  ctx.textAlign = 'right'; ctx.fillText('适中', 342, 420);

  // Chinese Date
  ctx.fillStyle = '#F2F2F7';
  ctx.font = '600 19px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('12月4日周五', 195, 52);

  // Hero Tall Condensed Time 13:22
  const chars = ['1', '3', ':', '2', '2'];
  const widths = [38, 58, 22, 58, 58];
  const gaps = [-2, 0, 0, -2];
  const totalW = widths.reduce((a, b) => a + b, 0) + gaps.reduce((a, b) => a + b, 0);
  let curX = Math.round((390 - totalW) / 2);
  const grad = ctx.createLinearGradient(0, 88, 0, 256);
  grad.addColorStop(0, theme.primaryTop);
  grad.addColorStop(1, theme.primaryBot);
  ctx.fillStyle = grad;
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i], w = widths[i];
    if (ch === ':') {
      ctx.beginPath(); ctx.arc(curX + w / 2, 76 + 66, 5.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(curX + w / 2, 76 + 122, 5.2, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.save();
      ctx.translate(curX + w / 2, 76 + 94 + 5);
      ctx.scale(0.70, 1.62);
      ctx.font = '500 132px BarlowTall';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ch, 0, 0);
      ctx.restore();
    }
    curX += w + (gaps[i] || 0);
  }

  // Bottom 3 Multi-Color Rings (cy=342)
  for (const cx of [84, 195, 306]) {
    ctx.beginPath(); ctx.arc(cx, 342, 46, 0, Math.PI * 2); ctx.fillStyle = theme.circleBg; ctx.fill();
  }
  drawSilkyThermalRing(ctx, 84, 342, 40, 0.72);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF'; ctx.font = '700 26px sans-serif'; ctx.fillText('20', 84, 340);
  ctx.fillStyle = '#FFD60A'; ctx.font = '600 12px sans-serif'; ctx.fillText('13  22', 84, 376);

  const startA = (135 * Math.PI) / 180;
  const spanA = (270 * Math.PI) / 180;
  ctx.lineWidth = 5.8;
  ctx.lineCap = 'round';
  // Middle: Heart Rate (Crimson)
  ctx.beginPath(); ctx.strokeStyle = '#331920'; ctx.arc(195, 342, 40, startA, startA + spanA); ctx.stroke();
  ctx.beginPath(); ctx.strokeStyle = '#FF375F'; ctx.arc(195, 342, 40, startA, startA + spanA * 0.48); ctx.stroke();
  ctx.fillStyle = '#FFFFFF'; ctx.font = '700 26px sans-serif'; ctx.fillText('61', 195, 340);
  ctx.fillStyle = '#FF6984'; ctx.font = '600 12px sans-serif'; ctx.fillText('BPM', 195, 376);

  // Right: Battery (Vibrant Cyan-Blue, matching 52% in user photo!)
  ctx.beginPath(); ctx.strokeStyle = '#1B2D3D'; ctx.arc(306, 342, 40, startA, startA + spanA); ctx.stroke();
  ctx.beginPath(); ctx.strokeStyle = '#32ADE6'; ctx.arc(306, 342, 40, startA, startA + spanA * 0.93); ctx.stroke();
  ctx.fillStyle = '#FFFFFF'; ctx.font = '700 24px sans-serif'; ctx.fillText('93%', 306, 340);
  ctx.fillStyle = '#5AC8FA'; ctx.font = '600 12px sans-serif'; ctx.fillText('电量', 306, 376);

  // Bottom-center glowing International Orange Diet summary (exact slot of "~ 2,218 米")
  ctx.fillStyle = theme.rulerColor;
  ctx.font = '700 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('1240 / 1800 kcal', 195, 420);

  return c.toDataURL('image/png').split(',')[1];
}

async function run() {
  await document.fonts.load('500 132px BarlowTall');
  await document.fonts.ready;
  const result = {};
  for (const t of THEMES) {
    result[t.id + '/bg.png'] = renderBg(t);
    for (let d = 0; d <= 9; d++) {
      result[t.id + '/d' + d + '.png'] = renderTallDigit(String(d), t.primaryTop, t.primaryBot);
    }
    result[t.id + '/dc.png'] = renderTallDigit(':', t.primaryTop, t.primaryBot);
  }
  for (let d = 0; d <= 9; d++) {
    result['aod/d' + d + '.png'] = renderTallDigit(String(d), '#A85022', '#823D1A');
  }
  result['aod/dc.png'] = renderTallDigit(':', '#A85022', '#823D1A');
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
  `--user-data-dir=${path.join(os.tmpdir(), 'edge_wf3')}`,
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
console.log(`WF3 assets generated: ${count} PNGs (${total} bytes raw)`);
