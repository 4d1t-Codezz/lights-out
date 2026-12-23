# Real vs simulated: Japanese Grand Prix

The simulated lap is driven by a test driver through the same physics the player gets, with traction control and ABS on.
Real data: OpenF1 telemetry from 2026 qualifying. Lap and sector times are against pole; speeds and braking points are the median of the fastest 12 laps.

The car itself was tuned at Yas Marina. For this circuit the wing level and some of the battery use were set from these same real laps, so part of the match is a fit.

## Lap time (s)

|  | Real | Sim | Difference |
|---|---|---|---|
| Lap | 88.78 | 88.72 | -0.06 |
| Sector 1 | 31.86 | 31.58 | -0.27 |
| Sector 2 | 39.44 | 39.44 | -0.00 |
| Sector 3 | 17.48 | 17.70 | +0.22 |

## Minimum corner speed (km/h), average miss 6.5

| Corner | Real | Sim | Difference |
|---|---|---|---|
| Top speed | 327 | 326 | -1 |
| T2 | 165 | 156 | -9 |
| T5 | 210 | 220 | +10 |
| T6 | 186 | 197 | +11 |
| T9 | 146 | 141 | -5 |
| T11 | 74 | 73 | -1 |
| T14 | 166 | 159 | -7 |
| T16 | 97 | 95 | -2 |

## Braking point (m from the finish line), average miss 9.5 (1 of 5 could not be measured)

Positive means the sim brakes later.

| Corner | Real | Sim | Difference |
|---|---|---|---|
| T2 | 714 | 708 | -6 |
| T9 | 2373 | 2358 | -15 |
| T11 | 2809 | 2798 | -11 |
| T14 | NaN | 3732 | NaN |
| T16 | 5282 | 5276 | -6 |

## Speed round the lap (km/h), average miss 10.4

| Metres | Real | Sim | Difference |
|---|---|---|---|
| 0 | 264 | 264 | -0 |
| 250 | 317 | 289 | -28 |
| 500 | 321 | 302 | -19 |
| 750 | 243 | 237 | -6 |
| 1000 | 220 | 225 | +5 |
| 1250 | 217 | 227 | +9 |
| 1500 | 213 | 221 | +8 |
| 1750 | 223 | 237 | +15 |
| 2000 | 275 | 292 | +17 |
| 2250 | 274 | 315 | +41 |
| 2500 | 154 | 153 | -1 |
| 2750 | 254 | 258 | +4 |
| 3000 | 152 | 134 | -18 |
| 3250 | 273 | 277 | +4 |
| 3500 | 297 | 318 | +21 |
| 3750 | 263 | 281 | +19 |
| 4000 | 168 | 164 | -4 |
| 4250 | 281 | 281 | -1 |
| 4500 | 321 | 323 | +2 |
| 4750 | 319 | 324 | +5 |
| 5000 | 294 | 281 | -13 |
| 5250 | 274 | 267 | -8 |
| 5500 | 138 | 137 | -1 |
| 5750 | 258 | 256 | -3 |

Peak braking 4.0 g, peak cornering 5.6 g. Battery used 9.1 MJ, recovered 6.6 MJ.
