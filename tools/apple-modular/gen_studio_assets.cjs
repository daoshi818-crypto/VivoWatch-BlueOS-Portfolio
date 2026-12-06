const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');

const EDGE = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
].find((p) => fs.existsSync(p));
if (!EDGE) throw new Error('Edge not found');

const projectRoot = path.resolve(__dirname, '../watchface-apple-studio');
const sfRoundPath = path.join(__dirname, 'fonts/SF-Pro-Rounded-Medium.otf');
const antonioB64 = fs.readFileSync(path.join(__dirname, 'fonts/antonio_300.ttf')).toString('base64');
const htmlPath = path.join(os.tmpdir(), 'gen_studio_assets.html');

const STD_PALETTES = {
  white:     ['#FFFFFF', '#E6E6EB'],
  sand:      ['#F2DFBC', '#CFA976'],
  orange:    ['#FF7D3B', '#E05214'],
  red:       ['#FF453A', '#CC241D'],
  starlight: ['#EFEBE2', '#C7C1B6'],
  aod:       ['#8A8A90', '#68686E'],
};

const TALL_PALETTES = {
  white: ['#FFFFFF', '#E6E6EB'],
  sand:  ['#F2DFBC', '#CFA976'],
  red:   ['#FF453A', '#CC241D'],
  aod:   ['#8A4520', '#663218'],
};

const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<style>
@font-face {
  font-family: 'SFProRound';
  src: url('file:///${sfRoundPath.replace(/\\/g, '/')}') format('opentype');
  font-weight: 500;
}
@font-face {
  font-family: 'AntonioLight';
  src: url('data:font/ttf;base64,${antonioB64}') format('truetype');
  font-weight: 300;
}
</style>
</head>
<body>
<pre id="out"></pre>
<script>
const STD_PALETTES = ${JSON.stringify(STD_PALETTES)};
const TALL_PALETTES = ${JSON.stringify(TALL_PALETTES)};

function roundRect(ctx, x, y, w, h, r) {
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

// Reusable watchOS Translucent Glass Bubble white-alpha sheen overlay (renders over ANY tinted <div>!)
function renderCardGlassOverlay(w, h, r) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.save();
  roundRect(ctx, 0, 0, w, h, r);
  ctx.clip();
  const sheen = ctx.createRadialGradient(w * 0.5, -h * 0.14, 4, w * 0.5, h * 0.14, w * 0.65);
  sheen.addColorStop(0.0, 'rgba(255,255,255,0.13)');
  sheen.addColorStop(0.6, 'rgba(255,255,255,0.03)');
  sheen.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();

  const rim = ctx.createLinearGradient(0, 0, 0, h);
  rim.addColorStop(0.0, 'rgba(255,255,255,0.34)');
  rim.addColorStop(0.45, 'rgba(255,255,255,0.10)');
  rim.addColorStop(0.85, 'rgba(255,255,255,0.05)');
  rim.addColorStop(1.0, 'rgba(255,255,255,0.14)');
  roundRect(ctx, 0.5, 0.5, w - 1, h - 1, r);
  ctx.lineWidth = 1.15;
  ctx.strokeStyle = rim;
  ctx.stroke();
  return c.toDataURL('image/png').split(',')[1];
}

function renderCircleGlassOverlay(size) {
  const c = document.createElement('canvas'); c.width = size; c.height = size;
  const ctx = c.getContext('2d');
  const cx = size / 2, cy = size / 2, R = size / 2 - 0.5;
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();
  const sheen = ctx.createRadialGradient(cx, cy - R * 0.72, 2, cx, cy - R * 0.4, R * 1.1);
  sheen.addColorStop(0.0, 'rgba(255,255,255,0.12)');
  sheen.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, size, size);
  ctx.restore();

  const rim = ctx.createLinearGradient(0, 0, 0, size);
  rim.addColorStop(0.0, 'rgba(255,255,255,0.30)');
  rim.addColorStop(0.5, 'rgba(255,255,255,0.08)');
  rim.addColorStop(1.0, 'rgba(255,255,255,0.13)');
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.lineWidth = 1.1; ctx.strokeStyle = rim; ctx.stroke();
  return c.toDataURL('image/png').split(',')[1];
}

function racetrackPoint(tNorm) {
  const L = 8, T = 8, R = 382, B = 442, cr = 86;
  const halfTop = 195 - (L + cr), topW = R - L - 2 * cr, sideH = B - T - 2 * cr;
  const arcLen = (Math.PI / 2) * cr, total = 2 * topW + 2 * sideH + 4 * arcLen;
  let d = (tNorm % 1) * total; if (d < 0) d += total;
  if (d < halfTop) return { x: 195 + d, y: T, nx: 0, ny: 1 }; d -= halfTop;
  if (d < arcLen) { const a = -Math.PI / 2 + d / cr; return { x: R - cr + Math.cos(a) * cr, y: T + cr + Math.sin(a) * cr, nx: -Math.cos(a), ny: -Math.sin(a) }; } d -= arcLen;
  if (d < sideH) return { x: R, y: T + cr + d, nx: -1, ny: 0 }; d -= sideH;
  if (d < arcLen) { const a = d / cr; return { x: R - cr + Math.cos(a) * cr, y: B - cr + Math.sin(a) * cr, nx: -Math.cos(a), ny: -Math.sin(a) }; } d -= arcLen;
  if (d < topW) return { x: R - cr - d, y: B, nx: 0, ny: -1 }; d -= topW;
  if (d < arcLen) { const a = Math.PI / 2 + d / cr; return { x: L + cr + Math.cos(a) * cr, y: B - cr + Math.sin(a) * cr, nx: -Math.cos(a), ny: -Math.sin(a) }; } d -= arcLen;
  if (d < sideH) return { x: L, y: B - cr - d, nx: 1, ny: 0 }; d -= sideH;
  if (d < arcLen) { const a = Math.PI + d / cr; return { x: L + cr + Math.cos(a) * cr, y: T + cr + Math.sin(a) * cr, nx: -Math.cos(a), ny: -Math.sin(a) }; } d -= arcLen;
  return { x: L + cr + d, y: T, nx: 0, ny: 1 };
}

function renderBezel120() {
  const c = document.createElement('canvas'); c.width = 390; c.height = 450;
  const ctx = c.getContext('2d');
  ctx.lineCap = 'round';
  for (let i = 0; i < 120; i++) {
    const pt = racetrackPoint(i / 120), isMajor = i % 10 === 0;
    const len = isMajor ? 11.5 : 7;
    ctx.beginPath(); ctx.moveTo(pt.x, pt.y); ctx.lineTo(pt.x + pt.nx * len, pt.y + pt.ny * len);
    ctx.lineWidth = isMajor ? 2.0 : 1.1;
    ctx.strokeStyle = isMajor ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.14)';
    ctx.stroke();
  }
  return c.toDataURL('image/png').split(',')[1];
}

function renderBezelCompass() {
  const c = document.createElement('canvas'); c.width = 390; c.height = 450;
  const ctx = c.getContext('2d');
  ctx.lineCap = 'round';
  for (let i = 0; i < 72; i++) {
    const pt = racetrackPoint(i / 72), isCard = i % 18 === 0, isMid = i % 9 === 0;
    const len = isCard ? 12 : (isMid ? 8.5 : 5);
    ctx.beginPath(); ctx.moveTo(pt.x, pt.y); ctx.lineTo(pt.x + pt.nx * len, pt.y + pt.ny * len);
    ctx.lineWidth = isCard ? 2.3 : 1.15;
    ctx.strokeStyle = i === 0 ? '#FF453A' : (isMid ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.22)');
    ctx.stroke();
  }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FF453A'; ctx.font = '700 13px "SFProRound", sans-serif'; ctx.fillText('N', 195, 29);
  ctx.fillStyle = '#8E8E93'; ctx.font = '600 12px "SFProRound", sans-serif';
  ctx.fillText('S', 195, 422); ctx.fillText('W', 28, 225); ctx.fillText('E', 362, 225);
  return c.toDataURL('image/png').split(',')[1];
}

function renderSolarDusk() {
  const c = document.createElement('canvas'); c.width = 390; c.height = 450;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 450);
  g.addColorStop(0.0, '#0B132B');
  g.addColorStop(0.45, '#251D44');
  g.addColorStop(0.82, '#733224');
  g.addColorStop(1.0, '#B8531E');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 390, 450);
  return c.toDataURL('image/png').split(',')[1];
}

function renderFluxGlow() {
  const c = document.createElement('canvas'); c.width = 390; c.height = 450;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, 390, 450);
  const g = ctx.createLinearGradient(0, 195, 0, 450);
  g.addColorStop(0.0, 'rgba(255, 107, 26, 0.0)');
  g.addColorStop(0.18, 'rgba(255, 107, 26, 0.42)');
  g.addColorStop(0.55, 'rgba(232, 74, 12, 0.72)');
  g.addColorStop(1.0, 'rgba(138, 36, 4, 0.90)');
  ctx.fillStyle = g; ctx.fillRect(0, 195, 390, 255);
  ctx.strokeStyle = 'rgba(255, 170, 102, 0.55)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(0, 240); ctx.lineTo(390, 240); ctx.stroke();
  return c.toDataURL('image/png').split(',')[1];
}

function renderStdDigit(ch, topCol, botCol) {
  const w = ch === ':' ? 20 : (ch === '1' ? 40 : 58);
  const h = 90;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 6, 0, h - 6);
  grad.addColorStop(0, topCol); grad.addColorStop(1, botCol);
  ctx.fillStyle = grad; ctx.strokeStyle = grad; ctx.lineWidth = 1.5; ctx.lineJoin = 'round';
  if (ch === ':') {
    ctx.beginPath(); ctx.arc(w / 2, 31, 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(w / 2, 59, 4.2, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.save();
    ctx.translate(w / 2, h / 2 + 2);
    ctx.scale(0.93, 1.0);
    ctx.font = '500 92px "SFProRound"';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(ch, 0, 0); ctx.strokeText(ch, 0, 0);
    ctx.restore();
  }
  return c.toDataURL('image/png').split(',')[1];
}

function renderTallDigit(ch, topCol, botCol) {
  const w = ch === ':' ? 22 : (ch === '1' ? 36 : 54);
  const h = 176;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 12, 0, h - 12);
  grad.addColorStop(0, topCol); grad.addColorStop(1, botCol);
  ctx.fillStyle = grad; ctx.strokeStyle = grad; ctx.lineWidth = 0.7; ctx.lineJoin = 'round';
  if (ch === ':') {
    ctx.beginPath(); ctx.arc(w / 2, 60, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(w / 2, 114, 4.5, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.save();
    ctx.translate(w / 2, h / 2 + 3);
    ctx.scale(0.95, 1.0);
    ctx.font = '300 166px "AntonioLight"';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(ch, 0, 0); ctx.strokeText(ch, 0, 0);
    ctx.restore();
  }
  return c.toDataURL('image/png').split(',')[1];
}

function renderDefaultPreview() {
  const c = document.createElement('canvas'); c.width = 390; c.height = 450;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, 390, 450);

  // V2-A 76-tick Ultra rulers
  function ptFn(side, t) {
    const r = 86, cyBot = 354, cyTop = 96, cxL = 96, aSpan = (56 * Math.PI) / 180;
    const arcLen = r * aSpan, midLen = cyBot - cyTop, total = arcLen * 2 + midLen, d = t * total;
    let x, y, nx, ny;
    if (d < arcLen) { const a = (124 * Math.PI) / 180 + d / r; x = cxL + Math.cos(a)*r; y = cyBot + Math.sin(a)*r; nx = -Math.cos(a); ny = -Math.sin(a); }
    else if (d < arcLen + midLen) { x = cxL - r; y = cyBot - (d - arcLen); nx = 1; ny = 0; }
    else { const a = Math.PI + (d - arcLen - midLen) / r; x = cxL + Math.cos(a)*r; y = cyTop + Math.sin(a)*r; nx = -Math.cos(a); ny = -Math.sin(a); }
    return side === 'right' ? { x: 390 - x, y, nx: -nx, ny } : { x, y, nx, ny };
  }
  for (const [side, ratio] of [['left', 0.62], ['right', 0.44]]) {
    const count = 75, act = Math.round(ratio * count); ctx.lineCap = 'round';
    for (let i = 0; i <= count; i++) {
      const pt = ptFn(side, i / count), isS = i % 10 === 0, isM = !isS && i % 5 === 0, isP = i === act;
      const len = isP ? 16 : (isS ? 13.5 : (isM ? 9.5 : 6));
      ctx.beginPath(); ctx.moveTo(pt.x, pt.y); ctx.lineTo(pt.x + pt.nx * len, pt.y + pt.ny * len);
      ctx.lineWidth = isP ? 2.6 : (isS ? 2.1 : (isM ? 1.5 : 1.05));
      ctx.strokeStyle = isP ? '#FFD4AD' : (i < act ? '#FF6B1A' : (isS ? '#6E6E74' : '#3E3E43'));
      ctx.stroke();
    }
  }
  [[73,20,-17,'空气','#A1A1A8'],[317,20,17,'紫外','#A1A1A8'],[73,430,17,'轻度','#FF7D33'],[317,430,-17,'适中','#FF7D33']].forEach(([x,y,deg,tx,col]) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(deg*Math.PI/180); ctx.fillStyle=col; ctx.font='600 11.5px "Microsoft YaHei", sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(tx, 0, 0); ctx.restore();
  });
  ctx.fillStyle = '#C7C7CC'; ctx.font = '600 17px "Microsoft YaHei", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('12月4日周五', 195, 50);
  ctx.fillStyle = '#FFFFFF'; ctx.font = '500 90px "SFProRound"'; ctx.fillText('10:09', 195, 114);

  // Smoked Glass Bubble Card
  roundRect(ctx, 48, 173, 294, 106, 22); ctx.fillStyle = 'rgba(255,248,242,0.08)'; ctx.fill();
  roundRect(ctx, 48.5, 173.5, 293, 105, 22); ctx.lineWidth = 1.15; ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.stroke();
  ctx.textAlign = 'left'; ctx.fillStyle = '#FFFFFF'; ctx.font = '500 18.5px "SFProRound"'; ctx.fillText('1240 / 1800 kcal', 66, 200);
  ctx.textAlign = 'right'; ctx.fillStyle = '#FF6B1A'; ctx.font = '600 12.5px "Microsoft YaHei", sans-serif'; ctx.fillText('剩 560', 324, 200);
  roundRect(ctx, 66, 223, 258, 5.5, 2.75); ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
  roundRect(ctx, 66, 223, 178, 5.5, 2.75); ctx.fillStyle = '#FF6B1A'; ctx.fill();
  ctx.textAlign = 'left'; ctx.fillStyle = '#C7C7CC'; ctx.font = '500 12px "Microsoft YaHei", sans-serif'; ctx.fillText('碳 140g  ·  蛋 95g  ·  脂 42g', 66, 254);

  // Bottom 3 Glass Rings
  const startA = 135 * Math.PI / 180, spanA = 270 * Math.PI / 180;
  [[84,'20','13  22','#FF9F0A',0.72],[195,'93','电量','#32ADE6',0.93],[306,'61','BPM','#FF375F',0.48]].forEach(([cx,v,sub,col,pct]) => {
    ctx.beginPath(); ctx.arc(cx, 346, 45, 0, Math.PI*2); ctx.fillStyle='rgba(255,255,255,0.06)'; ctx.fill();
    ctx.beginPath(); ctx.arc(cx, 346, 44.5, 0, Math.PI*2); ctx.lineWidth=1; ctx.strokeStyle='rgba(255,255,255,0.20)'; ctx.stroke();
    ctx.lineWidth=5.5; ctx.lineCap='round';
    ctx.beginPath(); ctx.strokeStyle='rgba(255,255,255,0.14)'; ctx.arc(cx, 346, 39, startA, startA+spanA); ctx.stroke();
    ctx.beginPath(); ctx.strokeStyle=col; ctx.arc(cx, 346, 39, startA, startA+spanA*pct); ctx.stroke();
    ctx.textAlign='center'; ctx.fillStyle='#FFFFFF'; ctx.font='500 25px "SFProRound"'; ctx.fillText(v, cx, 344);
    ctx.fillStyle=col; ctx.font='600 11.5px "Microsoft YaHei", sans-serif'; ctx.fillText(sub, cx, 379);
  });
  return c.toDataURL('image/png').split(',')[1];
}

async function run() {
  await Promise.all([document.fonts.load('500 92px "SFProRound"'), document.fonts.load('300 166px "AntonioLight"')]);
  await document.fonts.ready;

  const assets = {};
  assets['card_glass.png']      = renderCardGlassOverlay(294, 106, 22);
  assets['card_glass_wide.png'] = renderCardGlassOverlay(326, 108, 24);
  assets['circle_glass.png']    = renderCircleGlassOverlay(90);
  assets['bezel_120.png']       = renderBezel120();
  assets['bezel_compass.png']   = renderBezelCompass();
  assets['solar_dusk.png']      = renderSolarDusk();
  assets['flux_glow.png']       = renderFluxGlow();

  for (const [k, [topC, botC]] of Object.entries(STD_PALETTES)) {
    for (let d = 0; d <= 9; d++) assets['std/' + k + '/d' + d + '.png'] = renderStdDigit(String(d), topC, botC);
    assets['std/' + k + '/dc.png'] = renderStdDigit(':', topC, botC);
  }
  for (const [k, [topC, botC]] of Object.entries(TALL_PALETTES)) {
    for (let d = 0; d <= 9; d++) assets['tall/' + k + '/d' + d + '.png'] = renderTallDigit(String(d), topC, botC);
    assets['tall/' + k + '/dc.png'] = renderTallDigit(':', topC, botC);
  }
  assets['__preview__'] = renderDefaultPreview();

  document.getElementById('out').textContent = JSON.stringify(assets);
}
run();
</script>
</body>
</html>`;

fs.writeFileSync(htmlPath, html, 'utf8');
const dom = execFileSync(EDGE, [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--allow-file-access-from-files',
  `--user-data-dir=${path.join(os.tmpdir(), 'edge_studio_gen')}`,
  '--virtual-time-budget=5000', '--dump-dom',
  'file:///' + htmlPath.replace(/\\/g, '/'),
], { maxBuffer: 128 * 1024 * 1024, encoding: 'utf8' });

const m = dom.match(/<pre id="out">([\s\S]*?)<\/pre>/);
if (!m) throw new Error('Edge failed to generate studio assets');
const assets = JSON.parse(m[1]);
const outBase = path.join(projectRoot, 'src\\assets\\s');
fs.rmSync(outBase, { recursive: true, force: true });
let count = 0, total = 0;
for (const [rel, b64] of Object.entries(assets)) {
  const buf = Buffer.from(b64, 'base64');
  if (rel === '__preview__') {
    fs.writeFileSync(path.join(projectRoot, 'src\\assets\\images\\preview.png'), buf);
    continue;
  }
  const full = path.join(outBase, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, buf);
  count++; total += buf.length;
}
console.log(`Studio assets generated: ${count} PNGs (${total} bytes raw)`);
