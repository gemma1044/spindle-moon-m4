// ： = （， 25 ）； = ；
// ；（）
import * as THREE from 'three';
import { LAYER } from '../config.js';
import { clamp, damp } from '../core/util.js';

const LEAK_TIME = 25;     // 
const LIT = 5.5;          // 

const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _out = [];

export class BladderSystem {
  constructor(ctx) { this.ctx = ctx; this.world = ctx.world; this.audio = ctx.audio; this.list = []; this.byId = {}; this.sockets = []; this.vents = []; }

  add(def) {
    const prop = def.prop; const R = prop.userData.R ?? 0.42;
    const b = {
      id: def.id, def, prop, R, pos: def.pos.clone(), vel: new THREE.Vector3(), home: def.pos.clone(), floatY: def.pos.y,
      vol: 1, punctured: false, sealed: false, lit: false, socket: null, vent: null, husk: false, pulled: 0, bob: Math.random() * 6,
    };
    b.light = new THREE.PointLight(prop.userData.lights?.[0]?.color ?? 0xffd27a, 0, 7.5, 2);
    b.light.layers.set(def.layer ?? LAYER.WORKSHOP); this.ctx.scene.add(b.light);
    b.col = this.world.addCylinder(b.pos.clone(), R * 0.85, R * 0.85, { material: 'felt', tag: 'bladder', solid: false, ray: true });
    b.col.user = { kind: 'bladder', bladder: b, onPin: () => this.puncture(b), onTether: () => {} };
    this.list.push(b); this.byId[def.id] = b; this._sync(b, 0); return b;
  }

  addSocket(def) { const s = { ...def, bladder: null }; this.sockets.push(s); return s; }
  addVent(def) { const v = { ...def, bladder: null }; this.vents.push(v); return v; }

  puncture(b) {
    if (b.punctured) { this.audio?.play('puff', { pos: b.pos, gain: 0.6 }); return; }
    b.punctured = true; b.sealed = false; if (b.socket) { b.socket.bladder = null; b.socket = null; b.lit = false; }
    this.audio?.play('pop', { pos: b.pos, gain: 1 });
    this.ctx.onBladder?.(b, 'puncture');
  }

  // ：
  pull(b, dir, dt) {
    if (b.vent) return;
    b.pulled = 0.25;
    const k = b.husk ? 3 : 7;
    b.vel.x += dir.x * k * dt; b.vel.z += dir.z * k * dt; b.vel.y += dir.y * k * dt;
    const sp = b.vel.length(); const max = b.husk ? 2.2 : 4.2; if (sp > max) b.vel.multiplyScalar(max / sp);
  }

  ventPlugged(id) { const v = this.vents.find((q) => q.id === id); return !!(v && v.bladder && (v.bladder.vol > 0.12 || v.bladder.sealed)); }

  update(dt, t) {
    for (const b of this.list) {
      b.pulled = Math.max(0, b.pulled - dt);
      // 
      if (b.punctured && !b.sealed && b.vol > 0) {
        b.vol = Math.max(0, b.vol - dt / LEAK_TIME);
        if (Math.random() < dt * 5) this.audio?.play('hiss', { pos: b.pos, gain: 0.25 + b.vol * 0.3 });
        if (b.vol <= 0.12 && !b.husk) { b.husk = true; b.lit = false; if (b.socket) { b.socket.bladder = null; b.socket = null; } this.ctx.onBladder?.(b, 'husk'); }
      }
      const R = b.R * (0.35 + 0.65 * b.vol);
      if (b.vent) {
        // 
        b.pos.lerp(b.vent.pos, 1 - Math.exp(-8 * dt)); b.vel.set(0, 0, 0);
      } else if (b.socket) {
        b.pos.lerp(_v.copy(b.socket.pos), 1 - Math.exp(-6 * dt)); b.vel.multiplyScalar(Math.exp(-6 * dt));
      } else {
        // ：；
        const targetY = b.punctured ? -99 : b.floatY + Math.sin(t * 0.8 + b.bob) * 0.06;
        if (b.punctured) b.vel.y -= 1.62 * 0.55 * dt; else b.vel.y += (targetY - b.pos.y) * 3.5 * dt - b.vel.y * 2.4 * dt;
        if (!b.pulled) { const f = Math.exp(-(b.husk ? 4 : 1.1) * dt); b.vel.x *= f; b.vel.z *= f; }
        b.pos.addScaledVector(b.vel, dt);
        // 
        const g = this.world.groundBelow(b.pos.x, b.pos.z, b.pos.y + 0.2, 0.3, 0.05);
        if (g > -Infinity && b.pos.y < g + R) { b.pos.y = g + R; if (b.vel.y < 0) b.vel.y = 0; const f = Math.exp(-5 * dt); b.vel.x *= f; b.vel.z *= f; }
        //  / ：
        this.world.overlapSphere(b.pos, R * 0.8, (c) => c.solid && c.user?.kind !== 'bladder', _out);
        for (const c of _out) {
          if (c.type === 'cyl') { const dx = b.pos.x - c.cx, dz = b.pos.z - c.cz; const d = Math.hypot(dx, dz) || 1e-3; const pen = c.r + R * 0.8 - d; if (pen > 0 && b.pos.y - R * 0.8 < c.maxY && b.pos.y + R * 0.8 > c.minY) { b.pos.x += (dx / d) * pen; b.pos.z += (dz / d) * pen; } continue; }
          const lx = c.lx(b.pos.x, b.pos.z), lz = c.lz(b.pos.x, b.pos.z);
          if (b.pos.y - R * 0.5 > c.maxY || b.pos.y + R * 0.5 < c.minY) continue;
          const px = c.hx + R * 0.8 - Math.abs(lx), pz = c.hz + R * 0.8 - Math.abs(lz); if (px <= 0 || pz <= 0) continue;
          let nx = 0, nz = 0, pen;
          if (px < pz) { nx = Math.sign(lx) || 1; pen = px; } else { nz = Math.sign(lz) || 1; pen = pz; }
          b.pos.x += (nx * c.c + nz * c.s) * pen; b.pos.z += (-nx * c.s + nz * c.c) * pen;
        }
        if (b.pos.y < -4) { b.pos.copy(b.home); b.vel.set(0, 0, 0); }
        // 
        if (!b.socket && !b.husk) for (const s of this.sockets) {
          if (s.bladder) continue;
          if (Math.hypot(b.pos.x - s.pos.x, b.pos.z - s.pos.z) < 0.55 && Math.abs(b.pos.y - s.pos.y) < 0.9) { b.socket = s; s.bladder = b; b.lit = true; this.audio?.play('lightUp', { pos: s.pos, gain: 0.9 }); this.ctx.onBladder?.(b, 'socket'); break; }
        }
        // 
        if (!b.vent) for (const v of this.vents) {
          if (v.bladder && v.bladder !== b) continue;
          if (b.pos.distanceTo(v.pos) < v.radius + 0.3) { b.vent = v; v.bladder = b; b.sealed = true; b.socket && (b.socket.bladder = null, b.socket = null); b.lit = false; this.audio?.play('plug', { pos: v.pos, gain: 1 }); this.ctx.onBladder?.(b, 'vent'); break; }
        }
      }
      this._sync(b, dt, t, R);
    }
    for (const s of this.sockets) { if (s.glass) s.glass.emissiveIntensity = damp(s.glass.emissiveIntensity, s.bladder && !s.bladder.husk ? 2.2 : 0.05, 5, dt); }
  }

  _sync(b, dt, t = 0, R = b.R) {
    b.prop.position.copy(b.pos);
    const k = 0.35 + 0.65 * b.vol;
    b.prop.userData.shell.scale.set(k, 0.55 + 0.45 * b.vol, k);
    b.prop.rotation.y += dt * (b.pulled > 0 ? 0.8 : 0.12);
    b.prop.rotation.z = Math.sin(t * 0.7 + b.bob) * 0.06;
    b.col.moveTo(b.pos.x, b.pos.y, b.pos.z); b.col.r = R * 0.85; b.col.hy = R * 0.85; b.col.refresh();
    const want = b.lit && !b.husk ? LIT * (0.45 + 0.55 * b.vol) : 0;
    b.light.intensity = damp(b.light.intensity, want, 4, dt || 0.016);
    b.light.position.copy(b.pos);
    const g = b.prop.userData.glow; if (g) { g.emissiveIntensity = damp(g.emissiveIntensity, b.lit ? 2.4 : 0, 4, dt || 0.016); g.opacity = damp(g.opacity, b.lit ? 0.55 : 0, 4, dt || 0.016); }
  }

  serialize() { const o = {}; for (const b of this.list) o[b.id] = { p: [b.pos.x, b.pos.y, b.pos.z], vol: b.vol, punctured: b.punctured, sealed: b.sealed, lit: b.lit, socket: b.socket?.id || null, vent: b.vent?.id || null, husk: b.husk }; return o; }

  restore(s) {
    for (const v of this.vents) v.bladder = null; for (const k of this.sockets) k.bladder = null;
    for (const b of this.list) {
      const d = s?.[b.id];
      b.vel.set(0, 0, 0); b.pulled = 0;
      if (!d) { b.pos.copy(b.home); b.vol = 1; b.punctured = false; b.sealed = false; b.lit = false; b.husk = false; b.socket = null; b.vent = null; }
      else {
        b.pos.fromArray(d.p); b.vol = d.vol; b.punctured = d.punctured; b.sealed = d.sealed; b.lit = d.lit; b.husk = d.husk;
        b.socket = d.socket ? this.sockets.find((k) => k.id === d.socket) : null; if (b.socket) b.socket.bladder = b;
        b.vent = d.vent ? this.vents.find((k) => k.id === d.vent) : null; if (b.vent) b.vent.bladder = b;
      }
      b.light.intensity = b.lit ? LIT : 0; this._sync(b, 0);
    }
  }

  reset() { this.restore(null); }
}
