# Lights Out

An F1 driving sim: 2026 cars on the real circuits. Vite, three.js and Electron.

**Private project.** Team liveries, satellite images and OpenF1's non-commercial licence mean it must not be made public as is.

**Stage 1 of 5:** one car on Yas Marina, free practice. No sound, rivals or race modes yet.

## Run it
```
npm install
npm start          # desktop app (F11 for full screen)
npm run dev        # or in a browser: http://localhost:5190
npm test           # physics tests
npm run validate   # headless laps compared with real telemetry
```

## Controls
| | Keyboard | Gamepad |
|---|---|---|
| Steer | A D or arrows | Left stick |
| Throttle, brake | W S or arrows | RT, LT |
| Gear up, down | E, Q | RB, LB |
| Overtake (hold) | Shift | A |
| Straight mode | Space | X |
| Camera | C | Y |
| Back to track | R | Back |
| Menu | Esc | Start |

T changes the time of day, H hides the readouts, 1 to 6 switch the assists. The gamepad and steering wheel mappings have not been tried on real hardware yet.

## How close is it?
Yas Marina against 2026 Abu Dhabi qualifying: 84.44 s simulated, 83.96 s real pole, top speed 323 against 327 km/h. Grip, downforce and drag were tuned on this same session, so that is a fit, not an independent prediction. All the numbers: [docs/VALIDATION.md](docs/VALIDATION.md). The plan: [docs/PLAN.md](docs/PLAN.md).

## Credits
- 2026 car models by [Tyler_Dave](https://sketchfab.com/Tyler_Dave) on Sketchfab, CC BY 4.0. Alpine and Racing Bulls are repainted stand-ins.
- Telemetry and car positions: [OpenF1](https://openf1.org), CC BY-NC-SA 4.0.
- Satellite imagery: Esri World Imagery (Esri, Maxar, Earthstar Geographics).
- Buildings, grandstands, trees and track outline: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, ODbL.
- Textures and skies: [Poly Haven](https://polyhaven.com), CC0.
- Font: [Titillium Web](https://fonts.google.com/specimen/Titillium+Web), SIL Open Font License.
- Car figures: FIA 2026 Formula 1 Technical Regulations (issue 21) and Sporting Regulations (issue 09).

Not affiliated with Formula 1, the FIA or any team.
