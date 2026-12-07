// ： UV Builder（ + ）
//  Builder ：，
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';
import { mulberry32 } from '../core/util.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _n = new THREE.Vector3();
const X = new THREE.Vector3(1, 0, 0);

export function roundedBox(w, h, d, r = 0.02, seg = 2) {
  r = Math.max(0.0005, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4));
  const g = new THREE.BoxGeometry(w, h, d, seg, seg, seg);
  const pos = g.attributes.position, nor = g.attributes.normal;
  const ix = w / 2 - r, iy = h / 2 - r, iz = d / 2 - r;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const cx = Math.max(-ix, Math.min(ix, x)), cy = Math.max(-iy, Math.min(iy, y)), cz = Math.max(-iz, Math.min(iz, z));
    let dx = x - cx, dy = y - cy, dz = z - cz; const len = Math.hypot(dx, dy, dz) || 1;
    dx /= len; dy /= len; dz /= len;
    pos.setXYZ(i, cx + dx * r, cy + dy * r, cz + dz * r); nor.setXYZ(i, dx, dy, dz);
  }
  return g;
}

//  UV：；uAxis 
export function projectUV(geo, tile = 1, uAxis = null) {
  const p = geo.attributes.position; const n = p.count;
  const uv = new Float32Array(n * 2);
  const inv = 1 / tile;
  for (let i = 0; i < n; i += 3) {
    _a.fromBufferAttribute(p, i); _b.fromBufferAttribute(p, i + 1); _c.fromBufferAttribute(p, i + 2);
    _n.subVectors(_b, _a).cross(_p.subVectors(_c, _a));
    const ax = Math.abs(_n.x), ay = Math.abs(_n.y), az = Math.abs(_n.z);
    for (let k = 0; k < 3; k++) {
      const x = p.getX(i + k), y = p.getY(i + k), z = p.getZ(i + k);
      let u, v;
      if (ax >= ay && ax >= az) { if (uAxis === 'y') { u = y; v = z; } else if (uAxis === 'z') { u = z; v = y; } else { u = z; v = y; } }
      else if (ay >= az) { if (uAxis === 'z') { u = z; v = x; } else { u = x; v = z; } }
      else { if (uAxis === 'y') { u = y; v = x; } else { u = x; v = y; } }
      uv[(i + k) * 2] = u * inv; uv[(i + k) * 2 + 1] = v * inv;
    }
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

const _col = new THREE.Color();
// （sRGB）→ ，
export function hexToRgb(hex, k = 1) { _col.set(hex); return [_col.r * k, _col.g * k, _col.b * k]; }

//  → （）
export function tint(geo, color) {
  const n = geo.attributes.position.count; const arr = new Float32Array(n * 3);
  if (typeof color === 'string' || typeof color === 'number') { const [r, g, b] = hexToRgb(color); for (let i = 0; i < n; i++) { arr[i * 3] = r; arr[i * 3 + 1] = g; arr[i * 3 + 2] = b; } }
  else { for (let i = 0; i < n; i++) { arr[i * 3] = color[0]; arr[i * 3 + 1] = color[1]; arr[i * 3 + 2] = color[2]; } }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}

// （），
export function mottle(geo, amount = 0.06, seed = 1) {
  const p = geo.attributes.position, c = geo.attributes.color; const rng = mulberry32(seed);
  const sx = 2 + rng() * 3, sy = 2 + rng() * 3, sz = 2 + rng() * 3, ph = rng() * 6;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 1 + amount * (Math.sin(x * sx + ph) * Math.cos(y * sy + ph * 1.7) + Math.sin(z * sz + ph * 0.6)) * 0.5;
    c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k);
  }
  return geo;
}

// ： NaN/Infinity （ExtrudeGeometry  NaN），
// ， NaN 
function sanitize(g) {
  const p = g.attributes.position.array, n = g.attributes.normal ? g.attributes.normal.array : null;
  const uv = g.attributes.uv ? g.attributes.uv.array : null;
  let bad = 0;
  for (let i = 0; i < p.length; i++) if (!Number.isFinite(p[i])) { bad++; break; }
  if (n) for (let i = 0; i < n.length; i++) if (!Number.isFinite(n[i])) { bad++; break; }
  if (!bad) return g;
  const tri = p.length / 9;
  const keep = new Uint8Array(tri);
  let kept = 0;
  for (let t = 0; t < tri; t++) {
    let ok = true;
    for (let k = 0; k < 9; k++) if (!Number.isFinite(p[t * 9 + k])) { ok = false; break; }
    if (ok && n) for (let k = 0; k < 9; k++) if (!Number.isFinite(n[t * 9 + k])) { ok = false; break; }
    if (ok) { keep[t] = 1; kept++; }
  }
  if (kept === tri) return g;
  const np = new Float32Array(kept * 9), nn = n ? new Float32Array(kept * 9) : null, nu = uv ? new Float32Array(kept * 6) : null;
  let w = 0;
  for (let t = 0; t < tri; t++) {
    if (!keep[t]) continue;
    for (let k = 0; k < 9; k++) { np[w * 9 + k] = p[t * 9 + k]; if (nn) nn[w * 9 + k] = n[t * 9 + k]; }
    if (nu) for (let k = 0; k < 6; k++) nu[w * 6 + k] = uv[t * 6 + k];
    w++;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(np, 3));
  if (nn) out.setAttribute('normal', new THREE.BufferAttribute(nn, 3));
  if (nu) out.setAttribute('uv', new THREE.BufferAttribute(nu, 2));
  g.dispose();
  return out;
}

export class Builder {
  constructor(mats, seed = 1) { this.mats = mats; this.bins = new Map(); this.rng = mulberry32(seed); }
  // o: {pos, rot[3], scale, color, uv:'box'|'keep', grain:'x'|'y'|'z', mottle}
  add(geo, mat, o = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo;
    if (g !== geo) geo.dispose();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
    const sc = o.scale; if (sc !== undefined) { if (typeof sc === 'number') _s.set(sc, sc, sc); else _s.set(sc[0], sc[1], sc[2]); } else _s.set(1, 1, 1);
    const r = o.rot || [0, 0, 0]; _e.set(r[0], r[1], r[2]); _q.setFromEuler(_e);
    const p = o.pos || [0, 0, 0]; _p.set(p[0], p[1], p[2]);
    _m.compose(_p, _q, _s);
    if (o.matrix) _m.premultiply(o.matrix);
    g.applyMatrix4(_m);
    g = sanitize(g);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (o.uv !== 'keep') projectUV(g, mat.userData.tile || 0.5, o.grain || null);
    tint(g, o.color ?? 0xffffff);
    if (o.mottle) mottle(g, o.mottle, Math.floor(this.rng() * 1e6));
    if (!this.bins.has(mat)) this.bins.set(mat, []);
    this.bins.get(mat).push(g);
    return this;
  }
  box(mat, w, h, d, o = {}) { return this.add(roundedBox(w, h, d, o.r ?? Math.min(w, h, d) * 0.12, o.seg ?? 2), mat, o); }
  cyl(mat, rTop, rBot, h, o = {}) { return this.add(new THREE.CylinderGeometry(rTop, rBot, h, o.seg ?? 20, 1, !!o.open), mat, o); }
  sphere(mat, r, o = {}) { return this.add(new THREE.SphereGeometry(r, o.seg ?? 16, o.rings ?? Math.max(6, Math.round((o.seg ?? 16) * 0.6)), 0, Math.PI * 2, o.phi ?? 0, o.theta ?? Math.PI), mat, o); }
  torus(mat, R, r, o = {}) { return this.add(new THREE.TorusGeometry(R, r, o.tube ?? 8, o.seg ?? 24, o.arc ?? Math.PI * 2), mat, o); }
  lathe(mat, pts, o = {}) { return this.add(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), o.seg ?? 24), mat, o); }
  // （），shape  [[x,y],...]
  extrude(mat, shape, depth, o = {}) {
    let s;
    if (shape && typeof shape.getPoints === 'function') s = shape;            // THREE.Shape
    else { s = new THREE.Shape(); shape.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]))); s.closePath(); }
    if (o.holes) for (const h of o.holes) { const hp = new THREE.Path(); h.forEach((p, i) => (i ? hp.lineTo(p[0], p[1]) : hp.moveTo(p[0], p[1]))); hp.closePath(); s.holes.push(hp); }
    const bev = o.bevel ?? 0.008;
    const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.0005, depth - bev * 2), bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: o.bevelSeg ?? 2, curveSegments: o.curveSeg ?? 8 });
    g.translate(0, 0, -(depth - bev * 2) / 2);
    return this.add(g, mat, { uv: 'keep', ...o });
  }
  // （）
  rod(mat, a, b, r, o = {}) {
    _a.set(a[0], a[1], a[2]); _b.set(b[0], b[1], b[2]); const len = _a.distanceTo(_b); if (len < 1e-5) return this;
    _c.subVectors(_b, _a).normalize(); _q.setFromUnitVectors(X, _c); _e.setFromQuaternion(_q);
    const g = new THREE.CylinderGeometry(o.r2 ?? r, r, len, o.seg ?? 8, 1, false); g.rotateZ(-Math.PI / 2);
    return this.add(g, mat, { pos: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], rot: [_e.x, _e.y, _e.z], color: o.color, grain: o.grain });
  }
  // ： pts（[x,y,z]），axis 
  rivets(mat, pts, axis = [0, 0, 1], r = 0.012, color = 0xffffff) {
    _a.set(axis[0], axis[1], axis[2]).normalize(); _q.setFromUnitVectors(X, _a); _e.setFromQuaternion(_q);
    for (const p of pts) this.add(new THREE.SphereGeometry(r, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2), mat, { pos: p, rot: [_e.x, _e.y, _e.z], scale: [1, 1, 0.55], color });
    return this;
  }
  // ：a→b 
  stitches(mat, a, b, o = {}) {
    _a.set(a[0], a[1], a[2]); _b.set(b[0], b[1], b[2]); const len = _a.distanceTo(_b); const n = Math.max(1, Math.round(len / (o.pitch ?? 0.035)));
    _c.subVectors(_b, _a).normalize(); _q.setFromUnitVectors(X, _c); _e.setFromQuaternion(_q);
    const sl = (o.pitch ?? 0.035) * (o.duty ?? 0.6), r = o.r ?? 0.004;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n; const p = _p.lerpVectors(_a, _b, t);
      this.add(roundedBox(sl, r * 2, r * 2, r, 1), mat, { pos: [p.x, p.y, p.z], rot: [_e.x, _e.y, _e.z], color: o.color ?? 0xf3e6c4 });
    }
    return this;
  }
  build(o = {}) {
    const group = new THREE.Group();
    for (const [mat, list] of this.bins) {
      const g = list.length === 1 ? list[0] : mergeGeometries(list, false);
      if (!g) continue;
      if (list.length > 1) list.forEach((x) => x.dispose());
      g.computeBoundingSphere(); g.computeBoundingBox();
      const mesh = new THREE.Mesh(g, mat);
      mesh.castShadow = o.cast !== false && !mat.transparent; mesh.receiveShadow = o.receive !== false;
      group.add(mesh);
    }
    this.bins.clear();
    return group;
  }
}

// （）
export const C = {
  feltRed: 0x9c3b34, feltBlue: 0x35557a, feltMustard: 0xc59a3a, feltGreen: 0x4f6b4a, feltCream: 0xe6d9b8, feltGrey: 0x8b8a86, feltBlack: 0x2a2726,
  feltPink: 0xc98a8a, feltTeal: 0x3f7a78, feltPurple: 0x5d4a72,
  woodLight: 0xd9b88a, woodMid: 0xa87d52, woodDark: 0x6e4c30, woodRed: 0x8a4a34,
  tin: 0xdfe3e6, tinDark: 0x8e9499, tinBlue: 0x9fb4c4,
  brass: 0xffffff, brassDark: 0xb89a6a,
  paintCream: 0xe9dcc0, paintRed: 0xa8402f, paintTeal: 0x3d7672, paintMustard: 0xcaa03c, paintNavy: 0x2c3a55, paintWhite: 0xf2efe6,
  paper: 0xf0e6cc, paperGrey: 0xcfc8ba, paperBlue: 0xa9bccb, paperPink: 0xe2b8a8,
  rubber: 0x3a3a3c, rubberRed: 0x7a2f2a,
  wax: 0xf4e6c0, waxRed: 0xb5382c,
  thread: 0xf2ead8, threadGold: 0xe7b84a, threadRed: 0xb8433a,
};
