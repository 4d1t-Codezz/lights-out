# Real vs simulated: Las Vegas Grand Prix

The simulated lap is driven by a test driver through the same physics the player gets, with traction control and ABS on.
Real data: OpenF1 telemetry from 2026 qualifying. Lap and sector times are against pole; speeds and braking points are the median of the fastest 12 laps.

The car itself was tuned at Yas Marina and is unchanged here. The satellite photo shows open road junctions, not the race barriers, so five street corners were redrawn along the published circuit outline and their width between barriers was set from these same real laps: the slow corners are partly a fit. The wing level and a road grip of 0.97 (the Strip is a cold, smooth, little-used street surface) were also fitted to these laps.

## Lap time (s)

|  | Real | Sim | Difference |
|---|---|---|---|
| Lap | 93.89 | 93.92 | +0.03 |
| Sector 1 | 26.99 | 27.15 | +0.16 |
| Sector 2 | 32.12 | 32.16 | +0.03 |
| Sector 3 | 34.78 | 34.62 | -0.17 |

## Minimum corner speed (km/h), average miss 2.5

| Corner | Real | Sim | Difference |
|---|---|---|---|
| Top speed | 339 | 336 | -3 |
| T1 | 114 | 115 | +1 |
| T5 | 107 | 102 | -5 |
| T7 | 95 | 96 | +0 |
| T9 | 94 | 96 | +2 |
| T12 | 101 | 107 | +6 |
| T14 | 96 | 95 | -1 |

## Braking point (m from the finish line), average miss 15.4

Positive means the sim brakes later.

| Corner | Real | Sim | Difference |
|---|---|---|---|
| T1 | 151 | 140 | -11 |
| T5 | 1398 | 1420 | +22 |
| T7 | 1941 | 1928 | -13 |
| T12 | 3129 | 3108 | -21 |
| T14 | 5030 | 5040 | +10 |

## Speed round the lap (km/h), average miss 9.6

| Metres | Real | Sim | Difference |
|---|---|---|---|
| 0 | 285 | 299 | +15 |
| 250 | 155 | 141 | -14 |
| 500 | 212 | 205 | -6 |
| 750 | 269 | 278 | +9 |
| 1000 | 312 | 306 | -7 |
| 1250 | 318 | 301 | -17 |
| 1500 | 163 | 173 | +10 |
| 1750 | 233 | 230 | -4 |
| 2000 | 178 | 136 | -42 |
| 2250 | 94 | 96 | +2 |
| 2500 | 262 | 266 | +4 |
| 2750 | 284 | 296 | +12 |
| 3000 | 276 | 280 | +4 |
| 3250 | 105 | 114 | +9 |
| 3500 | 277 | 278 | +1 |
| 3750 | 325 | 323 | -2 |
| 4000 | 338 | 335 | -3 |
| 4250 | 331 | 336 | +4 |
| 4500 | 325 | 331 | +7 |
| 4750 | 323 | 325 | +3 |
| 5000 | 310 | 308 | -2 |
| 5250 | 138 | 156 | +18 |
| 5500 | 275 | 289 | +13 |
| 5750 | 308 | 323 | +15 |
| 6000 | 305 | 323 | +18 |

Peak braking 5.1 g, peak cornering 4.7 g. Battery used 8.5 MJ, recovered 4.8 MJ.
