# Real vs simulated: Dutch Grand Prix

The simulated lap is driven by a test driver through the same physics the player gets, with traction control and ABS on.
Real data: OpenF1 telemetry from 2026 qualifying. Lap and sector times are against pole; speeds and braking points are the median of the fastest 12 laps.

The car itself was tuned at Yas Marina. For this circuit the wing level and some of the battery use were set from these same real laps, so part of the match is a fit.

## Lap time (s)

|  | Real | Sim | Difference |
|---|---|---|---|
| Lap | 71.16 | 71.16 | +0.00 |
| Sector 1 | 24.46 | 25.09 | +0.63 |
| Sector 2 | 24.90 | 23.87 | -1.03 |
| Sector 3 | 21.81 | 22.21 | +0.40 |

## Minimum corner speed (km/h), average miss 8.2

| Corner | Real | Sim | Difference |
|---|---|---|---|
| Top speed | 318 | 316 | -1 |
| T1 | 112 | 100 | -12 |
| T3 | 134 | 135 | +1 |
| T7 | 253 | 261 | +8 |
| T9 | 119 | 125 | +7 |
| T10 | 119 | 131 | +12 |
| T12 | 93 | 94 | +1 |
| T13 | 182 | 166 | -16 |

## Braking point (m from the finish line), average miss 20.2 (1 of 6 could not be measured)

Positive means the sim brakes later.

| Corner | Real | Sim | Difference |
|---|---|---|---|
| T1 | 215 | 210 | -5 |
| T3 | 625 | 616 | -9 |
| T9 | 2169 | 2130 | -39 |
| T10 | NaN | 2406 | NaN |
| T12 | 2988 | 2952 | -36 |
| T13 | 3420 | 3408 | -12 |

## Speed round the lap (km/h), average miss 8.0

| Metres | Real | Sim | Difference |
|---|---|---|---|
| 0 | 307 | 306 | -1 |
| 250 | 276 | 250 | -26 |
| 500 | 199 | 195 | -4 |
| 750 | 186 | 184 | -2 |
| 1000 | 232 | 232 | -0 |
| 1250 | 292 | 292 | -1 |
| 1500 | 293 | 286 | -8 |
| 1750 | 254 | 261 | +6 |
| 2000 | 233 | 267 | +34 |
| 2250 | 130 | 126 | -4 |
| 2500 | 125 | 131 | +6 |
| 2750 | 257 | 260 | +4 |
| 3000 | 263 | 242 | -20 |
| 3250 | 143 | 144 | +1 |
| 3500 | 188 | 169 | -19 |
| 3750 | 264 | 266 | +2 |
| 4000 | 299 | 301 | +2 |
| 4250 | 310 | 306 | -4 |

Peak braking 5.8 g, peak cornering 5.8 g. Battery used 8.0 MJ, recovered 4.3 MJ.
