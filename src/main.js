// SPINDLE MOON — bootstrap and assembly
//   First-person movement / two-mode Spindle Gun / bells, carts, glow-bladders / workshop causal puzzle / checkpoints
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/RoomEnvironment.js';
import { CFG, ZONES, zoneAt } from './config.js';
import { World } from './core/collision.js';
import { Input } from './core/input.js';
import { AudioEngine } from './core/audio.js';
import { GameState } from './core/state.js';
import { damp, clamp, lerp } from './core/util.js';
import { createMaterials } from './world/materials.js';
import { Lighting } from './world/lighting.js';
import { buildSky, SKY_FOG } from './world/sky.js';
import { buildZoneApron } from './world/zone_apron.js';
import { buildZoneWorkshop } from './world/zone_workshop.js';
import { buildZoneTower } from './world/zone_tower.js';
import { buildZoneTheater } from './world/zone_theater.js';
import { Weapon } from './player/weapon.js';
import { Player } from './player/player.js';
import { BellSystem } from './systems/bells.js';
import { CartSystem } from './systems/carts.js';
import { BladderSystem } from './systems/bladders.js';
import { RingSystem } from './systems/rings.js';
import { Interact } from './systems/interact.js';
import { Tether } from './systems/tether.js';
import { Fx } from './systems/fx.js';
import { Mission, CHECKPOINTS } from './story/mission.js';
import { LanternEvent } from './story/event.js';
import { Ending } from './story/ending.js';
import { Hud } from './ui/hud.js';
import { Screens } from './ui/screens.js';

const $ = (id) => document.getElementById(id);
const canvas = $('view');
const DEV = /[?&]dev\b/.test(location.search);          // dev self-test (exposes window.__game)
const NOLOCK = /[?&]nolock\b/.test(location.search);    // no pointer lock (automated tests)

// ---------------------------------------------------------------- renderer
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
// ；，
scene.background = new THREE.Color(0x0e1630);
scene.fog = new THREE.FogExp2(SKY_FOG, 0.0032);
const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.06, 900);
camera.rotation.order = 'YXZ';
for (let i = 1; i <= 6; i++) camera.layers.enable(i);
scene.add(camera);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.55;

// ---------------------------------------------------------------- world & systems
const world = new World();
const mats = createMaterials(renderer);
const audio = new AudioEngine();
const state = new GameState();
const hud = new Hud();
const screens = new Screens();
const input = new Input(canvas);
const player = new Player(world);

const ctx = { scene, world, mats, lights: [], group: null, camera, assets: {}, audio, state, hud, input, player };
const sky = buildSky(ctx); ctx.sky = sky;
const zones = {
  apron: buildZoneApron(ctx),
  workshop: buildZoneWorkshop(ctx),
  tower: buildZoneTower(ctx),
  theater: buildZoneTheater(ctx),
};
ctx.zones = zones;
for (const z of Object.values(zones)) scene.add(z.group);
const lighting = new Lighting(ctx); lighting.build(); ctx.lighting = lighting;

ctx.bells = new BellSystem(ctx);
ctx.carts = new CartSystem(ctx);
ctx.bladders = new BladderSystem(ctx);
ctx.rings = new RingSystem(ctx);
ctx.interact = new Interact(ctx);
ctx.fx = new Fx(ctx);
ctx.onBell = (bell) => mission.onBell(bell.id);

// wire zone anchors into the systems
for (const z of Object.values(zones)) {
  const a = z.anchors || {};
  for (const b of a.bells || []) ctx.bells.add(b);
  for (const c of a.carts || []) ctx.carts.add(c);
  for (const s of a.sandbags || []) ctx.carts.addBag(s);
  for (const p of a.plates || []) ctx.carts.addPlate(p);
  for (const b of a.bladders || []) ctx.bladders.add(b);
  for (const s of a.sockets || []) ctx.bladders.addSocket(s);
  for (const v of a.vents || []) ctx.bladders.addVent(v);
  for (const r of a.rings || []) ctx.rings.add(r);
  for (const it of a.interact || []) ctx.interact.add(it);
  for (const p of a.pickups || []) ctx.interact.addPickup(p);
}
// the Moon Lantern: tether can hook it
{ const tw = zones.tower.anchors; if (tw.lanternCol) tw.lanternCol.user = { kind: 'lantern', pos: tw.lantern.position, onTether: () => {} }; }

// ---------------------------------------------------------------- first-person viewmodel
const viewScene = new THREE.Scene();
const viewCam = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.01, 10);
viewScene.add(viewCam);
const vHemi = new THREE.HemisphereLight(0xdfe8ff, 0x3a342e, 0.35); viewScene.add(vHemi);
const vKey = new THREE.DirectionalLight(0xfff4e0, 2.6); vKey.position.set(-1.2, 1.6, 1.0); viewScene.add(vKey);
const vFill = new THREE.DirectionalLight(0x9fb6d8, 0.6); vFill.position.set(1.5, 0.3, -1.0); viewScene.add(vFill);
const weapon = new Weapon(mats);
viewCam.add(weapon.group);
const tether = new Tether(ctx, player, weapon); ctx.tether = tether;
const mission = new Mission(ctx); ctx.mission = mission;
const event = new LanternEvent(ctx); ctx.event = event;
const ending = new Ending(ctx); ctx.ending = ending;
event.onBreach = () => { hud.setSubtitle('The dome is torn open'); };
event.onSeated = () => { ending.start(); hud.setSubtitle('The Moon Lantern is seated — Curtain Call'); };
ending.onDone = () => {
  mode = 'ending'; input.clear(); tether.release(true); input.releaseLock();
  screens.show('ending', { time: state.time, pins: state.pinsFired, fails: state.fails, secret: !!state.get('foundSecret') });
};

// ---------------------------------------------------------------- checkpoints
const snapshots = {};
function snapshot() {
  return { bells: ctx.bells.serialize(), carts: ctx.carts.serialize(), bladders: ctx.bladders.serialize(), flags: JSON.parse(JSON.stringify(state.flags)) };
}
ctx.saveCheckpoint = (name) => {
  if (!CHECKPOINTS[name]) return;
  state.save(name); snapshots[name] = snapshot();
  hud.flash('checkpoint'); audio.play('checkpoint', { gain: 0.5 });
};
function restoreCheckpoint(name) {
  const cp = CHECKPOINTS[name] || CHECKPOINTS.apron; const s = snapshots[name];
  tether.reset(); ctx.fx.reset();
  state.restore(s ? s.flags : null);
  ctx.bells.restore(s ? s.bells : null); ctx.carts.restore(s ? s.carts : null); ctx.bladders.restore(s ? s.bladders : null);
  for (const z of Object.values(zones)) if (z.reset) z.reset();
  mission.restoreTo(cp === 'loft' ? 'loft' : name);
  player.setSpawn(cp.pos[0], cp.pos[1], cp.pos[2], cp.yaw); player.respawn();
  weapon.ammo = weapon.magMax; weapon.reloadU = -1; if (state.get('goldSpool')) weapon.threadMax = CFG.tetherLengthMax; else weapon.threadMax = CFG.tetherLength;
  weapon.thread = weapon.threadMax; tether.used = 0;
  lighting.setZone(zoneAt(player.pos.x, player.pos.y, player.pos.z), true);
}

// ---------------------------------------------------------------- weapon events
const _eye = new THREE.Vector3(), _fwd = new THREE.Vector3(), _muz = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
weapon.on.fire = (mode) => {
  player.getEye(_eye); player.getForward(_fwd); weapon.muzzleWorld(camera, viewCam.fov, camera.fov, _muz);
  if (mode === 'pin') { ctx.fx.shoot(_eye, _fwd, _muz); state.pinsFired++; }
  else { tether.fire(_eye, _fwd, _muz); state.threadsFired++; }
};
weapon.on.empty = () => audio.play('empty', { gain: 0.7 });
weapon.on.mode = (m) => { audio.play('mode', { gain: 0.8 }); hud.setMode(m); tether.release(true); };
weapon.on.reloadStart = () => { state.reloadCount++; audio.play('reloadOut', { gain: 0.8 }); };
weapon.on.reloadEnd = () => { audio.play('reloadBolt', { gain: 0.8 }); };
let lastReloadU = -1;

ctx.interact.onInteract = (it) => {
  if (it.id === 'brake') {
    if (!mission.brakeUnlocked) { mission.hint('The brake lever is locked — ring the brass bell beside it.', 5); audio.play('empty', { gain: 0.6 }); return; }
    if (mission.brakeReleased) return;
    mission.brakeReleased = true; state.setPersistent('brakeReleased', true); zones.tower.anchors.brake.locked = false;
    event.start(); hud.flash('checkpoint');
    audio.play('lever', { pos: it.pos, gain: 1 }); it.enabled = false;
  } else if (it.text) { hud.setSubtitle(it.text); audio.play('tick', { gain: 0.8 }); }
};
ctx.interact.onPickup = (p) => {
  audio.play('pickup', { gain: 0.9 });
  if (p.kind === 'goldSpool') { state.setPersistent('goldSpool', true); weapon.threadMax = CFG.tetherLengthMax; hud.setSubtitle('Golden Spool: thread reach 30 m → 50 m'); }
  else { state.set('stars', (state.get('stars', 0) || 0) + 1); hud.setSubtitle('Foil star +1'); }
};
ctx.onCartLoad = (c) => { if (c.id === 'workshop') mission.hint(`Sandbag loaded: the cart now weighs ${ctx.carts.totalMass(c).toFixed(1)}.`, 4); };

// ---------------------------------------------------------------- flow: title / pause / fail
let mode = 'title';
function startGame() {
  audio.start().then(() => { audio.setReverb('outdoor'); audio.setMusic('apron'); });
  if (mode === 'title') {
    const sp = zones.apron.anchors.spawn; player.setSpawn(sp.x, sp.y, sp.z, zones.apron.anchors.spawnYaw); player.respawn();
    ctx.saveCheckpoint('apron');
  }
  screens.hide(); hud.show(true); mode = 'play'; input.clear(); input.requestLock();
  if (NOLOCK) input.locked = true;
}
function pauseGame() {
  if (mode !== 'play') return;
  mode = 'pause'; input.clear(); tether.release(true); audio.suspend();
  $('pause-objective').textContent = 'Now: ' + (mission.objective || '—');
  screens.show('pause');
}
function resumeGame() { if (mode !== 'pause') return; audio.resume(); screens.hide(); mode = 'play'; input.clear(); input.requestLock(); if (NOLOCK) input.locked = true; }
function failGame(reason) {
  if (mode !== 'play') return;
  mode = 'fail'; state.fails++; input.clear(); tether.release(true); audio.play('fail', { gain: 0.9 });
  $('fail-reason').textContent = reason || 'You came apart after a long fall.';
  screens.show('fail'); input.releaseLock();
}
function retry() { restoreCheckpoint(state.checkpoint); screens.hide(); hud.show(true); mode = 'play'; input.clear(); input.requestLock(); if (NOLOCK) input.locked = true; }
function restartAll() {
  state.reset(); for (const k of Object.keys(snapshots)) delete snapshots[k];
  for (const z of Object.values(zones)) if (z.reset) z.reset();
  ctx.bells.reset(); ctx.carts.reset(); ctx.bladders.reset(); ctx.rings.reset(); ctx.interact.reset();
  lighting.setBreach(0); sky.setEarthRise(0); event.reset(); ending.reset(); audio.setReverb('outdoor');
  weapon.reset(); tether.reset(); ctx.fx.reset(); mission.reset();
  for (const it of ctx.interact.list) it.enabled = true;
  lighting.setCircuit('airlock', false); lighting.setCircuit('tower', true);
  mode = 'title'; startGame();
}
function quitToTitle() {
  audio.resume(); audio.setMusic('title'); hud.show(false); input.releaseLock(); mode = 'title'; screens.show('title');
}
screens.on('start', startGame);
screens.on('resume', resumeGame);
screens.on('checkpoint', () => { audio.resume(); restoreCheckpoint(state.checkpoint); screens.hide(); hud.show(true); mode = 'play'; input.clear(); input.requestLock(); if (NOLOCK) input.locked = true; });
screens.on('restart', () => { audio.resume(); restartAll(); });
screens.on('quit', quitToTitle);
screens.on('retry', retry);
screens.on('again', () => { audio.resume(); restartAll(); });
screens.on('walk', () => {
  if (mode !== 'ending') { resumeGame(); return; }
  screens.hide(); hud.show(true); mode = 'play'; input.clear(); input.requestLock(); if (NOLOCK) input.locked = true;
});

input.onLockChange((locked) => { if (!locked && mode === 'play' && !NOLOCK) pauseGame(); });
window.addEventListener('blur', () => { if (mode === 'play' && !NOLOCK) pauseGame(); });
window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape' && mode === 'play' && (NOLOCK || !input.locked)) pauseGame();
  if (e.code === 'KeyP' && mode === 'play') { input.releaseLock(); pauseGame(); }
  if ((e.code === 'Enter' || e.code === 'KeyR') && mode === 'fail') retry();
});
canvas.addEventListener('click', () => { if (mode === 'play' && !input.locked && !NOLOCK) input.requestLock(); });

// ---------------------------------------------------------------- 
let last = performance.now(), time = 0, zone = 'apron', adsK = 0, dip = 0, leakLoop = null, ratchetLoop = null, rumbleLoop = null, lastZone = '';

function updatePlay(dt) {
  time += dt; state.time += dt;
  // ---- input → player
  const ads = input.mouseDown(2) && !weapon.reloading;
  player.update(dt, {
    f: (input.isDown('KeyW') || input.isDown('ArrowUp') ? 1 : 0) - (input.isDown('KeyS') || input.isDown('ArrowDown') ? 1 : 0),
    s: (input.isDown('KeyD') || input.isDown('ArrowRight') ? 1 : 0) - (input.isDown('KeyA') || input.isDown('ArrowLeft') ? 1 : 0),
    jump: input.consumePress('Space'), jumpHeld: input.isDown('Space'),
    sprint: input.isDown('ShiftLeft') || input.isDown('ShiftRight'), ads,
    dx: input.mouseDX, dy: input.mouseDY,
  });
  for (const ev of player.events) {
    if (ev === 'step') audio.play('step', { gain: 0.5, material: player.groundMaterial });
    else if (ev === 'jump') audio.play('jump', { gain: 0.6 });
    else if (ev === 'airjump') audio.play('airjump', { gain: 0.6 });
    else if (ev === 'land') { audio.play('land', { gain: 0.5 + player.landImpact * 0.5, material: player.groundMaterial }); dip = player.landImpact; }
    else if (ev === 'fail') failGame(player.pos.y < -20 ? 'You fell out of the theater.' : 'You came apart after a long fall.');
  }
  if (mode !== 'play') return;

  // ---- weapon
  const toggle = input.consumePress('KeyQ') || input.consumePress('KeyF');
  const reload = input.consumePress('KeyR');
  const lmb = input.mouseDown(0);
  const fire = weapon.mode === 'pin' ? lmb : (lmb && !tether.active && input.consumeMouse(0));
  if (weapon.mode === 'thread' && reload && tether.active) { tether.release(); }
  weapon.update(dt, time, {
    fire, reload, toggle, ads,
    speed: player.speed2D(), grounded: player.grounded, vy: player.vel.y, sprint: input.isDown('ShiftLeft') || input.isDown('ShiftRight'),
    pull: tether.pulling ? 1 : 0, pullPhase: tether.phase,
  });
  if (weapon.reloadU >= 0 && lastReloadU < 0.56 && weapon.reloadU >= 0.56) audio.play('reloadIn', { gain: 0.8 });
  lastReloadU = weapon.reloadU;
  player.getEye(_eye); player.getForward(_fwd); weapon.muzzleWorld(camera, viewCam.fov, camera.fov, _muz);
  tether.update(dt, time, lmb && weapon.mode === 'thread' && !weapon.reloading, _muz);

  // ---- interaction
  const it = ctx.interact.update(player);
  hud.setPrompt(it ? it.text : null);
  if (input.consumePress('KeyE')) ctx.interact.press();

  // ---- systems
  ctx.bells.update(dt, time); ctx.carts.update(dt, tNow); ctx.bladders.update(dt, time); ctx.rings.update(dt, time); ctx.fx.update(dt);
  event.update(dt, time); mission.update(dt, time, player); ending.update(dt);

  // ---- HUD
  hud.setMode(weapon.mode); hud.setAmmo(weapon.ammo, weapon.magMax); hud.setThread(weapon.thread, weapon.threadMax); hud.setReloading(weapon.reloading);
  if (hud.subT > 0) { hud.subT -= dt; if (hud.subT <= 0) hud.setSubtitle(null); }

  // ---- zone: lighting / reverb / leak hiss
  zone = zoneAt(player.pos.x, player.pos.y, player.pos.z);
  if (zone !== lastZone) { lastZone = zone; lighting.setZone(zone); audio.setReverb(zone === 'theater' && state.get('breached') ? 'vacuum' : ZONES[zone].reverb); }
  const inWs = zone === 'workshop'; const plugged = ctx.bladders.ventPlugged('gateVent');
  if (inWs && !plugged && !mission.gate.open) { if (!leakLoop) leakLoop = audio.loop('hiss', { pos: ctx.bladders.vents[0]?.pos, gain: 0 }); leakLoop?.setGain(0.3); }
  else if (leakLoop) { leakLoop.setGain(0); }
  const winding = inWs && mission.gate.ringing > 0.05 && !mission.gate.open && mission.gate.charge < 1;
  if (winding) { if (!ratchetLoop) ratchetLoop = audio.loop('ratchet', { pos: new THREE.Vector3(29.25, 0.8, 3.0), gain: 0 }); ratchetLoop?.setGain(0.35); } else if (ratchetLoop) ratchetLoop.setGain(0);
  audio.setListener(_eye, _fwd, _up); audio.update();
  // after the breach: only structure-borne rumble remains
  const vacuum = zone === 'theater' && state.get('breached');
  if (vacuum) { if (!rumbleLoop) rumbleLoop = audio.loop('rumble', { gain: 0 }); rumbleLoop.setGain(0.16 + event.shake * 0.4); } else if (rumbleLoop) rumbleLoop.setGain(0);
}
const tNow = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (mode === 'play') updatePlay(dt);
  for (const z of Object.values(zones)) z.update(mode === 'play' ? dt : 0, time);
  lighting.update(dt, time);
  // 
  adsK = damp(adsK, mode === 'play' && player.ads ? 1 : 0, 12, dt);
  dip = damp(dip, 0, 7, dt);
  const fov = lerp(72, 52, adsK); if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
  const sh = mode === 'play' ? event.shake : 0;
  if (mode === 'title') {
    // title: a slowly drifting fixed camera on the apron (lander + Earth + theater wall), no hands
    const tt = now * 0.001;
    camera.position.set(-27 + Math.sin(tt * 0.11) * 0.8, 1.75 + Math.sin(tt * 0.17) * 0.08, -13 + Math.cos(tt * 0.09) * 0.6);
    camera.rotation.set(0.09 + Math.sin(tt * 0.13) * 0.012, -2.54 + Math.sin(tt * 0.07) * 0.03, 0);
  } else {
    camera.position.set(player.pos.x + Math.sin(time * 61) * sh * 0.03, player.pos.y + CFG.eyeHeight - dip * 0.22 + Math.sin(time * 47) * sh * 0.03, player.pos.z);
    camera.rotation.set(player.pitch + dip * 0.035 + Math.sin(time * 53) * sh * 0.012, player.yaw + Math.sin(time * 39) * sh * 0.012, Math.sin(time * 43) * sh * 0.008);
  }
  weapon.group.visible = mode !== 'title';
  const v = lighting.view;
  vHemi.color.copy(v.sky); vHemi.groundColor.copy(v.ground); vHemi.intensity = v.hemi; vKey.color.copy(v.key); vKey.intensity = v.keyI;
  renderer.autoClear = true; renderer.render(scene, camera);
  renderer.autoClear = false; renderer.clearDepth(); renderer.render(viewScene, viewCam);
  input.endFrame();
  requestAnimationFrame(frame);
}

window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  camera.aspect = viewCam.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix(); viewCam.updateProjectionMatrix();
});

// ---------------------------------------------------------------- read-only debug telemetry (no skip / cheat interface)
window.__GAME_DEBUG__ = () => Object.freeze({
  state: mode,
  position: [player.pos.x, player.pos.y, player.pos.z].map((v) => +v.toFixed(3)),
  look: { yaw: +player.yaw.toFixed(4), pitch: +player.pitch.toFixed(4) },
  zone,
  weaponMode: weapon.mode,
  ammo: weapon.ammo,
  thread: +weapon.thread.toFixed(2),
  reloading: weapon.reloading,
  tether: { active: tether.active, kind: tether.kind, reeling: tether.reeling },
  objective: mission.objective,
  sub: mission.sub,
  act: mission.act,
  checkpoint: state.checkpoint,
  puzzleState: {
    gateOpen: mission.gate.open, charge: +mission.gate.charge.toFixed(3), plate: mission.gate.plate, plugged: mission.gate.plugged, ringing: +mission.gate.ringing.toFixed(3),
    workshopCart: { s: +ctx.carts.byId.workshop.s.toFixed(3), bags: ctx.carts.byId.workshop.bags, mass: ctx.carts.totalMass(ctx.carts.byId.workshop) },
    blockerCart: { s: +ctx.carts.byId.blocker.s.toFixed(3) },
    airlockPlate: !!ctx.carts.plate('airlockPlate')?.down,
    bells: Object.fromEntries(ctx.bells.bells.map((b) => [b.id, +b.amp.toFixed(3)])),
    bladders: Object.fromEntries(ctx.bladders.list.map((b) => [b.id, { vol: +b.vol.toFixed(2), punctured: b.punctured, lit: b.lit, vent: b.vent?.id || null, socket: b.socket?.id || null, husk: b.husk }])),
  },
  eventPhase: event.phase, eventProgress: +event.progress.toFixed(3), eventS: +event.s.toFixed(2), ending: ending.active, seated: !!state.get('seated'), breached: !!state.get('breached'),
  grounded: player.grounded,
  speed: +player.speed2D().toFixed(3),
  stats: { time: +state.time.toFixed(1), pins: state.pinsFired, threads: state.threadsFired, fails: state.fails, secret: !!state.get('foundSecret') },
  render: { calls: renderer.info.render.calls, tris: renderer.info.render.triangles },
});

if (DEV) window.__game = { player, camera, world, zones, lighting, weapon, tether, ctx, mission, state, renderer, scene, audio, input, restoreCheckpoint, hud, screens, event, ending, sky };

$('screen-loading')?.classList.remove('is-on');
screens.show('title');
requestAnimationFrame(frame);
