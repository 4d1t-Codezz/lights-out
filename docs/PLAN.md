# Lights Out: plan

An F1 driving sim: real 2026 cars, real behaviour, real circuits. 60 fps or better on an RTX 4080 Super.

## Stages (one commit or more each)
1. **One car on Yas Marina that drives right**, with real-vs-sim numbers. Then stop: screenshots, and a drive by the owner.
2. Laps, sectors, ghost, live delta, cameras (cockpit, T-cam, chase, TV) and sound.
3. AI drivers with a skill slider, practice / qualifying / race, standing start on five red lights, jump starts.
4. Menu pages and car select with a live 3D preview.
5. The rest of the 2026 calendar.

### Where it stands
Stages 1 to 4 are playable on Yas Marina, the Circuit of the Americas, Monza and Spa-Francorchamps: knockout qualifying, hot laps with a ghost, races against AI, online rooms, practice, pit stops, sound, and any driver or car.

Still to do:
- Stage 5, the other 2026 circuits. Steps in `scripts/track/README.md`.
- AI cars still touch now and then: 4 to 14 contacts per circuit over two 4-lap test races of 20 cars, most of them at Spa. They rarely pass each other at Yas Marina. `node scripts/racing.mjs <circuit> 85 0.5 0.5 4` counts it.
- Monza's old banked oval is only in the ground photo.
- Austin's top speed is 5 km/h short of the real one (334 against 339). Austin, Yas Marina and Monza lap 0.1 to 0.8 s quicker than the real pole; Spa laps 0.6 s slower.
- Spa is 1.3 s slow in sector 1 and 1.0 s quick in sector 2. Its stands and garages are generic, and its forest is thinner than the real one.
- The front wing flap is not hinged on the Haas, Williams and Alpine models.
- Kerb colours were measured from the satellite photos. The white and grey at Austin and Yas Marina are not confirmed by another source.
- Controller and wheel support has only been tried with a simulated device.

## How it fits together
| Part | Where | Notes |
|---|---|---|
| Track pipeline (offline) | `scripts/track/` | One config per circuit. Satellite + OpenStreetMap + OpenF1 in, `public/tracks/<id>/` out. |
| Physics | `src/sim/` | Plain JS, no three.js. The game, the lap-time checks and later the AI all run the same code. |
| Validation | `scripts/validate.mjs` | Drives laps headless and compares them with OpenF1 telemetry. |
| World and rendering | `src/world/`, `src/game/` | three.js, adapted from race-replay-3d. |
| Desktop app | `electron/` | Same shell and updater as the replay. |

## Track pipeline
1. OpenStreetMap gives a rough centreline.
2. Satellite tiles (0.27 m per pixel) are straightened along it, and both painted white lines are traced. That gives the true centreline and the true width at every point.
3. OpenF1's position feed gives the height. The feed follows the racing line, not the centreline, so it's also used to check our racing line.
4. Kerbs, painted run-off, grass, sand and barriers are read from the satellite colours and OpenStreetMap, as a profile across the track at every station. Each station owns its own profile, so a track that crosses over itself (Suzuka) works.
5. The racing line and speed profile are computed here, offline.

## Physics
- Rigid body on the track surface, four spinning wheels, 1000 steps a second.
- Tyres: combined slip. Grip peaks, then falls off. It depends on load, temperature, wear and surface.
- Load transfer lengthwise and sideways, plus crests and dips.
- Downforce and drag with speed squared; Corner Mode and Straight Mode.
- V6 power from the fuel-flow limit, 350 kW hybrid, 4 MJ store, harvesting. Each circuit has its own FIA limits: MJ recovered per lap, the power curve for races, qualifying and Overtake Mode, and the corners held to 250 kW in a race.
- Carbon brakes with bias and lock-ups.
- Assists: traction control, ABS, automatic gears, racing line, steering help for keyboards.

### Rules learned from the kart game
- The front has decent grip at mid and high speed, and doesn't pivot at low speed.
- Too fast into a corner means running wide, never a free slow-down.
- Walls are never free brakes.
- Simple and driveable first. Add detail only when it improves the feel or the numbers.

## Checking against reality
Lap time, sector times, top speed, minimum speed in every corner and braking points, against OpenF1 telemetry from the 2026 qualifying session. Results live in `docs/VALIDATION.md`.

## Licences
Public, non-commercial fan project. Every source and its licence is credited in the README; OpenF1 data is CC BY-NC-SA 4.0.
