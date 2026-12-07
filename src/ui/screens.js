// Title / pause / fail / ending screens: show/hide plus button events.
const $ = (id) => document.getElementById(id);
const NAMES = ['title', 'pause', 'fail', 'ending', 'loading'];

export class Screens {
  constructor() { this.current = null; this.handlers = {}; this._bind(); }
  _bind() {
    const map = { 'btn-start': 'start', 'btn-resume': 'resume', 'btn-checkpoint': 'checkpoint', 'btn-restart': 'restart', 'btn-quit': 'quit', 'btn-retry': 'retry', 'btn-fail-restart': 'restart', 'btn-again': 'restart', 'btn-walk': 'walk', 'btn-ending-quit': 'quit' };
    for (const [id, ev] of Object.entries(map)) { const el = $(id); if (el) el.addEventListener('click', (e) => { e.stopPropagation(); this._fire(ev); }); }
    const how = $('btn-howto'); if (how) how.addEventListener('click', (e) => { e.stopPropagation(); $('howto').classList.toggle('hidden'); });
    const veil = $('resume-veil'); if (veil) veil.addEventListener('click', () => this._fire('resume'));
  }
  _fire(ev) { const h = this.handlers[ev]; if (h) h(); }
  on(name, cb) { this.handlers[name] = cb; }

  show(name, data) {
    for (const n of NAMES) { const el = $('screen-' + n); if (el) el.classList.toggle('is-on', n === name); }
    this.current = name;
    if (name === 'pause' && data?.objective) $('pause-objective').textContent = 'Now: ' + data.objective;
    if (name === 'fail' && data?.reason) $('fail-reason').textContent = data.reason;
    if (name === 'ending' && data) {
      const s = Math.floor(data.time || 0); $('stat-time').textContent = `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`;
      $('stat-pins').textContent = data.pins ?? 0; $('stat-fails').textContent = data.fails ?? 0;
      $('stat-secret').textContent = data.secret ? 'Found' : 'Not found';
    }
  }
  hide() { for (const n of NAMES) { const el = $('screen-' + n); if (el) el.classList.remove('is-on'); } this.current = null; }
  setLoading(k, err) { const f = $('loading-fill'); if (f) f.style.width = Math.round(k * 100) + '%'; const e = $('loading-err'); if (e && err) { e.textContent = err; e.classList.remove('hidden'); } }
}
