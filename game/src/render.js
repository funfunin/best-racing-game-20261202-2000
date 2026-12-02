// Verge Racers: everything the eye sees. Canvas 2D, drawn fresh every frame:
// ground, the road ribbon, landmarks, cars, weather, night and the minimap.

import { ROAD_HALF } from './track.js';
import { CAR_LENGTH, CAR_WIDTH } from './physics.js';

const SKID_MAX = 420;

/** Create a renderer bound to a canvas. */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const skidMarks = [];
  let groundPattern = null;
  let groundKey = '';
  let particles = [];

  function resize(w, h, dpr) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /** Pre-render the ground texture for a track (speckles + sea/sand bands). */
  function groundFor(track) {
    const key = track.def.id;
    if (groundKey === key && groundPattern) return groundPattern;
    groundKey = key;
    const off = document.createElement('canvas');
    off.width = 512; off.height = 512;
    const g = off.getContext('2d');
    g.fillStyle = track.def.ground;
    g.fillRect(0, 0, 512, 512);
    let seed = 12345;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 2600; i += 1) {
      g.fillStyle = rnd() < 0.5 ? track.def.groundAlt : track.def.ground;
      g.globalAlpha = 0.25 + rnd() * 0.4;
      const r = 1 + rnd() * 3;
      g.beginPath(); g.arc(rnd() * 512, rnd() * 512, r, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
    groundPattern = ctx.createPattern(off, 'repeat');
    return groundPattern;
  }

  function addSkid(x, y, angle) {
    skidMarks.push({ x, y, angle, life: 1 });
    if (skidMarks.length > SKID_MAX) skidMarks.shift();
  }

  function drawTrackShape(track, strokeStyle, width) {
    ctx.beginPath();
    const { raw, count } = track;
    ctx.moveTo(raw[0][0], raw[0][1]);
    for (let i = 1; i <= count; i += 1) ctx.lineTo(raw[i % count][0], raw[i % count][1]);
    ctx.closePath();
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = width;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  function drawLandmark(lm, track) {
    ctx.save();
    ctx.translate(lm.x, lm.y);
    ctx.rotate(lm.r);
    const s = lm.s;
    if (lm.kind === 'pine' || lm.kind === 'pineSnow') {
      ctx.fillStyle = lm.kind === 'pineSnow' ? '#2e5d43' : '#2f6b33';
      for (let k = 0; k < 3; k += 1) {
        const w = (26 - k * 6) * s;
        const y = (-14 + k * 9) * s;
        ctx.beginPath(); ctx.moveTo(0, y - 12 * s); ctx.lineTo(w / 2, y + 8 * s); ctx.lineTo(-w / 2, y + 8 * s); ctx.closePath(); ctx.fill();
      }
      if (lm.kind === 'pineSnow') {
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath(); ctx.moveTo(0, -26 * s); ctx.lineTo(7 * s, -14 * s); ctx.lineTo(-7 * s, -14 * s); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#6b4a2b';
      ctx.fillRect(-2.5 * s, 10 * s, 5 * s, 8 * s);
    } else if (lm.kind === 'palm') {
      ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 4 * s;
      ctx.beginPath(); ctx.moveTo(0, 10 * s); ctx.quadraticCurveTo(4 * s, -4 * s, 0, -14 * s); ctx.stroke();
      ctx.strokeStyle = '#3f9e4d'; ctx.lineWidth = 3.4 * s; ctx.lineCap = 'round';
      for (let k = 0; k < 6; k += 1) {
        const a = (k / 6) * Math.PI * 2;
        ctx.beginPath(); ctx.moveTo(0, -14 * s); ctx.quadraticCurveTo(Math.cos(a) * 16 * s, -14 * s + Math.sin(a) * 16 * s - 4 * s, Math.cos(a) * 22 * s, -6 * s + Math.sin(a) * 10 * s); ctx.stroke();
      }
    } else if (lm.kind === 'cactus') {
      ctx.strokeStyle = '#3f8f4f'; ctx.lineWidth = 6 * s; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 12 * s); ctx.lineTo(0, -14 * s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -2 * s); ctx.lineTo(-10 * s, -2 * s); ctx.lineTo(-10 * s, -10 * s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 4 * s); ctx.lineTo(10 * s, 4 * s); ctx.lineTo(10 * s, -4 * s); ctx.stroke();
    } else if (lm.kind === 'rock') {
      ctx.fillStyle = '#8d8d8d';
      ctx.beginPath(); ctx.moveTo(-10 * s, 6 * s); ctx.lineTo(-4 * s, -8 * s); ctx.lineTo(8 * s, -6 * s); ctx.lineTo(12 * s, 6 * s); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.moveTo(-4 * s, -8 * s); ctx.lineTo(8 * s, -6 * s); ctx.lineTo(2 * s, 0); ctx.closePath(); ctx.fill();
    } else if (lm.kind === 'bush') {
      ctx.fillStyle = '#5d8a48';
      ctx.beginPath(); ctx.arc(0, 0, 10 * s, 0, Math.PI * 2); ctx.arc(8 * s, 4 * s, 7 * s, 0, Math.PI * 2); ctx.fill();
    } else if (lm.kind === 'dune') {
      ctx.fillStyle = '#e0b070';
      ctx.beginPath(); ctx.ellipse(0, 0, 22 * s, 10 * s, 0.4, 0, Math.PI * 2); ctx.fill();
    } else if (lm.kind === 'house') {
      ctx.fillStyle = '#f4ead8'; ctx.fillRect(-12 * s, -4 * s, 24 * s, 14 * s);
      ctx.fillStyle = '#c65b4e';
      ctx.beginPath(); ctx.moveTo(-15 * s, -4 * s); ctx.lineTo(0, -16 * s); ctx.lineTo(15 * s, -4 * s); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#355070'; ctx.fillRect(-4 * s, 2 * s, 8 * s, 8 * s);
    } else if (lm.kind === 'cabin') {
      ctx.fillStyle = '#7a5230'; ctx.fillRect(-13 * s, -4 * s, 26 * s, 14 * s);
      ctx.fillStyle = '#4a3220';
      ctx.beginPath(); ctx.moveTo(-16 * s, -4 * s); ctx.lineTo(0, -16 * s); ctx.lineTo(16 * s, -4 * s); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd166'; ctx.fillRect(4 * s, 1 * s, 6 * s, 6 * s);
    } else if (lm.kind === 'lighthouse') {
      ctx.fillStyle = '#f4f1de'; ctx.fillRect(-7 * s, -26 * s, 14 * s, 30 * s);
      ctx.fillStyle = '#e5484d'; ctx.fillRect(-7 * s, -18 * s, 14 * s, 6 * s); ctx.fillRect(-7 * s, -6 * s, 14 * s, 6 * s);
      ctx.fillStyle = '#2b2d42'; ctx.fillRect(-5 * s, -32 * s, 10 * s, 7 * s);
      ctx.fillStyle = 'rgba(255,240,150,0.9)'; ctx.beginPath(); ctx.arc(0, -28 * s, 4 * s, 0, Math.PI * 2); ctx.fill();
    } else if (lm.kind === 'lamp') {
      ctx.strokeStyle = '#3a3a3a'; ctx.lineWidth = 3 * s;
      ctx.beginPath(); ctx.moveTo(0, 8 * s); ctx.lineTo(0, -14 * s); ctx.stroke();
      ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(0, -16 * s, 4 * s, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  /** Draw one car from above. `ghost` draws it translucent. */
  function drawCar(car, ghost) {
    ctx.save();
    ctx.translate(car.x, car.y);
    ctx.rotate(car.angle);
    ctx.globalAlpha = ghost ? 0.35 : 1;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath(); ctx.ellipse(2, 3, CAR_LENGTH / 2 + 2, CAR_WIDTH / 2 + 2, 0, 0, Math.PI * 2); ctx.fill();
    // Wheels.
    ctx.fillStyle = '#151515';
    const w = CAR_WIDTH / 2 + 1;
    for (const [wx, wy] of [[-8, -w], [8, -w], [-8, w], [8, w]]) ctx.fillRect(wx - 4, wy - 2.5, 8, 5);
    // Body by silhouette.
    const body = car.def.body;
    ctx.fillStyle = car.color;
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (body === 'openwheel') {
      ctx.moveTo(13, -3); ctx.lineTo(9, -3); ctx.lineTo(5, -6.5); ctx.lineTo(-12, -6.5); ctx.lineTo(-13, -3);
      ctx.lineTo(-13, 3); ctx.lineTo(-12, 6.5); ctx.lineTo(5, 6.5); ctx.lineTo(9, 3); ctx.lineTo(13, 3); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = car.color; ctx.fillRect(-14, -8.5, 3.5, 17); ctx.fillRect(11, -8.5, 3.5, 17);
    } else if (body === 'pickup') {
      ctx.moveTo(12, -5); ctx.lineTo(13, -2); ctx.lineTo(13, 2); ctx.lineTo(12, 5);
      ctx.lineTo(-13, 5); ctx.lineTo(-13, -5); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(-12, -4.5, 9, 9);
    } else if (body === 'rally') {
      ctx.moveTo(13, -4); ctx.lineTo(10, -6); ctx.lineTo(-10, -6); ctx.lineTo(-13, -4);
      ctx.lineTo(-13, 4); ctx.lineTo(-10, 6); ctx.lineTo(10, 6); ctx.lineTo(13, 4); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = car.accent; ctx.fillRect(-4, -6, 8, 1.6); ctx.fillRect(-4, 4.4, 8, 1.6);
    } else {
      ctx.moveTo(13, -3.5); ctx.lineTo(10, -6); ctx.lineTo(-9, -6); ctx.lineTo(-13, -3.5);
      ctx.lineTo(-13, 3.5); ctx.lineTo(-9, 6); ctx.lineTo(10, 6); ctx.lineTo(13, 3.5); ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
    // Cockpit + nose stripe.
    ctx.fillStyle = body === 'openwheel' ? '#1d3557' : '#20242e';
    ctx.beginPath(); ctx.ellipse(1, 0, 5.5, 3.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = car.accent;
    ctx.fillRect(7, -1.2, 5, 2.4);
    // Headlights.
    ctx.fillStyle = '#fff8c9';
    ctx.fillRect(12.4, -4.5, 1.6, 2.2); ctx.fillRect(12.4, 2.3, 1.6, 2.2);
    ctx.restore();
  }

  /** The whole frame. `view` carries camera, race state and weather time. */
  function draw(view) {
    const { w, h, camX, camY, zoom, track, cars, race, ghost, time } = view;
    ctx.clearRect(0, 0, w, h);
    const def = track.def;
    // Sky-coloured backdrop, then the ground.
    ctx.fillStyle = def.sky;
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(zoom, zoom);
    ctx.translate(-camX, -camY);
    ctx.fillStyle = groundFor(track);
    ctx.fillRect(camX - w / 2 / zoom - 40, camY - h / 2 / zoom - 40, w / zoom + 80, h / zoom + 80);
    // Sea band on the coast track.
    if (def.biome === 'coast') {
      ctx.fillStyle = def.sea;
      ctx.beginPath(); ctx.ellipse(track.bounds.minX - 60, (track.bounds.minY + track.bounds.maxY) / 2, 320, (track.bounds.maxY - track.bounds.minY) * 0.75, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      for (let i = 0; i < 8; i += 1) {
        const yy = track.bounds.minY + 120 + i * 170;
        ctx.beginPath(); ctx.ellipse(track.bounds.minX - 40, yy, 60, 6, 0.3, 0, Math.PI * 2); ctx.fill();
      }
    }
    // Road ribbon: asphalt, edge lines, centre dashes.
    drawTrackShape(track, '#3c3f47', ROAD_HALF * 2);
    drawTrackShape(track, '#4a4d57', ROAD_HALF * 2 - 10);
    ctx.save();
    ctx.setLineDash([26, 30]);
    drawTrackShape(track, 'rgba(255,255,255,0.55)', 3);
    ctx.restore();
    ctx.save();
    ctx.setLineDash([]);
    drawTrackShape(track, '#f4f1de', 3);
    ctx.restore();
    // Start / finish line: checkers across the road at sample 0.
    drawFinishLine(track);
    // Landmarks.
    for (const lm of track.landmarks) drawLandmark(lm, track);
    // Skid marks.
    for (const s of skidMarks) {
      ctx.save();
      ctx.translate(s.x, s.y); ctx.rotate(s.angle);
      ctx.fillStyle = `rgba(20,20,20,${0.35 * s.life})`;
      ctx.fillRect(-7, -5.5, 14, 2.4); ctx.fillRect(-7, 3.1, 14, 2.4);
      ctx.restore();
    }
    // Ghost of the best lap.
    if (ghost) {
      const t = (race.time - (race.cars[0].lapStart ?? 0));
      const g = ghostAt(ghost, t);
      if (g) drawCar({ ...race.cars[0], x: g.x, y: g.y, angle: g.angle, color: race.cars[0].color }, true);
    }
    // Cars, furthest first so the player draws on top.
    const sorted = [...cars].sort((a, b) => (a === race?.cars?.[0] ? 1 : 0) - (b === race?.cars?.[0] ? 1 : 0));
    for (const car of sorted) drawCar(car, false);
    ctx.restore();

    // Weather + night overlays (screen space).
    if (def.weather === 'rain') drawRain(w, h, time);
    if (def.weather === 'snow') drawSnow(w, h, time);
    if (def.time === 'night') drawNight(w, h, cars[0], zoom);
    if (def.time === 'dusk') {
      ctx.fillStyle = 'rgba(255,120,40,0.07)';
      ctx.fillRect(0, 0, w, h);
    }
    // Speed lines at high speed.
    const speed = Math.abs(cars[0]?.speed ?? 0);
    if (speed > 62) {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 2;
      const n = Math.floor((speed - 62) / 6);
      for (let i = 0; i < n; i += 1) {
        const a = (i * 2.399) % (Math.PI * 2);
        const r0 = Math.min(w, h) * 0.32;
        const r1 = r0 + 26 + ((time * 900 + i * 53) % 60);
        ctx.beginPath();
        ctx.moveTo(w / 2 + Math.cos(a) * r0, h / 2 + Math.sin(a) * r0);
        ctx.lineTo(w / 2 + Math.cos(a) * r1, h / 2 + Math.sin(a) * r1);
        ctx.stroke();
      }
    }
    drawMinimap(track, cars, race, w, h);
  }

  function drawFinishLine(track) {
    const p = track.raw[0];
    const nx = -track.ty[0];
    const ny = track.tx[0];
    const cell = 10.5;
    for (let i = -4; i < 4; i += 1) {
      for (let j = 0; j < 2; j += 1) {
        ctx.fillStyle = (i + j) % 2 === 0 ? '#111' : '#fff';
        const cx = p[0] + nx * i * cell - track.tx[0] * (j - 0.5) * cell * 1.4;
        const cy = p[1] + ny * i * cell - track.ty[0] * (j - 0.5) * cell * 1.4;
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.atan2(track.ty[0], track.tx[0]));
        ctx.fillRect(-cell / 2, -cell / 2, cell, cell);
        ctx.restore();
      }
    }
    ctx.fillStyle = '#111';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.save();
    ctx.translate(p[0] + nx * (ROAD_HALF + 26), p[1] + ny * (ROAD_HALF + 26));
    ctx.rotate(Math.atan2(track.ty[0], track.tx[0]));
    ctx.fillText('START / FINISH', 0, 0);
    ctx.restore();
  }

  function ghostAt(ghost, t) {
    if (!ghost || ghost.length === 0) return null;
    let lo = 0; let hi = ghost.length - 1;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (ghost[mid].t <= t) lo = mid; else hi = mid - 1; }
    return ghost[lo];
  }

  function drawRain(w, h, time) {
    if (particles.length === 0) {
      for (let i = 0; i < 130; i += 1) particles.push({ x: Math.random(), y: Math.random(), s: 0.7 + Math.random() * 0.6 });
    }
    ctx.strokeStyle = 'rgba(190,215,235,0.5)';
    ctx.lineWidth = 1.4;
    for (const p of particles) {
      const x = ((p.x + time * 0.12 * p.s) % 1.2 - 0.1) * w;
      const y = ((p.y + time * 0.9 * p.s) % 1.1 - 0.05) * h;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 16); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(120,140,160,0.10)';
    ctx.fillRect(0, 0, w, h);
  }

  function drawSnow(w, h, time) {
    if (particles.length === 0) {
      for (let i = 0; i < 110; i += 1) particles.push({ x: Math.random(), y: Math.random(), s: 0.5 + Math.random() * 0.8 });
    }
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const p of particles) {
      const x = ((p.x + Math.sin(time * 0.7 + p.y * 20) * 0.02 + time * 0.03 * p.s) % 1.1 - 0.05) * w;
      const y = ((p.y + time * 0.16 * p.s) % 1.1 - 0.05) * h;
      ctx.beginPath(); ctx.arc(x, y, 1.6 + p.s, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawNight(w, h, player, zoom) {
    // Darkness, then a headlight cone cut out of it around the player.
    ctx.fillStyle = 'rgba(6,12,28,0.55)';
    ctx.fillRect(0, 0, w, h);
    if (!player) return;
    const px = w / 2;
    const py = h / 2;
    const cone = ctx.createRadialGradient(px, py, 20, px, py, 260);
    cone.addColorStop(0, 'rgba(255,240,180,0.30)');
    cone.addColorStop(1, 'rgba(255,240,180,0)');
    ctx.fillStyle = cone;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(player.angle);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(300, -95); ctx.lineTo(300, 95); ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = cone;
    ctx.beginPath(); ctx.arc(px, py, 260, 0, Math.PI * 2); ctx.fill();
  }

  function drawMinimap(track, cars, race, w, h) {
    const mw = 168; const mh = 112;
    const x0 = w - mw - 14; const y0 = h - mh - 14;
    const b = track.bounds;
    const sx = mw / (b.maxX - b.minX);
    const sy = mh / (b.maxY - b.minY);
    const s = Math.min(sx, sy);
    const ox = x0 + (mw - (b.maxX - b.minX) * s) / 2;
    const oy = y0 + (mh - (b.maxY - b.minY) * s) / 2;
    ctx.fillStyle = 'rgba(10,14,22,0.62)';
    ctx.beginPath(); ctx.roundRect(x0, y0, mw, mh, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1; ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i <= track.count; i += 1) {
      const p = track.raw[i % track.count];
      const x = ox + (p[0] - b.minX) * s;
      const y = oy + (p[1] - b.minY) * s;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.strokeStyle = '#f4f1de';
    ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.stroke();
    for (const car of cars) {
      const x = ox + (car.x - b.minX) * s;
      const y = oy + (car.y - b.minY) * s;
      ctx.fillStyle = car === race?.cars?.[0] ? '#ffd166' : car.color;
      ctx.beginPath(); ctx.arc(x, y, car === race?.cars?.[0] ? 5 : 3.6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 1; ctx.stroke();
    }
  }

  return { resize, draw, addSkid, drawCar };
}
