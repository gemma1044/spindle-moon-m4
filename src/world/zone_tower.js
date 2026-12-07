//  C（）： —— 22 （）；
// （） 4 ；，
import * as THREE from 'three';
import { LAYOUT, LAYER } from '../config.js';
import { Builder, C, roundedBox } from './kit.js';
import { wall, wallLamp, chalkDecal, sign } from './props.js';
import { place, solid } from './place.js';
import { mulberry32 } from '../core/util.js';
import { LANTERN_PATH, SPIRAL_N, LANTERN_R, SWITCHES } from './track.js';
import { rails } from './rails.js';
import { buildLantern, flip } from './lantern.js';

const TAU = Math.PI * 2;
const M4 = () => new THREE.Matrix4();
const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);

// ： +  +  + （+z ）
function wallBell(ctx, label, color) {
  const { mats } = ctx; const g = new THREE.Group();
  const b = new Builder(mats, 400 + label.length * 7);
  b.box(mats.wood, 0.12, 0.12, 0.78, { pos: [0, 0.42, 0.36], grain: 'z', color: C.woodDark, r: 0.015 });
  b.rod(mats.wood, [0, 0.02, 0.02], [0, 0.38, 0.56], 0.035, { seg: 6, color: C.woodMid });
  b.box(mats.tin, 0.22, 0.5, 0.03, { pos: [0, 0.2, 0.02], color: C.tinDark, r: 0.008 });
  // 
  b.extrude(mats.felt, [[0, 0], [0.36, 0], [0, -0.24]], 0.012, { pos: [0.07, 0.34, 0.2], rot: [0, 0, 0], color, bevel: 0.002 });
  const pivot = new THREE.Group(); pivot.position.set(0, 0.36, 0.6);
  const bb = new Builder(mats, 410);
  bb.lathe(mats.brass, [[0.0, 0], [0.06, -0.01], [0.11, -0.08], [0.14, -0.22], [0.19, -0.33], [0.27, -0.42], [0.285, -0.44], [0.26, -0.44], [0.18, -0.34], [0.13, -0.22], [0.10, -0.09], [0.0, -0.03]], { seg: 22 });
  bb.sphere(mats.brass, 0.055, { pos: [0, -0.4, 0], seg: 8, rings: 6 });
  bb.rod(mats.brass, [0, -0.05, 0], [0, -0.38, 0], 0.012, { seg: 5 });
  bb.torus(mats.brass, 0.03, 0.01, { pos: [0, 0.03, 0], seg: 10, tube: 5 });
  pivot.add(bb.build()); g.add(pivot);
  g.add(b.build());
  const s = sign(ctx, [label], { w: 256, h: 128, bg: '#23211f', color: '#f3e6c8', width: 0.34, size: 84, thick: 0 }); s.position.set(-0.2, 0.2, 0.5); s.rotation.y = -0.5; g.add(s);
  g.userData.bell = pivot;
  return g;
}

// ： +  + （）
function hangRing(ctx, drop, color) {
  const { mats } = ctx; const g = new THREE.Group();
  const b = new Builder(mats, 430 + Math.round(drop * 10));
  b.rod(mats.brass, [0, 0, 0], [0, -drop + 0.2, 0], 0.014, { seg: 6 });
  b.cyl(mats.brass, 0.035, 0.035, 0.08, { pos: [0, -drop + 0.2, 0], seg: 8 });
  b.torus(mats.brass, 0.17, 0.03, { pos: [0, -drop, 0], seg: 22, tube: 8 });
  b.torus(mats.felt, 0.17, 0.04, { pos: [0, -drop, 0], seg: 12, tube: 6, arc: Math.PI, rot: [0, 0, Math.PI], color });
  g.add(b.build());
  return g;
}

export function buildZoneTower(ctx) {
  const { mats, world } = ctx; const group = new THREE.Group(); group.name = 'tower'; ctx.group = group;
  const b = new Builder(mats, 301); const rng = mulberry32(31);
  const T = LAYOUT.tower; const cx = T.cx, cz = T.cz, rIn = T.rIn, WT = T.wall, TH = T.h, catIn = T.catIn, rise = T.rise, turns = T.turns;
  const rOut = rIn + WT;
  const anchors = { bells: [], rings: [], interact: [], switches: [], brake: null, lantern: null, lanternLight: null, lanternCol: null };
  const P = (r, th, y) => [cx + r * Math.cos(th), y, cz + r * Math.sin(th)];
  const inwardRy = (th) => Math.atan2(-Math.cos(th), -Math.sin(th));

  // ------------------------------------------------  / 
  b.cyl(mats.wood, rIn + 0.15, rIn + 0.15, 0.14, { pos: [cx, -0.07, cz], seg: 48, color: C.woodMid, mottle: 0.08 });
  for (let i = 0; i < 12; i++) { const a = (i * TAU) / 12; b.rod(mats.wood, P(1.0, a, 0.004), P(rIn, a, 0.004), 0.012, { seg: 4, color: C.woodDark }); }
  b.cyl(mats.felt, 2.0, 2.0, 0.02, { pos: [cx, 0.012, cz], seg: 32, color: C.feltRed });
  b.torus(mats.felt, 1.9, 0.03, { pos: [cx, 0.02, cz], rot: [Math.PI / 2, 0, 0], seg: 32, tube: 5, color: C.feltMustard });
  world.addCylinder(new THREE.Vector3(cx, -0.25, cz), rIn + 0.5, 0.25, { material: 'wood' });
  b.cyl(mats.wood, 0.3, 0.42, TH, { pos: [cx, TH / 2, cz], seg: 14, color: C.woodDark });
  for (let y = 1.2; y < TH; y += 2.25) b.torus(mats.brass, 0.39 - y * 0.005, 0.035, { pos: [cx, y, cz], rot: [Math.PI / 2, 0, 0], seg: 16, tube: 6 });
  world.addCylinder(new THREE.Vector3(cx, TH / 2, cz), 0.45, TH / 2, { material: 'wood' });

  // ------------------------------------------------ （ / ），
  const SEG = 24, dth = TAU / SEG;
  const wallSeg = (i, y0, y1) => {
    const a0 = (i - 0.5) * dth, a1 = (i + 0.5) * dth; const rm = rIn + WT / 2, ro = rOut + 0.02;
    const ax = cx + rm * Math.cos(a0), az = cz + rm * Math.sin(a0), bx = cx + rm * Math.cos(a1), bz = cz + rm * Math.sin(a1);
    wall(b, mats, 'tin', ax, az, bx, bz, y0, y1, { thick: WT, face: 1, color: i % 2 ? 0xcfd6dc : 0xdfe3e6, panel: 99, rivetStep: 0.62 });
    wall(b, mats, 'paint', cx + ro * Math.cos(a0), cz + ro * Math.sin(a0), cx + ro * Math.cos(a1), cz + ro * Math.sin(a1), y0, y1, { thick: 0.1, face: -1, color: i % 3 ? C.paintCream : C.paintTeal, panel: 99, rivetStep: 1.2 });
    const L = Math.hypot(bx - ax, bz - az); const thm = (a0 + a1) / 2; const rc = rm * Math.cos(dth / 2);
    world.addBox(new THREE.Vector3(cx + rc * Math.cos(thm), (y0 + y1) / 2, cz + rc * Math.sin(thm)), new THREE.Vector3(L / 2 + 0.03, (y1 - y0) / 2, WT / 2), { rotY: Math.atan2(-(bz - az), bx - ax), material: 'tin' });
  };
  for (let i = 0; i < SEG; i++) {
    if (i >= 11 && i <= 13) { wallSeg(i, 3.5, 4.5); wallSeg(i, 6.7, TH); }
    else if (i === 23 || i <= 1) wallSeg(i, 3.6, TH);
    else wallSeg(i, 0, TH);
  }
  // （ + ）
  const jamb = (x, z0, z1, y0, y1) => { b.box(mats.tin, 0.9, y1 - y0, Math.abs(z1 - z0), { pos: [x, (y0 + y1) / 2, (z0 + z1) / 2], color: 0xcfd6dc, r: 0.012 }); solid(ctx, x - 0.45, y0, Math.min(z0, z1), x + 0.45, y1, Math.max(z0, z1), 'tin'); };
  for (const s of [-1, 1]) {
    jamb(34.65, s * 1.7, s * 2.85, 0, 3.5); jamb(34.65, s * 0.95, s * 2.85, 4.5, 6.7); jamb(47.35, s * 2.2, s * 2.95, 0, 3.6);
    b.box(mats.brass, 0.95, 3.5, 0.08, { pos: [34.65, 1.75, s * 1.72], r: 0.02 }); b.box(mats.brass, 0.95, 2.2, 0.08, { pos: [34.65, 5.6, s * 0.97], r: 0.02 }); b.box(mats.brass, 1.0, 3.6, 0.1, { pos: [47.35, 1.8, s * 2.22], r: 0.02 });
  }
  b.box(mats.brass, 0.95, 0.1, 3.5, { pos: [34.65, 3.52, 0], r: 0.02 }); b.box(mats.brass, 0.95, 0.1, 1.95, { pos: [34.65, 6.72, 0], r: 0.02 }); b.box(mats.brass, 1.0, 0.12, 4.5, { pos: [47.35, 3.62, 0], r: 0.02 });
  // 
  for (const y of [2.3, 6.8, 11.3, 15.8, 20.3]) b.torus(mats.wood, rIn - 0.03, 0.055, { pos: [cx, y, cz], rot: [Math.PI / 2, 0, 0], seg: 48, tube: 6, color: C.woodDark });
  for (let i = 0; i < 9; i++) {
    const th = (i + 0.3) * (TAU / 9) + 0.4; const y = 3.0 + (i % 3) * 4.5; const ry = inwardRy(th); const col = [C.feltRed, C.feltMustard, C.feltBlue, C.feltTeal, C.feltCream][i % 5];
    b.box(mats.felt, 0.9, 2.0, 0.02, { pos: P(rIn - 0.1, th, y), rot: [0, ry, 0], color: col, r: 0.008 });
    b.box(mats.felt, 0.96, 0.07, 0.03, { pos: P(rIn - 0.11, th, y + 1.0), rot: [0, ry, 0], color: C.feltBlack, r: 0.01 });
  }
  // ： +  + 
  b.add(new THREE.CylinderGeometry(0.4, rOut + 0.6, 3.4, 24, 1, true), mats.paint, { pos: [cx, TH + 1.7, cz], color: C.paintNavy });
  { const g = new THREE.CylinderGeometry(0.4, rOut + 0.55, 3.4, 24, 1, true).toNonIndexed(); flip(g); b.add(g, mats.felt, { pos: [cx, TH + 1.7, cz], color: C.feltBlue }); }
  b.torus(mats.brass, rOut + 0.1, 0.07, { pos: [cx, TH, cz], rot: [Math.PI / 2, 0, 0], seg: 48, tube: 6 });
  b.sphere(mats.brass, 0.32, { pos: [cx, TH + 3.6, cz], seg: 14, rings: 8 });
  world.addCylinder(new THREE.Vector3(cx, TH + 0.2, cz), rOut + 0.3, 0.2, { material: 'tin' });

  // ------------------------------------------------ （）
  const PER = 12, dA = TAU / PER, Rm = (catIn + rIn) / 2, HW = (rIn - catIn) / 2 - 0.04, hx = Rm * Math.tan(dA / 2) + 0.02;
  const nRamp = turns * PER, nSeg = nRamp + 3;
  const catY = (j) => (j >= nRamp ? rise * turns : rise * (j / PER));
  const posts = [];
  for (let k = 0; k < nSeg; k++) {
    const yA = catY(k), yB = catY(k + 1); const thm = Math.PI - (k + 0.5) * dA; const a = Math.atan2(Math.cos(thm), Math.sin(thm));
    const M = M4().makeRotationY(a).setPosition(cx + Rm * Math.cos(thm), (yA + yB) / 2, cz + Rm * Math.sin(thm));
    const pitch = Math.atan2(yB - yA, 2 * hx);
    const nP = 7, pw = (2 * hx) / nP;
    for (let j = 0; j < nP; j++) { const kc = 0.78 + rng() * 0.34; b.add(roundedBox(pw - 0.012, 0.05, HW * 2, 0.008, 1), mats.wood, { matrix: M.clone().multiply(M4().makeRotationZ(pitch).setPosition(-hx + (j + 0.5) * pw, 0, 0)), color: [0.66 * kc, 0.49 * kc, 0.32 * kc] }); }
    for (const z of [-(HW - 0.12), HW - 0.12]) b.add(roundedBox(2 * hx + 0.06, 0.16, 0.1, 0.012, 1), mats.wood, { matrix: M.clone().multiply(M4().makeRotationZ(pitch).setPosition(0, -0.1, z)), color: C.woodDark });
    b.rod(mats.wood, V([0, -0.2, HW - 0.12]).applyMatrix4(M), V([0, -1.15, HW + 0.02]).applyMatrix4(M), 0.045, { seg: 6, color: C.woodMid });
    world.addRamp(new THREE.Vector3(cx + Rm * Math.cos(thm), (yA + yB) / 2 - 0.05, cz + Rm * Math.sin(thm)), new THREE.Vector3(hx, 0.05, HW), { rotY: a, yLow: yA, yHigh: yB, material: 'wood' });
    world.addBox(new THREE.Vector3(cx + (catIn + 0.1) * Math.cos(thm), (yA + yB) / 2 + 0.55, cz + (catIn + 0.1) * Math.sin(thm)), new THREE.Vector3(hx, 0.55, 0.05), { rotY: a, material: 'wood', ray: false });
    posts.push({ th: Math.PI - k * dA, y: yA });
  }
  posts.push({ th: Math.PI - nSeg * dA, y: catY(nSeg) });
  // ： + 
  for (const rp of posts) { const p = P(catIn + 0.1, rp.th, rp.y); b.box(mats.wood, 0.07, 1.05, 0.07, { pos: [p[0], rp.y + 0.52, p[2]], color: C.woodMid, r: 0.012 }); b.sphere(mats.brass, 0.045, { pos: [p[0], rp.y + 1.08, p[2]], seg: 8, rings: 5 }); }
  for (let j = 0; j < posts.length - 1; j++) {
    const A = P(catIn + 0.1, posts[j].th, posts[j].y), B = P(catIn + 0.1, posts[j + 1].th, posts[j + 1].y);
    for (const h of [0.55, 0.98]) { const mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + h - 0.05, (A[2] + B[2]) / 2]; b.rod(mats.thread, [A[0], A[1] + h, A[2]], mid, 0.014, { seg: 5, color: 0x8a7350 }); b.rod(mats.thread, mid, [B[0], B[1] + h, B[2]], 0.014, { seg: 5, color: 0x8a7350 }); }
  }
  // 
  { const e = posts[posts.length - 1]; const p0 = P(catIn + 0.1, e.th, e.y), p1 = P(rIn - 0.1, e.th, e.y); for (const h of [0.55, 0.98]) b.rod(mats.thread, [p0[0], e.y + h, p0[2]], [p1[0], e.y + h, p1[2]], 0.014, { seg: 5, color: 0x8a7350 }); world.addBox(new THREE.Vector3((p0[0] + p1[0]) / 2, e.y + 0.55, (p0[2] + p1[2]) / 2), new THREE.Vector3(Math.abs(p1[0] - p0[0]) / 2 + 0.05, 0.55, Math.abs(p1[2] - p0[2]) / 2 + 0.05), { material: 'wood', ray: false }); }

  // ------------------------------------------------ （）
  for (let L = 1; L <= 3; L++) for (let m = 0; m < 4; m++) {
    const frac = (m + 0.5) / 4; const th = Math.PI - frac * TAU; const yc = rise * (L + frac);
    const x = cx + (catIn - 0.3) * Math.cos(th), z = cz + (catIn - 0.3) * Math.sin(th);
    const ry = yc + 3.1; const drop = yc + 4.36 < TH ? 1.3 : TH - ry;
    const r = hangRing(ctx, drop, [C.feltRed, C.feltMustard, C.feltTeal, C.feltBlue][m]); place(ctx, r, x, ry + drop, z);
    anchors.rings.push({ id: `tw${L}${m}`, pos: new THREE.Vector3(x, ry, z), prop: r });
    if (drop < 2) b.rod(mats.brass, [x, yc + 4.36, z], P(catIn + 0.25, th, yc + 4.36), 0.02, { seg: 5 });
  }

  // ------------------------------------------------ （ + ）
  const path = LANTERN_PATH;
  rails(b, mats, path.slice(0, SPIRAL_N + 1), { every: 0.52 });
  rails(b, mats, path.slice(SPIRAL_N), { every: 0.6 });
  for (let i = 0; i <= SPIRAL_N; i += 2) {
    const p = path[i]; const th = Math.atan2(p.z - cz, p.x - cx); const y = p.y - 0.1; const c = Math.cos(th), s = Math.sin(th);
    b.rod(mats.brass, [cx + 0.3 * c, y, cz + 0.3 * s], [cx + 3.2 * c, y, cz + 3.2 * s], 0.028, { seg: 6 });
    b.rod(mats.brass, [cx + 0.3 * c, y - 1.0, cz + 0.3 * s], [cx + 2.1 * c, y - 0.03, cz + 2.1 * s], 0.02, { seg: 5 });
  }
  // （：）
  { const p = P(2.7, Math.PI - 0.13, 18); b.box(mats.wood, 0.4, 0.5, 1.3, { pos: [p[0], 18.3, p[2]], rot: [0, inwardRy(Math.PI - 0.13), 0], color: C.woodDark, r: 0.03 }); b.cyl(mats.rubber, 0.12, 0.12, 0.16, { pos: P(2.7, Math.PI - 0.085, 18.4), rot: [Math.PI / 2, 0, inwardRy(Math.PI)], seg: 12 }); }

  // ------------------------------------------------  ×3 + 
  SWITCHES.forEach((sw, s) => {
    const idx = Math.round(sw.t * SPIRAL_N); const pt = path[idx]; const th = Math.atan2(pt.z - cz, pt.x - cx); const ry = inwardRy(th);
    const frac = (((Math.PI - th) / TAU) % 1 + 1) % 1; const base = rise * frac;
    let n = Math.round((pt.y + 0.6 - base) / rise); n = Math.max(0, Math.min(3, n)); const yc = base + n * rise;
    // 
    const g = new THREE.Group(); g.position.copy(pt); g.rotation.y = ry;
    const sb = new Builder(mats, 450 + s);
    sb.box(mats.brass, 0.5, 0.08, 1.15, { pos: [0, -0.02, 0], r: 0.015 });
    for (const sx of [-0.42, 0.42]) { sb.rod(mats.tin, [sx, 0.07, 0.1], [sx * 0.8, 0.07, 1.5], 0.036, { seg: 6, color: 0xe8ebee }); }
    sb.box(mats.wood, 1.2, 0.3, 0.2, { pos: [0, 0.12, 1.6], color: C.woodDark, r: 0.03 }); sb.cyl(mats.rubber, 0.1, 0.1, 0.14, { pos: [0, 0.2, 1.47], rot: [Math.PI / 2, 0, 0], seg: 10 });
    sb.rod(mats.brass, [0, 0, 0.55], [0, 0.12, 0.55], 0.07, { seg: 10 });
    sb.rod(mats.wood, [0.5, 0, -0.5], [0.5, 0.75, -0.5], 0.03, { seg: 6, color: C.woodMid });
    g.add(sb.build());
    const lever = new THREE.Group(); lever.position.set(0, 0.1, 0.55);
    { const lb = new Builder(mats, 460 + s); lb.rod(mats.brass, [0, 0, 0], [0, 0.62, 0], 0.022, { seg: 6 }); lb.sphere(mats.felt, 0.09, { pos: [0, 0.66, 0], seg: 10, rings: 6, color: sw.color }); lever.add(lb.build()); }
    lever.rotation.x = 0.55; g.add(lever);
    const sg = sign(ctx, ['SWITCH ' + sw.name], { w: 512, h: 128, bg: '#23211f', color: '#f3e6c8', width: 0.6, size: 84, thick: 0 }); sg.position.set(0.5, 0.86, -0.47); sg.rotation.y = Math.PI; g.add(sg);
    group.add(g);
    anchors.switches.push({ id: 'sw' + s, pathIndex: idx, pos: pt.clone(), prop: lever, name: sw.name, color: sw.color });
    // （，）
    const W = P(rIn - 0.04, th, yc + 2.55); const bell = wallBell(ctx, 'SWITCH ' + sw.name, sw.color); place(ctx, bell, W[0], W[1], W[2], ry);
    const bp = P(rIn - 0.64, th, yc + 2.65);
    anchors.bells.push({ id: 'sw' + s, pos: new THREE.Vector3(bp[0], bp[1], bp[2]), facing: new THREE.Vector3(-Math.cos(th), 0, -Math.sin(th)), prop: bell, radius: 0.34 });
  });

  // ------------------------------------------------ ：
  const topY = rise * turns;
  const lever = new THREE.Group(); { const p = P(4.75, Math.PI - 0.2, topY); lever.position.set(p[0], p[1], p[2]); lever.rotation.y = inwardRy(Math.PI - 0.2) + Math.PI / 2; }
  { const lb = new Builder(mats, 470); lb.extrude(mats.brass, [[-0.32, 0], [0.32, 0], [0.32, 0.1], [0.2, 0.34], [0, 0.42], [-0.2, 0.34], [-0.32, 0.1]], 0.06, { pos: [0, 0, 0], color: C.brassDark, bevel: 0.01 });
    lb.rod(mats.brass, [0, 0.12, 0], [0, 0.14, 0], 0.06, { seg: 10 }); lever.add(lb.build());
    const arm = new THREE.Group(); arm.position.set(0, 0.13, 0); const ab = new Builder(mats, 471); ab.rod(mats.brass, [0, 0, 0], [0, 0.85, 0], 0.026, { seg: 6 }); ab.cyl(mats.wood, 0.05, 0.04, 0.26, { pos: [0, 0.9, 0], seg: 10, color: C.paintRed }); ab.sphere(mats.brass, 0.05, { pos: [0, 0.85, 0], seg: 8, rings: 5 }); arm.add(ab.build()); arm.rotation.z = -0.75; lever.add(arm); lever.userData.arm = arm; }
  group.add(lever);
  anchors.brake = { pos: lever.position.clone().add(new THREE.Vector3(0, 0.8, 0)), prop: lever, locked: true };
  anchors.interact.push({ id: 'brake', pos: anchors.brake.pos.clone(), text: 'Release the Moon Lantern brake' });
  { const th = Math.PI - 0.42; const W = P(rIn - 0.04, th, topY + 2.5); const bell = wallBell(ctx, 'BRAKE LOCK', C.feltRed); place(ctx, bell, W[0], W[1], W[2], inwardRy(th)); const bp = P(rIn - 0.64, th, topY + 2.6);
    anchors.bells.push({ id: 'brakeLock', pos: new THREE.Vector3(bp[0], bp[1], bp[2]), facing: new THREE.Vector3(-Math.cos(th), 0, -Math.sin(th)), prop: bell, radius: 0.34 }); }
  const gear = (r, teeth, y, seed) => { const gb = new Builder(mats, seed); gb.cyl(mats.brass, r, r, 0.09, { seg: 28 }); for (let i = 0; i < teeth; i++) { const a = (i / teeth) * TAU; gb.box(mats.brass, 0.14, 0.09, 0.12, { pos: [Math.cos(a) * (r + 0.05), 0, Math.sin(a) * (r + 0.05)], rot: [0, -a, 0], r: 0.01 }); } for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; gb.cyl(mats.black, 0.1, 0.1, 0.1, { pos: [Math.cos(a) * r * 0.6, 0, Math.sin(a) * r * 0.6], seg: 10 }); } const g = gb.build(); g.position.set(cx, y, cz); group.add(g); return g; };
  const gearA = gear(0.95, 20, topY + 2.7, 480), gearB = gear(0.62, 13, topY + 1.55, 481);
  // ：
  { const d = chalkDecal(ctx, 'CATWALK ↑ LANTERN', { width: 2.0, w: 1024, h: 128, size: 90 }); const p = P(5.35, Math.PI - 0.16, 0); d.position.set(p[0], catY(0.45) + 0.07, p[2]); d.rotation.y = Math.atan2(-1, 0.05); group.add(d); }
  { const d = chalkDecal(ctx, 'PUSH ! →', { width: 1.5, w: 512, h: 128, size: 100 }); const p = P(5.0, Math.PI - 0.1, topY); d.position.set(p[0], topY + 0.035, p[2]); d.rotation.y = Math.atan2(1, 0.1); group.add(d); }
  { const d = chalkDecal(ctx, '← BRAKE', { width: 1.4, w: 512, h: 128, size: 96 }); const p = P(5.3, Math.PI - 0.42, topY); d.position.set(p[0], topY + 0.035, p[2]); d.rotation.y = Math.atan2(1, -0.4); group.add(d); }
  for (let i = 0; i < 9; i++) { const th = Math.PI - 0.06 - i * 0.012; b.box(mats.thread, 0.02, 0.006, i % 4 === 0 ? 0.5 : 0.28, { pos: P(catIn + 0.5, th, topY + 0.03), rot: [0, inwardRy(th), 0], color: 0xf3e6c4 }); }

  // ------------------------------------------------ ：
  const lampAt = (th, y, i) => { const p = P(rIn - 0.07, th, y); place(ctx, wallLamp(ctx, { layer: LAYER.TOWER, intensity: 7.5, distance: 9.5, paint: true, shadeColor: [C.paintMustard, C.paintRed, C.paintTeal][i % 3], circuit: 'tower' }), p[0], p[1], p[2], inwardRy(th)); };
  for (let n = 0; n < 4; n++) { lampAt(Math.PI / 4, rise * (n + 0.375) + 2.55, n); lampAt(Math.PI * 1.25, rise * (n + 0.375) + 2.55, n + 1); }
  for (const n of [0, 2]) { lampAt(Math.PI * 0.75, rise * (n + 0.125) + 2.55, n + 2); lampAt(Math.PI * 1.75, rise * (n + 0.125) + 2.55, n); }
  lampAt(Math.PI - 0.62, topY + 2.75, 1);

  group.add(b.build());

  // ------------------------------------------------ （）
  const lantern = buildLantern(ctx); lantern.position.copy(path[0]); lantern.position.y += LANTERN_R; group.add(lantern); anchors.lantern = lantern;
  const ll = new THREE.PointLight(0xffd9a0, 0, 34, 1.6); ll.position.copy(lantern.position); ll.castShadow = true; ll.shadow.mapSize.set(512, 512); ll.shadow.bias = -0.004; ll.layers.set(LAYER.TOWER); group.add(ll);
  anchors.lanternLight = ll;
  anchors.lanternCol = world.addCylinder(lantern.position.clone(), LANTERN_R, LANTERN_R, { material: 'tin', tag: 'lantern' });

  const api = {
    group, anchors,
    update(dt, t) {
      gearA.rotation.y += dt * 0.25; gearB.rotation.y -= dt * 0.385;
      const arm = lever.userData.arm; arm.rotation.z += ((anchors.brake.locked ? -0.75 : 0.7) - arm.rotation.z) * Math.min(1, dt * 6);
    },
    reset() { anchors.brake.locked = true; },
  };
  return api;
}
