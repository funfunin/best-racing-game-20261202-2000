// Verge Racers: car physics and the AI drivers.
// A car is a point with a heading and a speed; the road decides how much grip it gets.

import { nearestSample, pointAt, curveAhead, ROAD_HALF } from './track.js';

export const CAR_LENGTH = 26;
export const CAR_WIDTH = 13;

/** Create a car state at a start-grid slot behind the start line. */
export function createCar(carDef, phys, track, slot, color) {
  const back = 26 + slot * 30;
  const lat = (slot % 2 === 0 ? -1 : 1) * 18;
  const p = pointAt(track, 0, -back, lat);
  return {
    def: carDef, phys, color,
    x: p.x, y: p.y, angle: Math.atan2(p.ty, p.tx),
    speed: 0, steer: 0, drift: 0,
    sample: 0, lateral: lat, progress: -back, lap: 1,
    finished: false, finishTime: null, bestLap: null, lapStart: 0, lastLapTime: null,
    offroad: false, skidding: false, lapFlash: 0,
  };
}

/** One physics step. `input` is { throttle, brake, steer, handbrake } in -1..1. */
export function stepCar(car, input, track, dt) {
  const p = car.phys;
  const onRoad = Math.abs(car.lateral) <= ROAD_HALF;
  car.offroad = !onRoad;
  const grip = p.grip * (onRoad ? 1 : 0.42);
  const drag = onRoad ? 0.35 : 2.6;

  // Longitudinal: throttle accelerates toward top speed, brake sheds it fast, reverse is capped.
  if (input.throttle > 0) {
    const pull = p.accel * (1 - Math.max(0, car.speed) / p.topSpeed);
    car.speed += Math.max(0, pull) * input.throttle * dt;
  }
  if (input.brake > 0) {
    car.speed -= p.brake * input.brake * dt;
    if (car.speed < -14) car.speed = -14;
  }
  car.speed -= car.speed * drag * dt * 0.12;
  if (!input.throttle && !input.brake) car.speed -= car.speed * 0.25 * dt;
  if (Math.abs(car.speed) < 0.4 && !input.throttle && !input.brake) car.speed = 0;

  // Steering: sharper at low speed, and the handbrake breaks the rear loose.
  const speedFactor = Math.min(1, Math.abs(car.speed) / 26);
  const maxSteer = 0.62 * (1 - 0.55 * Math.min(1, Math.abs(car.speed) / p.topSpeed));
  const targetSteer = input.steer * maxSteer * speedFactor;
  car.steer += (targetSteer - car.steer) * Math.min(1, dt * 10);
  const direction = car.speed >= 0 ? 1 : -1;
  const yaw = (car.speed / 13.5) * Math.tan(car.steer) * p.steer;
  car.angle += yaw * dt * direction;
  car.x += Math.cos(car.angle) * car.speed * dt;
  car.y += Math.sin(car.angle) * car.speed * dt;

  // Drift: handbrake kills lateral grip, the car slides and leaves marks.
  car.skidding = input.handbrake && Math.abs(car.speed) > 18;
  if (car.skidding) {
    car.drift = Math.min(1, car.drift + dt * 4);
    car.speed -= car.speed * 0.35 * dt;
  } else {
    car.drift = Math.max(0, car.drift - dt * 3);
  }

  // Where on the track are we now?
  const near = nearestSample(track, car.x, car.y, car.sample);
  const delta = wrapDelta(near.index - car.sample, track.count);
  car.sample = near.index;
  car.lateral = near.lateral;
  car.progress += delta * track.ds;
  car.lap = Math.floor(car.progress / track.length) + 1;
  return car;
}

/** Signed shortest difference between two sample indices on the loop. */
export function wrapDelta(d, count) {
  if (d > count / 2) return d - count;
  if (d < -count / 2) return d + count;
  return d;
}

/** An AI driver: chases a point ahead on the racing line, brakes for corners. */
export function aiDrive(car, track, skill, raceTime, playerProgress) {
  const look = 34 + Math.min(90, Math.abs(car.speed) * 1.1);
  // Each AI has a favourite line: a slow sine across the road so they do not all stack.
  const lane = Math.sin((car.progress / 220) + car.lanePhase) * 16 + car.laneBias;
  const target = pointAt(track, car.sample, look, lane);
  const dx = target.x - car.x;
  const dy = target.y - car.y;
  const want = Math.atan2(dy, dx);
  let diff = want - car.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const steer = Math.max(-1, Math.min(1, diff * 2.4));

  // Corner speed: slow for the bend ahead, faster on the straight.
  const bend = curveAhead(track, car.sample, 150);
  const cornerSpeed = Math.min(car.phys.topSpeed, 46 / Math.sqrt(Math.max(0.0004, bend)) * 0.9);
  let targetSpeed = Math.min(car.phys.topSpeed * skill.topFactor, cornerSpeed);
  // Rubber band: keep the field close so a race stays a race.
  const gap = playerProgress - car.progress;
  if (gap > 160) targetSpeed *= 1.05;
  else if (gap < -260) targetSpeed *= 0.96;
  // A little human wobble: AI drivers sometimes brake a touch late.
  if (raceTime > 4 && ((raceTime * 1000 + car.wobbleSeed) % 17000) < 500) targetSpeed *= 0.86;

  const throttle = car.speed < targetSpeed ? 1 : 0;
  const brake = car.speed > targetSpeed * 1.06 ? 1 : 0;
  return { throttle, brake, steer, handbrake: false };
}

/** Stamp AI personality onto a car. */
export function makeAiPersonality(index, seed) {
  const rnd = (((seed * 2654435761) ^ (index * 40503)) >>> 0) / 4294967296;
  return {
    topFactor: 0.90 + rnd * 0.09,
    laneBias: (rnd - 0.5) * 22,
    lanePhase: rnd * Math.PI * 2,
    wobbleSeed: Math.floor(rnd * 9000),
  };
}
