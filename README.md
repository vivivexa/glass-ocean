# GLASS OCEAN: a space exploration game

[![make.fun bounty](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/vivivexa/glass-ocean/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/vivivexa/glass-ocean/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

Pilot the submersible rover **PELAGIC-9** through the ocean hidden under the ice shell of **Vessa**, an ice moon circling a ringed gas giant. Ping your sonar to chart seven named sites — Ember Vent, the Sunken Gate, Crystal Reef, the Wreck of the Meridian, Kelp Cathedral, the Glass Eel Nest, and The Deep Heart — sample twelve discoveries, and read each clue to choose your next route. Oxygen is your budget: every site quotes its O₂ cost, every dive is a decision about how far is too far. Return to ice holes to refill and refit your rover with sample cores, ride the depth currents, dodge glass eels in the dark, and finish the survey at the beating heart of the trench.

## How to play

- **WASD / arrow keys** — swim. Thrust answers instantly; drift and zone currents carry you, so routes are flown, not teleported.
- **SPACE** — sonar ping. The expanding ring charts named sites inside sonar range.
- **Hold E** beside a site — sample a discovery. Each find lands a discovery card and a log clue that re-aims your next move (a bearing, a current warning, a predator note).
- **Ice holes** — surface stations under the landers: O₂ refills, and the refit bay trades sample cores for Sonar Range, O₂ Tank, Thruster, Lamp, and Hull upgrades (keys 1–5).
- **Mouse** — aims the lamp; click sets a waypoint marker.
- **P** pause · **R** restart · **Enter** launch from the refit bay.

Watch the HUD: O₂ percentage and drain rate, samples n/12, depth and zone, hull, the nearest charted site with its O₂-to-reach quote and the O₂-to-return quote, the survey chart filling in as you explore, and the expedition log. Zero O₂ or zero hull ends the dive in a surface rescue. Secure all 12 discoveries — ending at The Deep Heart — to complete the survey.

## Modes

- `?seed=N` — deterministic ocean scatter and run (default seed 1).
- `?auto=1` — autopilot demo: the rover pings, samples, refits, and runs home on low O₂ by itself.
- `?fast=1` — accelerated simulation for playtesting.
- `?shot=cover|refit|deep|chart` — staged screenshot states.

## Run it

```
node serve.ts
```

Then open http://localhost:8080. No build step, no libraries, no network requests: every visual is drawn on canvas and every sound is synthesized with WebAudio at runtime.

## Structure

One task per file under `game/src/`: `config` (all tuning), `state`, `world-map`, `rover-physics`, `sonar`, `oxygen`, `sampling`, `upgrades`, `creatures`, `discovery-log`, `chart-minimap`, `hud`, `render-ocean`, `render-rover`, `screens`, `audio`, `input`, `shots`, `autopilot`, and `loop`.

## License

MIT — see [LICENSE](LICENSE).
