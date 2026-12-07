// ：（）
import * as THREE from 'three';

export class RingSystem {
  constructor(ctx) { this.ctx = ctx; this.world = ctx.world; this.list = []; this.byId = {}; }

  add(def) {
    const r = { id: def.id, pos: def.pos.clone(), prop: def.prop, sway: 0, swayV: 0, enabled: !def.breach, phase: Math.random() * 6 };
    r.col = this.world.addCylinder(def.pos.clone(), 0.3, 0.22, { material: 'brass', tag: 'ring', solid: false, ray: true });
    r.col.enabled = r.enabled;
    r.col.user = { kind: 'ring', pos: r.pos, ring: r, onTether: () => { r.swayV += 3; } };
    this.list.push(r); this.byId[def.id] = r; return r;
  }

  setEnabled(id, on) { const r = this.byId[id]; if (r) { r.enabled = !!on; r.col.enabled = r.enabled; } }
  enableBreach(on = true) { for (const r of this.list) if (r.prop && !r.col.enabled && on) { r.enabled = true; r.col.enabled = true; } }

  update(dt, t) {
    for (const r of this.list) {
      // 
      r.swayV += (-r.sway * 14 - r.swayV * 1.2) * dt; r.sway += r.swayV * dt;
      if (r.prop) { r.prop.rotation.z = Math.sin(t * 0.7 + r.phase) * 0.02 + r.sway * 0.35; r.prop.rotation.x = Math.cos(t * 0.5 + r.phase) * 0.015 + r.sway * 0.2; }
    }
  }

  reset() { for (const r of this.list) { r.sway = 0; r.swayV = 0; } }
}
