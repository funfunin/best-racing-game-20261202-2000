# Verge Racers — Apex Tour

A complete top-down racing game that runs offline in a desktop browser from static files.

**Six cars, four worlds:** pick from six original cars (Comet Sprint, Falcon GT,
Badger Rally, Wasp Dart, Rhino Hauler, Ibis Coupe), each with its own top speed,
acceleration, handling and grip. Race them on four tracks — Sunny Shores (coast),
Mosswood Rain (rainy forest), Ember Dunes (desert dusk) and Frostpeak Night
(snowy mountain at night, headlights on).

**Modes:** Race — you against five AI rivals, 3 laps, positions and a finish order.
Time Attack — solo, best lap, and your best lap's ghost car to chase.

**Garage:** win credits from race results and spend them on engine, tire and aero
upgrades per car, plus paint jobs. Progress is saved in localStorage.

## How to play

- **↑ / W** accelerate · **↓ / S** brake / reverse · **← → / A D** steer
- **Space** handbrake (drift) · **R** reset to the road · **P / Esc** pause
- Mouse for all menus.

Brake before the corner, not in it. Rain and snow cut grip — brake earlier.
Going off the road drags the car and kills speed.

## Run it

```
node serve.ts
```

Then open http://localhost:8080 — no build step, no network requests.
