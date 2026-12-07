




const MATERIAL = {
  felt:   { body: 0.35, tone: 110, noise: 0.5, ring: 0.0 },
  wood:   { body: 0.6,  tone: 190, noise: 0.35, ring: 0.15 },
  tin:    { body: 0.5,  tone: 620, noise: 0.3, ring: 0.9 },
  brass:  { body: 0.4,  tone: 880, noise: 0.15, ring: 1.0 },
  paper:  { body: 0.25, tone: 260, noise: 0.9, ring: 0.0 },
  rubber: { body: 0.5,  tone: 90,  noise: 0.2, ring: 0.0 },
};

const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);

const ALIAS = { pinFire: 'shot', hit: 'impact', clank: 'cartStop', plateDown: 'plate', plateUp: 'plate', pop: 'bladderPuff', puff: 'bladderPuff', lightUp: 'glow', plug: 'latch', threadRelease: 'tetherMiss', unlock: 'latch', gateOpen: 'gateMove', airlockSeal: 'vacuum', secret: 'pickup', snap: 'fail' };


const THEMES = {
  title:    { bpm: 66, seq: [[0, 64], [1, 67], [2, 71], [3, 72], [4, 71], [5, 67], [6, 64], [8, 62], [9, 65], [10, 69], [11, 70], [12, 69], [13, 65], [14, 62], [16, 60], [17, 64], [18, 67], [19, 72], [20, 76], [21, 72], [22, 67], [24, 64]] },
  apron:    { bpm: 54, seq: [[0, 57], [2, 64], [4, 60], [6, 64], [8, 57], [10, 62], [12, 60], [14, 57], [16, 52], [18, 59], [20, 57], [22, 52]] },
  workshop: { bpm: 76, seq: [[0, 60], [1, 64], [2, 67], [3, 72], [4, 67], [5, 64], [6, 69], [7, 65], [8, 62], [9, 65], [10, 69], [11, 74], [12, 71], [13, 67], [14, 62], [16, 60], [17, 64], [18, 67], [19, 72], [20, 76], [21, 74], [22, 71], [23, 67]] },
  tower:    { bpm: 60, seq: [[0, 50], [3, 57], [6, 62], [9, 65], [12, 64], [15, 57], [18, 53], [21, 60], [24, 62]] },
  event:    { bpm: 132, seq: [[0, 57], [1, 57], [2, 64], [3, 57], [4, 60], [5, 57], [6, 62], [7, 57], [8, 65], [9, 57], [10, 64], [11, 57], [12, 62], [13, 60], [14, 57], [15, 52], [16, 57], [17, 57], [18, 64], [19, 57], [20, 60], [21, 62], [22, 64], [23, 65]] },
  finale:   { bpm: 72, seq: [[0, 60], [1, 64], [2, 67], [3, 72], [4, 76], [5, 72], [6, 67], [7, 64], [8, 65], [9, 69], [10, 72], [11, 77], [12, 76], [13, 72], [14, 69], [15, 65], [16, 67], [17, 71], [18, 74], [19, 79], [20, 77], [21, 74], [22, 71], [23, 67], [24, 72], [26, 76], [28, 79], [30, 84]] },
};

export class AudioEngine {
  constructor() {
    this.ctx = null; this.ready = false; this.master = null;
    this.reverbKind = 'outdoor'; this.music = 'none';
    this.handles = new Set();
    this._noise = null; this._musicT = 0; this._musicI = 0; this._musicGain = null; this._musicTimer = null;
    this.muted = false;
  }

  async start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') await this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = this.ctx = new AC();
    this.master = ctx.createGain(); this.master.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
    this.master.connect(comp); comp.connect(ctx.destination);
    this.sfx = ctx.createGain(); this.sfx.gain.value = 1; this.sfx.connect(this.master);
    this.dry = ctx.createGain(); this.dry.connect(this.sfx);
    this.rev = ctx.createConvolver(); this.revIn = ctx.createGain(); this.revOut = ctx.createGain();
    this.revIn.connect(this.rev); this.rev.connect(this.revOut); this.revOut.connect(this.sfx);
    this._buildNoise(); this._buildReverbs();
    this._musicGain = ctx.createGain(); this._musicGain.gain.value = 0.0; this._musicGain.connect(this.sfx);
    this.setReverb(this.reverbKind);
    if (ctx.state === 'suspended') { try { await ctx.resume(); } catch (e) {  } }
    this.ready = true;
  }

  suspend() { if (this.ctx && this.ctx.state === 'running') this.ctx.suspend(); }
  resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); }
  stopAll() { for (const h of Array.from(this.handles)) h.stop(); this.handles.clear(); }

  _buildNoise() {
    const ctx = this.ctx; const len = ctx.sampleRate * 2; const buf = ctx.createBuffer(1, len, ctx.sampleRate); const d = buf.getChannelData(0);
    let s = 1234567;
    for (let i = 0; i < len; i++) { s = (s * 1664525 + 1013904223) >>> 0; d[i] = (s / 4294967296) * 2 - 1; }
    this._noise = buf;
  }

  _buildReverbs() {
    const ctx = this.ctx;
    const mk = (seconds, decay, bright) => {
      const len = Math.floor(ctx.sampleRate * seconds); const buf = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = buf.getChannelData(ch); let lp = 0; let s = 99991 + ch * 7919;
        for (let i = 0; i < len; i++) {
          s = (s * 1664525 + 1013904223) >>> 0; const n = (s / 4294967296) * 2 - 1;
          lp += (n - lp) * bright; const t = i / len;
          d[i] = lp * Math.pow(1 - t, decay) * (i < 400 ? i / 400 : 1);
        }
      }
      return buf;
    };
    this._revs = {
      airlock: mk(0.7, 3.2, 0.5), workshop: mk(1.3, 2.6, 0.35), tower: mk(3.4, 2.0, 0.22), vacuum: mk(0.12, 6, 0.08),
    };
  }

  setReverb(kind) {
    this.reverbKind = kind;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const outdoor = kind === 'outdoor' || kind === 'vacuum';
    if (!outdoor && this._revs[kind] && this.rev.buffer !== this._revs[kind]) this.rev.buffer = this._revs[kind];
    this.revOut.gain.setTargetAtTime(outdoor ? 0.0 : kind === 'tower' ? 0.75 : 0.5, t, 0.25);
    this.dry.gain.setTargetAtTime(kind === 'vacuum' ? 0.55 : 1, t, 0.25);
  }

  setListener(pos, fwd, up) {
    if (!this.ctx) return;
    const l = this.ctx.listener; const t = this.ctx.currentTime;
    if (l.positionX) {
      l.positionX.setTargetAtTime(pos.x, t, 0.02); l.positionY.setTargetAtTime(pos.y, t, 0.02); l.positionZ.setTargetAtTime(pos.z, t, 0.02);
      l.forwardX.setTargetAtTime(fwd.x, t, 0.02); l.forwardY.setTargetAtTime(fwd.y, t, 0.02); l.forwardZ.setTargetAtTime(fwd.z, t, 0.02);
      l.upX.setTargetAtTime(up.x, t, 0.02); l.upY.setTargetAtTime(up.y, t, 0.02); l.upZ.setTargetAtTime(up.z, t, 0.02);
    } else if (l.setPosition) { l.setPosition(pos.x, pos.y, pos.z); l.setOrientation(fwd.x, fwd.y, fwd.z, up.x, up.y, up.z); }
  }

  
  _out(pos, gain, pan) {
    const ctx = this.ctx; const g = ctx.createGain(); g.gain.value = gain;
    let node = g;
    if (pos) {
      const p = ctx.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 2.2; p.maxDistance = 80; p.rolloffFactor = 1.15;
      p.positionX.value = pos.x; p.positionY.value = pos.y; p.positionZ.value = pos.z;
      g.connect(p); node = p;
    }
    node.connect(this.dry);
    if (!pos || this.reverbKind === 'tower' || this.reverbKind === 'workshop' || this.reverbKind === 'airlock') { const s = ctx.createGain(); s.gain.value = pos ? 0.5 : 0.25; node.connect(s); s.connect(this.revIn); }
    return g;
  }

  _noiseBurst(dest, t, dur, freq, q, type = 'bandpass', amp = 1) {
    const ctx = this.ctx; const src = ctx.createBufferSource(); src.buffer = this._noise; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(amp, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(dest); src.start(t, Math.random() * 1.5); src.stop(t + dur + 0.02);
  }

  _tone(dest, t, dur, freq, type = 'sine', amp = 1, attack = 0.003, freqEnd = null) {
    const ctx = this.ctx; const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
    if (freqEnd) o.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(amp, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.02);
    return o;
  }

  
  play(name, o = {}) {
    if (!this.ready) return null;
    name = ALIAS[name] || name;
    const ctx = this.ctx; const t = ctx.currentTime + (o.delay || 0);
    const gain = o.gain ?? 1; const pitch = o.pitch ?? 1;
    const vacuum = this.reverbKind === 'vacuum' && !o.throughAir;   
    const out = this._out(vacuum ? null : o.pos, gain * (vacuum ? 0.5 : 1));
    const h = { stop() { try { out.disconnect(); } catch (e) {  } }, 9000);
    return h;
  }

  
  loop(name, o = {}) {
    if (!this.ready) return { setParam() {}, setGain() {}, setPitch() {}, setPos() {}, stop() {} };
    const ctx = this.ctx; const out = this._out(o.pos, o.gain ?? 1);
    const nodes = []; const params = {};
    const osc = (type, f) => { const n = ctx.createOscillator(); n.type = type; n.frequency.value = f; n.start(); nodes.push(n); return n; };
    const noise = (type, f, q, amp) => { const s = ctx.createBufferSource(); s.buffer = this._noise; s.loop = true; const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = ctx.createGain(); g.gain.value = amp; s.connect(fl); fl.connect(g); g.connect(out); s.start(0, Math.random()); nodes.push(s); return { filter: fl, gain: g }; };
    switch (name) {
      case 'bellHum': { 
        const g = ctx.createGain(); g.gain.value = 0; g.connect(out);
        for (const [r, a] of [[1, 0.5], [2.01, 0.22], [2.76, 0.14]]) { const n = osc('sine', (o.freq || 660) * r); const gg = ctx.createGain(); gg.gain.value = a; n.connect(gg); gg.connect(g); }
        params.level = g.gain; break;
      }
      case 'roll': { const n = noise('bandpass', 300, 0.9, 0); params.level = n.gain; params.freq = n.filter.frequency; const lf = osc('sine', 7); const lg = ctx.createGain(); lg.gain.value = 0; lf.connect(lg); lg.connect(n.gain); params.wobble = lg.gain; break; }
      case 'hiss': { const n = noise('highpass', 4200, 0.8, 0); params.level = n.gain; break; }
      case 'hum': { const n = osc('sawtooth', o.freq || 100); const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 320; const g = ctx.createGain(); g.gain.value = 0; n.connect(f); f.connect(g); g.connect(out); params.level = g.gain; break; }
      case 'ratchet': { const n = noise('bandpass', 2600, 5, 0); params.level = n.gain; break; }
      case 'rumble': { const n = noise('lowpass', 90, 0.7, 0); params.level = n.gain; break; }
      case 'tick': { const n = osc('square', 1100); const g = ctx.createGain(); g.gain.value = 0; n.connect(g); g.connect(out); params.level = g.gain; break; }
      default: { const n = noise('bandpass', 800, 1, 0); params.level = n.gain; }
    }
    
    const ramp = (p, v) => {
      if (!p || typeof p.setTargetAtTime !== 'function' || !Number.isFinite(v)) return;
      try { p.setTargetAtTime(v, ctx.currentTime, 0.05); } catch (e) {  }
    };
    const h = {
      setParam(k, v) { ramp(params[k], v); },
      setGain(v) { ramp(params.level, v); },
      setPitch(v) { ramp(params.freq, Math.max(40, v * 300)); },
      setPos(v) {  },
      stop: () => { for (const n of nodes) { try { n.stop(); } catch (e) {  } }, 4000);
      }
      this._musicI++;
    }
    if (this._musicI >= th.seq.length) { this._musicI = 0; this._musicT = t0 + total * beat; }
  }

  update() { if (this.ready) this._musicTick(); }
}
