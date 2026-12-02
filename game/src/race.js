// Verge Racers: the race itself. Laps, positions, timing, results and credits.

import { createCar, stepCar, aiDrive, makeAiPersonality } from './physics.js';
import { RACE_LAPS, RACE_PAYOUT, TIME_ATTACK_PAYOUT, TIME_ATTACK_RECORD_BONUS } from './data.js';

export const PHASE_COUNTDOWN = 'countdown';
export const PHASE_RACING = 'racing';
export const PHASE_FINISHED = 'finished';

/** Start a race or time attack. `cars` are the car defs in grid order (player first). */
export function createRace(track, carDefs, physList, paints, mode, seed) {
  const cars = carDefs.map((def, i) => {
    const car = createCar(def, physList[i], track, i, paints[i]);
    if (i > 0) {
      const ai = makeAiPersonality(i, seed);
      car.lanePhase = ai.lanePhase;
      car.laneBias = ai.laneBias;
      car.wobbleSeed = ai.wobbleSeed;
      car.aiSkill = ai;
    }
    return car;
  });
  return {
    track, cars, mode, seed,
    phase: PHASE_COUNTDOWN,
    countdown: 3.6,
    time: 0,
    laps: RACE_LAPS,
    results: null,
    creditsEarned: 0,
    playerLapTimes: [],
    bestLap: null,
    ghost: null,          // best-lap ghost: [{t,x,y,angle}]
    ghostRecording: [],
    ghostLap: 0,
    onLap: null,          // callback(lap, time)
    onFinish: null,       // callback(results)
  };
}

/** Advance the race one fixed step. `playerInput` drives cars[0]; AI drives the rest. */
export function stepRace(race, playerInput, dt) {
  if (race.phase === PHASE_COUNTDOWN) {
    race.countdown -= dt;
    if (race.countdown <= 0) {
      race.phase = PHASE_RACING;
      race.time = 0;
      for (const c of race.cars) c.lapStart = 0;
    }
    return;
  }
  if (race.phase !== PHASE_RACING) return;
  race.time += dt;
  const player = race.cars[0];
  for (let i = 0; i < race.cars.length; i += 1) {
    const car = race.cars[i];
    if (car.finished) continue;
    const input = i === 0 ? playerInput : aiDrive(car, race.track, car.aiSkill, race.time, player.progress);
    stepCar(car, input, race.track, dt);
    // Lap bookkeeping.
    if (car.lap > (car.lastLapCounted ?? 1)) {
      const lapTime = race.time - car.lapStart;
      car.lastLapTime = lapTime;
      if (car.bestLap === null || lapTime < car.bestLap) car.bestLap = lapTime;
      car.lapStart = race.time;
      car.lastLapCounted = car.lap;
      if (i === 0) {
        race.playerLapTimes.push(lapTime);
        if (race.bestLap === null || lapTime < race.bestLap) {
          race.bestLap = lapTime;
          race.ghost = race.ghostRecording;
          race.ghostLap = car.lap - 1;
        }
        race.ghostRecording = [];
        if (race.onLap) race.onLap(car.lap, lapTime);
      }
    }
    if (car.lap > race.laps) {
      car.finished = true;
      car.finishTime = race.time;
      car.progress = race.laps * race.track.length + (car.progress - race.laps * race.track.length);
    }
  }
  // Ghost recording for the player's current lap.
  if (!player.finished && race.time - player.lapStart >= 0) {
    race.ghostRecording.push({ t: race.time - player.lapStart, x: player.x, y: player.y, angle: player.angle });
    if (race.ghostRecording.length > 3600) race.ghostRecording.shift();
  }
  // Positions: finished cars by time, then by progress.
  const order = [...race.cars].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
  order.forEach((car, i) => { car.position = i + 1; });
  race.order = order;

  // The race ends when the player finishes (AI stragglers get projected times).
  if (player.finished && race.phase === PHASE_RACING) {
    finishRace(race);
  }
}

function finishRace(race) {
  race.phase = PHASE_FINISHED;
  const player = race.cars[0];
  const rows = race.order.map((car) => ({
    name: car.def.name,
    color: car.color,
    isPlayer: car === player,
    position: car.position,
    time: car.finished ? car.finishTime : projectedTime(race, car),
    bestLap: car.bestLap,
    finished: car.finished,
  }));
  const pos = player.position;
  let credits = 0;
  if (race.mode === 'race') credits = RACE_PAYOUT[pos - 1] ?? 80;
  else {
    credits = TIME_ATTACK_PAYOUT;
    if (race.bestLap !== null && race.bestLap < (race.previousBest ?? Infinity)) credits += TIME_ATTACK_RECORD_BONUS;
  }
  race.creditsEarned = credits;
  race.results = { rows, playerPosition: pos, credits, totalTime: player.finishTime, bestLap: race.bestLap, lapTimes: race.playerLapTimes };
  if (race.onFinish) race.onFinish(race.results);
}

/** Project a still-running AI's finish time from its pace so far. */
function projectedTime(race, car) {
  const pace = car.progress / Math.max(1, race.time);
  const remaining = race.laps * race.track.length - car.progress;
  return race.time + remaining / Math.max(1, pace);
}

/** Format seconds as M:SS.mmm */
export function fmtTime(t) {
  if (t === null || t === undefined || !Number.isFinite(t)) return '--:--.---';
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}:${s.toFixed(3).padStart(6, '0')}`;
}

/** Format seconds as M:SS.m (short, for the HUD timer). */
export function fmtTimeShort(t) {
  if (t === null || t === undefined || !Number.isFinite(t)) return '--:--.-';
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}
