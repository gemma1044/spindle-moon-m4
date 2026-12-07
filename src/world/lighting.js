// ：（），
// ；，
import * as THREE from 'three';
import { LAYER } from '../config.js';
import { damp, noise1, clamp } from '../core/util.js';

const ZONE_LIGHT = {
  apron:    { layers: [LAYER.APRON], sun: 1.0, earth: 1.0, hemi: [0x8fa6e0, 0x2a2a3c, 0.24], focus: [-14, 0, 0, 36], view: [0xdfe8ff, 0x3a342e, 0.35, 0xfff4e0, 2.6] },
  airlock:  { layers: [LAYER.AIRLOCK], sun: 0.12, earth: 0.0, hemi: [0xffc890, 0x2a2018, 0.07], focus: [-14, 0, 0, 36], view: [0xffd9a8, 0x30241a, 0.4, 0xffc98a, 1.5] },
  workshop: { layers: [LAYER.WORKSHOP], sun: 0.0, earth: 0.0, hemi: [0xffc38a, 0x2a1e16, 0.13], focus: [-14, 0, 0, 36], view: [0xffd2a0, 0x33261c, 0.45, 0xffc98a, 1.5] },
  tower:    { layers: [LAYER.TOWER], sun: 0.0, earth: 0.0, hemi: [0x9fb6d8, 0x1a181e, 0.09], focus: [61, 6, 0, 26], view: [0xb6c8e8, 0x25222a, 0.35, 0xffc98a, 0.9] },
  theater:  { layers: [LAYER.TOWER, LAYER.SHAFT], sun: 0.0, earth: 0.0, hemi: [0x9fb6d8, 0x1a181e, 0.09], focus: [61, 6, 0, 26], view: [0xb6c8e8, 0x25222a, 0.35, 0xffc98a, 0.9] },
  rim:      { layers: [LAYER.APRON, LAYER.SHAFT], sun: 1.0, earth: 1.0, hemi: [0x8fa6e0, 0x2a2a3c, 0.24], focus: [64, 3, 32, 40], view: [0xdfe8ff, 0x3a342e, 0.35, 0xfff4e0, 2.6] },
};

export class Lighting {
  constructor(ctx) {
    this.ctx = ctx; this.scene = ctx.scene;
    this.entries = []; this.circuits = {}; this.zone = 'apron'; this.breach = 0; this.t = 0;
    this.sunDir = new THREE.Vector3(-0.62, 0.55, 0.42).normalize();
    this.view = { sky: new THREE.Color(0xdfe8ff), ground: new THREE.Color(0x3a342e), hemi: 0.3, key: new THREE.Color(0xfff4e0), keyI: 2 };
    this._focus = new THREE.Vector3(-14, 0, 0); this._focusSize = 36;
  }

  build() {
    const s = this.scene;
    this.hemi = new THREE.HemisphereLight(0x8fa6e0, 0x2a2a3c, 0.2); s.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xfff3e0, 3.4);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0005; this.sun.shadow.normalBias = 0.035;
    s.add(this.sun); s.add(this.sun.target);
    this.earthLight = new THREE.DirectionalLight(0x86a8ff, 0.8);
    this.earthLight.position.set(1, 0.25, -0.2).multiplyScalar(50); s.add(this.earthLight);
    this._applyFocus(true);
    // 
    for (const def of this.ctx.lights) {
      const l = new THREE.PointLight(def.color, 0, def.distance ?? 9, 2);
      l.position.copy(def.pos); l.layers.set(def.layer ?? LAYER.WORKSHOP); l.userData.def = def;
      s.add(l);
      const e = { light: l, def, glass: def.glass || null, level: 1, target: 1, delay: def.delay || 0, circuit: def.circuit || null, base: def.intensity ?? 8, phase: Math.random() * 100, glassBase: def.glass ? def.glass.emissiveIntensity : 0 };
      if (def.circuit) { (this.circuits[def.circuit] ||= { on: def.circuitOn !== false, t: 0, entries: [] }).entries.push(e); if (def.circuitOn === false) { e.level = 0; e.target = 0; } }
      this.entries.push(e);
    }
    this.setZone('apron', true);
  }

  _applyFocus(snap = false) {
    const z = ZONE_LIGHT[this.zone]; const f = z.focus;
    const target = new THREE.Vector3(f[0], f[1], f[2]);
    if (snap) this._focus.copy(target); else this._focus.lerp(target, 0.08);
    this._focusSize = damp(this._focusSize, f[3], 2, 0.016);
    const cam = this.sun.shadow.camera; const h = this._focusSize / 2;
    cam.left = -h; cam.right = h; cam.top = h; cam.bottom = -h; cam.near = 1; cam.far = 140; cam.updateProjectionMatrix();
    this.sun.target.position.copy(this._focus);
    this.sun.position.copy(this._focus).addScaledVector(this.sunDir, 70);
  }

  setZone(zone, snap = false) {
    this.zone = ZONE_LIGHT[zone] ? zone : 'apron';
    const z = ZONE_LIGHT[this.zone];
    const cam = this.ctx.camera;
    for (let i = 1; i <= 6; i++) cam.layers.disable(i);
    for (const l of z.layers) cam.layers.enable(l);
    if (snap) { this.hemi.color.set(z.hemi[0]); this.hemi.groundColor.set(z.hemi[1]); this.hemi.intensity = z.hemi[2]; this._applyFocus(true); }
  }

  // （）speed: ；delay: 
  setCircuit(name, on, speed = 3) { const c = this.circuits[name]; if (!c) return; c.on = !!on; c.speed = speed; if (!on) for (const e of c.entries) e.target = 0; else c.t = 0; }
  circuitOn(name) { const c = this.circuits[name]; return !!(c && c.on); }

  // ：
  setBreach(k) { this.breach = k; }

  update(dt, t) {
    this.t = t;
    const z = ZONE_LIGHT[this.zone];
    let sunT = z.sun; if (this.zone === 'theater') sunT = this.breach;
    this.sun.intensity = damp(this.sun.intensity, 3.4 * sunT, 3, dt);
    this.earthLight.intensity = damp(this.earthLight.intensity, 0.8 * z.earth, 3, dt);
    this.hemi.color.lerp(new THREE.Color(z.hemi[0]), 1 - Math.exp(-3 * dt));
    this.hemi.groundColor.lerp(new THREE.Color(z.hemi[1]), 1 - Math.exp(-3 * dt));
    this.hemi.intensity = damp(this.hemi.intensity, z.hemi[2], 3, dt);
    this._applyFocus();
    // 
    for (const c of Object.values(this.circuits)) {
      if (!c.on) continue; c.t += dt;
      for (const e of c.entries) if (c.t >= e.delay) e.target = 1;
    }
    for (const e of this.entries) {
      e.level = damp(e.level, e.target, e.target > e.level ? (e.circuit && this.circuits[e.circuit]?.speed) || 3 : 6, dt);
      const f = 1 - (e.def.flicker ?? 0.08) * (noise1(t * 6.5 + e.phase, 3) * 1.6 - 0.5);
      const lv = clamp(e.level * f, 0, 1.4);
      e.light.intensity = e.base * lv;
      if (e.glass) e.glass.emissiveIntensity = e.glassBase * lv + 0.02;
    }
    // 
    const v = z.view; const k = 1 - Math.exp(-4 * dt);
    this.view.sky.lerp(new THREE.Color(v[0]), k); this.view.ground.lerp(new THREE.Color(v[1]), k);
    this.view.hemi = damp(this.view.hemi, v[2], 4, dt); this.view.key.lerp(new THREE.Color(v[3]), k); this.view.keyI = damp(this.view.keyI, v[4], 4, dt);
  }
}
