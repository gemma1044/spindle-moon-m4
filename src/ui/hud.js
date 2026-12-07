// HUD: reticle, mode + ammo, objective ticket, hints, subtitles, event progress. DOM only.
const $ = (id) => document.getElementById(id);
const ACT = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI'];

export class Hud {
  constructor() {
    this.el = $('hud'); this.reticle = $('reticle'); this.pips = $('ammo-pips'); this._mode = ''; this._ammo = -1; this._max = -1; this._thread = -1; this._obj = ''; this._hint = null; this._prompt = null; this._sub = null;
    this._pipEls = [];
  }

  show(on) { this.el.classList.toggle('hidden', !on); }

  setMode(m) {
    if (m === this._mode) return; this._mode = m;
    $('mode-pin').className = 'mode ' + (m === 'pin' ? 'is-on' : 'is-off'); $('mode-thread').className = 'mode ' + (m === 'thread' ? 'is-on' : 'is-off');
    this.reticle.className = 'mode-' + m;
    $('ammo-pin-row').classList.toggle('hidden', m !== 'pin'); $('ammo-thread-row').classList.toggle('hidden', m !== 'thread');
  }

  setAmmo(n, max) {
    if (n === this._ammo && max === this._max) return; this._ammo = n; this._max = max;
    while (this._pipEls.length < max) { const s = document.createElement('i'); this.pips.appendChild(s); this._pipEls.push(s); }
    this._pipEls.forEach((e, i) => { e.className = i < n ? 'on' : 'off'; e.style.display = i < max ? '' : 'none'; });
    $('ammo-num').textContent = n; $('ammo-max').textContent = max;
  }

  setThread(n, max) {
    const v = Math.round(n); if (v === this._thread) return; this._thread = v;
    $('thread-num').textContent = v; $('thread-fill').style.width = Math.max(0, Math.min(100, (n / max) * 100)) + '%';
  }

  setReloading(on) { $('reload-hint').classList.toggle('hidden', !on); }

  // act: 1..6 ; title main objective ; sub secondary line
  setObjective(act, title, sub) {
    const key = act + '|' + title + '|' + sub; if (key === this._obj) return; this._obj = key;
    $('act-no').textContent = ACT[act] || ACT[0]; $('objective-title').textContent = title; $('objective-sub').textContent = sub || '';
    const o = $('objective'); o.classList.remove('pulse'); void o.offsetWidth; o.classList.add('pulse');
  }

  setHint(text) { if (text === this._hint) return; this._hint = text; const e = $('hint'); e.textContent = text || ''; e.classList.toggle('hidden', !text); }
  setPrompt(text) { if (text === this._prompt) return; this._prompt = text; const e = $('prompt'); if (text) $('prompt-text').textContent = text; e.classList.toggle('hidden', !text); }
  setSubtitle(text) { this.subT = text ? 5 : 0; if (text === this._sub) return; this._sub = text; const e = $('subtitle'); e.textContent = text || ''; e.classList.toggle('hidden', !text); if (text) { e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); } }
  setKeys(on) { $('keys').classList.toggle('hidden', !on); }

  setEvent(k, on) { $('event-bar').classList.toggle('hidden', !on); if (on) $('event-fill').style.width = Math.max(0, Math.min(100, k * 100)) + '%'; }

  flash(kind) { const f = $('flash'); f.className = ''; void f.offsetWidth; f.className = 'f-' + kind; }
  hitMark() { const h = this.reticle.querySelector('.r-hit'); if (!h) return; h.classList.remove('go'); void h.offsetWidth; h.classList.add('go'); }

  fade(on) { $('fade').classList.toggle('is-on', !!on); }
  showReticle(on) { this.reticle.style.opacity = on ? '' : '0'; }
}
