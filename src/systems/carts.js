//  +  + ： → （）；
import * as THREE from 'three';
import { clamp, damp } from '../core/util.js';

const PULL = 7.5;          // （）
const ROLL_FRICTION = 0.85; // （1/s）：，
const BAG_MASS = 1.0;

const _d = new THREE.Vector3(), _p = new THREE.Vector3();

export class CartSystem {
  constructor(ctx) { this.ctx = ctx; this.world = ctx.world; this.audio = ctx.audio; this.carts = []; this.byId = {}; this.bags = []; this.plates = []; this._snd = new Map(); }

  add(def) {
    const a = def.rail[0].clone(), b = def.rail[1].clone();
    const dir = b.clone().sub(a); const len = dir.length(); dir.normalize();
    const col0 = def.prop.userData.cols[0];
    const cart = {
      id: def.id, def, prop: def.prop, a, b, dir, len, s: 0, v: 0, mass: def.mass, bags: 0, blocker: !!def.blocker,
      ry: Math.atan2(-dir.z, dir.x), half: new THREE.Vector3(col0.h[0], col0.h[1], col0.h[2]),
      pos: new THREE.Vector3(), onPlate: null,
    };
    cart.prop.rotation.y = cart.ry;
    cart.col = this.world.addBox(new THREE.Vector3(), cart.half.clone(), { rotY: cart.ry, material: 'tin', tag: 'cart' });
    cart.col.user = { kind: 'cart', cart, onTether: () => {} };
    this.carts.push(cart); this.byId[def.id] = cart;
    this._place(cart);
    return cart;
  }

  addBag(def) {
    const bag = { id: def.id, prop: def.prop, pos: def.pos.clone(), vel: new THREE.Vector3(), cart: null, home: def.pos.clone() };
    bag.col = this.world.addCylinder(bag.pos.clone(), 0.24, 0.14, { material: 'felt', tag: 'bag', solid: false, ray: true });
    bag.col.user = { kind: 'bag', bag, onTether: () => {} };
    this.bags.push(bag); return bag;
  }

  addPlate(def) {
    const plate = { id: def.id, pos: def.pos.clone(), half: def.half, needMass: def.needMass, prop: def.prop, down: false, load: 0 };
    this.plates.push(plate); return plate;
  }

  _place(c) {
    c.pos.copy(c.a).addScaledVector(c.dir, c.s);
    c.prop.position.copy(c.pos);
    c.col.moveTo(c.pos.x, c.pos.y + c.half.y, c.pos.z);
  }

  totalMass(c) { return c.mass + c.bags * BAG_MASS; }

  // ： dir 
  applyPull(c, dir, dt) {
    const along = dir.dot(c.dir); const a = (PULL * along) / this.totalMass(c);
    c.v += a * dt; return Math.abs(along) > 0.05;
  }

  // ：（）
  pullBag(bag, dir, dt) {
    if (bag.cart) return;
    bag.vel.x += dir.x * 9 * dt; bag.vel.z += dir.z * 9 * dt; bag.vel.y += 2.2 * dt;
    const sp = Math.hypot(bag.vel.x, bag.vel.z); if (sp > 4.5) { bag.vel.x *= 4.5 / sp; bag.vel.z *= 4.5 / sp; }
  }

  // ：
  _tryLoad(bag) {
    for (const c of this.carts) {
      if (c.def.noLoad) continue;
      const dx = bag.pos.x - c.pos.x, dz = bag.pos.z - c.pos.z;
      if (Math.abs(dx) < c.half.x + 0.12 && Math.abs(dz) < c.half.z + 0.2 && bag.pos.y - c.pos.y < 1.5 && bag.pos.y - c.pos.y > -0.2) {
        bag.cart = c; c.bags++; bag.col.enabled = false;
        const load = c.prop.userData.load; if (load) { load.add(bag.prop); const k = c.bags - 1; bag.prop.position.set((k % 2 ? 0.22 : -0.22) * (c.half.x > 0.7 ? 1 : 0.6), 0.1 + Math.floor((k) / 2) * 0.2, (k % 3 - 1) * 0.08); bag.prop.rotation.set(0, k * 1.1, 0); }
        this.audio?.play('thud', { pos: c.pos, gain: 0.9, material: 'felt' });
        this.ctx.onCartLoad?.(c, bag);
        return true;
      }
    }
    return false;
  }

  update(dt, t) {
    for (const c of this.carts) {
      if (c.pulled) c.pulled = Math.max(0, c.pulled - dt);
      c.v -= c.v * ROLL_FRICTION * dt;
      if (!c.pulled && Math.abs(c.v) < 0.04) c.v = 0;
      c.v = clamp(c.v, -5, 5);
      if (c.v !== 0) {
        c.s += c.v * dt;
        if (c.s < 0) { c.s = 0; if (c.v < -0.6) this.audio?.play('clank', { pos: c.pos, gain: Math.min(1, -c.v / 4), material: 'tin' }); c.v = -c.v * 0.18; }
        if (c.s > c.len) { c.s = c.len; if (c.v > 0.6) this.audio?.play('clank', { pos: c.pos, gain: Math.min(1, c.v / 4), material: 'tin' }); c.v = -c.v * 0.18; }
        this._place(c);
      }
      // 
      const sp = Math.abs(c.v);
      if (sp > 0.15) { let h = this._snd.get(c); if (!h) { h = this.audio?.loop('roll', { pos: c.pos, gain: 0 }); this._snd.set(c, h); } h.setPos(c.pos); h.setGain(clamp(sp / 4, 0, 1) * 0.7); h.setPitch(0.7 + sp * 0.12); }
      else { const h = this._snd.get(c); if (h) { h.stop(); this._snd.delete(c); } }
      c.onPlate = null;
    }
    // 
    for (const b of this.bags) {
      if (b.cart) continue;
      if (b.pulled) b.pulled = Math.max(0, b.pulled - dt);
      const g = this.world.groundBelow(b.pos.x, b.pos.z, b.pos.y + 0.2, 0.25, 0.05);
      if (!b.pulled || b.vel.y > 0) b.vel.y -= 1.62 * dt * (b.pulled ? 0.4 : 1);
      b.pos.addScaledVector(b.vel, dt);
      if (g > -Infinity && b.pos.y < g + 0.1) { b.pos.y = g + 0.1; if (b.vel.y < 0) b.vel.y = 0; const f = b.pulled ? 2.5 : 5; b.vel.x -= b.vel.x * Math.min(1, f * dt); b.vel.z -= b.vel.z * Math.min(1, f * dt); }
      // ：
      const hit = this.world.raycast(_p.set(b.pos.x, b.pos.y + 0.2, b.pos.z), _d.set(Math.sign(b.vel.x) || 0, 0, Math.sign(b.vel.z) || 0).normalize(), 0.3 + Math.hypot(b.vel.x, b.vel.z) * dt, (c) => c.solid && c.user?.kind !== 'cart');
      if (hit && hit.collider.user?.kind !== 'cart') { b.vel.x *= -0.2; b.vel.z *= -0.2; b.pos.addScaledVector(hit.normal, 0.04); }
      if (b.pos.y < -3) { b.pos.copy(b.home); b.vel.set(0, 0, 0); }
      b.prop.position.copy(b.pos); b.col.moveTo(b.pos.x, b.pos.y, b.pos.z);
      this._tryLoad(b);
    }
    // 
    for (const p of this.plates) {
      let load = 0;
      for (const c of this.carts) { const dx = c.pos.x - p.pos.x, dz = c.pos.z - p.pos.z; if (Math.abs(dx) < p.half + 0.35 && Math.abs(dz) < p.half + 0.35 && Math.abs(c.pos.y - p.pos.y) < 0.5) { load += this.totalMass(c); c.onPlate = p; } }
      const was = p.down; p.load = load; p.down = load >= p.needMass - 1e-3;
      if (p.down !== was) { this.audio?.play(p.down ? 'plateDown' : 'plateUp', { pos: p.pos, gain: 0.9 }); this.ctx.onPlate?.(p, p.down); }
    }
  }

  plate(id) { return this.plates.find((p) => p.id === id); }
  plateDown(id) { const p = this.plates.find((q) => q.id === id); return !!(p && p.down); }

  serialize() { const o = { carts: {}, bags: {} }; for (const c of this.carts) o.carts[c.id] = { s: c.s, bags: c.bags }; for (const b of this.bags) o.bags[b.id] = b.cart ? { cart: b.cart.id } : { p: [b.pos.x, b.pos.y, b.pos.z] }; return o; }

  restore(s) {
    for (const c of this.carts) {
      const d = s?.carts?.[c.id]; c.s = d ? d.s : 0; c.v = 0; c.bags = 0;
      for (const b of this.bags) { if (b.cart === c) { b.cart = null; this.ctx.scene.add(b.prop); } }
      this._place(c);
    }
    for (const b of this.bags) {
      const d = s?.bags?.[b.id];
      b.col.enabled = true;
      if (!d) { b.pos.copy(b.home); b.cart = null; this.ctx.scene.add(b.prop); b.prop.position.copy(b.pos); b.prop.rotation.set(0, 0, 0); }
      else if (d.cart) { const c = this.byId[d.cart]; b.cart = null; b.pos.copy(c.pos); this._tryLoad(b); }
      else { b.pos.fromArray(d.p); b.prop.position.copy(b.pos); }
      b.vel.set(0, 0, 0);
    }
    for (const p of this.plates) p.down = false;
  }

  reset() { this.restore(null); }
}
