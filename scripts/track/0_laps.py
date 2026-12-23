"""Find a circuit's 2026 qualifying session on OpenF1 and save the quickest laps (telemetry and position). python 0_laps.py <id> <meeting_key> [session]
session: another session of the weekend, such as "Practice 2", when qualifying was wet: laps in the rain say nothing about the car's grip."""
import sys, json, os, time, urllib.request, datetime as D
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); cid, mk = sys.argv[1], sys.argv[2]; raw = f'{ROOT}/data-raw/{cid}'; os.makedirs(f'{raw}/laps', exist_ok=True)
def get(q):
    for k in range(8):
        try: return json.load(urllib.request.urlopen(urllib.request.Request('https://api.openf1.org/v1/' + q, headers={'User-Agent': 'track-builder'}), timeout=90))
        except Exception as e: print('retry', q[:60], e); time.sleep(4 + 4 * k)  # the free service limits how often you may ask
    sys.exit('OpenF1 failed')
S = [s for s in get(f'sessions?meeting_key={mk}') if s['session_name'] == (sys.argv[3] if len(sys.argv) > 3 else 'Qualifying')][0]; sk = S['session_key']; print('session', sk, S['date_start'], S['gmt_offset'])
dr = get(f'drivers?session_key={sk}'); json.dump(dr, open(f'{raw}/drivers_q.json', 'w')); name = {d['driver_number']: d['name_acronym'] for d in dr}
laps = get(f'laps?session_key={sk}'); json.dump(laps, open(f'{raw}/laps_q.json', 'w')); json.dump(get(f'weather?session_key={sk}'), open(f'{raw}/weather_q.json', 'w'))
ok = sorted([l for l in laps if l['lap_duration'] and l['duration_sector_1'] and l['duration_sector_2'] and l['duration_sector_3'] and l['date_start']], key=lambda l: l['lap_duration']); n = {}
for l in ok:
    d = l['driver_number']
    if n.get(d, 0) >= 2 or sum(n.values()) >= 24: continue
    n[d] = n.get(d, 0) + 1; f = f"{raw}/laps/q_{name[d]}_{l['lap_number']}.json"
    if os.path.exists(f): continue
    a = D.datetime.fromisoformat(l['date_start']); t = [(a + D.timedelta(seconds=q)).strftime('%Y-%m-%dT%H:%M:%S.%f') for q in (-3, l['lap_duration'] + 3)]; w = f'session_key={sk}&driver_number={d}&date>{t[0]}&date<{t[1]}'.replace('>', '%3E').replace('<', '%3C')
    car = get('car_data?' + w); time.sleep(.5); loc = get('location?' + w); time.sleep(.5)
    if len(car) > 100 and len(loc) > 100: json.dump(dict(lap=l, car=car, loc=loc), open(f, 'w')); print(name[d], l['lap_number'], l['lap_duration'], len(car), len(loc), flush=True)
