// The big playable event: THE LANTERN ROLL
//   Trigger: release the brake at the top of the clocktower. A 3 m tin Moon Lantern rolls down the spiral track,
//   climbs the trestle, smashes through the dome and comes to rest on the crater rim.
//   The player stays in control: three track switches are each held aligned by a bell; if the lantern reaches an
//   unaligned switch it simply stops there (never a failure) until the bell is rung.
//   After: open dome, hard sunlight shafts, reverb gone; tow the lantern into the Curtain Beacon with THREAD.
import * as THREE from 'three';
import { LAYOUT } from '../config.js';
import { clamp, damp } from '../core/util.js';
import { LANTERN_PATH, LANTERN_LENGTH, LANTERN_R, SPIRAL_N, SWITCHES, pathAt, pathS } from '../world/track.js';

const _p = new THREE.Vector3(), _t = new THREE.Vector3(), _ax = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

// dome breach point (nearest path sample)
const BREACH_PT = new THREE.Vector3(62.5, 10.6, 12.0);
const BREACH_I = (() => { let b = 0, bd = 1e9; LANTERN_PATH.forEach((p, i) => { const d = p.distanceTo(BREACH_PT); if (d < bd) { bd = d; b = i; } }); return b; })();
const BREACH_S = pathS(BREACH_I);
const END_PT = LANTERN_PATH[LANTERN_PATH.length - 1];
const RIM_Y = 5.4;                                   // crater rim ground height
const SEAT = new THREE.Vector3(LAYOUT.beacon.x, RIM_Y + 0.36 + LANTERN_R, LAYOUT.beacon.z);

export class LanternEvent {
  constructor(ctx) {
    this.ctx = ctx; const tw = ctx.zones.tower;
    this.lantern = tw.anchors.lantern; this.light = tw.anchors.lanternLight; this.col = tw.anchors.lanternCol;
    this.switches = tw.anchors.switches.map((sw, i) => ({ ...sw, s: pathS(sw.pathIndex), bell: ctx.bells.byId['sw' + i], passed: false, aligned: false, stuckT: 0 }));
    this.phase = 'idle'; this.s = 0; this.speed = 0; this.shake = 0; this.hitCool = 0; this.clankT = 0; this.t = 0; this.haul = 0;
    this.rollLoop = null; this.onSeated = null; this.onBreach = null;
    this.col.user = { kind: 'lantern', pos: this.lantern.position, onTether: () => {} };
    this.place(0);
  }

  get progress() {
    if (this.phase === 'rolling' || this.phase === 'stuck') return clamp(this.s / BREACH_S, 0, 1) * 0.85;
    if (this.phase === 'settled' || this.phase === 'hauling') return 0.85 + clamp(this.haul, 0, 1) * 0.15;
    if (this.phase === 'seated') return 1;
    return 0;
  }
  get active() { return this.phase === 'rolling' || this.phase === 'stuck'; }
  get breached() { return this.phase === 'settled' || this.phase === 'hauling' || this.phase === 'seated'; }

  // place the lantern at arc length s
  place(s) {
    this.s = s; pathAt(s, _p, _t);
    this.lantern.position.set(_p.x, _p.y + LANTERN_R, _p.z);
    this.col.moveTo(_p.x, _p.y + LANTERN_R, _p.z);
    this.light.position.copy(this.lantern.position);
  }

  start() {
    if (this.phase !== 'idle') return;
    this.phase = 'rolling'; this.speed = 0.6; this.ctx.state.setPersistent('eventStarted', true);
    const a = this.ctx.audio; a?.play('lever', { pos: this.lantern.position, gain: 1 }); a?.play('boom', { pos: this.lantern.position, gain: 0.45 });
    a?.setMusic('event');
    this.ctx.fx.burst(this.lantern.position, 26, 0xe9e2d0, UP, 3.2, 1.6, 0.07, 0.5);
  }

  // restore from a checkpoint
  reset() {
    const st = this.ctx.state;
    if (this.rollLoop) { this.rollLoop.stop(); this.rollLoop = null; }
    this.shake = 0; this.speed = 0; this.hitCool = 0;
    for (const sw of this.switches) { sw.passed = false; sw.aligned = false; }
    if (st.get('seated')) { this.phase = 'seated'; this.haul = 1; this._seat(true); }
    else if (st.get('breached')) { this.phase = 'settled'; this.haul = 0; this._toRim(); }
    else if (st.get('eventStarted')) { this.phase = 'rolling'; this.speed = 1.2; this.place(0.2); }
    else { this.phase = 'idle'; this.place(0); this._glow(0.15); }
  }

  _glow(k) { this.lantern.userData.setGlow(k); this.light.intensity = 26 * k; }
  _toRim() {
    this.lantern.position.set(END_PT.x, END_PT.y + LANTERN_R, END_PT.z); this.col.moveTo(END_PT.x, END_PT.y + LANTERN_R, END_PT.z); this.light.position.copy(this.lantern.position);
    this.haul = 0; this._glow(0.85);
    const z = this.ctx.zones.theater; z.setBreach(1); this.ctx.lighting.setBreach(1);
  }
  _seat(silent) {
    this.lantern.position.copy(SEAT); this.col.moveTo(SEAT.x, SEAT.y, SEAT.z); this.light.position.copy(SEAT);
    this._glow(1.4);
    if (!silent) { this.ctx.audio?.play('latch', { pos: SEAT, gain: 1 }); this.ctx.audio?.play('bell', { pos: SEAT, gain: 1, freq: 392, dur: 7 }); }
  }

  update(dt, t) {
    this.t = t; const ctx = this.ctx; const a = ctx.audio; const player = ctx.player;
    this.shake = damp(this.shake, 0, 2.2, dt);
    if (this.hitCool > 0) this.hitCool -= dt;

    // ---- switches: bell ringing -> aligned
    for (const sw of this.switches) {
      const ring = sw.bell ? sw.bell.amp : 0; const ok = ring > 0.1;
      if (ok !== sw.aligned) { sw.aligned = ok; if (ok && this.active) a?.play('latch', { pos: sw.pos, gain: 0.8 }); }
      sw.prop.rotation.x = damp(sw.prop.rotation.x, ok ? -0.4 : 0.55, 8, dt);
    }

    if (this.phase === 'rolling' || this.phase === 'stuck') this._roll(dt, t);
    else if (this.phase === 'settled' || this.phase === 'hauling') this._haul(dt, t);

    // ---- hits the player: knock-back (may throw you off the catwalk -> fail recovery)
    if (this.active && this.hitCool <= 0) {
      _c.copy(player.pos); _c.y += 0.9; _d.subVectors(_c, this.lantern.position);
      const dist = _d.length();
      if (dist < LANTERN_R + 0.55) {
        _d.y = 0; if (_d.lengthSq() < 1e-4) _d.set(1, 0, 0); _d.normalize();
        player.addImpulse(new THREE.Vector3(_d.x * 6.5, 3.2, _d.z * 6.5));
        this.hitCool = 0.8; this.shake = 1; a?.play('lanternHit', { pos: this.lantern.position, gain: 1 }); ctx.hud.flash('hit');
        ctx.mission?.hint('Clipped by the Moon Lantern — hook a hanging ring with THREAD to steady yourself.', 4);
      }
    }
    // ---- as it passes: glow-bladders are shoved aside by the draft
    if (this.active && ctx.bladders) {
      for (const b of ctx.bladders.list) {
        const d = b.pos.distanceTo(this.lantern.position);
        if (d < 3.2 && !b.vent) { _d.subVectors(b.pos, this.lantern.position).normalize(); _d.y = 0.5; ctx.bladders.pull(b, _d.normalize(), dt * 3); }
      }
    }
  }

  _roll(dt, t) {
    const ctx = this.ctx; const a = ctx.audio; const p = this.lantern.position;
    // target speed: steady on the spiral, constant after the arch
    const target = this.s < pathS(SPIRAL_N) ? 3.3 : 4.2;
    let blocked = null;
    for (const sw of this.switches) {
      if (sw.passed) continue;
      if (this.s >= sw.s - 0.05) {
        if (sw.aligned) { sw.passed = true; a?.play('latch', { pos: sw.pos, gain: 0.9 }); this._passFx(sw); }
        else { blocked = sw; break; }
      }
    }
    if (blocked) {
      if (this.phase !== 'stuck') { this.phase = 'stuck'; this.speed = 0; a?.play('lanternHit', { pos: p, gain: 1 }); this.shake = 0.6; ctx.mission?.hint(`The Moon Lantern is stuck at Switch ${blocked.name} — ring the bell beside it.`, 6); }
      blocked.stuckT += dt;
      if (blocked.stuckT > 1.2) { blocked.stuckT = 0; a?.play('lanternHit', { pos: p, gain: 0.4, pitch: 0.8 }); }
    } else {
      if (this.phase === 'stuck') { this.phase = 'rolling'; this.speed = 0.8; a?.play('gateMove', { pos: p, gain: 0.8 }); }
      this.speed = damp(this.speed, target, 1.1, dt);
      const s0 = this.s; const s1 = Math.min(LANTERN_LENGTH, s0 + this.speed * dt);
      // the dome is breached
      if (s0 < BREACH_S && s1 >= BREACH_S) this._breach();
      this.place(s1);
      // rolling: rotate about (up x tangent)
      pathAt(s1, _p, _t); _ax.crossVectors(UP, _t); if (_ax.lengthSq() > 1e-6) this.lantern.userData.body.rotateOnWorldAxis(_ax.normalize(), (s1 - s0) / LANTERN_R);
      // clanks along the way (spatialised) and debris
      this.clankT -= dt * (0.6 + this.speed * 0.35);
      if (this.clankT <= 0) {
        this.clankT = 0.55; a?.play('lanternHit', { pos: p, gain: 0.35 + this.speed * 0.08, pitch: 0.9 + Math.random() * 0.25 });
        ctx.fx.burst(_p, 3, 0xe9e2d0, UP, 1.4, 0.9, 0.04, 0.4);
        if (this.s < pathS(SPIRAL_N)) this.shake = Math.max(this.shake, clamp(0.5 - p.distanceTo(ctx.player.pos) / 30, 0, 0.35));
      }
      if (s1 >= LANTERN_LENGTH - 0.01) this._land();
    }
    // rolling loop: gain follows speed and distance
    if (a) {
      if (!this.rollLoop) this.rollLoop = a.loop('roll', { gain: 0 });
      const d = p.distanceTo(ctx.player.pos); const g = this.phase === 'stuck' ? 0.05 : clamp(1.1 - d / 34, 0.08, 1) * (0.35 + this.speed * 0.14);
      this.rollLoop.setGain(g); this.rollLoop.setPitch(0.6 + this.speed * 0.3); this.rollLoop.setParam('wobble', 0.12 + this.speed * 0.05);
    }
    this._glow(0.45 + 0.4 * clamp(this.speed / 4, 0, 1));
  }

  _passFx(sw) { this.ctx.fx.burst(sw.pos, 12, 0xffe08a, UP, 2.4, 0.6, 0.04, 2); this.ctx.hud.flash('checkpoint'); }

  // breach the dome: space, light and sound all change at once
  _breach() {
    const ctx = this.ctx; const a = ctx.audio; const th = ctx.zones.theater; const p = BREACH_PT;
    ctx.state.setPersistent('breached', true);
    th.setBreach(1); ctx.lighting.setBreach(1);
    ctx.lighting.setCircuit('theaterA', false);          // the shock puts half the wall lamps out
    a?.play('boom', { pos: p, gain: 1.3 }); a?.play('lanternHit', { pos: p, gain: 1.2, pitch: 0.6 }); a?.setReverb('vacuum');
    ctx.fx.burst(p, 60, 0xf3e3a8, new THREE.Vector3(0, 1, 0.4).normalize(), 6.5, 2.4, 0.09, 0.5);
    ctx.fx.burst(p, 40, 0x9fb4c4, new THREE.Vector3(0, 0.6, 1).normalize(), 5, 2.0, 0.07, 0.5);
    this.shake = 1.4; ctx.hud.flash('checkpoint');
    this.onBreach?.();
  }

  _land() {
    this.phase = 'settled'; this.speed = 0; this.haul = 0;
    if (this.rollLoop) { this.rollLoop.stop(); this.rollLoop = null; }
    this._toRim(); this.shake = 0.8;
    this.ctx.audio?.play('thud', { pos: this.lantern.position, gain: 1 }); this.ctx.audio?.setMusic('tower');
    this.ctx.mission?.onEvent?.('landed');
  }

  // closing beat: tow the lantern into the beacon cradle with THREAD
  _haul(dt, t) {
    const ctx = this.ctx; const te = ctx.tether; const p = this.lantern.position;
    const reeling = te && te.active && te.kind === 'lantern' && te.reeling;
    this.phase = reeling ? 'hauling' : 'settled';
    if (reeling) {
      const dz = ctx.player.pos.z - p.z; const dir = Math.abs(dz) < 0.6 ? 1 : Math.sign(dz);
      const step = 3.4 * dt; p.z = clamp(p.z + dir * step, END_PT.z, SEAT.z); p.x = damp(p.x, SEAT.x, 4, dt);
      p.y = damp(p.y, RIM_Y + LANTERN_R + (p.z > 43.5 ? (SEAT.y - RIM_Y - LANTERN_R) * clamp((p.z - 43.5) / 2.2, 0, 1) : 0), 6, dt);
      this.col.moveTo(p.x, p.y, p.z); this.light.position.copy(p);
      this.lantern.userData.body.rotateOnWorldAxis(_ax.set(1, 0, 0), dir * step / LANTERN_R);
      this.clankT -= dt; if (this.clankT <= 0) { this.clankT = 0.6; ctx.audio?.play('lanternHit', { pos: p, gain: 0.5, pitch: 1.1 }); }
      this.haul = clamp((p.z - END_PT.z) / (SEAT.z - END_PT.z), 0, 1);
      this._glow(0.85 + this.haul * 0.4);
      if (p.z >= SEAT.z - 0.05) {
        this.phase = 'seated'; ctx.state.setPersistent('seated', true); this.haul = 1; this._seat(false);
        te.release(true); this.onSeated?.();
      }
    }
  }
}
