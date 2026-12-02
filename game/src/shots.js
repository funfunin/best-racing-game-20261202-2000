// Verge Racers: the screenshot scenes behind ?shot=title|race|night|finish.
// Each one plays the real rules forward from a fresh race for a fixed number of steps,
// the player steered by the same AI that drives the opponents, so the frame is what a
// real game looks like and the same seed always gives the same frame.

import { buildTrack } from './track.js';
import { CARS, TRACKS, carPhysics } from './data.js';
import { createRace, stepRace, PHASE_RACING } from './race.js';
import { aiDrive } from './physics.js';

const STEP = 1 / 60;
const RACE_SECONDS = 42;
const NIGHT_SECONDS = 38;
const FINISH_SECONDS = 400;

/** Pick the six grid cars for a shot: the player car first, then five rivals. */
function gridCars(playerId) {
  const player = CARS.find((c) => c.id === playerId) ?? CARS[0];
  const rest = CARS.filter((c) => c.id !== player.id);
  return [player, ...rest];
}

function runRace(trackDef, playerId, mode, seconds, seed) {
  const track = buildTrack(trackDef, seed);
  const cars = gridCars(playerId);
  const phys = cars.map((c) => carPhysics(c, { engine: 1, tires: 1, aero: 1 }, trackDef.grip));
  const race = createRace(track, cars, phys, cars.map((c) => c.color), mode, seed);
  const player = race.cars[0];
  player.lanePhase = 0.7; player.laneBias = 6; player.wobbleSeed = 1234;
  player.aiSkill = { topFactor: 0.97, laneBias: 6, lanePhase: 0.7, wobbleSeed: 1234 };
  let steps = 0;
  const maxSteps = Math.round(seconds / STEP);
  while (steps < maxSteps && race.phase !== 'finished') {
    const input = race.phase === PHASE_RACING
      ? aiDrive(player, track, player.aiSkill, race.time, player.progress)
      : { throttle: 0, brake: 0, steer: 0, handbrake: false };
    stepRace(race, input, STEP);
    steps += 1;
  }
  return { track, race };
}

/**
 * Set up the named scene and return what the UI should show:
 * { screen, track, race } — screen is 'title' | 'race' | 'results'.
 */
export function stageShot(name) {
  if (name === 'night') {
    const { track, race } = runRace(TRACKS[3], 'wasp', 'race', NIGHT_SECONDS, 7);
    return { screen: 'race', track, race };
  }
  if (name === 'finish') {
    const { track, race } = runRace(TRACKS[0], 'falcon', 'race', FINISH_SECONDS, 7);
    return { screen: race.phase === 'finished' ? 'results' : 'race', track, race };
  }
  if (name === 'race') {
    const { track, race } = runRace(TRACKS[0], 'comet', 'race', RACE_SECONDS, 7);
    return { screen: 'race', track, race };
  }
  // Title: a sunny track idling behind the menu.
  const track = buildTrack(TRACKS[0], 7);
  const cars = gridCars('comet');
  const phys = cars.map((c) => carPhysics(c, {}, TRACKS[0].grip));
  const race = createRace(track, cars, phys, cars.map((c) => c.color), 'race', 7);
  return { screen: 'title', track, race };
}
