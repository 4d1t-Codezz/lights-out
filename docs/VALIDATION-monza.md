# Real vs simulated: Italian Grand Prix

The simulated lap is driven by a test driver through the same physics the player gets, with traction control and ABS on.
Real data: OpenF1 telemetry from 2026 qualifying. Lap and sector times are against pole; speeds and braking points are the median of the fastest 12 laps.

The car was tuned at Yas Marina only, so this is an independent check.

## Lap time (s)

|  | Real | Sim | Difference |
|---|---|---|---|
| Lap | 81.79 | 81.62 | -0.17 |
| Sector 1 | 26.82 | 27.38 | +0.56 |
| Sector 2 | 27.71 | 27.35 | -0.36 |
| Sector 3 | 27.26 | 26.89 | -0.37 |

## Minimum corner speed (km/h), average miss 5.9

| Corner | Real | Sim | Difference |
|---|---|---|---|
| Top speed | 337 | 334 | -3 |
| T1 | 70 | 68 | -2 |
| T4 | 110 | 119 | +9 |
| T6 | 207 | 199 | -8 |
| T7 | 187 | 189 | +1 |
| T8 | 197 | 204 | +7 |
| T11 | 207 | 199 | -8 |

## Braking point (m from the finish line), average miss 17.8

Positive means the sim brakes later.

| Corner | Real | Sim | Difference |
|---|---|---|---|
| T1 | 777 | 806 | +29 |
| T4 | 2022 | 2038 | +16 |
| T8 | 3839 | 3850 | +11 |
| T11 | 5051 | 5066 | +15 |

## Speed round the lap (km/h), average miss 11.8

| Metres | Real | Sim | Difference |
|---|---|---|---|
| 0 | 299 | 329 | +31 |
| 250 | 332 | 330 | -2 |
| 500 | 334 | 316 | -18 |
| 750 | 326 | 299 | -27 |
| 1000 | 86 | 87 | +1 |
| 1250 | 272 | 270 | -2 |
| 1500 | 303 | 312 | +9 |
| 1750 | 301 | 294 | -7 |
| 2000 | 303 | 282 | -21 |
| 2250 | 170 | 175 | +6 |
| 2500 | 224 | 224 | +0 |
| 2750 | 235 | 229 | -6 |
| 3000 | 240 | 244 | +4 |
| 3250 | 307 | 313 | +6 |
| 3500 | 324 | 323 | -1 |
| 3750 | 320 | 303 | -17 |
| 4000 | 201 | 211 | +10 |
| 4250 | 277 | 281 | +4 |
| 4500 | 312 | 316 | +4 |
| 4750 | 317 | 310 | -7 |
| 5000 | 315 | 294 | -20 |
| 5250 | 219 | 214 | -6 |
| 5500 | 262 | 294 | +32 |
| 5750 | 285 | 327 | +42 |

Peak braking 5.3 g, peak cornering 4.3 g. Battery used 9.0 MJ, recovered 5.1 MJ.
