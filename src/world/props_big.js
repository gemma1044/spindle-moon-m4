// ：
import * as THREE from 'three';
import { Builder, C, roundedBox } from './kit.js';
import { sign } from './props.js';
import { mulberry32 } from '../core/util.js';

// ---------------------------------------------------------------- 
//  + （）+ ， facing 
export function bellStand(ctx, o = {}) {
  const { mats } = ctx; const g = new THREE.Group(); const H = o.h ?? 2.0;
  const b = new Builder(mats, 41);
  if (o.post !== false) {
    b.box(mats.wood, 0.12, H + 0.3, 0.12, { pos: [0, (H + 0.3) / 2, 0], grain: 'y', color: C.woodMid, r: 0.014 });
    b.box(mats.wood, 0.5, 0.08, 0.5, { pos: [0, 0.04, 0], grain: 'x', color: C.woodDark, r: 0.012 });
    b.box(mats.wood, 0.1, 0.1, 0.6, { pos: [0, H + 0.2, 0.22], grain: 'z', color: C.woodDark, r: 0.012 });
    b.rod(mats.wood, [0, H - 0.35, 0.03], [0, H + 0.15, 0.4], 0.03, { seg: 6, color: C.woodMid });
  }
  // ：
  const bb = new Builder(mats, 42); const s = o.scale ?? 1;
  const prof = [[0.0, 0.0], [0.05, 0.0], [0.07, -0.03], [0.11, -0.06], [0.13, -0.14], [0.14, -0.22], [0.17, -0.3], [0.2, -0.33], [0.205, -0.345], [0.19, -0.345], [0.16, -0.31], [0.13, -0.22], [0.12, -0.14], [0.1, -0.07], [0.0, -0.05]];
  bb.lathe(mats.brass, prof.map((p) => [p[0] * s, p[1] * s]), { seg: 28 });
  bb.torus(mats.brass, 0.03 * s, 0.008 * s, { pos: [0, 0.02 * s, 0], rot: [Math.PI / 2, 0, 0], seg: 12, tube: 6 });
  bb.cyl(mats.brass, 0.012 * s, 0.012 * s, 0.12 * s, { pos: [0, -0.05 * s, 0], seg: 8 });
  bb.sphere(mats.brass, 0.035 * s, { pos: [0, -0.36 * s, 0], seg: 10, rings: 6 });
  const bell = bb.build(); bell.position.set(0, H + 0.1, o.post !== false ? 0.42 : 0); g.add(bell);
  g.userData.bell = bell; g.userData.bellRest = bell.position.clone();
  g.userData.cols = o.post !== false ? [{ c: [0, (H + 0.3) / 2, 0], h: [0.08, (H + 0.3) / 2, 0.08], material: 'wood' }] : [];
  g.userData.lights = [];
  if (o.label) { const sg = sign(ctx, o.label, { w: 256, h: 256, bg: '#2f3338', color: '#f4efe2', width: 0.34, tin: true }); sg.position.set(0, H - 0.45, 0.07); g.add(sg); }
  return g;
}

// ---------------------------------------------------------------- 
//  +  + （userData.load ）
export function cart(ctx, o = {}) {
  const { mats } = ctx; const g = new THREE.Group(); const b = new Builder(mats, 51);
  const W = o.w ?? 1.1, D = o.d ?? 0.75, H = 0.5;
  // ： + （）
  b.box(mats.tin, W, 0.03, D, { pos: [0, 0.2, 0], color: C.tinDark, r: 0.006 });
  for (const sz of [-1, 1]) { b.box(mats.tin, W, H, 0.02, { pos: [0, 0.2 + H / 2, sz * (D / 2 - 0.01)], color: C.tin, r: 0.005 }); b.rod(mats.tin, [-W / 2, 0.2 + H, sz * (D / 2 - 0.01)], [W / 2, 0.2 + H, sz * (D / 2 - 0.01)], 0.02, { seg: 8 }); }
  for (const sx of [-1, 1]) { b.box(mats.tin, 0.02, H, D - 0.04, { pos: [sx * (W / 2 - 0.01), 0.2 + H / 2, 0], color: C.tin, r: 0.005 }); b.rod(mats.tin, [sx * (W / 2 - 0.01), 0.2 + H, -D / 2], [sx * (W / 2 - 0.01), 0.2 + H, D / 2], 0.02, { seg: 8 }); }
  const rp = []; for (let i = 0; i < 7; i++) { const x = -W / 2 + 0.08 + i * ((W - 0.16) / 6); rp.push([x, 0.2 + H - 0.06, D / 2 + 0.002]); }
  b.rivets(mats.tin, rp, [0, 0, 1], 0.012, 0xe8ebee); b.rivets(mats.tin, rp.map((p) => [p[0], p[1], -p[2]]), [0, 0, -1], 0.012, 0xe8ebee);
  // 
  for (const sx of [-1, 1]) {
    b.rod(mats.tin, [sx * (W / 2 - 0.22), 0.12, -D / 2 - 0.06], [sx * (W / 2 - 0.22), 0.12, D / 2 + 0.06], 0.02, { seg: 8, color: C.tinDark });
    for (const sz of [-1, 1]) {
      const z = sz * (D / 2 + 0.05);
      b.cyl(mats.tin, 0.12, 0.12, 0.05, { pos: [sx * (W / 2 - 0.22), 0.12, z], rot: [Math.PI / 2, 0, 0], seg: 18, color: C.tinDark });
      b.torus(mats.tin, 0.12, 0.014, { pos: [sx * (W / 2 - 0.22), 0.12, z + sz * 0.025], seg: 18, tube: 6 });
      b.cyl(mats.brass, 0.03, 0.03, 0.07, { pos: [sx * (W / 2 - 0.22), 0.12, z], rot: [Math.PI / 2, 0, 0], seg: 8 });
    }
  }
  // （）
  b.box(mats.tin, 0.04, 0.5, 0.04, { pos: [0, 0.2 + H + 0.25, -D / 2 + 0.06], color: C.tinDark });
  b.box(mats.tin, 0.04, 0.5, 0.04, { pos: [0, 0.2 + H + 0.25, D / 2 - 0.06], color: C.tinDark });
  b.torus(mats.brass, 0.14, 0.022, { pos: [0, 0.2 + H + 0.42, 0], rot: [Math.PI / 2, 0, 0], seg: 20, tube: 8 });
  b.cyl(mats.tin, 0.05, 0.05, D - 0.08, { pos: [0, 0.2 + H + 0.42, 0], rot: [Math.PI / 2, 0, 0], seg: 10, color: C.tinDark });
  g.add(b.build());
  // （）
  if (o.chalk) { const sg = sign(ctx, o.chalk, { w: 512, h: 256, bg: '#3b3f44', color: '#f4efe2', width: 0.7, tin: true }); sg.position.set(0, 0.2 + H / 2, D / 2 + 0.012); g.add(sg); }
  // 
  const load = new THREE.Group(); load.position.set(0, 0.22, 0); g.add(load); g.userData.load = load;
  g.userData.cols = [{ c: [0, 0.47, 0], h: [W / 2, 0.47, D / 2 + 0.06], material: 'tin', tag: 'cart' }];
  g.userData.lights = [];
  return g;
}

// ： + 
export function railTrack(ctx, a, b, o = {}) {
  const { mats } = ctx; const bd = new Builder(mats, 52); const A = new THREE.Vector3().copy(a), B = new THREE.Vector3().copy(b);
  const len = A.distanceTo(B); const d = B.clone().sub(A).normalize(); const side = new THREE.Vector3(-d.z, 0, d.x); const gw = o.gauge ?? 0.74;
  for (const s of [-1, 1]) bd.rod(mats.tin, [A.x + side.x * gw / 2 * s, A.y - 0.1, A.z + side.z * gw / 2 * s], [B.x + side.x * gw / 2 * s, B.y - 0.1, B.z + side.z * gw / 2 * s], 0.022, { seg: 6, color: C.tinDark });
  const n = Math.max(2, Math.round(len / 0.42));
  for (let i = 0; i <= n; i++) { const p = A.clone().lerp(B, i / n); bd.box(mats.wood, 0.1, 0.04, gw + 0.24, { pos: [p.x, p.y - 0.13, p.z], rot: [0, Math.atan2(-d.z, d.x), 0], grain: 'z', color: C.woodDark, r: 0.008 }); }
  // 
  for (const p of [A, B]) bd.box(mats.tin, 0.12, 0.22, gw + 0.2, { pos: [p.x, p.y - 0.02, p.z], rot: [0, Math.atan2(-d.z, d.x), 0], color: C.paintRed, r: 0.02 });
  return bd.build();
}

// ---------------------------------------------------------------- 
// ： +  + ；userData.shell （），userData.glow 
export function bladder(ctx, o = {}) {
  const { mats } = ctx; const g = new THREE.Group(); const R = o.r ?? 0.42; const b = new Builder(mats, 61);
  const col = o.color ?? C.feltMustard;
  const sg = new THREE.SphereGeometry(R, 24, 16); const p = sg.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const a = Math.atan2(z, x); const k = 1 + 0.035 * Math.cos(a * 6) * (1 - Math.abs(y / R)); p.setXYZ(i, x * k, y * 1.08, z * k); }
  sg.computeVertexNormals();
  b.add(sg, mats.felt, { color: col, mottle: 0.08 });
  // 
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + Math.PI / 6; const pts = []; for (let j = 1; j < 12; j++) { const t = (j / 12) * Math.PI; const r = R * 1.0 * Math.sin(t) * 1.0 + 0.004; pts.push([Math.cos(a) * r, Math.cos(t) * R * 1.08, Math.sin(a) * r]); } for (let j = 0; j < pts.length - 1; j++) b.stitches(mats.thread, pts[j], pts[j + 1], { pitch: 0.05, r: 0.004, color: 0x2a2422 }); }
  // 
  b.box(mats.felt, 0.2, 0.16, 0.012, { pos: [R * 0.55, R * 0.35, R * 0.62], rot: [0.5, 0.7, 0.2], color: o.patch ?? C.feltRed, r: 0.005 });
  // 
  b.cyl(mats.felt, 0.05, 0.09, 0.12, { pos: [0, R * 1.08 + 0.05, 0], seg: 10, color: col });
  b.torus(mats.thread, 0.055, 0.01, { pos: [0, R * 1.08 + 0.02, 0], rot: [Math.PI / 2, 0, 0], seg: 12, tube: 5, color: 0x2a2422 });
  b.rod(mats.thread, [0, R * 1.08 + 0.08, 0], [0, R * 1.08 + 0.3, 0], 0.006, { seg: 5, color: 0x2a2422 });
  const shell = b.build(); g.add(shell);
  const glow = new THREE.MeshStandardMaterial({ color: 0xfff3c8, emissive: o.glowColor ?? 0xffd27a, emissiveIntensity: o.lit ? 2.0 : 0.0, roughness: 0.4, transparent: true, opacity: 0.0, depthWrite: false });
  const core = new THREE.Mesh(new THREE.SphereGeometry(R * 0.55, 14, 10), glow); g.add(core);
  g.userData.shell = shell; g.userData.core = core; g.userData.glow = glow; g.userData.R = R;
  g.userData.lights = [{ pos: [0, 0, 0], color: o.glowColor ?? 0xffd27a, intensity: 0, distance: 7, layer: o.layer, flicker: 0.15, glass: null, kind: 'bladder' }];
  g.userData.cols = [];
  return g;
}

// ---------------------------------------------------------------- 
export function lander(ctx) {
  const { mats } = ctx; const g = new THREE.Group(); const b = new Builder(mats, 71); const Y0 = 1.05;
  const prof = [[0.0, 0.0], [0.85, 0.03], [1.22, 0.45], [1.32, 1.1], [1.22, 1.85], [0.86, 2.55], [0.36, 2.95], [0.0, 3.0]];
  b.lathe(mats.tin, prof.map((p) => [p[0], p[1] + Y0]), { seg: 36, color: C.tin });
  // 
  const band = [[1.335, 1.0], [1.345, 1.25], [1.31, 1.55], [1.27, 1.8]]; b.lathe(mats.paint, band.map((p) => [p[0] + 0.006, p[1] + Y0]), { seg: 36, color: C.paintRed });
  //  + 
  for (const [r, y] of [[1.23, 0.45], [1.335, 1.1], [1.23, 1.85], [0.87, 2.55]]) {
    b.torus(mats.tin, r + 0.005, 0.022, { pos: [0, y + Y0, 0], rot: [Math.PI / 2, 0, 0], seg: 36, tube: 6, color: C.tinDark });
    for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; b.add(new THREE.SphereGeometry(0.016, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2), mats.tin, { pos: [Math.cos(a) * (r + 0.004), y + Y0 + 0.06, Math.sin(a) * (r + 0.004)], rot: [0, -a, -Math.PI / 2], color: 0xeef1f4 }); }
  }
  // 
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3; b.rod(mats.tin, [Math.cos(a) * 1.24, Y0 + 0.45, Math.sin(a) * 1.24], [Math.cos(a) * 1.335, Y0 + 1.1, Math.sin(a) * 1.335], 0.016, { seg: 6, color: C.tinDark }); b.rod(mats.tin, [Math.cos(a) * 1.335, Y0 + 1.1, Math.sin(a) * 1.335], [Math.cos(a) * 1.24, Y0 + 1.85, Math.sin(a) * 1.24], 0.016, { seg: 6, color: C.tinDark }); b.rod(mats.tin, [Math.cos(a) * 1.24, Y0 + 1.85, Math.sin(a) * 1.24], [Math.cos(a) * 0.88, Y0 + 2.55, Math.sin(a) * 0.88], 0.016, { seg: 6, color: C.tinDark }); }
  // （ +X）
  b.torus(mats.brass, 0.3, 0.045, { pos: [1.2, Y0 + 1.95, 0], rot: [0, Math.PI / 2, 0], seg: 24, tube: 8 });
  b.cyl(mats.glass, 0.29, 0.29, 0.02, { pos: [1.2, Y0 + 1.95, 0], rot: [0, 0, Math.PI / 2], seg: 24 });
  b.cyl(mats.black, 0.3, 0.3, 0.02, { pos: [1.12, Y0 + 1.95, 0], rot: [0, 0, Math.PI / 2], seg: 24 });
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; b.add(new THREE.SphereGeometry(0.014, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2), mats.brass, { pos: [1.235, Y0 + 1.95 + Math.cos(a) * 0.3, Math.sin(a) * 0.3], rot: [0, 0, -Math.PI / 2] }); }
  // （ +X ）
  b.box(mats.paint, 0.06, 0.95, 0.7, { pos: [1.3, Y0 + 0.95, 0], rot: [0, 0, 0.06], color: C.paintCream, r: 0.03 });
  b.torus(mats.brass, 0.09, 0.016, { pos: [1.34, Y0 + 0.95, 0.2], rot: [0, Math.PI / 2, 0], seg: 14, tube: 6 });
  for (const y of [0.62, 1.28]) b.box(mats.brass, 0.05, 0.1, 0.07, { pos: [1.33, Y0 + y, -0.33], r: 0.01 });
  // 
  for (const sz of [-0.2, 0.2]) b.rod(mats.tin, [1.42, Y0 + 0.5, sz], [2.25, 0.02, sz], 0.016, { seg: 6, color: C.tinDark });
  for (let i = 0; i < 6; i++) { const t = (i + 0.5) / 6; b.rod(mats.tin, [1.42 + 0.83 * t, Y0 + 0.5 - (Y0 + 0.48) * t, -0.2], [1.42 + 0.83 * t, Y0 + 0.5 - (Y0 + 0.48) * t, 0.2], 0.013, { seg: 6 }); }
  //  + 
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2; const cx = Math.cos(a), sz = Math.sin(a);
    b.rod(mats.tin, [cx * 1.1, Y0 + 0.7, sz * 1.1], [cx * 2.45, 0.14, sz * 2.45], 0.045, { seg: 8, color: C.tin });
    b.rod(mats.tin, [cx * 1.0, Y0 + 0.15, sz * 1.0], [cx * 2.0, 0.3, sz * 2.0], 0.03, { seg: 8, color: C.tinDark });
    b.rod(mats.tin, [cx * 1.1, Y0 + 0.7, sz * 1.1], [cx * 1.9, 0.5, sz * 1.9], 0.025, { seg: 6, color: C.tinDark });
    b.lathe(mats.tin, [[0, 0.0], [0.42, 0.0], [0.44, 0.04], [0.3, 0.1], [0.08, 0.14], [0, 0.14]], { pos: [cx * 2.45, 0.0, sz * 2.45], seg: 20, color: 0xe9cf8a });
    b.sphere(mats.brass, 0.07, { pos: [cx * 2.45, 0.16, sz * 2.45], seg: 10, rings: 6 });
  }
  // 
  b.lathe(mats.tin, [[0.25, 0.0], [0.3, -0.1], [0.55, -0.5], [0.52, -0.5], [0.28, -0.12], [0.22, 0.0]], { pos: [0, Y0 + 0.05, 0], seg: 24, color: C.tinDark });
  // ： +  + 
  b.rod(mats.brass, [0, Y0 + 3.0, 0], [0, Y0 + 4.1, 0], 0.018, { seg: 6 });
  b.sphere(mats.brass, 0.05, { pos: [0, Y0 + 4.1, 0], seg: 10, rings: 6 });
  b.rod(mats.brass, [-0.5, Y0 + 2.5, -0.4], [-0.9, Y0 + 3.7, -0.7], 0.012, { seg: 6 });
  b.extrude(mats.felt, [[0, 0], [0.7, 0.14], [0, 0.32]], 0.02, { pos: [-0.9, Y0 + 3.35, -0.7], rot: [0, 0.8, 0], color: C.feltRed, bevel: 0.004 });
  b.stitches(mats.thread, [-0.88, Y0 + 3.38, -0.69], [-0.5, Y0 + 3.46, -0.36], { pitch: 0.05, r: 0.004 });
  // （）
  for (let i = 0; i < 5; i++) { const a = 2.1 + i * 0.5; b.box(mats.tin, 0.5, 0.42, 0.012, { pos: [Math.cos(a) * 1.31, Y0 + 0.72, Math.sin(a) * 1.31], rot: [0, -a + Math.PI / 2, (i % 2 ? 0.08 : -0.06)], color: 0xe8c66a, r: 0.004, mottle: 0.2 }); }
  g.add(b.build());
  // （，）
  const lamp = new Builder(mats, 72);
  lamp.box(mats.tin, 0.2, 0.16, 0.2, { pos: [1.05, Y0 + 2.3, 0.75], color: C.tinDark, r: 0.03 });
  const glass = mats.lampGlassCold.clone();
  lamp.cyl(glass, 0.07, 0.07, 0.03, { pos: [1.16, Y0 + 2.28, 0.75], rot: [0, 0, Math.PI / 2], seg: 14 });
  g.add(lamp.build());
  g.userData.lights = [{ pos: [1.5, Y0 + 2.2, 0.8], color: 0xcfe2ff, intensity: 7, distance: 12, layer: 1, flicker: 0.04, glass, circuit: 'lander' }];
  g.userData.cols = [];
  return g;
}

// ---------------------------------------------------------------- 
//  3 ： + （）+  + 
export function lantern(ctx, o = {}) {
  const { mats } = ctx; const g = new THREE.Group(); const R = o.r ?? 1.5;
  const b = new Builder(mats, 81);
  const glass = new THREE.MeshStandardMaterial({ color: 0xfff4d6, emissive: 0xffc46a, emissiveIntensity: 0.0, roughness: 0.35, metalness: 0, side: THREE.DoubleSide });
  b.sphere(glass, R * 0.93, { seg: 32, rings: 20 });
  // 
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; b.torus(mats.tin, R * 0.96, 0.035, { rot: [0, a, 0], seg: 40, tube: 6, color: C.tin }); }
  // 
  for (const lat of [-0.9, -0.55, 0.55, 0.9]) { const rr = Math.sqrt(1 - lat * lat) * R * 0.96; b.torus(mats.tin, rr, 0.03, { pos: [0, lat * R, 0], rot: [Math.PI / 2, 0, 0], seg: 36, tube: 6, color: C.tinDark }); }
  //  + 
  b.torus(mats.brass, R * 0.985, 0.06, { rot: [Math.PI / 2, 0, 0], seg: 48, tube: 8 });
  for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2; b.add(new THREE.SphereGeometry(0.028, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2), mats.brass, { pos: [Math.cos(a) * R * 1.03, 0, Math.sin(a) * R * 1.03], rot: [0, -a, -Math.PI / 2] }); }
  // 
  for (const s of [-1, 1]) { b.cyl(mats.tin, R * 0.26, R * 0.4, 0.12, { pos: [0, s * R * 0.93, 0], rot: [s > 0 ? 0 : Math.PI, 0, 0], seg: 20, color: C.tin }); b.cyl(mats.brass, 0.07, 0.1, 0.16, { pos: [0, s * R * 1.0, 0], rot: [s > 0 ? 0 : Math.PI, 0, 0], seg: 12 }); }
  // （）
  b.torus(mats.brass, 0.2, 0.035, { pos: [0, 0, R * 1.06], seg: 20, tube: 8 });
  b.box(mats.brass, 0.16, 0.1, 0.1, { pos: [0, 0, R * 0.98], r: 0.02 });
  // 
  b.rod(mats.brass, [0, -R * 0.8, 0], [0, R * 0.8, 0], 0.03, { seg: 6 });
  const shell = b.build(); g.add(shell);
  g.userData.glass = glass; g.userData.R = R; g.userData.shell = shell;
  g.userData.lights = [{ pos: [0, 0, 0], color: 0xffcf8a, intensity: 0, distance: 26, layer: 4, flicker: 0.05, glass: null, kind: 'lantern' }];
  g.userData.cols = [];
  return g;
}

// ---------------------------------------------------------------- 
export function seat(ctx, o = {}) {
  const { mats } = ctx; const b = new Builder(mats, 91); const col = o.color ?? C.feltRed;
  for (const sx of [-0.24, 0.24]) { b.box(mats.wood, 0.05, 0.45, 0.05, { pos: [sx, 0.225, 0.18], grain: 'y', color: C.woodDark }); b.box(mats.wood, 0.05, 0.95, 0.05, { pos: [sx, 0.475, -0.2], rot: [-0.1, 0, 0], grain: 'y', color: C.woodDark }); b.box(mats.wood, 0.05, 0.04, 0.46, { pos: [sx, 0.44, 0], grain: 'z', color: C.woodDark }); }
  b.box(mats.felt, 0.5, 0.09, 0.44, { pos: [0, 0.5, 0.02], color: col, r: 0.03, mottle: 0.08 });
  b.box(mats.felt, 0.5, 0.46, 0.08, { pos: [0, 0.82, -0.2], rot: [-0.12, 0, 0], color: col, r: 0.03, mottle: 0.08 });
  b.stitches(mats.thread, [-0.2, 0.548, 0.2], [0.2, 0.548, 0.2], { pitch: 0.05, r: 0.004, color: 0x2a2422 });
  if (o.flip) { /*  */ }
  const g = b.build(); g.userData.cols = [{ c: [0, 0.45, 0], h: [0.28, 0.45, 0.26], material: 'felt' }]; g.userData.lights = [];
  return g;
}

// ---------------------------------------------------------------- 
//  + （ cradles ）+ userData.cradle = （）
export function beacon(ctx) {
  const { mats } = ctx; const g = new THREE.Group(); const b = new Builder(mats, 95);
  // ：/
  b.cyl(mats.tin, 2.3, 2.5, 0.3, { pos: [0, 0.15, 0], seg: 28, color: C.tinDark });
  b.cyl(mats.paint, 1.9, 2.05, 0.3, { pos: [0, 0.45, 0], seg: 28, color: C.paintNavy });
  b.cyl(mats.tin, 1.5, 1.65, 0.25, { pos: [0, 0.72, 0], seg: 28, color: C.tin });
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; b.add(new THREE.SphereGeometry(0.03, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2), mats.tin, { pos: [Math.cos(a) * 2.4, 0.3, Math.sin(a) * 2.4] }); }
  // ：， + 
  const prof = [[1.05, 0.85], [0.85, 2.2], [0.72, 3.8], [0.78, 5.0], [1.0, 5.4]];
  b.lathe(mats.paint, prof, { seg: 28, color: C.paintCream });
  for (const [r, y] of [[0.87, 2.2], [0.73, 3.8], [0.99, 5.35]]) b.torus(mats.tin, r + 0.01, 0.035, { pos: [0, y, 0], rot: [Math.PI / 2, 0, 0], seg: 28, tube: 6, color: C.tinDark });
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; b.rod(mats.tin, [Math.cos(a) * 1.06, 0.85, Math.sin(a) * 1.06], [Math.cos(a) * 0.86, 2.2, Math.sin(a) * 0.86], 0.02, { seg: 5, color: C.tinDark }); b.rod(mats.tin, [Math.cos(a) * 0.86, 2.2, Math.sin(a) * 0.86], [Math.cos(a) * 0.73, 3.8, Math.sin(a) * 0.73], 0.02, { seg: 5, color: C.tinDark }); b.rod(mats.tin, [Math.cos(a) * 0.73, 3.8, Math.sin(a) * 0.73], [Math.cos(a) * 0.79, 5.0, Math.sin(a) * 0.79], 0.02, { seg: 5, color: C.tinDark }); }
  // （）
  b.box(mats.paint, 0.6, 1.1, 0.06, { pos: [0, 1.45, 1.0], rot: [-0.12, 0, 0], color: C.paintRed, r: 0.02 });
  b.torus(mats.brass, 0.05, 0.012, { pos: [0.18, 1.45, 1.04], rot: [-0.12, 0, 0], seg: 12, tube: 5 });
  // ： + 
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + Math.PI / 4; const cx = Math.cos(a), sz = Math.sin(a); b.rod(mats.brass, [cx * 0.95, 5.4, sz * 0.95], [cx * 1.75, 6.2, sz * 1.75], 0.06, { seg: 8 }); b.rod(mats.brass, [cx * 1.75, 6.2, sz * 1.75], [cx * 1.62, 7.1, sz * 1.62], 0.05, { seg: 8 }); b.sphere(mats.brass, 0.1, { pos: [cx * 1.62, 7.1, sz * 1.62], seg: 10, rings: 6 }); }
  b.torus(mats.brass, 1.72, 0.05, { pos: [0, 6.2, 0], rot: [Math.PI / 2, 0, 0], seg: 36, tube: 8 });
  //  + 
  b.rod(mats.brass, [0, 5.4, 0], [0, 6.0, 0], 0.05, { seg: 8 });
  const g2 = b.build(); g.add(g2);
  g.userData.cradle = new THREE.Vector3(0, 7.5, 0);
  g.userData.cols = [{ c: [0, 2.7, 0], h: [1.0, 2.7, 1.0], material: 'tin' }, { c: [0, 0.4, 0], h: [2.4, 0.4, 2.4], material: 'tin' }];
  g.userData.lights = [];
  return g;
}

// ---------------------------------------------------------------- （）
export function zoetrope(ctx, o = {}) {
  const { mats } = ctx; const g = new THREE.Group(); const R = o.r ?? 0.7, H = o.h ?? 1.1; const b = new Builder(mats, 97);
  b.cyl(mats.tin, R, R, 0.04, { pos: [0, 0.02, 0], seg: 28, color: C.tinDark });
  b.cyl(mats.paint, R, R, H, { pos: [0, H / 2 + 0.04, 0], seg: 28, open: true, color: C.paintNavy });
  b.torus(mats.brass, R, 0.03, { pos: [0, H + 0.04, 0], rot: [Math.PI / 2, 0, 0], seg: 28, tube: 6 });
  b.torus(mats.brass, R, 0.03, { pos: [0, 0.05, 0], rot: [Math.PI / 2, 0, 0], seg: 28, tube: 6 });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; b.box(mats.black, 0.14, 0.2, 0.01, { pos: [Math.cos(a) * (R + 0.002), H - 0.08, Math.sin(a) * (R + 0.002)], rot: [0, -a + Math.PI / 2, 0], r: 0.002 }); }
  const drum = b.build(); g.add(drum);
  // （）
  const ib = new Builder(mats, 98); const cols = [C.paper, C.paperPink, C.paperBlue];
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; ib.box(mats.paper, 0.2, 0.42, 0.006, { pos: [Math.cos(a) * R * 0.72, H / 2 + 0.1, Math.sin(a) * R * 0.72], rot: [0, -a + Math.PI / 2, 0], color: cols[i % 3], r: 0.002 }); }
  const inner = ib.build(); g.add(inner);
  const glass = mats.lampGlass.clone();
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), glass); bulb.position.y = H * 0.4; g.add(bulb);
  g.userData.inner = inner; g.userData.drum = drum;
  g.userData.lights = [{ pos: [0, H * 0.45, 0], color: 0xffb86b, intensity: 6, distance: 8, layer: o.layer ?? 4, flicker: 0.1, glass, circuit: o.circuit || 'finale' }];
  g.userData.cols = [{ c: [0, H / 2, 0], h: [R, H / 2, R], material: 'tin' }];
  return g;
}
