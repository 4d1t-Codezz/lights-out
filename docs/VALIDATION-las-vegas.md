# Real vs simulated: Las Vegas Grand Prix

The simulated lap is driven by a test driver through the same physics the player gets, with traction control and ABS on.
Real data: OpenF1 telemetry from 2026 qualifying. Lap and sector times are against pole; speeds and braking points are the median of the fastest 12 laps.

The car itself was tuned at Yas Marina and is unchanged here. The satellite photo shows open road junctions, not the race barriers, so five street corners were redrawn along the published circuit outline and their width between barriers was set from these same real laps: the slow corners are partly a fit. The wing level, a road grip of 0.97 (the Strip is a cold, smooth, little-used street surface) and the battery use on two straights were also fitted to these laps.

## Lap time (s)

|  | Real | Sim | Difference |
|---|---|---|---|
| Lap | 93.89 | 93.94 | +0.05 |
| Sector 1 | 26.99 | 26.75 | -0.24 |
| Sector 2 | 32.12 | 31.93 | -0.20 |
| Sector 3 | 34.78 | 35.26 | +0.48 |

## Minimum corner speed (km/h), average miss 2.6

| Corner | Real | Sim | Difference |
|---|---|---|---|
| Top speed | 339 | 342 | +4 |
| T1 | 114 | 115 | +1 |
| T5 | 107 | 103 | -4 |
| T7 | 95 | 94 | -1 |
| T9 | 94 | 96 | +3 |
| T12 | 101 | 107 | +6 |
| T14 | 96 | 97 | +1 |

## Braking point (m from the finish line), average miss 21.8

Positive means the sim brakes later.

| Corner | Real | Sim | Difference |
|---|---|---|---|
| T1 | 151 | 128 | -23 |
| T5 | 1398 | 1404 | +6 |
| T7 | 1941 | 1892 | -49 |
| T12 | 3129 | 3104 | -25 |
| T14 | 5030 | 5036 | +6 |

## Speed round the lap (km/h), average miss 10.0

| Metres | Real | Sim | Difference |
|---|---|---|---|
| 0 | 285 | 305 | +20 |
| 250 | 155 | 139 | -16 |
| 500 | 212 | 197 | -14 |
| 750 | 269 | 272 | +3 |
| 1000 | 312 | 324 | +11 |
| 1250 | 318 | 341 | +23 |
| 1500 | 163 | 173 | +10 |
| 1750 | 233 | 243 | +9 |
| 2000 | 178 | 134 | -44 |
| 2250 | 94 | 96 | +2 |
| 2500 | 262 | 264 | +3 |
| 2750 | 284 | 293 | +9 |
| 3000 | 276 | 291 | +15 |
| 3250 | 105 | 114 | +10 |
| 3500 | 277 | 276 | -1 |
| 3750 | 325 | 326 | +1 |
| 4000 | 338 | 341 | +3 |
| 4250 | 331 | 332 | +1 |
| 4500 | 325 | 327 | +3 |
| 4750 | 323 | 324 | +1 |
| 5000 | 310 | 318 | +8 |
| 5250 | 138 | 153 | +16 |
| 5500 | 275 | 271 | -4 |
| 5750 | 308 | 291 | -16 |
| 6000 | 305 | 299 | -6 |

Peak braking 5.3 g, peak cornering 4.7 g. Battery used 10.0 MJ, recovered 6.0 MJ.
