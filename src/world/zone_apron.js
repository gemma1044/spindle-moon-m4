//  A：（）→ （）
import * as THREE from 'three';
import { LAYOUT, LAYER } from '../config.js';
import { Builder, C, roundedBox, hexToRgb } from './kit.js';
import { wall, floor, pendantLamp, wallLamp, crate, chalkDecal, sign, spool } from './props.js';
import { bellStand, cart, railTrack, lander } from './props_big.js';
import { place, solid, at } from './place.js';
import { labelMaterial } from './materials.js';
import { mulberry32, noise1, damp, smoothstep, clamp } from '../core/util.js';

export function cardboardFlat(b, mats, cx, cz, ry, w, h, seed) {
  const rng = mulberry32(seed);
  const pts = [[-w / 2, -0.6]]; const n = 9;
  for (let i = 0; i <= n; i++) { const x = -w / 2 + (i / n) * w; const k = 0.75 + rng() * 0.5; pts.push([x, h * k * (i === 0 || i === n ? 0.85 : 1)]); }
  pts.push([w / 2, -0.6]);
  const M = at(cx, 0, cz, ry);
  const g = new THREE.Shape(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath();
  const geo = new THREE.ExtrudeGeometry(g, { depth: 0.22, bevelEnabled: false });
  geo.translate(0, 0, -0.11);
  const col = [C.paperGrey, C.paper, 0xb9b2a4, 0xd6cdbb][Math.floor(rng() * 4)];
  b.add(geo, mats.paper, { matrix: M, color: col, mottle: 0.1 });
  // ： + 
  for (let j = 0; j < 3; j++) { const y = 0.8 + j * (h * 0.26) + rng() * 0.4; b.add(roundedBox(w * 0.96, 0.09, 0.26, 0.01, 1), mats.paper, { matrix: M.clone().multiply(new THREE.Matrix4().makeTranslation(0, y, 0)), color: C.paperGrey }); }
  // 
  for (let j = 0; j < 3; j++) b.add(roundedBox(0.5, 0.2, 0.25, 0.01, 1), mats.paper, { matrix: M.clone().multiply(new THREE.Matrix4().makeTranslation((rng() - 0.5) * w * 0.8, 0.6 + rng() * h * 0.6, 0)).multiply(new THREE.Matrix4().makeRotationZ((rng() - 0.5) * 0.6)), color: rng() < 0.5 ? C.paperBlue : C.paperPink });
  // （）
  b.add(roundedBox(0.12, h * 0.9, 0.12, 0.02, 1), mats.wood, { matrix: M.clone().multiply(new THREE.Matrix4().makeTranslation(-w / 2 + 0.5, h * 0.45, 0.25)), grain: 'y', color: C.woodDark });
}

export function buildZoneApron(ctx) {
  const { mats, world } = ctx; const group = new THREE.Group(); group.name = 'apron'; ctx.group = group;
  const b = new Builder(mats, 101); const rng = mulberry32(7);
  const anchors = { bells: [], carts: [], plates: [], bladders: [], rings: [], interact: [], pickups: [], spawn: new THREE.Vector3(-27, 0, 1.5), spawnYaw: -Math.PI / 2 };
  const A = LAYOUT.apron;

  // ------------------------------------------------ （）
  {
    const W = 104, D = 96, sx = 72, sz = 64;
    const g = new THREE.PlaneGeometry(W, D, sx, sz); g.rotateX(-Math.PI / 2); g.translate(-24, 0, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const out = Math.max(Math.max(-46 - x, x - 0.5), Math.max(-30 - z, z - 30), 0);
      let h = (noise1(x * 0.35 + 40, 1) - 0.5) * 0.09 + (noise1(z * 0.4 + x * 0.13, 2) - 0.5) * 0.07;
      // 
      const d1 = Math.hypot(x + 12, z + 14), d2 = Math.hypot(x + 30, z - 16), d3 = Math.hypot(x + 8, z - 19);
      h -= 0.55 * Math.exp(-(d1 * d1) / 18) + 0.7 * Math.exp(-(d2 * d2) / 26) + 0.5 * Math.exp(-(d3 * d3) / 14);
      h += smoothstep(0, 12, out) * 5.5;
      if (x > -0.2) h = Math.min(h, -0.02); // 
      p.setY(i, h);
    }
    g.computeVertexNormals();
    b.add(g, mats.regolith, { color: 0xffffff, mottle: 0.05 });
    solid(ctx, -56, -2, -40, 0.3, 0, 40, 'paper');
  }

  // ------------------------------------------------ （）
  {
    let seed = 1;
    const ring = (x0, z0, x1, z1, rows) => {
      const L = Math.hypot(x1 - x0, z1 - z0); const n = Math.round(L / 8.5); const ang = Math.atan2(-(z1 - z0), x1 - x0);
      for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n; const off = r * 3.2; const nx = Math.sin(ang), nz = Math.cos(ang);
        cardboardFlat(b, mats, x0 + (x1 - x0) * t + nx * off, z0 + (z1 - z0) * t + nz * off, ang, L / n + 0.6, 5.2 + r * 3.4 + rng() * 1.4, seed++);
      }
    };
    ring(-49, -33, -49, 33, 2); ring(-49, -33, 1, -33, 2); ring(-49, 33, 1, 33, 2);
    ring(0.9, -33, 0.9, -11.6, 2); ring(0.9, 11.6, 0.9, 33, 2);
    solid(ctx, -51, 0, -34, -48.6, 16, 34, 'paper'); solid(ctx, -51, 0, -34.6, 1.5, 16, -32.6, 'paper'); solid(ctx, -51, 0, 32.6, 1.5, 16, 34, 'paper');
    solid(ctx, 0.5, 0, -34, 2.2, 16, -11.2, 'paper'); solid(ctx, 0.5, 0, 11.2, 2.2, 16, 34, 'paper');
  }

  // ------------------------------------------------ 
  const ld = lander(ctx); place(ctx, ld, LAYOUT.lander.x, 0, LAYOUT.lander.z, -0.35);
  world.addCylinder(new THREE.Vector3(LAYOUT.lander.x, 2.5, LAYOUT.lander.z), 1.42, 1.6, { material: 'tin', tag: 'lander' });
  solid(ctx, LAYOUT.lander.x - 1.9, 0, LAYOUT.lander.z - 1.9, LAYOUT.lander.x + 1.9, 0.95, LAYOUT.lander.z + 1.9, 'tin', { solid: false, ray: false });

  // ------------------------------------------------ ：
  const boxPos = [[-8.5, -6.5, 0.9], [-7.2, -6.5, 1.7], [-5.9, -6.5, 2.5]];
  boxPos.forEach(([x, z, h], i) => place(ctx, crate(ctx, { w: 1.2, h, d: 1.2 }), x, h / 2, z, (i - 1) * 0.12));
  place(ctx, crate(ctx, { w: 0.9, h: 0.7, d: 0.7 }), -9.6, 0.35, -5.2, 0.5);
  place(ctx, crate(ctx, { w: 0.7, h: 0.5, d: 0.6 }), -9.5, 0.95, -5.25, -0.3);
  place(ctx, crate(ctx, { w: 1.0, h: 0.8, d: 0.8 }), -25.5, 0.4, 9.5, 0.9);
  place(ctx, crate(ctx, { w: 0.8, h: 0.6, d: 0.8 }), -24.6, 0.3, 10.6, 0.2);
  {
    const d = chalkDecal(ctx, 'JUMP !', { width: 1.5, w: 512, h: 256, size: 190 }); d.position.set(-9.2, 0.03, -4.1); d.rotation.z = 0.1; group.add(d);
    // （）
    const sb = new Builder(mats, 102);
    const star = [[0, 0.22], [0.06, 0.07], [0.22, 0.07], [0.09, -0.03], [0.14, -0.2], [0, -0.1], [-0.14, -0.2], [-0.09, -0.03], [-0.22, 0.07], [-0.06, 0.07]];
    sb.extrude(mats.tin, star, 0.03, { pos: [0, 0.26, 0], color: 0xf0d27a, bevel: 0.006 });
    sb.rod(mats.brass, [0, 0, 0], [0, 0.06, 0], 0.012, { seg: 6 });
    const st = sb.build(); st.position.set(-5.9, 2.5, -6.5); st.rotation.y = 0.5; group.add(st); anchors.pickups.push({ id: 'star1', pos: new THREE.Vector3(-5.9, 2.9, -6.5), kind: 'star', mesh: st });
  }
  // （，）
  const posts = [[-16.5, 5.2], [-11, 3.4], [-6, 1.9], [-2.4, -2.6]];
  posts.forEach(([x, z], i) => {
    const pb = new Builder(mats, 110 + i);
    pb.box(mats.wood, 0.1, 2.5, 0.1, { pos: [0, 1.25, 0], grain: 'y', color: C.woodDark, r: 0.014 });
    pb.box(mats.wood, 0.34, 0.08, 0.34, { pos: [0, 0.04, 0], grain: 'x', color: C.woodMid });
    pb.rod(mats.tin, [0, 2.45, 0], [0.3, 2.6, 0], 0.014, { seg: 6, color: C.tinDark });
    pb.lathe(mats.tin, [[0.03, 0], [0.11, -0.05], [0.13, -0.07], [0.1, -0.07], [0.03, -0.02]], { pos: [0.3, 2.6, 0], seg: 12, color: C.tin });
    const glass = (i === 3 ? mats.lampGlassCold : mats.lampOff).clone();
    pb.sphere(glass, 0.05, { pos: [0.3, 2.5, 0], seg: 10, rings: 6 });
    const g = pb.build(); place(ctx, g, x, 0, z, Math.atan2(-(-z), x + 14) );
    world.addBox(new THREE.Vector3(x, 1.25, z), new THREE.Vector3(0.07, 1.25, 0.07), { material: 'wood' });
    if (i === 3) ctx.lights.push({ pos: new THREE.Vector3(x + 0.3, 2.45, z), color: 0xcfe2ff, intensity: 5, distance: 9, layer: LAYER.APRON, flicker: 0.35, glass, circuit: 'path' });
  });
  // 
  {
    const sb = new Builder(mats, 120);
    sb.box(mats.wood, 0.1, 2.2, 0.1, { pos: [0, 1.1, 0], grain: 'y', color: C.woodMid, r: 0.014 });
    sb.extrude(mats.wood, [[-0.7, 0.16], [0.45, 0.16], [0.75, 0], [0.45, -0.16], [-0.7, -0.16]], 0.04, { pos: [0, 1.9, 0.06], color: C.woodLight, bevel: 0.006, grain: 'x' });
    sb.extrude(mats.wood, [[-0.6, 0.14], [0.4, 0.14], [0.66, 0], [0.4, -0.14], [-0.6, -0.14]], 0.04, { pos: [0, 1.5, 0.06], color: C.woodRed, bevel: 0.006, grain: 'x' });
    const g = sb.build(); place(ctx, g, -15, 0, -1.2, 0.25);
    const s1 = sign(ctx, ['SPINDLE THEATER'], { w: 512, h: 128, bg: '#d9b88a', color: '#3a2416', width: 1.05, size: 78, thick: 0 }); s1.position.set(0.0, 1.9, 0.085); g.add(s1);
    const s2 = sign(ctx, ['← LANDER'], { w: 512, h: 128, bg: '#8a4a34', color: '#f2e6cc', width: 0.9, size: 80, thick: 0 }); s2.position.set(0.0, 1.5, 0.085); g.add(s2);
    world.addBox(new THREE.Vector3(-15, 1.1, -1.2), new THREE.Vector3(0.07, 1.1, 0.07), { material: 'wood' });
  }
  // ：
  [[-16.5, 3.4, -0.28], [-11.5, 1.9, -0.16], [-6.5, 0.9, -0.1], [-3.2, 0.3, 0]].forEach(([x, z, r], i) => { const d = chalkDecal(ctx, '→', { width: 1.7, w: 512, h: 256, size: 230 }); d.position.set(x, 0.035, z); d.rotation.z = r; group.add(d); });

  // ： + 
  {
    const moon = new THREE.Shape(); moon.absarc(0, 0, 1.6, -1.25, 1.25, false); moon.absarc(0.55, 0, 1.25, 0.95, -0.95, true); moon.closePath();
    const mg = new THREE.ExtrudeGeometry(moon, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 20 });
    b.add(mg, mats.paper, { pos: [-30, 1.75, -29.2], rot: [0.22, 0.1, 0.35], color: 0xf3e3a8, mottle: 0.08 });
    // ：
    const p0 = new THREE.Vector3(-0.4, 6.2, -3.2), p1 = new THREE.Vector3(-7.5, 3.4, -9.5);
    b.rod(mats.wood, [p1.x, 0, p1.z], [p1.x, p1.y + 0.1, p1.z], 0.05, { seg: 8, color: C.woodDark });
    const N = 16; let prev = p0;
    for (let i = 1; i <= N; i++) {
      const t = i / N; const pt = p0.clone().lerp(p1, t); pt.y -= Math.sin(t * Math.PI) * 1.0;
      b.rod(mats.thread, [prev.x, prev.y, prev.z], [pt.x, pt.y, pt.z], 0.006, { seg: 4, color: 0x2a2422 });
      if (i < N) {
        const s = 0.16 + (i % 3) * 0.04; const star = [[0, s], [s * 0.28, s * 0.3], [s, s * 0.3], [s * 0.42, -s * 0.14], [s * 0.62, -s * 0.9], [0, -s * 0.45], [-s * 0.62, -s * 0.9], [-s * 0.42, -s * 0.14], [-s, s * 0.3], [-s * 0.28, s * 0.3]];
        b.extrude(mats.tin, star, 0.012, { pos: [pt.x, pt.y - s - 0.04, pt.z], rot: [0, i * 0.9, 0], color: i % 2 ? 0xf0d27a : 0xe6eaee, bevel: 0.003 });
        b.rod(mats.thread, [pt.x, pt.y, pt.z], [pt.x, pt.y - 0.05, pt.z], 0.004, { seg: 4, color: 0x2a2422 });
      }
      prev = pt;
    }
  }

  // ------------------------------------------------ 
  const F = 0; //  x
  wall(b, mats, 'paint', F, -11, F, -1.45, 0, 8.6, { thick: 0.3, color: C.paintCream, panel: 1.6, face: -1 });
  wall(b, mats, 'paint', F, 1.45, F, 11, 0, 8.6, { thick: 0.3, color: C.paintCream, panel: 1.6, face: -1 });
  wall(b, mats, 'paint', F, -1.45, F, 1.45, 2.95, 8.6, { thick: 0.3, color: C.paintCream, panel: 1.45, face: -1 });
  // 
  b.box(mats.tin, 0.5, 0.22, 22.4, { pos: [F, 8.7, 0], color: C.tinDark, r: 0.03 });
  for (let i = 0; i < 12; i++) b.add(new THREE.SphereGeometry(0.05, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), mats.tin, { pos: [F - 0.1, 8.82, -10.4 + i * 1.9], color: 0xe8ebee });
  solid(ctx, -0.15, 0, -11, 0.15, 8.8, -1.45, 'tin'); solid(ctx, -0.15, 0, 1.45, 0.15, 8.8, 11, 'tin'); solid(ctx, -0.15, 2.95, -1.45, 0.15, 8.8, 1.45, 'tin');
  // 
  for (const sz of [-1, 1]) { b.box(mats.brass, 0.5, 3.0, 0.24, { pos: [F - 0.05, 1.5, sz * 1.45], r: 0.03 }); const rp = []; for (let i = 0; i < 9; i++) rp.push([F - 0.31, 0.25 + i * 0.31, sz * 1.45]); b.rivets(mats.brass, rp, [-1, 0, 0], 0.022); }
  b.box(mats.brass, 0.5, 0.26, 3.14, { pos: [F - 0.05, 3.08, 0], r: 0.03 });
  { const rp = []; for (let i = 0; i < 11; i++) rp.push([F - 0.31, 3.08, -1.4 + i * 0.28]); b.rivets(mats.brass, rp, [-1, 0, 0], 0.022); }
  //  + 
  b.box(mats.tin, 1.9, 0.05, 4.2, { pos: [F - 0.95, 3.45, 0], rot: [0, 0, 0.16], color: C.tin, r: 0.01 });
  for (const sz of [-1, 1]) b.rod(mats.tin, [F - 0.15, 4.3, sz * 1.9], [F - 1.75, 3.32, sz * 1.9], 0.02, { seg: 6, color: C.tinDark });
  for (let i = 0; i < 14; i++) { const z = -1.95 + i * 0.3; b.cyl(mats.felt, 0.16, 0.16, 0.02, { pos: [F - 1.87, 3.13, z], rot: [0, 0, Math.PI / 2], seg: 14, color: i % 2 ? C.feltRed : C.feltCream }); }
  b.box(mats.felt, 0.02, 0.2, 4.2, { pos: [F - 1.87, 3.22, 0], color: C.feltRed, r: 0.006 });
  //  + 
  const signGlass = mats.lampGlass.clone();
  {
    const sm = labelMaterial(['SPINDLE MOON THEATER', 'LUNAR PUPPET TROUPE · EST. 1969'], { w: 1024, h: 256, bg: '#24304a', border: '#caa03c', borderW: 8, color: '#f3e6c8', size: 92, lh: 110 });
    const s = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.4), sm); s.position.set(F - 0.19, 5.5, 0); s.rotation.y = -Math.PI / 2; group.add(s);
    b.box(mats.wood, 0.08, 1.6, 5.8, { pos: [F - 0.14, 5.5, 0], grain: 'z', color: C.woodDark, r: 0.02 });
    const N = 30; for (let i = 0; i < N; i++) { const t = i / N; let y, z; const per = t * 2; if (per < 1) { z = -2.85 + per * 5.7; y = 6.27; } else if (per < 1.25) { z = 2.85; y = 6.27 - (per - 1) * 5.9; } else if (per < 1.75) { z = 2.85 - (per - 1.25) * 5.7; y = 4.74; } else { z = -2.85; y = 4.74 + (per - 1.75) * 5.9; } b.sphere(signGlass, 0.055, { pos: [F - 0.23, y, z], seg: 8, rings: 6 }); b.cyl(mats.brass, 0.03, 0.03, 0.04, { pos: [F - 0.2, y, z], rot: [0, 0, Math.PI / 2], seg: 6 }); }
    ctx.lights.push({ pos: new THREE.Vector3(F - 1.2, 5.3, -1.6), color: 0xffb86b, intensity: 9, distance: 11, layer: LAYER.APRON, flicker: 0.05, glass: signGlass, circuit: 'marquee' });
    ctx.lights.push({ pos: new THREE.Vector3(F - 1.2, 5.3, 1.6), color: 0xffb86b, intensity: 9, distance: 11, layer: LAYER.APRON, flicker: 0.05, glass: signGlass, circuit: 'marquee' });
  }
  // 
  {
    b.box(mats.paint, 1.0, 2.7, 2.4, { pos: [F - 0.6, 1.35, 5.6], color: C.paintTeal, r: 0.03 });
    b.box(mats.wood, 1.14, 0.1, 2.54, { pos: [F - 0.6, 2.75, 5.6], grain: 'z', color: C.woodDark, r: 0.02 });
    b.box(mats.black, 0.02, 0.9, 1.5, { pos: [F - 1.105, 1.75, 5.6], r: 0.002 });
    b.box(mats.glass, 0.012, 0.9, 1.5, { pos: [F - 1.13, 1.75, 5.6], r: 0.002 });
    b.torus(mats.brass, 0.16, 0.018, { pos: [F - 1.14, 1.75, 5.6], rot: [0, Math.PI / 2, 0], seg: 18, tube: 6 });
    for (let i = 0; i < 5; i++) b.rod(mats.brass, [F - 1.14, 1.75 - 0.15 + i * 0.075, 5.45], [F - 1.14, 1.75 - 0.15 + i * 0.075, 5.75], 0.006, { seg: 4 });
    b.box(mats.wood, 0.4, 0.05, 1.7, { pos: [F - 1.25, 1.26, 5.6], grain: 'z', color: C.woodLight, r: 0.01 });
    const s = sign(ctx, ['TICKETS · ADMIT ONE'], { w: 512, h: 128, bg: '#e9dcc0', color: '#7a2f2a', width: 1.5, size: 62, thick: 0 }); s.position.set(F - 1.11, 2.48, 5.6); s.rotation.y = -Math.PI / 2; group.add(s);
    solid(ctx, F - 1.1, 0, 4.4, F, 2.8, 6.8, 'tin');
  }
  // 
  {
    const p1 = sign(ctx, ['ACT FIVE', 'CURTAIN', 'CALL', 'BRING YOUR SPINDLE GUN'], { w: 512, h: 768, bg: '#e9dcc0', color: '#3a2416', border: '#7a2f2a', stitch: true, width: 1.3, size: 74, lh: 160, thick: 0 }); p1.position.set(F - 0.16, 2.2, -5.0); p1.rotation.y = -Math.PI / 2; group.add(p1);
    const p2 = sign(ctx, ['TONIGHT', 'THE MOON', 'LANTERN ROLLS', 'THROUGH THE DOME'], { w: 512, h: 768, bg: '#24304a', color: '#f3e6c8', border: '#caa03c', width: 1.3, size: 70, lh: 160, thick: 0 }); p2.position.set(F - 0.16, 2.2, -7.2); p2.rotation.y = -Math.PI / 2; p2.rotation.z = 0.04; group.add(p2);
  }
  // （）
  place(ctx, wallLamp(ctx, { paint: true, shadeColor: C.paintRed, layer: LAYER.APRON, intensity: 6, distance: 8, circuit: 'door' }), F - 0.16, 2.6, 2.3, -Math.PI / 2);
  place(ctx, wallLamp(ctx, { paint: true, shadeColor: C.paintRed, layer: LAYER.APRON, intensity: 6, distance: 8, circuit: 'door' }), F - 0.16, 2.6, -2.3, -Math.PI / 2);

  // ------------------------------------------------  ①（）
  const bell = bellStand(ctx, { label: 'I', h: 2.0 });
  place(ctx, bell, -2.6, 0, -3.4, -Math.PI / 2);
  anchors.bells.push({ id: 'apron', pos: new THREE.Vector3(-3.02, 2.1, -3.4), facing: new THREE.Vector3(-1, 0, 0.3).normalize(), prop: bell });
  { const d = chalkDecal(ctx, 'NEEDLE → BELL', { width: 2.0, w: 512, h: 128, size: 80 }); d.position.set(-3.6, 0.035, -1.4); d.rotation.z = -0.2; group.add(d); }

  // ------------------------------------------------ （）
  const curtain = new THREE.Group(); curtain.position.set(0.12, 2.92, 0); group.add(curtain);
  const strips = [];
  for (let i = 0; i < 9; i++) {
    const sb = new Builder(mats, 130 + i); const w = 0.285;
    sb.box(mats.rubber, 0.03, 2.86, w - 0.012, { pos: [0, -1.43, 0], color: i % 2 ? C.rubberRed : C.rubber, r: 0.012 });
    sb.cyl(mats.brass, 0.03, 0.03, w - 0.04, { pos: [0, -2.84, 0], rot: [Math.PI / 2, 0, 0], seg: 8 });
    sb.rivets(mats.brass, [[0.016, -0.12, -0.08], [0.016, -0.12, 0.08]], [1, 0, 0], 0.012);
    const m = sb.build(); m.position.z = -1.16 + i * 0.29; curtain.add(m); strips.push(m);
  }
  const doorOuterCol = solid(ctx, -0.05, 0, -1.33, 0.4, 2.9, 1.33, 'rubber', { tag: 'doorOuter' });
  const doorState = { outer: 0, outerT: 0, inner: 0, innerT: 0 };

  // ------------------------------------------------ 
  const AL = LAYOUT.airlock;
  floor(b, mats, 'tin', AL.x0 + 0.15, AL.z0, AL.x1, AL.z1, 0.0, { color: C.tinDark, panel: 1.0 });
  solid(ctx, AL.x0, -0.5, AL.z0, AL.x1, 0, AL.z1, 'tin');
  wall(b, mats, 'tin', AL.x0 + 0.15, AL.z0, AL.x1, AL.z0, 0, AL.h, { thick: 0.2, face: 1, color: C.tin, panel: 1.3 });
  wall(b, mats, 'tin', AL.x0 + 0.15, AL.z1, AL.x1, AL.z1, 0, AL.h, { thick: 0.2, face: -1, color: C.tin, panel: 1.3 });
  wall(b, mats, 'tin', AL.x0 + 0.15, AL.z0, AL.x1, AL.z1, AL.h, AL.h + 0.16, { thick: 0.2, face: 0, color: C.tinDark, panel: 1.3 });
  solid(ctx, AL.x0, 0, AL.z0 - 0.2, AL.x1, AL.h + 0.2, AL.z0, 'tin'); solid(ctx, AL.x0, 0, AL.z1, AL.x1, AL.h + 0.2, AL.z1 + 0.2, 'tin'); solid(ctx, AL.x0, AL.h, AL.z0, AL.x1, AL.h + 0.2, AL.z1, 'tin');
  // 
  for (const x of [1.2, 3.0, 4.8]) {
    for (const sz of [-1, 1]) { b.box(mats.brass, 0.1, AL.h, 0.1, { pos: [x, AL.h / 2, sz * (AL.z1 - 0.14)], r: 0.02 }); const rp = []; for (let i = 0; i < 8; i++) rp.push([x, 0.3 + i * 0.38, sz * (AL.z1 - 0.19)]); b.rivets(mats.brass, rp, [0, 0, -sz], 0.016); }
    b.box(mats.brass, 0.1, 0.1, AL.z1 * 2 - 0.2, { pos: [x, AL.h - 0.08, 0], r: 0.02 });
  }
  // 
  b.box(mats.rubber, 2.4, 0.025, 1.6, { pos: [1.9, 0.013, 0], color: C.rubber, r: 0.01 });
  for (let i = 0; i < 9; i++) b.box(mats.rubber, 0.06, 0.012, 1.5, { pos: [0.9 + i * 0.25, 0.03, 0], color: 0x2a2a2c, r: 0.004 });
  // ：
  {
    const z = AL.z0 + 0.28;
    b.box(mats.wood, 3.2, 0.07, 0.07, { pos: [2.6, 1.85, z], grain: 'x', color: C.woodMid, r: 0.012 });
    for (const x of [1.05, 4.15]) b.box(mats.wood, 0.07, 1.9, 0.07, { pos: [x, 0.95, z], grain: 'y', color: C.woodDark, r: 0.012 });
    for (let i = 0; i < 7; i++) {
      const x = 1.35 + i * 0.42; const tilt = (i % 3 - 1) * 0.05;
      b.rod(mats.brass, [x, 1.82, z], [x + tilt, 1.66, z], 0.006, { seg: 5 });
      b.rod(mats.brass, [x + tilt, 1.66, z], [x + tilt - 0.17, 1.52, z], 0.006, { seg: 5 }); b.rod(mats.brass, [x + tilt, 1.66, z], [x + tilt + 0.17, 1.52, z], 0.006, { seg: 5 });
      b.rod(mats.brass, [x + tilt - 0.17, 1.52, z], [x + tilt + 0.17, 1.52, z], 0.006, { seg: 5 });
      // 
      const tag = sign(ctx, [String(i + 1)], { w: 128, h: 128, bg: ['#9c3b34', '#35557a', '#c59a3a', '#4f6b4a'][i % 4], color: '#f3e6c8', width: 0.11, size: 92, thick: 0 }); tag.position.set(x + tilt, 1.42, z + 0.012); tag.rotation.z = tilt * 2; group.add(tag);
      b.rod(mats.thread, [x + tilt, 1.52, z], [x + tilt, 1.47, z], 0.003, { seg: 4, color: 0x2a2422 });
    }
    // 
    b.box(mats.wood, 2.6, 0.06, 0.36, { pos: [2.6, 0.45, z + 0.05], grain: 'x', color: C.woodMid, r: 0.012 });
    for (const x of [1.5, 3.7]) b.box(mats.wood, 0.06, 0.45, 0.3, { pos: [x, 0.225, z + 0.05], grain: 'y', color: C.woodDark, r: 0.01 });
  }
  //  + 
  {
    const z = AL.z1 - 0.12;
    b.cyl(mats.brass, 0.17, 0.17, 0.05, { pos: [1.4, 1.75, z], rot: [Math.PI / 2, 0, 0], seg: 20 });
    b.cyl(mats.paint, 0.15, 0.15, 0.052, { pos: [1.4, 1.75, z], rot: [Math.PI / 2, 0, 0], seg: 20, color: C.paintCream });
    b.box(mats.paint, 0.012, 0.12, 0.01, { pos: [1.44, 1.79, z - 0.03], rot: [0, 0, -0.7], color: C.paintRed, r: 0.002 });
    b.rod(mats.brass, [1.4, 1.58, z], [1.4, 0.2, z], 0.022, { seg: 8 }); b.rod(mats.brass, [1.4, 0.2, z], [4.6, 0.2, z], 0.022, { seg: 8 });
    b.torus(mats.brass, 0.04, 0.012, { pos: [2.6, 0.2, z], rot: [0, Math.PI / 2, 0], seg: 10, tube: 5 });
  }
  // （）：
  const oldBell = bellStand(ctx, { post: false, scale: 0.75 });
  place(ctx, oldBell, 4.9, 2.45, AL.z1 - 0.42, 0);
  { const br = new Builder(mats, 140); br.box(mats.wood, 0.08, 0.08, 0.4, { pos: [0, 0.12, -0.2], grain: 'z', color: C.woodDark }); br.box(mats.wood, 0.14, 0.3, 0.05, { pos: [0, 0.05, -0.42], grain: 'y', color: C.woodDark }); const bb = br.build(); bb.position.set(4.9, 2.45, AL.z1 - 0.42); group.add(bb); }
  // ：
  place(ctx, pendantLamp(ctx, { drop: 0.75, r: 0.3, paint: true, shadeColor: C.paintTeal, layer: LAYER.AIRLOCK, intensity: 11, distance: 8, circuit: 'airlock', circuitOn: false, delay: 0.0 }), 3.0, AL.h, 0);
  place(ctx, wallLamp(ctx, { layer: LAYER.AIRLOCK, intensity: 4.5, distance: 5, circuit: 'airlock', circuitOn: false, delay: 0.9 }), 1.3, 2.55, AL.z0 + 0.11, 0);
  place(ctx, wallLamp(ctx, { layer: LAYER.AIRLOCK, intensity: 4.5, distance: 5, circuit: 'airlock', circuitOn: false, delay: 1.7 }), 4.6, 2.55, AL.z1 - 0.11, Math.PI);

  // （）
  const inner = new THREE.Group(); inner.position.set(AL.x1 - 0.08, 0, 0); group.add(inner);
  const leaves = [];
  for (const s of [-1, 1]) {
    const lb = new Builder(mats, 150 + s);
    lb.box(mats.paint, 0.08, 2.85, 0.86, { pos: [0, 1.43, 0], color: C.paintNavy, r: 0.02 });
    lb.box(mats.brass, 0.1, 0.12, 0.9, { pos: [0, 0.08, 0], r: 0.02 }); lb.box(mats.brass, 0.1, 0.12, 0.9, { pos: [0, 2.8, 0], r: 0.02 });
    lb.box(mats.brass, 0.1, 2.8, 0.06, { pos: [0, 1.43, -s * 0.42], r: 0.02 });
    lb.torus(mats.brass, 0.17, 0.03, { pos: [-0.05, 1.9, 0], rot: [0, Math.PI / 2, 0], seg: 18, tube: 6 });
    lb.cyl(mats.glass, 0.17, 0.17, 0.02, { pos: [-0.05, 1.9, 0], rot: [0, 0, Math.PI / 2], seg: 18 });
    lb.box(mats.brass, 0.06, 0.3, 0.05, { pos: [-0.07, 1.2, -s * 0.3], r: 0.015 });
    const rp = []; for (let i = 0; i < 8; i++) rp.push([-0.045, 0.3 + i * 0.33, s * 0.34]); lb.rivets(mats.brass, rp, [-1, 0, 0], 0.016);
    const m = lb.build(); m.position.z = s * 0.43; inner.add(m); leaves.push(m);
  }
  const doorInnerCol = solid(ctx, AL.x1 - 0.2, 0, -0.9, AL.x1 + 0.1, 2.9, 0.9, 'tin', { tag: 'doorInner' });
  // （）
  wall(b, mats, 'tin', AL.x1, AL.z0, AL.x1, -0.92, 0, AL.h, { thick: 0.24, face: -1, color: C.tin, panel: 1.0 });
  wall(b, mats, 'tin', AL.x1, 0.92, AL.x1, AL.z1, 0, AL.h, { thick: 0.24, face: -1, color: C.tin, panel: 1.0 });
  wall(b, mats, 'tin', AL.x1, -0.92, AL.x1, 0.92, 2.9, AL.h, { thick: 0.24, face: -1, color: C.tin, panel: 0.9 });
  for (const sz of [-1, 1]) b.box(mats.brass, 0.3, 2.95, 0.14, { pos: [AL.x1, 1.47, sz * 0.96], r: 0.02 });
  b.box(mats.brass, 0.3, 0.16, 2.06, { pos: [AL.x1, 2.95, 0], r: 0.02 });
  solid(ctx, AL.x1 - 0.12, 0, AL.z0, AL.x1 + 0.12, AL.h, -0.92, 'tin'); solid(ctx, AL.x1 - 0.12, 0, 0.92, AL.x1 + 0.12, AL.h, AL.z1, 'tin'); solid(ctx, AL.x1 - 0.12, 2.9, -0.92, AL.x1 + 0.12, AL.h, 0.92, 'tin');

  //  + 
  place(ctx, railTrack(ctx, new THREE.Vector3(4.4, 0.14, 1.75), new THREE.Vector3(4.4, 0.14, -1.5)), 0, 0, 0);
  const tc = cart(ctx, { w: 0.9, d: 0.7 }); tc.rotation.y = Math.PI / 2; tc.position.set(4.4, 0.14, 1.5); group.add(tc);
  anchors.carts.push({ id: 'airlock', rail: [new THREE.Vector3(4.4, 0.14, 1.5), new THREE.Vector3(4.4, 0.14, -1.25)], pos: 0, mass: 1, loaded: true, prop: tc, axis: 'z' });
  const plate = new THREE.Group(); plate.position.set(4.4, 0, -1.25);
  { const pb = new Builder(mats, 160); pb.box(mats.brass, 1.0, 0.05, 1.0, { pos: [0, 0.045, 0], r: 0.012 }); pb.box(mats.paint, 0.86, 0.02, 0.86, { pos: [0, 0.075, 0], color: C.paintMustard, r: 0.006 }); const rp = []; for (const [x, z] of [[-0.43, -0.43], [0.43, -0.43], [-0.43, 0.43], [0.43, 0.43]]) rp.push([x, 0.07, z]); pb.rivets(mats.brass, rp, [0, 1, 0], 0.018); const pm = pb.build(); pm.name = 'plateTop'; plate.add(pm); }
  group.add(plate);
  anchors.plates.push({ id: 'airlockPlate', pos: new THREE.Vector3(4.4, 0, -1.25), half: 0.5, prop: plate, needMass: 1 });
  { const d = chalkDecal(ctx, 'THREAD → TOW', { width: 1.8, w: 512, h: 128, size: 84 }); d.position.set(3.0, 0.035, 1.2); d.rotation.z = 0.0; group.add(d); }

  group.add(b.build());

  // ------------------------------------------------ ：
  const api = {
    group, anchors, doorState,
    setDoor(name, open) { if (name === 'outer') doorState.outerT = open; else doorState.innerT = open; },
    setPlate(id, down) { const p = anchors.plates.find((q) => q.id === id); if (p) p.down = down; },
    update(dt, t) {
      doorState.outer = damp(doorState.outer, doorState.outerT, 3.2, dt); doorState.inner = damp(doorState.inner, doorState.innerT, 2.6, dt);
      const k = doorState.outer;
      strips.forEach((m, i) => {
        const dir = i % 2 ? 1 : -1; const idle = Math.sin(t * 0.9 + i * 1.3) * 0.012 * (1 - k);
        m.rotation.z = dir * k * (1.28 + (i % 3) * 0.05) + idle + (1 - k) * Math.sin(t * 0.6 + i) * 0.006;
        m.rotation.x = Math.sin(t * 0.7 + i * 2.1) * 0.01;
      });
      doorOuterCol.enabled = k < 0.55;
      const ki = doorState.inner; leaves.forEach((m, i) => { m.position.z = (i ? 1 : -1) * (0.43 + ki * 0.84); }); doorInnerCol.enabled = ki < 0.6;
      for (const p of anchors.plates) { const top = p.prop.getObjectByName('plateTop'); if (top) top.position.y = damp(top.position.y, p.down ? -0.045 : 0, 12, dt); }
      // 
      const ob = oldBell.userData.bell; if (ob) { ob.rotation.z = Math.sin(t * 0.55) * 0.22; ob.rotation.x = Math.sin(t * 0.37 + 1) * 0.05; }
    },
    reset() { doorState.outer = doorState.outerT = 0; doorState.inner = doorState.innerT = 0; for (const p of anchors.plates) p.down = false; },
  };
  return api;
}
