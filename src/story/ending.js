// ：，（）
//  18 ，；
import { clamp, ease } from '../core/util.js';

export class Ending {
  constructor(ctx) { this.ctx = ctx; this.t = -1; this.done = false; this.onDone = null; this.step = 0; }

  get active() { return this.t >= 0 && !this.done; }

  start() {
    const c = this.ctx; this.t = 0; this.done = false; this.step = 0;
    c.state.setPersistent('seated', true);
    c.lighting.setCircuit('finale', true, 1.4);
    c.zones.theater.setShow(1);
    c.audio?.setMusic('finale'); c.audio?.play('boom', { pos: c.zones.theater.anchors.beacon.pos, gain: 0.5 });
    c.hud.flash('checkpoint');
  }

  update(dt) {
    if (!this.active) return; const c = this.ctx; this.t += dt; const t = this.t; const th = c.zones.theater;
    // ： →  → 
    if (this.step === 0 && t > 1.5) { this.step = 1; th.setCurtain(1); c.audio?.play('curtain', { gain: 0.9 }); }
    if (this.step === 1 && t > 6.5) { this.step = 2; th.setCurtain(0); c.audio?.play('curtain', { gain: 0.9 }); }
    if (this.step === 2 && t > 11.5) { this.step = 3; th.setCurtain(1); c.audio?.play('curtain', { gain: 0.9 }); }
    // 
    c.sky?.setEarthRise(ease.inOut(clamp((t - 2) / 13, 0, 1)));
    // 
    if (this.step === 3 && t > 13) { this.step = 4; c.audio?.play('bell', { gain: 0.7, freq: 523 }); c.audio?.play('bell', { gain: 0.6, freq: 659, delay: 0.5 }); c.audio?.play('bell', { gain: 0.6, freq: 784, delay: 1.0 }); }
    if (t > 18 && !this.done) { this.done = true; this.onDone?.(); }
  }

  reset() {
    this.t = -1; this.done = false; this.step = 0;
    const c = this.ctx;
    if (c.state.get('seated')) { c.lighting.setCircuit('finale', true, 6); c.zones.theater.setShow(1); c.zones.theater.setCurtain(1); c.sky?.setEarthRise(1); }
    else { c.lighting.setCircuit('finale', false); c.sky?.setEarthRise(0); }
  }
}
