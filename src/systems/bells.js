// ： → ，（ 14 ）；
import * as THREE from 'three';
import { damp, clamp } from '../core/util.js';

const TAU = 3.4;      // （）：14  ≈ 1.7%
const SWING_HZ = 1.15;

export class BellSystem {
  constructor(ctx) { this.ctx = ctx; this.world = ctx.world; this.audio = ctx.audio; this.bells = []; this.byId = {}; this.marks = []; }

  add(def) {
    const prop = def.prop; const pivot = prop.userData.bell || prop;
    const radius = def.radius ?? 0.27;
    const bell = {
      id: def.id, def, prop, pivot, rest: pivot.rotation.clone(), amp: 0, phase: Math.random() * 6, t: 0,
      hits: 0, shutter: !!def.shutter, radius,
      pos: def.pos.clone(),
      col: this.world.addCylinder(def.pos.clone().add(new THREE.Vector3(0, -0.16, 0)), radius, 0.27, { material: 'brass', tag: 'bell', solid: false, ray: true }),
    };
    bell.col.user = { kind: 'bell', bell, onPin: () => this.hit(bell) };
    this.bells.push(bell); this.byId[def.id] = bell; return bell;
  }

  hit(bell) {
    bell.amp = 1; bell.hits++; bell.t = 0;
    this.audio?.play('bell', { pos: bell.pos, gain: 1, pitch: bell.def.pitch ?? 1 });
    // （）
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 4), new THREE.MeshStandardMaterial({ color: 0x1c1a18, roughness: 0.9 }));
    const a = Math.random() * 6.28, y = (Math.random() - 0.5) * 0.2;
    m.position.set(bell.pos.x + Math.cos(a) * bell.radius * 0.9, bell.pos.y - 0.16 + y, bell.pos.z + Math.sin(a) * bell.radius * 0.9);
    this.ctx.scene.add(m); this.marks.push(m); if (this.marks.length > 40) { const o = this.marks.shift(); o.removeFromParent(); }
    this.ctx.onBell?.(bell);
  }

  get(id) { return this.byId[id]; }
  getRinging(id) { const b = this.byId[id]; return b ? b.amp : 0; }
  //  id （0..n）
  chargeRate(ids) { let s = 0; for (const id of ids) s += this.getRinging(id); return s; }

  update(dt, t) {
    for (const b of this.bells) {
      if (b.amp > 0) {
        b.amp *= Math.exp(-dt / TAU); b.t += dt; b.phase += dt * SWING_HZ * Math.PI * 2;
        if (b.amp < 0.012) { b.amp = 0; }
        const a = b.amp * 0.42;
        b.pivot.rotation.x = b.rest.x + Math.sin(b.phase) * a;
        b.pivot.rotation.z = b.rest.z + Math.sin(b.phase * 0.5 + 1.1) * a * 0.22;
        // ：
        const k = Math.floor(b.phase / Math.PI);
        if (k !== b._lastK && b.amp > 0.06) { b._lastK = k; this.audio?.play('bellTick', { pos: b.pos, gain: clamp(b.amp, 0.1, 1) * 0.5, pitch: b.def.pitch ?? 1 }); }
      } else if (b.pivot.rotation.x !== b.rest.x) { b.pivot.rotation.x = damp(b.pivot.rotation.x, b.rest.x, 6, dt); b.pivot.rotation.z = damp(b.pivot.rotation.z, b.rest.z, 6, dt); }
    }
  }

  serialize() { const o = {}; for (const b of this.bells) o[b.id] = { amp: b.amp, hits: b.hits }; return o; }
  restore(s) { for (const b of this.bells) { const d = s && s[b.id]; b.amp = d ? d.amp : 0; b.hits = d ? d.hits : 0; b._lastK = undefined; } }
  reset() { for (const b of this.bells) { b.amp = 0; b.hits = 0; } for (const m of this.marks) m.removeFromParent(); this.marks.length = 0; }
}
