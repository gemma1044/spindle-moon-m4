// ：
import * as THREE from 'three';

export function place(ctx, prop, x, y, z, ry = 0, o = {}) {
  prop.position.set(x, y, z); prop.rotation.y = ry;
  (o.parent || ctx.group).add(prop);
  const cs = Math.cos(ry), sn = Math.sin(ry);
  if (prop.userData.cols && o.collide !== false) {
    for (const c of prop.userData.cols) {
      const [lx, ly, lz] = c.c;
      ctx.world.addBox(new THREE.Vector3(x + lx * cs + lz * sn, y + ly, z - lx * sn + lz * cs), new THREE.Vector3(c.h[0], c.h[1], c.h[2]), { rotY: ry, material: c.material || 'tin', tag: c.tag, solid: c.solid, ray: c.ray });
    }
  }
  if (prop.userData.lights) {
    for (const l of prop.userData.lights) {
      const [lx, ly, lz] = l.pos;
      ctx.lights.push({ ...l, pos: new THREE.Vector3(x + lx * cs + lz * sn, y + ly, z - lx * sn + lz * cs) });
    }
  }
  return prop;
}

// ：
export function solid(ctx, x0, y0, z0, x1, y1, z1, material = 'tin', o = {}) {
  return ctx.world.addBox(new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), new THREE.Vector3(Math.abs(x1 - x0) / 2, Math.abs(y1 - y0) / 2, Math.abs(z1 - z0) / 2), { material, ...o });
}

// ： Y  + （）
export function at(x, y, z, ry = 0) { return new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z); }
