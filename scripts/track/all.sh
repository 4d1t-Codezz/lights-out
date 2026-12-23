#!/bin/bash
# bash scripts/track/all.sh <id> [first step]: everything for a new circuit once its config, laps and photo are there.
# Steps: edges place section fitline scenery check. Each step's output is in data-raw/<id>/log/. Only two circuits build at once (gate.sh), so several can be started together.
[ -z "$GATED" ] && { export GATED=1; exec bash "$(dirname "$0")/gate.sh" build 2 bash "$(cd "$(dirname "$0")" && pwd)/all.sh" "$@"; }
id=$1; from=${2:-edges}; cd "$(dirname "$0")/../.."; export PYTHONUTF8=1 PYTHONDONTWRITEBYTECODE=1; T=scripts/track; G=data-raw/$id/log; PY=data-raw/.venv/bin/python; [ -x $PY ] || PY=python; mkdir -p "$G"; a=$SECONDS; on=
step() { [ "$1" = "$from" ] && on=1; [ -n "$on" ]; }
one() { local n=$1; shift; "$@" > "$G/$n.txt" 2>&1 || { echo "$id $n FAILED: $(grep -v '^ *\^*$' "$G/$n.txt" | tail -3 | cut -c1-300)"; exit 1; }; }
if step edges; then one edges $PY $T/2_edges.py $id; fi
if step place; then one place $PY $T/auto.py $id place; fi
if step section; then one section $PY $T/3_section.py $id; one line1 $PY $T/4_line.py $id; one build $PY $T/5_build.py $id; one real $PY $T/7_real.py $id; one corners $PY $T/auto.py $id corners; one build $PY $T/5_build.py $id; fi
if step fitline; then one line node $T/6_line.mjs $id; one fit node $T/fit.mjs $id; one line node $T/6_line.mjs $id; one fit2 node $T/fit.mjs $id; one pole node $T/12_pole.mjs $id; fi
if step scenery; then one scenery $PY $T/8_scenery.py $id; one land $PY $T/15_land.py $id; [ "$(node -p "!!JSON.parse(fs.readFileSync('$T/circuits/$id.json')).pit")" = true ] && one pit node $T/9_pit.mjs $id; one previews $PY $T/13_previews.py $id; one runoff $PY $T/14_runoff.py $id; one ai node $T/11_ai.mjs $id; fi
if step check; then one validate node scripts/validate.mjs $id --write; fi
echo "$id $((SECONDS - a))s | $(grep -o 'length.*' $G/edges.txt | cut -c1-110) | $(grep -o 'wing.*' $G/fit2.txt) | $(grep '^| Lap\|average miss\|Top speed' $G/validate.txt 2>/dev/null | sed 's/## //;s/Minimum corner speed (km.h), average miss/corners/;s/Braking point (m from the finish line), average miss/braking/;s/Speed round the lap (km.h), average miss/trace/' | tr '\n' ' ')"
