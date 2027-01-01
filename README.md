# Lights Out

An F1 driving sim with the 2026 cars on the 23 real circuits of the 2026 season, from Albert Park to Yas Marina. It runs in a browser or as a desktop app.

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
- **Race:** up to 21 AI drivers who attack, defend and leave room. You set their pace, aggression and mistakes, or let the pace follow yours. Five red lights, a standing start, and stewards who watch: time is added for jumping the start, speeding in the pit lane, cutting a corner, driving into another car, and running wide once you have used up three warnings.
- **Online:** open a room, send the link, and race up to 8 people with optional AI cars. Names float over the cars, points and wins add up from race to race, and the whole room can race again or move to another circuit together. If your connection drops or you reload, you get your place back.
- **Power-ups, if you want them:** on or off for any race, online or against the AI. Drive through a box to pick one up: boost, super grip, shield, quick repair, foam, power cut or safety car. None of them take away steering, braking or grip, so the car still drives like itself.
- **Fun Mode:** the rules thrown out, alone or in a room with friends, in a car that is easy to drive: 35 % more grip, full driving help and little damage. The AI drives the normal car. More boxes, help for whoever is behind, and six wilder power-ups: swap places with the leader, turn the whole order upside down, break the front wing off the car ahead, become a wrecking ball, fire a rocket or drop oil. A shield stops anything aimed at you. The other modes don't change.
- **Practice:** drive as long as you like, with or without traffic.
- **Your own music:** the Mac app can control Spotify or Apple Music, and everywhere you can play song files from your computer.
- **23 circuits**, chosen on a globe under Circuit in the menu, which shows where each one is and is lit as the Earth is right now, each traced from satellite photos, with its real hills and lit at the time of day the real race is run: afternoon sun, twilight in Abu Dhabi, night in Las Vegas, Singapore and Qatar. Suzuka crosses over itself, Monaco has its tunnel, and Zandvoort its banked corners.
- **Any of the 22 drivers and 11 teams**, chosen on a live 3D grid.
- **Pit stops:** drive in and a crew of 19 changes your tyres (and front wing, if it's broken). Each corner has its own timing, and now and then a wheel nut sticks. Every team has a furnished garage and engineers on the pit wall.
- **Rear view** can be toggled with V, D-pad left or the on-screen mirror button.
- **Damage** shows up on the car diagram alongside tyre life and temperature. Front wing loss makes the car run wide, rear wing damage makes the tail slide and sidepod hits increase drag. Pit service repairs significant damage. These are gameplay approximations.
- **Runoff** uses the supplied aerial photos and estimated barrier positions. Run `python scripts/track/14_runoff.py` from the repository root after rebuilding the track files to apply the surface corrections and Silverstone boundaries.
- **Cars that slide and spin.** Three help levels decide how much the car saves you.

[How a circuit is built](scripts/track/README.md).

## Run it on your own computer
```
npm install
npm start          # desktop app (F11 for full screen)
npm run dist:win   # Windows installer, in release/
npm run dist:mac   # Mac app, in release/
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
| Full electric power (hold); more at high speed while Overtake Mode is lit | Shift | A |
| Straight mode | Space | X |
| Look back (hold) | B | B |
| Rear view at the top, on or off | V | D-pad left |
| Camera (chase, easy drive, T-cam, nose, cockpit, TV) | C | Y |
| Use a power-up | F | Right bumper (automatic gears) or left stick click |
| Quick message online | 7 8 9 0 | |
| Pit stop this lap | P | D-pad down |
| Next tyres | N | D-pad right |
| Back on track | R | View |
| Sound | M | Right stick click |
| Music: previous, play or pause, next | J, K, L | |
| Menu | Esc | Menu |

Plug a controller in and press any button. A steering wheel can be set up under Controls. Both have only been tested with simulated devices so far, not real hardware.

## How close is it?
One headless lap of each circuit is compared with real 2026 telemetry; the table has the numbers and each name links to the full comparison. **These are fits, not predictions.** The car's grip, downforce and drag were tuned on Abu Dhabi qualifying, and each circuit then got its own wing level from its real laps. So a lap time that matches says little by itself. Where the battery is used is not fitted: the sim plans it for the fastest lap the FIA's 2026 power rules allow on that circuit, easing off near the top speed the real cars reach. Corner speeds and braking points say more, and the table shows where they miss.

The rest of what was set by hand, or is known to be off:
- **Austin, Monza, Las Vegas, Silverstone, Spa:** at Monza the target speed through Ascari is set by hand. Las Vegas has 3% less road grip, because the Strip is a cold street that is barely driven on. Its satellite photo shows open road junctions, not the race barriers, so five corners were redrawn along the published circuit outline and widened to suit the real laps. Silverstone's photo is from April 2025, because the current one has cloud over Copse to Chapel. Becketts and Village are too quick there. At Spa the sim loses 0.7 s in the first sector and gains 1.0 s in the second.
- **Austin's surroundings:** the woods and the car parks stand where the satellite photo shows them. Which cars are parked, where people sit on the grass banks and where the marshals stand is made up.
- **Monza's surroundings:** the stands, pit building, trees and paddock stand where the map and the satellite photo show them. Heights, the podium's shape and how the old oval climbs over the track are judged by eye.
- **Monaco, Singapore, Silverstone, Suzuka, Interlagos and Yas Marina, surroundings:** buildings, stands, water and trees stand where the map and the satellite photo show them. Almost all heights, wall colours, seat colours and how full each stand is are judged by eye. No map shows the grandstands of Monaco, most of those of Singapore, or Setor D, Setor G and the Laranjinha stand at Interlagos, so their place and size are guessed.
- **The other thirteen circuits, surroundings:** buildings, mapped stands, water and trees stand where the map and the satellite photo show them. Almost all heights, wall colours, seat colours and how full each stand is are judged by eye. No map shows most of the temporary stands of Miami, Baku and Melbourne, so their place and size are guessed. The look of Madrid's pit building is guessed too, because the photo is older than the building.
- **Ground:** `python scripts/track/20_gravel.py`, `21_wet.py` and `22_shore.py` correct gravel, water and Baku's shore from the satellite photo; run them again after rebuilding the track files. `24_green_paint.py` then gives painted run-off and old concrete the grip they have, and `25_banks.py` adds the grass banks for spectators at Sepang, traced on the same photo.
- **Monaco's hairpin:** the height data is torn between the two roads there, so a planted bank with walls stands over it. `node scripts/track/19_islands.mjs` makes it solid; run it again after rebuilding the track files.
- **Las Vegas's surroundings:** the hotels stand on their mapped outlines with their real heights. Their colours and lights are judged by eye from photographs, the shows on the screens are invented, and the race's temporary grandstands are placed where there is room, because no map shows them.
- **Madrid:** its satellite photo was taken while the circuit was still being built, so much of the road comes from car positions instead of the photo. La Monumental is banked at the published 24%.
- **Zandvoort:** the total time hides sectors that cancel out, 0.6 s slow in the first and 1.0 s quick in the second. No official power sheet was found for it, so where the battery may be used is assumed. Turn 3 and the last corner are banked at the published angles.
- **Interlagos:** fitted to the second practice session, because qualifying was wet.
- **Shanghai:** the cars brake about 40 m late for Turn 9 and 25 m late for Turn 2.
- **Melbourne:** the speed through the fast Turns 9 and 10 is set by hand, because the car model alone would take them about 60 km/h too fast. Turn 11 is 17 km/h too slow.
- **Baku, Monaco, Miami and Singapore:** the walls stand where the photo shows them, or where the published layout puts them when the photo was taken outside race week.
- **Barriers and grandstands** that only go up for race week are missing where the photo shows none.

<!-- circuits:start -->
| Circuit | Real pole (s) | Simulated (s) | Real top speed (km/h) | Simulated | Corner speed, average miss (km/h) | Braking point, average miss (m) |
|---|---|---|---|---|---|---|
| [Yas Marina](docs/VALIDATION.md) | 83.96 | 83.89 | 327 | 323 | 3.9 | 10.8 |
| [Circuit of the Americas](docs/VALIDATION-cota.md) | 94.03 | 94.03 | 339 | 335 | 6.4 | 20.2 |
| [Monza](docs/VALIDATION-monza.md) | 81.79 | 81.90 | 337 | 339 | 4.1 | 5.3 |
| [Las Vegas](docs/VALIDATION-las-vegas.md) | 93.89 | 93.94 | 339 | 342 | 2.6 | 21.8 |
| [Silverstone](docs/VALIDATION-silverstone.md) | 88.11 | 88.06 | 316 | 314 | 5.1 | 15.8 |
| [Spa-Francorchamps](docs/VALIDATION-spa.md) | 104.36 | 104.32 | 333 | 330 | 8.0 | 24.2 |
| [Hungaroring](docs/VALIDATION-hungaroring.md) | 77.21 | 77.24 | 332 | 332 | 3.4 | 10.4 |
| [Red Bull Ring](docs/VALIDATION-red-bull-ring.md) | 66.11 | 66.12 | 326 | 328 | 6.5 | 15.4 |
| [Mexico City](docs/VALIDATION-mexico.md) | 76.51 | 76.50 | 350 | 350 | 6.3 | 11.0 |
| [Zandvoort](docs/VALIDATION-zandvoort.md) | 71.16 | 71.16 | 318 | 316 | 8.2 | 20.2 |
| [Barcelona](docs/VALIDATION-barcelona.md) | 74.68 | 74.64 | 340 | 337 | 6.4 | 13.2 |
| [Suzuka](docs/VALIDATION-suzuka.md) | 88.78 | 88.72 | 327 | 326 | 6.5 | 9.5 |
| [Lusail](docs/VALIDATION-lusail.md) | 81.69 | 81.60 | 327 | 322 | 4.6 | 8.3 |
| [Shanghai](docs/VALIDATION-shanghai.md) | 92.06 | 91.98 | 331 | 326 | 5.9 | 18.3 |
| [Montréal](docs/VALIDATION-montreal.md) | 72.58 | 72.55 | 331 | 329 | 5.5 | 26.8 |
| [Miami](docs/VALIDATION-miami.md) | 87.80 | 87.77 | 343 | 341 | 6.9 | 21.7 |
| [Interlagos](docs/VALIDATION-interlagos.md) | 70.76 | 70.83 | 328 | 329 | 7.2 | 18.3 |
| [Melbourne](docs/VALIDATION-melbourne.md) | 78.52 | 78.54 | 323 | 327 | 7.5 | 8.3 |
| [Sepang](docs/VALIDATION-sepang.md) | 95.13 | 94.84 | 317 | 315 | 8.7 | 19.9 |
| [Monaco](docs/VALIDATION-monaco.md) | 72.05 | 72.05 | 286 | 285 | 6.8 | 5.1 |
| [Baku](docs/VALIDATION-baku.md) | 102.53 | 102.48 | 324 | 324 | 4.9 | 17.2 |
| [Singapore](docs/VALIDATION-singapore.md) | 91.37 | 91.35 | 307 | 306 | 6.8 | 14.1 |
| [Madrid](docs/VALIDATION-madrid.md) | 91.82 | 91.77 | 332 | 326 | 7.4 | 16.7 |
<!-- circuits:end -->

The plan: [docs/PLAN.md](docs/PLAN.md).

## Credits
- 2026 car models by [Tyler_Dave](https://sketchfab.com/Tyler_Dave) on Sketchfab, CC BY 4.0. Alpine and Racing Bulls are repainted stand-ins.
- Telemetry and car positions: [OpenF1](https://openf1.org), CC BY-NC-SA 4.0.
- Satellite imagery: Esri World Imagery (Esri, Maxar, Earthstar Geographics). Silverstone uses the April 2025 release from the Esri World Imagery Wayback archive, because the current photo has cloud over half the circuit.
- Hills and mountains: [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) on AWS Open Data, by Mapzen. ArcticDEM terrain data DEM(s) were created from DigitalGlobe, Inc., imagery and funded under National Science Foundation awards 1043681, 1559691, and 1542736. Australia terrain data © Commonwealth of Australia (Geoscience Australia) 2017. Austria terrain data © offene Daten Österreichs – Digitales Geländemodell (DGM) Österreich. Canada terrain data contains information licensed under the Open Government Licence – Canada. Europe terrain data produced using Copernicus data and information funded by the European Union - EU-DEM layers. Global ETOPO1 terrain data U.S. National Oceanic and Atmospheric Administration. Mexico terrain data source: INEGI, Continental relief, 2016. New Zealand terrain data Copyright 2011 Crown copyright (c) Land Information New Zealand and the New Zealand Government (All rights reserved). Norway terrain data © Kartverket. United Kingdom terrain data © Environment Agency copyright and/or database right 2015. All rights reserved. United States 3DEP (formerly NED) and global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey.
- Buildings, grandstands, trees and track outline: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, ODbL.
- Circuit outlines used as a starting shape or a check: [bacinger/f1-circuits](https://github.com/bacinger/f1-circuits), MIT. At Las Vegas it is the starting shape that the OpenF1 positions were fitted to, and it shows where the street corners turn. At Silverstone it picked out which OpenStreetMap roads make up the Grand Prix lap.
- Banking: Zandvoort's Turn 3 and last corner from [Motorsport.com](https://www.motorsport.com/all/news/turn-3-fibonacci-angles-zandvoort-standout/6659050), La Monumental from [Madring](https://www.madring.com/en/circuit).
- Corner numbers: [MultiViewer](https://multiviewer.app).
- Pit crew: X Bot and its animations from Adobe [Mixamo](https://www.mixamo.com), reshaped and recoloured.
- Textures and skies: [Poly Haven](https://polyhaven.com), CC0. The skies (Kloofendal 48d Partly Cloudy, Qwantani Sunset, Qwantani Dusk 2, Qwantani Noon, Mud Road, Sunflowers and Kloppenheim 03, all Pure Sky) are packed from about 20 MB to 2 MB or less each by `scripts/sky.py`: a JPEG, a coarse brightness map, and the sun's pixels kept exactly. The game rebuilds them at full range.
- Wall, roof and metal textures (White Sandstone Bricks 03, White Plaster 02, Corrugated Iron 02, Grey Roof 01), the rain sky (Kloofendal Overcast, Pure Sky) and the trees (Island Tree 01 and 02, Searsia Lucida; for the forests at Spa and Monza, Fir Tree 01, Fir Sapling Medium, Tree Small 02 and Jacaranda Tree): [Poly Haven](https://polyhaven.com), CC0. The trees are far too detailed to draw live, so `node scripts/trees/bake.mjs <folder> <trees|ardennes>` photographs them into `public/tex/trees.webp`, `spray.webp` and `ardennes.webp`.
- Colours of roads, skies, walls, kerbs and painted run-off were measured on onboard pictures of each circuit. The pictures were only looked at: none is included.
- The helmets are our own designs in the colours each driver usually wears, not copies of the real ones.
- The driver's hands: "generic-hand" of [WebXR Input Profiles](https://github.com/immersive-web/webxr-input-profiles) (`@webxr-input-profiles/assets` 1.0.20), Copyright (c) 2019 Amazon, MIT License. `scripts/driver/hand.py` closes it round the wheel and thickens it to a glove; the sleeves are this project's own cloth simulation (`sleeve.py`). `pack.py` puts both into `public/models/driver.bin`.
- Spectators and marshals: [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) avatars, Copyright (c) 2020 Microsoft, MIT License. `node scripts/people/bake.mjs <folder>` poses and photographs them into `public/tex/people.webp` and `people_n.webp`.
- COTA's main grandstand and observation tower follow the published drawings by Miro Rivera Architects; the pit building was modelled by eye from photographs. No drawing or photograph is included.
- The Earth in the circuit menu: NASA [Blue Marble](https://commons.wikimedia.org/wiki/File:Blue_Marble_2002.png) (2002) by day and Black Marble by night, public domain; the night picture is the copy that comes with [three-globe](https://github.com/vasturiano/three-globe). The dotted map on the loading screen is drawn from [Natural Earth](https://www.naturalearthdata.com), public domain.
- Font: [Titillium Web](https://fonts.google.com/specimen/Titillium+Web), SIL Open Font License.
- Car figures: FIA 2026 Formula 1 Technical Regulations (issue 21) and Sporting Regulations (issue 09).
- Straight-mode zones, overtake lines and garage order: the circuit maps and pit lane drawings in the FIA's 2026 Competition Notes, one per race. Each circuit's energy limits and power curve: the FIA's 2026 Power Unit Information. The FIA files for Shanghai's and Suzuka's maps could not be found, so their zones come from press reports ([RaceFans](https://www.racefans.net/), [PlanetF1](https://www.planetf1.com/)); Zandvoort's qualifying energy limit comes from [Raceteq](https://www.raceteq.com/articles/2026/05/f1s-2026-energy-system-explained).

## Reuse
This is a non-commercial fan project. The car models, satellite images and telemetry stay under the licences above, and team names and liveries belong to their owners.

Not affiliated with Formula 1, the FIA or any team.
