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
const kikyoSrcPath = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\2abac50e-1f80-48e2-b340-3ae55f9f5231\\kikyo_3states_1796527009052.jpg'
const kikyoB64 = fs.readFileSync(kikyoSrcPath).toString('base64')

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

function loadB64(b64, mime) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => rej(new Error('Image decode failed'));
    img.src = 'data:' + mime + ';base64,' + b64;
  });
}

// Extract one panel from the 3-panel lime-green Kikyo sprite sheet with clean flood-fill chroma removal + iridescent Grow halo
function extractKikyoPanel(img, panelIdx, outSize) {
  const pw = Math.floor(img.width / 3);
  const ph = img.height;
  const sx = panelIdx * pw;

  const work = document.createElement('canvas');
  work.width = pw; work.height = ph;
  const wctx = work.getContext('2d', { willReadFrequently: true });
  wctx.drawImage(img, sx, 0, pw, ph, 0, 0, pw, ph);
  const id = wctx.getImageData(0, 0, pw, ph);
  const d = id.data;

  const isGreen = (r, g, b) => (g > 115 && g - Math.max(r, b) > 38);
  const visited = new Uint8Array(pw * ph);
  const queue = new Int32Array(pw * ph);
  let head = 0, tail = 0;

  const push = (x, y) => {
    const idx = y * pw + x;
    if (visited[idx]) return;
    const o = idx * 4;
    if (isGreen(d[o], d[o + 1], d[o + 2])) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < pw; x++) { push(x, 0); push(x, ph - 1); }
  for (let y = 0; y < ph; y++) { push(0, y); push(pw - 1, y); }

  while (head < tail) {
    const cur = queue[head++];
    const cx = cur % pw, cy = (cur / pw) | 0;
    const o = cur * 4;
    d[o + 3] = 0;
    if (cx > 0) push(cx - 1, cy);
    if (cx + 1 < pw) push(cx + 1, cy);
    if (cy > 0) push(cx, cy - 1);
    if (cy + 1 < ph) push(cx, cy + 1);
  }

  // Soft despill on boundary pixels touching transparent green
  for (let y = 1; y < ph - 1; y++) {
    for (let x = 1; x < pw - 1; x++) {
      const idx = y * pw + x;
      const o = idx * 4;
      if (d[o + 3] === 0) continue;
      let adjTrans = 0;
      if (d[(idx - 1) * 4 + 3] === 0) adjTrans++;
      if (d[(idx + 1) * 4 + 3] === 0) adjTrans++;
      if (d[(idx - pw) * 4 + 3] === 0) adjTrans++;
      if (d[(idx + pw) * 4 + 3] === 0) adjTrans++;
      if (adjTrans > 0) {
        const r = d[o], g = d[o + 1], b = d[o + 2];
        if (g > Math.max(r, b) + 12) {
          d[o + 1] = Math.max(r, b);
          if (g - Math.max(r, b) > 26) d[o + 3] = Math.round(d[o + 3] * 0.45);
        }
      }
    }
  }
  wctx.putImageData(id, 0, 0);

  // Compute tight bounding box
  let minX = pw, minY = ph, maxX = 0, maxY = 0;
  for (let y = 0; y < ph; y++) {
    for (let x = 0; x < pw; x++) {
      if (d[(y * pw + x) * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  const bw = Math.max(1, maxX - minX + 1);
  const bh = Math.max(1, maxY - minY + 1);

  // Render onto outSize square with authentic Grow pastel iridescent sticker glow border
  const out = document.createElement('canvas');
  out.width = outSize; out.height = outSize;
  const octx = out.getContext('2d');
  const pad = Math.round(outSize * 0.08);
  const avail = outSize - pad * 2;
  const scale = Math.min(avail / bw, avail / bh);
  const dw = bw * scale, dh = bh * scale;
  const dx = (outSize - dw) / 2, dy = (outSize - dh) / 2 + outSize * 0.02;

  // Build rainbow-tinted dilated silhouette halo (just like Grow Q版桔梗 sticker!)
  const sil = document.createElement('canvas');
  sil.width = outSize; sil.height = outSize;
  const sctx = sil.getContext('2d');
  const rOff = Math.max(1.8, outSize * 0.015);
  for (let a = 0; a < 12; a++) {
    const ang = (a / 12) * Math.PI * 2;
    sctx.drawImage(work, minX, minY, bw, bh, dx + Math.cos(ang) * rOff, dy + Math.sin(ang) * rOff, dw, dh);
  }
  sctx.globalCompositeOperation = 'source-in';
  const rg = sctx.createLinearGradient(0, 0, outSize, outSize);
  rg.addColorStop(0.0, '#72F1B8');
  rg.addColorStop(0.28, '#7BE0FF');
  rg.addColorStop(0.55, '#F6A6FF');
  rg.addColorStop(0.80, '#FF9AB8');
  rg.addColorStop(1.0, '#FFE47A');
  sctx.fillStyle = rg;
  sctx.fillRect(0, 0, outSize, outSize);

  octx.imageSmoothingEnabled = true;
  octx.imageSmoothingQuality = 'high';
  octx.drawImage(sil, 0, 0);
  octx.drawImage(work, minX, minY, bw, bh, dx, dy, dw, dh);
  return out.toDataURL('image/png').split(',')[1];
}

// High-craft 2x supersampled cartoon sticker renderer for all 4 InWave states (Minion + Brown Bear + Sally Duck)
function rrect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r); ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r); ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r); ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r); ctx.closePath();
}

function drawMinion(ctx, cx, cy, s, opts) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  const ink = '#1B1918';
  const lw = 3.2;

  // Legs & shoes / skates
  ctx.lineWidth = lw; ctx.strokeStyle = ink; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (opts.pose === 'jog') {
    // Dynamic jogging legs
    ctx.strokeStyle = ink; ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.moveTo(-8, 30); ctx.lineTo(-18, 44); ctx.lineTo(-10, 49); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, 30); ctx.lineTo(18, 41); ctx.lineTo(25, 37); ctx.stroke();
    // Red shoes
    ctx.fillStyle = '#E63946'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.ellipse(-10, 50, 7, 4.2, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(26, 38, 7, 4.2, 0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (opts.pose === 'skate') {
    // Roller skate legs
    ctx.fillStyle = '#E63946'; ctx.lineWidth = 2.8;
    rrect(ctx, -14, 28, 10, 14, 4); ctx.fill(); ctx.stroke();
    rrect(ctx, 4, 28, 10, 14, 4); ctx.fill(); ctx.stroke();
    // White skates + wheels
    ctx.fillStyle = '#FFFFFF';
    rrect(ctx, -17, 40, 15, 8, 3); ctx.fill(); ctx.stroke();
    rrect(ctx, 3, 40, 15, 8, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FF595E';
    for (const wx of [-13, -6, 7, 14]) { ctx.beginPath(); ctx.arc(wx, 50, 2.7, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  } else {
    // Standing boots
    ctx.fillStyle = '#2B59C3'; ctx.lineWidth = 2.8;
    rrect(ctx, -14, 28, 10, 14, 3); ctx.fill(); ctx.stroke();
    rrect(ctx, 4, 28, 10, 14, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2C2A29';
    ctx.beginPath(); ctx.ellipse(-10, 44, 8, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(10, 44, 8, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  // Arms behind/around
  ctx.lineWidth = 3.0; ctx.strokeStyle = ink;
  if (opts.pose === 'jog') {
    ctx.fillStyle = '#E63946';
    ctx.beginPath(); ctx.moveTo(-22, 6); ctx.quadraticCurveTo(-36, 12, -30, 24); ctx.lineWidth = 7; ctx.strokeStyle = '#E63946'; ctx.stroke();
    ctx.lineWidth = 2.8; ctx.strokeStyle = ink; ctx.beginPath(); ctx.arc(-30, 24, 5, 0, Math.PI * 2); ctx.fillStyle = '#FFD93B'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(22, 4); ctx.quadraticCurveTo(36, -2, 34, -14); ctx.lineWidth = 7; ctx.strokeStyle = '#E63946'; ctx.stroke();
    ctx.lineWidth = 2.8; ctx.strokeStyle = ink; ctx.beginPath(); ctx.arc(34, -14, 5, 0, Math.PI * 2); ctx.fillStyle = '#FFD93B'; ctx.fill(); ctx.stroke();
  } else if (opts.pose === 'skate') {
    ctx.beginPath(); ctx.moveTo(21, 6); ctx.quadraticCurveTo(35, -4, 38, -16); ctx.lineWidth = 7; ctx.strokeStyle = '#E63946'; ctx.stroke();
    ctx.lineWidth = 2.8; ctx.strokeStyle = ink; ctx.beginPath(); ctx.arc(38, -16, 5, 0, Math.PI * 2); ctx.fillStyle = '#2C2A29'; ctx.fill(); ctx.stroke();
  } else if (opts.pose === 'boombox') {
    ctx.beginPath(); ctx.moveTo(-22, 10); ctx.lineTo(-32, 22); ctx.lineWidth = 6.5; ctx.strokeStyle = '#FFD93B'; ctx.stroke();
    ctx.lineWidth = 2.6; ctx.strokeStyle = ink; ctx.beginPath(); ctx.arc(-32, 22, 4.8, 0, Math.PI * 2); ctx.fillStyle = '#2C2A29'; ctx.fill(); ctx.stroke();
  }

  // Yellow capsule body
  const bg = ctx.createLinearGradient(-22, -38, 22, 32);
  bg.addColorStop(0, '#FFE75C'); bg.addColorStop(0.65, '#FFD426'); bg.addColorStop(1, '#F2B705');
  rrect(ctx, -23, -38, 46, 70, 23);
  ctx.fillStyle = bg; ctx.fill();
  ctx.lineWidth = lw; ctx.strokeStyle = ink; ctx.stroke();

  // Outfit: red tracksuit OR blue denim overalls
  if (opts.outfit === 'tracksuit') {
    ctx.save();
    rrect(ctx, -23, -38, 46, 70, 23); ctx.clip();
    ctx.fillStyle = '#E63946';
    ctx.fillRect(-25, 2, 50, 34);
    // White sporty stripes & collar
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-24, 2, 48, 3.5);
    ctx.fillRect(-2, 5, 4, 28);
    ctx.restore();
    rrect(ctx, -23, -38, 46, 70, 23); ctx.lineWidth = lw; ctx.strokeStyle = ink; ctx.stroke();
  } else {
    ctx.save();
    rrect(ctx, -23, -38, 46, 70, 23); ctx.clip();
    ctx.fillStyle = '#2E62C6';
    ctx.fillRect(-25, 8, 50, 28);
    rrect(ctx, -13, -1, 26, 18, 4); ctx.fill();
    // Straps
    ctx.strokeStyle = '#2E62C6'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-22, 3); ctx.lineTo(-10, 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(22, 3); ctx.lineTo(10, 7); ctx.stroke();
    // Pocket + buttons
    ctx.strokeStyle = ink; ctx.lineWidth = 2.2;
    rrect(ctx, -8, 12, 16, 11, 3); ctx.stroke();
    ctx.fillStyle = '#1B1918';
    ctx.beginPath(); ctx.arc(-10, 7, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(10, 7, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    rrect(ctx, -23, -38, 46, 70, 23); ctx.lineWidth = lw; ctx.strokeStyle = ink; ctx.stroke();
  }

  // Headband
  if (opts.headband) {
    ctx.save();
    rrect(ctx, -23, -38, 46, 70, 23); ctx.clip();
    ctx.fillStyle = opts.headband;
    ctx.fillRect(-25, -31, 50, 8);
    ctx.strokeStyle = ink; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-25, -31); ctx.lineTo(25, -31); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-25, -23); ctx.lineTo(25, -23); ctx.stroke();
    ctx.restore();
    rrect(ctx, -23, -38, 46, 70, 23); ctx.lineWidth = lw; ctx.strokeStyle = ink; ctx.stroke();
  }

  // Hair tuft
  ctx.strokeStyle = ink; ctx.lineWidth = 2.8;
  ctx.beginPath(); ctx.moveTo(-3, -38); ctx.quadraticCurveTo(-8, -46, -12, -43); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1, -38); ctx.quadraticCurveTo(3, -47, 8, -44); ctx.stroke();

  // Goggle strap
  ctx.fillStyle = '#2B2928';
  ctx.fillRect(-24, -19, 48, 7);

  // Twin goggles
  const gx = [-9.5, 9.5];
  for (const x of gx) {
    ctx.beginPath(); ctx.arc(x, -15, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#C6CED8'; ctx.fill(); ctx.lineWidth = 2.8; ctx.strokeStyle = ink; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, -15, 7.8, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.lineWidth = 2.0; ctx.stroke();

    if (opts.mood === 'worried') {
      // Droopy eyelids
      ctx.beginPath(); ctx.arc(x, -13.5, 3.2, 0, Math.PI * 2); ctx.fillStyle = '#4A2C1D'; ctx.fill();
      ctx.beginPath(); ctx.arc(x + 1, -14.5, 1.1, 0, Math.PI * 2); ctx.fillStyle = '#FFFFFF'; ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.arc(x, -15, 7.6, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = '#F2C12E'; ctx.fillRect(x - 10, -24, 20, 9.5);
      ctx.strokeStyle = ink; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(x - 9, -15); ctx.lineTo(x + 9, -15); ctx.stroke();
      ctx.restore();
    } else {
      ctx.beginPath(); ctx.arc(x + (opts.lookX || 0), -15, 3.6, 0, Math.PI * 2); ctx.fillStyle = '#4A2C1D'; ctx.fill();
      ctx.beginPath(); ctx.arc(x + (opts.lookX || 0) - 1.1, -16.4, 1.3, 0, Math.PI * 2); ctx.fillStyle = '#FFFFFF'; ctx.fill();
    }
  }

  // Mouth
  ctx.strokeStyle = ink; ctx.lineWidth = 2.6;
  if (opts.mood === 'cheer') {
    ctx.fillStyle = '#8A2430';
    ctx.beginPath(); ctx.ellipse(0, 0, 5.5, 7.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FF758F';
    ctx.beginPath(); ctx.ellipse(0, 3.5, 3.4, 2.2, 0, 0, Math.PI * 2); ctx.fill();
  } else if (opts.mood === 'smile') {
    ctx.beginPath(); ctx.arc(0, -3, 7.5, 0.22 * Math.PI, 0.78 * Math.PI); ctx.stroke();
  } else if (opts.mood === 'worried') {
    ctx.beginPath(); ctx.arc(0, 4, 5.5, 1.18 * Math.PI, 1.82 * Math.PI); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(0, -2, 6.5, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  }

  // Earphones for jogger
  if (opts.earphones) {
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-23, -15); ctx.quadraticCurveTo(-26, -3, -14, 6); ctx.stroke();
    ctx.beginPath(); ctx.arc(-23, -15, 3.2, 0, Math.PI * 2); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 1.6; ctx.stroke();
  }
  ctx.restore();
}

function drawBrownBear(ctx, cx, cy, s) {
  ctx.save();
  ctx.translate(cx, cy); ctx.scale(s, s);
  const ink = '#1B1918';
  // Skates & legs
  ctx.fillStyle = '#8C5332'; ctx.strokeStyle = ink; ctx.lineWidth = 3.0;
  rrect(ctx, -14, 26, 10, 14, 4); ctx.fill(); ctx.stroke();
  rrect(ctx, 4, 26, 10, 14, 4); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  rrect(ctx, -18, 38, 16, 8, 3); ctx.fill(); ctx.stroke();
  rrect(ctx, 3, 38, 16, 8, 3); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#38B000';
  for (const wx of [-14, -6, 7, 15]) { ctx.beginPath(); ctx.arc(wx, 48, 2.7, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }

  // Green shirt torso
  rrect(ctx, -20, 0, 40, 31, 13); ctx.fillStyle = '#2DC653'; ctx.fill(); ctx.stroke();
  // Left arm waving
  ctx.beginPath(); ctx.moveTo(-20, 8); ctx.quadraticCurveTo(-34, 2, -36, -12); ctx.lineWidth = 8.5; ctx.strokeStyle = '#2DC653'; ctx.lineCap = 'round'; ctx.stroke();
  ctx.lineWidth = 2.8; ctx.strokeStyle = ink; ctx.beginPath(); ctx.arc(-36, -12, 5.2, 0, Math.PI * 2); ctx.fillStyle = '#8C5332'; ctx.fill(); ctx.stroke();
  // Right arm hugging minion
  ctx.beginPath(); ctx.moveTo(20, 10); ctx.lineTo(31, 12); ctx.lineWidth = 8.5; ctx.strokeStyle = '#2DC653'; ctx.stroke();

  // Round ears
  ctx.fillStyle = '#8C5332'; ctx.lineWidth = 3.0; ctx.strokeStyle = ink;
  ctx.beginPath(); ctx.arc(-18, -32, 9.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(18, -32, 9.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#6B3B20';
  ctx.beginPath(); ctx.arc(-18, -32, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(18, -32, 4.5, 0, Math.PI * 2); ctx.fill();

  // Round brown head
  ctx.beginPath(); ctx.ellipse(0, -16, 25, 22, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#8C5332'; ctx.fill(); ctx.stroke();

  // Eyes + beige muzzle + classic Brown Bear expression
  ctx.fillStyle = ink;
  ctx.beginPath(); ctx.arc(-7.5, -19, 2.7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(7.5, -19, 2.7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#EBD2B4';
  ctx.beginPath(); ctx.ellipse(0, -11, 7.5, 5.8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = ink;
  ctx.beginPath(); ctx.ellipse(0, -13.5, 3.0, 2.2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 2.0; ctx.beginPath(); ctx.moveTo(0, -11.5); ctx.lineTo(0, -8.5); ctx.lineTo(-3, -6.5); ctx.moveTo(0, -8.5); ctx.lineTo(3, -6.5); ctx.stroke();
  ctx.restore();
}

function drawSallyDuck(ctx, cx, cy, s, sad) {
  ctx.save();
  ctx.translate(cx, cy); ctx.scale(s, s);
  const ink = '#1B1918';
  ctx.strokeStyle = ink; ctx.lineWidth = 3.0; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // Feet
  ctx.fillStyle = '#FF7B00';
  ctx.beginPath(); ctx.ellipse(-7, 22, 6, 3.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(7, 22, 6, 3.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // Round yellow body/head
  ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2);
  ctx.fillStyle = '#FFE03B'; ctx.fill(); ctx.stroke();
  // Pink bow on head
  ctx.fillStyle = '#FF5CA8';
  ctx.beginPath(); ctx.ellipse(-5, -20, 6.5, 4.2, -0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(5, -20, 6.5, 4.2, 0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -19.5, 3.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // Eyes + orange lips
  ctx.fillStyle = ink;
  if (sad) {
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-9, -4); ctx.lineTo(-4, -2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(9, -4); ctx.lineTo(4, -2); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(-7, -3, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(7, -3, 2.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#FF7B00';
  ctx.beginPath(); ctx.ellipse(0, 4, 8.2, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-6, 4); ctx.lineTo(6, 4); ctx.lineWidth = 1.8; ctx.stroke();
  ctx.restore();
}

function drawInWaveScene(state, outSize) {
  const hi = document.createElement('canvas');
  const S = 256;
  hi.width = S; hi.height = S;
  const ctx = hi.getContext('2d');

  if (state === 'excellent') {
    // Confetti burst
    const conf = [
      [34, 48, '#FF595E', 0.4], [218, 44, '#38BDF8', -0.5], [64, 24, '#FFD60A', 0.8],
      [188, 28, '#30D158', -0.3], [26, 118, '#FF9F0A', 0.2], [228, 110, '#C77DFF', -0.6],
      [126, 20, '#FF5CA8', 0.5], [202, 74, '#FFE03B', 0.9], [46, 84, '#64D2FF', -0.4],
    ];
    for (const [x, y, col, rot] of conf) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
      ctx.fillStyle = col; ctx.strokeStyle = '#1B1918'; ctx.lineWidth = 2.0;
      rrect(ctx, -7, -3.5, 14, 7, 2.5); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    drawBrownBear(ctx, 88, 134, 1.55);
    drawMinion(ctx, 162, 132, 1.52, { pose: 'skate', outfit: 'tracksuit', headband: '#E63946', mood: 'cheer' });
  } else if (state === 'normal') {
    // Motion speed lines behind jogging minion
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(28, 108); ctx.lineTo(58, 108); ctx.moveTo(20, 128); ctx.lineTo(52, 128); ctx.moveTo(34, 148); ctx.lineTo(62, 148); ctx.stroke();
    drawMinion(ctx, 136, 132, 1.82, { pose: 'jog', outfit: 'tracksuit', headband: '#E63946', mood: 'smile', earphones: true, lookX: 1.5 });
  } else if (state === 'stress') {
    // Sally Duck + Minion holding retro boombox + music notes
    drawSallyDuck(ctx, 74, 174, 1.28, false);
    drawMinion(ctx, 152, 142, 1.62, { pose: 'boombox', outfit: 'overalls', headband: '#9B5DE5', mood: 'smile', lookX: -1 });
    // Boombox on right shoulder
    ctx.save(); ctx.translate(184, 78); ctx.rotate(-0.18);
    ctx.fillStyle = '#D8E0EA'; ctx.strokeStyle = '#1B1918'; ctx.lineWidth = 3.8;
    rrect(ctx, -38, -22, 76, 44, 8); ctx.fill(); ctx.stroke();
    // Handle
    ctx.beginPath(); ctx.moveTo(-22, -22); ctx.lineTo(-22, -33); ctx.lineTo(22, -33); ctx.lineTo(22, -22); ctx.stroke();
    // Speakers & cassette deck
    ctx.fillStyle = '#333842';
    ctx.beginPath(); ctx.arc(-20, 2, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(20, 2, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5AC8FA'; rrect(ctx, -8, -8, 16, 14, 3); ctx.fill(); ctx.stroke();
    ctx.restore();
    // Floating music notes
    ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#1B1918'; ctx.lineWidth = 2.6;
    const drawNote = (nx, ny) => {
      ctx.beginPath(); ctx.ellipse(nx, ny, 6.5, 4.8, -0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(nx + 5, ny); ctx.lineTo(nx + 5, ny - 20); ctx.lineTo(nx + 15, ny - 16); ctx.stroke();
    };
    drawNote(72, 92); drawNote(112, 62);
  } else {
    // Overload: worried minion hugging & comforting Sally Duck
    drawMinion(ctx, 110, 134, 1.72, { pose: 'stand', outfit: 'overalls', headband: null, mood: 'worried' });
    drawSallyDuck(ctx, 164, 152, 1.48, true);
    // Minion comforting arm wrapping gently around Sally's lower body (clear of Sally's face)
    ctx.strokeStyle = '#1B1918'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(132, 158); ctx.quadraticCurveTo(154, 172, 174, 166);
    ctx.lineWidth = 10; ctx.strokeStyle = '#FFD426'; ctx.lineCap = 'round'; ctx.stroke();
    ctx.lineWidth = 3.0; ctx.strokeStyle = '#1B1918'; ctx.stroke();
    // Sweat drop
    ctx.fillStyle = '#70D7FF';
    ctx.beginPath(); ctx.moveTo(64, 72); ctx.bezierCurveTo(72, 82, 72, 92, 64, 92); ctx.bezierCurveTo(56, 92, 56, 82, 64, 72); ctx.closePath(); ctx.fill(); ctx.stroke();
  }

  // Add crisp white sticker outline around the whole cartoon group
  const out = document.createElement('canvas');
  out.width = outSize; out.height = outSize;
  const octx = out.getContext('2d');
  const sil = document.createElement('canvas');
  sil.width = outSize; sil.height = outSize;
  const sctx = sil.getContext('2d');
  const rOff = Math.max(1.6, outSize * 0.014);
  for (let a = 0; a < 10; a++) {
    const ang = (a / 10) * Math.PI * 2;
    sctx.drawImage(hi, Math.cos(ang) * rOff, Math.sin(ang) * rOff, outSize, outSize);
  }
  sctx.globalCompositeOperation = 'source-in';
  sctx.fillStyle = 'rgba(255,255,255,0.92)';
  sctx.fillRect(0, 0, outSize, outSize);
  octx.imageSmoothingEnabled = true;
  octx.imageSmoothingQuality = 'high';
  octx.drawImage(sil, 0, 0);
  octx.drawImage(hi, 0, 0, outSize, outSize);
  return out.toDataURL('image/png').split(',')[1];
}

async function run() {
  const kikyoImg = await loadB64('${kikyoB64}', 'image/jpeg');
  const payload = {
    wf: {
      'kikyo_stress.png': extractKikyoPanel(kikyoImg, 0, 148),
      'kikyo_normal.png': extractKikyoPanel(kikyoImg, 1, 148),
      'kikyo_energetic.png': extractKikyoPanel(kikyoImg, 2, 148),
      'inwave_excellent.png': drawInWaveScene('excellent', 128),
      'inwave_normal.png': drawInWaveScene('normal', 128),
      'inwave_stress.png': drawInWaveScene('stress', 128),
      'inwave_overload.png': drawInWaveScene('overload', 128),
    },
    app: {
      'kikyo_stress.png': extractKikyoPanel(kikyoImg, 0, 256),
      'kikyo_normal.png': extractKikyoPanel(kikyoImg, 1, 256),
      'kikyo_energetic.png': extractKikyoPanel(kikyoImg, 2, 256),
      'inwave_excellent.png': drawInWaveScene('excellent', 256),
      'inwave_normal.png': drawInWaveScene('normal', 256),
      'inwave_stress.png': drawInWaveScene('stress', 256),
      'inwave_overload.png': drawInWaveScene('overload', 256),
    },
  };
  await fetch('/__save', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

run().catch((e) => fetch('/__err', { method: 'POST', body: String(e && e.stack || e) }));
</script>
</body></html>`

const tmpProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'edge-pp-sprites-'))
let edgeChild = null

const donePromise = new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error('Timed out building PulsePet sprites')), 30000)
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
  for (const [name, b64] of Object.entries(payload.wf)) {
    fs.writeFileSync(path.join(wfSpritesDir, name), Buffer.from(b64, 'base64'))
  }
  for (const [name, b64] of Object.entries(payload.app)) {
    fs.writeFileSync(path.join(appSpritesDir, name), Buffer.from(b64, 'base64'))
  }
  console.log('Generated 7 watchface sprites + 7 HD app sprites cleanly.')
} finally {
  if (edgeChild && !edgeChild.killed) { try { edgeChild.kill('SIGKILL') } catch (_) {} }
  setTimeout(() => { try { fs.rmSync(tmpProfile, { recursive: true, force: true }) } catch (_) {} }, 500)
}
