# Real vs simulated: Las Vegas Grand Prix

The simulated lap is driven by a test driver through the same physics the player gets, with traction control and ABS on.
Real data: OpenF1 telemetry from 2026 qualifying. Lap and sector times are against pole; speeds and braking points are the median of the fastest 12 laps.

The car itself was tuned at Yas Marina and is unchanged here. The satellite photo shows open road junctions, not the race barriers, so five street corners were redrawn along the published circuit outline and their width between barriers was set from these same real laps: the slow corners are partly a fit. The wing level, a road grip of 0.97 (the Strip is a cold, smooth, little-used street surface) and the battery use on two straights were also fitted to these laps.

## Lap time (s)

|  | Real | Sim | Difference |
|---|---|---|---|
| Lap | 93.89 | 93.83 | -0.07 |
| Sector 1 | 26.99 | 26.93 | -0.06 |
| Sector 2 | 32.12 | 32.31 | +0.18 |
| Sector 3 | 34.78 | 34.59 | -0.20 |

## Minimum corner speed (km/h), average miss 2.5

| Corner | Real | Sim | Difference |
|---|---|---|---|
| Top speed | 339 | 341 | +2 |
| T1 | 114 | 115 | +1 |
| T5 | 107 | 102 | -5 |
| T7 | 95 | 95 | -0 |
| T9 | 94 | 96 | +3 |
| T12 | 101 | 108 | +7 |
| T14 | 96 | 95 | -0 |

## Braking point (m from the finish line), average miss 13.0

Positive means the sim brakes later.

| Corner | Real | Sim | Difference |
|---|---|---|---|
| T1 | 151 | 134 | -17 |
| T5 | 1398 | 1406 | +8 |
| T7 | 1941 | 1932 | -9 |
| T12 | 3129 | 3110 | -19 |
| T14 | 5030 | 5042 | +12 |

## Speed round the lap (km/h), average miss 10.3

| Metres | Real | Sim | Difference |
|---|---|---|---|
| 0 | 285 | 309 | +24 |
| 250 | 155 | 140 | -15 |
| 500 | 212 | 203 | -9 |
| 750 | 269 | 276 | +8 |
| 1000 | 312 | 301 | -11 |
| 1250 | 318 | 321 | +3 |
| 1500 | 163 | 174 | +11 |
| 1750 | 233 | 221 | -12 |
| 2000 | 178 | 135 | -43 |
| 2250 | 94 | 96 | +2 |
| 2500 | 262 | 265 | +4 |
| 2750 | 284 | 302 | +18 |
| 3000 | 276 | 277 | +0 |
| 3250 | 105 | 114 | +10 |
| 3500 | 277 | 278 | +1 |
| 3750 | 325 | 323 | -2 |
| 4000 | 338 | 336 | -2 |
| 4250 | 331 | 340 | +9 |
| 4500 | 325 | 340 | +16 |
| 4750 | 323 | 321 | -2 |
| 5000 | 310 | 305 | -5 |
| 5250 | 138 | 155 | +18 |
| 5500 | 275 | 289 | +14 |
| 5750 | 308 | 314 | +7 |
| 6000 | 305 | 318 | +13 |

Peak braking 5.4 g, peak cornering 4.6 g. Battery used 9.1 MJ, recovered 5.3 MJ.
