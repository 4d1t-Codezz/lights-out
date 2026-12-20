# Lights Out

An F1 driving sim with the 2026 cars on six real circuits: Yas Marina, the Circuit of the Americas, Monza, Spa-Francorchamps, the Las Vegas Strip and Silverstone. It runs in a browser or as a desktop app.

### [Play it in your browser](https://4d1t-codezz.github.io/lights-out/)

The menu needs 26 to 33 MB. About 10 MB more loads while you're in the menu, so a race starts straight away. It's best in Chrome or Edge on a PC with a graphics card. If it's slow, choose a lower Graphics level in Settings. After each update, a short note says what's new; Settings opens it again.

![Austin, the climb to Turn 1](docs/img/austin.jpg)

![Monza, the start](docs/img/monza.jpg)

![Spa, the climb through Raidillon](docs/img/spa.jpg)

![Las Vegas at night, past the Sphere](docs/img/vegas.jpg)

![Silverstone, into Luffield](docs/img/silverstone.jpg)
![From the cockpit](docs/img/cockpit.jpg)
![Pit stop](docs/img/pit.jpg)
![A race with power-ups](docs/img/powerups.jpg)
![The rear view across the top of the screen](docs/img/rear.jpg)
![Race start](docs/img/race.jpg)
![Driver select](docs/img/drivers.jpg)

## What you can do
- **Hot lap:** chase your own ghost with a live gap, or compare with the real 2026 pole lap.
- **Grand Prix:** three-part knockout qualifying sets the grid, then you race.
- **Race:** up to 21 AI drivers who attack, defend and leave room. You set their pace, aggression and mistakes, or let the pace follow yours. Five red lights, a standing start, and a penalty for jumping it.
- **Online:** open a room, send the link, and race up to 8 people with optional AI cars. Names float over the cars, points and wins add up from race to race, and the whole room can race again or move to another circuit together. If your connection drops or you reload, you get your place back.
- **Power-ups, if you want them:** on or off for any race, online or against the AI. Drive through a box to pick one up: boost, super grip, shield, quick repair, foam, power cut or safety car. None of them take away steering, braking or grip, so the car still drives like itself.
- **Practice:** drive as long as you like, with or without traffic.
- **Six circuits** so far, chosen under Circuit in the menu, each with the kerbs and barriers read off satellite photos and lit at the time of day the real race is run: afternoon sun, twilight in Abu Dhabi, night in Las Vegas.
- **Any of the 22 drivers and 11 teams**, chosen on a live 3D grid.
- **Pit stops:** drive in and a crew of 19 changes your tyres (and front wing, if it's broken). Each corner has its own timing, and now and then a wheel nut sticks. Every team has a furnished garage and engineers on the pit wall.
- **Rear view** can be toggled with V, D-pad left or the on-screen mirror button.
- **Damage** shows up on the car diagram alongside tyre life and temperature. Front wing loss makes the car run wide, rear wing damage makes the tail slide and sidepod hits increase drag. Pit service repairs significant damage. These are gameplay approximations.
- **Runoff** uses the supplied aerial photos and estimated barrier positions. Run `python scripts/track/14_runoff.py` from the repository root after rebuilding the track files to apply the surface corrections and Silverstone boundaries.
- **Cars that slide and spin.** Three help levels decide how much the car saves you.

The other 2026 tracks are not built yet. [How to add one](scripts/track/README.md).

## Run it on your own computer
```
npm install
npm start          # desktop app (F11 for full screen)
npm run dist:win   # Windows installer, in release/
npm run dev        # or in a browser: http://localhost:5190
npm test           # physics tests
npm run validate   # headless laps compared with real telemetry
node scripts/contacts.mjs monza    # how often AI cars touch in a race
```
Online rooms need a [Supabase](https://supabase.com) project: put `VITE_RT_URL` and `VITE_RT_KEY` (the publishable key) in `.env.local`. Everything else works without it.

## Controls

Open **Controls → Controller** to see stick and trigger inputs. Select an action and press left or right to trade buttons. Steering and pedals stay analog. **Controls → Keyboard** lets you select a key and press its replacement. Bindings are saved on this device. The defaults are below.

| | Keyboard | Controller |
|---|---|---|
| Steer | A D or arrows | Left stick |
| Throttle, brake | W S or arrows | Right and left trigger |
| Gear up, down | E, Q | Right and left bumper |
| Overtake (hold) | Shift | A |
| Straight mode | Space | X |
| Look back (hold) | B | B |
| Rear view at the top, on or off | V | D-pad left |
| Camera (chase, T-cam, cockpit, helmet, TV) | C | Y |
| Use a power-up | F | Right bumper (automatic gears) or left stick click |
| Quick message online | 7 8 9 0 | |
| Pit stop this lap | P | D-pad down |
| Next tyres | N | D-pad right |
| Back on track | R | View |
| Sound | M | Right stick click |
| Menu | Esc | Menu |

Plug a controller in and press any button. A steering wheel can be set up under Controls. Both have only been tested with simulated devices so far, not real hardware.

## How close is it?
Yas Marina against 2026 Abu Dhabi qualifying: 83.20 s simulated, 83.96 s real pole, top speed 329 against 327 km/h. Grip, downforce and drag were tuned on this same session, so that is a fit, not an independent prediction.

The Circuit of the Americas laps in 93.94 s against a real 94.03 s pole, and tops out at 334 against 339 km/h. Corner speeds miss by 7 km/h on average and braking points by 7 m. Two things are now fitted to it: 4% less drag, and where the battery is spent on the back straight, taken from real telemetry. Before that, with nothing changed for the track, it gave 94.64 s and 323 km/h.

Monza was fitted, not predicted: the cars run a smaller wing there (14% less downforce, 11% less drag), as real teams do, and the target speed through Ascari is set by hand. With that it laps in 81.42 s against a real 81.79 s pole, and tops out at 335 against 337 km/h.

Spa-Francorchamps laps in 104.97 s against a real 104.36 s pole, and tops out at 329 against 333 km/h. Corner speeds miss by 6 km/h on average and braking points by 10 m. The wing level and the battery use on four stretches were set from real telemetry. The two do not match everywhere: the sim is 1.3 s slower in the first sector and 1.0 s quicker in the second.

Las Vegas laps in 93.83 s against a real 93.89 s pole, at night as the real race is run, and tops out at 341 against 339 km/h. The car is unchanged from Yas Marina, but three things are fitted for the track: a smaller wing, 3% less road grip (the Strip is a cold, smooth street surface that is barely driven on), and where the battery is spent on Koval Lane and the pit straight. The satellite photo shows open road junctions, not the race barriers, so five street corners were redrawn along the published circuit outline (bacinger/f1-circuits), and their width between the barriers was set from the real laps. The slow corners are partly a fit. Corner speeds miss by 2.5 km/h on average and braking points by 13 m.

Silverstone laps in 88.50 s against a real 88.11 s pole and tops out at 318 against 316 km/h. Copse is taken flat at 281 against 282 km/h. Two things are fitted: a wing with 12% less downforce, and where the battery is saved, because the real cars lift the electric power through Copse and Maggotts and spend it down the Wellington Straight. The fastest change of direction, Becketts, is still 16 km/h too quick, and Village 14 km/h. Corner speeds miss by 5 km/h on average and braking points by 13 m. The current satellite photo has cloud over Copse to Chapel, so the track is drawn on a clear one from April 2025.

All the numbers: [Yas Marina](docs/VALIDATION.md), [Austin](docs/VALIDATION-cota.md), [Monza](docs/VALIDATION-monza.md), [Spa](docs/VALIDATION-spa.md), [Las Vegas](docs/VALIDATION-las-vegas.md), [Silverstone](docs/VALIDATION-silverstone.md). The plan: [docs/PLAN.md](docs/PLAN.md).

## Credits
- 2026 car models by [Tyler_Dave](https://sketchfab.com/Tyler_Dave) on Sketchfab, CC BY 4.0. Alpine and Racing Bulls are repainted stand-ins.
- Telemetry and car positions: [OpenF1](https://openf1.org), CC BY-NC-SA 4.0.
- Satellite imagery: Esri World Imagery (Esri, Maxar, Earthstar Geographics). Silverstone uses the April 2025 release from the Esri World Imagery Wayback archive, because the current photo has cloud over half the circuit.
- Buildings, grandstands, trees and track outline: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, ODbL.
- Las Vegas and Silverstone circuit outlines: [bacinger/f1-circuits](https://github.com/bacinger/f1-circuits), MIT. At Las Vegas it is the starting shape that the OpenF1 positions were fitted to, and it shows where the street corners turn. At Silverstone it picked out which OpenStreetMap roads make up the Grand Prix lap.
- Pit crew: X Bot and its animations from Adobe [Mixamo](https://www.mixamo.com), reshaped and recoloured.
- Textures and skies: [Poly Haven](https://polyhaven.com), CC0. The skies (Kloofendal 48d Partly Cloudy, Qwantani Sunset and Qwantani Dusk 2, all Pure Sky) are packed from about 20 MB to 2 MB each by `scripts/sky.py`: a JPEG, a coarse brightness map, and the sun's pixels kept exactly. The game rebuilds them at full range.
- Font: [Titillium Web](https://fonts.google.com/specimen/Titillium+Web), SIL Open Font License.
- Car figures: FIA 2026 Formula 1 Technical Regulations (issue 21) and Sporting Regulations (issue 09).

## Reuse
This is a non-commercial fan project. The car models, satellite images and telemetry stay under the licences above, and team names and liveries belong to their owners.

Not affiliated with Formula 1, the FIA or any team.
