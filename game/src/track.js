// Verge Racers: the track. A closed Catmull-Rom spline through control points is
// sampled into a dense ribbon; cars find their place on it by nearest-sample lookup.

const SAMPLES_PER_SEGMENT = 26;
export const ROAD_HALF = 42;

/** Small seeded RNG (mulberry32) so each track's landmarks are stable. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Build a sampled track from a track definition. Returns points, tangents, length and helpers. */
export function buildTrack(def, seed) {
  const pts = def.points;
  const n = pts.length;
  const raw = [];
  for (let i = 0; i < n; i += 1) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    for (let j = 0; j < SAMPLES_PER_SEGMENT; j += 1) {
      const t = j / SAMPLES_PER_SEGMENT;
      const t2 = t * t;
      const t3 = t2 * t;
      raw.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  const count = raw.length;
  const cum = new Float64Array(count + 1);
  for (let i = 0; i < count; i += 1) {
    const a = raw[i];
    const b = raw[(i + 1) % count];
    cum[i + 1] = cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  const length = cum[count];
  const ds = length / count;
  const tx = new Float64Array(count);
  const ty = new Float64Array(count);
  const curve = new Float64Array(count);
  for (let i = 0; i < count; i += 1) {
    const a = raw[(i - 1 + count) % count];
    const b = raw[(i + 1) % count];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    tx[i] = dx / len;
    ty[i] = dy / len;
    const c = raw[(i - 2 + count) % count];
    const d = raw[(i + 2) % count];
    const ax = (b[0] - a[0]) / 2;
    const ay = (b[1] - a[1]) / 2;
    const bx = (d[0] - c[0]) / 4;
    const by = (d[1] - c[1]) / 4;
    curve[i] = Math.abs(ax * by - ay * bx) / Math.pow(ax * ax + ay * ay, 1.5) || 0;
  }
  return {
    def, count, length, ds, raw, tx, ty, curve,
    landmarks: makeLandmarks(def, raw, tx, ty, count, seed),
    bounds: trackBounds(raw),
  };
}

function trackBounds(raw) {
  let minX = Infinity; let minY = Infinity; let maxX = -Infinity; let maxY = -Infinity;
  for (const p of raw) {
    minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]);
    minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]);
  }
  return { minX: minX - 260, minY: minY - 260, maxX: maxX + 260, maxY: maxY + 260 };
}

/** Scatter landmarks off the road: trees, rocks, palms, cacti, houses, lamps. */
function makeLandmarks(def, raw, tx, ty, count, seed) {
  const rnd = mulberry32(seed);
  const out = [];
  const kinds = def.biome === 'forest' ? ['pine', 'pine', 'pine', 'rock', 'bush']
    : def.biome === 'desert' ? ['cactus', 'cactus', 'rock', 'dune', 'rock']
    : def.biome === 'snow' ? ['pineSnow', 'pineSnow', 'rock', 'lamp', 'pineSnow']
    : ['palm', 'palm', 'rock', 'house', 'bush'];
  for (let i = 0; i < count; i += 7) {
    if (rnd() < 0.35) continue;
    const side = rnd() < 0.5 ? -1 : 1;
    const off = ROAD_HALF + 26 + rnd() * 240;
    const x = raw[i][0] + -ty[i] * side * off + (rnd() - 0.5) * 30;
    const y = raw[i][1] + tx[i] * side * off + (rnd() - 0.5) * 30;
    out.push({ kind: kinds[Math.floor(rnd() * kinds.length)], x, y, s: 0.7 + rnd() * 0.9, r: rnd() * Math.PI * 2 });
  }
  // A lighthouse by the coast start line, a cabin by the forest one.
  if (def.biome === 'coast') out.push({ kind: 'lighthouse', x: raw[0][0] - ty[0] * -160, y: raw[0][1] + tx[0] * -160, s: 1.4, r: 0 });
  if (def.biome === 'forest') out.push({ kind: 'cabin', x: raw[0][0] + -ty[0] * 150, y: raw[0][1] + tx[0] * 150, s: 1.2, r: 0.4 });
  return out;
}

/**
 * Nearest sample to (x, y), searching a window around `hint` (the last known index).
 * Returns { index, lateral, dist } where lateral is signed distance off the centre line.
 */
export function nearestSample(track, x, y, hint) {
  const { raw, tx, ty, count } = track;
  const WINDOW = 60;
  let best = -1;
  let bestD = Infinity;
  for (let k = -WINDOW; k <= WINDOW; k += 1) {
    const i = (((hint + k) % count) + count) % count;
    const dx = x - raw[i][0];
    const dy = y - raw[i][1];
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = i; }
  }
  // If the hint was stale (teleport/reset), fall back to a full scan.
  if (bestD > 120 * 120) {
    for (let i = 0; i < count; i += 1) {
      const dx = x - raw[i][0];
      const dy = y - raw[i][1];
      const d = dx * dx + dy * dy;
      if (d < bestD) { bestD = d; best = i; }
    }
  }
  const nx = x - raw[best][0];
  const ny = y - raw[best][1];
  const lateral = nx * -ty[best] + ny * tx[best];
  return { index: best, lateral, dist: Math.sqrt(bestD) };
}

/** World position of a point `ahead` metres along the track from sample `index`, at lateral offset `lat`. */
export function pointAt(track, index, ahead, lat) {
  const i = (((index + Math.round(ahead / track.ds)) % track.count) + track.count) % track.count;
  return {
    x: track.raw[i][0] - track.ty[i] * lat,
    y: track.raw[i][1] + track.tx[i] * lat,
    tx: track.tx[i], ty: track.ty[i],
  };
}

/** Curvature ahead of a sample, averaged over a look-ahead distance. */
export function curveAhead(track, index, ahead) {
  const steps = Math.max(1, Math.round(ahead / track.ds / 4));
  let sum = 0;
  for (let k = 0; k < steps; k += 1) {
    sum += track.curve[(((index + k * 4) % track.count) + track.count) % track.count];
  }
  return sum / steps;
}
