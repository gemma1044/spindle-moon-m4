//  B：（， + ）+  + //
import * as THREE from 'three';
import { LAYOUT, LAYER } from '../config.js';
import { Builder, C, roundedBox, hexToRgb } from './kit.js';
import { wall, floor, pendantLamp, wallLamp, spool, spoolRack, feltRolls, loom, sewingMachine, crate, sandbag, ladder, hangRing, chalkDecal, sign } from './props.js';
import { bellStand, cart, railTrack, bladder, zoetrope } from './props_big.js';
import { place, solid, at } from './place.js';
import { mulberry32, damp, noise1 } from '../core/util.js';

export function buildZoneWorkshop(ctx) {
  const { mats, world } = ctx; const group = new THREE.Group(); group.name = 'workshop'; ctx.group = group;
  const b = new Builder(mats, 201); const rng = mulberry32(17);
  const W = LAYOUT.workshop, MY = W.mezzY, H = W.h, L = LAYOUT.loft, D = LAYOUT.duct;
  const anchors = { bells: [], carts: [], plates: [], bladders: [], rings: [], interact: [], pickups: [], sandbags: [], sockets: [], vents: [] };

  // ------------------------------------------------  / 
  floor(b, mats, 'wood', W.x0, W.z0, W.x1, W.z1, 0, { along: 'x', board: 0.32 });
  solid(ctx, W.x0, -0.5, W.z0, W.x1, 0, W.z1, 'wood');
  // 
  b.box(mats.felt, 20, 0.02, 2.6, { pos: [17, 0.012, -0.2], color: C.feltRed, r: 0.008, mottle: 0.06 });
  b.box(mats.felt, 20.3, 0.014, 2.9, { pos: [17, 0.007, -0.2], color: C.feltMustard, r: 0.006 });
  for (let i = 0; i < 40; i++) b.add(roundedBox(0.1, 0.012, 0.02, 0.004, 1), mats.thread, { pos: [7.3 + i * 0.5, 0.024, 1.05], color: 0x2a2422 });
  // ： + 
  wall(b, mats, 'tin', W.x0, W.z0, W.x1, W.z0, H, H + 0.16, { thick: 0.2, face: 0, color: C.tinDark, panel: 2.4 });
  b.box(mats.tin, W.x1 - W.x0, 0.14, W.z1 - W.z0, { pos: [(W.x0 + W.x1) / 2, H + 0.07, 0], color: C.tinDark, r: 0.01 });
  solid(ctx, W.x0, H, W.z0, W.x1, H + 0.3, W.z1, 'tin');
  for (const x of [9.5, 14, 18.5, 23, 27.5]) {
    b.box(mats.wood, 0.2, 0.3, W.z1 - W.z0, { pos: [x, H - 0.15, 0], grain: 'z', color: C.woodDark, r: 0.02 });
    for (const sz of [-1, 1]) { b.rod(mats.wood, [x, H - 0.3, sz * 10.6], [x, H - 1.5, sz * 7.6], 0.07, { seg: 6, color: C.woodMid, grain: 'z' }); b.box(mats.wood, 0.16, 1.5, 0.16, { pos: [x, H - 0.75, sz * 7.6], grain: 'y', color: C.woodMid, r: 0.02 }); }
    b.rod(mats.wood, [x, H - 1.5, -7.6], [x, H - 1.5, 7.6], 0.06, { seg: 6, color: C.woodMid, grain: 'z' });
  }

  // ------------------------------------------------ ：，
  const wallSeg = (ax, az, bx, bz, y0, y1, face) => {
    if (y0 < MY) wall(b, mats, 'wood', ax, az, bx, bz, y0, Math.min(y1, MY), { thick: 0.2, face, color: C.woodMid });
    if (y1 > MY) wall(b, mats, 'felt', ax, az, bx, bz, Math.max(y0, MY), y1, { thick: 0.16, face, color: C.feltBlue, pitch: 0.7 });
    solid(ctx, Math.min(ax, bx) - 0.12, y0, Math.min(az, bz) - 0.12, Math.max(ax, bx) + 0.12, y1, Math.max(az, bz) + 0.12, 'wood');
  };
  wallSeg(W.x0, W.z0, W.x1, W.z0, 0, H, 1);                     // 
  wallSeg(W.x1, W.z1, W.x0, W.z1, 0, H, 1);                     // 
  // （）
  const AL = LAYOUT.airlock;
  wallSeg(W.x0, W.z1, W.x0, AL.z1 + 0.2, 0, H, 1); wallSeg(W.x0, AL.z0 - 0.2, W.x0, W.z0, 0, H, 1);
  wall(b, mats, 'wood', W.x0, AL.z1 + 0.2, W.x0, AL.z0 - 0.2, AL.h + 0.2, MY, { thick: 0.2, face: 1, color: C.woodMid });
  wall(b, mats, 'felt', W.x0, AL.z1 + 0.2, W.x0, AL.z0 - 0.2, MY, H, { thick: 0.16, face: 1, color: C.feltBlue, pitch: 0.7 });
  solid(ctx, W.x0 - 0.12, AL.h, AL.z0, W.x0 + 0.12, H, AL.z1, 'wood');
  // （）
  const G = LAYOUT.gate;
  wallSeg(W.x1, W.z0, W.x1, G.z0, 0, H, 1); wallSeg(W.x1, G.z1, W.x1, W.z1, 0, H, 1);
  wall(b, mats, 'wood', W.x1, G.z0, W.x1, G.z1, G.h, MY, { thick: 0.2, face: 1, color: C.woodMid });
  wall(b, mats, 'wood', W.x1, G.z0, W.x1, -0.95, MY, 6.7, { thick: 0.2, face: 1, color: C.woodMid }); wall(b, mats, 'wood', W.x1, 0.95, W.x1, G.z1, MY, 6.7, { thick: 0.2, face: 1, color: C.woodMid });
  wall(b, mats, 'felt', W.x1, G.z0, W.x1, G.z1, 6.7, H, { thick: 0.16, face: 1, color: C.feltBlue, pitch: 0.7 });
  solid(ctx, W.x1 - 0.12, G.h, G.z0, W.x1 + 0.12, MY, G.z1, 'wood'); solid(ctx, W.x1 - 0.12, MY, G.z0, W.x1 + 0.12, 6.7, -0.95, 'wood'); solid(ctx, W.x1 - 0.12, MY, 0.95, W.x1 + 0.12, 6.7, G.z1, 'wood'); solid(ctx, W.x1 - 0.12, 6.7, G.z0, W.x1 + 0.12, H, G.z1, 'wood');

  // ------------------------------------------------ （U ）
  const strips = [[W.x0, W.z0, W.x1, -7.8], [26.8, -7.8, W.x1, W.z1], [L.x1, 7.8, 26.8, W.z1]];
  for (const [x0, z0, x1, z1] of strips) {
    floor(b, mats, 'wood', x0, z0, x1, z1, MY, { along: 'x', board: 0.28, thick: 0.1 });
    solid(ctx, x0, MY - 0.12, z0, x1, MY, z1, 'wood');
  }
  // 
  const posts = [[8, -7.8], [12, -7.8], [16, -7.8], [20, -7.8], [24, -7.8], [26.8, -7.8], [26.8, -4], [26.8, 0], [26.8, 4], [26.8, 7.8], [23, 7.8], [19, 7.8], [15, 7.8], [11.4, 7.8]];
  for (const [x, z] of posts) {
    b.box(mats.wood, 0.16, MY - 0.1, 0.16, { pos: [x, (MY - 0.1) / 2, z], grain: 'y', color: C.woodDark, r: 0.02 });
    b.box(mats.wood, 0.3, 0.1, 0.3, { pos: [x, 0.05, z], grain: 'x', color: C.woodMid, r: 0.02 });
    world.addBox(new THREE.Vector3(x, (MY - 0.1) / 2, z), new THREE.Vector3(0.09, (MY - 0.1) / 2, 0.09), { material: 'wood' });
    b.box(mats.wood, 0.5, 0.12, 0.2, { pos: [x, MY - 0.2, z], grain: 'x', color: C.woodMid, r: 0.02 });
  }
  // ： + 
  const rail = (ax, az, bx, bz) => {
    const Lr = Math.hypot(bx - ax, bz - az); const n = Math.max(1, Math.round(Lr / 1.6));
    for (let i = 0; i <= n; i++) { const t = i / n; b.box(mats.wood, 0.07, 1.05, 0.07, { pos: [ax + (bx - ax) * t, MY + 0.52, az + (bz - az) * t], grain: 'y', color: C.woodMid, r: 0.012 }); b.sphere(mats.brass, 0.045, { pos: [ax + (bx - ax) * t, MY + 1.07, az + (bz - az) * t], seg: 8, rings: 5 }); }
    for (const y of [MY + 0.55, MY + 0.98]) for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n; const sag = 0.05; b.rod(mats.thread, [ax + (bx - ax) * t0, y, az + (bz - az) * t0], [ax + (bx - ax) * (t0 + t1) / 2, y - sag, az + (bz - az) * (t0 + t1) / 2], 0.014, { seg: 5, color: 0x8a7350 }); b.rod(mats.thread, [ax + (bx - ax) * (t0 + t1) / 2, y - sag, az + (bz - az) * (t0 + t1) / 2], [ax + (bx - ax) * t1, y, az + (bz - az) * t1], 0.014, { seg: 5, color: 0x8a7350 }); }
    // （）
    const cx = (ax + bx) / 2, cz = (az + bz) / 2; const hx = Math.abs(bx - ax) / 2 + 0.04, hz = Math.abs(bz - az) / 2 + 0.04;
    world.addBox(new THREE.Vector3(cx, MY + 0.55, cz), new THREE.Vector3(hx, 0.55, hz), { material: 'wood', ray: false });
  };
  rail(W.x0 + 0.3, -7.8, 26.8, -7.8); rail(26.8, -7.8, 26.8, 7.8); rail(26.8, 7.8, L.x1 + 0.3, 7.8);

  // （）
  const ringDefs = [[13, -6.3, 1.25], [21, -6.3, 1.25], [17.5, 6.4, 1.25], [25.4, 2.2, 1.25]];
  ringDefs.forEach(([x, z, drop], i) => {
    const r = hangRing(ctx, { drop, color: [C.feltRed, C.feltMustard, C.feltTeal, C.feltRed][i] }); place(ctx, r, x, H - 1.5, z);
    anchors.rings.push({ id: 'ws' + i, pos: new THREE.Vector3(x, H - 1.5 - drop + 0.16, z), prop: r });
  });

  // ------------------------------------------------ 
  place(ctx, spoolRack(ctx, { w: 2.4, seed: 3 }), 9.2, 0, -10.55, 0);
  place(ctx, spoolRack(ctx, { w: 2.4, seed: 4 }), 12.6, 0, -10.55, 0);
  place(ctx, spoolRack(ctx, { w: 2.4, seed: 9, rows: 3 }), 16.0, 0, -10.55, 0);
  place(ctx, feltRolls(ctx, { n: 5 }), 19.6, 0, -9.6, Math.PI / 2);
  place(ctx, loom(ctx, { cloth: C.feltRed }), 10.5, 0, -4.6, 0.25);
  place(ctx, loom(ctx, { cloth: C.feltBlue, w: 1.4 }), 15.2, 0, -5.4, -0.12);
  place(ctx, crate(ctx, { w: 1.0, h: 0.8, d: 0.8 }), 23.6, 0.4, -10.3, 0.1);
  place(ctx, crate(ctx, { w: 0.8, h: 0.6, d: 0.7 }), 23.5, 1.1, -10.35, -0.2);
  place(ctx, crate(ctx, { w: 1.1, h: 0.9, d: 0.9 }), 24.9, 0.45, -10.2, 0.3);
  place(ctx, crate(ctx, { w: 0.9, h: 0.7, d: 0.8 }), 8.2, 0.35, 3.6, 0.4);
  //  +  + 
  {
    const tb = new Builder(mats, 210);
    tb.box(mats.wood, 3.2, 0.07, 0.9, { pos: [0, 0.86, 0], grain: 'x', color: C.woodLight, r: 0.015 });
    for (const sx of [-1.45, 1.45]) for (const sz of [-0.36, 0.36]) tb.box(mats.wood, 0.09, 0.83, 0.09, { pos: [sx, 0.415, sz], grain: 'y', color: C.woodDark, r: 0.012 });
    tb.box(mats.wood, 3.0, 0.05, 0.7, { pos: [0, 0.3, 0], grain: 'x', color: C.woodMid, r: 0.01 });
    tb.box(mats.felt, 1.1, 0.012, 0.7, { pos: [0.8, 0.9, 0], color: C.feltGreen, r: 0.004 });
    // 
    for (let i = 0; i < 5; i++) { const x = -1.3 + i * 0.24; tb.cyl(mats.glass, 0.08, 0.08, 0.2, { pos: [x, 1.0, -0.2], seg: 12 }); tb.cyl(mats.wax, 0.07, 0.07, 0.13, { pos: [x, 0.965, -0.2], seg: 12, color: i % 2 ? C.waxRed : C.wax }); tb.cyl(mats.wood, 0.085, 0.085, 0.03, { pos: [x, 1.11, -0.2], seg: 12, color: C.woodDark }); }
    // 
    tb.lathe(mats.tin, [[0, 0], [0.08, 0], [0.08, 0.1], [0.02, 0.16], [0.015, 0.3], [0, 0.3]], { pos: [-0.1, 0.895, 0.2], seg: 12, color: C.paintRed ?? 0xa8402f });
    tb.rod(mats.tin, [0.0, 1.15, 0.2], [0.14, 1.22, 0.2], 0.008, { seg: 5 });
    for (const s of [-1, 1]) { tb.torus(mats.tin, 0.035, 0.008, { pos: [0.5 + s * 0.03, 0.905, 0.25], rot: [Math.PI / 2, 0, 0], seg: 12, tube: 5 }); tb.rod(mats.tin, [0.5 + s * 0.03, 0.905, 0.28], [0.5, 0.905, 0.46], 0.007, { seg: 5 }); }
    const t = tb.build(); place(ctx, t, 21.4, 0, -10.35, 0);
    world.addBox(new THREE.Vector3(21.4, 0.45, -10.35), new THREE.Vector3(1.6, 0.45, 0.45), { material: 'wood' });
    place(ctx, sewingMachine(ctx), 21.0, 0.895, -10.3, 0.15);
    place(ctx, spool(ctx, { color: C.threadGold }), 22.4, 0.99, -10.2, 0);
    place(ctx, spool(ctx, { color: C.feltBlue }), 22.65, 0.99, -10.4, 0);
  }
  // （）
  place(ctx, ladder(ctx, 3.6), 28.9, 0, -9.9, 0.4);
  // 
  for (let i = 0; i < 9; i++) { const s = spool(ctx, { r: 0.06 + rng() * 0.03, h: 0.1 + rng() * 0.06, color: [C.threadRed, C.threadGold, C.feltBlue, C.thread, C.feltGreen][i % 5] }); s.position.set(8.5 + rng() * 17, 0.06, -8.5 + rng() * 16); s.rotation.set(rng() < 0.4 ? Math.PI / 2 : 0, rng() * 6, 0); if (s.rotation.x) s.position.y = 0.065; group.add(s); }
  for (let i = 0; i < 7; i++) b.box(mats.felt, 0.3 + rng() * 0.5, 0.012, 0.2 + rng() * 0.4, { pos: [8 + rng() * 17, 0.008, -7 + rng() * 14], rot: [0, rng() * 3, 0], color: [C.feltRed, C.feltMustard, C.feltBlue, C.feltCream, C.feltGreen][i % 5], r: 0.004 });

  // ------------------------------------------------ 
  const railA = new THREE.Vector3(9.6, 0.14, 3.0), railB = new THREE.Vector3(27.0, 0.14, 3.0);
  place(ctx, railTrack(ctx, railA, railB), 0, 0, 0);
  const wc = cart(ctx, { w: 1.15, d: 0.78, chalk: ['TOO LIGHT !', '— in chalk'] }); wc.position.set(10.4, 0.14, 3.0); group.add(wc);
  anchors.carts.push({ id: 'workshop', rail: [railA.clone().setX(10.4), railB], pos: 0, mass: 0.5, loaded: false, prop: wc, axis: 'x' });
  {
    const pb = new Builder(mats, 220);
    pb.box(mats.brass, 1.3, 0.05, 1.3, { pos: [0, 0.045, 0], r: 0.012 }); pb.box(mats.paint, 1.14, 0.02, 1.14, { pos: [0, 0.075, 0], color: C.paintMustard, r: 0.006 });
    pb.rivets(mats.brass, [[-0.58, 0.07, -0.58], [0.58, 0.07, -0.58], [-0.58, 0.07, 0.58], [0.58, 0.07, 0.58]], [0, 1, 0], 0.02);
    const pm = pb.build(); pm.name = 'plateTop'; const plate = new THREE.Group(); plate.position.set(27.6, 0, 3.0); plate.add(pm); group.add(plate);
    anchors.plates.push({ id: 'gatePlate', pos: new THREE.Vector3(27.6, 0, 3.0), half: 0.62, prop: plate, needMass: 1.5 });
    // 
    b.rod(mats.brass, [28.25, 0.05, 3.0], [29.3, 0.05, 3.0], 0.03, { seg: 8 });
  }
  // 
  const bagPos = [[11.6, 0.12, 6.4], [12.3, 0.12, 6.9], [11.5, 0.12, 7.3], [12.1, 0.36, 6.85]];
  bagPos.forEach(([x, y, z], i) => { const s = sandbag(ctx, { color: i % 2 ? C.feltGrey : 0xa39a86 }); s.position.set(x, y, z); s.rotation.y = i * 1.3; group.add(s); anchors.sandbags.push({ id: 'bag' + i, pos: new THREE.Vector3(x, y + 0.1, z), prop: s }); });
  { const d = chalkDecal(ctx, 'SANDBAGS ↓', { width: 1.6, w: 512, h: 128, size: 90 }); d.position.set(12.0, 0.03, 5.2); group.add(d); }
  { const d = chalkDecal(ctx, 'COUNTERWEIGHT CART → PLATE', { width: 3.0, w: 1024, h: 128, size: 74 }); d.position.set(18.5, 0.03, 4.2); group.add(d); }

  // ------------------------------------------------ 
  const gate = new THREE.Group(); gate.position.set(W.x1 - 0.05, 0, 0); group.add(gate);
  {
    const gb = new Builder(mats, 230);
    gb.box(mats.paint, 0.1, G.h, G.z1 - G.z0, { pos: [0, G.h / 2, 0], color: C.paintMustard, r: 0.02 });
    for (const y of [0.12, G.h / 2, G.h - 0.12]) gb.box(mats.tin, 0.14, 0.14, G.z1 - G.z0 + 0.04, { pos: [0, y, 0], color: C.tinDark, r: 0.02 });
    for (const z of [G.z0 + 0.08, 0, G.z1 - 0.08]) gb.box(mats.tin, 0.14, G.h, 0.1, { pos: [0, G.h / 2, z], color: C.tinDark, r: 0.02 });
    const rp = []; for (let i = 0; i < 9; i++) for (const z of [G.z0 + 0.08, 0, G.z1 - 0.08]) rp.push([-0.072, 0.3 + i * 0.35, z]); gb.rivets(mats.tin, rp, [-1, 0, 0], 0.02, 0xe8ebee);
    gb.box(mats.paint, 0.02, 0.5, 2.4, { pos: [-0.06, 1.9, 0], color: C.paintBlack ?? 0x23211f, r: 0.004 });
    const s = sign(ctx, ['CLOCKTOWER', '↑ LIFT SHAFT'], { w: 512, h: 256, bg: '#23211f', color: '#f3e6c8', width: 1.5, size: 80, thick: 0 }); s.position.set(-0.075, 1.9, 0); s.rotation.y = -Math.PI / 2; gate.add(s);
    gate.add(gb.build());
  }
  const gateCol = solid(ctx, W.x1 - 0.2, 0, G.z0, W.x1 + 0.15, G.h, G.z1, 'tin', { tag: 'gate' });
  // 
  for (const sz of [-1, 1]) b.box(mats.tin, 0.34, G.h + 3.5, 0.14, { pos: [W.x1 - 0.1, (G.h + 3.5) / 2, sz * (G.z1 + 0.07)], color: C.tinDark, r: 0.02 });
  b.box(mats.tin, 0.34, 0.16, G.z1 - G.z0 + 0.3, { pos: [W.x1 - 0.1, G.h + 0.08, 0], color: C.tinDark, r: 0.02 });
  // 
  const winch = new THREE.Group(); winch.position.set(29.25, 0, 3.0); group.add(winch);
  {
    const wb = new Builder(mats, 240);
    wb.box(mats.tin, 0.9, 0.12, 1.1, { pos: [0, 0.06, 0], color: C.tinDark, r: 0.02 });
    for (const sz of [-0.42, 0.42]) wb.extrude(mats.tin, [[-0.3, 0], [0.3, 0], [0.2, 0.95], [-0.2, 0.95]], 0.05, { pos: [0, 0.12, sz], color: C.tin, bevel: 0.008 });
    wb.cyl(mats.wood, 0.2, 0.2, 0.78, { pos: [0, 0.75, 0], rot: [Math.PI / 2, 0, 0], seg: 18, color: C.woodMid });
    for (let i = 0; i < 9; i++) wb.torus(mats.thread, 0.215, 0.016, { pos: [0, 0.75, -0.3 + i * 0.075], seg: 18, tube: 5, color: 0x8a7350 });
    // 
    wb.cyl(mats.brass, 0.24, 0.24, 0.04, { pos: [0, 0.75, 0.52], rot: [Math.PI / 2, 0, 0], seg: 12 });
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; wb.box(mats.brass, 0.07, 0.05, 0.04, { pos: [Math.cos(a) * 0.25, 0.75 + Math.sin(a) * 0.25, 0.52], rot: [0, 0, a + 0.6], r: 0.006 }); }
    wb.box(mats.tin, 0.05, 0.05, 0.1, { pos: [0.27, 0.93, 0.55], rot: [0, 0, 0.5], color: C.tinDark });
    // 
    wb.cyl(mats.brass, 0.16, 0.16, 0.05, { pos: [-0.28, 1.25, 0.1], rot: [0, 0, Math.PI / 2], seg: 18 }); wb.cyl(mats.paint, 0.14, 0.14, 0.052, { pos: [-0.28, 1.25, 0.1], rot: [0, 0, Math.PI / 2], seg: 18, color: C.paintCream });
    wb.rod(mats.brass, [-0.1, 0.12, 0.1], [-0.1, 1.1, 0.1], 0.022, { seg: 8 }); wb.rod(mats.brass, [-0.1, 1.1, 0.1], [-0.26, 1.1, 0.1], 0.022, { seg: 8 });
    const g = wb.build(); winch.add(g);
    // （）
    const nb = new Builder(mats, 241); nb.box(mats.paint, 0.012, 0.11, 0.012, { pos: [0, 0.05, 0], color: C.paintRed, r: 0.002 }); const needle = nb.build(); needle.position.set(-0.315, 1.25, 0.1); winch.add(needle); winch.userData.needle = needle;
    // 
    const cb = new Builder(mats, 242); cb.rod(mats.brass, [0, 0, 0], [0.3, 0, 0], 0.02, { seg: 6 }); cb.rod(mats.wood, [0.3, 0, 0], [0.3, 0, 0.16], 0.03, { seg: 8, color: C.woodDark }); const crank = cb.build(); crank.position.set(0, 0.75, 0.6); winch.add(crank); winch.userData.crank = crank;
    // 
    const ch = new Builder(mats, 243);
    ch.rod(mats.tin, [0, 0.95, -0.3], [0.4, G.h + 0.3, -2.2], 0.02, { seg: 6, color: C.tinDark });
    winch.add(ch.build());
    world.addBox(new THREE.Vector3(29.25, 0.6, 3.0), new THREE.Vector3(0.48, 0.6, 0.58), { material: 'tin', tag: 'winch' });
  }
  anchors.winch = winch;
  // 
  {
    const vb = new Builder(mats, 250); const vx = W.x1 - 0.25, vz = -2.9;
    vb.cyl(mats.brass, 0.26, 0.3, 0.3, { pos: [0, 0.5, 0], rot: [0, 0, Math.PI / 2], seg: 18 }); vb.torus(mats.brass, 0.27, 0.035, { pos: [-0.15, 0.5, 0], rot: [0, Math.PI / 2, 0], seg: 18, tube: 6 });
    vb.cyl(mats.black, 0.22, 0.22, 0.02, { pos: [-0.16, 0.5, 0], rot: [0, 0, Math.PI / 2], seg: 18 });
    vb.rivets(mats.brass, Array.from({ length: 8 }, (_, i) => [-0.16, 0.5 + Math.cos(i * 0.785) * 0.27, Math.sin(i * 0.785) * 0.27]), [-1, 0, 0], 0.018);
    vb.rod(mats.brass, [0.1, 0.5, 0], [0.25, 0.5, 0], 0.12, { seg: 10 });
    const v = vb.build(); v.position.set(vx, 0, vz); group.add(v);
    anchors.vents.push({ id: 'gateVent', pos: new THREE.Vector3(vx - 0.55, 0.5, vz), radius: 0.5, normal: new THREE.Vector3(-1, 0, 0) });
    const d = chalkDecal(ctx, 'LEAK !', { width: 1.3, w: 512, h: 128, size: 100 }); d.position.set(27.9, 0.03, -2.9); d.rotation.z = Math.PI / 2; group.add(d);
  }
  // （②，）
  const bellA = bellStand(ctx, { label: 'II', h: 2.1 }); place(ctx, bellA, 27.3, 0, -4.3, -Math.PI / 2 + 0.5);
  const bellB = bellStand(ctx, { label: 'III', h: 2.1 }); place(ctx, bellB, 23.2, 0, -6.2, -Math.PI / 2 + 0.2);
  const ryA = -Math.PI / 2 + 0.5, ryB = -Math.PI / 2 + 0.2;
  anchors.bells.push({ id: 'gateA', pos: new THREE.Vector3(27.3 + 0.42 * Math.sin(ryA), 2.2, -4.3 + 0.42 * Math.cos(ryA)), facing: new THREE.Vector3(-1, 0, 0.4).normalize(), prop: bellA, shutter: true });
  anchors.bells.push({ id: 'gateB', pos: new THREE.Vector3(23.2 + 0.42 * Math.sin(ryB), 2.2, -6.2 + 0.42 * Math.cos(ryB)), facing: new THREE.Vector3(-1, 0, 0.3).normalize(), prop: bellB });
  // （，②）
  const shutter = new THREE.Group(); shutter.position.set(26.75, 0, -4.0);
  { const sb = new Builder(mats, 260); sb.box(mats.tin, 0.04, 0.9, 0.8, { pos: [0, 0, 0], color: C.tin, r: 0.01 }); const rp = []; for (const [y, z] of [[-0.38, -0.33], [-0.38, 0.33], [0.38, -0.33], [0.38, 0.33]]) rp.push([-0.022, y, z]); sb.rivets(mats.tin, rp, [-1, 0, 0], 0.016, 0xe8ebee); sb.box(mats.brass, 0.05, 0.05, 0.1, { pos: [-0.03, 0.1, 0], r: 0.01 }); shutter.add(sb.build()); }
  group.add(shutter);
  const shutterCol = world.addBox(new THREE.Vector3(26.75, 2.2, -4.0), new THREE.Vector3(0.06, 0.5, 0.45), { material: 'tin', tag: 'shutter', ray: true, solid: false });

  // ------------------------------------------------ （）
  const socketDefs = [[15.4, 0, -9.3], [28.3, MY, 9.2]];
  socketDefs.forEach(([x, y, z], i) => {
    const sb = new Builder(mats, 270 + i); const glass = mats.lampGlass.clone(); glass.emissiveIntensity = 0.05;
    sb.cyl(mats.brass, 0.3, 0.36, 0.12, { pos: [0, 0.06, 0], seg: 18 }); sb.torus(mats.brass, 0.3, 0.03, { pos: [0, 0.13, 0], rot: [Math.PI / 2, 0, 0], seg: 18, tube: 6 });
    for (let k = 0; k < 3; k++) { const a = k * 2.094; sb.rod(mats.brass, [Math.cos(a) * 0.28, 0.12, Math.sin(a) * 0.28], [Math.cos(a) * 0.2, 0.3, Math.sin(a) * 0.2], 0.014, { seg: 5 }); }
    sb.sphere(glass, 0.05, { pos: [0, 0.2, 0], seg: 10, rings: 6 });
    sb.cyl(mats.tin, 0.05, 0.05, 0.9, { pos: [0, -0.45, 0], seg: 8, color: C.tinDark }); sb.cyl(mats.tin, 0.2, 0.24, 0.05, { pos: [0, -0.875, 0], seg: 12, color: C.tinDark });
    const g = sb.build(); g.position.set(x, y + 0.9, z); group.add(g);
    anchors.sockets.push({ id: 'socket' + i, pos: new THREE.Vector3(x, y + 0.9 + 0.5, z), prop: g, glass });
  });

  // ------------------------------------------------  ×4
  const blDefs = [[18.6, 0.5, 6.6, C.feltMustard], [24.6, 0.5, -8.6, C.feltTeal], [13.4, 2.9, 7.4, C.feltPink], [26.0, 0.5, 6.2, C.feltGreen]];
  blDefs.forEach(([x, y, z, col], i) => { const bl = bladder(ctx, { color: col, patch: [C.feltRed, C.feltCream, C.feltBlue, C.feltRed][i], layer: LAYER.WORKSHOP }); bl.position.set(x, y, z); group.add(bl); anchors.bladders.push({ id: 'b' + i, pos: new THREE.Vector3(x, y, z), prop: bl }); });
  { const d = chalkDecal(ctx, 'GLOW-BLADDER: NEEDLE POPS · THREAD TOWS', { width: 2.6, w: 1024, h: 128, size: 62 }); d.position.set(20.5, 0.03, 7.6); group.add(d); }

  // ------------------------------------------------ ： →  → 
  {
    // （）
    wall(b, mats, 'paper', D.x1, D.z0, D.x1, D.z1, 0, MY, { thick: 0.1, face: 1, color: C.paper });
    wall(b, mats, 'paper', D.x0 - 0.5, D.z0, 6.4, D.z0, 0, MY, { thick: 0.1, face: 0, color: C.paper }); wall(b, mats, 'paper', 7.9, D.z0, D.x1, D.z0, 0, MY, { thick: 0.1, face: 0, color: C.paper });
    wall(b, mats, 'paper', 6.4, D.z0, 7.9, D.z0, 2.05, MY, { thick: 0.1, face: 0, color: C.paper });
    solid(ctx, D.x1 - 0.05, 0, D.z0, D.x1 + 0.1, MY, D.z1, 'paper'); solid(ctx, 6, 0, D.z0 - 0.1, 6.45, MY, D.z0, 'paper'); solid(ctx, 7.85, 0, D.z0 - 0.1, D.x1, MY, D.z0, 'paper'); solid(ctx, 6.4, 2.05, D.z0 - 0.1, 7.9, MY, D.z0, 'paper');
    //  + 
    b.box(mats.tin, 0.1, 2.1, 0.1, { pos: [6.4, 1.05, D.z0 - 0.03], color: C.tinDark, r: 0.015 }); b.box(mats.tin, 0.1, 2.1, 0.1, { pos: [7.9, 1.05, D.z0 - 0.03], color: C.tinDark, r: 0.015 }); b.box(mats.tin, 1.6, 0.1, 0.1, { pos: [7.15, 2.1, D.z0 - 0.03], color: C.tinDark, r: 0.015 });
    for (let i = 0; i < 5; i++) b.box(mats.paper, 0.27, 0.5 + (i % 2) * 0.22, 0.012, { pos: [6.56 + i * 0.295, 2.05 - 0.25 - (i % 2) * 0.11, D.z0 - 0.02], rot: [0.06 * (i % 3 - 1), 0, 0], color: i % 2 ? C.paperGrey : C.paper, r: 0.004 });
    const s = sign(ctx, ['SERVICE HATCH'], { w: 512, h: 128, bg: '#3b3f44', color: '#f4efe2', width: 0.9, size: 74, tin: true }); s.position.set(7.15, 2.45, D.z0 - 0.065); s.rotation.y = Math.PI; group.add(s);
    // （）
    const n = 12, rise = MY / n, run = 0.28;
    for (let i = 0; i < n; i++) { const z0 = D.z0 + 0.15 + i * run; b.box(mats.paper, 1.9, (i + 1) * rise, run, { pos: [7.125, (i + 1) * rise / 2, z0 + run / 2], color: i % 2 ? C.paper : C.paperGrey, r: 0.01 }); b.box(mats.corr, 1.9, 0.03, run + 0.006, { pos: [7.125, (i + 1) * rise - 0.012, z0 + run / 2] }); solid(ctx, 6.15, 0, z0, 8.1, (i + 1) * rise, z0 + run, 'paper'); }
    const zTop = D.z0 + 0.15 + n * run;
    b.box(mats.paper, 1.9, MY, D.z1 - zTop, { pos: [7.125, MY / 2, (zTop + D.z1) / 2], color: C.paper, r: 0.01 }); solid(ctx, 6.15, 0, zTop, 8.1, MY, D.z1, 'paper');
    // （）
    b.box(mats.paper, 2.2, 0.1, 0.7, { pos: [7.1, MY + 0.05, D.z0 + 0.3], color: C.paperGrey, r: 0.01 });
    // ：
    floor(b, mats, 'wood', 8.15, L.z0, L.x1, L.z1, MY, { along: 'z', board: 0.26, thick: 0.1 }); solid(ctx, 8.15, MY - 0.12, L.z0, L.x1, MY, L.z1, 'wood');
    floor(b, mats, 'wood', 6.0, zTop, 8.15, L.z1, MY, { along: 'z', board: 0.26, thick: 0.1 }); solid(ctx, 6.0, MY - 0.12, zTop, 8.15, MY, L.z1, 'wood');
    floor(b, mats, 'wood', 6.0, L.z0, 6.15, zTop, MY, { along: 'z', board: 0.26, thick: 0.1 }); solid(ctx, 6.0, MY - 0.12, L.z0, 6.15, MY, zTop, 'wood');
    // ：（）
    wall(b, mats, 'paper', L.x0, L.z0, L.x1, L.z0, MY, L.y1, { thick: 0.1, face: 0, color: C.paperPink });
    wall(b, mats, 'paper', L.x1, L.z1, L.x1, 9.9, MY, L.y1, { thick: 0.1, face: 0, color: C.paper }); wall(b, mats, 'paper', L.x1, 8.1, L.x1, L.z0, MY, L.y1, { thick: 0.1, face: 0, color: C.paper });
    wall(b, mats, 'paper', L.x1, 9.9, L.x1, 8.1, 6.5, L.y1, { thick: 0.1, face: 0, color: C.paper });
    solid(ctx, L.x0, MY, L.z0 - 0.1, L.x1, L.y1, L.z0, 'paper'); solid(ctx, L.x1 - 0.05, MY, 9.9, L.x1 + 0.05, L.y1, L.z1, 'paper'); solid(ctx, L.x1 - 0.05, MY, L.z0, L.x1 + 0.05, L.y1, 8.1, 'paper'); solid(ctx, L.x1 - 0.05, 6.5, 8.1, L.x1 + 0.05, L.y1, 9.9, 'paper');
    b.box(mats.paper, L.x1 - L.x0 + 0.1, 0.1, L.z1 - L.z0 + 0.1, { pos: [(L.x0 + L.x1) / 2, L.y1 + 0.05, (L.z0 + L.z1) / 2], color: C.paperGrey, r: 0.01 }); solid(ctx, L.x0, L.y1, L.z0, L.x1, L.y1 + 0.2, L.z1, 'paper');
    // （）
    for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(roundedBox(0.02, 1.3 + (i % 2) * 0.3, 0.28, 0.008, 1), mats.felt); m.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(m.geometry.attributes.position.count * 3).fill(i % 2 ? 0.5 : 0.35), 3)); m.position.set(L.x1 + 0.07, 6.5 - 0.65 - (i % 2) * 0.15, 8.25 + i * 0.3); m.castShadow = true; group.add(m); }
    const s2 = sign(ctx, ['PROP ROOM'], { w: 512, h: 128, bg: '#e9dcc0', color: '#7a2f2a', width: 0.8, size: 80, thick: 0 }); s2.position.set(L.x1 + 0.065, 6.72, 9.0); s2.rotation.y = Math.PI / 2; group.add(s2);
    // ：
    const sb = new Builder(mats, 280);
    sb.box(mats.wood, 1.6, 0.06, 0.6, { pos: [9.6, MY + 0.78, 10.4], grain: 'x', color: C.woodMid, r: 0.012 });
    for (const sx of [8.9, 10.3]) sb.box(mats.wood, 0.07, 0.78, 0.5, { pos: [sx, MY + 0.39, 10.4], grain: 'y', color: C.woodDark, r: 0.01 });
    for (let i = 0; i < 4; i++) { const r = 0.16 + i * 0.05; sb.cyl(mats.paper, r, r, 0.012, { pos: [8.2 + i * 0.42, MY + 1.5 + (i % 2) * 0.3, 6.2], rot: [Math.PI / 2, 0, 0], seg: 20, color: [0xf3e3a8, C.paperBlue, C.paperPink, C.paper][i] }); sb.rod(mats.thread, [8.2 + i * 0.42, MY + 1.5 + (i % 2) * 0.3 + r, 6.2], [8.2 + i * 0.42, L.y1, 6.2], 0.004, { seg: 4, color: 0x2a2422 }); }
    sb.box(mats.wood, 0.06, 1.6, 2.6, { pos: [6.12, MY + 0.8, 8.4], grain: 'z', color: C.woodMid, r: 0.01 });
    for (let i = 0; i < 3; i++) sb.box(mats.wood, 0.3, 0.04, 2.5, { pos: [6.3, MY + 0.5 + i * 0.5, 8.4], grain: 'z', color: C.woodDark, r: 0.008 });
    for (let i = 0; i < 9; i++) { const z = 7.3 + (i % 5) * 0.5, y = MY + 0.62 + Math.floor(i / 5) * 0.5; sb.box(mats.paper, 0.2, 0.2, 0.3 + (i % 3) * 0.05, { pos: [6.3, y, z], color: [C.paper, C.paperPink, C.paperBlue][i % 3], r: 0.01 }); }
    group.add(sb.build());
    solid(ctx, 8.8, MY, 10.1, 10.4, MY + 0.8, 10.7, 'wood');
    const prog = sign(ctx, ['CURTAIN CALL', 'I · THE LANTERN ROLLS', 'II · THE DOME OPENS', 'III · LIGHT THE BEACON', 'IV · ________'], { w: 512, h: 640, bg: '#f0e6cc', color: '#3a2416', border: '#7a2f2a', stitch: true, width: 0.5, size: 46, lh: 104, thick: 0 }); prog.position.set(9.9, MY + 0.83, 10.4); prog.rotation.set(-Math.PI / 2, 0, 0.2); group.add(prog);
    anchors.interact.push({ id: 'program', pos: new THREE.Vector3(9.9, MY + 0.9, 10.3), text: 'The programme: the last line is blank.' });
    // （）
    const gs = spool(ctx, { r: 0.12, h: 0.2, color: C.threadGold }); gs.position.set(9.3, MY + 0.92, 10.35); group.add(gs);
    anchors.pickups.push({ id: 'goldSpool', pos: new THREE.Vector3(9.3, MY + 0.95, 10.35), kind: 'goldSpool', mesh: gs });
    const zt = zoetrope(ctx, { r: 0.32, h: 0.5, layer: LAYER.WORKSHOP, circuit: 'loft' }); place(ctx, zt, 9.7, MY, 6.9);
    place(ctx, pendantLamp(ctx, { drop: 0.5, r: 0.18, layer: LAYER.WORKSHOP, intensity: 5, distance: 6, color: 0xcfe2ff, cold: true, circuit: 'loft' }), 8.9, L.y1, 9.0);
    anchors.zoetrope = zt;
  }
  // 
  {
    const ra = new THREE.Vector3(7.15, 0.14, 4.72), rb = new THREE.Vector3(11.6, 0.14, 4.72);
    place(ctx, railTrack(ctx, ra, rb), 0, 0, 0);
    const bc = cart(ctx, { w: 1.55, d: 0.76, chalk: ['PROPS · DO NOT MOVE'] }); bc.position.copy(ra); group.add(bc);
    anchors.carts.push({ id: 'blocker', rail: [ra, rb], pos: 0, mass: 3, loaded: true, prop: bc, axis: 'x', blocker: true });
  }

  // ------------------------------------------------  + 
  {
    const T = LAYOUT.tower; const x0 = W.x1, x1 = T.cx - T.rIn - T.wall + 0.1; // 30 → 33.9
    floor(b, mats, 'tin', x0, -1.7, x1 + 0.3, 1.7, 0, { color: C.tinDark, panel: 1.0 }); solid(ctx, x0, -0.5, -1.7, x1 + 0.4, 0, 1.7, 'tin');
    wall(b, mats, 'tin', x0, 1.7, x1 + 0.3, 1.7, 0, 3.5, { thick: 0.2, face: 1, color: C.tin, panel: 1.3 }); wall(b, mats, 'tin', x1 + 0.3, -1.7, x0, -1.7, 0, 3.5, { thick: 0.2, face: 1, color: C.tin, panel: 1.3 });
    b.box(mats.tin, x1 - x0 + 0.3, 0.16, 3.6, { pos: [(x0 + x1) / 2 + 0.15, 3.58, 0], color: C.tinDark, r: 0.01 });
    solid(ctx, x0, 0, 1.7, x1 + 0.4, 3.6, 1.9, 'tin'); solid(ctx, x0, 0, -1.9, x1 + 0.4, 3.6, -1.7, 'tin'); solid(ctx, x0, 3.5, -1.7, x1 + 0.4, 3.66, 1.7, 'tin');
    // 
    floor(b, mats, 'wood', x0, -0.95, x1 + 0.3, 0.95, MY, { along: 'x', board: 0.25, thick: 0.1 }); solid(ctx, x0, MY - 0.12, -0.95, x1 + 0.4, MY, 0.95, 'wood');
    wall(b, mats, 'paper', x0, 0.95, x1 + 0.3, 0.95, MY, 6.7, { thick: 0.1, face: 1, color: C.paper }); wall(b, mats, 'paper', x1 + 0.3, -0.95, x0, -0.95, MY, 6.7, { thick: 0.1, face: 1, color: C.paper });
    b.box(mats.paper, x1 - x0 + 0.3, 0.1, 2.0, { pos: [(x0 + x1) / 2 + 0.15, 6.75, 0], color: C.paperGrey, r: 0.01 });
    solid(ctx, x0, MY, 0.95, x1 + 0.4, 6.8, 1.15, 'paper'); solid(ctx, x0, MY, -1.15, x1 + 0.4, 6.8, -0.95, 'paper'); solid(ctx, x0, 6.7, -0.95, x1 + 0.4, 6.8, 0.95, 'paper');
    // （，）
    for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(roundedBox(0.02, 1.5 + (i % 3) * 0.25, 0.28, 0.008, 1), mats.felt); m.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(m.geometry.attributes.position.count * 3).fill(i % 2 ? 0.42 : 0.2), 3)); m.position.set(x0 - 0.08, 6.7 - 0.75 - (i % 3) * 0.12, -0.75 + i * 0.3); group.add(m); }
    place(ctx, wallLamp(ctx, { layer: LAYER.WORKSHOP, intensity: 4, distance: 6, paint: true, shadeColor: C.paintMustard }), 31.9, 2.75, -1.58, 0);
    place(ctx, pendantLamp(ctx, { drop: 0.55, r: 0.2, layer: LAYER.WORKSHOP, intensity: 4, distance: 5, color: 0xcfe2ff, cold: true }), 32.0, 6.7, 0);
    { const d = chalkDecal(ctx, 'CLOCKTOWER →', { width: 1.8, w: 512, h: 128, size: 84 }); d.position.set(27.6, 0.03, 0); group.add(d); }
  }

  // ------------------------------------------------ 
  const pend = [[10.5, -1.5, 2.3], [17.5, 0.6, 2.3], [24.5, 0.4, 2.3], [13.5, 5.0, 2.1], [21.5, 5.2, 2.1]];
  pend.forEach(([x, z, drop], i) => place(ctx, pendantLamp(ctx, { drop, r: 0.32, paint: true, shadeColor: [C.paintTeal, C.paintRed, C.paintTeal, C.paintMustard, C.paintRed][i], layer: LAYER.WORKSHOP, intensity: 16, distance: 12, circuit: 'workshop', flicker: 0.06 }), x, H - 1.5, z));
  const under = [[11, -10.86, 0], [18.2, -10.86, 0], [25.2, -10.86, 0], [15.5, 10.86, Math.PI], [22.5, 10.86, Math.PI]];
  under.forEach(([x, z, ry]) => place(ctx, wallLamp(ctx, { layer: LAYER.WORKSHOP, intensity: 5.5, distance: 7, paint: true, shadeColor: C.paintMustard, circuit: 'workshop' }), x, 3.5, z, ry));
  place(ctx, wallLamp(ctx, { layer: LAYER.WORKSHOP, intensity: 5.5, distance: 7, paint: true, shadeColor: C.paintMustard, circuit: 'workshop' }), 29.86, 3.5, -5.5, -Math.PI / 2);
  place(ctx, wallLamp(ctx, { layer: LAYER.WORKSHOP, intensity: 5.5, distance: 7, paint: true, shadeColor: C.paintMustard, circuit: 'workshop' }), 29.86, 3.5, 6.5, -Math.PI / 2);
  place(ctx, wallLamp(ctx, { layer: LAYER.WORKSHOP, intensity: 6, distance: 7, paint: true, shadeColor: C.paintRed, circuit: 'gate' }), 29.86, 3.95, 1.15, -Math.PI / 2);
  place(ctx, wallLamp(ctx, { layer: LAYER.WORKSHOP, intensity: 6, distance: 7, paint: true, shadeColor: C.paintRed, circuit: 'gate' }), 29.86, 3.95, -1.15, -Math.PI / 2);

  group.add(b.build());

  // ------------------------------------------------ 
  const fluffN = 150; const fluff = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.018, 0), new THREE.MeshStandardMaterial({ color: 0xf4efe2, roughness: 1, emissive: 0x3a2a18, emissiveIntensity: 0.5 }), fluffN);
  const fdata = []; const fm = new THREE.Matrix4();
  for (let i = 0; i < fluffN; i++) fdata.push({ x: W.x0 + 1 + rng() * (W.x1 - W.x0 - 2), y: 0.3 + rng() * 6.5, z: W.z0 + 1 + rng() * (W.z1 - W.z0 - 2), p: rng() * 6.28, s: 0.5 + rng() * 1.2, v: 0.1 + rng() * 0.25 });
  fluff.frustumCulled = false; group.add(fluff);

  const state = { gate: 0, gateT: 0, shutter: 0, shutterT: 0 };
  const api = {
    group, anchors, state,
    setGate(k) { state.gateT = k; }, setShutter(open) { state.shutterT = open ? 1 : 0; },
    update(dt, t) {
      state.gate = damp(state.gate, state.gateT, 1.2, dt); state.shutter = damp(state.shutter, state.shutterT, 4, dt);
      gate.position.y = state.gate * (G.h + 0.05); gateCol.enabled = state.gate < 0.8;
      shutter.position.y = state.shutter * 1.15; shutterCol.enabled = state.shutter < 0.5;
      for (const p of anchors.plates) { const top = p.prop.getObjectByName('plateTop'); if (top) top.position.y = damp(top.position.y, p.down ? -0.045 : 0, 12, dt); }
      const needle = winch.userData.needle; if (needle) needle.rotation.x = -1.2 + (winch.userData.pressure || 0) * 2.6;
      const crank = winch.userData.crank; if (crank) crank.rotation.z += (winch.userData.speed || 0) * dt * 4;
      for (let i = 0; i < fluffN; i++) {
        const f = fdata[i]; const y = f.y + Math.sin(t * f.v + f.p) * 0.35, x = f.x + Math.sin(t * f.v * 0.6 + f.p * 2) * 0.4, z = f.z + Math.cos(t * f.v * 0.5 + f.p) * 0.4;
        fm.makeScale(f.s, f.s, f.s); fm.setPosition(x, y, z); fluff.setMatrixAt(i, fm);
      }
      fluff.instanceMatrix.needsUpdate = true;
      const zt = anchors.zoetrope; if (zt && zt.userData.inner) zt.userData.inner.rotation.y += dt * (zt.userData.speed || 0);
    },
    reset() { state.gate = state.gateT = 0; state.shutter = state.shutterT = 0; for (const p of anchors.plates) p.down = false; },
  };
  return api;
}
