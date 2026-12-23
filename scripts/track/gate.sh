#!/bin/bash
# bash scripts/track/gate.sh <pool> <how many at once> <command...>: waits for a free place in the pool, then runs the command at low priority.
# Several circuits can then be worked on together without running the computer out of memory. While data-raw/.stop exists nothing starts; the reason is in that file. While data-raw/.pause exists nothing new starts either, but it waits. While memory is short each pool runs one at a time; while the processor has little to do, one more than asked.
[[ "$1" == look && "$*" == *scripts/track/look.py* ]] && set -- view "${@:2}" # drawing a picture is light work: it does not wait behind the heavy steps
cd "$(dirname "$0")/../.."; pool=data-raw/.slots/$1; n=$2; shift 2; mkdir -p "$pool"; slot=; p=
off() { [ -e data-raw/.stop ] && { echo "SWITCHED OFF, do not retry: $(cat data-raw/.stop)"; exit 75; }; }
away() { ioreg -c IOHIDSystem -d 4 2>/dev/null | awk '/"HIDIdleTime"/ {s = int($NF / 1000000000); exit} END {print s + 0}'; } # seconds since anyone touched the computer
busy() { kill -0 "$(cat "$1/pid" 2>/dev/null)" 2>/dev/null; }
while [ -z "$slot" ]; do off; [ -e data-raw/.pause ] && { sleep 2; continue; }
  room=$n; [ "$(sysctl -n kern.memorystatus_vm_pressure_level 2>/dev/null || echo 1)" -ge 2 ] && room=1 # macOS says memory is short: one at a time
  [ "$room" -gt 1 ] && [ "$(sysctl -n vm.loadavg 2>/dev/null | awk '{print ($2 < 14 && $3 < 18)}')" = 1 ] && room=$((n + 1)) # hardly anything else is running: one more
  [ "$room" -gt 1 ] && [ "$(away)" -ge 900 ] && [ "$(sysctl -n vm.loadavg 2>/dev/null | awk '{print ($3 < 24)}')" = 1 ] && room=$((n + 2)) # nobody is at the computer: two more
  for k in $(seq "$room"); do s=$pool/$k; mkdir "$s" 2>/dev/null && { echo $$ > "$s/pid"; slot=$s; break; }; busy "$s" || { sleep 1; busy "$s" || rm -rf "$s"; }; done # left behind by a run that was killed
  [ -n "$slot" ] || sleep 2; done
trap 'rm -rf "$slot"' EXIT; trap '[ -n "$p" ] && kill -TERM -"$p" 2>/dev/null; [ -n "$p" ] && kill -CONT -"$p" 2>/dev/null; exit 143' INT TERM
export OMP_NUM_THREADS=2 OPENBLAS_NUM_THREADS=2 VECLIB_MAXIMUM_THREADS=2
low=(nice); [ "$(away)" -lt 900 ] && command -v taskpolicy > /dev/null && low=(taskpolicy -c utility nice) # macOS: work that gives way to whatever is on screen, on the slower cores; at full speed when nobody has touched the computer for a quarter of an hour
set -m; "${low[@]}" "$@" & p=$!; echo "$p" > "$slot/job"; wait "$p" # its own process group, so stopping the gate stops everything it started
