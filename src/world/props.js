// ：…
//  Group；userData.cols ，userData.lights 
import * as THREE from 'three';
import { Builder, C, roundedBox, hexToRgb } from './kit.js';
import { mulberry32, rand } from '../core/util.js';
import { labelMaterial } from './materials.js';

const M4 = () => new THREE.Matrix4();
export function at(x, y, z, ry = 0) { return M4().makeRotationY(ry).setPosition(x, y, z); }
const sub = (m, x = 0, y = 0, z = 0) => M4().makeTranslation(x, y, z).premultiply(m);

// ---------------------------------------------------------------- 
// kind: 'tin' | 'paint' | 'wood' | 'paper' | 'felt'a/b  XZ face: / +1 / -1 / 0 
export function wall(b, mats, kind, ax, az, bx, bz, y0, y1, o = {}) {
  const dx = bx - ax, dz = bz - az; const L = Math.hypot(dx, dz); if (L < 0.01) return;
  const ang = Math.atan2(-dz, dx); const H = y1 - y0; const T = o.thick ?? 0.16;
  const M = at((ax + bx) / 2, (y0 + y1) / 2, (az + bz) / 2, ang);
  const rng = mulberry32(Math.floor((ax * 31 + az * 17 + bx * 7 + y0 * 13) * 10) + 7);
  const faces = o.face === undefined ? [1, -1] : o.face === 0 ? [1, -1] : [o.face];
  const color = o.color ?? 0xffffff;
  if (kind === 'tin' || kind === 'paint') {
    const mat = kind === 'paint' ? mats.paint : mats.tin;
    b.add(roundedBox(L, H, T, 0.006, 1), mat, { matrix: M, color, mottle: 0.05 });
    const panel = o.panel ?? 1.6; const n = Math.max(1, Math.round(L / panel)); const pw = L / n;
    for (const f of faces) {
      const z = f * (T / 2);
      //  + 
      for (let i = 0; i <= n; i++) {
        const x = -L / 2 + i * pw;
        b.add(new THREE.CylinderGeometry(0.02, 0.02, H, 6, 1, false, 0, Math.PI), mats.tin, { matrix: sub(M, x, 0, z), rot: [0, f > 0 ? 0 : Math.PI, 0], color: o.seamColor ?? 0xcfd3d6 });
        const pts = []; const step = o.rivetStep ?? 0.34; const cnt = Math.floor(H / step);
        for (let k = 0; k <= cnt; k++) pts.push([x + 0.05, -H / 2 + 0.1 + k * ((H - 0.2) / cnt), z + f * 0.002]);
        for (const p of pts) b.add(new THREE.SphereGeometry(0.013, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2), mats.tin, { matrix: sub(M, p[0], p[1], p[2]), rot: [f > 0 ? Math.PI / 2 : -Math.PI / 2, 0, 0], color: 0xe8ebee });
      }
      // 
      for (const y of [-H / 2 + 0.02, H / 2 - 0.02]) b.add(new THREE.CylinderGeometry(0.024, 0.024, L, 6), mats.tin, { matrix: sub(M, 0, y, z), rot: [0, 0, Math.PI / 2], color: o.seamColor ?? 0xcfd3d6 });
    }
  } else if (kind === 'wood') {
    const bw = o.board ?? 0.24; const n = Math.max(1, Math.round(L / bw)); const w = L / n;
    for (let i = 0; i < n; i++) {
      const t = T * (0.9 + rng() * 0.2); const k = 0.8 + rng() * 0.36;
      b.add(roundedBox(w - 0.008, H, t, 0.008, 1), mats.wood, { matrix: sub(M, -L / 2 + (i + 0.5) * w, 0, 0), grain: 'y', color: hexToRgb(color === 0xffffff ? C.woodMid : color, k), mottle: 0.08 });
    }
    for (const f of faces) {
      const z = f * (T / 2 + 0.03);
      for (const y of o.rails ?? [-H / 2 + 0.12, H / 2 - 0.12]) {
        b.add(roundedBox(L, 0.16, 0.06, 0.012, 1), mats.wood, { matrix: sub(M, 0, y, z), grain: 'x', color: C.woodDark });
        const cnt = Math.max(2, Math.round(L / 0.9));
        for (let k = 0; k <= cnt; k++) b.add(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 6), mats.brass, { matrix: sub(M, -L / 2 + 0.08 + k * ((L - 0.16) / cnt), y, z + f * 0.03), rot: [Math.PI / 2, 0, 0] });
      }
    }
  } else if (kind === 'paper') {
    b.add(roundedBox(L, H, T, 0.01, 1), mats.paper, { matrix: M, color, mottle: 0.07 });
    // ：/
    for (const y of [-H / 2, H / 2]) b.add(roundedBox(L + 0.004, 0.03, T + 0.004, 0.004, 1), mats.corr, { matrix: sub(M, 0, y, 0) });
    const sheet = o.sheet ?? 1.3; const n = Math.max(1, Math.round(H / sheet)); const sh = H / n;
    for (const f of faces) {
      const z = f * (T / 2 + 0.004);
      for (let i = 1; i < n; i++) b.add(roundedBox(L, 0.05, 0.008, 0.003, 1), mats.paper, { matrix: sub(M, 0, -H / 2 + i * sh, z), color: C.paperGrey });
      // 
      const cnt = Math.max(1, Math.round(L / 2.2));
      for (let k = 0; k < cnt; k++) {
        const x = -L / 2 + (k + 0.3 + rng() * 0.4) * (L / cnt), y = -H / 2 + (rng() * n) * sh;
        b.add(roundedBox(0.34, 0.12, 0.006, 0.002, 1), mats.paper, { matrix: sub(M, x, Math.min(H / 2 - 0.1, y), z + f * 0.003), rot: [0, 0, (rng() - 0.5) * 0.5], color: rng() < 0.5 ? C.paperBlue : C.paperPink });
      }
    }
  } else if (kind === 'felt') {
    b.add(roundedBox(L, H, T, 0.03, 2), mats.felt, { matrix: M, color, mottle: 0.06 });
    const pitch = o.pitch ?? 0.55;
    for (const f of faces) {
      const z = f * (T / 2 + 0.004);
      const nx = Math.max(1, Math.round(L / pitch)), ny = Math.max(1, Math.round(H / pitch));
      for (let i = 1; i < nx; i++) { const x = -L / 2 + i * (L / nx); b.stitches(mats.thread, [0, 0, 0], [0, H - 0.1, 0], { pitch: 0.07, r: 0.005 }); const g = b.bins.get(mats.thread).pop(); g.applyMatrix4(sub(M, x, -H / 2 + 0.05, z)); b.bins.get(mats.thread).push(g); }
      for (let j = 1; j < ny; j++) { const y = -H / 2 + j * (H / ny); b.stitches(mats.thread, [0, 0, 0], [L - 0.1, 0, 0], { pitch: 0.07, r: 0.005 }); const g = b.bins.get(mats.thread).pop(); g.applyMatrix4(sub(M, -L / 2 + 0.05, y, z)); b.bins.get(mats.thread).push(g); }
      // 
      b.add(roundedBox(L, 0.07, 0.03, 0.012, 1), mats.felt, { matrix: sub(M, 0, H / 2 - 0.035, z), color: o.bind ?? C.feltBlack });
    }
  }
}

// ： + ；kind: 'wood' | 'tin' | 'paper'
export function floor(b, mats, kind, x0, z0, x1, z1, y, o = {}) {
  const T = o.thick ?? 0.12; const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; const W = x1 - x0, D = z1 - z0;
  if (kind === 'wood') {
    const along = o.along ?? 'x'; const bw = o.board ?? 0.3;
    const span = along === 'x' ? D : W; const n = Math.max(1, Math.round(span / bw)); const w = span / n; const rng = mulberry32(Math.floor(x0 * 13 + z0 * 7 + y * 3) + 3);
    for (let i = 0; i < n; i++) {
      const k = 0.82 + rng() * 0.32; const col = [(0.66 * k), (0.49 * k), (0.32 * k)];
      const off = -span / 2 + (i + 0.5) * w;
      if (along === 'x') b.add(roundedBox(W, T, w - 0.008, 0.008, 1), mats.wood, { pos: [cx, y - T / 2, cz + off], grain: 'x', color: col });
      else b.add(roundedBox(w - 0.008, T, D, 0.008, 1), mats.wood, { pos: [cx + off, y - T / 2, cz], grain: 'z', color: col });
    }
  } else if (kind === 'tin') {
    b.add(roundedBox(W, T, D, 0.006, 1), mats.tin, { pos: [cx, y - T / 2, cz], color: o.color ?? C.tinDark });
    const p = o.panel ?? 1.2; const nx = Math.max(1, Math.round(W / p)), nz = Math.max(1, Math.round(D / p));
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
      const x = x0 + i * (W / nx), z = z0 + j * (D / nz);
      if (o.rivets !== false) b.add(new THREE.SphereGeometry(0.014, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2), mats.tin, { pos: [x, y, z], color: 0xe8ebee });
    }
    for (let i = 1; i < nx; i++) b.add(new THREE.CylinderGeometry(0.014, 0.014, D, 5), mats.tin, { pos: [x0 + i * (W / nx), y, cz], rot: [Math.PI / 2, 0, 0] });
    for (let j = 1; j < nz; j++) b.add(new THREE.CylinderGeometry(0.014, 0.014, W, 5), mats.tin, { pos: [cx, y, z0 + j * (D / nz)], rot: [0, 0, Math.PI / 2] });
  } else {
    b.add(roundedBox(W, T, D, 0.02, 1), mats.paper, { pos: [cx, y - T / 2, cz], color: o.color ?? C.paperGrey, mottle: 0.08 });
  }
}

// ---------------------------------------------------------------- 
function shadeGeo(r, h, th = 0.008) {
  const pts = [[0.035, 0], [r * 0.55, -h * 0.35], [r, -h], [r - th, -h], [r * 0.55 - th, -h * 0.35 + th * 0.4], [0.035 - th, -th]];
  return new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), 20);
}

// ： +  +  +  + 
export function pendantLamp(ctx, o = {}) {
  const { mats } = ctx; const b = new Builder(mats, 11);
  const drop = o.drop ?? 1.2, r = o.r ?? 0.26;
  b.cyl(mats.brass, 0.07, 0.08, 0.03, { pos: [0, -0.015, 0], seg: 14 });
  b.rod(mats.rubber, [0, -0.03, 0], [0, -drop + 0.16, 0], 0.008, { color: 0x1c1a1a });
  b.cyl(mats.brass, 0.035, 0.045, 0.1, { pos: [0, -drop + 0.11, 0], seg: 12 });
  b.torus(mats.brass, 0.046, 0.008, { pos: [0, -drop + 0.07, 0], rot: [Math.PI / 2, 0, 0], seg: 14 });
  b.add(shadeGeo(r, 0.2), o.paint ? mats.paint : mats.tin, { pos: [0, -drop + 0.07, 0], color: o.shadeColor ?? (o.paint ? C.paintTeal : C.tin) });
  const glass = (o.cold ? mats.lampGlassCold : mats.lampGlass).clone();
  b.sphere(glass, 0.062, { pos: [0, -drop - 0.03, 0], seg: 12, rings: 8 });
  b.cyl(mats.brass, 0.02, 0.028, 0.04, { pos: [0, -drop + 0.03, 0], seg: 8 });
  const g = b.build();
  g.userData.cols = [];
  g.userData.lights = [{ pos: [0, -drop - 0.05, 0], color: o.color ?? 0xffb86b, intensity: o.intensity ?? 9, distance: o.distance ?? 9, layer: o.layer, flicker: o.flicker ?? 0.08, glass, kind: o.kind ?? 'point' }];
  return g;
}

// ： +  +  +  +  +Z （ -Z ）
export function wallLamp(ctx, o = {}) {
  const { mats } = ctx; const b = new Builder(mats, 12); const r = o.r ?? 0.16;
  b.box(mats.brass, 0.12, 0.2, 0.02, { pos: [0, 0, 0.01], r: 0.008 });
  b.rivets(mats.brass, [[-0.04, 0.08, 0.02], [0.04, 0.08, 0.02], [-0.04, -0.08, 0.02], [0.04, -0.08, 0.02]], [0, 0, 1], 0.008);
  b.rod(mats.brass, [0, 0.02, 0.02], [0, 0.06, 0.16], 0.012, { seg: 8 });
  b.rod(mats.brass, [0, 0.06, 0.16], [0, -0.02, 0.2], 0.012, { seg: 8 });
  b.cyl(mats.brass, 0.03, 0.04, 0.08, { pos: [0, -0.05, 0.2], seg: 12 });
  b.add(shadeGeo(r, 0.12), o.paint ? mats.paint : mats.tin, { pos: [0, -0.07, 0.2], color: o.shadeColor ?? (o.paint ? C.paintRed : C.tin) });
  const glass = (o.cold ? mats.lampGlassCold : mats.lampGlass).clone();
  b.sphere(glass, 0.05, { pos: [0, -0.13, 0.2], seg: 12, rings: 8 });
  const g = b.build();
  g.userData.lights = [{ pos: [0, -0.14, 0.22], color: o.color ?? 0xffb86b, intensity: o.intensity ?? 5, distance: o.distance ?? 7, layer: o.layer, flicker: o.flicker ?? 0.1, glass, kind: 'point' }];
  return g;
}

// ---------------------------------------------------------------- 
export function spool(ctx, o = {}) {
  const { mats } = ctx; const b = new Builder(mats, 21); const r = o.r ?? 0.09, h = o.h ?? 0.16;
  b.cyl(mats.wood, r, r, 0.016, { pos: [0, h / 2 - 0.008, 0], seg: 18, color: C.woodLight });
  b.cyl(mats.wood, r, r, 0.016, { pos: [0, -h / 2 + 0.008, 0], seg: 18, color: C.woodLight });
  b.cyl(mats.thread, r * 0.82, r * 0.82, h - 0.03, { seg: 18, color: o.color ?? C.threadRed });
  b.cyl(mats.wood, r * 0.22, r * 0.22, h + 0.01, { seg: 10, color: C.woodDark });
  return b.build();
}

export function spoolRack(ctx, o = {}) {
  const { mats } = ctx; const b = new Builder(mats, 22); const W = o.w ?? 2.2, H = o.h ?? 2.1, D = 0.34, rows = o.rows ?? 4; const rng = mulberry32(o.seed ?? 5);
  for (const x of [-W / 2, W / 2]) b.box(mats.wood, 0.07, H, D, { pos: [x, H / 2, 0], grain: 'y', color: C.woodMid, r: 0.012 });
  const cols = [C.threadRed, C.threadGold, C.feltBlue, C.feltCream, C.feltGreen, C.thread, C.feltPink, C.feltTeal];
  for (let r = 0; r < rows; r++) {
    const y = 0.22 + r * ((H - 0.4) / (rows - 1));
    b.box(mats.wood, W, 0.035, D, { pos: [0, y - 0.1, 0], grain: 'x', color: C.woodDark, r: 0.008 });
    const n = Math.floor(W / 0.26);
    for (let i = 0; i < n; i++) {
      if (rng() < 0.14) continue; // ：
      const rr = 0.085 + rng() * 0.03, hh = 0.14 + rng() * 0.05;
      const x = -W / 2 + 0.16 + i * ((W - 0.32) / (n - 1));
      b.cyl(mats.wood, rr, rr, 0.014, { pos: [x, y - 0.075, 0], seg: 14, color: C.woodLight });
      b.cyl(mats.wood, rr, rr, 0.014, { pos: [x, y - 0.075 + hh, 0], seg: 14, color: C.woodLight });
      b.cyl(mats.thread, rr * 0.8, rr * 0.8, hh - 0.014, { pos: [x, y - 0.075 + hh / 2, 0], seg: 14, color: cols[Math.floor(rng() * cols.length)] });
      b.rod(mats.brass, [x, y - 0.1, 0], [x, y - 0.06 + hh, 0], 0.008, { seg: 6 });
    }
  }
  const g = b.build(); g.userData.cols = [{ c: [0, H / 2, 0], h: [W / 2 + 0.04, H / 2, D / 2], material: 'wood' }];
  return g;
}

export function feltRolls(ctx, o = {}) {
  const { mats } = ctx; const b = new Builder(mats, 23); const n = o.n ?? 5; const cols = [C.feltRed, C.feltBlue, C.feltMustard, C.feltGreen, C.feltCream, C.feltPurple, C.feltTeal];
  const L = o.len ?? 1.7;
  // 
  for (const z of [-L / 2 + 0.2, L / 2 - 0.2]) { b.box(mats.wood, 0.08, 0.5, 0.08, { pos: [-0.5, 0.25, z], grain: 'y', color: C.woodDark }); b.box(mats.wood, 0.08, 0.5, 0.08, { pos: [0.5, 0.25, z], grain: 'y', color: C.woodDark }); b.box(mats.wood, 1.2, 0.06, 0.1, { pos: [0, 0.5, z], grain: 'x', color: C.woodMid }); }
  for (let i = 0; i < n; i++) {
    const x = -0.45 + (i % 3) * 0.45, y = 0.53 + 0.22 + Math.floor(i / 3) * 0.4, r = 0.19 + (i % 2) * 0.02;
    b.cyl(mats.felt, r, r, L, { pos: [x, y, 0], rot: [Math.PI / 2, 0, 0], seg: 20, color: cols[i % cols.length], mottle: 0.08 });
    b.cyl(mats.paper, r * 0.3, r * 0.3, L + 0.01, { pos: [x, y, 0], rot: [Math.PI / 2, 0, 0], seg: 10, color: C.paperGrey });
    // ：
    b.torus(mats.thread, r * 0.62, 0.006, { pos: [x, y, L / 2 + 0.002], seg: 20, tube: 5, color: 0x2a2422 });
    b.torus(mats.thread, r * 0.85, 0.006, { pos: [x, y, L / 2 + 0.002], seg: 20, tube: 5, color: 0x2a2422 });
    b.torus(mats.thread, r * 0.62, 0.006, { pos: [x, y, -L / 2 - 0.002], seg: 20, tube: 5, color: 0x2a2422 });
  }
  const g = b.build(); g.userData.cols = [{ c: [0, 0.75, 0], h: [0.68, 0.75, L / 2], material: 'felt' }];
  return g;
}

export function crate(ctx, o = {}) {
  const { mats } = ctx; const b = new Builder(mats, 24); const w = o.w ?? 0.8, h = o.h ?? 0.6, d = o.d ?? 0.6; const t = 0.022;
  // 
  const nb = Math.max(2, Math.round(h / 0.14));
  for (let i = 0; i < nb; i++) {
    const y = -h / 2 + (i + 0.5) * (h / nb); const k = 0.85 + ((i * 37) % 10) / 40;
    for (const z of [-d / 2 + t / 2, d / 2 - t / 2]) b.box(mats.wood, w, h / nb - 0.008, t, { pos: [0, y, z], grain: 'x', color: hexToRgb(C.woodLight, k), r: 0.005 });
    for (const x of [-w / 2 + t / 2, w / 2 - t / 2]) b.box(mats.wood, t, h / nb - 0.008, d - t * 2, { pos: [x, y, 0], grain: 'z', color: hexToRgb(C.woodLight, k), r: 0.005 });
  }
  b.box(mats.wood, w - 0.02, t, d - 0.02, { pos: [0, h / 2 - t / 2, 0], grain: 'x', color: C.woodLight, r: 0.005 });
  b.box(mats.wood, w - 0.02, t, d - 0.02, { pos: [0, -h / 2 + t / 2, 0], grain: 'x', color: C.woodMid, r: 0.005 });
  //  + 
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    b.box(mats.wood, 0.05, h + 0.01, 0.05, { pos: [sx * (w / 2 - 0.012), 0, sz * (d / 2 - 0.012)], grain: 'y', color: C.woodDark, r: 0.008 });
    b.box(mats.brass, 0.07, 0.05, 0.07, { pos: [sx * (w / 2 - 0.012), h / 2 - 0.02, sz * (d / 2 - 0.012)], r: 0.01 });
  }
  const g = b.build(); g.userData.cols = [{ c: [0, 0, 0], h: [w / 2, h / 2, d / 2], material: 'wood' }];
  return g;
}

export function sandbag(ctx, o = {}) {
  const { mats } = ctx; const b = new Builder(mats, 25);
  const g = new THREE.SphereGeometry(0.24, 16, 10); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = 1 + 0.1 * Math.sin(x * 14 + z * 9) * Math.cos(y * 11); x *= 1.35 * k; z *= 0.95 * k; y = y * 0.5 + (y < 0 ? 0.02 * Math.sin(x * 20) : 0); p.setXYZ(i, x, y, z); }
  g.computeVertexNormals();
  b.add(g, mats.felt, { color: o.color ?? C.feltGrey, mottle: 0.1 });
  b.cyl(mats.felt, 0.05, 0.09, 0.09, { pos: [0.3, 0.05, 0], rot: [0, 0, -1.2], seg: 10, color: o.color ?? C.feltGrey });
  b.torus(mats.thread, 0.055, 0.008, { pos: [0.28, 0.05, 0], rot: [0, Math.PI / 2, 0.35], seg: 12, tube: 5, color: 0x2a2422 });
  b.stitches(mats.thread, [-0.25, 0.115, 0], [0.2, 0.115, 0], { pitch: 0.05, r: 0.004, color: 0x2a2422 });
  const gr = b.build(); gr.userData.cols = [{ c: [0, 0, 0], h: [0.32, 0.12, 0.23], material: 'felt' }];
  return gr;
}

// ： +  +  +  + 
export function loom(ctx, o = {}) {
  const { mats } = ctx; const b = new Builder(mats, 26); const W = o.w ?? 1.6, H = 1.7, D = 1.2;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(mats.wood, 0.08, H, 0.08, { pos: [sx * W / 2, H / 2, sz * D / 2], grain: 'y', color: C.woodMid, r: 0.012 });
  for (const sz of [-1, 1]) { b.box(mats.wood, W + 0.16, 0.08, 0.08, { pos: [0, H - 0.04, sz * D / 2], grain: 'x', color: C.woodDark }); b.box(mats.wood, W + 0.1, 0.07, 0.07, { pos: [0, 0.35, sz * D / 2], grain: 'x', color: C.woodDark }); }
  for (const sx of [-1, 1]) { b.box(mats.wood, 0.07, 0.08, D, { pos: [sx * W / 2, H - 0.04, 0], grain: 'z', color: C.woodDark }); b.box(mats.wood, 0.06, 0.06, D, { pos: [sx * W / 2, 0.35, 0], grain: 'z', color: C.woodDark }); }
  // （）（）
  b.cyl(mats.wood, 0.06, 0.06, W - 0.1, { pos: [0, 0.95, -D / 2 + 0.1], rot: [0, 0, Math.PI / 2], seg: 12, color: C.woodLight });
  b.cyl(mats.felt, 0.075, 0.075, W - 0.3, { pos: [0, 0.95, -D / 2 + 0.1], rot: [0, 0, Math.PI / 2], seg: 14, color: o.cloth ?? C.feltRed });
  b.cyl(mats.wood, 0.045, 0.045, W - 0.1, { pos: [0, 0.8, D / 2 - 0.1], rot: [0, 0, Math.PI / 2], seg: 12, color: C.woodLight });
  b.cyl(mats.thread, 0.07, 0.07, W - 0.26, { pos: [0, 0.8, D / 2 - 0.1], rot: [0, 0, Math.PI / 2], seg: 14, color: C.thread });
  // ：
  const n = 34; for (let i = 0; i < n; i++) { const x = -W / 2 + 0.14 + i * ((W - 0.28) / (n - 1)); b.rod(mats.thread, [x, 0.8, D / 2 - 0.1], [x, i % 2 ? 1.22 : 1.06, 0], 0.0035, { seg: 4, color: C.thread }); b.rod(mats.thread, [x, i % 2 ? 1.22 : 1.06, 0], [x, 0.95, -D / 2 + 0.1], 0.0035, { seg: 4, color: C.thread }); }
  // 
  b.box(mats.wood, W - 0.2, 0.05, 0.03, { pos: [0, 1.14, 0], grain: 'x', color: C.woodLight });
  b.box(mats.brass, W - 0.24, 0.16, 0.012, { pos: [0, 1.02, -0.12], r: 0.004 });
  for (const sx of [-1, 1]) b.rod(mats.thread, [sx * (W / 2 - 0.12), 1.14, 0], [sx * (W / 2 - 0.12), H - 0.08, 0], 0.008, { seg: 5, color: 0x2a2422 });
  // 
  for (const sx of [-0.3, 0.3]) b.box(mats.wood, 0.14, 0.03, 0.5, { pos: [sx, 0.2, 0.1], rot: [0.12, 0, 0], grain: 'z', color: C.woodMid });
  // 
  b.box(mats.felt, W - 0.3, 0.012, 0.5, { pos: [0, 1.0, -0.35], rot: [-0.12, 0, 0], color: o.cloth ?? C.feltRed, r: 0.004 });
  const g = b.build(); g.userData.cols = [{ c: [0, H / 2, 0], h: [W / 2 + 0.08, H / 2, D / 2 + 0.06], material: 'wood' }];
  return g;
}

// ：（）+  +  + 
export function sewingMachine(ctx) {
  const { mats } = ctx; const b = new Builder(mats, 27);
  b.box(mats.wood, 0.9, 0.06, 0.42, { pos: [0, 0.03, 0], grain: 'x', color: C.woodMid, r: 0.012 });
  const body = [[0.0, 0], [0.62, 0], [0.66, 0.04], [0.66, 0.3], [0.6, 0.36], [0.2, 0.36], [0.12, 0.3], [0.1, 0.14], [0.0, 0.12]];
  b.extrude(mats.paint, body, 0.13, { pos: [0, 0.06, 0], color: C.paintBlack ?? 0x23211f, bevel: 0.012 });
  b.cyl(mats.tin, 0.1, 0.1, 0.05, { pos: [0.7, 0.26, 0], rot: [0, 0, Math.PI / 2], seg: 20, color: C.tin });
  b.torus(mats.tin, 0.1, 0.014, { pos: [0.7, 0.26, 0], rot: [0, Math.PI / 2, 0], seg: 20, tube: 6 });
  for (let i = 0; i < 4; i++) b.rod(mats.tin, [0.725, 0.26, 0], [0.725, 0.26 + Math.cos(i * 1.57) * 0.09, Math.sin(i * 1.57) * 0.09], 0.006, { seg: 5 });
  b.cyl(mats.brass, 0.012, 0.012, 0.07, { pos: [0.725, 0.26, 0], rot: [0, 0, Math.PI / 2], seg: 8 });
  b.rod(mats.brass, [0.05, 0.18, 0], [0.05, 0.07, 0], 0.006, { seg: 6 });
  b.box(mats.tin, 0.06, 0.012, 0.08, { pos: [0.05, 0.068, 0], r: 0.003 });
  b.cyl(mats.thread, 0.03, 0.03, 0.06, { pos: [0.42, 0.46, 0], seg: 12, color: C.threadRed });
  b.rod(mats.brass, [0.42, 0.42, 0], [0.42, 0.5, 0], 0.005, { seg: 6 });
  b.rod(mats.thread, [0.42, 0.47, 0], [0.07, 0.2, 0], 0.0025, { seg: 4, color: C.threadRed });
  b.box(mats.felt, 0.3, 0.008, 0.24, { pos: [-0.1, 0.065, 0.1], color: C.feltBlue, r: 0.003 });
  const g = b.build(); g.userData.cols = [{ c: [0.3, 0.2, 0], h: [0.46, 0.2, 0.21], material: 'tin' }];
  return g;
}

// 
export function ladder(ctx, h = 3, w = 0.5) {
  const { mats } = ctx; const b = new Builder(mats, 28);
  for (const sx of [-1, 1]) b.box(mats.wood, 0.05, h, 0.07, { pos: [sx * w / 2, h / 2, 0], grain: 'y', color: C.woodMid, r: 0.01 });
  const n = Math.floor(h / 0.3);
  for (let i = 1; i < n; i++) b.cyl(mats.wood, 0.018, 0.018, w, { pos: [0, i * (h / n), 0], rot: [0, 0, Math.PI / 2], seg: 8, color: C.woodLight });
  const g = b.build(); g.userData.cols = [];
  return g;
}

// ： + （） {group, ring()}
export function hangRing(ctx, o = {}) {
  const { mats } = ctx; const drop = o.drop ?? 1.5; const R = o.r ?? 0.16;
  const g = new THREE.Group();
  const b = new Builder(mats, 29);
  b.rod(mats.thread, [0, 0, 0], [0, -drop + R * 2, 0], 0.012, { seg: 6, color: 0x2a2422 });
  b.cyl(mats.brass, 0.03, 0.03, 0.05, { pos: [0, -0.02, 0], seg: 8 });
  b.torus(mats.brass, 0.035, 0.01, { pos: [0, -drop + R * 2 - 0.02, 0], rot: [0, Math.PI / 2, 0], seg: 12, tube: 6 });
  g.add(b.build());
  const rb = new Builder(mats, 30);
  rb.torus(mats.brass, R, 0.022, { rot: [0, 0, 0], seg: 24, tube: 8 });
  rb.torus(mats.thread, R, 0.028, { rot: [0, 0, 0], seg: 24, tube: 6, color: o.color ?? C.feltRed, scale: [1, 1, 1] });
  // （）
  const ring = rb.build(); ring.position.y = -drop + R;
  g.add(ring);
  g.userData.ring = ring; g.userData.ringY = -drop + R; g.userData.cols = []; g.userData.lights = [];
  return g;
}

//  / （）
export function chalkDecal(ctx, text, o = {}) {
  const m = labelMaterial(text, { w: o.w || 512, h: o.h || 256, transparent: true, chalk: true, color: o.color || '#f4efe2', size: o.size || 150, hand: o.hand, rot: 0.02 });
  m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; m.depthWrite = false;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(o.width ?? 1.2, (o.width ?? 1.2) * ((o.h || 256) / (o.w || 512))), m);
  mesh.rotation.x = -Math.PI / 2; mesh.rotation.z = o.rot ?? 0; mesh.receiveShadow = true; mesh.renderOrder = 2;
  return mesh;
}

//  / 
export function sign(ctx, text, o = {}) {
  const m = labelMaterial(text, { w: o.w || 512, h: o.h || 256, bg: o.bg || '#e9dcc0', border: o.border || '#7a2f2a', stitch: o.stitch, size: o.size, color: o.color || '#2a2422', hand: o.hand });
  const w = o.width ?? 0.8, h = w * ((o.h || 256) / (o.w || 512));
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  if (o.thick !== 0) { // 
    const back = new THREE.Mesh(roundedBox(w + 0.04, h + 0.04, 0.016, 0.006, 1), o.tin ? ctx.mats.tin : ctx.mats.felt);
    back.position.z = -0.01; back.castShadow = false; mesh.add(back);
  }
  return mesh;
}
