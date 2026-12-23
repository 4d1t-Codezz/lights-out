# Real vs simulated: Mexico City Grand Prix

The simulated lap is driven by a test driver through the same physics the player gets, with traction control and ABS on.
Real data: OpenF1 telemetry from 2026 qualifying. Lap and sector times are against pole; speeds and braking points are the median of the fastest 12 laps.

The car itself was tuned at Yas Marina. For this circuit the wing level and some of the battery use were set from these same real laps, so part of the match is a fit.

## Lap time (s)

|  | Real | Sim | Difference |
|---|---|---|---|
| Lap | 76.51 | 76.50 | -0.01 |
| Sector 1 | 26.85 | 26.62 | -0.23 |
| Sector 2 | 30.03 | 29.82 | -0.21 |
| Sector 3 | 19.63 | 20.06 | +0.43 |

## Minimum corner speed (km/h), average miss 6.3

| Corner | Real | Sim | Difference |
|---|---|---|---|
| Top speed | 350 | 350 | +0 |
| T2 | 100 | 105 | +5 |
| T5 | 70 | 82 | +12 |
| T6 | 80 | 89 | +9 |
| T7 | 177 | 174 | -2 |
| T10 | 170 | 177 | +7 |
| T12 | 134 | 136 | +2 |
| T13 | 67 | 75 | +8 |
| T16 | 103 | 108 | +5 |

## Braking point (m from the finish line), average miss 11.0 (2 of 8 could not be measured)

Positive means the sim brakes later.

| Corner | Real | Sim | Difference |
|---|---|---|---|
| T2 | 1034 | 1030 | -4 |
| T5 | 1891 | 1872 | -19 |
| T6 | 2211 | NaN | NaN |
| T7 | 2516 | 2504 | -12 |
| T10 | 2900 | 2888 | -12 |
| T12 | 3504 | 3490 | -14 |
| T13 | 3745 | 3740 | -5 |
| T16 | NaN | NaN | NaN |

## Speed round the lap (km/h), average miss 4.8

| Metres | Real | Sim | Difference |
|---|---|---|---|
| 0 | 273 | 269 | -3 |
| 250 | 330 | 337 | +6 |
| 500 | 348 | 346 | -2 |
| 750 | 349 | 348 | -1 |
| 1000 | 346 | 350 | +4 |
| 1250 | 106 | 122 | +16 |
| 1500 | 231 | 230 | -1 |
| 1750 | 313 | 320 | +6 |
| 2000 | 157 | 147 | -11 |
| 2250 | 98 | 100 | +3 |
| 2500 | 252 | 255 | +3 |
| 2750 | 226 | 221 | -5 |
| 3000 | 170 | 179 | +9 |
| 3250 | 277 | 280 | +4 |
| 3500 | 330 | 332 | +2 |
| 3750 | 181 | 179 | -2 |
| 4000 | 119 | 113 | -6 |
| 4250 | 254 | 250 | -3 |

Peak braking 5.2 g, peak cornering 3.9 g. Battery used 7.7 MJ, recovered 6.7 MJ.
