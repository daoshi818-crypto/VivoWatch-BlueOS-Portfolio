import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import http from 'node:http'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const suiteRoot = path.resolve(__dirname, '..')
const wfSpritesDir = path.join(suiteRoot, 'watchface-pulse-pet', 'src', 'assets', 'sprites')
const appSpritesDir = path.join(suiteRoot, 'phone-app-pulse-pet', 'assets', 'sprites')
const docsDir = path.join(suiteRoot, 'docs')

const USER_UPLOADS = {
  cocoa: {
    path: 'C:/Users/Administrator/.gemini/antigravity/brain/2abac50e-1f80-48e2-b340-3ae55f9f5231/.user_uploaded/media_1796530223087_674d02e0.jpg',
    mime: 'image/jpeg',
  },
  dave: {
    path: 'C:/Users/Administrator/.gemini/antigravity/brain/2abac50e-1f80-48e2-b340-3ae55f9f5231/.user_uploaded/media_1796530231036_608b575b.jpg',
    mime: 'image/jpeg',
  },
  puppy: {
    path: 'C:/Users/Administrator/.gemini/antigravity/brain/2abac50e-1f80-48e2-b340-3ae55f9f5231/.user_uploaded/media_1796530237362_ef2cde11.jpg',
    mime: 'image/jpeg',
  },
  hangyodon: {
    path: 'C:/Users/Administrator/.gemini/antigravity/brain/2abac50e-1f80-48e2-b340-3ae55f9f5231/.user_uploaded/media_1796530248483_9004cc1c.png',
    mime: 'image/png',
  },
}

const b64Map = {}
for (const [k, v] of Object.entries(USER_UPLOADS)) {
  b64Map[k] = { mime: v.mime, b64: fs.readFileSync(v.path).toString('base64') }
}

const edgePath = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
].find((p) => fs.existsSync(p))

if (!edgePath) throw new Error('Microsoft Edge executable not found')

const html = `<!doctype html>
<html><head><meta charset="utf-8" /></head>
<body>
<script>
window.onerror = (m, s, l) => fetch('/__err', { method: 'POST', body: 'WINERR:' + m + ' @' + l });
const INPUTS = ${JSON.stringify(b64Map)};

function loadInput(key) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => rej(new Error('Decode failed: ' + key));
    img.src = 'data:' + INPUTS[key].mime + ';base64,' + INPUTS[key].b64;
  });
}

function slicePanel(img, sx, sy, sw, sh, mode, outSize, opts = {}) {
  const work = document.createElement('canvas');
  work.width = sw; work.height = sh;
  const wctx = work.getContext('2d', { willReadFrequently: true });
  wctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

  // Special handling for Puppy Panel 4 (open white arc on left edge of circle outline):
  // Close the tiny open gap along the left perimeter of the drawn circle so border flood-fill keeps the white paw interior!
  if (opts.closeLeftArc) {
    const id0 = wctx.getImageData(0, 0, sw, sh);
    const d0 = id0.data;
    let minX = sw, maxX = 0, minY = sh, maxY = 0;
    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        const o = (y * sw + x) * 4;
        if (d0[o] < 120 && d0[o + 1] < 120 && d0[o + 2] < 120) {
          if (x < minX) minX = x; if (x > maxX) maxX = x;
          if (y < minY) minY = y; if (y > maxY) maxY = y;
        }
      }
    }
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const rx = (maxX - minX) / 2;
    const ry = (maxY - minY) / 2;
    wctx.save();
    wctx.strokeStyle = 'rgba(20,16,14,0.01)';
    // Paint a thin barrier pixel ring along the open left arc just for flood-fill blocking, then erase barrier alpha cleanly
    wctx.strokeStyle = '#181412';
    wctx.lineWidth = Math.max(3, Math.round(sw * 0.012));
    wctx.beginPath();
    wctx.ellipse(cx, cy, rx * 0.99, ry * 0.99, 0, Math.PI * 0.72, Math.PI * 1.18);
    wctx.stroke();
    wctx.restore();
  }

  const id = wctx.getImageData(0, 0, sw, sh);
  const d = id.data;
  const visited = new Uint8Array(sw * sh);
  const queue = new Int32Array(sw * sh);
  let head = 0, tail = 0;

  let isBg;
  if (mode === 'black') {
    isBg = (r, g, b) => (r < 24 && g < 24 && b < 24);
  } else if (mode === 'offwhite') {
    isBg = (r, g, b) => (r > 224 && g > 228 && b > 218 && Math.abs(r - g) < 18);
  } else {
    isBg = (r, g, b) => (r > 234 && g > 234 && b > 234);
  }

  const push = (x, y) => {
    const idx = y * sw + x;
    if (visited[idx]) return;
    const o = idx * 4;
    if (isBg(d[o], d[o + 1], d[o + 2])) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < sw; x++) { push(x, 0); push(x, sh - 1); }
  for (let y = 0; y < sh; y++) { push(0, y); push(sw - 1, y); }

  while (head < tail) {
    const cur = queue[head++];
    const cx = cur % sw, cy = (cur / sw) | 0;
    d[cur * 4 + 3] = 0;
    if (cx > 0) push(cx - 1, cy);
    if (cx + 1 < sw) push(cx + 1, cy);
    if (cy > 0) push(cx, cy - 1);
    if (cy + 1 < sh) push(cx, cy + 1);
  }

  // Gentle 1-pass anti-halo cleanup on border edge pixels touching transparent background (skip for crisp pixel art)
  if (!opts.pixelArt) {
    for (let y = 1; y < sh - 1; y++) {
      for (let x = 1; x < sw - 1; x++) {
        const idx = y * sw + x;
        const o = idx * 4;
        if (d[o + 3] === 0) continue;
        const adj =
          (d[(idx - 1) * 4 + 3] === 0 ? 1 : 0) +
          (d[(idx + 1) * 4 + 3] === 0 ? 1 : 0) +
          (d[(idx - sw) * 4 + 3] === 0 ? 1 : 0) +
          (d[(idx + sw) * 4 + 3] === 0 ? 1 : 0);
        if (adj > 0) {
          const r = d[o], g = d[o + 1], b = d[o + 2];
          if (mode === 'black' && r < 42 && g < 42 && b < 42) d[o + 3] = Math.round(d[o + 3] * 0.45);
          if (mode === 'white' && r > 215 && g > 215 && b > 215) d[o + 3] = Math.round(d[o + 3] * 0.45);
        }
      }
    }
  }
  wctx.putImageData(id, 0, 0);

  // Tight bounding box
  let minX = sw, minY = sh, maxX = 0, maxY = 0;
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      if (d[(y * sw + x) * 4 + 3] > 20) {
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
      }
    }
  }
  const bw = Math.max(1, maxX - minX + 1);
  const bh = Math.max(1, maxY - minY + 1);

  const out = document.createElement('canvas');
  out.width = outSize; out.height = outSize;
  const octx = out.getContext('2d');
  const pad = Math.round(outSize * 0.06);
  const avail = outSize - pad * 2;
  const scale = Math.min(avail / bw, avail / bh);
  const dw = Math.round(bw * scale);
  const dh = Math.round(bh * scale);
  const dx = Math.round((outSize - dw) / 2);
  const dy = Math.round((outSize - dh) / 2);

  if (opts.pixelArt) {
    octx.imageSmoothingEnabled = false;
  } else {
    octx.imageSmoothingEnabled = true;
    octx.imageSmoothingQuality = 'high';
  }
  octx.drawImage(work, minX, minY, bw, bh, dx, dy, dw, dh);
  return out;
}

async function run() {
  const imgs = {};
  for (const k of Object.keys(INPUTS)) imgs[k] = await loadInput(k);

  const STATES = ['excellent', 'normal', 'stress', 'overload'];
  const wf = {};
  const app = {};
  const previewCanvases = [];

  // Helper for 2x2 grid: TL=excellent, TR=normal, BL=stress, BR=overload
  const grid2x2 = (key, mode, opts = {}) => {
    const img = imgs[key];
    const hw = Math.floor(img.width / 2);
    const hh = Math.floor(img.height / 2);
    const coords = [[0, 0], [hw, 0], [0, hh], [hw, hh]];
    const row = [];
    for (let i = 0; i < 4; i++) {
      const [sx, sy] = coords[i];
      const cWf = slicePanel(img, sx, sy, hw, hh, mode, 120, opts);
      const cApp = slicePanel(img, sx, sy, hw, hh, mode, 256, opts);
      wf[key + '_' + STATES[i] + '.png'] = cWf.toDataURL('image/png').split(',')[1];
      app[key + '_' + STATES[i] + '.png'] = cApp.toDataURL('image/png').split(',')[1];
      row.push(cApp);
    }
    previewCanvases.push({ title: key, items: row });
  };

  grid2x2('cocoa', 'black');
  grid2x2('dave', 'offwhite', { pixelArt: true });
  grid2x2('hangyodon', 'white');

  // Puppy 1x4 horizontal strip
  {
    const img = imgs.puppy;
    const pw = Math.floor(img.width / 4);
    const ph = img.height;
    const row = [];
    for (let i = 0; i < 4; i++) {
      const opts = i === 3 ? { closeLeftArc: true } : {};
      const cWf = slicePanel(img, i * pw, 0, pw, ph, 'white', 120, opts);
      const cApp = slicePanel(img, i * pw, 0, pw, ph, 'white', 256, opts);
      wf['puppy_' + STATES[i] + '.png'] = cWf.toDataURL('image/png').split(',')[1];
      app['puppy_' + STATES[i] + '.png'] = cApp.toDataURL('image/png').split(',')[1];
      row.push(cApp);
    }
    previewCanvases.push({ title: 'puppy', items: row });
  }

  // Render dark-bg QA contact sheet to inspect cutouts cleanly
  const sheet = document.createElement('canvas');
  sheet.width = 720; sheet.height = 760;
  const sctx = sheet.getContext('2d');
  sctx.fillStyle = '#12141C'; sctx.fillRect(0, 0, 720, 760);
  sctx.fillStyle = '#FFFFFF'; sctx.font = 'bold 16px "Microsoft YaHei", sans-serif';
  sctx.fillText('用户上传 4 套四状态素材抠图质检图（左→右：优秀 / 正常 / 注意压力 / 过载）', 24, 30);

  for (let r = 0; r < previewCanvases.length; r++) {
    const y = 56 + r * 174;
    sctx.fillStyle = '#98A2B3'; sctx.font = 'bold 13px sans-serif';
    sctx.fillText(previewCanvases[r].title.toUpperCase(), 24, y + 14);
    for (let c = 0; c < 4; c++) {
      const x = 24 + c * 170;
      sctx.fillStyle = '#1D2130';
      sctx.fillRect(x, y + 22, 148, 140);
      sctx.drawImage(previewCanvases[r].items[c], x + 10, y + 28, 128, 128);
    }
  }

  await fetch('/__save', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ wf, app, sheet: sheet.toDataURL('image/png').split(',')[1] }),
  });
}

run().catch((e) => fetch('/__err', { method: 'POST', body: String(e && e.stack || e) }));
</script>
</body></html>`

const tmpProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'edge-slice-user-'))
let edgeChild = null

const donePromise = new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error('Timed out slicing user sprites')), 35000)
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
  const payload = await donePromise
  fs.mkdirSync(wfSpritesDir, { recursive: true })
  fs.mkdirSync(appSpritesDir, { recursive: true })
  fs.mkdirSync(docsDir, { recursive: true })
  let count = 0
  for (const [name, b64] of Object.entries(payload.wf)) {
    fs.writeFileSync(path.join(wfSpritesDir, name), Buffer.from(b64, 'base64'))
    count++
  }
  for (const [name, b64] of Object.entries(payload.app)) {
    fs.writeFileSync(path.join(appSpritesDir, name), Buffer.from(b64, 'base64'))
  }
  const sheetPath = path.join(docsDir, 'user_sprites_qa_sheet.png')
  fs.writeFileSync(sheetPath, Buffer.from(payload.sheet, 'base64'))
  console.log('Sliced', count, 'watchface +', count, 'HD app user sprites. QA sheet:', sheetPath)
} finally {
  if (edgeChild && !edgeChild.killed) { try { edgeChild.kill('SIGKILL') } catch (_) {} }
  setTimeout(() => { try { fs.rmSync(tmpProfile, { recursive: true, force: true }) } catch (_) {} }, 500)
}
