import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import http from 'node:http'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const suiteRoot = path.resolve(__dirname, '..')
const wfRoot = path.join(suiteRoot, 'watchface-pulse-pet', 'src')
const indexUxPath = path.join(wfRoot, 'watchface', 'index.ux')
const configJsPath = path.join(wfRoot, 'watchface', 'config.js')
const healthJsPath = path.join(wfRoot, 'watchface', 'health.js')
const docsDir = process.env.PULSEPET_PREVIEW_OUT || path.join(suiteRoot, 'docs')

const edgePath = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
].find((p) => fs.existsSync(p))
if (!edgePath) throw new Error('Microsoft Edge executable not found')

const spriteMap = {}
function walkPngs(dir, urlPrefix) {
  if (!fs.existsSync(dir)) return
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walkPngs(full, urlPrefix + '/' + entry.name)
    else if (entry.name.endsWith('.png')) {
      spriteMap[urlPrefix + '/' + entry.name] = 'data:image/png;base64,' + fs.readFileSync(full).toString('base64')
    }
  }
}
walkPngs(path.join(wfRoot, 'assets', 'sprites'), '/assets/sprites')
walkPngs(path.join(wfRoot, 'assets', 'infograph'), '/assets/infograph')

const uxSrc = fs.readFileSync(indexUxPath, 'utf8')
const scriptMatch = uxSrc.match(/<script>([\s\S]*?)<\/script>/)
if (!scriptMatch) throw new Error('Could not extract <script> from index.ux')

const configSrc = fs.readFileSync(configJsPath, 'utf8').replace(/\bexport\s+(function|const|let|var)\b/g, '$1')
const healthSrc = fs.readFileSync(healthJsPath, 'utf8').replace(/\bexport\s+(function|const|let|var)\b/g, '$1')
const uxScript = scriptMatch[1]
  .replace(/import\s+battery\s+from\s+'@blueos\.hardware\.battery'/g, 'const battery = {}')
  .replace(/import\s+health\s+from\s+'@blueos\.health\.health(?:Manager)?'/g, 'const health = { DATA_TYPES: { HEART_RATE: 0, STRESS: 9 }, getRecentSamples: () => {} }')
  .replace(/import\s+\{[\s\S]*?\}\s+from\s+'\.\/health\.js'/g, '')
  .replace(/import\s+event\s+from\s+'@blueos\.app\.event\.eventManager'/g, 'const event = { subscribe: () => 1, unsubscribe: () => {}, publish: () => {} }')
  .replace(/import\s+storage\s+from\s+'@blueos\.storage\.storage'/g, 'const storage = { get: (o) => o && o.fail && o.fail(), set: (o) => o && o.success && o.success(), getSync: () => null }')
  .replace(/import\s+router\s+from\s+'@blueos\.app\.appmanager\.router'/g, 'const router = { push: () => Promise.resolve() }')
  .replace(/import\s+\{[\s\S]*?\}\s+from\s+'\.\/config\.js'/g, '')
  .replace(/export\s+default\s+\{/, 'const watchDef = {')

const html = `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8" /></head>
<body>
<script>
window.onerror = (m, s, l) => fetch('/__err', { method: 'POST', body: 'WINERR:' + m + ' @' + l });
const SPRITE_MAP = ${JSON.stringify(spriteMap)};
${configSrc}
${healthSrc}
${uxScript}

const CASES = [
  { id: 'cocoa_face', title: '① 冬日热可可 · 压力 22（松弛拉满）', sub: '透明纯黑 · 连续粉紫青渐变 · 语义 Apple 圆环', now: new Date(2026, 11, 4, 10, 9), stress: 22, measuredAt: '13:40', patch: { activeTheme: 'cocoa', viewMode: 'inwave_face', rings: ['stress_app', 'steps', 'battery'] } },
  { id: 'cocoa_grow', title: '② 冬日热可可 · Grow 压力环（压力 86）', sub: '270° 粉紫青连续弧 · 「快要红温」', now: new Date(2026, 11, 4, 9, 41), stress: 86, measuredAt: '17:24', patch: { activeTheme: 'cocoa', viewMode: 'grow_ring' } },
  { id: 'hangyodon_face', title: '③ 汉顿人鱼 · 压力 42（稳稳拿捏）', sub: '三环活动 + 红心心率 + 闪电电量', now: new Date(2026, 11, 4, 10, 9), stress: 42, measuredAt: '13:40', patch: { activeTheme: 'hangyodon', viewMode: 'inwave_face', rings: ['activity', 'heart', 'battery'] } },
  { id: 'hangyodon_app', title: '④ 汉顿人鱼 · 沉浸模式（压力 92 · 彻底红温）', sub: '修复渐变背景 + 8 档细腻文案 + 安抚小贴士', now: new Date(2026, 11, 4, 10, 9), stress: 92, measuredAt: '18:05', patch: { activeTheme: 'hangyodon', viewMode: 'inwave_app' } },
  { id: 'puppy_face', title: '⑤ 垂耳小狗 · 压力 74（有点上头）', sub: '柔紫粉主标题 + 汗珠微动 + 日历圆环', now: new Date(2026, 11, 4, 10, 9), stress: 74, measuredAt: '17:24', patch: { activeTheme: 'puppy', viewMode: 'inwave_face', rings: ['stress_app', 'heart', 'calendar'] } },
  { id: 'dave_face', title: '⑥ 潜水员戴夫 · 压力 12（惬意放空）', sub: '高清像素风 + 极致松弛冰薄荷色', now: new Date(2026, 11, 4, 10, 9), stress: 12, measuredAt: '11:20', patch: { activeTheme: 'dave', viewMode: 'inwave_face', rings: ['stress_app', 'steps', 'activity'] } },
  { id: 'kikyo_grow', title: '⑦ Q版桔梗 · Grow 压力环（压力 24）', sub: 'Apple Ultra 精密刻度 + 粉紫青渐变弧', now: new Date(2026, 11, 4, 9, 41), stress: 24, measuredAt: '09:41', patch: { activeTheme: 'grow_kikyo', viewMode: 'grow_ring' } },
  { id: 'minions_face', title: '⑧ 小黄人&布朗熊 · 压力 63（眉头微皱）', sub: '8 档细分情绪 · 抬腕轻动 2.2s 自动休眠', now: new Date(2026, 11, 4, 10, 9), stress: 63, measuredAt: '17:24', patch: { activeTheme: 'inwave_minions', viewMode: 'inwave_face', rings: ['stress_app', 'steps', 'battery'] } },
];

const imgCache = new Map();
function loadSprite(src) {
  if (imgCache.has(src)) return imgCache.get(src);
  const p = new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => rej(new Error('Missing sprite: ' + src));
    img.src = SPRITE_MAP[src];
  });
  imgCache.set(src, p);
  return p;
}

function rrect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r); ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r); ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r); ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r); ctx.closePath();
}

async function renderFace(spec) {
  const canvases = {};
  const mk = (id, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; canvases[id] = c; return c; };
  mk('bgCanvas', 390, 450);
  mk('ring0', 92, 92);
  mk('ring1', 92, 92);
  mk('ring2', 92, 92);

  const vm = Object.assign({}, watchDef, watchDef.data());
  vm.$element = (id) => canvases[id] || null;
  vm._overrideNow = spec.now;
  vm.onInit();
  vm.cfg = sanitizeConfig(Object.assign(defaultConfig(), spec.patch));
  vm.stressScore = spec.stress;
  vm.measuredAt = spec.measuredAt;
  vm._steps = 4987;
  vm._battery = 72;
  vm._hr = 68;
  vm._kcalAct = 310;
  vm._exMin = 22;
  vm._standHr = 10;
  vm._tempCur = 20; vm._tempLo = 13; vm._tempHi = 22; vm._tempPct = 78;
  vm._ready = true;
  vm.refreshClock();
  vm.applyConfig(true);
  // Showcase pose frame 1 + subtle fx
  vm.applyPetFrame(1, 1, true);

  const out = document.createElement('canvas');
  out.width = 390; out.height = 450;
  const ctx = out.getContext('2d');
  ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, 390, 450);
  if (vm.viewMode !== 'inwave_face') ctx.drawImage(canvases.bgCanvas, 0, 0);

  const sprite = await loadSprite(vm.activeSprite);
  const isPixel = vm.activeTheme === 'dave';

  ctx.textBaseline = 'top';
  if (vm.viewMode === 'inwave_face') {
    const text = (value, x, y, size, color, align = 'left') => {
      ctx.textAlign = align; ctx.fillStyle = color; ctx.font = 'bold ' + size + 'px "Microsoft YaHei", sans-serif';
      ctx.fillText(value, x, y);
    };
    text(vm.infoWeek, 78, 42, 17, '#FF453A', 'center');
    text(vm.infoDay, 78, 64, 43, '#FFFFFF', 'center');
    for (let i = 0; i < 5; i++) {
      ctx.drawImage(await loadSprite(vm['digit' + i + 'Src']), vm['digit' + i + 'X'], 44, vm['digit' + i + 'W'], 72);
    }
    ctx.drawImage(await loadSprite(vm.activeSprite), vm.petLeft, vm.petTop, vm.petW, vm.petH);
    if (vm.fxVisible) ctx.drawImage(await loadSprite(vm.fxSrc), 29, 156, 104, 104);
    text(vm.pressureLabel, 146, 159, 27, vm.pressureColor);
    text(vm.pressureDetail, 146, 202, 16, '#E5E7EB');
    ctx.drawImage(await loadSprite('/assets/infograph/pressure-track.png'), 146, 240);
    if (vm.hasSample) {
      const cx = vm.markerX + 9, cy = 245;
      for (const [radius, color] of [[9, '#000000'], [7, '#FFFFFF'], [3, vm.pressureColor]]) {
        ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill();
      }
    }
    const xs = [34, 149, 264];
    for (let i = 0; i < 3; i++) {
      ctx.drawImage(canvases['ring' + i], xs[i], 302, 92, 92);
    }
  } else if (vm.viewMode === 'inwave_app') {
    ctx.textAlign = 'right'; ctx.fillStyle = '#FFFFFF'; ctx.font = 'bold 26px -apple-system, "Microsoft YaHei", sans-serif';
    ctx.fillText(vm.timeText, 358, 42);
    ctx.save(); ctx.imageSmoothingEnabled = !isPixel;
    ctx.drawImage(sprite, 115, vm.appPetTop, 160, 160);
    ctx.restore();
    if (vm.fxVisible) ctx.drawImage(await loadSprite(vm.fxSrc), 111, 120, 168, 168);
    ctx.textAlign = 'left'; ctx.fillStyle = vm.pressureColor; ctx.font = 'bold 31px "Microsoft YaHei", sans-serif';
    ctx.fillText(vm.pressureLabel, 34, 318);
    ctx.fillStyle = '#E5E7EB'; ctx.font = '600 17px -apple-system, "Microsoft YaHei", sans-serif';
    ctx.fillText(vm.pressureDetail, 36, 364);
    ctx.fillStyle = '#9CA3AF'; ctx.font = '13px "Microsoft YaHei", sans-serif';
    ctx.fillText(vm.pressureTip, 36, 392);
  } else if (vm.viewMode === 'grow_ring') {
    ctx.textAlign = 'right'; ctx.fillStyle = '#FFFFFF'; ctx.font = 'bold 22px -apple-system, "Microsoft YaHei", sans-serif';
    ctx.fillText(vm.timeText, 356, 38);
    ctx.fillStyle = '#E5E7EB'; ctx.font = 'bold 14px "Microsoft YaHei", sans-serif';
    ctx.fillText('压力指数', 356, 65);
    ctx.save(); ctx.imageSmoothingEnabled = !isPixel;
    ctx.drawImage(sprite, 123, vm.grPetTop, 144, 144);
    ctx.restore();
    if (vm.fxVisible) ctx.drawImage(await loadSprite(vm.fxSrc), 119, 144, 152, 152);
    ctx.textAlign = 'center'; ctx.fillStyle = '#FFFFFF'; ctx.font = 'bold 46px -apple-system, "Microsoft YaHei", sans-serif';
    ctx.fillText(String(vm.stressScore), 195, 326);
  }
  return out;
}

async function run() {
  const rendered = {};
  for (const spec of CASES) rendered[spec.id] = await renderFace(spec);

  const board = document.createElement('canvas');
  board.width = 1720; board.height = 1160;
  const bctx = board.getContext('2d');
  bctx.fillStyle = '#09090D'; bctx.fillRect(0, 0, 1720, 1160);
  bctx.textAlign = 'center'; bctx.textBaseline = 'middle';
  bctx.fillStyle = '#FFFFFF'; bctx.font = 'bold 26px "Microsoft YaHei", sans-serif';
  bctx.fillText('PulsePet 1.0.0.9 — 实机源码渲染预览（透明纯黑 + 8 档细腻情绪 + 低功耗动效）', 860, 40);
  bctx.fillStyle = '#98989D'; bctx.font = '13.5px "Microsoft YaHei", sans-serif';
  bctx.fillText('390×450 BlueOS · 0 Canvas 主表盘 · 4 帧预烘焙角色微动 + 情绪粒子 · 抬腕 2.2s 自动休眠 (hpw: 0)', 860, 72);

  const colW = 390, gapX = 28, startX = Math.round((1720 - (4 * colW + 3 * gapX)) / 2);
  const rowY = [152, 666];
  for (let i = 0; i < CASES.length; i++) {
    const spec = CASES[i];
    const col = i % 4, row = Math.floor(i / 4);
    const x = startX + col * (colW + gapX), y = rowY[row];
    bctx.fillStyle = '#F5F5F7'; bctx.font = 'bold 14.5px "Microsoft YaHei", sans-serif';
    bctx.fillText(spec.title, x + 195, y - 30);
    bctx.fillStyle = '#8E8E93'; bctx.font = '11.5px "Microsoft YaHei", sans-serif';
    bctx.fillText(spec.sub, x + 195, y - 12);
    bctx.save(); rrect(bctx, x, y, 390, 450, 86); bctx.clip();
    bctx.drawImage(rendered[spec.id], x, y); bctx.restore();
    rrect(bctx, x, y, 390, 450, 86); bctx.strokeStyle = '#2E2E36'; bctx.lineWidth = 2; bctx.stroke();
  }

  const thumb = document.createElement('canvas');
  thumb.width = 195; thumb.height = 225;
  const tctx = thumb.getContext('2d');
  tctx.imageSmoothingEnabled = true; tctx.imageSmoothingQuality = 'high';
  tctx.drawImage(rendered.cocoa_face, 0, 0, 195, 225);

  await fetch('/__save', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      board: board.toDataURL('image/png').split(',')[1],
      cocoa: rendered.cocoa_face.toDataURL('image/png').split(',')[1],
      kikyo: rendered.kikyo_grow.toDataURL('image/png').split(',')[1],
      hangyodon: rendered.hangyodon_app.toDataURL('image/png').split(',')[1],
      thumb: thumb.toDataURL('image/png').split(',')[1],
    }),
  });
}

run().catch((e) => fetch('/__err', { method: 'POST', body: String(e && e.stack || e) }));
</script></body></html>`

const tmpProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'edge-pp-render-'))
let edgeChild = null

const donePromise = new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error('Timed out rendering PulsePet preview')), 30000)
  const server = http.createServer((req, res) => {
    if (req.method === 'GET' && (req.url === '/' || req.url === '/index.html')) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(html); return
    }
    if (req.method === 'POST' && req.url === '/__save') {
      const chunks = []
      req.on('data', (c) => chunks.push(c))
      req.on('end', () => {
        res.writeHead(200); res.end('ok'); clearTimeout(timer)
        try { const p = JSON.parse(Buffer.concat(chunks).toString('utf8')); server.close(); resolve(p) }
        catch (err) { server.close(); reject(err) }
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
  const p = await donePromise
  fs.mkdirSync(docsDir, { recursive: true })
  fs.mkdirSync(path.join(wfRoot, 'assets', 'images'), { recursive: true })
  fs.writeFileSync(path.join(docsDir, 'pulse_pet_watchface_board.png'), Buffer.from(p.board, 'base64'))
  fs.writeFileSync(path.join(docsDir, 'pulse_pet_cocoa_390x450.png'), Buffer.from(p.cocoa, 'base64'))
  fs.writeFileSync(path.join(docsDir, 'pulse_pet_kikyo_390x450.png'), Buffer.from(p.kikyo, 'base64'))
  fs.writeFileSync(path.join(docsDir, 'pulse_pet_hangyodon_390x450.png'), Buffer.from(p.hangyodon, 'base64'))
  const thumbPath = process.argv.includes('--update-thumbnail') ? path.join(wfRoot, 'assets', 'images', 'preview.png') : path.join(docsDir, 'pulse_pet_thumbnail.png')
  fs.writeFileSync(thumbPath, Buffer.from(p.thumb, 'base64'))
  console.log(`Rendered PulsePet 1.0.0.9 preview board, 3 closeups and ${thumbPath}`)
} finally {
  if (edgeChild && !edgeChild.killed) { try { edgeChild.kill('SIGKILL') } catch (_) {} }
  setTimeout(() => { try { fs.rmSync(tmpProfile, { recursive: true, force: true }) } catch (_) {} }, 500)
}
