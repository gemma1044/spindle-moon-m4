//  SPINDLE MOON — （：；+X ，+Y ，+Z ）

export const CFG = {
  gravity: 1.62,          // 
  playerHeight: 1.7,
  playerRadius: 0.35,
  eyeHeight: 1.56,
  walkSpeed: 3.2,
  sprintSpeed: 5.2,
  jumpSpeed: 3.0,         // ： 2.8 m 
  airControl: 0.4,
  stepHeight: 0.42,
  magSize: 8,
  tetherLength: 30,
  tetherLengthMax: 50,
  fallFailSpeed: 6.2,     //  → 
  failDropHeight: 9.0,
};

// ：，
export const LAYER = { DEFAULT: 0, APRON: 1, AIRLOCK: 2, WORKSHOP: 3, TOWER: 4, SHAFT: 5, VIEW: 6 };

export const LAYOUT = {
  apron: { x0: -48, x1: 0, z0: -36, z1: 36 },
  lander: { x: -21, z: 5 },
  airlock: { x0: 0, x1: 6, z0: -2.6, z1: 2.6, h: 3.4 },
  workshop: { x0: 6, x1: 30, z0: -11, z1: 11, h: 7.6, mezzY: 4.5, mezzW: 3.2 },
  loft: { x0: 6, x1: 10.6, z0: 6.0, z1: 11, y0: 4.5, y1: 7.2 },
  duct: { x0: 6.6, x1: 8.2, z0: 5.4, z1: 10.4 },
  gate: { x: 30, z0: -1.7, z1: 1.7, h: 3.4 },
  tower: { cx: 41, cz: 0, rIn: 6.5, wall: 0.7, h: 22, catIn: 4.2, rise: 4.5, turns: 4 },
  theater: { cx: 62.5, cz: 0, r: 14, wallH: 7, domeH: 14.5 },
  rim: { x0: 44, x1: 92, z0: 14.6, z1: 62 },
  beacon: { x: 62.5, y: 7.0, z: 46 },
};

// （）
export const ZONES = {
  apron:    { name: 'Landing Apron',  box: [-60, -5, -45,  0, 40, 45], reverb: 'outdoor' },
  airlock:  { name: 'Airlock',        box: [0, -1, -3.2,  6, 4.2, 3.2], reverb: 'airlock' },
  workshop: { name: 'Spindle Workshop', box: [6, -1, -11.5,  30, 8.5, 11.5], reverb: 'workshop' },
  tower:    { name: 'Clocktower',     box: [30, -1, -9.5,  48.5, 30, 9.5], reverb: 'tower' },
  theater:  { name: 'Dome Theater',   box: [48.5, -1, -15,  77, 16, 15], reverb: 'tower' },
  rim:      { name: 'Crater Rim',     box: [40, -5, 14.6,  100, 40, 70], reverb: 'outdoor' },
};

export function zoneAt(x, y, z) {
  // （）
  const a = LAYOUT.airlock;
  if (x >= a.x0 && x <= a.x1 + 0.3 && z >= a.z0 - 0.3 && z <= a.z1 + 0.3 && y <= a.h + 0.5) return 'airlock';
  for (const k of ['apron', 'workshop', 'tower', 'theater', 'rim']) {
    const b = ZONES[k].box;
    if (x >= b[0] && x <= b[3] && y >= b[1] && y <= b[4] && z >= b[2] && z <= b[5]) return k;
  }
  return 'apron';
}
