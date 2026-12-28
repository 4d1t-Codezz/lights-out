"""Writes into outline.svg where the satellite photo (sat.jpg) lies in the drawing's own units, so the loading screen can lay the two over each other.
Run after 14_runoff.py: python3 scripts/track/16_outline_photo.py"""
import json, pathlib, re

for path in sorted(pathlib.Path('public/tracks').iterdir()):
    track, svg = json.loads((path / 'track.json').read_text()), (path / 'outline.svg').read_text()
    points = [tuple(map(float, p.split(','))) for p in re.search(r' d="M([^"]+?)Z?"', svg).group(1).split()]
    (u0, u1), (v0, v1) = [(min(c), max(c)) for c in zip(*points)]
    x0, x1, y0, y1 = min(track['x']), max(track['x']), min(track['y']), max(track['y'])
    scale = (u1 - u0) / (x1 - x0)
    assert abs((v1 - v0) / (y1 - y0) - scale) < 0.02 * scale, path.name
    ground = track['ground']; width, height = ground['w'] * ground['g'], ground['h'] * ground['g']
    box = (u0 + (ground['x0'] - x0) * scale, v0 + (y1 - ground['y0'] - height) * scale, width * scale, height * scale)  # north is up in both, y grows downwards in the drawing
    svg = re.sub(r' data-photo="[^"]*"', '', svg).replace('<svg ', '<svg data-photo="%s" ' % ' '.join('%.2f' % v for v in box), 1)
    (path / 'outline.svg').write_text(svg)
    print(path.name, '%.2f' % (box[2] / box[3]))
