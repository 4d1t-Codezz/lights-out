# Real vs simulated: Australian Grand Prix

The simulated lap is driven by a test driver through the same physics the player gets, with traction control and ABS on.
Real data: OpenF1 telemetry from 2026 qualifying. Lap and sector times are against pole; speeds and braking points are the median of the fastest 12 laps.

The car itself was tuned at Yas Marina. For this circuit the wing level and some of the battery use were set from these same real laps, so part of the match is a fit.

## Lap time (s)

|  | Real | Sim | Difference |
|---|---|---|---|
| Lap | 78.52 | 78.49 | -0.03 |
| Sector 1 | 27.50 | 26.97 | -0.53 |
| Sector 2 | 17.28 | 17.09 | -0.20 |
| Sector 3 | 33.74 | 34.44 | +0.70 |

## Minimum corner speed (km/h), average miss 12.5

| Corner | Real | Sim | Difference |
|---|---|---|---|
| Top speed | 323 | 327 | +5 |
| C1 | 285 | 275 | -10 |
| T1 | 171 | 175 | +5 |
| T3 | 103 | 101 | -2 |
| T6 | 219 | 211 | -7 |
| T9 | 234 | 276 | +42 |
| T11 | 121 | 101 | -19 |
| T12 | 220 | 209 | -11 |
| T13 | 96 | 92 | -4 |

## Braking point (m from the finish line), average miss 11.3 (2 of 6 could not be measured)

Positive means the sim brakes later.

| Corner | Real | Sim | Difference |
|---|---|---|---|
| T1 | 258 | 264 | +6 |
| T3 | 966 | 954 | -12 |
| T6 | NaN | 1800 | NaN |
| T9 | NaN | NaN | NaN |
| T11 | 4021 | 4008 | -13 |
| T13 | 4558 | 4544 | -14 |

## Speed round the lap (km/h), average miss 12.6

| Metres | Real | Sim | Difference |
|---|---|---|---|
| 0 | 285 | 275 | -10 |
| 250 | 292 | 293 | +1 |
| 500 | 228 | 231 | +3 |
| 750 | 288 | 306 | +19 |
| 1000 | 250 | 257 | +7 |
| 1250 | 156 | 160 | +4 |
| 1500 | 250 | 266 | +16 |
| 1750 | 266 | 295 | +29 |
| 2000 | 248 | 253 | +4 |
| 2250 | 291 | 306 | +15 |
| 2500 | 316 | 320 | +4 |
| 2750 | 321 | 317 | -4 |
| 3000 | 307 | 307 | -0 |
| 3250 | 265 | 299 | +34 |
| 3500 | 248 | 281 | +34 |
| 3750 | 292 | 295 | +3 |
| 4000 | 286 | 302 | +15 |
| 4250 | 192 | 194 | +1 |
| 4500 | 225 | 233 | +8 |
| 4750 | 165 | 158 | -8 |
| 5000 | 264 | 234 | -30 |
| 5250 | 300 | 272 | -28 |

Peak braking 6.1 g, peak cornering 5.5 g. Battery used 7.4 MJ, recovered 4.3 MJ.
