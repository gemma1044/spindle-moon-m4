// ：/ ( Y ) + （2.5D ）
// ：
import * as THREE from 'three';

const _v = new THREE.Vector3();

export class Collider {
  constructor(type) {
    this.type = type;            // 'box' | 'ramp' | 'cyl'
    this.cx = 0; this.cy = 0; this.cz = 0;
    this.hx = 0; this.hy = 0; this.hz = 0;
    this.c = 1; this.s = 0;     // cos/sin(rotY)
    this.yLow = 0; this.yHigh = 0; // ramp  x=-hx / +hx 
    this.r = 0;                 // cyl
    this.minY = 0; this.maxY = 0;
    this.tag = ''; this.material = 'tin';
    this.enabled = true; this.solid = true; this.ray = true;
    this.user = null;           // （…）
  }
  // （ Y  rotY， three.js  rotation.y ）
  lx(x, z) { return (x - this.cx) * this.c - (z - this.cz) * this.s; }
  lz(x, z) { return (x - this.cx) * this.s + (z - this.cz) * this.c; }
  // （ x ，）
  topAt(lx) {
    if (this.type === 'cyl') return this.cy + this.hy;
    if (this.type === 'ramp') { const t = Math.min(1, Math.max(0, (lx + this.hx) / (2 * this.hx))); return this.yLow + (this.yHigh - this.yLow) * t; }
    return this.cy + this.hy;
  }
  refresh() {
    if (this.type === 'cyl') { this.minY = this.cy - this.hy; this.maxY = this.cy + this.hy; return; }
    this.minY = this.cy - this.hy;
    this.maxY = this.type === 'ramp' ? Math.max(this.yLow, this.yHigh) : this.cy + this.hy;
  }
  moveTo(x, y, z) {
    const dy = y - this.cy;
    this.cx = x; this.cy = y; this.cz = z;
    if (this.type === 'ramp') { this.yLow += dy; this.yHigh += dy; }
    this.refresh();
  }
}

export class World {
  constructor() { this.colliders = []; this._hit = { hit: false, point: new THREE.Vector3(), normal: new THREE.Vector3(), collider: null, dist: 0 }; }

  _add(c, center, opts = {}) {
    c.cx = center.x; c.cy = center.y; c.cz = center.z;
    const a = opts.rotY || 0; c.c = Math.cos(a); c.s = Math.sin(a);
    c.tag = opts.tag || ''; c.material = opts.material || 'tin';
    if (opts.solid === false) c.solid = false;
    if (opts.ray === false) c.ray = false;
    c.user = opts.user || null;
    c.refresh(); this.colliders.push(c); return c;
  }
  addBox(center, half, opts = {}) {
    const c = new Collider('box'); c.hx = half.x; c.hy = half.y; c.hz = half.z; return this._add(c, center, opts);
  }
  // ： -x  yLow  +x  yHigh； center.y - half.y
  addRamp(center, half, opts = {}) {
    const c = new Collider('ramp'); c.hx = half.x; c.hy = half.y; c.hz = half.z;
    c.yLow = opts.yLow ?? center.y + half.y; c.yHigh = opts.yHigh ?? center.y - half.y;
    return this._add(c, center, opts);
  }
  addCylinder(center, radius, halfH, opts = {}) {
    const c = new Collider('cyl'); c.r = radius; c.hy = halfH; return this._add(c, center, opts);
  }
  remove(c) { const i = this.colliders.indexOf(c); if (i >= 0) this.colliders.splice(i, 1); }
  setEnabled(c, on) { c.enabled = !!on; }
  clear() { this.colliders.length = 0; }

  // （ feetY + step）
  groundBelow(x, z, feetY, step, margin = 0.18) {
    let best = -Infinity, bc = null;
    const cols = this.colliders;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i]; if (!c.enabled || !c.solid) continue;
      if (c.type === 'cyl') {
        const dx = x - c.cx, dz = z - c.cz; const rr = c.r + margin;
        if (dx * dx + dz * dz > rr * rr) continue;
        const top = c.cy + c.hy;
        if (top <= feetY + step && top > best) { best = top; bc = c; }
        continue;
      }
      const lx = c.lx(x, z), lz = c.lz(x, z);
      if (Math.abs(lx) > c.hx + margin || Math.abs(lz) > c.hz + margin) continue;
      const top = c.topAt(lx);
      if (top <= feetY + step && top > best) { best = top; bc = c; }
    }
    this._groundCol = bc;
    return best;
  }

  // （）
  _resolveHorizontal(pos, vel, radius, stepUp, height) {
    let hit = false;
    const cols = this.colliders;
    for (let iter = 0; iter < 3; iter++) {
      let moved = false;
      for (let i = 0; i < cols.length; i++) {
        const c = cols[i]; if (!c.enabled || !c.solid) continue;
        if (c.minY >= pos.y + height) continue;
        let nx = 0, nz = 0, pen = 0;
        if (c.type === 'cyl') {
          const top = c.cy + c.hy; if (top <= pos.y + stepUp) continue;
          const dx = pos.x - c.cx, dz = pos.z - c.cz; const d = Math.hypot(dx, dz); const rr = c.r + radius;
          if (d >= rr) continue;
          if (d < 1e-5) { nx = 1; nz = 0; } else { nx = dx / d; nz = dz / d; }
          pen = rr - d;
        } else {
          const lx = c.lx(pos.x, pos.z), lz = c.lz(pos.x, pos.z);
          if (c.topAt(lx) <= pos.y + stepUp) continue;
          const qx = Math.max(-c.hx, Math.min(c.hx, lx)), qz = Math.max(-c.hz, Math.min(c.hz, lz));
          let dx = lx - qx, dz = lz - qz; const d = Math.hypot(dx, dz);
          if (d >= radius) continue;
          let lnx, lnz;
          if (d > 1e-6) { lnx = dx / d; lnz = dz / d; pen = radius - d; }
          else {
            // ：
            const px = c.hx - Math.abs(lx), pz = c.hz - Math.abs(lz);
            if (px < pz) { lnx = Math.sign(lx) || 1; lnz = 0; pen = px + radius; }
            else { lnx = 0; lnz = Math.sign(lz) || 1; pen = pz + radius; }
          }
          //  → 
          nx = lnx * c.c + lnz * c.s; nz = -lnx * c.s + lnz * c.c;
        }
        pos.x += nx * pen; pos.z += nz * pen;
        const vn = vel.x * nx + vel.z * nz;
        if (vn < 0) { vel.x -= nx * vn; vel.z -= nz * vn; }
        moved = true; hit = true;
      }
      if (!moved) break;
    }
    return hit;
  }

  // pos ， pos/vel
  moveCapsule(pos, vel, radius, height, dt, wasGrounded = false) {
    const res = this._res || (this._res = { pos, grounded: false, hitCeil: false, hitWall: false, groundMaterial: 'tin', ground: null });
    const dist = Math.hypot(vel.x, vel.y, vel.z) * dt;
    const steps = Math.min(8, Math.max(1, Math.ceil(dist / (radius * 0.6))));
    const h = dt / steps;
    res.grounded = false; res.hitCeil = false; res.hitWall = false; res.ground = null;
    for (let s = 0; s < steps; s++) {
      pos.x += vel.x * h; pos.z += vel.z * h;
      const stepUp = wasGrounded || res.grounded ? 0.42 : 0.12;
      if (this._resolveHorizontal(pos, vel, radius, stepUp, height)) res.hitWall = true;
      const prevY = pos.y;
      pos.y += vel.y * h;
      // 
      if (vel.y > 0) {
        const cols = this.colliders; let low = Infinity;
        for (let i = 0; i < cols.length; i++) {
          const c = cols[i]; if (!c.enabled || !c.solid) continue;
          if (c.minY < prevY + height - 0.05 || c.minY > pos.y + height) continue;
          if (c.type === 'cyl') { const dx = pos.x - c.cx, dz = pos.z - c.cz; if (dx * dx + dz * dz > (c.r + radius * 0.5) ** 2) continue; }
          else { const lx = c.lx(pos.x, pos.z), lz = c.lz(pos.x, pos.z); if (Math.abs(lx) > c.hx + radius * 0.5 || Math.abs(lz) > c.hz + radius * 0.5) continue; }
          if (c.minY < low) low = c.minY;
        }
        if (low < Infinity) { pos.y = low - height; vel.y = 0; res.hitCeil = true; }
      }
      // 
      const g = this.groundBelow(pos.x, pos.z, pos.y, wasGrounded || res.grounded ? 0.42 : 0.12);
      const snap = (wasGrounded || res.grounded) && vel.y <= 0 ? 0.32 : 0;
      if (vel.y <= 0 && g > -Infinity && pos.y <= g + snap) {
        pos.y = g; vel.y = 0; res.grounded = true; res.ground = this._groundCol;
      } else if (vel.y <= 0 && g > -Infinity && pos.y - g < 0.02) {
        pos.y = g; vel.y = 0; res.grounded = true; res.ground = this._groundCol;
      }
    }
    res.groundMaterial = res.ground ? res.ground.material : 'tin';
    return res;
  }

  // （）dir 
  raycast(origin, dir, maxDist = 100, filter = null) {
    let bestT = maxDist, bestC = null, bnx = 0, bny = 1, bnz = 0;
    const cols = this.colliders;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i]; if (!c.enabled || !c.ray) continue;
      if (filter && !filter(c)) continue;
      if (c.type === 'cyl') {
        //  + 
        const ox = origin.x - c.cx, oz = origin.z - c.cz, oy = origin.y - c.cy;
        const a = dir.x * dir.x + dir.z * dir.z;
        let t = -1, nx = 0, ny = 0, nz = 0;
        if (a > 1e-9) {
          const b = ox * dir.x + oz * dir.z, cc = ox * ox + oz * oz - c.r * c.r;
          const disc = b * b - a * cc;
          if (disc >= 0) {
            const tt = (-b - Math.sqrt(disc)) / a;
            if (tt >= 0) { const y = oy + dir.y * tt; if (y >= -c.hy && y <= c.hy) { t = tt; nx = (ox + dir.x * tt) / c.r; nz = (oz + dir.z * tt) / c.r; } }
          }
        }
        if (t < 0 && Math.abs(dir.y) > 1e-9) {
          const capY = dir.y < 0 ? c.hy : -c.hy;
          const tt = (capY - oy) / dir.y;
          if (tt >= 0) { const px = ox + dir.x * tt, pz = oz + dir.z * tt; if (px * px + pz * pz <= c.r * c.r) { t = tt; nx = 0; ny = dir.y < 0 ? 1 : -1; nz = 0; } }
        }
        if (t >= 0 && t < bestT) { bestT = t; bestC = c; bnx = nx; bny = ny; bnz = nz; }
        continue;
      }
      //  / ：
      const ox = origin.x - c.cx, oy = origin.y - c.cy, oz = origin.z - c.cz;
      const lox = ox * c.c - oz * c.s, loz = ox * c.s + oz * c.c;
      const ldx = dir.x * c.c - dir.z * c.s, ldz = dir.x * c.s + dir.z * c.c;
      let tmin = 0, tmax = bestT, axis = -1, sign = 0, ok = true;
      // X
      if (Math.abs(ldx) < 1e-9) { if (Math.abs(lox) > c.hx) ok = false; }
      else { let t1 = (-c.hx - lox) / ldx, t2 = (c.hx - lox) / ldx, sg = -1; if (t1 > t2) { const q = t1; t1 = t2; t2 = q; sg = 1; } if (t1 > tmin) { tmin = t1; axis = 0; sign = sg; } if (t2 < tmax) tmax = t2; if (tmin > tmax) ok = false; }
      if (!ok) continue;
      // Y
      if (Math.abs(dir.y) < 1e-9) { if (Math.abs(oy) > c.hy) ok = false; }
      else { let t1 = (-c.hy - oy) / dir.y, t2 = (c.hy - oy) / dir.y, sg = -1; if (t1 > t2) { const q = t1; t1 = t2; t2 = q; sg = 1; } if (t1 > tmin) { tmin = t1; axis = 1; sign = sg; } if (t2 < tmax) tmax = t2; if (tmin > tmax) ok = false; }
      if (!ok) continue;
      // Z
      if (Math.abs(ldz) < 1e-9) { if (Math.abs(loz) > c.hz) ok = false; }
      else { let t1 = (-c.hz - loz) / ldz, t2 = (c.hz - loz) / ldz, sg = -1; if (t1 > t2) { const q = t1; t1 = t2; t2 = q; sg = 1; } if (t1 > tmin) { tmin = t1; axis = 2; sign = sg; } if (t2 < tmax) tmax = t2; if (tmin > tmax) ok = false; }
      if (!ok) continue;
      let t = tmin; let nx = 0, ny = 0, nz = 0;
      if (axis === 0) nx = sign; else if (axis === 1) ny = sign; else if (axis === 2) nz = sign; else ny = 1;
      if (c.type === 'ramp') {
        const yTop = c.yLow - c.cy; // 
        const slope = (c.yHigh - c.yLow) / (2 * c.hx);
        const above = (tt) => (oy + dir.y * tt) - (yTop + slope * (lox + ldx * tt));
        if (above(t) > 1e-4) {
          // ：
          const den = dir.y - slope * ldx;
          if (Math.abs(den) < 1e-9) continue;
          const tt = (yTop + slope * lox - oy) / den;
          if (tt < tmin || tt > tmax) continue;
          const px = lox + ldx * tt, pz = loz + ldz * tt;
          if (Math.abs(px) > c.hx + 1e-3 || Math.abs(pz) > c.hz + 1e-3) continue;
          t = tt; const inv = 1 / Math.hypot(slope, 1); nx = -slope * inv; ny = inv; nz = 0;
        }
      }
      if (t < bestT) { bestT = t; bestC = c; bnx = nx; bny = ny; bnz = nz; }
    }
    if (!bestC) return null;
    const h = this._hit;
    h.hit = true; h.dist = bestT; h.collider = bestC;
    h.point.copy(origin).addScaledVector(dir, bestT);
    if (bestC.type !== 'cyl') { h.normal.set(bnx * bestC.c + bnz * bestC.s, bny, -bnx * bestC.s + bnz * bestC.c); }
    else h.normal.set(bnx, bny, bnz);
    if (h.normal.lengthSq() < 0.5) h.normal.set(0, 1, 0);
    return h;
  }

  // （）
  overlapSphere(center, radius, filter = null, out = []) {
    out.length = 0;
    for (const c of this.colliders) {
      if (!c.enabled || !filter || !filter(c)) continue;
      if (c.type === 'cyl') {
        const dx = center.x - c.cx, dz = center.z - c.cz, dy = Math.max(0, Math.abs(center.y - c.cy) - c.hy);
        if (dx * dx + dz * dz + dy * dy <= (radius + c.r) ** 2) out.push(c);
        continue;
      }
      const lx = c.lx(center.x, center.z), lz = c.lz(center.x, center.z);
      const dx = Math.max(0, Math.abs(lx) - c.hx), dz = Math.max(0, Math.abs(lz) - c.hz), dy = Math.max(0, Math.abs(center.y - c.cy) - c.hy);
      if (dx * dx + dy * dy + dz * dz <= radius * radius) out.push(c);
    }
    return out;
  }
}

export { _v };
