import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import http from 'node:http'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const suiteRoot = path.resolve(__dirname, '..')
const wfRoot = path.join(suiteRoot, 'watchface-apple-studio', 'src')
const indexUxPath = path.join(wfRoot, 'watchface', 'index.ux')
const configJsPath = path.join(wfRoot, 'watchface', 'config.js')
const lunarJsPath = path.join(wfRoot, 'watchface', 'lunar.js')
const docsDir = path.join(suiteRoot, 'docs')

const edgePath = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
].find((p) => fs.existsSync(p))

if (!edgePath) throw new Error('Microsoft Edge executable not found')

// Collect all real watchface PNGs from watchface-apple-studio/src/assets/s as data URLs
const assetMap = {}
function walkAssets(dir, prefix) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name)
    const rel = prefix + '/' + ent.name
    if (ent.isDirectory()) walkAssets(full, rel)
    else if (ent.name.endsWith('.png')) {
      assetMap[rel] = 'data:image/png;base64,' + fs.readFileSync(full).toString('base64')
    }
  }
}
walkAssets(path.join(wfRoot, 'assets', 's'), '/assets/s')

const uxSource = fs.readFileSync(indexUxPath, 'utf8')
const scriptMatch = uxSource.match(/<script>([\s\S]*?)<\/script>/)
if (!scriptMatch) throw new Error('Could not parse <script> from index.ux')

const lunarSrc = fs.readFileSync(lunarJsPath, 'utf8')
  .replace(/\bexport\s+(function|const|let|var)\b/g, '$1')
const configSrc = fs.readFileSync(configJsPath, 'utf8')
  .replace(/\bexport\s+(function|const|let|var)\b/g, '$1')

const transformedUxScript = scriptMatch[1]
  .replace(/import\s+battery\s+from\s+'@blueos\.hardware\.battery'/g, 'const battery = { getInfo: () => {} }')
  .replace(/import\s+health\s+from\s+'@blueos\.health\.health'/g, 'const health = { DATA_TYPES: { HEART_RATE: 1 }, getRecentSamples: () => {}, subscribeSample: () => {}, unsubscribeSample: () => {} }')
  .replace(/import\s+event\s+from\s+'@blueos\.app\.event\.eventManager'/g, 'const event = { subscribe: () => 1, unsubscribe: () => {}, publish: () => {} }')
  .replace(/import\s+storage\s+from\s+'@blueos\.storage\.storage'/g, 'const storage = { get: (o) => o && o.fail && o.fail(), set: (o) => o && o.success && o.success(), getSync: () => null }')
  .replace(/import\s+\{[\s\S]*?\}\s+from\s+'\.\/config\.js'/g, '')
  .replace(/import\s+\{[\s\S]*?\}\s+from\s+'\.\/lunar\.js'/g, '')
  .replace(/import\s+\{[\s\S]*?\}\s+from\s+'\.\/studio-link\.js'/g, `
    const connectStudioLink = () => {}
    const requestAllSync = () => {}
    const sendWaterDelta = () => {}
    const disconnectStudioLink = () => {}
    const isSnapshotToday = () => true
    const formatSyncStatus = () => '已同步'
    const getStudioLinkDiagnostic = () => ''
  `)
  .replace(/export\s+default\s+\{/, 'const watchDef = {')

const sfFontPath = path.join(suiteRoot, 'tools', 'fonts', 'SF-Pro-Rounded-Medium.otf')
const sfFontB64 = fs.existsSync(sfFontPath) ? fs.readFileSync(sfFontPath).toString('base64') : ''

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<style>
${sfFontB64 ? `@font-face { font-family: 'SFProRound'; src: url(data:font/otf;base64,${sfFontB64}) format('opentype'); font-weight: 100 900; font-style: normal; }` : ''}
</style>
</head>
<body>
<pre id="out"></pre>
<script>
const ASSET_MAP = ${JSON.stringify(assetMap)};
window.onerror = (msg, src, line) => {
  document.getElementById('out').textContent = 'ERR:' + msg + ' @' + line;
};
${lunarSrc}
${configSrc}
${transformedUxScript}

const SAMPLE_DIET = {
  hasData: true,
  day: '2026-12-04',
  consumed: 1240,
  goal: 1800,
  macros: {
    carbs: { g: 140, goalG: 200 },
    protein: { g: 95, goalG: 120 },
    fat: { g: 42, goalG: 60 },
  },
};

const CASES = [
  {
    id: 'default',
    title: '① 默认 · iOS 27 悬浮液态玻璃 + 扫秒',
    sub: '半透晶钻时间 + 液态流光底图 + 悬浮玻璃天气 + 外圈流光扫秒',
    now: new Date(2026, 11, 4, 14, 9, 22),
    patch: { layout: 'liquid_glass', bezel: 'seconds', themeId: 'glass', colorMode: 'multi', accent: '#64D2FF', cardSurface: 'glass', nightMode: 'off', middleCards: ['weather_5h'], rings: ['weather', 'battery', 'heart'] },
  },
  {
    id: 'liquid_diet',
    title: '② iOS 27 悬浮玻璃 · 饮食卡 + 扫秒',
    sub: '双角折射高光玻璃卡 + 内嵌晶钻圆环 + 42秒冰蓝扫秒拖尾',
    now: new Date(2026, 11, 4, 10, 9, 42),
    patch: { layout: 'liquid_glass', bezel: 'seconds', themeId: 'glass', colorMode: 'multi', accent: '#64D2FF', cardSurface: 'glass', nightMode: 'off', middleCards: ['diet'], rings: ['weather', 'battery', 'heart'] },
  },
  {
    id: 'ultra_sweep',
    title: '③ Ultra 国际橙 · 外圈扫秒 + 天气',
    sub: '纯黑 OLED + 120格国际橙流光扫秒 + 悬浮玻璃 5 小时天气',
    now: new Date(2026, 11, 4, 14, 9, 37),
    patch: { layout: 'modular_card', bezel: 'seconds', themeId: 'white', colorMode: 'multi', accent: '#FF6B1A', cardSurface: 'glass', nightMode: 'off', middleCards: ['weather_5h'], rings: ['weather', 'battery', 'heart'] },
  },
  {
    id: 'tall',
    title: '④ Ultra 国际橙巨字 + 外圈扫秒',
    sub: '176px 瘦高巨字 + 120格国际橙流光扫秒 + 纯净三环',
    now: new Date(2026, 11, 4, 13, 22, 18),
    patch: { layout: 'ultra_tall', bezel: 'seconds', themeId: 'white', colorMode: 'multi', accent: '#FF6B1A', cardSurface: 'glass', nightMode: 'off', bottomSlot: 'rings_3', rings: ['weather', 'heart', 'battery'] },
  },
  {
    id: 'v2a_diet',
    title: '⑤ Ultra 76格双尺 + 悬浮饮食卡',
    sub: '保留 V2-A 三阶橙尺 + 悬浮液态玻璃饮食卡 + 多彩三环',
    now: new Date(2026, 11, 4, 10, 9, 32),
    patch: { layout: 'modular_card', bezel: 'v2a', themeId: 'white', colorMode: 'multi', accent: '#FF6B1A', cardSurface: 'glass', nightMode: 'off', middleCards: ['diet'], rings: ['weather', 'battery', 'heart'] },
  },
  {
    id: 'v2b_hr',
    title: '⑥ V2-B 金属钛胶囊 + 心率曲线',
    sub: '精雕钛槽游标 + 悬浮玻璃 22 柱心率区间图',
    now: new Date(2026, 11, 4, 10, 9, 32),
    patch: { layout: 'modular_card', bezel: 'v2b', themeId: 'white', colorMode: 'multi', accent: '#FF6B1A', cardSurface: 'glass', nightMode: 'off', middleCards: ['hr_chart'], rings: ['weather', 'battery', 'heart'] },
  },
  {
    id: 'nike_volt',
    title: '⑦ Nike 电光绿 + 外圈流光扫秒',
    sub: '斜体电光绿数字 + 120格电光绿扫秒拖尾 + 活力三环',
    now: new Date(2026, 11, 4, 10, 9, 47),
    patch: { layout: 'modular_card', bezel: 'seconds', themeId: 'volt', colorMode: 'multi', accent: '#CCFF00', cardSurface: 'glass', nightMode: 'off', middleCards: ['activity_3'], rings: ['activity', 'battery', 'heart'] },
  },
  {
    id: 'infograph',
    title: '⑧ 图文大日期 + 液态玻璃饮水卡',
    sub: '非对称大日期 + 悬浮水蓝玻璃胶囊 + 外圈冰蓝扫秒',
    now: new Date(2026, 11, 4, 10, 9, 28),
    patch: { layout: 'infograph', bezel: 'seconds', themeId: 'white', colorMode: 'multi', accent: '#64D2FF', cardSurface: 'glass', nightMode: 'off', middleCards: ['water'], rings: ['activity', 'aqi', 'battery'] },
  },
];

const imgCache = new Map();
function loadImg(src) {
  if (imgCache.has(src)) return imgCache.get(src);
  const dataUrl = ASSET_MAP[src];
  if (!dataUrl) return Promise.reject(new Error('Missing real watchface asset: ' + src));
  const p = new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Decode failed: ' + src));
    img.src = dataUrl;
  });
  imgCache.set(src, p);
  return p;
}

function rrect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

async function renderRealFace(spec) {
  const canvases = {};
  const makeCv = (id, w, h) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    canvases[id] = c;
    return c;
  };

  const vm = Object.assign({}, watchDef, watchDef.data());
  vm.$element = (id) => canvases[id] || null;
  vm._overrideNow = spec.now;

  vm.onInit();
  vm._diet = SAMPLE_DIET;
  vm.cfg = sanitizeConfig(Object.assign(defaultConfig(), spec.patch));
  vm.applyConfigVisuals(false);

  if (vm.bezel === 'seconds') {
    makeCv('secTop', 390, 112);
    makeCv('secBot', 390, 112);
    makeCv('secL', 32, 226);
    makeCv('secR', 32, 226);
  }
  if (vm.showRulers) {
    makeCv('rulerL', 82, 450);
    makeCv('rulerR', 82, 450);
  }
  if (vm.showMidCard) makeCv('midCanvas', vm.midW, 106);
  if (vm.showBottomRings) {
    makeCv('ring0', 92, 92);
    makeCv('ring1', 92, 92);
    makeCv('ring2', 92, 92);
  }

  vm._ready = true;
  vm.refreshViewData();
  vm.redrawAll(true);
  if (vm.bezel === 'seconds') {
    vm.redrawSecBezel(true);
    vm.stopSecondLoop();
  }

  const out = document.createElement('canvas');
  out.width = 390; out.height = 450;
  const ctx = out.getContext('2d');
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, 390, 450);

  if (vm.layout === 'liquid_glass' && !vm.isNightFlag) ctx.drawImage(await loadImg('/assets/s/bezel/liquid_glass_bg.png'), 0, 0, 390, 450);
  if (vm.bezel === 'compass') ctx.drawImage(await loadImg('/assets/s/bezel/compass_72.png'), 0, 0, 390, 450);
  if (vm.layout === 'solar' && !vm.isNightFlag) ctx.drawImage(await loadImg('/assets/s/bezel/solar_dusk.png'), 0, 0, 390, 450);

  if (vm.bezel === 'seconds') {
    ctx.drawImage(await loadImg('/assets/s/bezel/seconds_base.png'), 0, 0, 390, 450);
    ctx.drawImage(canvases.secTop, 0, 0);
    ctx.drawImage(canvases.secBot, 0, 338);
    ctx.drawImage(canvases.secL, 0, 112);
    ctx.drawImage(canvases.secR, 358, 112);
    ctx.beginPath(); ctx.arc(195, 25, 2.1, 0, Math.PI * 2); ctx.fillStyle = vm.secAnchorColor; ctx.fill();
  }

  if (vm.showRulers) {
    ctx.drawImage(canvases.rulerL, 0, 0);
    ctx.drawImage(canvases.rulerR, 308, 0);
    ctx.font = 'bold 12px "Microsoft YaHei", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = vm.cRulerTitle || '#98989F';
    ctx.textAlign = 'left'; ctx.fillText(vm.rulerLTitle || '', 64, 23);
    ctx.textAlign = 'right'; ctx.fillText(vm.rulerRTitle || '', 326, 23);
    ctx.fillStyle = vm.cPri;
    ctx.textAlign = 'left'; ctx.fillText(vm.rulerLStatus || '', 64, 427);
    ctx.textAlign = 'right'; ctx.fillText(vm.rulerRStatus || '', 326, 427);
  }

  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (vm.layout !== 'infograph') {
    ctx.fillStyle = vm.cDate; ctx.font = 'bold 16px "Microsoft YaHei", sans-serif';
    ctx.fillText(vm.dateText, 195, vm.dateTop + 12);
  } else {
    ctx.fillStyle = vm.cPri; ctx.font = 'bold 16px "Microsoft YaHei", sans-serif';
    ctx.fillText(vm.infoWeek, vm.infoDateLeft + 38, vm.infoWkTop + 11);
    ctx.fillStyle = vm.cTop; ctx.font = 'bold 40px "Microsoft YaHei", sans-serif';
    ctx.fillText(vm.infoDay, vm.infoDateLeft + 38, vm.infoDayTop + 24);
  }

  if (!vm.isTallTime) {
    ctx.drawImage(await loadImg(vm.h1Src), vm.h1X, vm.timeTop, vm.h1W, vm.stdDigH);
    ctx.drawImage(await loadImg(vm.h2Src), vm.h2X, vm.timeTop, vm.h2W, vm.stdDigH);
    ctx.drawImage(await loadImg(vm.colSrc), vm.colX, vm.timeTop, vm.colW, vm.stdDigH);
    ctx.drawImage(await loadImg(vm.m1Src), vm.m1X, vm.timeTop, vm.m1W, vm.stdDigH);
    ctx.drawImage(await loadImg(vm.m2Src), vm.m2X, vm.timeTop, vm.m2W, vm.stdDigH);
  } else {
    ctx.drawImage(await loadImg(vm.h1Src), vm.h1X, vm.hRowTop, vm.h1W, 176);
    ctx.drawImage(await loadImg(vm.h2Src), vm.h2X, vm.hRowTop, vm.h2W, 176);
    if (vm.layout !== 'flux') ctx.drawImage(await loadImg(vm.colSrc), vm.colX, vm.hRowTop, 22, 176);
    ctx.drawImage(await loadImg(vm.m1Src), vm.m1X, vm.mRowTop, vm.m1W, 176);
    ctx.drawImage(await loadImg(vm.m2Src), vm.m2X, vm.mRowTop, vm.m2W, 176);
  }

  if (vm.showMidCard) {
    ctx.drawImage(canvases.midCanvas, vm.midLeft, vm.midTop);
  }

  if (vm.showBottomRings) {
    const xs = [vm.ringLeft0, 149, vm.ringLeft2];
    for (let i = 0; i < 3; i++) {
      ctx.drawImage(canvases['ring' + i], xs[i], vm.ringsTop);
    }
  }

  return out;
}

async function run() {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.load('700 24px SFProRound');
      await document.fonts.ready;
    } catch (_) {}
  }
  const rendered = {};
  for (const spec of CASES) {
    rendered[spec.id] = await renderRealFace(spec);
  }

  const board = document.createElement('canvas');
  board.width = 1720; board.height = 1140;
  const bctx = board.getContext('2d');
  bctx.fillStyle = '#09090D';
  bctx.fillRect(0, 0, 1720, 1140);

  bctx.textAlign = 'center'; bctx.textBaseline = 'middle';
  bctx.fillStyle = '#FFFFFF'; bctx.font = 'bold 26px "SFProRound", "Microsoft YaHei", sans-serif';
  bctx.fillText('Apple Modular Studio v1.0.0.9 — 轻量化 iOS 27 悬浮液态玻璃 + 边缘分带扫秒', 860, 40);
  bctx.fillStyle = '#98989D'; bctx.font = '13.5px "Microsoft YaHei", sans-serif';
  bctx.fillText('4条窄带局部脏刷新扫秒（省 RAM/CPU） · 清理冗余素材瘦身 · Liquid Glass 悬浮玻璃 · 真实 index.ux 渲染', 860, 72);

  const colW = 390, gapX = 28, startX = Math.round((1720 - (4 * colW + 3 * gapX)) / 2);
  const rowY = [148, 654];

  for (let i = 0; i < CASES.length; i++) {
    const spec = CASES[i];
    const col = i % 4, row = Math.floor(i / 4);
    const x = startX + col * (colW + gapX);
    const y = rowY[row];

    bctx.textAlign = 'center';
    bctx.fillStyle = '#F5F5F7'; bctx.font = 'bold 14.5px "Microsoft YaHei", sans-serif';
    bctx.fillText(spec.title, x + 195, y - 30);
    bctx.fillStyle = '#8E8E93'; bctx.font = '11.5px "Microsoft YaHei", sans-serif';
    bctx.fillText(spec.sub, x + 195, y - 12);

    bctx.save();
    rrect(bctx, x, y, 390, 450, 86);
    bctx.clip();
    bctx.drawImage(rendered[spec.id], x, y);
    bctx.restore();

    rrect(bctx, x, y, 390, 450, 86);
    bctx.strokeStyle = '#2E2E36'; bctx.lineWidth = 2; bctx.stroke();
  }

  const thumb = document.createElement('canvas');
  thumb.width = 195; thumb.height = 225;
  const tctx = thumb.getContext('2d');
  tctx.imageSmoothingEnabled = true;
  tctx.imageSmoothingQuality = 'high';
  tctx.drawImage(rendered.default, 0, 0, 195, 225);

  const payload = {
    board: board.toDataURL('image/png').split(',')[1],
    default: rendered.default.toDataURL('image/png').split(',')[1],
    weather: rendered.ultra_sweep.toDataURL('image/png').split(',')[1],
    tall: rendered.tall.toDataURL('image/png').split(',')[1],
    thumb: thumb.toDataURL('image/png').split(',')[1],
  };
  await fetch('/__save', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

run().catch((e) => {
  fetch('/__err', { method: 'POST', body: String(e && e.stack || e) });
});
</script>
</body>
</html>`

const tmpProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'edge-wf-post-'))
let edgeChild = null

const donePromise = new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error('Timed out waiting for Edge render POST')), 25000)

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
        res.writeHead(200)
        res.end('ok')
        clearTimeout(timer)
        try {
          const payload = JSON.parse(Buffer.concat(chunks).toString('utf8'))
          server.close()
          resolve(payload)
        } catch (err) {
          server.close()
          reject(err)
        }
      })
      return
    }
    if (req.method === 'POST' && req.url === '/__err') {
      const chunks = []
      req.on('data', (c) => chunks.push(c))
      req.on('end', () => {
        res.writeHead(200)
        res.end('ok')
        clearTimeout(timer)
        server.close()
        reject(new Error('Browser render error: ' + Buffer.concat(chunks).toString('utf8')))
      })
      return
    }
    res.writeHead(404)
    res.end('Not found')
  })

  server.listen(0, '127.0.0.1', () => {
    const port = server.address().port
    edgeChild = spawn(edgePath, [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--no-first-run',
      '--no-default-browser-check',
      `--user-data-dir=${tmpProfile}`,
      `http://127.0.0.1:${port}/`,
    ], { stdio: 'ignore' })
    edgeChild.on('error', (err) => {
      clearTimeout(timer)
      server.close()
      reject(err)
    })
  })
})

try {
  const payload = await donePromise
  const outBoard = path.join(docsDir, 'watchface_real_render_preview.png')
  const outDefault = path.join(docsDir, 'watchface_real_default_390x450.png')
  const outWeather = path.join(docsDir, 'watchface_real_weather_390x450.png')
  const outTall = path.join(docsDir, 'watchface_real_tall_390x450.png')
  const outThumb = path.join(wfRoot, 'assets', 'images', 'preview.png')

  fs.writeFileSync(outBoard, Buffer.from(payload.board, 'base64'))
  fs.writeFileSync(outDefault, Buffer.from(payload.default, 'base64'))
  fs.writeFileSync(outWeather, Buffer.from(payload.weather, 'base64'))
  fs.writeFileSync(outTall, Buffer.from(payload.tall, 'base64'))
  fs.writeFileSync(outThumb, Buffer.from(payload.thumb, 'base64'))

  console.log('Saved board:', outBoard, fs.statSync(outBoard).size, 'bytes')
  console.log('Saved default:', outDefault, fs.statSync(outDefault).size, 'bytes')
  console.log('Saved weather:', outWeather, fs.statSync(outWeather).size, 'bytes')
  console.log('Saved tall:', outTall, fs.statSync(outTall).size, 'bytes')
  console.log('Updated watchface preview.png:', outThumb, fs.statSync(outThumb).size, 'bytes')
} finally {
  if (edgeChild && !edgeChild.killed) {
    try { edgeChild.kill('SIGKILL') } catch (_) {}
  }
  setTimeout(() => {
    try { fs.rmSync(tmpProfile, { recursive: true, force: true }) } catch (_) {}
  }, 500)
}
