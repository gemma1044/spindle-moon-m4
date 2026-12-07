//  PBR ： CanvasTexture （ sRGB /  / ）
// ：，（vertexColors），
import * as THREE from 'three';
import { mulberry32, clamp, lerp } from '../core/util.js';

// ---------------------------------------------------------------- 
function noise(size, cells, rng) {
  const lat = new Float32Array(cells * cells);
  for (let i = 0; i < lat.length; i++) lat[i] = rng();
  const out = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const fy = (y / size) * cells; const y0 = Math.floor(fy); const ty = fy - y0; const sy = ty * ty * (3 - 2 * ty); const y1 = (y0 + 1) % cells;
    for (let x = 0; x < size; x++) {
      const fx = (x / size) * cells; const x0 = Math.floor(fx); const tx = fx - x0; const sx = tx * tx * (3 - 2 * tx); const x1 = (x0 + 1) % cells;
      const a = lat[y0 * cells + x0], b = lat[y0 * cells + x1], c = lat[y1 * cells + x0], d = lat[y1 * cells + x1];
      out[y * size + x] = lerp(lerp(a, b, sx), lerp(c, d, sx), sy);
    }
  }
  return out;
}
function fbm(size, cells, oct, rng, gain = 0.5) {
  const out = new Float32Array(size * size); let amp = 1, tot = 0;
  for (let o = 0; o < oct; o++) {
    const c = Math.min(size / 2, cells << o); const n = noise(size, c, rng);
    for (let i = 0; i < out.length; i++) out[i] += n[i] * amp;
    tot += amp; amp *= gain;
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot;
  return out;
}
//  Voronoi： {f1, f2, id}
function voronoi(size, cells, rng) {
  const px = new Float32Array(cells * cells), py = new Float32Array(cells * cells), pid = new Float32Array(cells * cells);
  for (let i = 0; i < px.length; i++) { px[i] = rng(); py[i] = rng(); pid[i] = rng(); }
  const f1 = new Float32Array(size * size), f2 = new Float32Array(size * size), id = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const fx = (x / size) * cells, fy = (y / size) * cells; const cx = Math.floor(fx), cy = Math.floor(fy);
    let d1 = 9, d2 = 9, bid = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const gx = cx + i, gy = cy + j; const k = ((gy + cells) % cells) * cells + ((gx + cells) % cells);
      const dx = gx + px[k] - fx, dy = gy + py[k] - fy; const d = dx * dx + dy * dy;
      if (d < d1) { d2 = d1; d1 = d; bid = pid[k]; } else if (d < d2) d2 = d;
    }
    const o = y * size + x; f1[o] = Math.sqrt(d1); f2[o] = Math.sqrt(d2); id[o] = bid;
  }
  return { f1, f2, id };
}
// ：draw(ctx)  9 （9 ）
function wrapDraw(size, draw) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
    ctx.save(); ctx.translate(ox * size, oy * size); ctx.beginPath(); ctx.rect(0, 0, size, size); ctx.clip(); draw(ctx); ctx.restore();
  }
  return cv;
}
function redField(cv) {
  const size = cv.width; const d = cv.getContext('2d').getImageData(0, 0, size, size).data; const out = new Float32Array(size * size);
  for (let i = 0; i < out.length; i++) out[i] = d[i * 4] / 255;
  return out;
}

// ---------------------------------------------------------------- 
function canvasOf(size) { const cv = document.createElement('canvas'); cv.width = cv.height = size; return cv; }

function colorTex(size, fn) {
  const cv = canvasOf(size); const ctx = cv.getContext('2d'); const img = ctx.createImageData(size, size); const d = img.data;
  const px = [0, 0, 0, 255];
  for (let i = 0; i < size * size; i++) { fn(i, px); d[i * 4] = clamp(px[0], 0, 255); d[i * 4 + 1] = clamp(px[1], 0, 255); d[i * 4 + 2] = clamp(px[2], 0, 255); d[i * 4 + 3] = px[3]; }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function dataTex(size, fn) {
  const cv = canvasOf(size); const ctx = cv.getContext('2d'); const img = ctx.createImageData(size, size); const d = img.data;
  const px = [255, 255, 255, 255];
  for (let i = 0; i < size * size; i++) { fn(i, px); d[i * 4] = px[0]; d[i * 4 + 1] = px[1]; d[i * 4 + 2] = px[2]; d[i * 4 + 3] = 255; }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv); return t;
}
function normalTex(size, h, strength) {
  const cv = canvasOf(size); const ctx = cv.getContext('2d'); const img = ctx.createImageData(size, size); const d = img.data;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const xm = (x + size - 1) % size, xp = (x + 1) % size, ym = (y + size - 1) % size, yp = (y + 1) % size;
    const dx = (h[y * size + xp] - h[y * size + xm]) * strength, dy = (h[yp * size + x] - h[ym * size + x]) * strength;
    const inv = 1 / Math.hypot(dx, dy, 1); const o = (y * size + x) * 4;
    d[o] = (-dx * inv * 0.5 + 0.5) * 255; d[o + 1] = (dy * inv * 0.5 + 0.5) * 255; d[o + 2] = (inv * 0.5 + 0.5) * 255; d[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv); return t;
}

function finish(set, tile, aniso) {
  for (const k of ['map', 'rough', 'normal']) { const t = set[k]; if (!t) continue; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; t.needsUpdate = true; }
  set.tile = tile;
  return set;
}

// ---------------------------------------------------------------- 
const S = 512;

function texFelt(rng, aniso) {
  const base = fbm(S, 24, 4, rng), fine = fbm(S, 96, 2, rng);
  // ：
  const fib = wrapDraw(S, (c) => {
    const r = mulberry32(77);
    for (let i = 0; i < 2600; i++) {
      const x = r() * S, y = r() * S, a = r() * Math.PI * 2, l = 3 + r() * 9; const v = 150 + r() * 105;
      c.strokeStyle = `rgba(${v},${v},${v},${0.10 + r() * 0.22})`; c.lineWidth = 0.6 + r() * 0.9;
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + (r() - 0.5) * 4, y + Math.sin(a) * l * 0.5 + (r() - 0.5) * 4, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
    }
  });
  const ff = redField(fib);
  // 
  const pills = wrapDraw(S, (c) => {
    const r = mulberry32(91);
    for (let i = 0; i < 90; i++) { const x = r() * S, y = r() * S, rad = 1.5 + r() * 2.5; const g = c.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, rad, 0, 7); c.fill(); }
  });
  const pf = redField(pills);
  const h = new Float32Array(S * S);
  for (let i = 0; i < h.length; i++) h[i] = fine[i] * 0.5 + ff[i] * 0.35 + pf[i] * 0.5 + base[i] * 0.2;
  return finish({
    map: colorTex(S, (i, p) => { const v = 196 + base[i] * 34 + ff[i] * 36 + pf[i] * 26 - 14; p[0] = v; p[1] = v * 0.985; p[2] = v * 0.955; }),
    rough: dataTex(S, (i, p) => { const v = clamp(0.86 + fine[i] * 0.14 - pf[i] * 0.05, 0, 1) * 255; p[0] = 255; p[1] = v; p[2] = 0; }),
    normal: normalTex(S, h, 5.5),
  }, 0.55, aniso);
}

function texTin(rng, aniso) {
  const v = voronoi(S, 9, rng); const blot = fbm(S, 6, 4, rng); const fine = fbm(S, 80, 2, rng);
  const scr = wrapDraw(S, (c) => {
    const r = mulberry32(13);
    for (let i = 0; i < 260; i++) { const x = r() * S, y = r() * S, a = (r() - 0.5) * 0.7 + (r() < 0.8 ? 0 : 1.57), l = 12 + r() * 90; c.strokeStyle = `rgba(255,255,255,${0.12 + r() * 0.3})`; c.lineWidth = 0.5 + r() * 0.8; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
  });
  const sf = redField(scr);
  // （）
  const dent = wrapDraw(S, (c) => { const r = mulberry32(5); for (let i = 0; i < 46; i++) { const x = r() * S, y = r() * S, rad = 6 + r() * 16; const g = c.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, 'rgba(0,0,0,0.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, rad, 0, 7); c.fill(); } });
  const df = redField(dent);
  const h = new Float32Array(S * S);
  for (let i = 0; i < h.length; i++) { const edge = clamp((v.f2[i] - v.f1[i]) * 9, 0, 1); h[i] = v.id[i] * 0.18 + edge * 0.1 - sf[i] * 0.35 - df[i] * 0.55 + fine[i] * 0.06; }
  return finish({
    map: colorTex(S, (i, p) => { const sp = 0.80 + v.id[i] * 0.2; const ox = blot[i] > 0.62 ? (blot[i] - 0.62) * 1.6 : 0; const k = (sp * (0.94 + fine[i] * 0.1) + sf[i] * 0.12 - df[i] * 0.14) * 232; p[0] = k * (1 - ox * 0.25); p[1] = k * (1 - ox * 0.38); p[2] = k * (1 - ox * 0.6); }),
    rough: dataTex(S, (i, p) => { const r = clamp(0.30 + v.id[i] * 0.16 + blot[i] * 0.16 + ox(blot[i]) * 0.3 + sf[i] * 0.12 - df[i] * 0.05, 0.18, 0.95); p[0] = 255; p[1] = r * 255; p[2] = 255 * (1 - ox(blot[i]) * 0.55); }),
    normal: normalTex(S, h, 3.2),
  }, 0.9, aniso);
}
function ox(b) { return b > 0.62 ? (b - 0.62) * 1.6 : 0; }

function texBrass(rng, aniso) {
  const N = 256; const brush = noise(N, 4, rng); const fine = fbm(N, 64, 2, rng); const pat = fbm(N, 5, 4, rng);
  // ： U 
  const br = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let s = 0; for (let k = 0; k < 24; k++) s += brush[((y + (k % 3)) % N) * N + ((x * 3 + k * 7) % N)]; br[y * N + x] = s / 24; }
  const h = new Float32Array(N * N); for (let i = 0; i < h.length; i++) h[i] = br[i] * 0.5 + fine[i] * 0.2 - (pat[i] > 0.66 ? (pat[i] - 0.66) * 1.2 : 0);
  return finish({
    map: colorTex(N, (i, p) => { const pt = pat[i] > 0.66 ? (pat[i] - 0.66) * 2.4 : 0; const k = 0.86 + br[i] * 0.22 + fine[i] * 0.06; p[0] = 236 * k * (1 - pt * 0.45); p[1] = 196 * k * (1 - pt * 0.3); p[2] = 118 * k * (1 - pt * 0.25); }),
    rough: dataTex(N, (i, p) => { const pt = pat[i] > 0.66 ? (pat[i] - 0.66) * 2.4 : 0; p[0] = 255; p[1] = clamp(0.22 + br[i] * 0.2 + pt * 0.45, 0.12, 0.9) * 255; p[2] = 255 * (1 - pt * 0.5); }),
    normal: normalTex(N, h, 2.2),
  }, 0.45, aniso);
}

function texWood(rng, aniso) {
  const N = 512; const a = fbm(N, 3, 3, rng), b = fbm(N, 6, 3, rng), fine = fbm(N, 96, 2, rng);
  const rings = new Float32Array(N * N); const pores = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x; const w = (y / N) * 9 + a[i] * 2.6 + b[i] * 0.8; const fr = w - Math.floor(w);
    rings[i] = Math.pow(Math.abs(Math.sin(fr * Math.PI)), 0.55);
    pores[i] = fine[(y * N + ((x * 5) % N))] * 0.5 + fine[((y * 3) % N) * N + x] * 0.5;
  }
  const h = new Float32Array(N * N); for (let i = 0; i < h.length; i++) h[i] = rings[i] * 0.6 + pores[i] * 0.25;
  return finish({
    map: colorTex(N, (i, p) => { const k = 0.62 + rings[i] * 0.34 + pores[i] * 0.12 + (b[i] - 0.5) * 0.25; p[0] = 214 * k; p[1] = 166 * k; p[2] = 112 * k; }),
    rough: dataTex(N, (i, p) => { p[0] = 255; p[1] = clamp(0.58 + (1 - rings[i]) * 0.22 + pores[i] * 0.12, 0, 1) * 255; p[2] = 0; }),
    normal: normalTex(N, h, 3.0),
  }, 1.1, aniso);
}

function texPaper(rng, aniso) {
  const N = 512; const base = fbm(N, 8, 5, rng), fine = fbm(N, 128, 2, rng);
  const fib = wrapDraw(N, (c) => { const r = mulberry32(31); for (let i = 0; i < 1500; i++) { const x = r() * N, y = r() * N, a = r() * 6.28, l = 4 + r() * 16; const v = r() < 0.5 ? 255 : 90; c.strokeStyle = `rgba(${v},${v},${v},${0.08 + r() * 0.16})`; c.lineWidth = 0.5 + r() * 0.7; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); } });
  const ff = redField(fib);
  const flake = wrapDraw(N, (c) => { const r = mulberry32(57); for (let i = 0; i < 240; i++) { c.fillStyle = `rgba(60,50,40,${0.1 + r() * 0.25})`; c.fillRect(r() * N, r() * N, 1 + r() * 2.2, 1 + r() * 1.6); } });
  const fl = redField(flake);
  const h = new Float32Array(N * N); for (let i = 0; i < h.length; i++) h[i] = base[i] * 0.5 + fine[i] * 0.3 + ff[i] * 0.2;
  return finish({
    map: colorTex(N, (i, p) => { const k = 0.80 + base[i] * 0.24 + ff[i] * 0.12 - fl[i] * 0.2 + fine[i] * 0.05; p[0] = 226 * k; p[1] = 214 * k; p[2] = 190 * k; }),
    rough: dataTex(N, (i, p) => { p[0] = 255; p[1] = clamp(0.84 + fine[i] * 0.14, 0, 1) * 255; p[2] = 0; }),
    normal: normalTex(N, h, 3.6),
  }, 0.8, aniso);
}

// ：（ U ）
function texCorrugated(aniso) {
  const N = 128; const h = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const w = 0.5 + 0.5 * Math.sin((x / N) * Math.PI * 2 * 8); h[y * N + x] = w; }
  return finish({
    map: colorTex(N, (i, p) => { const k = 0.55 + h[i] * 0.5; p[0] = 205 * k; p[1] = 178 * k; p[2] = 138 * k; }),
    rough: dataTex(N, (i, p) => { p[0] = 255; p[1] = 235; p[2] = 0; }),
    normal: normalTex(N, h, 5),
  }, 0.12, aniso);
}

function texRubber(rng, aniso) {
  const N = 256; const fine = fbm(N, 64, 3, rng), blot = fbm(N, 5, 3, rng);
  const h = new Float32Array(N * N); for (let i = 0; i < h.length; i++) h[i] = fine[i] * 0.8 + blot[i] * 0.2;
  return finish({
    map: colorTex(N, (i, p) => { const k = 0.72 + fine[i] * 0.24 + (blot[i] - 0.5) * 0.22; const v = 150 * k; p[0] = v; p[1] = v; p[2] = v * 1.02; }),
    rough: dataTex(N, (i, p) => { p[0] = 255; p[1] = clamp(0.72 + fine[i] * 0.2 + (blot[i] - 0.5) * 0.2, 0, 1) * 255; p[2] = 0; }),
    normal: normalTex(N, h, 2.4),
  }, 0.3, aniso);
}

function texWax(rng, aniso) {
  const N = 256; const blot = fbm(N, 4, 4, rng), fine = fbm(N, 40, 2, rng);
  const drip = wrapDraw(N, (c) => { const r = mulberry32(8); for (let i = 0; i < 26; i++) { const x = r() * N, y = r() * N, l = 20 + r() * 60; const g = c.createLinearGradient(0, y, 0, y + l); g.addColorStop(0, 'rgba(255,255,255,0.0)'); g.addColorStop(0.7, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.strokeStyle = g; c.lineWidth = 3 + r() * 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 6, y + l); c.stroke(); } });
  const dr = redField(drip);
  const h = new Float32Array(N * N); for (let i = 0; i < h.length; i++) h[i] = blot[i] * 0.5 + dr[i] * 0.7 + fine[i] * 0.1;
  return finish({
    map: colorTex(N, (i, p) => { const k = 0.84 + blot[i] * 0.16 + dr[i] * 0.08; p[0] = 246 * k; p[1] = 232 * k; p[2] = 196 * k; }),
    rough: dataTex(N, (i, p) => { p[0] = 255; p[1] = clamp(0.32 + fine[i] * 0.2 + (blot[i] - 0.5) * 0.25, 0.15, 0.8) * 255; p[2] = 0; }),
    normal: normalTex(N, h, 2.6),
  }, 0.35, aniso);
}

// ： +  + 
function texRegolith(rng, aniso) {
  const N = 1024; const base = fbm(N, 6, 6, rng), fine = fbm(N, 128, 2, rng);
  const dim = wrapDraw(N, (c) => {
    const r = mulberry32(404);
    // ：，（）
    for (let i = 0; i < 300; i++) {
      const x = r() * N, y = r() * N, rad = 3 + Math.pow(r(), 3.4) * 24;
      const g = c.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, 'rgba(0,0,0,0.42)'); g.addColorStop(0.55, 'rgba(0,0,0,0.2)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.beginPath(); c.ellipse(x, y, rad, rad * (0.7 + r() * 0.3), r() * 3, 0, 7); c.fill();
    }
  });
  const df = redField(dim);
  const fib = wrapDraw(N, (c) => { const r = mulberry32(71); for (let i = 0; i < 2200; i++) { const x = r() * N, y = r() * N, a = r() * 6.28, l = 5 + r() * 22; c.strokeStyle = `rgba(${r() < 0.6 ? 255 : 70},${r() < 0.6 ? 255 : 70},${r() < 0.6 ? 255 : 70},${0.06 + r() * 0.14})`; c.lineWidth = 0.6 + r(); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); } });
  const ff = redField(fib);
  const h = new Float32Array(N * N); for (let i = 0; i < h.length; i++) h[i] = base[i] * 0.6 + fine[i] * 0.32 - df[i] * 0.4 + ff[i] * 0.16;
  return finish({
    map: colorTex(N, (i, p) => { const k = 0.72 + base[i] * 0.3 + ff[i] * 0.16 - df[i] * 0.22 + fine[i] * 0.08; p[0] = 222 * k; p[1] = 220 * k; p[2] = 214 * k; }),
    rough: dataTex(N, (i, p) => { p[0] = 255; p[1] = clamp(0.88 + fine[i] * 0.12 - df[i] * 0.1, 0, 1) * 255; p[2] = 0; }),
    normal: normalTex(N, h, 4.2),
  }, 5.0, aniso);
}

// ：
function texPaint(rng, aniso) {
  const N = 512; const chip = fbm(N, 7, 5, rng, 0.6), fine = fbm(N, 96, 2, rng), blot = fbm(N, 3, 3, rng);
  const scr = wrapDraw(N, (c) => { const r = mulberry32(23); for (let i = 0; i < 120; i++) { const x = r() * N, y = r() * N, a = r() * 6.28, l = 10 + r() * 60; c.strokeStyle = `rgba(0,0,0,${0.15 + r() * 0.3})`; c.lineWidth = 0.6 + r(); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); } });
  const sf = redField(scr);
  const isChip = (i) => (chip[i] > 0.60 || sf[i] > 0.35 ? 1 : 0);
  const h = new Float32Array(N * N); for (let i = 0; i < h.length; i++) h[i] = (1 - isChip(i)) * 0.6 + fine[i] * 0.08;
  return finish({
    map: colorTex(N, (i, p) => { const c = isChip(i); const k = c ? 0.42 + fine[i] * 0.2 : 0.84 + blot[i] * 0.16 + fine[i] * 0.04; p[0] = 240 * k; p[1] = 236 * k; p[2] = 226 * k; }),
    rough: dataTex(N, (i, p) => { const c = isChip(i); p[0] = 255; p[1] = (c ? 0.42 + fine[i] * 0.2 : 0.5 + blot[i] * 0.16) * 255; p[2] = c ? 235 : 0; }),
    normal: normalTex(N, h, 2.4),
  }, 0.9, aniso);
}

// 
function texThread(aniso) {
  const N = 128; const h = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const w = Math.abs(Math.sin((y / N) * Math.PI * 2 * 14 + Math.sin((x / N) * Math.PI * 2) * 0.8)); h[y * N + x] = w; }
  return finish({
    map: colorTex(N, (i, p) => { const k = 0.55 + h[i] * 0.5; p[0] = 250 * k; p[1] = 240 * k; p[2] = 222 * k; }),
    rough: dataTex(N, (i, p) => { p[0] = 255; p[1] = 215; p[2] = 0; }),
    normal: normalTex(N, h, 4),
  }, 0.09, aniso);
}

// ---------------------------------------------------------------- 
export function createMaterials(renderer) {
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const rng = mulberry32(20250228);
  const T = {
    felt: texFelt(rng, aniso), tin: texTin(rng, aniso), brass: texBrass(rng, aniso), wood: texWood(rng, aniso),
    paper: texPaper(rng, aniso), corr: texCorrugated(aniso), rubber: texRubber(rng, aniso), wax: texWax(rng, aniso),
    regolith: texRegolith(rng, aniso), paint: texPaint(rng, aniso), thread: texThread(aniso),
  };
  const std = (t, o = {}) => {
    const m = new THREE.MeshStandardMaterial({
      map: t.map, roughnessMap: t.rough, metalnessMap: t.rough, normalMap: t.normal,
      roughness: 1, metalness: 1, vertexColors: true, envMapIntensity: o.env ?? 0.55, ...o.p,
    });
    if (o.normalScale) m.normalScale.set(o.normalScale, o.normalScale);
    m.userData.tile = t.tile;
    return m;
  };
  const mats = {
    felt: std(T.felt, { normalScale: 1.0, env: 0.15 }),
    tin: std(T.tin, { normalScale: 0.8, env: 0.9 }),
    brass: std(T.brass, { normalScale: 0.7, env: 1.1 }),
    wood: std(T.wood, { normalScale: 0.9, env: 0.25 }),
    paper: std(T.paper, { normalScale: 0.9, env: 0.12 }),
    corr: std(T.corr, { normalScale: 1.0, env: 0.1 }),
    rubber: std(T.rubber, { normalScale: 0.8, env: 0.3 }),
    wax: std(T.wax, { normalScale: 0.8, env: 0.4, p: { emissive: new THREE.Color(0x2a1c0c), emissiveIntensity: 0.6 } }),
    regolith: std(T.regolith, { normalScale: 1.2, env: 0.08 }),
    paint: std(T.paint, { normalScale: 0.8, env: 0.6 }),
    thread: std(T.thread, { normalScale: 1.0, env: 0.2 }),
    // ：（）
    lampGlass: new THREE.MeshStandardMaterial({ color: 0xfff1cf, emissive: 0xffb65c, emissiveIntensity: 2.2, roughness: 0.25, metalness: 0, vertexColors: true }),
    lampGlassCold: new THREE.MeshStandardMaterial({ color: 0xe8f2ff, emissive: 0x9cc4ff, emissiveIntensity: 1.6, roughness: 0.25, metalness: 0, vertexColors: true }),
    lampOff: new THREE.MeshStandardMaterial({ color: 0x8a8372, emissive: 0x1a1206, emissiveIntensity: 0.3, roughness: 0.3, metalness: 0, vertexColors: true }),
    // （）
    glass: new THREE.MeshPhysicalMaterial({ color: 0xcfe4ee, roughness: 0.12, metalness: 0, transparent: true, opacity: 0.22, depthWrite: false, envMapIntensity: 1.2 }),
    // （）
    glow: new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, toneMapped: true }),
    // （）
    black: new THREE.MeshStandardMaterial({ color: 0x0b0a0c, roughness: 1, metalness: 0, vertexColors: true, envMapIntensity: 0.05 }),
  };
  for (const k of Object.keys(mats)) if (!mats[k].userData.tile) mats[k].userData.tile = 0.5;
  mats._tex = T;
  return mats;
}

// ----------------------------------------------------------------  /  / 
const FONT_HAND = '"Bradley Hand","Segoe Print","Chalkboard SE","Marker Felt","Comic Sans MS","Trebuchet MS",cursive';
export function setFont(hand) { return hand ? FONT_HAND : 'Georgia,"Times New Roman",serif'; }

// （，）
export function labelTexture(lines, o = {}) {
  const w = o.w || 512, h = o.h || 256;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d');
  if (o.bg) {
    c.fillStyle = o.bg; c.fillRect(0, 0, w, h);
    if (o.bgNoise !== false) { const r = mulberry32(lines.length * 97 + w); for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${r() < 0.5 ? 0 : 255},${r() < 0.5 ? 0 : 255},${r() < 0.5 ? 0 : 255},${r() * 0.07})`; c.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 2); } }
  }
  if (o.border) { c.strokeStyle = o.border; c.lineWidth = o.borderW || 6; if (o.stitch) c.setLineDash([14, 9]); c.strokeRect(10, 10, w - 20, h - 20); c.setLineDash([]); }
  c.textAlign = o.align || 'center'; c.textBaseline = 'middle';
  const arr = Array.isArray(lines) ? lines : [lines];
  const lh = (o.lh || h / (arr.length + 0.6));
  arr.forEach((ln, i) => {
    const t = typeof ln === 'string' ? { t: ln } : ln;
    let size = t.size || o.size || Math.floor(lh * 0.62);
    const font = (sz) => `${t.weight || o.weight || 'normal'} ${sz}px ${setFont(o.hand !== false)}`;
    c.font = font(size);
    const maxW = w - (o.pad ?? 44); const mw = c.measureText(t.t).width;
    if (mw > maxW) { size = Math.max(10, Math.floor(size * maxW / mw)); c.font = font(size); }
    c.fillStyle = t.color || o.color || '#f2ead8';
    const x = c.textAlign === 'center' ? w / 2 : c.textAlign === 'right' ? w - 24 : 24;
    c.save(); c.translate(x, lh * (i + 0.8)); if (o.rot) c.rotate(o.rot * (i % 2 ? 1 : -1)); c.globalAlpha = t.alpha ?? o.alpha ?? 0.92;
    if (o.chalk) { c.shadowColor = o.color || '#f2ead8'; c.shadowBlur = 3; }
    c.fillText(t.t, 0, 0); c.restore();
  });
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}

// （）
export function labelMaterial(lines, o = {}) {
  const tex = labelTexture(lines, o);
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: o.rough ?? 0.9, metalness: 0, transparent: !!o.transparent, alphaTest: o.transparent ? 0 : (o.alphaTest ?? 0), side: o.side ?? THREE.FrontSide, envMapIntensity: 0.15 });
  m.userData.tile = 0;
  return m;
}
