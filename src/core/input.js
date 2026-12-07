// ： + Pointer Lock（） / Esc 
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressed = new Set();      // （ clear）
    this.mouseDX = 0; this.mouseDY = 0;
    this.buttons = [false, false, false];
    this.buttonPressed = [false, false, false];
    this.locked = false;
    this.enabled = false;          // 
    this._lockCbs = [];
    this._bind();
  }

  _bind() {
    const c = this.canvas;
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space' || e.code === 'Tab') e.preventDefault();
      if (e.repeat) return;
      this.keys.add(e.code); this.pressed.add(e.code);
    });
    window.addEventListener('keyup', (e) => { this.keys.delete(e.code); });
    window.addEventListener('blur', () => this.clear());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.clear(); });
    c.addEventListener('mousedown', (e) => {
      if (!this.locked && !this.fallback) { this.fallback = true; this.requestLock(); }
      if (e.button === 0) this.dragging = true;
      if (e.button < 3) { this.buttons[e.button] = true; this.buttonPressed[e.button] = true; }
      e.preventDefault();
    });
    window.addEventListener('mouseup', (e) => { if (e.button === 0) this.dragging = false; if (e.button < 3) this.buttons[e.button] = false; });
    window.addEventListener('mousemove', (e) => {
      if (!this.locked && !this.fallback && !this.dragging) return;
      // ，
      const dx = e.movementX || 0, dy = e.movementY || 0;
      if (Math.abs(dx) > 400 || Math.abs(dy) > 400) return;
      this.mouseDX += dx; this.mouseDY += dy;
    });
    c.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('pointerlockchange', () => {
      const wasLocked = this.locked;
      this.locked = document.pointerLockElement === c;
      if (this.locked) this.fallback = false;
      if (!this.locked && wasLocked) {
        this.clear();
        for (const cb of this._lockCbs) cb(false);
      } else if (this.locked) {
        for (const cb of this._lockCbs) cb(true);
      }
    });
    document.addEventListener('pointerlockerror', () => { this.locked = false; this.fallback = true; });
  }

  onLockChange(cb) { this._lockCbs.push(cb); }

  requestLock() {
    if (!this.canvas.requestPointerLock) return;
    try { const p = this.canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) { /*  */ }
  }
  releaseLock() { if (document.pointerLockElement === this.canvas && document.exitPointerLock) document.exitPointerLock(); }

  isDown(code) { return this.keys.has(code); }
  consumePress(code) { if (this.pressed.has(code)) { this.pressed.delete(code); return true; } return false; }
  mouseDown(b) { return this.buttons[b]; }
  consumeMouse(b) { if (this.buttonPressed[b]) { this.buttonPressed[b] = false; return true; } return false; }

  // 
  endFrame() { this.pressed.clear(); this.buttonPressed[0] = this.buttonPressed[1] = this.buttonPressed[2] = false; this.mouseDX = 0; this.mouseDY = 0; }
  clear() { this.keys.clear(); this.pressed.clear(); this.buttons[0] = this.buttons[1] = this.buttons[2] = false; this.buttonPressed[0] = this.buttonPressed[1] = this.buttonPressed[2] = false; this.mouseDX = 0; this.mouseDY = 0; }
}
