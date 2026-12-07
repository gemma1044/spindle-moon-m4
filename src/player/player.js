// ： /  /  /  /  /  / 
import * as THREE from 'three';
import { CFG } from '../config.js';
import { clamp, damp } from '../core/util.js';

const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _w = new THREE.Vector3();

export class Player {
  constructor(world) {
    this.world = world;
    this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3();
    this.yaw = 0; this.pitch = 0;
    this.grounded = false; this.groundMaterial = 'tin';
    this.frozen = false; this.ads = false;
    this.coyote = 0; this.jumpBuf = 0; this.airJumps = 1; this.airJumpLock = 0;
    this.airTime = 0; this.fallPeak = 0; this.landImpact = 0; this.stepT = 0;
    this.external = new THREE.Vector3();     //  / （，）
    this.pull = null;                         // { dir:Vector3, accel:number }
    this.sens = 0.0022;
    this.events = [];                          // 'jump' | 'airjump' | 'land' | 'step' | 'fail'
    this.spawn = { pos: new THREE.Vector3(), yaw: 0, pitch: 0 };
    this.lookK = 1; this._shake = 0; this.shake = 0;
  }

  teleport(x, y, z, yaw = this.yaw, pitch = 0) {
    this.pos.set(x, y, z); this.vel.set(0, 0, 0); this.external.set(0, 0, 0); this.yaw = yaw; this.pitch = pitch;
    this.grounded = false; this.airTime = 0; this.fallPeak = y; this.pull = null; this.landImpact = 0;
  }
  setSpawn(x, y, z, yaw, pitch = 0) { this.spawn.pos.set(x, y, z); this.spawn.yaw = yaw; this.spawn.pitch = pitch; }
  respawn() { this.teleport(this.spawn.pos.x, this.spawn.pos.y, this.spawn.pos.z, this.spawn.yaw, this.spawn.pitch); }
  setFrozen(b) { this.frozen = !!b; if (b) { this.vel.set(0, 0, 0); this.external.set(0, 0, 0); } }

  addImpulse(v) { this.external.add(v); }
  getEye(out = new THREE.Vector3()) { return out.set(this.pos.x, this.pos.y + CFG.eyeHeight, this.pos.z); }
  getForward(out = new THREE.Vector3()) {
    const cp = Math.cos(this.pitch);
    return out.set(-Math.sin(this.yaw) * cp, Math.sin(this.pitch), -Math.cos(this.yaw) * cp);
  }

  // inp: { f, s, jump(), jumpHeld, sprint, ads, dx, dy }
  update(dt, inp) {
    this.events.length = 0;
    if (!this.frozen) {
      this.yaw -= inp.dx * this.sens;
      this.pitch = clamp(this.pitch - inp.dy * this.sens, -1.5, 1.5);
    }
    _f.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); _r.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    let mx = 0, mz = 0;
    if (!this.frozen) { mx = inp.f; mz = inp.s; }
    _w.set(0, 0, 0).addScaledVector(_f, mx).addScaledVector(_r, mz);
    const moving = _w.lengthSq() > 0.01;
    if (moving) _w.normalize();
    this.ads = !!inp.ads;
    const maxSp = (inp.sprint && !this.ads ? CFG.sprintSpeed : CFG.walkSpeed) * (this.ads ? 0.6 : 1);
    const accel = this.grounded ? 12 : CFG.airControl * 4.5;
    const tx = _w.x * maxSp, tz = _w.z * maxSp;
    if (this.grounded || moving) {
      this.vel.x = damp(this.vel.x, tx, accel, dt); this.vel.z = damp(this.vel.z, tz, accel, dt);
    }
    // ： +  + 
    this.coyote = this.grounded ? 0.12 : Math.max(0, this.coyote - dt);
    this.jumpBuf = inp.jump ? 0.14 : Math.max(0, this.jumpBuf - dt);
    this.airJumpLock = Math.max(0, this.airJumpLock - dt);
    if (this.grounded) this.airJumps = 1;
    if (!this.frozen && this.jumpBuf > 0) {
      if (this.coyote > 0) { this.vel.y = CFG.jumpSpeed; this.jumpBuf = 0; this.coyote = 0; this.grounded = false; this.events.push('jump'); }
      else if (this.airJumps > 0 && this.airJumpLock <= 0) {
        this.airJumps--; this.airJumpLock = 0.5; this.jumpBuf = 0; this.vel.y = Math.max(this.vel.y, 0) * 0.3 + CFG.jumpSpeed * 0.82; this.events.push('airjump');
      }
    }
    // （）：，
    if (!this.grounded) this.vel.y -= CFG.gravity * dt * (this.vel.y > 0 && inp.jumpHeld ? 0.9 : 1);
    this.vel.y = Math.max(this.vel.y, -14);
    // （）：，
    if (this.pull) {
      const p = this.pull;
      this.vel.x += p.dir.x * p.accel * dt; this.vel.y += p.dir.y * p.accel * dt; this.vel.z += p.dir.z * p.accel * dt;
      if (p.dir.y > -0.2 && this.vel.y < 0) this.vel.y = damp(this.vel.y, 0, 6, dt);
      const sp = this.vel.length(); const cap = p.maxSpeed || 9;
      if (sp > cap) this.vel.multiplyScalar(cap / sp);
    }
    // （）
    if (this.external.lengthSq() > 1e-5) {
      this.vel.x += this.external.x; this.vel.y += this.external.y; this.vel.z += this.external.z;
      this.external.multiplyScalar(Math.exp(-9 * dt)); if (this.external.lengthSq() < 1e-4) this.external.set(0, 0, 0);
    }
    const wasGrounded = this.grounded; const vyBefore = this.vel.y;
    const res = this.world.moveCapsule(this.pos, this.vel, CFG.playerRadius, CFG.playerHeight, dt, wasGrounded);
    this.grounded = res.grounded; this.groundMaterial = res.groundMaterial;
    if (res.hitWall) { this.shake = Math.max(this.shake, 0.0); }
    if (this.grounded) {
      if (!wasGrounded) {
        const impact = -vyBefore;
        this.landImpact = clamp(impact / 6, 0, 1);
        this.events.push('land');
        if (impact > CFG.fallFailSpeed && this.airTime > 0.9) this.events.push('fail');
      }
      this.airTime = 0; this.fallPeak = this.pos.y;
    } else { this.airTime += dt; this.fallPeak = Math.max(this.fallPeak, this.pos.y); }
    // 
    if (this.pos.y < -30) { this.events.push('fail'); }
    // 
    const hs = Math.hypot(this.vel.x, this.vel.z);
    if (this.grounded && hs > 0.6) { this.stepT += dt * hs; if (this.stepT > 1.5) { this.stepT = 0; this.events.push('step'); } } else if (!this.grounded) this.stepT = 1.2;
    this._shake = damp(this._shake, 0, 8, dt);
  }

  speed2D() { return Math.hypot(this.vel.x, this.vel.z); }
}
