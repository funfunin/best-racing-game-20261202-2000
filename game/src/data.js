// Verge Racers: the cars, tracks, upgrades and paints.
// Every car, track and number here is original, drawn and tuned for this game.

/** Six cars, each with a different job on the road. Speed is top speed (km/h), accel is 0-100 time feel, grip is corner hold. */
export const CARS = [
  {
    id: 'comet', name: 'Comet Sprint', maker: 'Verge Works', body: 'hatch',
    color: '#e5484d', accent: '#ffd166',
    topSpeed: 196, accel: 7.2, handling: 7.4, grip: 7.6,
    blurb: 'The all-rounder. Quick everywhere, scary nowhere.',
  },
  {
    id: 'falcon', name: 'Falcon GT', maker: 'Halcyon Motors', body: 'gt',
    color: '#2f6fed', accent: '#e8f1ff',
    topSpeed: 214, accel: 6.1, handling: 6.8, grip: 6.9,
    blurb: 'A long-legged grand tourer. Fastest on the straights, wide in the slow stuff.',
  },
  {
    id: 'badger', name: 'Badger Rally', maker: 'Mudline Co.', body: 'rally',
    color: '#3fa34d', accent: '#f4f1de',
    topSpeed: 182, accel: 8.4, handling: 8.8, grip: 9.2,
    blurb: 'Mud flaps and manners. Grips when the rain turns the road to soup.',
  },
  {
    id: 'wasp', name: 'Wasp Dart', maker: 'Stingworks', body: 'openwheel',
    color: '#f2c200', accent: '#22223b',
    topSpeed: 208, accel: 9.1, handling: 9.6, grip: 8.1,
    blurb: 'An open-wheel dart. Darts through corners, hates standing water.',
  },
  {
    id: 'rhino', name: 'Rhino Hauler', maker: 'Ironhide Trucks', body: 'pickup',
    color: '#e07b39', accent: '#2b2d42',
    topSpeed: 178, accel: 6.4, handling: 6.2, grip: 7.8,
    blurb: 'A pickup with a stubborn streak. Slow to turn, impossible to push around.',
  },
  {
    id: 'ibis', name: 'Ibis Coupe', maker: 'Lagoon Auto', body: 'coupe',
    color: '#8e6fd8', accent: '#ff8fab',
    topSpeed: 201, accel: 8.9, handling: 7.9, grip: 7.3,
    blurb: 'A purple coupe that launches like it is late for something.',
  },
];

/** Paint jobs any car can wear in the garage. */
export const PAINTS = [
  { id: 'factory', name: 'Factory', color: null },
  { id: 'sunset', name: 'Sunset', color: '#ff6b35' },
  { id: 'lagoon', name: 'Lagoon', color: '#06a8a0' },
  { id: 'midnight', name: 'Midnight', color: '#232946' },
  { id: 'lime', name: 'Lime', color: '#a3e635' },
  { id: 'rose', name: 'Rose', color: '#ff5d8f' },
  { id: 'gold', name: 'Gold', color: '#d4a017' },
];

/** Four tracks, four worlds. Control points are the closed loop the road follows. */
export const TRACKS = [
  {
    id: 'shores', name: 'Sunny Shores', biome: 'coast', weather: 'sunny', time: 'day',
    laps: 3, grip: 1.0, lengthLabel: '3.9 km',
    points: [[420, 620], [900, 360], [1600, 300], [2200, 460], [2520, 820], [2400, 1320], [1980, 1620], [1380, 1760], [780, 1600], [440, 1180]],
    blurb: 'A breezy coastal circuit. Sea on the left, sand on the right, one nasty chicane by the lighthouse.',
    ground: '#e8d8a8', groundAlt: '#dfc98f', sea: '#3fa7c9', sky: '#bfe3f2',
  },
  {
    id: 'mosswood', name: 'Mosswood Rain', biome: 'forest', weather: 'rain', time: 'day',
    laps: 3, grip: 0.82, lengthLabel: '4.2 km',
    points: [[620, 920], [1000, 500], [1520, 660], [1920, 400], [2420, 700], [2320, 1220], [1900, 1520], [1300, 1420], [900, 1660], [500, 1300]],
    blurb: 'Rain hammering a forest loop. Grip is low, puddles lie in the braking zones, the trees never end.',
    ground: '#4a7a44', groundAlt: '#3f6b3b', sky: '#8fa3a8',
  },
  {
    id: 'dunes', name: 'Ember Dunes', biome: 'desert', weather: 'clear', time: 'dusk',
    laps: 3, grip: 0.95, lengthLabel: '4.6 km',
    points: [[520, 820], [1120, 420], [1820, 520], [2420, 920], [2620, 1420], [2000, 1720], [1180, 1620], [600, 1300]],
    blurb: 'A desert run at dusk. Long sweepers, long shadows, and sand that eats speed if you stray.',
    ground: '#d9a05b', groundAlt: '#cf9248', sky: '#f2a65e',
  },
  {
    id: 'frostpeak', name: 'Frostpeak Night', biome: 'snow', weather: 'snow', time: 'night',
    laps: 3, grip: 0.78, lengthLabel: '4.0 km',
    points: [[720, 720], [1420, 420], [2120, 620], [2520, 1020], [2220, 1520], [1500, 1720], [900, 1520], [560, 1120]],
    blurb: 'A mountain pass after dark. Snow, hairpins, and only your headlights to read the road.',
    ground: '#dfe8f2', groundAlt: '#cfdbe9', sky: '#0d1b2e',
  },
];

/** Garage upgrades. Each level is bought per car, with credits won in races. */
export const UPGRADES = {
  engine: { name: 'Engine', desc: '+8% top speed per level', costs: [150, 300, 500], max: 3 },
  tires: { name: 'Tires', desc: '+10% grip per level', costs: [120, 250, 450], max: 3 },
  aero: { name: 'Aero', desc: '+6% acceleration and handling per level', costs: [140, 280, 480], max: 3 },
};

/** Credits paid out by finishing position in a race. */
export const RACE_PAYOUT = [300, 220, 170, 130, 100, 80];
export const TIME_ATTACK_PAYOUT = 120;
export const TIME_ATTACK_RECORD_BONUS = 150;

export const RACE_LAPS = 3;

/** Stat bars shown on the car select screen (0-10 scale). */
export function carStats(car, upgrades) {
  const eng = upgrades?.engine ?? 0;
  const tir = upgrades?.tires ?? 0;
  const aer = upgrades?.aero ?? 0;
  return {
    topSpeed: Math.min(10, (car.topSpeed / 214) * 10 * (1 + 0.08 * eng)),
    accel: Math.min(10, car.accel * (1 + 0.06 * aer)),
    handling: Math.min(10, car.handling * (1 + 0.06 * aer)),
    grip: Math.min(10, car.grip * (1 + 0.10 * tir)),
  };
}

/** Effective driving numbers for a car with upgrades, in game units. */
export function carPhysics(car, upgrades, trackGrip) {
  const eng = upgrades?.engine ?? 0;
  const tir = upgrades?.tires ?? 0;
  const aer = upgrades?.aero ?? 0;
  const topKmh = car.topSpeed * (1 + 0.08 * eng);
  return {
    topSpeed: topKmh / 2.2, // km/h -> world units per second (display uses *2.2)
    accel: 34 * (car.accel / 7.2) * (1 + 0.06 * aer),
    brake: 62,
    grip: (car.grip / 7.6) * (1 + 0.10 * tir) * trackGrip,
    steer: (car.handling / 7.4) * (1 + 0.06 * aer),
  };
}
