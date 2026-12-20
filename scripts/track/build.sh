#!/bin/bash
# bash scripts/track/build.sh <id>: steps 3 to 8 in order, once the config and edges are right
id=$1; for s in 3_section 4_line 5_build; do python scripts/track/$s.py $id 2>&1 | tail -1 | cut -c1-200; done
nice node scripts/track/6_line.mjs $id | tail -1; python scripts/track/7_real.py $id >/dev/null 2>&1; python scripts/track/8_scenery.py $id >/dev/null 2>&1; node scripts/track/9_pit.mjs $id >/dev/null; node scripts/track/12_pole.mjs $id|tail -1; nice node scripts/track/11_ai.mjs $id 2>&1 | tail -2 | cut -c1-200; python scripts/track/13_previews.py $id; python scripts/track/14_runoff.py "$id"; node scripts/validate.mjs $id --write | sed -n '9,40p'

