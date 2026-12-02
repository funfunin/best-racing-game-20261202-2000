// Verge Racers: persistence. Credits, garage upgrades, paint and best laps live in
// localStorage so a player's garage survives the tab.

const PREFIX = 'verge-racers:';

function read(key, fallback) {
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Storage can be off (private windows): the garage then lasts this visit only.
  }
}

export function loadSave() {
  return {
    credits: read('credits', 400),
    upgrades: read('upgrades', {}),
    paints: read('paints', {}),
    bestLaps: read('bestLaps', {}),
    bestTotals: read('bestTotals', {}),
    selectedCar: read('selectedCar', 'comet'),
    selectedTrack: read('selectedTrack', 'shores'),
    muted: read('muted', false),
  };
}

export function saveCredits(save, credits) { save.credits = credits; write('credits', credits); }
export function saveUpgrades(save) { write('upgrades', save.upgrades); }
export function savePaints(save) { write('paints', save.paints); }
export function saveSelection(save) { write('selectedCar', save.selectedCar); write('selectedTrack', save.selectedTrack); }
export function saveMuted(save) { write('muted', save.muted); }

export function recordBest(save, trackId, mode, lapTime, totalTime) {
  const lapKey = `${trackId}:${mode}:lap`;
  const totalKey = `${trackId}:${mode}:total`;
  let lapRecord = false;
  let totalRecord = false;
  if (lapTime !== null && (save.bestLaps[lapKey] === undefined || lapTime < save.bestLaps[lapKey])) {
    save.bestLaps[lapKey] = lapTime; lapRecord = true;
  }
  if (totalTime !== null && (save.bestTotals[totalKey] === undefined || totalTime < save.bestTotals[totalKey])) {
    save.bestTotals[totalKey] = totalTime; totalRecord = true;
  }
  write('bestLaps', save.bestLaps);
  write('bestTotals', save.bestTotals);
  return { lapRecord, totalRecord };
}

export function carUpgrades(save, carId) {
  // Always return the stored object (creating it once) so upgrades bought in the
  // garage mutate the save instead of a throwaway copy.
  if (!save.upgrades[carId]) save.upgrades[carId] = { engine: 0, tires: 0, aero: 0 };
  return save.upgrades[carId];
}

export function carPaint(save, carId) {
  return save.paints[carId] ?? 'factory';
}
