// ： +  +  +  + 
// （ Y ），，//
import * as THREE from 'three';
import { Builder, C, roundedBox } from '../world/kit.js';
import { damp, smoothstep, lerp, clamp } from '../core/util.js';

const TAU = Math.PI * 2;

// ：， -Z， +Y；side=+1 （ -X），-1 （ +X）
function buildHand(mats, side, seed) {
  const g = new THREE.Group(); const px = -side; const back = C.feltTeal, cuff = C.feltRed, sleeve = C.feltBlue;
  const b = new Builder(mats, seed);
  // ： + 
  b.box(mats.felt, 0.03, 0.094, 0.1, { pos: [0, 0, -0.05], color: back, r: 0.012 });
  b.box(mats.rubber, 0.012, 0.084, 0.092, { pos: [px * 0.0155, 0, -0.05], color: C.rubber, r: 0.005 });
  // （）+ 
  for (const y of [-0.028, 0, 0.028]) b.box(mats.felt, 0.006, 0.012, 0.07, { pos: [-px * 0.0155, y, -0.052], color: 0x356d6b, r: 0.003 });
  b.stitches(mats.thread, [-px * 0.0165, 0.043, -0.094], [-px * 0.0165, 0.043, -0.008], { pitch: 0.013, r: 0.0022 });
  b.stitches(mats.thread, [-px * 0.0165, -0.043, -0.094], [-px * 0.0165, -0.043, -0.008], { pitch: 0.013, r: 0.0022 });
  // （）
  for (const y of [0.034, 0.012, -0.01, -0.032]) b.sphere(mats.felt, 0.0115, { pos: [-px * 0.004, y, -0.1], seg: 8, rings: 6, color: 0x356d6b });
  // ： +  +  + 
  b.cyl(mats.felt, 0.05, 0.046, 0.075, { pos: [0, 0, 0.034], rot: [Math.PI / 2, 0, 0], seg: 18, color: cuff });
  b.torus(mats.felt, 0.05, 0.008, { pos: [0, 0, -0.003], seg: 20, tube: 6, color: C.feltMustard });
  b.torus(mats.brass, 0.0495, 0.0075, { pos: [0, 0, 0.07], seg: 22, tube: 8 });
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; b.add(roundedBox(0.004, 0.004, 0.018, 0.0015, 1), mats.thread, { pos: [Math.cos(a) * 0.0515, Math.sin(a) * 0.0515, 0.036], rot: [0, 0, a], color: 0xf3e6c4 }); }
  b.cyl(mats.brass, 0.009, 0.009, 0.006, { pos: [-px * 0.05, 0.012, 0.036], rot: [0, 0, Math.PI / 2], seg: 10 });
  // ： + 
  b.cyl(mats.felt, 0.052, 0.068, 0.46, { pos: [0, 0, 0.3], rot: [Math.PI / 2, 0, 0], seg: 18, color: sleeve });
  for (const z of [0.17, 0.3, 0.43]) b.torus(mats.felt, 0.054 + (z - 0.07) * 0.034, 0.006, { pos: [0, 0, z], seg: 20, tube: 5, color: 0x2e4a68 });
  for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU + 0.2; const rr = 0.055 + (0.25 - 0.07) * 0.034; b.stitches(mats.thread, [Math.cos(a) * rr, Math.sin(a) * rr, 0.09], [Math.cos(a) * (rr + 0.011), Math.sin(a) * (rr + 0.011), 0.43], { pitch: 0.03, r: 0.0022, color: 0xf3e6c4 }); }
  g.add(b.build());

  // ：
  const phalanx = (len, w) => { const fb = new Builder(mats, seed + 3); fb.box(mats.felt, w, w, len, { pos: [0, 0, -len / 2], color: back, r: w * 0.36 }); fb.box(mats.rubber, w * 0.5, w * 0.86, len * 0.82, { pos: [px * w * 0.36, 0, -len / 2], color: C.rubber, r: 0.002 }); fb.add(roundedBox(0.0035, 0.0035, len * 0.5, 0.0012, 1), mats.thread, { pos: [-px * w * 0.5, 0, -len / 2], color: 0xf3e6c4 }); return fb.build(); };
  const chain = (parent, lens, w, y) => {
    const joints = []; let p = parent;
    lens.forEach((L, i) => {
      const j = new THREE.Group(); if (i === 0) j.position.set(0, y, -0.1); else j.position.set(0, 0, -lens[i - 1]);
      j.add(phalanx(L, w - i * 0.0018)); p.add(j); joints.push(j); p = j;
    });
    return joints;
  };
  const fingers = [chain(g, [0.036, 0.026, 0.022], 0.0215, 0.034), chain(g, [0.04, 0.028, 0.023], 0.022, 0.012), chain(g, [0.037, 0.026, 0.022], 0.0215, -0.01), chain(g, [0.03, 0.022, 0.02], 0.02, -0.032)];
  // ：，
  const thumb0 = new THREE.Group(); thumb0.position.set(px * 0.004, 0.04, -0.03); thumb0.rotation.x = 0.75; g.add(thumb0);
  const thumb = []; let tp = thumb0;
  [0.036, 0.028].forEach((L, i) => { const j = new THREE.Group(); if (i) j.position.set(0, 0, -0.036); j.add(phalanx(L, 0.023 - i * 0.002)); tp.add(j); thumb.push(j); tp = j; });
  g.userData = { side, fingers, thumb, thumb0 };
  return g;
}

const setCurl = (joints, a, side) => { for (let i = 0; i < joints.length; i++) joints[i].rotation.y = side * (a[i] ?? a[a.length - 1]); };

// ：[px, py, pz, rx, ry, rz]
const POSE = {
  // 
  right: [0.036, -0.094, 0.1, 0.18, -0.16, 0.0],
  // ：
  support: [-0.022, -0.05, -0.145, 0.32, -0.5, Math.PI / 2],
  // ：（）
  pinch: [-0.15, -0.035, -0.3, 0.25, -0.2, 0.95],
  // ：（）
  mag: [-0.012, -0.118, -0.085, 0.55, -0.3, 1.25],
  // ：
  low: [-0.1, -0.42, -0.02, 0.9, -0.3, 1.3],
};
const CURL = { grip: [1.25, 1.2, 0.7], support: [0.95, 0.9, 0.55], pinch: [0.55, 0.7, 0.45], mag: [0.8, 0.8, 0.5] };

export class Hands {
  constructor(mats) {
    this.group = new THREE.Group(); this.group.name = 'hands';
    this.right = buildHand(mats, 1, 801); this.left = buildHand(mats, -1, 802);
    this.group.add(this.right, this.left);
    this.right.position.set(POSE.right[0], POSE.right[1], POSE.right[2]); this.right.rotation.set(POSE.right[3], POSE.right[4], POSE.right[5]);
    this.lp = POSE.support.slice(); this.lc = CURL.support.slice(); this.squeeze = 0; this._curl = [0, 0, 0, 0];
    this._apply(0, 0);
  }

  // s: { modeK(0/1), reloadU(-1  0..1), pull(0..1), pullPhase, kick }
  update(dt, t, s) {
    const mk = s.modeK || 0; const u = s.reloadU ?? -1;
    // ---- 
    let p = POSE.support.map((v, i) => lerp(v, POSE.pinch[i], mk)); let c = CURL.support.map((v, i) => lerp(v, CURL.pinch[i], mk));
    if (u >= 0) {
      // ： →  →  →  → 
      const toMag = smoothstep(0.0, 0.16, u) * (1 - smoothstep(0.8, 0.92, u));
      const toLow = smoothstep(0.3, 0.45, u) * (1 - smoothstep(0.56, 0.72, u));
      p = p.map((v, i) => lerp(lerp(v, POSE.mag[i], toMag), POSE.low[i], toLow)); c = c.map((v, i) => lerp(v, CURL.mag[i], toMag));
      const slap = Math.sin(clamp((u - 0.74) / 0.08, 0, 1) * Math.PI) * 0.012; p[1] -= slap;
    }
    const pull = s.pull || 0;
    if (pull > 0.01) {
      const ph = s.pullPhase || 0; const k = 0.5 - 0.5 * Math.cos(ph);
      p[2] += pull * (0.1 * k - 0.02); p[1] += pull * 0.015 * Math.sin(ph * 2); p[0] -= pull * 0.012 * k;
      c = c.map((v, i) => v + pull * (i === 0 ? 0.5 * k : 0.25 * k));
    }
    const rate = 16;
    for (let i = 0; i < 6; i++) this.lp[i] = damp(this.lp[i], p[i], rate, dt);
    for (let i = 0; i < 3; i++) this.lc[i] = damp(this.lc[i], c[i], rate, dt);
    this.left.position.set(this.lp[0], this.lp[1] + Math.sin(t * 1.7 + 1) * 0.0012, this.lp[2]);
    this.left.rotation.set(this.lp[3], this.lp[4], this.lp[5]);
    // ---- ：，
    this.squeeze = damp(this.squeeze, s.kick ? 1 : 0, s.kick ? 40 : 10, dt);
    this._apply(this.squeeze, pull);
  }

  _apply(squeeze, pull) {
    const R = this.right.userData, L = this.left.userData;
    R.fingers.forEach((j, i) => setCurl(j, [1.28 + squeeze * 0.12, 1.22 + squeeze * 0.1, 0.75], R.side));
    R.thumb[0].rotation.y = R.side * (0.55 + squeeze * 0.1); R.thumb[1].rotation.y = R.side * 0.45;
    L.fingers.forEach((j, i) => setCurl(j, [this.lc[0] + (i === 0 ? 0 : 0.25), this.lc[1] + (i === 0 ? 0 : 0.2), this.lc[2]], L.side));
    L.thumb[0].rotation.y = L.side * (0.2 + this.lc[0] * 0.5); L.thumb[1].rotation.y = L.side * (0.15 + this.lc[0] * 0.4);
  }
}
