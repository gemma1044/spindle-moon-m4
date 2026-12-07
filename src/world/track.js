// ：（； =  + 1.5）
// ： 2.25 （ 2.7）→  →  →  → 
import * as THREE from 'three';
import { LAYOUT } from '../config.js';

export const LANTERN_R = 1.5;
export const SPIRAL_N = 72;          // spiral sample count
export const SPIRAL_TURNS = 2.25;

function build() {
  const T = LAYOUT.tower; const pts = [];
  const th0 = Math.PI, th1 = Math.PI + SPIRAL_TURNS * Math.PI * 2;
  for (let i = 0; i <= SPIRAL_N; i++) {
    const t = i / SPIRAL_N; const th = th0 + (th1 - th0) * t;
    pts.push(new THREE.Vector3(T.cx + 2.7 * Math.cos(th), 18 - 17.75 * t, T.cz + 2.7 * Math.sin(th)));
  }
  // （S ，）
  for (const [x, z] of [[43.0, -2.7], [44.6, -1.9], [46.2, -0.8], [47.6, 0], [48.8, 0]]) pts.push(new THREE.Vector3(x, 0.12, z));
  // ： →  → 
  for (const [x, y, z] of [[50.0, 0.25, 0.1], [51.6, 0.9, 1.2], [53.4, 2.2, 3.2], [55.2, 4.0, 5.4], [57.2, 6.0, 7.4], [59.2, 8.0, 9.0], [61.0, 9.6, 10.4], [62.5, 10.6, 12.0], [62.5, 10.4, 14.6], [62.5, 9.0, 17.0], [62.5, 7.2, 19.0], [62.5, 5.5, 21.0]]) pts.push(new THREE.Vector3(x, y, z));
  return pts;
}

export const LANTERN_PATH = build();

// ：
const CUM = (() => { const c = [0]; for (let i = 1; i < LANTERN_PATH.length; i++) c.push(c[i - 1] + LANTERN_PATH[i].distanceTo(LANTERN_PATH[i - 1])); return c; })();
export const LANTERN_LENGTH = CUM[CUM.length - 1];

const _a = new THREE.Vector3(), _b = new THREE.Vector3();
//  s ；tangent（）
export function pathAt(s, out = new THREE.Vector3(), tangent = null) {
  s = Math.max(0, Math.min(LANTERN_LENGTH, s));
  let i = 1; while (i < CUM.length - 1 && CUM[i] < s) i++;
  const seg = CUM[i] - CUM[i - 1]; const t = seg > 1e-6 ? (s - CUM[i - 1]) / seg : 0;
  _a.copy(LANTERN_PATH[i - 1]); _b.copy(LANTERN_PATH[i]);
  out.lerpVectors(_a, _b, t);
  if (tangent) tangent.subVectors(_b, _a).normalize();
  return out;
}
//  → 
export function pathS(i) { return CUM[Math.max(0, Math.min(CUM.length - 1, i))]; }

// （）
export const SWITCHES = [
  { t: 0.2, name: 'I', color: 0x9c3b34 },
  { t: 0.45, name: 'II', color: 0xc59a3a },
  { t: 0.7, name: 'III', color: 0x3f7a78 },
];
