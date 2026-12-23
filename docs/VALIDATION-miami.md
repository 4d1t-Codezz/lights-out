# Real vs simulated: Miami Grand Prix

The simulated lap is driven by a test driver through the same physics the player gets, with traction control and ABS on.
Real data: OpenF1 telemetry from 2026 qualifying. Lap and sector times are against pole; speeds and braking points are the median of the fastest 12 laps.

The car itself was tuned at Yas Marina. For this circuit the wing level and some of the battery use were set from these same real laps, so part of the match is a fit.

## Lap time (s)

|  | Real | Sim | Difference |
|---|---|---|---|
| Lap | 87.80 | 87.77 | -0.03 |
| Sector 1 | 29.74 | 29.82 | +0.07 |
| Sector 2 | 33.43 | 33.45 | +0.02 |
| Sector 3 | 24.62 | 24.50 | -0.12 |

## Minimum corner speed (km/h), average miss 6.9

| Corner | Real | Sim | Difference |
|---|---|---|---|
| Top speed | 343 | 341 | -2 |
| T1 | 96 | 102 | +6 |
| T8 | 129 | 131 | +2 |
| T11 | 91 | 93 | +2 |
| T12 | 100 | 109 | +9 |
| T14 | 90 | 81 | -9 |
| T16 | 74 | 84 | +10 |
| T17 | 69 | 78 | +10 |

## Braking point (m from the finish line), average miss 21.7 (2 of 5 could not be measured)

Positive means the sim brakes later.

| Corner | Real | Sim | Difference |
|---|---|---|---|
| T1 | 266 | 236 | -30 |
| T8 | NaN | 1504 | NaN |
| T11 | 2995 | 2978 | -17 |
| T14 | NaN | 3402 | NaN |
| T17 | 4764 | 4746 | -18 |

## Speed round the lap (km/h), average miss 10.0

| Metres | Real | Sim | Difference |
|---|---|---|---|
| 0 | 272 | 289 | +17 |
| 250 | 304 | 331 | +27 |
| 500 | 160 | 166 | +7 |
| 750 | 258 | 258 | +0 |
| 1000 | 275 | 313 | +38 |
| 1250 | 253 | 229 | -25 |
| 1500 | 231 | 239 | +8 |
| 1750 | 178 | 185 | +8 |
| 2000 | 292 | 295 | +3 |
| 2250 | 332 | 325 | -7 |
| 2500 | 341 | 320 | -21 |
| 2750 | 328 | 319 | -9 |
| 3000 | 303 | 306 | +3 |
| 3250 | 111 | 114 | +3 |
| 3500 | 95 | 99 | +4 |
| 3750 | 227 | 225 | -1 |
| 4000 | 305 | 310 | +5 |
| 4250 | 336 | 341 | +5 |
| 4500 | 337 | 334 | -3 |
| 4750 | 320 | 329 | +8 |
| 5000 | 144 | 151 | +7 |
| 5250 | 265 | 276 | +11 |

Peak braking 5.5 g, peak cornering 5.2 g. Battery used 10.8 MJ, recovered 7.0 MJ.
