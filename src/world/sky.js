// ：（ + / +  + ）
//   + （）+ 
import * as THREE from 'three';
import { mulberry32 } from '../core/util.js';
import { LAYER } from '../config.js';

const TAU = Math.PI * 2;

// ： +X（） +Z  28°， 23°，
const EARTH_AZ = 28 * Math.PI / 180;
const EARTH_EL = 23 * Math.PI / 180;
const EARTH_DIST = 600;
const EARTH_R = 78;
export const SKY_FOG = 0x1b2548;

function starShape() {
  const s = new THREE.Shape(); const n = 4;
  for (let i = 0; i < n * 2; i++) { const r = i % 2 ? 0.32 : 1; const a = (i / (n * 2)) * Math.PI * 2; if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  s.closePath(); return new THREE.ShapeGeometry(s);
}

// ---------------------------------------------------------------- 
function skyTexture() {
  const W = 2048, H = 1024;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d');
  const rng = mulberry32(20250808);

  // ： → （）
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0.00, '#070b1c');
  g.addColorStop(0.14, '#0a1027');
  g.addColorStop(0.32, '#0e1630');
  g.addColorStop(0.44, '#18213f');
  g.addColorStop(0.495, '#222c4a');
  g.addColorStop(0.515, '#1c2440');
  g.addColorStop(0.58, '#11172a');
  g.addColorStop(1.00, '#080b16');
  c.fillStyle = g; c.fillRect(0, 0, W, H);

  // （，）
  const soft = (x, y, rx, ry, rot, col, a, mode) => {
    for (const ox of [-W, 0, W]) {
      const px = x + ox; if (px + rx < -20 || px - rx > W + 20) continue;
      c.save(); c.globalCompositeOperation = mode || 'source-over'; c.globalAlpha = a;
      c.translate(px, y); c.rotate(rot); c.scale(1, ry / rx);
      const rg = c.createRadialGradient(0, 0, 0, 0, 0, rx);
      rg.addColorStop(0, col); rg.addColorStop(0.55, col + '66'); rg.addColorStop(1, col + '00');
      c.fillStyle = rg; c.beginPath(); c.arc(0, 0, rx, 0, TAU); c.fill(); c.restore();
    }
  };

  // ：
  const base = ['#1b2a55', '#243a6e', '#1d3a52', '#2a2456', '#161f3d', '#2b3566'];
  for (let i = 0; i < 300; i++) {
    const x = rng() * W, y = Math.pow(rng(), 0.8) * H * 0.56, r = 70 + rng() * 210;
    soft(x, y, r, r * (0.35 + rng() * 0.5), rng() * 3, base[(rng() * base.length) | 0], 0.05 + rng() * 0.09);
  }
  // 
  for (let i = 0; i < 90; i++) {
    const x = rng() * W, y = H * (0.455 + rng() * 0.05), r = 90 + rng() * 190;
    soft(x, y, r, r * 0.3, 0, rng() < 0.5 ? '#3a4a7a' : '#4a4468', 0.06 + rng() * 0.07);
  }

  // ：（）
  const bandY = (u) => H * (0.31 + 0.09 * Math.cos((u - 0.42) * TAU));
  const neb = ['#2f6f7c', '#3d8a8c', '#5d4f93', '#7a5aa0', '#b08a4e', '#c9a25a'];
  for (let i = 0; i < 1100; i++) {
    const u = rng(); const sp = (rng() + rng() + rng() - 1.5) / 1.5;
    const x = u * W, y = bandY(u) + sp * H * 0.075;
    const r = 16 + rng() * 86;
    const col = neb[(rng() * neb.length) | 0];
    soft(x, y, r, r * (0.45 + rng() * 0.6), rng() * 3, col, 0.025 + rng() * 0.055, 'lighter');
  }
  // （）
  for (let i = 0; i < 130; i++) {
    const u = rng(); const x = u * W, y = bandY(u) + (rng() - 0.5) * H * 0.05; const r = 24 + rng() * 70;
    soft(x, y, r, r * 0.4, rng() * 3, '#0a1026', 0.10 + rng() * 0.12);
  }
  // ：，
  for (let i = 0; i < 3800; i++) {
    const u = rng(); const sp = (rng() + rng() - 1) * 1.1;
    const x = u * W, y = bandY(u) + sp * H * 0.085;
    if (y < 0 || y > H * 0.5) continue;
    c.globalAlpha = 0.18 + rng() * 0.5; c.fillStyle = rng() < 0.6 ? '#f0d9a4' : '#cfe6ef';
    const s = 0.6 + rng() * 1.3; c.fillRect(x, y, s, s);
  }
  c.globalAlpha = 1;

  // ： + 
  const sparkle = (x, y, r, a) => {
    c.globalAlpha = a; c.fillStyle = '#fff6dc';
    c.beginPath();
    for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * 0.28 : r; const an = (i / 8) * TAU; if (i) c.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); else c.moveTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); }
    c.closePath(); c.fill();
    const rg = c.createRadialGradient(x, y, 0, x, y, r * 2.2); rg.addColorStop(0, 'rgba(255,236,190,.55)'); rg.addColorStop(1, 'rgba(255,236,190,0)');
    c.globalAlpha = a; c.fillStyle = rg; c.beginPath(); c.arc(x, y, r * 2.2, 0, TAU); c.fill(); c.globalAlpha = 1;
  };
  for (let k = 0; k < 11; k++) {
    const cx = (k + 0.2 + rng() * 0.6) / 11 * W, cy = H * (0.07 + rng() * 0.34), R = 46 + rng() * 80;
    const pts = []; const n = 4 + ((rng() * 4) | 0);
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + rng() * 0.7, rr = R * (0.45 + rng() * 0.6); pts.push([cx + Math.cos(a) * rr * 1.3, cy + Math.sin(a) * rr * 0.8]); }
    c.save(); c.strokeStyle = 'rgba(236,198,120,.62)'; c.lineWidth = 1.7; c.setLineDash([7, 8]); c.lineCap = 'round';
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    if (rng() < 0.6) c.lineTo(pts[0][0], pts[0][1]);
    c.stroke(); c.restore();
    for (const p of pts) sparkle(p[0], p[1], 4.5 + rng() * 3.5, 0.9);
  }

  // 
  for (let i = 0; i < 1300; i++) {
    const x = rng() * W, y = Math.pow(rng(), 1.25) * H * 0.5; const s = 0.5 + rng() * 1.4;
    c.globalAlpha = 0.35 + rng() * 0.6; c.fillStyle = rng() < 0.75 ? '#f6f1e2' : '#bfe4ff';
    c.beginPath(); c.arc(x, y, s, 0, TAU); c.fill();
  }
  c.globalAlpha = 1;
  for (let i = 0; i < 70; i++) { const x = rng() * W, y = Math.pow(rng(), 1.4) * H * 0.46; sparkle(x, y, 3 + rng() * 4, 0.75 + rng() * 0.25); }

  // ：
  c.globalAlpha = 1; c.fillStyle = 'rgba(255,255,255,.022)';
  for (let x = 0; x < W; x += 6) c.fillRect(x, 0, 1, H);
  c.fillStyle = 'rgba(0,0,0,.05)';
  for (let y = 0; y < H; y += 6) c.fillRect(0, y, W, 1);
  for (let i = 0; i < 9000; i++) { const x = rng() * W, y = rng() * H * 0.55; c.fillStyle = rng() < 0.5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.05)'; c.fillRect(x, y, 1 + rng() * 2, 1); }
  // ：
  c.fillStyle = 'rgba(255,255,255,.03)';
  for (let k = 0; k < 6; k++) c.fillRect((k / 6) * W + 3, 0, 2, H);

  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.wrapS = THREE.RepeatWrapping; return t;
}

// ---------------------------------------------------------------- 
function earthTexture() {
  const w = 1024, h = 512; const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d');
  const rng = mulberry32(1969);
  // 
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#1c4f86'); g.addColorStop(0.5, '#123a72'); g.addColorStop(1, '#1a4a80');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 160; i++) { // 
    const x = rng() * w, y = rng() * h, r = 30 + rng() * 90;
    c.fillStyle = rng() < 0.5 ? '#1d5d96' : '#0e2f5e'; c.globalAlpha = 0.12 + rng() * 0.14;
    c.beginPath(); c.ellipse(x, y, r, r * 0.3, (rng() - 0.5) * 0.5, 0, TAU); c.fill();
  }
  // ：（，）
  const blobs = [[0.22, 0.36, 0.15], [0.31, 0.55, 0.1], [0.52, 0.3, 0.13], [0.6, 0.52, 0.1], [0.8, 0.4, 0.11], [0.1, 0.62, 0.07], [0.42, 0.7, 0.06]];
  const land = ['#c9a25e', '#b98a4c', '#8faa66', '#c47f4e', '#d8b877'];
  for (const [bx, by, br] of blobs) for (let i = 0; i < 34; i++) {
    const x = (bx + (rng() - 0.5) * br * 1.7) * w, y = (by + (rng() - 0.5) * br * 1.4) * h, r = br * w * (0.14 + rng() * 0.34);
    c.fillStyle = i < 12 ? '#6f8a55' : land[(rng() * land.length) | 0]; c.globalAlpha = 0.55;
    c.beginPath(); c.ellipse(x, y, r, r * (0.5 + rng() * 0.6), rng() * 3, 0, TAU); c.fill();
  }
  // ：，
  const clouds = [];
  for (let i = 0; i < 46; i++) clouds.push([rng() * w, (0.06 + rng() * 0.88) * h, 26 + rng() * 96, (rng() - 0.5) * 0.7]);
  c.globalAlpha = 1;
  for (const [x, y, r, rot] of clouds) {
    for (let k = 0; k < 4; k++) {
      c.fillStyle = 'rgba(8,24,52,.35)'; c.beginPath(); c.ellipse(x + 5 - k * r * 0.32, y + 6, r * 0.42, r * 0.13, rot, 0, TAU); c.fill();
      c.fillStyle = k % 2 ? '#eef4fb' : '#ffffff'; c.beginPath(); c.ellipse(x - k * r * 0.32, y, r * 0.42, r * 0.13, rot, 0, TAU); c.fill();
    }
  }
  // 
  c.fillStyle = '#f6f9fd'; c.fillRect(0, 0, w, 24); c.fillRect(0, h - 28, w, 28);
  for (let i = 0; i < 40; i++) { c.beginPath(); c.ellipse(rng() * w, rng() < 0.5 ? 22 : h - 26, 20 + rng() * 40, 8 + rng() * 10, 0, 0, TAU); c.fill(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

function haloTexture() {
  const s = 256; const cv = document.createElement('canvas'); cv.width = cv.height = s; const c = cv.getContext('2d');
  const rg = c.createRadialGradient(s / 2, s / 2, s * 0.30, s / 2, s / 2, s * 0.5);
  rg.addColorStop(0, 'rgba(120,200,255,.55)'); rg.addColorStop(0.25, 'rgba(90,170,255,.28)'); rg.addColorStop(0.6, 'rgba(60,120,220,.08)'); rg.addColorStop(1, 'rgba(60,120,220,0)');
  c.fillStyle = rg; c.fillRect(0, 0, s, s);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------------------------------------------------------------- 
export function buildSky(ctx) {
  const g = new THREE.Group(); g.name = 'sky';
  const rng = mulberry32(42);

  // ：，
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(800, 64, 40),
    new THREE.MeshBasicMaterial({ map: skyTexture(), side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, toneMapped: false }),
  );
  dome.renderOrder = -1000; dome.frustumCulled = false;
  dome.rotation.y = 0.0;
  ctx.camera.add(dome);

  // （，）
  const N = 520; const geo = starShape();
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, toneMapped: false, fog: false });
  const stars = new THREE.InstancedMesh(geo, mat, N);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(); const col = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const u = rng() * 2 - 1, a = rng() * TAU; const r = Math.sqrt(1 - u * u);
    p.set(r * Math.cos(a), Math.abs(u) * 0.96 + 0.03, r * Math.sin(a)).multiplyScalar(420);
    q.setFromEuler(new THREE.Euler(rng() * 3, rng() * 3, rng() * 3));
    const sz = 0.5 + Math.pow(rng(), 4) * 2.6; s.set(sz, sz, sz);
    m.compose(p, q, s); stars.setMatrixAt(i, m);
    const warm = rng(); const b = 0.45 + rng() * 0.55;
    col.setRGB(b * (0.85 + warm * 0.15), b * 0.9, b * (1.0 - warm * 0.2)); stars.setColorAt(i, col);
  }
  stars.instanceMatrix.needsUpdate = true; stars.frustumCulled = false; g.add(stars);

  // 
  const earthPos = new THREE.Vector3(Math.cos(EARTH_EL) * Math.cos(EARTH_AZ), Math.sin(EARTH_EL), Math.cos(EARTH_EL) * Math.sin(EARTH_AZ)).multiplyScalar(EARTH_DIST);
  const earth = new THREE.Mesh(new THREE.SphereGeometry(EARTH_R, 64, 40), new THREE.MeshBasicMaterial({ map: earthTexture(), toneMapped: true, fog: false }));
  earth.position.copy(earthPos); earth.rotation.set(0.32, -2.1, 0.18); g.add(earth);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTexture(), blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false, transparent: true }));
  halo.scale.setScalar(EARTH_R * 3.1); halo.position.copy(earthPos); g.add(halo);
  // ：
  const sunDir = new THREE.Vector3(-0.62, 0.55, 0.42).normalize();
  const shade = new THREE.Mesh(new THREE.SphereGeometry(EARTH_R * 1.006, 48, 32, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0x050a1c, transparent: true, opacity: 0.74, depthWrite: false, fog: false }));
  shade.position.copy(earthPos);
  shade.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), sunDir.clone().negate());
  g.add(shade);

  // （）
  const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(7, 24), new THREE.MeshBasicMaterial({ color: 0xfff8e6, toneMapped: false, fog: false }));
  sunDisc.position.copy(sunDir).multiplyScalar(430); sunDisc.lookAt(0, 0, 0); g.add(sunDisc);
  const sunHalo = new THREE.Mesh(new THREE.RingGeometry(7, 15, 32), new THREE.MeshBasicMaterial({ color: 0xffe9c0, transparent: true, opacity: 0.18, depthWrite: false, toneMapped: false, fog: false }));
  sunHalo.position.copy(sunDisc.position); sunHalo.lookAt(0, 0, 0); g.add(sunHalo);

  g.traverse((o) => { o.layers.set(LAYER.DEFAULT); });
  dome.layers.set(LAYER.DEFAULT);
  ctx.scene.add(g);
  const baseY = earthPos.y;
  return {
    group: g, dome, earth, sunDir,
    // ：
    setEarthRise(k) { earth.position.y = baseY + k * 120; shade.position.copy(earth.position); halo.position.copy(earth.position); },
  };
}
