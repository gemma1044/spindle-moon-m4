// ： + （）
//   ： 8 ，R 
//   ： 30m，
// ： + / + （）+  +  + 
import * as THREE from 'three';
import { CFG } from '../config.js';
import { Builder, C } from '../world/kit.js';
import { Hands } from './hands.js';
import { damp, lerp, clamp, smoothstep } from '../core/util.js';

const HIP = [0.175, -0.15, -0.37], HIPR = [0.035, 0.085, 0.0], ADS = [0.0, -0.047, -0.27];

function buildBody(mats) {
  const b = new Builder(mats, 901);
  // ： +  + 
  b.box(mats.brass, 0.046, 0.052, 0.17, { pos: [0, 0, -0.035], r: 0.009 });
  for (const sx of [-1, 1]) {
    b.box(mats.tin, 0.0025, 0.03, 0.12, { pos: [sx * 0.0235, 0.002, -0.04], color: C.tin, r: 0.001 });
    const rp = []; for (let i = 0; i < 4; i++) for (const y of [-0.018, 0.018]) rp.push([sx * 0.0238, y, 0.03 - i * 0.045]);
    b.rivets(mats.brass, rp, [sx, 0, 0], 0.0035);
  }
  b.box(mats.tin, 0.02, 0.005, 0.15, { pos: [0, 0.028, -0.035], color: C.tinDark, r: 0.002 });
  // ： + 
  b.box(mats.wood, 0.036, 0.118, 0.046, { pos: [0, -0.08, 0.026], rot: [-0.3, 0, 0], color: C.woodRed, r: 0.014 });
  for (const sx of [-1, 1]) b.box(mats.rubber, 0.004, 0.07, 0.03, { pos: [sx * 0.0185, -0.085, 0.028], rot: [-0.3, 0, 0], color: C.rubber, r: 0.0015 });
  //  + 
  b.box(mats.brass, 0.005, 0.005, 0.058, { pos: [0, -0.066, -0.022], r: 0.002 }); b.box(mats.brass, 0.005, 0.03, 0.005, { pos: [0, -0.052, -0.05], r: 0.002 });
  b.box(mats.tin, 0.005, 0.026, 0.006, { pos: [0, -0.045, -0.02], rot: [0.35, 0, 0], color: C.tinDark, r: 0.002 });
  // ： +  +  + 
  b.box(mats.wood, 0.04, 0.064, 0.2, { pos: [0, -0.02, 0.15], rot: [0.07, 0, 0], color: C.woodMid, r: 0.016 });
  b.box(mats.rubber, 0.044, 0.074, 0.014, { pos: [0, -0.03, 0.253], rot: [0.07, 0, 0], color: C.rubber, r: 0.005 });
  b.box(mats.felt, 0.03, 0.012, 0.11, { pos: [0, 0.017, 0.15], rot: [0.07, 0, 0], color: C.feltCream, r: 0.005 });
  for (const sx of [-1, 1]) b.stitches(mats.thread, [sx * 0.0205, -0.04, 0.06], [sx * 0.0205, -0.036, 0.24], { pitch: 0.014, r: 0.0018 });
  //  +  + 
  b.box(mats.wood, 0.044, 0.04, 0.2, { pos: [0, -0.014, -0.215], color: C.woodMid, r: 0.013 });
  for (const z of [-0.14, -0.29]) b.box(mats.tin, 0.048, 0.045, 0.012, { pos: [0, -0.014, z], color: C.tin, r: 0.003 });
  for (let i = 0; i < 5; i++) b.box(mats.rubber, 0.046, 0.006, 0.014, { pos: [0, -0.0345, -0.17 - i * 0.022], color: C.rubber, r: 0.002 });
  //  +  + 
  b.cyl(mats.brass, 0.0115, 0.0115, 0.3, { pos: [0, 0.014, -0.275], rot: [Math.PI / 2, 0, 0], seg: 14 });
  for (const z of [-0.16, -0.24, -0.32]) b.torus(mats.tin, 0.0125, 0.003, { pos: [0, 0.014, z], seg: 14, tube: 5, color: C.tin });
  b.cyl(mats.brass, 0.019, 0.017, 0.034, { pos: [0, 0.014, -0.425], rot: [Math.PI / 2, 0, 0], seg: 16 });
  b.torus(mats.tin, 0.015, 0.004, { pos: [0, 0.014, -0.443], seg: 16, tube: 6, color: C.tin });
  //  / （）
  b.box(mats.brass, 0.022, 0.005, 0.012, { pos: [0, 0.031, 0.03], r: 0.002 });
  for (const sx of [-1, 1]) b.box(mats.brass, 0.005, 0.014, 0.008, { pos: [sx * 0.008, 0.04, 0.03], r: 0.0015 });
  b.box(mats.brass, 0.004, 0.016, 0.006, { pos: [0, 0.036, -0.4], r: 0.0015 }); b.sphere(mats.felt, 0.0045, { pos: [0, 0.046, -0.4], seg: 8, rings: 5, color: C.feltRed });
  // （）
  b.box(mats.brass, 0.03, 0.012, 0.05, { pos: [0.034, 0.012, -0.05], r: 0.004 });
  // （）
  b.cyl(mats.brass, 0.016, 0.016, 0.008, { pos: [-0.026, 0.004, 0.035], rot: [0, 0, Math.PI / 2], seg: 16 });
  b.cyl(mats.paint, 0.0135, 0.0135, 0.009, { pos: [-0.0262, 0.004, 0.035], rot: [0, 0, Math.PI / 2], seg: 16, color: C.paintCream });
  // 
  b.rod(mats.thread, [0.02, -0.03, 0.2], [0.03, -0.075, 0.205], 0.0012, { seg: 4, color: 0x2a2422 }); b.sphere(mats.wax, 0.008, { pos: [0.031, -0.082, 0.206], seg: 8, rings: 5, color: C.waxRed });
  return b.build();
}

function buildSpool(mats) {
  const g = new THREE.Group(); const spin = new THREE.Group(); g.add(spin); const b = new Builder(mats, 910);
  b.cyl(mats.brass, 0.006, 0.006, 0.078, { rot: [0, 0, Math.PI / 2], seg: 8 });
  for (const sx of [-1, 1]) { b.cyl(mats.wood, 0.038, 0.038, 0.007, { pos: [sx * 0.03, 0, 0], rot: [0, 0, Math.PI / 2], seg: 20, color: C.woodLight }); b.torus(mats.brass, 0.038, 0.003, { pos: [sx * 0.03, 0, 0], rot: [0, Math.PI / 2, 0], seg: 20, tube: 5 }); }
  b.cyl(mats.thread, 0.031, 0.031, 0.053, { rot: [0, 0, Math.PI / 2], seg: 20, color: C.thread });
  b.rod(mats.brass, [0.036, 0, 0], [0.036, 0.026, 0], 0.003, { seg: 6 }); b.sphere(mats.felt, 0.007, { pos: [0.042, 0.026, 0], seg: 8, rings: 5, color: C.feltRed });
  spin.add(b.build()); g.userData.spin = spin; return g;
}
function buildLever(mats) {
  const g = new THREE.Group(); const b = new Builder(mats, 920);
  b.cyl(mats.brass, 0.007, 0.007, 0.008, { rot: [0, 0, Math.PI / 2], seg: 10 }); b.rod(mats.brass, [0, 0, 0], [0, 0.012, -0.045], 0.0035, { seg: 6 }); b.sphere(mats.felt, 0.0085, { pos: [0, 0.014, -0.05], seg: 10, rings: 6, color: C.feltRed });
  g.add(b.build()); return g;
}
function buildMag(mats) {
  const g = new THREE.Group(); const b = new Builder(mats, 930);
  b.box(mats.brass, 0.03, 0.072, 0.046, { pos: [0, -0.03, 0], r: 0.005 }); b.box(mats.tin, 0.032, 0.008, 0.048, { pos: [0, -0.066, 0], color: C.tinDark, r: 0.002 });
  for (let i = 0; i < 3; i++) b.cyl(mats.tin, 0.0035, 0.001, 0.02, { pos: [-0.009 + i * 0.009, -0.012, 0], seg: 6, color: 0xf2f4f6 });
  b.box(mats.felt, 0.02, 0.03, 0.004, { pos: [0, -0.085, 0.024], color: C.feltRed, r: 0.0015 });
  g.add(b.build()); return g;
}
function buildProng(mats, sx) {
  const g = new THREE.Group(); const b = new Builder(mats, 940);
  b.rod(mats.brass, [0, 0, 0], [0, 0, -0.05], 0.0035, { seg: 6 }); b.sphere(mats.brass, 0.0055, { pos: [0, 0, -0.052], seg: 8, rings: 5 });
  g.add(b.build()); g.position.set(sx * 0.009, 0.014, -0.445); return g;
}
function buildBolt(mats) {
  const g = new THREE.Group(); const b = new Builder(mats, 950);
  b.cyl(mats.tin, 0.005, 0.005, 0.02, { rot: [0, 0, Math.PI / 2], seg: 8, color: C.tinDark }); b.sphere(mats.brass, 0.007, { pos: [-0.012, 0, 0], seg: 10, rings: 6 });
  g.add(b.build()); return g;
}

// （u: 0..1）
const magY = (u) => (u < 0.16 ? 0 : u < 0.3 ? -0.16 * smoothstep(0.16, 0.3, u) : u < 0.56 ? -0.16 : u < 0.74 ? -0.16 * (1 - smoothstep(0.56, 0.74, u)) : 0);
const boltZ = (u) => (u < 0.82 ? 0 : u < 0.92 ? 0.032 * smoothstep(0.82, 0.92, u) : 0.032 * (1 - smoothstep(0.92, 0.98, u)));

export class Weapon {
  constructor(mats) {
    this.group = new THREE.Group(); this.group.name = 'spindleGun'; this.gun = new THREE.Group(); this.group.add(this.gun);
    this.gun.add(buildBody(mats));
    this.spool = buildSpool(mats); this.lever = buildLever(mats); this.mag = buildMag(mats); this.bolt = buildBolt(mats); this.prongs = [buildProng(mats, -1), buildProng(mats, 1)];
    this.lever.position.set(-0.027, -0.008, -0.06); this.mag.position.set(0, -0.022, -0.075); this.bolt.position.set(-0.027, 0.014, 0.012);
    this.gun.add(this.spool, this.lever, this.mag, this.bolt, ...this.prongs);
    this.muzzle = new THREE.Object3D(); this.muzzle.position.set(0, 0.014, -0.45); this.gun.add(this.muzzle);
    this.hands = new Hands(mats); this.gun.add(this.hands.group);
    this.magMax = CFG.magSize; this.on = {};
    this.reset();
  }

  reset() {
    this.mode = 'pin'; this.ammo = this.magMax; this.thread = CFG.tetherLength; this.threadMax = CFG.tetherLength;
    this.cool = 0; this.reloadU = -1; this.modeK = 0; this.adsK = 0; this.kick = 0; this.moveK = 0; this.sprintK = 0; this.airK = 0; this.bobT = 0; this.spinV = 0; this.fireSpin = 0; this.swap = 0;
    this.gun.position.set(HIP[0], HIP[1], HIP[2]); this.gun.rotation.set(HIPR[0], HIPR[1], HIPR[2]);
  }

  setMode(m) { if (m === this.mode || this.reloadU >= 0) return false; this.mode = m; this.swap = 1; this.cool = Math.max(this.cool, 0.28); this.on.mode && this.on.mode(m); return true; }
  get reloading() { return this.reloadU >= 0; }
  get busy() { return this.cool > 0 || this.reloadU >= 0 || this.swap > 0.5; }

  // （）
  reload() { if (this.mode !== 'pin' || this.reloadU >= 0 || this.ammo >= this.magMax) return false; this.reloadU = 0; this.on.reloadStart && this.on.reloadStart(); return true; }

  // inp: { fire, reload, toggle, ads, speed, grounded, vy, sprint, pull, pullPhase }
  update(dt, t, inp) {
    this.cool = Math.max(0, this.cool - dt); this.swap = damp(this.swap, 0, 7, dt);
    if (inp.toggle) this.setMode(this.mode === 'pin' ? 'thread' : 'pin');
    if (inp.reload) this.reload();
    if (inp.fire && this.cool <= 0 && this.reloadU < 0 && this.swap < 0.5) {
      if (this.mode === 'pin') {
        if (this.ammo > 0) { this.ammo--; this.cool = 0.3; this.kick = 1; this.on.fire && this.on.fire('pin'); if (this.ammo === 0) this.on.empty && this.on.empty(); }
        else { this.cool = 0.25; this.kick = 0.25; this.on.empty && this.on.empty(); }
      } else if (this.thread > 1) { this.cool = 0.45; this.kick = 0.55; this.fireSpin = 1; this.on.fire && this.on.fire('thread'); }
      else this.on.empty && this.on.empty();
    }
    if (this.reloadU >= 0) {
      this.reloadU += dt / 1.4;
      if (this.reloadU >= 1) { this.reloadU = -1; this.ammo = this.magMax; this.on.reloadEnd && this.on.reloadEnd(); }
    }
    this._animate(dt, t, inp);
  }

  _animate(dt, t, inp) {
    const u = this.reloadU;
    this.adsK = damp(this.adsK, inp.ads && u < 0 ? 1 : 0, 14, dt);
    this.modeK = damp(this.modeK, this.mode === 'thread' ? 1 : 0, 10, dt);
    this.kick = damp(this.kick, 0, 15, dt); this.fireSpin = damp(this.fireSpin, 0, 3, dt);
    const sp = clamp((inp.speed || 0) / CFG.walkSpeed, 0, 2.2);
    this.moveK = damp(this.moveK, inp.grounded ? clamp(sp, 0, 1) : 0, 8, dt);
    this.sprintK = damp(this.sprintK, inp.sprint && !inp.ads && u < 0 ? clamp(sp - 1, 0, 1) : 0, 6, dt);
    this.airK = damp(this.airK, inp.grounded ? 0 : clamp(-(inp.vy || 0) / 4, -1, 1), 6, dt);
    this.bobT += dt * (5.5 + sp * 3.2) * (inp.grounded ? 1 : 0.25);
    const amp = this.moveK * (1 - this.adsK * 0.85);
    const bx = Math.sin(this.bobT) * 0.0065 * amp, by = -Math.abs(Math.cos(this.bobT)) * 0.0075 * amp;
    const breath = Math.sin(t * 1.5) * 0.0022 * (1 - this.adsK * 0.5);
    const k = this.adsK, mk = this.modeK; const rk = u >= 0 ? Math.sin(Math.PI * clamp(u, 0, 1)) : 0; const m = 1 - k;
    this.gun.position.set(
      lerp(HIP[0], ADS[0], k) + bx - mk * 0.02 * m,
      lerp(HIP[1], ADS[1], k) + by + breath - mk * 0.012 * m - this.sprintK * 0.03 - rk * 0.03 + this.airK * 0.02,
      lerp(HIP[2], ADS[2], k) + this.kick * 0.045 + rk * 0.02,
    );
    this.gun.rotation.set(
      lerp(HIPR[0], 0, k) + this.kick * 0.17 + rk * 0.22 + this.airK * 0.06 - this.sprintK * 0.2,
      lerp(HIPR[1], 0, k) + bx * 2 + this.sprintK * 0.28,
      lerp(HIPR[2], 0, k) + mk * 0.16 * m + rk * 0.5 + bx * 1.5,
    );
    // 
    this.lever.rotation.x = lerp(-0.6, 0.6, mk);
    this.spool.position.set(lerp(0.062, 0.056, mk), lerp(0.012, 0.036, mk), lerp(-0.05, -0.16, mk));
    this.spool.rotation.set(0, mk * Math.PI / 2, 0);
    const target = this.mode === 'thread' ? 0.6 + (inp.pull || 0) * 14 + this.fireSpin * 30 : 0;
    this.spinV = damp(this.spinV, target, 6, dt); this.spool.userData.spin.rotation.x += this.spinV * dt;
    this.prongs[0].rotation.y = mk * 0.5; this.prongs[1].rotation.y = -mk * 0.5;
    this.mag.position.y = -0.022 + magY(u);
    this.bolt.position.z = 0.012 + boltZ(u);
    this.hands.update(dt, t, { modeK: mk, reloadU: u, pull: inp.pull || 0, pullPhase: inp.pullPhase || 0, kick: this.kick > 0.35 });
  }

  // （，）
  muzzleWorld(camera, viewFov, mainFov, out = new THREE.Vector3()) {
    this.muzzle.getWorldPosition(out); out.applyMatrix4(camera.matrixWorldInverse);
    const s = Math.tan((mainFov * Math.PI) / 360) / Math.tan((viewFov * Math.PI) / 360);
    out.x *= s; out.y *= s; return out.applyMatrix4(camera.matrixWorld);
  }
}
