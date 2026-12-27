"""Where people park and work on race day -> raceday.json: python scripts/track/17_raceday.py cota
Each area is outlined by hand on the satellite photo, 1700 pixels wide: [what stands there, the bearing of its rows in degrees on the picture, corners]."""
import json, sys
AREAS = {'cota': [
    ['car', 40, [(0, 690), (100, 738), (145, 775), (120, 815), (215, 885), (290, 945), (292, 985), (240, 960), (0, 800)]],
    ['car', 32, [(350, 62), (398, 38), (472, 98), (440, 142), (372, 162), (328, 138)]],
    ['car', -14, [(788, 102), (940, 58), (965, 88), (800, 142)]],
    ['car', -14, [(1082, 62), (1310, 14), (1355, 48), (1090, 88)]],
    ['car', 30, [(962, 568), (1080, 628), (965, 855), (850, 800)]],
    ['car', 30, [(1090, 632), (1165, 678), (1120, 765), (1035, 728)]],
    ['car', 30, [(845, 805), (965, 858), (938, 908), (795, 832)]],
    ['camper', -10, [(862, 205), (1378, 112), (1382, 126), (866, 220)]],
    ['truck', 40, [(218, 500), (300, 492), (335, 590), (300, 575)]],
    ['truck', 40, [(400, 668), (478, 696), (520, 745), (508, 800), (455, 745)]],
    ['truck', -10, [(692, 292), (800, 282), (808, 330), (770, 372), (735, 372)]],
    ['truck', -10, [(672, 490), (790, 478), (760, 520), (680, 535)]],
]}
id_ = sys.argv[1]; g = json.load(open(f'public/tracks/{id_}/track.json'))['ground']; W, H = 1700, int(1700 * g['h'] / g['w']); k = g['w'] * g['g'] / W
out = [dict(k=kind, a=-a, p=[round(v, 1) for x, y in p for v in (g['x0'] + x * k, g['y0'] + (H - y) * k)]) for kind, a, p in AREAS[id_]]
json.dump(out, open(f'public/tracks/{id_}/raceday.json', 'w'), separators=(',', ':')); print(len(out), 'areas')
