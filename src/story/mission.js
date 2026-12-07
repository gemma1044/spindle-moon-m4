// Mission state machine + the workshop GATE causal puzzle + checkpoints.
// The gate is driven by a pneumatic winch and needs all three at once:
//   plate pressed (mass) -> bell shutter lifts; bell ringing (time resource) -> winds the winch;
//   vent plugged (holding resource) -> progress does not drain back.
import * as THREE from 'three';
import { CFG, zoneAt } from '../config.js';

export const CHECKPOINTS = {
  apron:    { pos: [-27, 0, 1.5], yaw: -Math.PI / 2, name: 'Landing Apron' },
  airlock:  { pos: [1.6, 0, 0], yaw: -Math.PI / 2, name: 'Airlock' },
  workshop: { pos: [8.0, 0, 0], yaw: -Math.PI / 2, name: 'Spinning Workshop' },
  loft:     { pos: [9.0, 4.5, 9.0], yaw: -Math.PI / 2, name: 'Prop Loft' },
  gate:     { pos: [31.6, 0, 0], yaw: -Math.PI / 2, name: 'Past the Gate' },
  tower:    { pos: [36.6, 0, 0], yaw: -Math.PI / 2, name: 'Foot of the Clocktower' },
  towerTop: { pos: [36.3, 18, 0.8], yaw: -Math.PI / 2, name: 'Top of the Clocktower' },
  event:    { pos: [36.3, 18, 0.8], yaw: -Math.PI / 2, name: 'The Lantern Roll' },
  rim:      { pos: [62.5, 5.9, 24.5], yaw: Math.PI, name: 'Crater Rim' },
};
const ORDER = ['apron', 'airlock', 'workshop', 'loft', 'gate', 'tower', 'towerTop', 'event', 'rim'];

export class Mission {
  constructor(ctx) {
    this.ctx = ctx; this.zones = ctx.zones; this.phase = 'apron'; this.act = 1; this.objective = ''; this.sub = '';
    this.gate = { charge: 0, open: false, plate: false, shutter: false, ringing: 0, plugged: false };
    this.hintT = 0; this.hintText = null; this.seen = new Set(); this.t = 0; this.loftSeen = false; this.brakeUnlocked = false; this.brakeReleased = false;
    this._cp = 'apron'; this.rimSeen = false;
  }

  reset() {
    this.phase = 'apron'; this.act = 1; this.gate = { charge: 0, open: false, plate: false, shutter: false, ringing: 0, plugged: false };
    this.hintT = 0; this.hintText = null; this.seen.clear(); this.loftSeen = false; this.brakeUnlocked = false; this.brakeReleased = false; this._cp = 'apron'; this.rimSeen = false;
  }

  hint(text, sec = 6) { this.hintText = text; this.hintT = sec; }
  once(key, text, sec) { if (this.seen.has(key)) return false; this.seen.add(key); this.hint(text, sec); return true; }
  set(act, objective, sub) { this.act = act; this.objective = objective; this.sub = sub || ''; }

  // notification: a bell was struck
  onBell(id) {
    if (id === 'apron') { this.ctx.state.set('apronBell', true); }
    if (id === 'brakeLock' && !this.brakeUnlocked) { this.brakeUnlocked = true; this.ctx.state.setPersistent('brakeUnlocked', true); this.ctx.audio?.play('unlock', { pos: this.zones.tower.anchors.brake.pos, gain: 1 }); this.hint('The brake lock lets go.', 4); }
  }

  checkpoint(name) {
    if (ORDER.indexOf(name) < ORDER.indexOf(this._cp)) return;
    this._cp = name; this.ctx.saveCheckpoint(name);
  }

  update(dt, t, player) {
    this.t = t; const z = this.ctx; const p = player.pos; const zone = zoneAt(p.x, p.y, p.z);
    const apron = this.zones.apron, ws = this.zones.workshop, tw = this.zones.tower;
    if (this.hintT > 0) { this.hintT -= dt; if (this.hintT <= 0) this.hintText = null; }

    // ------------------------------------------------ Zone A: apron / airlock
    const apronBell = z.state.get('apronBell');
    if (zone === 'apron') {
      if (!apronBell) {
        this.set(1, 'Ring brass bell No.1 by the door', 'Left click to fire · aim at the bell on its wooden stand');
        if (p.x > -9) this.once('bellHint', 'Put the reticle on the bell and press the left mouse button.', 7);
      } else {
        this.set(1, 'Enter the airlock', 'Push through the rubber curtain');
        apron.setDoor('outer', p.x > -1.2);
      }
      if (p.x < -4 && p.z < -2.5) this.once('jump', 'SPACE: low-gravity jump. A foil star waits on top of the crates.', 7);
      if (p.x > -20 && p.x < -12) this.once('sprint', 'Hold SHIFT to run.', 5);
      if (p.x > -8 && p.z > 0) this.once('look', 'Mouse to look · right click to aim · Q switches NEEDLE / THREAD', 8);
    }
    if (zone === 'airlock') {
      apron.setDoor('outer', p.x < 0.9);
      if (!this.seen.has('airlockLights')) { this.seen.add('airlockLights'); z.state.setPersistent('airlockLit', true); z.lighting.setCircuit('airlock', true, 1.6); z.audio?.play('airlockSeal', { gain: 0.9 }); z.audio?.setReverb('airlock'); }
      if (this.phase === 'apron') { this.phase = 'airlock'; this.checkpoint('airlock'); }
      const down = z.carts.plateDown('airlockPlate');
      this.set(2, 'Cross the airlock', down ? 'The inner door is open' : 'Q for THREAD · hook the cart, then hold left click to drag it onto the floor plate');
      if (!down) this.once('threadHint', 'THREAD: left click shoots a line; keep holding to reel it in and drag things.', 8);
      apron.setDoor('inner', down);
      if (down) this.once('innerOpen', 'The brass inner door slides open.', 4);
    } else if (zone === 'apron' && apronBell) { /* door stays open */ }

    // ------------------------------------------------ Zone B: workshop
    if (zone === 'workshop') {
      if (this.phase === 'apron' || this.phase === 'airlock') { this.phase = 'workshop'; this.checkpoint('workshop'); z.audio?.setMusic('workshop'); }
      // hidden route: the prop loft
      if (!this.loftSeen && p.y > CFG.eyeHeight - 0.3 && p.y < 7.2 && p.x > 6.0 && p.x < 10.7 && p.z > 6.0 && this._inLoft) {
        this.loftSeen = true; z.state.setPersistent('foundSecret', true); z.audio?.play('secret', { gain: 0.9 }); z.hud.setSubtitle('You found the hidden Prop Loft');
        this.hint('The last line of the playbill is blank.', 6); this.checkpoint('loft');
      }
      const plate = z.carts.plateDown('gatePlate'); const plugged = z.bladders.ventPlugged('gateVent');
      const g = this.gate; g.plate = plate; g.plugged = plugged; g.shutter = plate;
      ws.setShutter(plate);
      const a = z.bells.get('gateA')?.amp || 0, b2 = z.bells.get('gateB')?.amp || 0; g.ringing = Math.max(a, b2);
      if (!g.open) {
        const rate = g.ringing > 0.05 ? (0.25 + 0.75 * g.ringing) / 20 : 0; const drain = plugged ? 1 / 90 : 1 / 7;
        g.charge = Math.max(0, Math.min(1, g.charge + (rate - drain) * dt));
        const winch = ws.anchors.winch; if (winch) { winch.userData.pressure = g.charge; winch.userData.speed = g.ringing > 0.05 && g.charge < 1 ? 1 : 0; }
        if (g.charge >= 1) {
          g.open = true; z.state.setPersistent('gateOpen', true); ws.setGate(1); z.audio?.play('gateOpen', { pos: new THREE.Vector3(30, 2, 0), gain: 1 });
          z.hud.flash('checkpoint'); z.audio?.play('checkpoint', { gain: 0.8 });
          this.hint('The gate rises.', 5); this.checkpoint('gate');
        }
        if (g.ringing > 0.05 && !plugged && g.charge <= 0.001) this.once('leakHint', 'The winch is leaking air — the winding will not hold.', 7);
      } else { const winch = ws.anchors.winch; if (winch) { winch.userData.pressure = 1; winch.userData.speed = 0; } }
      if (g.open) this.set(3, 'The gate is open', 'Go through into the Clocktower');
      else if (!plate) { this.set(3, 'Open the gate to the Clocktower', 'The floor plate needs real weight — someone chalked "TOO LIGHT" on the cart'); this.once('cartHint', 'THREAD can drag a sandbag onto the cart, then drag the cart onto the plate.', 9); }
      else if (!plugged) this.set(3, 'Open the gate to the Clocktower', 'The winch is leaking — tow a glow-bladder onto the vent');
      else if (g.ringing <= 0.05) this.set(3, 'Open the gate to the Clocktower', 'Ring a brass bell to wind the winch (a bell rings ~14 s; two bells can take turns)');
      else this.set(3, 'Open the gate to the Clocktower', `Winding ${Math.round(g.charge * 100)}% — do not let the bells fall silent`);
      if (p.x > 24 && p.y < 3 && !g.open) this.once('gateHint', 'A pneumatic winch lifts the gate: plate, bells and vent all matter.', 9);
    }

    // ------------------------------------------------ Zone C: clocktower
    if (zone === 'tower') {
      if (this.phase !== 'tower' && this.phase !== 'towerTop') { this.phase = 'tower'; this.checkpoint('tower'); z.audio?.setMusic('tower'); z.lighting.setCircuit('tower', true, 2); }
      if (this.brakeReleased) this._eventObjective();
      else if (this.brakeUnlocked) this.set(4, 'Release the Moon Lantern brake', 'Walk to the brake lever and press E');
      else { this.set(4, 'Climb to the top of the Clocktower', 'Follow the spiral catwalk up · THREAD can hook a hanging ring as a shortcut'); if (p.y > 6) this.once('towerHint', 'Ring the BRAKE LOCK bell before the lever will move.', 8); }
      if (p.y > 17.6 && !this.seen.has('top')) { this.seen.add('top'); this.checkpoint('towerTop'); }
      if (this.brakeReleased && !this.seen.has('event')) { this.seen.add('event'); this.checkpoint('event'); this.hint('The Moon Lantern is rolling! Each of the three switches has a bell — the switch only stays aligned while the bell rings.', 8); }
    }

    // ------------------------------------------------ after the event: theater / crater rim
    const ev = z.event;
    if (ev && (zone === 'theater' || zone === 'rim' || this.brakeReleased)) {
      if (this.brakeReleased) this._eventObjective();
      if (ev.breached && !this.rimSeen && (zone === 'theater' || zone === 'rim')) {
        this.rimSeen = true; this.once('breachHint', 'The dome is torn open. Sunlight pours in — the Moon Lantern rests on the rim.', 7);
      }
      if (ev.phase === 'settled' || ev.phase === 'hauling') {
        if (!this.seen.has('rim')) { this.seen.add('rim'); this.checkpoint('rim'); }
        this.set(5, 'Tow the Moon Lantern into the Curtain Beacon', ev.phase === 'hauling' ? `Reeling ${Math.round(ev.haul * 100)}%` : 'Q for THREAD · hook the Moon Lantern, hold left click to drag it to the beacon');
      }
      if (ev.phase === 'seated') this.set(6, 'Curtain Call', 'The Moon Lantern is seated — the theater performs for you alone');
    }

    // ------------------------------------------------ HUD
    const hud = z.hud;
    hud.setObjective(this.act, this.objective, this.sub);
    hud.setHint(this.hintText);
    hud.setKeys(this.phase === 'apron' || this.phase === 'airlock' || (this.phase === 'workshop' && this.t < 60));
    const e2 = z.event; const showBar = !!e2 && (e2.active || e2.phase === 'hauling');
    hud.setEvent(showBar ? e2.progress : 0, showBar);
  }

  // objective copy while the big event is running
  _eventObjective() {
    const ev = this.ctx.event; if (!ev) return;
    if (ev.phase === 'stuck') { const sw = ev.switches.find((s) => !s.passed); this.set(4, 'The Moon Lantern is stuck', `Ring the bell at Switch ${sw ? sw.name : ''} to line the track up`); return; }
    if (ev.phase === 'rolling') {
      const sw = ev.switches.find((s) => !s.passed);
      if (sw) this.set(4, 'Chase the Moon Lantern', `Next: Switch ${sw.name} — the track only lines up while its bell rings${sw.aligned ? ' (aligned)' : ''}`);
      else this.set(4, 'Chase the Moon Lantern', 'Every switch is passed — it is about to hit the dome');
    }
  }
  onEvent(name) { if (name === 'landed') this.hint('The Moon Lantern has come to rest on the rim. Tow it into the beacon cradle.', 8); }

  // re-apply persistent flags onto the mechanisms after a checkpoint / save restore
  applyState() {
    const s = this.ctx.state; const ws = this.zones.workshop;
    if (s.get('airlockLit')) { this.seen.add('airlockLights'); this.ctx.lighting.setCircuit('airlock', true, 4); }
    if (s.get('gateOpen')) { this.gate.open = true; this.gate.charge = 1; ws.setGate(1); ws.state.gate = 1; }
    this.brakeUnlocked = !!s.get('brakeUnlocked'); this.brakeReleased = !!s.get('brakeReleased');
    if (this.brakeReleased) this.zones.tower.anchors.brake.locked = false;
    if (s.get('breached')) { this.rimSeen = true; this.ctx.lighting.setBreach(1); this.zones.theater.setBreach(1); }
    if (s.get('seated')) this.seen.add('rim');
    this.ctx.event?.reset(); this.ctx.ending?.reset();
  }
  // restore to a checkpoint
  restoreTo(name) {
    this.phase = name === 'loft' ? 'workshop' : name === 'event' ? 'tower' : name === 'rim' ? 'theater' : name;
    this._cp = name; this.seen.clear(); this.seen.add('airlockLights'); this.hintT = 0; this.hintText = null;
    this.rimSeen = false; this.loftSeen = name === 'loft' || this.loftSeen; this.applyState();
    if (name === 'event') this.seen.add('event'); if (name === 'rim') this.seen.add('rim');
  }

  // prop-loft test: only standing on the 4.5 m loft floor counts
  get _inLoft() { const p = this.ctx.player.pos; return p.y > 4.3; }
}
