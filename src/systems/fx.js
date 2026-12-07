// ： / 
import * as THREE from 'three';
import { clamp } from '../core/util.js';

const SPARK = {
  tin: { color: 0xffd27a, n: 14, speed: 5, life: 0.35, size: 0.035 }, brass: { color: 0xffe08a, n: 16, speed: 5.5, life: 0.38, size: 0.035 },
  wood: { color: 0xc9a36a, n: 8, speed: 2.6, life: 0.5, size: 0.04 }, felt: { color: 0xf0e6d0, n: 9, speed: 1.4, life: 0.9, size: 0.045 },
  paper: { color: 0xe9e2d0, n: 10, speed: 2.2, life: 0.8, size: 0.04 }, rubber: { color: 0x4a4a4c, n: 5, speed: 1.6, life: 0.4, size: 0.035 },
};
const MAXP = 260;

export class Fx {
  constructor(ctx) {
    this.ctx = ctx; this.world = ctx.world; this.audio = ctx.audio;
    this.shots = []; this.pins = []; this.flashes = [];
    const geo = new THREE.ConeGeometry(0.008, 0.11, 5); geo.rotateX(-Math.PI / 2);
    this.needleGeo = geo; this.needleMat = new THREE.MeshStandardMaterial({ color: 0xd9a84e, metalness: 1, roughness: 0.3, emissive: 0xffc46a, emissiveIntensity: 0.6 });
    this.stuckMat = new THREE.MeshStandardMaterial({ color: 0xb98a3c, metalness: 1, roughness: 0.42 });
    // （InstancedMesh ）
    this.pMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), MAXP);
    this.pMesh.frustumCulled = false; this.pMesh.count = 0; ctx.scene.add(this.pMesh);
    this.parts = []; this._m = new THREE.Matrix4(); this._c = new THREE.Color();
  }

  // 
  shoot(origin, dir, muzzle) {
    const hit = this.world.raycast(origin, dir, 90);
    const end = hit ? hit.point.clone() : origin.clone().addScaledVector(dir, 90);
    const dist = end.distanceTo(muzzle);
    const m = new THREE.Mesh(this.needleGeo, this.needleMat); m.position.copy(muzzle); m.lookAt(end); this.ctx.scene.add(m);
    // 
    const trail = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.001, 1, 4), new THREE.MeshBasicMaterial({ color: 0xffe6a8, transparent: true, opacity: 0.7, toneMapped: false }));
    trail.geometry.rotateX(Math.PI / 2); trail.geometry.translate(0, 0, 0.5); m.add(trail);
    this.shots.push({ m, trail, from: muzzle.clone(), end, t: 0, dur: Math.max(0.03, dist / 110), hit, dir: dir.clone() });
    this.audio?.play('pinFire', { gain: 0.9 });
  }

  burst(p, n, color, normal, speed, life, size, gravity = 3) {
    for (let i = 0; i < n && this.parts.length < MAXP; i++) {
      const v = new THREE.Vector3((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2).normalize().multiplyScalar(speed * (0.35 + Math.random() * 0.8));
      if (normal) v.addScaledVector(normal, speed * 0.7);
      this.parts.push({ p: p.clone(), v, life: life * (0.6 + Math.random() * 0.7), age: 0, size: size * (0.6 + Math.random() * 0.8), color, g: gravity });
    }
  }

  _impact(s) {
    const hit = s.hit; const u = hit.collider.user; const mat = hit.collider.material || 'tin';
    const cfg = SPARK[mat] || SPARK.tin;
    this.burst(hit.point, cfg.n, cfg.color, hit.normal, cfg.speed, cfg.life, cfg.size, mat === 'felt' || mat === 'paper' ? 0.6 : 4);
    // （）
    const fl = new THREE.Mesh(new THREE.CircleGeometry(0.07, 10), new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
    fl.position.copy(hit.point).addScaledVector(hit.normal, 0.012); fl.lookAt(hit.point.clone().add(hit.normal)); this.ctx.scene.add(fl); this.flashes.push({ m: fl, t: 0 });
    this.audio?.play('hit', { pos: hit.point, gain: 0.9, material: mat });
    if (u?.onPin) { u.onPin(hit.point, s.dir); return; }
    // 
    const pin = new THREE.Mesh(this.needleGeo, this.stuckMat); pin.position.copy(hit.point).addScaledVector(s.dir, -0.04); pin.lookAt(hit.point.clone().add(s.dir)); this.ctx.scene.add(pin);
    this.pins.push(pin); if (this.pins.length > 60) { const o = this.pins.shift(); o.removeFromParent(); }
  }

  update(dt) {
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i]; s.t += dt; const k = clamp(s.t / s.dur, 0, 1);
      s.m.position.lerpVectors(s.from, s.end, k); s.trail.scale.z = Math.min(2.6, s.t * 110 * 0.5);
      if (k >= 1) { s.m.removeFromParent(); this.shots.splice(i, 1); if (s.hit) this._impact(s); }
    }
    for (let i = this.flashes.length - 1; i >= 0; i--) { const f = this.flashes[i]; f.t += dt; f.m.material.opacity = 0.9 * (1 - f.t / 0.12); f.m.scale.setScalar(1 + f.t * 8); if (f.t > 0.12) { f.m.removeFromParent(); this.flashes.splice(i, 1); } }
    let n = 0;
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i]; p.age += dt; if (p.age >= p.life) { this.parts.splice(i, 1); continue; }
      p.v.y -= p.g * dt; p.v.multiplyScalar(Math.exp(-2.2 * dt)); p.p.addScaledVector(p.v, dt);
    }
    for (const p of this.parts) {
      const k = 1 - p.age / p.life; this._m.makeScale(p.size * k, p.size * k, p.size * k); this._m.setPosition(p.p); this.pMesh.setMatrixAt(n, this._m);
      this._c.set(p.color).multiplyScalar(0.5 + k); this.pMesh.setColorAt(n, this._c); n++;
    }
    this.pMesh.count = n; this.pMesh.instanceMatrix.needsUpdate = true; if (this.pMesh.instanceColor) this.pMesh.instanceColor.needsUpdate = true;
  }

  reset() { for (const s of this.shots) s.m.removeFromParent(); this.shots.length = 0; for (const p of this.pins) p.removeFromParent(); this.pins.length = 0; this.parts.length = 0; this.pMesh.count = 0; }
}
