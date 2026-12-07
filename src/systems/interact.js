// （E）：
import * as THREE from 'three';

const _d = new THREE.Vector3();

export class Interact {
  constructor(ctx) { this.ctx = ctx; this.list = []; this.pickups = []; this.current = null; this.onInteract = null; this.onPickup = null; }

  add(def) { const it = { ...def, enabled: true }; this.list.push(it); return it; }
  addPickup(def) { const p = { ...def, taken: false }; this.pickups.push(p); return p; }

  update(player) {
    const eye = player.getEye(); const fwd = player.getForward();
    let best = null, bs = 0.55;
    for (const it of this.list) {
      if (!it.enabled) continue;
      _d.copy(it.pos).sub(eye); const dist = _d.length(); if (dist > (it.reach ?? 2.4)) continue;
      _d.multiplyScalar(1 / dist); const dot = _d.dot(fwd); if (dot < 0.55 && dist > 0.9) continue;
      const s = dot - dist * 0.08; if (s > bs) { bs = s; best = it; }
    }
    this.current = best;
    // ：
    for (const p of this.pickups) {
      if (p.taken) continue;
      if (p.pos.distanceTo(_d.copy(player.pos).setY(player.pos.y + 0.9)) < (p.reach ?? 1.25)) { p.taken = true; if (p.mesh) p.mesh.visible = false; this.onPickup?.(p); }
    }
    return best;
  }

  press() { if (this.current && this.current.enabled) { this.onInteract?.(this.current); return true; } return false; }

  reset() { for (const p of this.pickups) { p.taken = false; if (p.mesh) p.mesh.visible = true; } }
}
