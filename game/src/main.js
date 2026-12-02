// Verge Racers: boot and the one loop.
// Screens: title, car select, track select, garage, countdown, racing, paused, results.
// ?seed=N fixes the track landmarks. ?shot=title|race|night|finish stages that scene
// instead of running the loop, paints it and sets window.__shotReady for a screenshot.

import { CARS, TRACKS, PAINTS, UPGRADES, carStats, carPhysics, RACE_LAPS } from './data.js';
import { buildTrack } from './track.js';
import { createRace, stepRace, fmtTime, fmtTimeShort, PHASE_COUNTDOWN, PHASE_RACING, PHASE_FINISHED } from './race.js';
import { createRenderer } from './render.js';
import { createAudio } from './audio.js';
import { createInput, ACTION_CONFIRM, ACTION_PAUSE, ACTION_RESET } from './input.js';
import { loadSave, saveCredits, saveUpgrades, savePaints, saveSelection, saveMuted, recordBest, carUpgrades, carPaint } from './save.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 7;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);
const audio = createAudio();
const save = loadSave();
audio.setMuted(save.muted);

let screen = 'title';
let mode = 'race';
let track = buildTrack(TRACKS[0], seed);
let race = null;
let camX = 1400; let camY = 1000; let zoom = 0.9;
let titleAngle = 0;
let lastCountShown = 4;
let hudTick = 0;

const $ = (id) => document.getElementById(id);

function announce(message) { status.textContent = message; }

/** The six grid cars: the selected car first, then five rivals in a fixed order. */
function gridCarDefs() {
  const picked = CARS.find((c) => c.id === save.selectedCar) ?? CARS[0];
  return [picked, ...CARS.filter((c) => c.id !== picked.id)];
}

function gridPaints(defs) {
  return defs.map((c, i) => {
    if (i === 0) {
      const paint = PAINTS.find((p) => p.id === carPaint(save, c.id));
      return paint?.color ?? c.color;
    }
    return c.color;
  });
}

function startRace() {
  const trackDef = TRACKS.find((t) => t.id === save.selectedTrack) ?? TRACKS[0];
  track = buildTrack(trackDef, seed);
  const defs = mode === 'timeattack' ? [gridCarDefs()[0]] : gridCarDefs();
  const phys = defs.map((c) => carPhysics(c, carUpgrades(save, c.id), trackDef.grip));
  race = createRace(track, defs, phys, gridPaints(defs), mode, seed);
  if (mode === 'timeattack') {
    race.previousBest = save.bestLaps[`${trackDef.id}:timeattack:lap`] ?? Infinity;
  }
  race.onLap = (lap, lapTime) => {
    audio.lap();
    flash(lap >= RACE_LAPS ? 'FINAL LAP' : `LAP ${lap}`);
  };
  race.onFinish = (results) => {
    audio.fanfare();
    saveCredits(save, save.credits + results.credits);
    recordBest(save, trackDef.id, mode, results.bestLap, results.totalTime);
    showResults(results);
  };
  lastCountShown = 4;
  screen = 'racing';
  showScreen('racing');
  announce(`${trackDef.name}. ${mode === 'race' ? 'Race against five rivals' : 'Time attack'}. ${RACE_LAPS} laps.`);
}

function resetPlayer() {
  if (!race) return;
  const player = race.cars[0];
  const p = track.raw[player.sample];
  player.x = p[0]; player.y = p[1];
  player.angle = Math.atan2(track.ty[player.sample], track.tx[player.sample]);
  player.speed = 0; player.steer = 0;
  player.progress = player.sample * track.ds + (player.lap - 1) * track.length;
}

function flash(text) {
  const el = $('hud-msg');
  el.textContent = text;
  el.classList.add('show');
  window.setTimeout(() => el.classList.remove('show'), 1400);
}

/* ---------------- screens ---------------- */

const SCREENS = ['title', 'cars', 'tracks', 'garage', 'help', 'racing', 'pause', 'results'];

function showScreen(name) {
  screen = name;
  for (const s of SCREENS) {
    const el = $(`screen-${s}`);
    if (el) el.classList.toggle('hidden', s !== name);
  }
  $('hud').classList.toggle('hidden', name !== 'racing' && name !== 'pause');
  if (name === 'title') renderTitleMeta();
}

function renderTitleMeta() {
  $('title-credits').textContent = `${save.credits} credits`;
  const bests = TRACKS.map((t) => {
    const total = save.bestTotals[`${t.id}:race:total`];
    return total ? `${t.name}: ${fmtTime(total)}` : null;
  }).filter(Boolean);
  $('title-bests').textContent = bests.length > 0 ? `Best race totals — ${bests.join('  ·  ')}` : 'No races finished yet — pick a car and go.';
}

function specBar(label, value) {
  const pct = Math.round((value / 10) * 100);
  return `<div class="spec"><span>${label}</span><div class="bar"><div style="width:${pct}%"></div></div><b>${value.toFixed(1)}</b></div>`;
}

function renderCarSelect() {
  const wrap = $('car-grid');
  wrap.innerHTML = '';
  for (const car of CARS) {
    const stats = carStats(car, carUpgrades(save, car.id));
    const paint = PAINTS.find((p) => p.id === carPaint(save, car.id));
    const color = paint?.color ?? car.color;
    const card = document.createElement('button');
    card.className = `card car-card${save.selectedCar === car.id ? ' selected' : ''}`;
    card.innerHTML = `
      <span class="car-swatch" style="background:${color}"></span>
      <span class="card-title">${car.name}</span>
      <span class="card-sub">${car.maker}</span>
      ${specBar('Top speed', stats.topSpeed)}
      ${specBar('Accel', stats.accel)}
      ${specBar('Handling', stats.handling)}
      ${specBar('Grip', stats.grip)}
      <span class="card-blurb">${car.blurb}</span>`;
    card.addEventListener('click', () => {
      save.selectedCar = car.id;
      saveSelection(save);
      audio.click();
      renderCarSelect();
    });
    wrap.appendChild(card);
  }
}

function renderTrackSelect() {
  const wrap = $('track-grid');
  wrap.innerHTML = '';
  for (const t of TRACKS) {
    const bestLap = save.bestLaps[`${t.id}:${mode}:lap`];
    const bestTotal = save.bestTotals[`${t.id}:${mode}:total`];
    const card = document.createElement('button');
    card.className = `card track-card${save.selectedTrack === t.id ? ' selected' : ''}`;
    card.innerHTML = `
      <span class="track-chip" style="background:${t.sky};color:${t.time === 'night' ? '#fff' : '#223'}">${t.biome.toUpperCase()} · ${t.weather.toUpperCase()} · ${t.time.toUpperCase()}</span>
      <span class="card-title">${t.name}</span>
      <span class="card-sub">${t.lengthLabel} · ${t.laps} laps · grip ${Math.round(t.grip * 100)}%</span>
      <span class="card-blurb">${t.blurb}</span>
      <span class="card-best">Best lap ${bestLap ? fmtTime(bestLap) : '—'} · Best total ${bestTotal ? fmtTime(bestTotal) : '—'}</span>`;
    card.addEventListener('click', () => {
      save.selectedTrack = t.id;
      saveSelection(save);
      audio.click();
      renderTrackSelect();
    });
    wrap.appendChild(card);
  }
  $('btn-start-race').textContent = mode === 'race' ? 'START RACE — 6 CARS, 3 LAPS' : 'START TIME ATTACK — SOLO, 3 LAPS';
}

function renderGarage() {
  const car = CARS.find((c) => c.id === save.selectedCar) ?? CARS[0];
  $('garage-car-name').textContent = car.name;
  $('garage-credits').textContent = `${save.credits} credits`;
  const ups = carUpgrades(save, car.id);
  const list = $('upgrade-list');
  list.innerHTML = '';
  for (const [key, up] of Object.entries(UPGRADES)) {
    const level = ups[key];
    const maxed = level >= up.max;
    const cost = maxed ? null : up.costs[level];
    const row = document.createElement('div');
    row.className = 'upgrade-row';
    row.innerHTML = `
      <div><b>${up.name} Lv ${level}/${up.max}</b><span>${up.desc}</span></div>
      <button class="btn small" ${maxed || save.credits < cost ? 'disabled' : ''}>${maxed ? 'MAX' : `BUY — ${cost} cr`}</button>`;
    row.querySelector('button').addEventListener('click', () => {
      if (save.credits < cost) { audio.denied(); return; }
      save.credits -= cost;
      ups[key] += 1;
      saveCredits(save, save.credits);
      saveUpgrades(save);
      audio.buy();
      renderGarage();
    });
    list.appendChild(row);
  }
  const paints = $('paint-list');
  paints.innerHTML = '';
  for (const p of PAINTS) {
    const b = document.createElement('button');
    b.className = `paint-swatch${carPaint(save, car.id) === p.id ? ' selected' : ''}`;
    b.style.background = p.color ?? car.color;
    b.title = p.name;
    b.textContent = p.name;
    b.addEventListener('click', () => {
      save.paints[car.id] = p.id;
      savePaints(save);
      audio.click();
      renderGarage();
    });
    paints.appendChild(b);
  }
}

function showResults(results) {
  const body = $('results-body');
  body.innerHTML = '';
  for (const row of results.rows) {
    const tr = document.createElement('tr');
    if (row.isPlayer) tr.className = 'you';
    tr.innerHTML = `<td>${row.position}</td><td><span class="dot" style="background:${row.color}"></span>${row.name}${row.isPlayer ? ' (YOU)' : ''}</td><td>${fmtTime(row.time)}</td><td>${row.bestLap ? fmtTime(row.bestLap) : '—'}</td>`;
    body.appendChild(tr);
  }
  $('results-title').textContent = mode === 'race'
    ? (results.playerPosition === 1 ? '🏆 YOU WIN!' : `FINISHED ${results.playerPosition}${['st', 'nd', 'rd'][results.playerPosition - 1] ?? 'th'}`)
    : 'TIME ATTACK COMPLETE';
  $('results-credits').textContent = `+${results.credits} credits earned`;
  $('results-best').textContent = `Best lap ${fmtTime(results.bestLap)} · Total ${fmtTime(results.totalTime)}`;
  showScreen('results');
  announce(`Finished ${results.playerPosition} of ${results.rows.length}. ${results.credits} credits earned.`);
}

/* ---------------- HUD ---------------- */

function updateHud() {
  if (!race) return;
  const player = race.cars[0];
  $('hud-lap').textContent = `LAP ${Math.max(1, Math.min(player.lap, RACE_LAPS))}/${RACE_LAPS}`;
  $('hud-pos').textContent = race.mode === 'race' ? `${player.position ?? 1}/6` : 'SOLO';
  $('hud-time').textContent = fmtTimeShort(race.time);
  $('hud-best').textContent = race.bestLap ? `BEST ${fmtTime(race.bestLap)}` : 'BEST —';
  $('hud-speed').textContent = `${Math.round(Math.abs(player.speed) * 2.2)}`;
  $('hud-speed-unit').textContent = 'km/h';
  $('hud-track').textContent = `${track.def.name} · ${mode === 'race' ? 'RACE' : 'TIME ATTACK'}`;
  const tower = $('pos-tower');
  if (race.order && hudTick % 15 === 0) {
    tower.innerHTML = race.order.map((c) => `<div class="${c === player ? 'you' : ''}"><span class="dot" style="background:${c.color}"></span>${c.position}. ${c.def.name}</div>`).join('');
  }
}

function updateCountdown() {
  if (!race || race.phase !== PHASE_COUNTDOWN) {
    $('countdown').classList.add('hidden');
    return;
  }
  const el = $('countdown');
  el.classList.remove('hidden');
  const n = Math.ceil(race.countdown - 0.6);
  const shown = n > 0 ? String(n) : 'GO!';
  if (shown !== String(lastCountShown)) {
    lastCountShown = shown;
    el.textContent = shown;
    el.classList.toggle('go', shown === 'GO!');
    audio.countBeep(shown === 'GO!');
  }
}

/* ---------------- loop ---------------- */

function frame(now) {
  requestAnimationFrame(frame);
  accumulator += Math.min((now - last) / 1000, MAX_FRAME);
  last = now;
  const input = createInputOnce();
  while (accumulator >= STEP) {
    stepGame(input, STEP);
    accumulator -= STEP;
  }
  drawFrame(now / 1000);
}

let last = performance.now();
let accumulator = 0;
let inputSingleton = null;
function createInputOnce() {
  if (!inputSingleton) inputSingleton = createInput();
  return inputSingleton;
}

function stepGame(input, dt) {
  const actions = input.takeActions();
  if (actions & ACTION_PAUSE) {
    if (screen === 'racing' && race && race.phase !== PHASE_FINISHED) {
      screen = 'pause';
      showScreen('pause');
      audio.engine(0, false);
      announce('Paused.');
      return;
    }
    if (screen === 'pause') {
      showScreen('racing');
      announce('Racing.');
    }
  }
  if (screen !== 'racing' || !race) return;
  if (actions & ACTION_RESET) resetPlayer();
  const drive = input.drive();
  stepRace(race, drive, dt);
  const player = race.cars[0];
  if (player.skidding || (player.offroad && Math.abs(player.speed) > 12)) {
    renderer.addSkid(player.x - Math.cos(player.angle) * 9, player.y - Math.sin(player.angle) * 9, player.angle);
  }
  if (player.skidding) audio.scrape(); else audio.stopScrape();
  audio.engine(Math.min(1, Math.abs(player.speed) / 90), race.phase === PHASE_RACING);
  hudTick += 1;
  if (hudTick % 4 === 0) updateHud();
  updateCountdown();
}

function drawFrame(time) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) renderer.resize(w, h, dpr);
  let cx; let cy; let z;
  if (screen === 'title' || screen === 'cars' || screen === 'tracks' || screen === 'garage' || screen === 'help') {
    titleAngle += 0.0004;
    const b = track.bounds;
    cx = (b.minX + b.maxX) / 2 + Math.cos(titleAngle) * 300;
    cy = (b.minY + b.maxY) / 2 + Math.sin(titleAngle) * 200;
    z = Math.min(w / (b.maxX - b.minX), h / (b.maxY - b.minY)) * 0.92;
  } else if (race) {
    const player = race.cars[0];
    cx = player.x + Math.cos(player.angle) * 40;
    cy = player.y + Math.sin(player.angle) * 40;
    z = 0.94;
  } else {
    cx = camX; cy = camY; z = zoom;
  }
  const cars = race ? race.cars : [];
  renderer.draw({
    w, h, camX: cx, camY: cy, zoom: z, track,
    cars, race, ghost: race?.ghost ?? null, time,
  });
}

/* ---------------- wiring ---------------- */

function bindButtons() {
  $('btn-race').addEventListener('click', () => { audio.unlock(); audio.click(); mode = 'race'; renderCarSelect(); showScreen('cars'); });
  $('btn-timeattack').addEventListener('click', () => { audio.unlock(); audio.click(); mode = 'timeattack'; renderCarSelect(); showScreen('cars'); });
  $('btn-garage').addEventListener('click', () => { audio.unlock(); audio.click(); renderGarage(); showScreen('garage'); });
  $('btn-help').addEventListener('click', () => { audio.unlock(); audio.click(); showScreen('help'); });
  $('btn-mute').addEventListener('click', () => {
    save.muted = !save.muted;
    saveMuted(save);
    audio.setMuted(save.muted);
    $('btn-mute').textContent = save.muted ? '🔇 SOUND OFF' : '🔊 SOUND ON';
  });
  $('btn-cars-next').addEventListener('click', () => { audio.click(); renderTrackSelect(); showScreen('tracks'); });
  $('btn-cars-back').addEventListener('click', () => { audio.click(); showScreen('title'); });
  $('btn-tracks-back').addEventListener('click', () => { audio.click(); renderCarSelect(); showScreen('cars'); });
  $('btn-start-race').addEventListener('click', () => { audio.unlock(); audio.click(); startRace(); });
  $('btn-garage-back').addEventListener('click', () => { audio.click(); showScreen('title'); });
  $('btn-help-back').addEventListener('click', () => { audio.click(); showScreen('title'); });
  $('btn-resume').addEventListener('click', () => { audio.click(); showScreen('racing'); });
  $('btn-restart').addEventListener('click', () => { audio.click(); startRace(); });
  $('btn-quit').addEventListener('click', () => { audio.click(); audio.engine(0, false); showScreen('title'); });
  $('btn-again').addEventListener('click', () => { audio.click(); startRace(); });
  $('btn-results-menu').addEventListener('click', () => { audio.click(); showScreen('title'); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === 'racing' && race && race.phase !== PHASE_FINISHED) {
      showScreen('pause');
      announce('Paused.');
    }
  });
  window.addEventListener('pointerdown', () => audio.unlock(), { once: true });
}

/* ---------------- shot mode ---------------- */

function runShot(name) {
  const scene = stageShot(name);
  track = scene.track;
  race = scene.race;
  if (scene.screen === 'title') {
    showScreen('title');
  } else if (scene.screen === 'results') {
    showResults(race.results);
  } else {
    showScreen('racing');
    updateHud();
  }
  let painted = 0;
  function paint() {
    drawFrame(performance.now() / 1000);
    painted += 1;
    if (painted < 3) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

if (shot) {
  window.__shotMode = true;
  bindButtons();
  runShot(shot);
} else {
  bindButtons();
  $('btn-mute').textContent = save.muted ? '🔇 SOUND OFF' : '🔊 SOUND ON';
  showScreen('title');
  announce('Verge Racers. Pick race or time attack, choose a car and a track.');
  requestAnimationFrame((t) => { last = t; requestAnimationFrame(frame); });
}

// Exposed for playtesting.
window.__verge = {
  get screen() { return screen; },
  get race() { return race; },
  get save() { return save; },
  startRace, showScreen, renderCarSelect, renderTrackSelect, renderGarage,
};
