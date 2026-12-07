// ： + （）
import * as THREE from 'three';
import { roundedBox, C } from './kit.js';

const UP = new THREE.Vector3(0, 1, 0);

// pts: Vector3[]（）o: { gauge, every, sleepers }
export function rails(b, mats, pts, o = {}) {
  const gauge = o.gauge ?? 0.42; const every = o.every ?? 0.7;
  const d = new THREE.Vector3(), side = new THREE.Vector3(), p = new THREE.Vector3();
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], c = pts[i + 1];
    d.subVectors(c, a); const len = d.length(); if (len < 1e-4) continue; d.normalize();
    side.crossVectors(d, UP); if (side.lengthSq() < 1e-6) side.set(1, 0, 0); side.normalize();
    for (const s of [-1, 1]) {
      const ox = side.x * gauge * s, oz = side.z * gauge * s;
      b.rod(mats.tin, [a.x + ox, a.y + 0.07, a.z + oz], [c.x + ox, c.y + 0.07, c.z + oz], 0.036, { seg: 6, color: 0xe8ebee });
    }
    if (o.sleepers === false) continue;
    const n = Math.max(1, Math.round(len / every));
    const ry = Math.atan2(side.x, side.z); const pitch = -Math.asin(d.y);
    for (let k = 0; k < n; k++) {
      p.lerpVectors(a, c, (k + 0.5) / n);
      b.add(roundedBox(0.13, 0.05, gauge * 2 + 0.34, 0.01, 1), mats.wood, { pos: [p.x, p.y + 0.01, p.z], rot: [0, ry, 0], color: C.woodDark });
      // 
      for (const s of [-1, 1]) b.add(new THREE.SphereGeometry(0.016, 5, 3, 0, Math.PI * 2, 0, Math.PI / 2), mats.tin, { pos: [p.x + side.x * gauge * s, p.y + 0.1, p.z + side.z * gauge * s], color: 0xf2f4f6 });
    }
    void pitch;
  }
}
