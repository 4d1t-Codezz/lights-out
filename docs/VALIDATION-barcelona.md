# Real vs simulated: Barcelona Grand Prix

The simulated lap is driven by a test driver through the same physics the player gets, with traction control and ABS on.
Real data: OpenF1 telemetry from 2026 qualifying. Lap and sector times are against pole; speeds and braking points are the median of the fastest 12 laps.

The car itself was tuned at Yas Marina. For this circuit the wing level and some of the battery use were set from these same real laps, so part of the match is a fit.

## Lap time (s)

|  | Real | Sim | Difference |
|---|---|---|---|
| Lap | 74.68 | 74.64 | -0.04 |
| Sector 1 | 21.85 | 21.62 | -0.23 |
| Sector 2 | 30.11 | 30.52 | +0.41 |
| Sector 3 | 22.71 | 22.50 | -0.21 |

## Minimum corner speed (km/h), average miss 6.4

| Corner | Real | Sim | Difference |
|---|---|---|---|
| Top speed | 340 | 337 | -3 |
| T1 | 147 | 151 | +4 |
| T4 | 148 | 140 | -8 |
| T5 | 100 | 93 | -7 |
| T7 | 145 | 156 | +11 |
| T9 | 242 | 232 | -10 |
| T10 | 109 | 112 | +3 |
| T12 | 119 | 121 | +2 |

## Braking point (m from the finish line), average miss 13.2 (1 of 6 could not be measured)

Positive means the sim brakes later.

| Corner | Real | Sim | Difference |
|---|---|---|---|
| T1 | 707 | 700 | -7 |
| T4 | 1592 | 1582 | -10 |
| T5 | 2023 | 1994 | -29 |
| T7 | 2447 | 2432 | -15 |
| T10 | 3351 | 3346 | -5 |
| T12 | 3690 | NaN | NaN |

## Speed round the lap (km/h), average miss 8.8

| Metres | Real | Sim | Difference |
|---|---|---|---|
| 0 | 298 | 310 | +12 |
| 250 | 332 | 336 | +4 |
| 500 | 337 | 330 | -8 |
| 750 | 262 | 248 | -15 |
| 1000 | 204 | 211 | +8 |
| 1250 | 253 | 244 | -9 |
| 1500 | 289 | 304 | +15 |
| 1750 | 149 | 142 | -7 |
| 2000 | 233 | 257 | +24 |
| 2250 | 204 | 198 | -6 |
| 2500 | 190 | 182 | -8 |
| 2750 | 244 | 240 | -4 |
| 3000 | 258 | 254 | -4 |
| 3250 | 299 | 308 | +9 |
| 3500 | 118 | 112 | -6 |
| 3750 | 143 | 137 | -6 |
| 4000 | 240 | 241 | +1 |
| 4250 | 266 | 287 | +21 |
| 4500 | 269 | 268 | -0 |

Peak braking 5.7 g, peak cornering 5.3 g. Battery used 9.3 MJ, recovered 5.4 MJ.
