# Adding a circuit

Each step reads the one before. Raw downloads go to `data-raw/<id>/` (not committed); what the game needs goes to `public/tracks/<id>/`.

1. `python scripts/track/0_laps.py <id> <meeting_key>`: the quickest 2026 qualifying laps from OpenF1.
2. Write `scripts/track/circuits/<id>.json`. Copy `cota.json` (pits on the left, no tunnel) or `yas-marina.json` (pits on the right, tunnel).
3. `1_fetch.py`: map data and satellite photo. `2_edges.py`: both painted edges, so the true centreline and width.
4. `3_section.py`: kerbs, run-off, barriers, height. `4_line.py`: first racing line. `5_build.py`: packs the game files.
5. `node 6_line.mjs <id>`: shapes the line with the game's own car and patches `track.json`. Run it again after every `5_build.py`.
6. `7_real.py`: puts the real laps on the track. `8_scenery.py`: stands, buildings, trees. `15_land.py`: hills and mountains from open height data, fitted to the road's own heights; it prints how well the two agree, which is an independent check of the road's rise and fall. `node 9_pit.mjs <id>`: pit lane.
7. `node 12_pole.mjs <id>` for the ghost, `node 11_ai.mjs <id>` for AI qualifying times, `python 13_previews.py <id>` for the small photos the web version shows first.
8. Add the circuit to `src/world/places.js` and its corners to `scripts/validate.mjs`, then run `node scripts/validate.mjs <id>`.

Once steps 1 to 3 look right, `bash scripts/track/build.sh <id>` runs everything from step 4 on.

## Building many circuits at once

This is how the circuits after the first six were made.

1. `python new.py` writes a first config from the published outline and the timing data. Then `0_laps.py` and `1_fetch.py`.
2. `2_edges.py`, then `look.py <id> <from> <to> [metres each side] --zero`: the photo unrolled along the road with the traced edges on it. Read the finish line, the start line and the front of the pole slot off it into `photo`, and trace edges, kerbs, walls and the pit lane where the machine got them wrong.
3. `bash all.sh <id> [edges|place|section|fitline|scenery|check]` runs the rest from that step on. Every step's output is in `data-raw/<id>/log/`. `auto.py` works out the finish line, grid, corners and straight-mode zones; `fit.mjs` sets wing and grip so the lap agrees with real qualifying.
4. Look at the whole lap again with `look.py`, now with kerbs, barriers and the pit lane drawn, before calling it done.

`gate.sh <pool> <n> <command>` queues heavy steps, so any number can be asked for without running the computer out of memory. `data-raw/.pause` holds new work back, `data-raw/.stop` refuses it.

Ways to check a circuit:
- `python fia.py <id> <pdf>` lays the built road over the FIA's own circuit map and says how far apart they are. It also reads off the straight-mode zones, the overtake lines, the timing lines and the pit lane, and draws them in `data-raw/<id>/fia.jpg`. The map is in the "Competition Notes" among the event documents on fia.com. Shanghai and Suzuka had none for 2026.
- Laps x official length - official race distance is how far the start line lies past the finish line. It is a check, not proof: Mexico's published figure belongs to an older grid.
- `node scripts/validate.mjs <id>` compares the lap with the 12 fastest real ones. A corner fewer than half of them brake hard for has no braking point.

Things that go wrong:
- The colours that mean grass, gravel or run-off in the photo differ per circuit. Set `classes` in the config and look at the check picture.
- Where the finish line is comes from timing data and the photo together. The position feed runs some metres off.
- The first gantry in the list carries the start lights, so it must be the one just past the grid.
- Run `node scripts/contacts.mjs <id>` to count AI contact, and `TRACK=<id> node scripts/race.mjs 20 4` to see a whole AI race without graphics. Cars parked in one place mean a fault in the pit entry.

Options added for Monza and Spa, in the circuit's json:

- `narrow`: `[side, from, to, full width]` where the edge trace jumped to an outer line on the grass. Always draw the traced edges over the straightened photo before trusting a lap time: a road 5 m too wide gives the racing line a shortcut.
- `wing`: `[downforce, drag]` relative to the normal wing, for low-downforce circuits.
- `grip`: road grip relative to a normal circuit (Las Vegas 0.97: cold, smooth, little-used street surface). Leave it out unless corner speeds are off at both slow and fast corners.
- `wayback`: an older Esri World Imagery release number, for a circuit whose current photo is clouded. The list of releases is at `s3-us-west-2.amazonaws.com/config.maptiles.arcgis.com/waybackconfig.json`. Check that the older photo still shows the current layout and surface, and trace the edges on whichever photo shows the white lines best (see the note in `silverstone.json`).
- `careful`: `[from, to, factor]` lowers the target speed through a corner. Use it last, once the widths are right.
- `edge`: `[side, [[s, offset], ...]]` sets the edge of the road by hand where painted run-off hides it (Raidillon).
- `wallPath`: `[side, [[distance from the finish, metres beyond the edge], ...]]` traces the barriers by hand. `kerbs`: `[[side, from, to, width], ...]` lists the kerbs by hand; `paint` gives their 2 or 4 colours and the metres per colour. Both replace what the photo suggests.
- The pit `wall` must be no closer to the track than the barrier in the check picture. If the lane overlaps the barrier, the barrier is cut away as if it were the pit entry.
- In `src/world/places.js`: `roofs` (a pattern of the stands that have a roof, drawn flat), `masts` (floodlights stay up in daylight), `bluePaint` (bluish run-off is paint, not shadow), `warmPaint` (yellow and red run-off keeps its colour).
- `wallTrace`: like `wallPath` but in metres from the centreline, read straight off the unrolled photo. `edgeFix`: `[side, from, to, metres]` moves the painted edge out (+) or in (-) where step 2 followed the wrong line.
- `divide`: walls between two roads of the lap that run side by side; `23_divide.py` builds them after `5_build.py` (see its first lines). `test/shortcuts.test.mjs` finds the places that need one.
- `pit.level`: two distances in metres from the lap's road; nearer than the first the pit lane lies at the road's height, beyond the second at its own (8 and 14 unless given). Raise them where the lane runs beside the road on a slope and grass covers its edge.

Options added for the 2026 calendar, in the circuit's json. "From the finish" means metres past the finish line; "stations" means metres from the start of the traced outline.

- `photo`: `finish`, `pole` `[front of the slot, side]` and `start`, in metres from the timing zero (what `look.py --zero` shows). `auto.py place` turns them into `finishS`, `startS` and `firstSlot`. Leave `start` out and it is taken as 2.4 m ahead of pole.
- `keep`: names of settings `auto.py corners` must leave as you wrote them.
- `auto`: each spot of the surface is judged against the colour of the road next to it. `classes` is for circuits where that fails.
- `banking`: `[[from, to, degrees, ramp], ...]` from the finish. Degrees into the bend, or `[inside edge, outside edge]` where the bank steepens; `ramp` is the length over which it builds up. Use published angles: the lap is fitted with it.
- `altitude`: metres above sea level, where the thin air matters (Mexico City, Interlagos).
- `stands`: `[[name, side, depth, [[from the finish, metres from the centre to the front row], ...]], ...]` for grandstands the map does not have.
- `banks`: grass banks for spectators, which the height data is too coarse for; `25_banks.py` adds them after `15_land.py` (see its first lines).
- `sea`: `true` where the circuit lies beside water that `8_scenery.py` finds in the photo, so that `15_land.py` can put the water at its real level.
- `photoTrees`: the most trees to plant from the photo, for a circuit with none on the map. `pale` (default 1): how much lighter than usual its photo is; Zandvoort's dunes need 1.35, or no tree is dark enough to be found.
- `pit.lead`: `[start, leave]`, metres before the lane leaves the road. Where the way into the pits begins and where it leaves the racing line, for a circuit whose pit entry is inside a fast corner (Red Bull Ring).
- `pitBuilding`: `[from, to, front, back, height]` in metres from the finish line and left of the centreline, where the map has no pit building any more. Melbourne's was pulled down three weeks after the 2026 race.
- `noStands`: `[metres, ...]` leaves out what the map calls a stand but the photo shows as bare ground, such as a grass bank.
- `treeGap` (default 16): how near the road's edge, in metres, a tree from the photo may stand. `bridges`: `[[metres from finish, one end, other end, width], ...]` for footbridges the map lacks, their ends in metres from the road's middle, left positive; a colour can follow (Barcelona's is red).
- `water`: `[[x, y, step], ...]` for water that is too light or too green to be found by itself: spread out from a point in it (world metres), as long as the colour changes by no more than `step` from one 2 m square to the next. 3 works for a bay or river, 1 or 2 where trees stand in shadow beside it. The scenery step prints the hectares each point fills.
- `city`: how wide the things are that are taken off the height map, in metres (120 if left out). The map contains roofs: Singapore's towers need 450. Pick the value where the land step reports the best agreement with the road.
- `reference`: the session the real laps come from, when it is not qualifying (Interlagos, where qualifying was wet).
- `tunnels`: `[[from, to, open side]]` from the finish: 1 open to the left, -1 to the right, 0 closed. `noBridge`: `[metres, ...]` from the finish of bridges the map draws over the road that are no longer there or are something else. Where the circuit crosses itself (Suzuka), `5_build.py` finds the bridge and prints both roads' stations and the height between them.
- `zoom`: the satellite zoom level to ask for, where 19 has no picture. `fixedWidth`: the road's width where the photo cannot show it (building sites).
- `straightMode`: `[[from, to], ...]` from the finish, from the FIA's map. Put `straightMode` in `keep` as well, or `auto.py corners` replaces it with a guess from telemetry.
- `ers`: the circuit's electric rules, from the FIA's "Power Unit Information" for the race. `race` and `quali`: MJ that may be put back per lap. `street`: `true` for the lower power curve of Monaco and Singapore. `low`: `[[from, to], ...]` held to 250 kW in a race (Article C5.2.8iii). `overtake`: `[detection line, activation line]`. `fade`: how fast the power may be eased off flat out, 50 or 100 kW per second (Article C5.12.6). `drop`: where it may go at once (C5.12.4). `again`: where it may come back before the driver has lifted (C5.12.5). `slow`: `[from, to, km/h]`, a higher speed below which it may go at once (C5.12.7). `dropQ` and `againQ` are the ones in [brackets], for qualifying only. Leave `drop` out if the sheet is missing: then nothing holds the fade back. The sheet's distances are along the FIA's centreline, so scale them by built length / official length. Its overtake lines are early figures, some marked "to be confirmed": take them from the map. Zandvoort's sheet could not be found; its qualifying figure comes from Raceteq's table and its `low` is empty.
- In `pit`, `garages` nearer the road than `fastLane` puts the garages between the track and the lane, as at Monaco. `teams` lists them in the order a car passes them: Montreal and Melbourne run from Cadillac to McLaren, the others the other way.
- `side` is 1 for left and -1 for right. Distances in `wallTrace` are positive on both sides; right-hand offsets in `edge` are negative.

## Woods and race day (Austin so far)
`16_woods.py <id>` finds the woods in the two photos and writes `woods.bin`; `--show` draws them on the photo in `shots/`. `17_raceday.py <id>` writes `raceday.json`: car parks, campers and lorries, outlined by hand on the photo. A circuit uses both, and gets blades of grass, people on its banks, marshals and a hazier sky, once `wild: true` is set in `src/world/places.js`. A circuit with `forest` there (Spa) also gets several kinds of trees: `FOREST` in the script says how dark the woods are on its photo.
