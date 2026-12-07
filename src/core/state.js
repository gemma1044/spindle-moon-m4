// ：
export class GameState {
  constructor() { this.reset(); }

  reset() {
    this.flags = {};            // （ / ）
    this.snapshot = {};         // （…）
    this.checkpoint = 'apron';
    this.time = 0; this.pinsFired = 0; this.threadsFired = 0; this.fails = 0; this.reloadCount = 0;
    this.foundSecret = false; this.finished = false;
    this.persistent = new Set(); // （）
  }

  set(key, v) { this.flags[key] = v; return v; }
  get(key, d = false) { return key in this.flags ? this.flags[key] : d; }

  // ： / 
  setPersistent(key, v = true) { this.flags[key] = v; this.persistent.add(key); }

  save(name) { this.checkpoint = name; }

  // ：
  restore(snapshot) {
    const keep = {};
    for (const k of this.persistent) keep[k] = this.flags[k];
    this.flags = keep; this.snapshot = snapshot ? JSON.parse(JSON.stringify(snapshot)) : {};
  }
}
