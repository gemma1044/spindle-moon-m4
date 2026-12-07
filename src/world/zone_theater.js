//  C（）：（，）+ （，）+ 
import * as THREE from 'three';
import { LAYOUT, LAYER } from '../config.js';
import { Builder, C, roundedBox } from './kit.js';
import { wall, pendantLamp, wallLamp, chalkDecal, sign } from './props.js';
import { cardboardFlat } from './zone_apron.js';
import { place, solid } from './place.js';
import { mulberry32, noise1, smoothstep, damp } from '../core/util.js';
import { LANTERN_PATH, SPIRAL_N } from './track.js';
import { rails } from './rails.js';
import { flip } from './lantern.js';

const TAU = Math.PI * 2;
const M4 = () => new THREE.Matrix4();
const at = (x, y, z, ry = 0) => M4().makeRotationY(ry).setPosition(x, y, z);

function hangRing(ctx, drop, color) {
  const { mats } = ctx; const g = new THREE.Group(); const b = new Builder(mats, 700 + Math.round(drop * 10));
  b.rod(mats.brass, [0, 0, 0], [0, -drop + 0.2, 0], 0.014, { seg: 6 });
  b.torus(mats.brass, 0.17, 0.03, { pos: [0, -drop, 0], seg: 22, tube: 8 });
  b.torus(mats.felt, 0.17, 0.04, { pos: [0, -drop, 0], seg: 12, tube: 6, arc: Math.PI, rot: [0, 0, Math.PI], color });
  g.add(b.build()); return g;
}

export function buildZoneTheater(ctx) {
  const { mats, world } = ctx; const group = new THREE.Group(); group.name = 'theater'; ctx.group = group;
  const b = new Builder(mats, 601); const rng = mulberry32(61);
  const TH = LAYOUT.theater; const cx = TH.cx, cz = TH.cz, r = TH.r, wallH = TH.wallH, domeH = TH.domeH; const WT = 0.7;
  const anchors = { rings: [], interact: [], beacon: null, curtains: [], carousel: null, footlights: [], debris: [] };
  const P = (rr, th, y) => [cx + rr * Math.cos(th), y, cz + rr * Math.sin(th)];
  const inwardRy = (th) => Math.atan2(-Math.cos(th), -Math.sin(th));

  // ------------------------------------------------ 
  b.cyl(mats.wood, r + 0.2, r + 0.2, 0.14, { pos: [cx, -0.07, cz], seg: 64, color: C.woodMid, mottle: 0.08 });
  world.addCylinder(new THREE.Vector3(cx, -0.25, cz), r + 0.5, 0.25, { material: 'wood' });
  // （ + ）
  b.cyl(mats.felt, 4.6, 4.6, 0.02, { pos: [cx - 1.5, 0.012, cz], seg: 48, color: C.feltRed });
  b.torus(mats.felt, 4.5, 0.04, { pos: [cx - 1.5, 0.02, cz], rot: [Math.PI / 2, 0, 0], seg: 48, tube: 5, color: C.feltMustard });
  b.torus(mats.felt, 2.6, 0.035, { pos: [cx - 1.5, 0.02, cz], rot: [Math.PI / 2, 0, 0], seg: 40, tube: 5, color: C.feltCream });

  // ------------------------------------------------ ： /  / ；
  const SEG = 32, dth = TAU / SEG;
  const wallSeg = (i, y0, y1) => {
    const a0 = (i - 0.5) * dth, a1 = (i + 0.5) * dth; const rm = r + WT / 2;
    const pt = (rr, a) => [cx + rr * Math.cos(a), cz + rr * Math.sin(a)];
    const A = pt(rm, a0), B = pt(rm, a1), A2 = pt(r + WT + 0.02, a0), B2 = pt(r + WT + 0.02, a1);
    const mid = (y0 + y1) / 2;
    if (y0 < 2.4) wall(b, mats, 'tin', A[0], A[1], B[0], B[1], y0, Math.min(y1, 2.4), { thick: WT, face: 1, color: i % 2 ? 0xcfd6dc : 0xdfe3e6, panel: 99, rivetStep: 0.5 });
    if (y1 > 2.4) wall(b, mats, 'felt', A[0], A[1], B[0], B[1], Math.max(y0, 2.4), y1, { thick: WT, face: 1, color: [C.feltBlue, C.feltTeal, C.feltBlue, C.feltPurple][i % 4], pitch: 0.9, bind: C.feltBlack });
    wall(b, mats, 'paint', A2[0], A2[1], B2[0], B2[1], y0, y1, { thick: 0.1, face: -1, color: i % 2 ? C.paintCream : C.paintMustard, panel: 99, rivetStep: 1.4 });
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]); const thm = (a0 + a1) / 2; const rc = rm * Math.cos(dth / 2);
    world.addBox(new THREE.Vector3(cx + rc * Math.cos(thm), mid, cz + rc * Math.sin(thm)), new THREE.Vector3(L / 2 + 0.03, (y1 - y0) / 2, WT / 2), { rotY: Math.atan2(-(B[1] - A[1]), B[0] - A[0]), material: 'tin' });
  };
  for (let i = 0; i < SEG; i++) { if (i >= 15 && i <= 17) wallSeg(i, 3.6, wallH); else wallSeg(i, 0, wallH); }
  for (const s of [-1, 1]) {
    b.box(mats.tin, 1.0, 3.6, 2.25, { pos: [48.75, 1.8, s * 3.32], color: 0xcfd6dc, r: 0.012 }); solid(ctx, 48.25, 0, Math.min(s * 2.2, s * 4.45), 49.25, 3.6, Math.max(s * 2.2, s * 4.45), 'tin');
    b.box(mats.brass, 1.05, 3.6, 0.1, { pos: [48.75, 1.8, s * 2.22], r: 0.02 });
  }
  b.box(mats.brass, 1.05, 0.12, 4.5, { pos: [48.75, 3.62, 0], r: 0.02 });
  // （）
  b.torus(mats.wood, r + WT / 2, 0.06, { pos: [cx, wallH + 0.0, cz], rot: [Math.PI / 2, 0, 0], seg: 64, tube: 5, color: C.woodDark });

  // ------------------------------------------------ ：16 × 4 （ / ）， 3×2 
  const domeR = (r * r + (domeH - wallH) * (domeH - wallH)) / (2 * (domeH - wallH)); const domeCy = domeH - domeR; const thMax = Math.acos((wallH - domeCy) / domeR);
  const NS = 16, NB = 4, gap = 0.006;
  const breachB = new Builder(mats, 620);
  const isBreach = (j, k) => j >= 3 && j <= 5 && k >= 2;
  const outCol = [[C.paintCream, C.paintTeal], [C.paintNavy, C.paintCream], [C.paintMustard, C.paintCream], [C.paintRed, C.paintCream]];
  const inCol = [[C.feltCream, C.feltBlue], [C.feltBlue, C.feltTeal], [C.feltCream, C.feltPurple], [C.feltMustard, C.feltBlue]];
  for (let j = 0; j < NS; j++) for (let k = 0; k < NB; k++) {
    const p0 = (j - 0.5) * (TAU / NS) + gap, p1 = (j + 0.5) * (TAU / NS) - gap, t0 = k * (thMax / NB) + gap, t1 = (k + 1) * (thMax / NB) - gap;
    const tgt = isBreach(j, k) ? breachB : b;
    tgt.add(new THREE.SphereGeometry(domeR, 4, 3, p0, p1 - p0, t0, t1 - t0), mats.paint, { pos: [cx, domeCy, cz], color: outCol[k][j % 2] });
    tgt.add(flip(new THREE.SphereGeometry(domeR - 0.14, 4, 3, p0, p1 - p0, t0, t1 - t0).toNonIndexed()), mats.felt, { pos: [cx, domeCy, cz], color: inCol[k][j % 2] });
  }
  // （ + ）
  const domePt = (phi, th, rr = domeR - 0.2) => [-rr * Math.cos(phi) * Math.sin(th), domeCy + rr * Math.cos(th), rr * Math.sin(phi) * Math.sin(th)];
  for (let j = 0; j < NS; j++) {
    const phi = (j - 0.5) * (TAU / NS);
    for (let k = 0; k < 10; k++) {
      const t0 = 0.12 + (k / 10) * (thMax - 0.12), t1 = 0.12 + ((k + 1) / 10) * (thMax - 0.12);
      const tm = (t0 + t1) / 2; const jj = Math.floor(((phi + 0.01) / (TAU / NS)) + 0.5); const kk = Math.floor((tm / (thMax / NB)));
      if (isBreach(jj, kk) || isBreach(jj - 1, kk)) continue;
      b.rod(mats.wood, domePt(phi, t0).map((v, i) => v + (i === 0 ? cx : i === 1 ? 0 : cz)), domePt(phi, t1).map((v, i) => v + (i === 0 ? cx : i === 1 ? 0 : cz)), 0.05, { seg: 5, color: C.woodDark });
    }
  }
  for (let k = 1; k < NB; k++) {
    const th = k * (thMax / NB);
    for (let j = 0; j < 32; j++) {
      const p0 = (j / 32) * TAU, p1 = ((j + 1) / 32) * TAU; const pm = (p0 + p1) / 2; const jj = Math.floor(pm / (TAU / NS) + 0.5);
      if (isBreach(jj, k) || isBreach(jj, k - 1)) continue;
      b.rod(mats.wood, domePt(p0, th).map((v, i) => v + (i === 0 ? cx : i === 1 ? 0 : cz)), domePt(p1, th).map((v, i) => v + (i === 0 ? cx : i === 1 ? 0 : cz)), 0.045, { seg: 5, color: C.woodDark });
    }
  }
  b.sphere(mats.brass, 0.3, { pos: [cx, domeH - 0.25, cz], seg: 12, rings: 6 });
  // （：）
  const patchDefs = [[0.9, 0.72, ['PATCHED', '1971.3']], [2.1, 0.55, ['PATCHED', '1974.11']], [2.9, 0.8, ['LEAKS AGAIN', '1979.6']], [4.4, 0.6, ['PATCHED', '1983.1']], [5.5, 0.78, ['LAST PATCH', '1986.9']]];
  for (const [phi, th, lines] of patchDefs) {
    const p = domePt(phi, th, domeR - 0.19);
    const s = sign(ctx, lines, { w: 256, h: 256, bg: '#e6d9b8', color: '#7a2f2a', border: '#7a2f2a', stitch: true, width: 0.95, size: 56, lh: 96, thick: 0 });
    s.position.set(cx + p[0], p[1], cz + p[2]); s.lookAt(cx + p[0] * 0.3, 3, cz + p[2] * 0.3); s.rotateZ((rng() - 0.5) * 0.5); group.add(s);
  }

  // ------------------------------------------------ （）：
  const stageX0 = 69.0, stageH = 1.1;
  floorStage(b, mats, stageX0, cz - 6, cx + r - 0.2, cz + 6, stageH);
  solid(ctx, stageX0, 0, -6, 76.2, stageH, 6, 'wood');
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const z = s * (6.25 + i * 0.45); b.box(mats.wood, 1.6, stageH - (i + 1) * 0.3, 0.45, { pos: [70.2, (stageH - (i + 1) * 0.3) / 2, z], color: C.woodMid, r: 0.015 }); solid(ctx, 69.4, 0, Math.min(z - 0.225, z + 0.225), 71.0, stageH - (i + 1) * 0.3, Math.max(z - 0.225, z + 0.225), 'wood'); }
  b.box(mats.felt, 5.4, 0.02, 10.6, { pos: [72.3, stageH + 0.012, 0], color: C.feltGreen, r: 0.006 });
  // ： +  + 
  for (const s of [-1, 1]) { b.box(mats.wood, 0.34, 5.6, 0.34, { pos: [stageX0 + 0.2, 2.8, s * 5.7], color: C.woodDark, r: 0.03 }); world.addBox(new THREE.Vector3(stageX0 + 0.2, 2.8, s * 5.7), new THREE.Vector3(0.18, 2.8, 0.18), { material: 'wood' }); }
  b.box(mats.wood, 0.42, 0.42, 11.9, { pos: [stageX0 + 0.2, 5.6, 0], color: C.woodDark, r: 0.03 });
  b.rod(mats.brass, [stageX0 - 0.02, 5.3, -5.5], [stageX0 - 0.02, 5.3, 5.5], 0.03, { seg: 8 });
  // ：6 （ / ）
  for (let i = 0; i < 6; i++) {
    const cb = new Builder(mats, 640 + i); const w = 1.84;
    for (let f = 0; f < 5; f++) cb.box(mats.felt, 0.05, 4.35, w / 5 + 0.02, { pos: [(f % 2 ? 0.035 : -0.035), -2.175, -w / 2 + (f + 0.5) * (w / 5)], color: f % 2 ? 0x8f342e : C.feltRed, r: 0.02 });
    cb.box(mats.felt, 0.07, 0.12, w, { pos: [0, -4.3, 0], color: C.feltMustard, r: 0.02 });
    for (let f = 0; f < 5; f++) for (let q = 0; q < 3; q++) cb.add(roundedBox(0.012, 0.012, 0.09, 0.004, 1), mats.thread, { pos: [-0.04, -1.2 - q * 1.1, -w / 2 + (f + 0.5) * (w / 5)], color: 0xf3e6c4 });
    const m = cb.build(); const zc = -4.6 + i * 1.84; m.position.set(stageX0 - 0.05, 5.3, zc); group.add(m);
    anchors.curtains.push({ mesh: m, zc, side: i < 3 ? -1 : 1, k: i < 3 ? 2 - i : i - 3 });
  }
  // ： +  + 
  b.box(mats.felt, 0.04, 6.0, 11.0, { pos: [75.5, stageH + 3.0, 0], color: C.feltBlack, r: 0.01 });
  b.cyl(mats.paper, 1.7, 1.7, 0.03, { pos: [75.3, stageH + 3.5, 0], rot: [0, 0, Math.PI / 2], seg: 40, color: 0xf3e3a8 });
  b.cyl(mats.paper, 1.45, 1.45, 0.035, { pos: [75.27, stageH + 3.75, 0.45], rot: [0, 0, Math.PI / 2], seg: 36, color: C.feltBlack });
  for (let i = 0; i < 9; i++) { const z = -4.6 + i * 1.15, y = stageH + 2.4 + ((i * 37) % 5) * 0.45; b.extrude(mats.paper, starShape(0.16 + (i % 3) * 0.05), 0.015, { pos: [74.9 - (i % 2) * 0.3, y, z], rot: [0, Math.PI / 2, 0], color: [0xf3e3a8, C.paperBlue, C.paperPink][i % 3], bevel: 0.002 }); b.rod(mats.thread, [74.9 - (i % 2) * 0.3, y + 0.1, z], [74.9 - (i % 2) * 0.3, stageH + 6.0, z], 0.004, { seg: 4, color: 0x2a2422 }); }
  // ： + （）
  const carousel = new THREE.Group(); carousel.position.set(72.4, stageH, 0); group.add(carousel);
  { const kb = new Builder(mats, 660); kb.cyl(mats.brass, 0.5, 0.62, 0.16, { pos: [0, 0.08, 0], seg: 20 }); kb.cyl(mats.brass, 0.07, 0.07, 1.5, { pos: [0, 0.8, 0], seg: 10 }); carousel.add(kb.build());
    const drum = new THREE.Group(); drum.position.y = 1.45; const db = new Builder(mats, 661); const glassC = mats.lampGlass.clone(); glassC.emissiveIntensity = 0.05;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; db.box(mats.tin, 0.04, 0.9, 0.34, { pos: [Math.cos(a) * 0.8, 0, Math.sin(a) * 0.8], rot: [0, -a, 0], color: i % 2 ? C.tin : 0xcfd6dc, r: 0.008 }); db.box(mats.paint, 0.02, 0.5, 0.2, { pos: [Math.cos(a + 0.26) * 0.76, 0, Math.sin(a + 0.26) * 0.76], rot: [0, -(a + 0.26), 0], color: [C.paintRed, C.paintMustard, C.paintTeal][i % 3], r: 0.004 }); }
    db.torus(mats.brass, 0.82, 0.035, { pos: [0, 0.47, 0], rot: [Math.PI / 2, 0, 0], seg: 28, tube: 6 }); db.torus(mats.brass, 0.82, 0.035, { pos: [0, -0.47, 0], rot: [Math.PI / 2, 0, 0], seg: 28, tube: 6 });
    db.cyl(mats.tin, 0.86, 0.86, 0.03, { pos: [0, 0.5, 0], seg: 28, color: C.tinDark }); db.cyl(mats.tin, 0.86, 0.86, 0.03, { pos: [0, -0.5, 0], seg: 28, color: C.tinDark });
    db.sphere(glassC, 0.2, { pos: [0, 0, 0], seg: 12, rings: 8 }); db.lathe(mats.tin, [[0, 0], [0.5, 0.1], [0.9, 0.42], [0.86, 0.44], [0.48, 0.13], [0, 0.04]], { pos: [0, 0.52, 0], seg: 28, color: C.paintNavy });
    drum.add(db.build()); carousel.add(drum); carousel.userData = { drum, glass: glassC, speed: 0 }; anchors.carousel = carousel; }
  // ：
  for (let i = 0; i < 7; i++) {
    const z = -4.5 + i * 1.5; const fb = new Builder(mats, 670 + i); const g = mats.lampGlass.clone(); g.emissiveIntensity = 0.04;
    fb.sphere(mats.tin, 0.13, { pos: [0.03, 0.05, 0], seg: 10, rings: 6, theta: Math.PI / 2, phi: 0, rot: [0, 0, 0], color: C.tinDark }); fb.sphere(g, 0.07, { pos: [-0.02, 0.07, 0], seg: 8, rings: 6 });
    const m = fb.build(); m.position.set(stageX0 - 0.25, stageH, z); group.add(m); anchors.footlights.push(g);
    ctx.lights.push({ pos: new THREE.Vector3(stageX0 - 0.3, stageH + 0.35, z), color: 0xffc98a, intensity: 2.2, distance: 4.5, layer: LAYER.TOWER, circuit: 'finale', circuitOn: false, glass: g, flicker: 0.05 });
  }
  ctx.lights.push({ pos: new THREE.Vector3(72.4, stageH + 1.45, 0), color: 0xffc98a, intensity: 9, distance: 9, layer: LAYER.TOWER, circuit: 'finale', circuitOn: false, glass: carousel.userData.glass, flicker: 0.1 });

  // ------------------------------------------------ ：（）
  const seatColors = [C.feltRed, C.feltMustard, C.feltTeal, C.feltBlue];
  for (let row = 0; row < 4; row++) {
    const R = 5.2 + row * 2.3;
    for (let i = -5; i <= 5; i++) {
      const phi = i * 0.21 + (row % 2) * 0.105; if (Math.abs(phi) > 1.0) continue;
      const x = 70.2 - R * Math.cos(phi), z = R * Math.sin(phi);
      if (x < cx - r + 1.5) continue;
      if (LANTERN_PATH.some((p) => p.y < 3 && Math.hypot(p.x - x, p.z - z) < 1.5)) continue;
      if (Math.abs(phi) < 0.09) continue; // 
      const a = Math.atan2(-(0 - z), 70.2 - x); const M = at(x, 0, z, a);
      b.box(mats.wood, 0.5, 0.06, 0.5, { matrix: M.clone().multiply(M4().makeTranslation(0, 0.42, 0)), color: C.woodMid, r: 0.012 });
      b.box(mats.felt, 0.42, 0.06, 0.42, { matrix: M.clone().multiply(M4().makeTranslation(0.02, 0.48, 0)), color: seatColors[row], r: 0.02 });
      b.box(mats.wood, 0.06, 0.62, 0.5, { matrix: M.clone().multiply(M4().makeRotationZ(0.16)).multiply(M4().makeTranslation(-0.26, 0.72, 0)), color: C.woodDark, r: 0.012 });
      b.box(mats.felt, 0.04, 0.3, 0.4, { matrix: M.clone().multiply(M4().makeRotationZ(0.16)).multiply(M4().makeTranslation(-0.235, 0.8, 0)), color: seatColors[row], r: 0.015 });
      for (const s of [-1, 1]) b.box(mats.wood, 0.46, 0.66, 0.05, { matrix: M.clone().multiply(M4().makeTranslation(-0.02, 0.33, s * 0.26)), color: C.woodDark, r: 0.012 });
      world.addBox(new THREE.Vector3(x, 0.33, z), new THREE.Vector3(0.28, 0.33, 0.28), { rotY: a, material: 'wood' });
    }
  }

  // ------------------------------------------------ （）
  const inside = LANTERN_PATH.slice(SPIRAL_N + 5, SPIRAL_N + 14);
  rails(b, mats, inside, { every: 0.6 });
  for (let i = 1; i < inside.length; i++) {
    const p = inside[i]; if (p.y < 0.6) continue;
    const d = new THREE.Vector3().subVectors(inside[i], inside[i - 1]).normalize(); const sx = d.z, sz = -d.x; const len = Math.hypot(sx, sz) || 1; const nx = sx / len, nz = sz / len;
    for (const s of [-1, 1]) b.rod(mats.wood, [p.x + nx * 0.62 * s, 0, p.z + nz * 0.62 * s], [p.x + nx * 0.36 * s, p.y - 0.02, p.z + nz * 0.36 * s], 0.05, { seg: 6, color: C.woodMid });
    b.rod(mats.wood, [p.x - nx * 0.5, p.y - 0.03, p.z - nz * 0.5], [p.x + nx * 0.5, p.y - 0.03, p.z + nz * 0.5], 0.045, { seg: 6, color: C.woodDark });
    if (p.y > 1.6) b.rod(mats.wood, [p.x - nx * 0.55, 0.2, p.z - nz * 0.55], [p.x + nx * 0.5, p.y - 0.1, p.z + nz * 0.5], 0.035, { seg: 5, color: C.woodDark });
  }

  // ------------------------------------------------ ：（）+ 
  for (const [th, drop, col] of [[0.6, 3.6, C.paintNavy], [2.4, 4.4, C.paintTeal], [3.9, 3.9, C.paintNavy], [5.4, 4.8, C.paintTeal], [1.55, 5.6, C.paintNavy]]) {
    const p = P(6.5, th, domeH - 3.6); place(ctx, pendantLamp(ctx, { drop, r: 0.34, paint: true, shadeColor: col, layer: LAYER.SHAFT, intensity: 16, distance: 17, cold: true, color: 0xcfe2ff, circuit: 'theaterCold' }), p[0], p[1], p[2]);
  }
  for (let i = 0; i < 8; i++) {
    const th = (i + 0.5) * (TAU / 8) + 0.2; if (Math.abs(th - Math.PI) < 0.45) continue;
    const p = P(r - 0.08, th, 3.5); place(ctx, wallLamp(ctx, { layer: LAYER.TOWER, intensity: 7, distance: 9, paint: true, shadeColor: [C.paintMustard, C.paintRed][i % 2], circuit: i % 2 ? 'theaterA' : 'theaterB' }), p[0], p[1], p[2], inwardRy(th));
  }
  // （）
  const shafts = new THREE.Group(); group.add(shafts);
  const shaftMat = new THREE.MeshBasicMaterial({ color: 0xbfd8ff, transparent: true, opacity: 0.045, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const sunTo = new THREE.Vector3(-0.62, 0.55, 0.42).normalize(); // 
  const prism = (corners, mat) => {
    const pos = []; const v = corners.map((c) => new THREE.Vector3(...c)); const w = v.map((c) => c.clone().addScaledVector(sunTo, -(c.y - 0.03) / sunTo.y));
    const quad = (a, b2, c, d) => { pos.push(a.x, a.y, a.z, b2.x, b2.y, b2.z, c.x, c.y, c.z, a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z); };
    for (let i = 0; i < 4; i++) { const n = (i + 1) % 4; quad(v[i], v[n], w[n], w[i]); }
    quad(v[0], v[1], v[2], v[3]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.renderOrder = 5; return m;
  };
  for (const [x, z, w] of [[-6, -5, 0.25], [3, -8, 0.2], [-9, 4, 0.22], [7, 6, 0.2]]) shafts.add(prism([[cx + x - w, 9.5, cz + z], [cx + x + w, 9.5, cz + z], [cx + x + w, 9.7, cz + z], [cx + x - w, 9.7, cz + z]], shaftMat));

  // ------------------------------------------------ ：
  const breachPanels = breachB.build(); group.add(breachPanels);
  const breach = new THREE.Group(); breach.visible = false; group.add(breach);
  const bb = new Builder(mats, 680);
  // （）
  bb.box(mats.wood, 10.4, 0.14, 0.8, { pos: [cx, wallH + 0.21, cz + 13.05], color: C.woodMid, r: 0.02 });
  for (let i = 0; i < 9; i++) bb.box(mats.wood, 0.1, 0.1, 0.9, { pos: [cx - 4.8 + i * 1.2, wallH + 0.12, cz + 13.05], color: C.woodDark, r: 0.012 });
  for (const x of [-3.4, 0, 3.4]) { bb.rod(mats.wood, [cx + x, wallH + 0.3, cz + 12.8], [cx + x, wallH + 0.85, cz + 11.9], 0.045, { seg: 6, color: C.woodDark }); bb.rod(mats.brass, [cx + x, wallH + 0.85, cz + 11.9], [cx + x, wallH + 0.8, cz + 11.9], 0.03, { seg: 6 }); }
  breach.add(bb.build());
  const bridgeCol = world.addBox(new THREE.Vector3(cx, wallH + 0.21, cz + 13.05), new THREE.Vector3(5.2, 0.1, 0.42), { material: 'wood', tag: 'breachBridge' }); bridgeCol.enabled = false;
  for (const [i, x] of [-3.4, 0, 3.4].entries()) {
    const rg = hangRing(ctx, 0.45, [C.feltRed, C.feltMustard, C.feltTeal][i]); place(ctx, rg, cx + x, wallH + 0.82, cz + 11.9, 0, { parent: breach, collide: false });
    anchors.rings.push({ id: 'th' + i, pos: new THREE.Vector3(cx + x, wallH + 0.82 - 0.45, cz + 11.9), prop: rg, breach: true });
  }
  // ：
  for (let i = 0; i < 14; i++) {
    const db = new Builder(mats, 690 + i); const w = 0.5 + rng() * 1.3, h = 0.4 + rng() * 1.0; const tin = i % 2;
    db.box(tin ? mats.paint : mats.felt, w, 0.03, h, { color: tin ? outCol[i % 4][i % 2] : inCol[i % 4][i % 2], r: 0.01, mottle: 0.06 });
    if (tin) { const rp = []; for (let k = 0; k < 4; k++) rp.push([(k % 2 ? 0.4 : -0.4) * w, 0.02, (k < 2 ? 0.4 : -0.4) * h]); db.rivets(mats.tin, rp, [0, 1, 0], 0.02, 0xe8ebee); }
    const m = db.build(); const x = cx + (rng() - 0.5) * 9, z = cz + 4.5 + rng() * 7.5; m.position.set(x, 0.04 + rng() * 0.06, z); m.rotation.set((rng() - 0.5) * 0.25, rng() * 6, (rng() - 0.5) * 0.25); breach.add(m);
    m.userData.col = world.addBox(new THREE.Vector3(x, 0.06, z), new THREE.Vector3(w / 2, 0.06, h / 2), { rotY: m.rotation.y, material: 'tin' }); m.userData.col.enabled = false;
    anchors.debris.push(m);
  }
  // 
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff0d0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const beam = prism([[cx - 6, wallH + 0.4, cz + 12.6], [cx + 6, wallH + 0.4, cz + 12.6], [cx + 4, 12.4, cz + 10.2], [cx - 4, 12.4, cz + 10.2]], beamMat); breach.add(beam);
  // 
  const DUST = 160; const dust = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.022, 0), new THREE.MeshBasicMaterial({ color: 0xfff4dc, transparent: true, opacity: 0.85 }), DUST); dust.frustumCulled = false; breach.add(dust);
  const dustData = []; for (let i = 0; i < DUST; i++) dustData.push({ u: rng(), v: rng(), w: rng(), s: 0.5 + rng() * 1.3, p: rng() * 6.28, sp: 0.02 + rng() * 0.05 });

  // ------------------------------------------------ （）
  const R = LAYOUT.rim; const GY = 5.4; const ridge = r + WT + 0.05;
  {
    const nx = R.x1 - R.x0, nz = R.z1 - R.z0; const g = new THREE.PlaneGeometry(nx, nz, nx, nz); g.rotateX(-Math.PI / 2); g.translate((R.x0 + R.x1) / 2, 0, (R.z0 + R.z1) / 2);
    const p = g.attributes.position; const inside = new Uint8Array(p.count);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i); const d = Math.hypot(x - cx, z - cz);
      let y = GY + (noise1(x * 0.33 + 7, 5) - 0.5) * 0.1 * smoothstep(ridge + 1, ridge + 4, d) + (noise1(z * 0.41 + x * 0.17, 6) - 0.5) * 0.08 * smoothstep(ridge + 1, ridge + 4, d);
      const e = Math.min(x - R.x0, R.x1 - x, R.z1 - z); y += smoothstep(4.5, 0, e) * 1.9;
      if (d < ridge) { inside[i] = 1; const k = ridge / Math.max(d, 0.01); p.setXYZ(i, cx + (x - cx) * k, GY, cz + (z - cz) * k); }
      else p.setY(i, y);
    }
    const idx = g.index.array; const keep = [];
    for (let i = 0; i < idx.length; i += 3) { const a = idx[i], c = idx[i + 1], d2 = idx[i + 2]; if (inside[a] && inside[c] && inside[d2]) continue; keep.push(a, c, d2); }
    g.setIndex(keep); g.computeVertexNormals();
    b.add(g, mats.regolith, { color: 0xffffff, mottle: 0.05 });
    // ，
    b.add(new THREE.CylinderGeometry(ridge + 0.06, ridge + 0.06, 0.7, 64, 1, true), mats.paper, { pos: [cx, GY - 0.3, cz], color: C.paperGrey });
    for (let x = R.x0; x < R.x1; x += 1) {
      const zc = (xx) => { const dx = Math.abs(xx - cx); return dx < ridge ? Math.sqrt(ridge * ridge - dx * dx) : 0; };
      const z0 = Math.max(R.z0, zc(x), zc(x + 1)); if (z0 >= R.z1) continue;
      world.addBox(new THREE.Vector3(x + 0.5, GY - 0.3, (z0 + R.z1) / 2), new THREE.Vector3(0.5, 0.3, (R.z1 - z0) / 2), { material: 'paper' });
    }
  }
  // ：（）+ 
  const edge = (x0, z0, x1, z1, hgt, tag) => world.addBox(new THREE.Vector3((x0 + x1) / 2, GY + hgt / 2 - 0.5, (z0 + z1) / 2), new THREE.Vector3(Math.abs(x1 - x0) / 2, hgt / 2 + 0.5, Math.abs(z1 - z0) / 2), { material: 'paper', tag, ray: false });
  for (const [xa, xb] of [[R.x0, cx - 2.2], [cx + 2.2, R.x1]]) {
    wall(b, mats, 'paper', xa, R.z0 - 0.12, xb, R.z0 - 0.12, GY - 0.6, GY + 1.25, { thick: 0.16, face: 0, color: C.paperGrey, sheet: 0.9 });
    edge(xa, R.z0 - 0.5, xb, R.z0, 4.5, 'rimEdge');
  }
  edge(R.x0 - 0.6, R.z0 - 0.5, R.x0, R.z1 + 0.6, 4.5, 'rimEdge'); edge(R.x1, R.z0 - 0.5, R.x1 + 0.6, R.z1 + 0.6, 4.5, 'rimEdge'); edge(R.x0 - 0.6, R.z1, R.x1 + 0.6, R.z1 + 0.6, 4.5, 'rimEdge');
  let seed = 500;
  for (let x = R.x0 + 3; x < R.x1; x += 7.5) cardboardFlat(b, mats, x, R.z1 + 1.2, 0, 9, 7.5, seed++);
  for (let z = R.z0 + 4; z < R.z1 + 4; z += 7.5) { cardboardFlat(b, mats, R.x0 - 1.2, z, Math.PI / 2, 9, 6.5, seed++); cardboardFlat(b, mats, R.x1 + 1.2, z, Math.PI / 2, 9, 6.5, seed++); }
  // ：
  for (let z = 15.6; z < 43; z += 0.46) { const k = 0.8 + rng() * 0.3; b.box(mats.wood, 2.3 + rng() * 0.15, 0.06, 0.4, { pos: [cx + (rng() - 0.5) * 0.1, GY + 0.05, z], rot: [0, (rng() - 0.5) * 0.04, 0], color: [0.66 * k, 0.49 * k, 0.32 * k], r: 0.012 }); }
  // （）
  const lanterns = [];
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) {
    const z = 17 + i * 5.2, x = cx + s * 2.1; const pb = new Builder(mats, 720 + i * 2 + (s > 0 ? 1 : 0)); const gl = mats.lampGlass.clone(); gl.emissiveIntensity = 0.03;
    pb.box(mats.wood, 0.09, 2.3, 0.09, { pos: [0, 1.15, 0], color: C.woodDark, r: 0.012 }); pb.box(mats.wood, 0.07, 0.07, 0.5, { pos: [0, 2.2, -s * 0.2], color: C.woodMid, r: 0.01 });
    pb.rod(mats.thread, [0, 2.18, -s * 0.42], [0, 1.95, -s * 0.42], 0.005, { seg: 4, color: 0x2a2422 });
    pb.lathe(gl, [[0.05, 0], [0.13, 0.06], [0.15, 0.18], [0.11, 0.3], [0.04, 0.34]], { pos: [0, 1.6, -s * 0.42], seg: 12 }); pb.cyl(mats.brass, 0.06, 0.06, 0.03, { pos: [0, 1.95, -s * 0.42], seg: 10 }); pb.cyl(mats.brass, 0.06, 0.06, 0.03, { pos: [0, 1.6, -s * 0.42], seg: 10 });
    const m = pb.build(); m.position.set(x, GY, z); group.add(m); lanterns.push(gl);
    ctx.lights.push({ pos: new THREE.Vector3(x, GY + 1.8, z - s * 0.42), color: 0xffc98a, intensity: 3.2, distance: 6, layer: LAYER.APRON, circuit: 'finale', circuitOn: false, glass: gl, flicker: 0.1 });
  }
  for (let i = 0; i < 12; i++) { const a = rng() * TAU, d = 6 + rng() * 20; const x = cx + Math.cos(a) * d, z = 34 + Math.sin(a) * d * 0.9; if (Math.abs(x - cx) < 2.6 || z < 16 || z > 58) continue; b.box(mats.wood, 0.04, 1.1 + rng() * 0.8, 0.04, { pos: [x, GY + 0.6, z], color: C.woodDark, r: 0.008 }); b.extrude(mats.paper, starShape(0.2 + rng() * 0.14), 0.015, { pos: [x, GY + 1.3 + rng() * 0.6, z], rot: [0, rng() * 3, (rng() - 0.5) * 0.4], color: [0xf3e3a8, C.paperBlue, C.paperPink][i % 3], bevel: 0.002 }); }
  for (const z of [18.5, 26, 34]) { const d = chalkDecal(ctx, 'BEACON →', { width: 1.6, w: 512, h: 128, size: 90 }); d.position.set(cx, GY + 0.1, z); d.rotation.y = -Math.PI / 2; group.add(d); }

  // ------------------------------------------------ 
  const B = LAYOUT.beacon; const bx = B.x, bz = B.z;
  b.cyl(mats.wood, 3.1, 3.2, 0.25, { pos: [bx, GY + 0.125, bz], seg: 8, color: C.woodMid, mottle: 0.08 });
  world.addCylinder(new THREE.Vector3(bx, GY + 0.125, bz), 3.15, 0.125, { material: 'wood' });
  b.torus(mats.brass, 0.84, 0.07, { pos: [bx, GY + 0.36, bz], rot: [Math.PI / 2, 0, 0], seg: 28, tube: 8 });
  for (let k = 0; k < 4; k++) { const a = k * (TAU / 4) + TAU / 8; b.rod(mats.brass, [bx + Math.cos(a) * 1.5, GY + 0.25, bz + Math.sin(a) * 1.5], [bx + Math.cos(a) * 0.84, GY + 0.36, bz + Math.sin(a) * 0.84], 0.04, { seg: 6 }); }
  //  +  + 
  const postH = 6.6;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    b.box(mats.wood, 0.2, postH, 0.2, { pos: [bx + sx * 2.6, GY + 0.25 + postH / 2, bz + sz * 2.6], color: C.woodDark, r: 0.025 });
    world.addBox(new THREE.Vector3(bx + sx * 2.6, GY + 0.25 + postH / 2, bz + sz * 2.6), new THREE.Vector3(0.12, postH / 2, 0.12), { material: 'wood' });
    b.rod(mats.wood, [bx + sx * 2.6, GY + 1.9, bz + sz * 2.6], [bx + sx * 1.3, GY + 0.3, bz + sz * 2.6], 0.05, { seg: 6, color: C.woodMid }); b.rod(mats.wood, [bx + sx * 2.6, GY + 1.9, bz + sz * 2.6], [bx + sx * 2.6, GY + 0.3, bz + sz * 1.3], 0.05, { seg: 6, color: C.woodMid });
  }
  const topF = GY + 0.25 + postH;
  for (const s of [-1, 1]) { b.box(mats.wood, 5.5, 0.2, 0.2, { pos: [bx, topF, bz + s * 2.6], color: C.woodDark, r: 0.025 }); b.box(mats.wood, 0.2, 0.2, 5.5, { pos: [bx + s * 2.6, topF, bz], color: C.woodDark, r: 0.025 }); b.box(mats.wood, 0.14, 0.14, 5.5, { pos: [bx + s * 1.3, topF + 0.1, bz], color: C.woodMid, r: 0.02 }); b.box(mats.wood, 5.5, 0.14, 0.14, { pos: [bx, topF + 0.1, bz + s * 1.3], color: C.woodMid, r: 0.02 }); }
  for (let i = 0; i < 4; i++) {
    const a = i * (TAU / 4), a2 = (i + 1) * (TAU / 4); const A = [bx + Math.cos(a) * 2.6, topF - 0.2, bz + Math.sin(a) * 2.6], Bp = [bx + Math.cos(a2) * 2.6, topF - 0.2, bz + Math.sin(a2) * 2.6];
    for (let k = 0; k < 6; k++) { const t = (k + 0.5) / 6; const sag = Math.sin(t * Math.PI) * 0.7; b.extrude(mats.paper, starShape(0.13), 0.012, { pos: [A[0] + (Bp[0] - A[0]) * t, A[1] - sag, A[2] + (Bp[2] - A[2]) * t], rot: [0, -a - 0.78, 0], color: [0xf3e3a8, C.paperPink, C.paperBlue][k % 3], bevel: 0.002 }); }
    b.rod(mats.thread, A, [(A[0] + Bp[0]) / 2, A[1] - 0.75, (A[2] + Bp[2]) / 2], 0.006, { seg: 4, color: 0x2a2422 }); b.rod(mats.thread, [(A[0] + Bp[0]) / 2, A[1] - 0.75, (A[2] + Bp[2]) / 2], Bp, 0.006, { seg: 4, color: 0x2a2422 });
  }
  // （）+ 
  const beaconGlass = mats.lampGlass.clone(); beaconGlass.emissiveIntensity = 0.04;
  const dish = new THREE.Group(); dish.position.set(bx, topF + 1.5, bz); group.add(dish);
  { const db = new Builder(mats, 760);
    db.lathe(mats.tin, [[0.08, 0], [0.6, 0.08], [1.1, 0.3], [1.55, 0.68], [1.6, 0.7], [1.5, 0.7], [1.05, 0.34], [0.58, 0.13], [0.08, 0.06]], { seg: 32, color: C.tin });
    for (let k = 0; k < 12; k++) { const a = k * (TAU / 12); db.rod(mats.brass, [Math.cos(a) * 0.1, 0.05, Math.sin(a) * 0.1], [Math.cos(a) * 1.58, 0.72, Math.sin(a) * 1.58], 0.014, { seg: 5 }); }
    db.torus(mats.brass, 1.58, 0.045, { pos: [0, 0.71, 0], rot: [Math.PI / 2, 0, 0], seg: 32, tube: 6 });
    for (let k = 0; k < 3; k++) { const a = k * (TAU / 3) + 0.5; db.rod(mats.brass, [Math.cos(a) * 0.9, 0.25, Math.sin(a) * 0.9], [0, 1.25, 0], 0.018, { seg: 5 }); }
    db.sphere(beaconGlass, 0.24, { pos: [0, 1.25, 0], seg: 14, rings: 8 });
    db.cyl(mats.tin, 0.12, 0.2, 0.5, { pos: [0, -0.3, 0], seg: 12, color: C.tinDark });
    dish.add(db.build());
    dish.lookAt(bx + 87.5, topF + 1.5 + 26, bz + 254); dish.rotateX(-Math.PI / 2); }
  b.box(mats.wood, 0.16, 0.9, 0.16, { pos: [bx, topF + 0.55, bz], color: C.woodMid, r: 0.02 });
  const bsign = sign(ctx, ['CURTAIN BEACON', 'TOW THE MOON LANTERN IN'], { w: 512, h: 256, bg: '#23211f', color: '#f3e6c8', border: '#caa03c', width: 2.4, size: 60, lh: 100, thick: 0.04 }); bsign.position.set(bx, GY + 3.4, bz - 2.62); bsign.rotation.y = Math.PI; group.add(bsign);
  anchors.beacon = { pos: new THREE.Vector3(B.x, B.y, B.z), glass: beaconGlass, dish, lanterns };
  ctx.lights.push({ pos: new THREE.Vector3(bx, topF + 1.6, bz - 1.2), color: 0xffd9a0, intensity: 40, distance: 40, layer: LAYER.APRON, circuit: 'finale', circuitOn: false, glass: beaconGlass, flicker: 0.05 });

  group.add(b.build());

  // ------------------------------------------------ 
  const dm = new THREE.Matrix4(); const state = { breach: 0, breachT: 0, show: 0, showT: 0, curtain: 0, curtainT: 0 };
  const api = {
    group, anchors, state,
    // k: 0 = ；1 = 
    setBreach(k) { state.breachT = k; },
    setShow(k) { state.showT = k; }, setCurtain(k) { state.curtainT = k; },
    update(dt, t) {
      state.breach = damp(state.breach, state.breachT, 1.6, dt); state.show = damp(state.show, state.showT, 1.2, dt); state.curtain = damp(state.curtain, state.curtainT, 1.5, dt);
      const br = state.breach; breachPanels.visible = br < 0.03; breach.visible = br > 0.03; bridgeCol.enabled = br > 0.5;
      for (const m of anchors.debris) if (m.userData.col) m.userData.col.enabled = br > 0.5;
      beamMat.opacity = br * 0.075; shaftMat.opacity = 0.045 * (1 - br * 0.6);
      // ：
      for (const c of anchors.curtains) { const k = state.curtain; const zc = c.zc + (c.side * (4.55 + c.k * 0.16) - c.zc) * k; c.mesh.position.z = zc; c.mesh.scale.z = 1 - k * 0.72; }
      // 
      const cu = anchors.carousel.userData; cu.speed = damp(cu.speed, state.show * 1.6, 1.5, dt); cu.drum.rotation.y += cu.speed * dt;
      cu.glass.emissiveIntensity = 0.05 + state.show * 2.6;
      for (const g of anchors.footlights) g.emissiveIntensity = 0.04 + state.show * 2.0;
      // 
      if (br > 0.03) {
        for (let i = 0; i < DUST; i++) {
          const d = dustData[i]; const u = (d.u + t * d.sp) % 1; const v = d.v, w = d.w;
          const x0 = cx - 6 + v * 12, y0 = wallH + 0.4 + w * 5.0, z0 = cz + 12.6 - w * 2.4; const k = -(y0 - 0.1) / sunTo.y;
          const x = x0 + sunTo.x * k * u + Math.sin(t * 0.4 + d.p) * 0.25, y = y0 + sunTo.y * k * u, z = z0 + sunTo.z * k * u + Math.cos(t * 0.33 + d.p) * 0.25;
          dm.makeScale(d.s, d.s, d.s); dm.setPosition(x, y, z); dust.setMatrixAt(i, dm);
        }
        dust.instanceMatrix.needsUpdate = true;
      }
    },
    reset() { state.breach = state.breachT = 0; state.show = state.showT = 0; state.curtain = state.curtainT = 0; },
  };
  return api;
}

// ： + 
function floorStage(b, mats, x0, z0, x1, z1, y) {
  b.box(mats.wood, x1 - x0, y, z1 - z0, { pos: [(x0 + x1) / 2, y / 2, (z0 + z1) / 2], color: C.woodMid, r: 0.02, mottle: 0.08 });
  for (let i = 0; i < 9; i++) b.box(mats.wood, 0.04, y + 0.02, z1 - z0 + 0.04, { pos: [x0 + 0.6 + i * 0.75, y / 2, (z0 + z1) / 2], color: C.woodDark, r: 0.01 });
  b.box(mats.brass, 0.06, 0.1, z1 - z0, { pos: [x0 - 0.02, y - 0.05, (z0 + z1) / 2], r: 0.02 });
}

function starShape(R) {
  const s = new THREE.Shape(); const n = 5;
  for (let i = 0; i < n * 2; i++) { const rr = i % 2 ? R * 0.45 : R; const a = (i / (n * 2)) * TAU + Math.PI / 2; if (i) s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  s.closePath(); return s;
}
