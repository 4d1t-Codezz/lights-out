# Real vs simulated: Australian Grand Prix

The simulated lap is driven by a test driver through the same physics the player gets, with traction control and ABS on.
Real data: OpenF1 telemetry from 2026 qualifying. Lap and sector times are against pole; speeds and braking points are the median of the fastest 12 laps.

The car itself was tuned at Yas Marina. For this circuit the wing level and some of the battery use were set from these same real laps, so part of the match is a fit.

## Lap time (s)

|  | Real | Sim | Difference |
|---|---|---|---|
| Lap | 78.52 | 78.54 | +0.02 |
| Sector 1 | 27.50 | 26.86 | -0.63 |
| Sector 2 | 17.28 | 17.07 | -0.22 |
| Sector 3 | 33.74 | 34.61 | +0.88 |

## Minimum corner speed (km/h), average miss 7.5

| Corner | Real | Sim | Difference |
|---|---|---|---|
| Top speed | 323 | 327 | +4 |
| C1 | 285 | 275 | -10 |
| T1 | 171 | 179 | +8 |
| T3 | 103 | 102 | -1 |
| T6 | 219 | 218 | -1 |
| T9 | 234 | 244 | +10 |
| T11 | 121 | 104 | -17 |
| T12 | 220 | 210 | -9 |
| T13 | 96 | 92 | -4 |

## Braking point (m from the finish line), average miss 8.3 (2 of 6 could not be measured)

Positive means the sim brakes later.

| Corner | Real | Sim | Difference |
|---|---|---|---|
| T1 | 258 | 268 | +10 |
| T3 | 966 | 960 | -6 |
| T6 | NaN | 1810 | NaN |
| T9 | NaN | 3274 | NaN |
| T11 | 4021 | 4012 | -9 |
| T13 | 4558 | 4550 | -8 |

## Speed round the lap (km/h), average miss 11.7

| Metres | Real | Sim | Difference |
|---|---|---|---|
| 0 | 285 | 275 | -10 |
| 250 | 292 | 293 | +1 |
| 500 | 228 | 230 | +2 |
| 750 | 288 | 305 | +18 |
| 1000 | 250 | 268 | +19 |
| 1250 | 156 | 162 | +6 |
| 1500 | 250 | 264 | +14 |
| 1750 | 266 | 287 | +21 |
| 2000 | 248 | 256 | +8 |
| 2250 | 291 | 307 | +16 |
| 2500 | 316 | 321 | +5 |
| 2750 | 321 | 318 | -4 |
| 3000 | 307 | 307 | -0 |
| 3250 | 265 | 281 | +16 |
| 3500 | 248 | 257 | +10 |
| 3750 | 292 | 309 | +17 |
| 4000 | 286 | 310 | +24 |
| 4250 | 192 | 194 | +2 |
| 4500 | 225 | 227 | +1 |
| 4750 | 165 | 157 | -8 |
| 5000 | 264 | 234 | -30 |
| 5250 | 300 | 272 | -28 |

Peak braking 6.2 g, peak cornering 4.8 g. Battery used 7.9 MJ, recovered 4.8 MJ.
