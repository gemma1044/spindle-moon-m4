// ： → ； /  /  → ； → 
import * as THREE from 'three';
import { clamp } from '../core/util.js';

const SEG = 22;
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);

export class Tether {
  constructor(ctx, player, weapon) {
    this.ctx = ctx; this.world = ctx.world; this.audio = ctx.audio; this.player = player; this.weapon = weapon;
    this.active = false; this.kind = null; this.target = null; this.point = new THREE.Vector3(); this.anchor = new THREE.Vector3();
    this.reeling = false; this.used = 0; this.missT = 0; this.tension = 0; this.phase = 0; this.grabOffset = new THREE.Vector3();
    const geo = new THREE.CylinderGeometry(0.0065, 0.0065, 1, 5, 1, true); geo.translate(0, 0.5, 0);
    this.mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0xf2d98a, roughness: 0.55, metalness: 0.1, emissive: 0x4a3410, emissiveIntensity: 0.6 }), SEG);
    this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.count = SEG; ctx.scene.add(this.mesh);
    this.onAttach = null; this.onRelease = null;
  }

  get length() { return this.active ? this.point.distanceTo(this.anchor) : 0; }
  get pulling() { return this.active && this.reeling; }
  get zip() { return this.active && this.reeling && this.kind === 'ring'; }
  get available() { return this.weapon.threadMax - this.used; }

  // 
  fire(origin, dir, muzzle) {
    this.anchor.copy(muzzle);
    if (this.active) { this.release(true); return false; }
    const max = this.available; if (max < 1.5) { this.audio?.play('empty', { gain: 0.6 }); return false; }
    const hit = this.world.raycast(origin, dir, max);
    this.missT = 0;
    if (!hit) { this.point.copy(origin).addScaledVector(dir, max); this.kind = 'miss'; this.missT = 0.45; this.audio?.play('threadMiss', { gain: 0.7 }); return false; }
    const u = hit.collider.user;
    const kind = u?.kind;
    if (kind === 'ring' || kind === 'cart' || kind === 'bladder' || kind === 'bag' || kind === 'lantern') {
      this.active = true; this.kind = kind; this.target = u; this.point.copy(hit.point);
      if (kind === 'cart') this.grabOffset.copy(hit.point).sub(u.cart.pos);
      if (kind === 'bag') this.grabOffset.copy(hit.point).sub(u.bag.pos);
      this.reeling = false; this.tension = 0;
      this.audio?.play('threadHit', { pos: hit.point, gain: 0.9 });
      this.onAttach?.(kind, u);
      return true;
    }
    this.point.copy(hit.point); this.kind = 'miss'; this.missT = 0.5;
    this.audio?.play('threadMiss', { pos: hit.point, gain: 0.7, material: hit.collider.material });
    return false;
  }

  release(silent = false) {
    if (!this.active && this.missT <= 0) return;
    const was = this.active;
    this.active = false; this.reeling = false; this.kind = null; this.target = null; this.tension = 0;
    if (was && !silent) this.audio?.play('threadRelease', { gain: 0.7 });
    this.onRelease?.(was);
  }

  update(dt, t, reelHeld, muzzle) {
    this.anchor.copy(muzzle);
    if (this.active) {
      const u = this.target;
      if (this.kind === 'ring') this.point.copy(u.pos);
      else if (this.kind === 'cart') this.point.copy(u.cart.pos).add(this.grabOffset);
      else if (this.kind === 'bag') this.point.copy(u.bag.pos).add(this.grabOffset);
      else if (this.kind === 'bladder') this.point.copy(u.bladder.pos);
      else if (this.kind === 'lantern') this.point.copy(u.pos);
      const dist = this.length; this.used = dist;
      this.reeling = reelHeld;
      this.tension = clamp(this.tension + (this.reeling ? dt * 5 : -dt * 4), 0, 1);
      const chest = _a.copy(this.player.pos); chest.y += 1.0;
      const toP = _d.copy(chest).sub(this.point); const d = toP.length() || 1e-3; toP.multiplyScalar(1 / d);
      if (this.reeling) {
        this.phase += dt * 11;
        if (this.kind === 'ring') {
          const p = this.player; const to = _b.copy(this.point).sub(chest).normalize();
          p.vel.addScaledVector(to, 17 * dt);
          const sp = p.vel.length(); if (sp > 10.5) p.vel.multiplyScalar(10.5 / sp);
          p.tetherLift = true;
          if (d < 1.25) { p.vel.y = Math.max(p.vel.y, 2.6); this.release(); }
        } else if (this.kind === 'cart') { u.cart.pulled = 0.25; this.ctx.carts.applyPull(u.cart, toP, dt); }
        else if (this.kind === 'bag') { u.bag.pulled = 0.25; this.ctx.carts.pullBag(u.bag, toP, dt); }
        else if (this.kind === 'bladder') this.ctx.bladders.pull(u.bladder, toP, dt);
        if (this.active && this.audio) { this._loop = this._loop || this.audio.loop('reel', { gain: 0 }); this._loop.setGain(0.25 + this.tension * 0.3); this._loop.setPitch(0.8 + this.tension * 0.5); }
      } else if (this._loop) { this._loop.stop(); this._loop = null; }
      if (this.active && dist > this.weapon.threadMax - 0.5) { this.audio?.play('snap', { gain: 0.9 }); this.release(); }
      if (this.active && this.kind === 'cart' && u.cart.def.blocker === undefined) { /*  */ }
    } else {
      this.used = Math.max(0, this.used - dt * 26);   // 
      if (this._loop) { this._loop.stop(); this._loop = null; }
      if (this.missT > 0) { this.missT -= dt; this.point.y -= dt * 3; }
    }
    this.weapon.thread = Math.max(0, this.weapon.threadMax - this.used);
    this._draw(t);
  }

  _draw(t) {
    const show = this.active || this.missT > 0;
    this.mesh.visible = show; if (!show) return;
    const a = this.anchor, b = this.point; const len = a.distanceTo(b);
    const slack = this.active ? (1 - this.tension) * Math.min(1.2, len * 0.06) : 0.6;
    for (let i = 0; i < SEG; i++) {
      const t0 = i / SEG, t1 = (i + 1) / SEG;
      _a.lerpVectors(a, b, t0); _b.lerpVectors(a, b, t1);
      const s0 = Math.sin(t0 * Math.PI) * slack, s1 = Math.sin(t1 * Math.PI) * slack;
      const j = this.tension * 0.012 * Math.sin(t * 38 + i * 1.7);
      _a.y -= s0; _b.y -= s1; _a.x += j; _b.x -= j;
      const d = _d.copy(_b).sub(_a); const l = d.length() || 1e-4;
      _q.setFromUnitVectors(_up, d.multiplyScalar(1 / l));
      _m.compose(_a, _q, _s.set(1, l, 1)); this.mesh.setMatrixAt(i, _m);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  reset() { this.release(true); this.used = 0; this.missT = 0; this.mesh.visible = false; }
}
