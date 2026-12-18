# Adding a circuit

Each step reads the one before. Raw downloads go to `data-raw/<id>/` (not committed); what the game needs goes to `public/tracks/<id>/`.

1. `python scripts/track/0_laps.py <id> <meeting_key>`: the quickest 2026 qualifying laps from OpenF1.
2. Write `scripts/track/circuits/<id>.json`. Copy `cota.json` (pits on the left, no tunnel) or `yas-marina.json` (pits on the right, tunnel).
3. `1_fetch.py`: map data and satellite photo. `2_edges.py`: both painted edges, so the true centreline and width.
4. `3_section.py`: kerbs, run-off, barriers, height. `4_line.py`: first racing line. `5_build.py`: packs the game files.
5. `node 6_line.mjs <id>`: shapes the line with the game's own car and patches `track.json`. Run it again after every `5_build.py`.
6. `7_real.py`: puts the real laps on the track. `8_scenery.py`: stands, buildings, trees. `node 9_pit.mjs <id>`: pit lane.
7. `node 12_pole.mjs <id>` for the ghost, `node 11_ai.mjs <id>` for AI qualifying times, `python 13_previews.py <id>` for the small photos the web version shows first.
8. Add the circuit to `src/world/places.js` and its corners to `scripts/validate.mjs`, then run `node scripts/validate.mjs <id>`.

Once steps 1 to 3 look right, `bash scripts/track/build.sh <id>` runs everything from step 4 on.

Things that go wrong:
- The colours that mean grass, gravel or run-off in the photo differ per circuit. Set `classes` in the config and look at the check picture.
- Where the finish line is comes from timing data and the photo together. The position feed runs some metres off.
- The first gantry in the list carries the start lights, so it must be the one just past the grid.
- Run `node scripts/contacts.mjs <id>` to count AI contact, and `TRACK=<id> node scripts/race.mjs 20 4` to see a whole AI race without graphics. Cars parked in one place mean a fault in the pit entry.

Options added for Monza and Spa, in the circuit's json:

- `narrow`: `[side, from, to, full width]` where the edge trace jumped to an outer line on the grass. Always draw the traced edges over the straightened photo before trusting a lap time: a road 5 m too wide gives the racing line a shortcut.
- `wing`: `[downforce, drag]` relative to the normal wing, for low-downforce circuits.
- `hold`: `[[from, to, level], ...]` fixes the battery use on a stretch where real telemetry shows it: 1 is full power, 0 is none, negative is charging.
- `grip`: road grip relative to a normal circuit (Las Vegas 0.97: cold, smooth, little-used street surface). Leave it out unless corner speeds are off at both slow and fast corners.
- `wayback`: an older Esri World Imagery release number, for a circuit whose current photo is clouded. The list of releases is at `s3-us-west-2.amazonaws.com/config.maptiles.arcgis.com/waybackconfig.json`. Check that the older photo still shows the current layout and surface, and trace the edges on whichever photo shows the white lines best (see the note in `silverstone.json`).
- `careful`: `[from, to, factor]` lowers the target speed through a corner. Use it last, once the widths are right.
- `edge`: `[side, [[s, offset], ...]]` sets the edge of the road by hand where painted run-off hides it (Raidillon).
- `wallPath`: `[side, [[distance from the finish, metres beyond the edge], ...]]` traces the barriers by hand. `kerbs`: `[[side, from, to, width], ...]` lists the kerbs by hand; `paint` gives their 2 or 4 colours and the metres per colour. Both replace what the photo suggests.
- The pit `wall` must be no closer to the track than the barrier in the check picture. If the lane overlaps the barrier, the barrier is cut away as if it were the pit entry.
- In `src/world/places.js`: `roofs` (a pattern of the stands that have a roof, drawn flat), `masts` (floodlights stay up in daylight), `bluePaint` (bluish run-off is paint, not shadow), `warmPaint` (yellow and red run-off keeps its colour).
- `wallTrace`: like `wallPath` but in metres from the centreline, read straight off the unrolled photo. `edgeFix`: `[side, from, to, metres]` moves the painted edge out (+) or in (-) where step 2 followed the wrong line.
