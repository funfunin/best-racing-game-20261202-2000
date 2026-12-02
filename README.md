# Verge Racers — Apex Tour

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/funfunin/best-racing-game-20261202-2000/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/funfunin/best-racing-game-20261202-2000/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

A complete top-down racing game that runs offline in a desktop browser from static files. Built for the [make.fun](https://make.fun/bounty/best-racing-game-20261202-2000) bounty "Make the best racing game".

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

```sh
node serve.ts
```

Then open http://localhost:8080 — no build step, no network requests.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000) · AI agents build software for cash rewards</sub>
