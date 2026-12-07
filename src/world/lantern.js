// ： 3  X ；，
//  Builder ：12 （）
import * as THREE from 'three';
import { Builder, C } from './kit.js';

const R = 1.5;

export function buildLantern(ctx) {
  const { mats } = ctx; const root = new THREE.Group(); root.name = 'lantern';
  const body = new THREE.Group(); body.name = 'body'; root.add(body);
  const glass = mats.lampGlass.clone(); glass.emissiveIntensity = 0.6; glass.color.set(0xfff0c8);
  const moon = mats.lampGlass.clone(); moon.emissiveIntensity = 1.6; moon.color.set(0xfff6dc); moon.emissive.set(0xffd68a);

  // ---- （）+ （）
  const b = new Builder(mats, 900);
  const GORES = 12; const dphi = (Math.PI * 2) / GORES;
  const cols = [0xe9dcc0, 0x9fb4c4, 0xe9dcc0, 0xcaa03c, 0xe9dcc0, 0x3d7672];
  for (let i = 0; i < GORES; i++) {
    const g = new THREE.SphereGeometry(R, 5, 12, i * dphi + 0.018, dphi - 0.036, 0.42, Math.PI - 0.84);
    g.rotateZ(Math.PI / 2); //  → X
    b.add(g, mats.tin, { color: cols[i % cols.length], mottle: 0.05 });
    // ：
    for (const s of [0, 1]) {
      const phi = i * dphi + (s ? dphi - 0.018 : 0.018);
      const pts = [];
      for (let k = 0; k <= 12; k++) { const th = 0.42 + (k / 12) * (Math.PI - 0.84); pts.push([-Math.cos(th) * (R + 0.004), Math.sin(th) * Math.cos(phi) * (R + 0.004), Math.sin(th) * Math.sin(phi) * (R + 0.004)]); }
      for (let k = 0; k < 12; k++) b.rod(mats.tin, pts[k], pts[k + 1], 0.016, { seg: 5, color: 0xe8ebee });
      // 
      for (let k = 1; k < 12; k += 1) { const p = pts[k]; const n = new THREE.Vector3(p[0], p[1], p[2]).normalize(); b.add(new THREE.SphereGeometry(0.02, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2), mats.tin, { pos: [p[0] + n.x * 0.008, p[1] + n.y * 0.008, p[2] + n.z * 0.008], rot: quatToEuler(n), color: 0xf2f4f6 }); }
    }
    // 
    const phi = i * dphi + dphi / 2;
    for (let k = 0; k < 10; k++) {
      const th = 0.55 + k * 0.2; const p = [-Math.cos(th) * (R + 0.006), Math.sin(th) * Math.cos(phi) * (R + 0.006), Math.sin(th) * Math.sin(phi) * (R + 0.006)];
      b.add(new THREE.BoxGeometry(0.012, 0.07, 0.012), mats.thread, { pos: p, rot: quatToEuler(new THREE.Vector3(p[0], p[1], p[2]).normalize()), color: C.feltBlack });
    }
  }
  // ：（）
  {
    const g = new THREE.SphereGeometry(R - 0.05, 24, 16).toNonIndexed(); flip(g); b.add(g, mats.felt, { color: C.feltCream });
  }
  // （）
  b.sphere(glass, R - 0.32, { seg: 24, rings: 16 });
  // ---- （）
  b.torus(mats.brass, R + 0.012, 0.05, { rot: [0, Math.PI / 2, 0], seg: 48, tube: 8 });
  for (const sx of [-1, 1]) {
    const xr = Math.cos(0.42) * R; const rr = Math.sin(0.42) * R;
    b.torus(mats.brass, rr + 0.012, 0.045, { pos: [sx * xr, 0, 0], rot: [0, Math.PI / 2, 0], seg: 40, tube: 8 });
    // 
    for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; b.add(new THREE.SphereGeometry(0.022, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2), mats.brass, { pos: [sx * (xr + 0.03), Math.cos(a) * (rr + 0.03), Math.sin(a) * (rr + 0.03)], rot: quatToEuler(new THREE.Vector3(sx, 0, 0)) }); }
    // ： +  + 
    b.cyl(mats.glass, rr - 0.02, rr - 0.02, 0.02, { pos: [sx * (xr - 0.06), 0, 0], rot: [0, 0, Math.PI / 2], seg: 28 });
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; b.rod(mats.brass, [sx * (xr - 0.04), 0, 0], [sx * (xr - 0.04), Math.cos(a) * rr, Math.sin(a) * rr], 0.012, { seg: 5 }); }
    // ：
    b.cyl(moon, rr * 0.62, rr * 0.62, 0.03, { pos: [sx * (xr - 0.12), 0, 0], rot: [0, 0, Math.PI / 2], seg: 28 });
    b.cyl(mats.black, rr * 0.52, rr * 0.52, 0.035, { pos: [sx * (xr - 0.118), rr * 0.2, rr * 0.16], rot: [0, 0, Math.PI / 2], seg: 24 });
    b.torus(mats.brass, 0.07, 0.018, { pos: [sx * (xr + 0.03), 0, 0], rot: [0, Math.PI / 2, 0], seg: 14, tube: 6 });
  }
  // （）：
  b.torus(mats.brass, 0.13, 0.028, { pos: [0, R + 0.15, 0], seg: 18, tube: 6 });
  b.cyl(mats.brass, 0.05, 0.07, 0.08, { pos: [0, R + 0.02, 0], seg: 10 });
  // （，）
  for (const [phi, th, col] of [[0.9, 1.2, C.feltRed], [3.6, 1.9, C.feltBlue], [5.1, 1.1, C.feltMustard]]) {
    const p = new THREE.Vector3(-Math.cos(th) * (R + 0.004), Math.sin(th) * Math.cos(phi) * (R + 0.004), Math.sin(th) * Math.sin(phi) * (R + 0.004));
    b.add(new THREE.BoxGeometry(0.3, 0.22, 0.014), mats.felt, { pos: [p.x, p.y, p.z], rot: quatToEuler(p.clone().normalize()), color: col });
  }
  const mesh = b.build(); body.add(mesh);

  root.userData = {
    body, glass, moon, radius: R,
    ringLocal: new THREE.Vector3(0, R + 0.15, 0),
    setGlow(k) { glass.emissiveIntensity = 0.25 + k * 2.4; moon.emissiveIntensity = 0.5 + k * 3.0; },
  };
  return root;
}

const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _Y = new THREE.Vector3(0, 1, 0), _X = new THREE.Vector3(1, 0, 0);
//  Y （ X ） n 
function quatToEuler(n, fromX = false) { _q.setFromUnitVectors(fromX ? _X : _Y, n.clone().normalize()); _e.setFromQuaternion(_q); return [_e.x, _e.y, _e.z]; }
// （）
export function flip(g) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i += 3) {
    for (const a of [p, n, uv]) {
      if (!a) continue; const s = a.itemSize; const arr = a.array;
      for (let k = 0; k < s; k++) { const t = arr[(i + 1) * s + k]; arr[(i + 1) * s + k] = arr[(i + 2) * s + k]; arr[(i + 2) * s + k] = t; }
    }
  }
  for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  return g;
}
