"""Run after the track build. Distances measured approximately on the supplied
sat.jpg unrolled along track normals. Requires numpy, opencv and contourpy."""
from pathlib import Path
import sys
import json
import gzip
import cv2
import contourpy
import numpy as np

# Silverstone, metres from finish / metres from centre. Keep the pit wall
# separate and follow the outside of the escape roads through the fast turns.
LEFT = [
    (0,12),(320,14),(370,23),(410,38),(490,69),(600,75),(710,44),
    (760,30),(860,30),(900,55),(1000,40),(1040,37),(1140,65),
    (1200,52),(1360,35),(1530,26),(1690,28),(1850,35),(1920,15),
    (2020,15),(2090,30),(2140,32),(2180,22),(2340,15),(2420,16),
    (2500,40),(2600,56),(2720,54),(2820,40),(3010,15),(3050,24),
    (3120,64),(3190,62),(3300,41),(3390,20),(3640,16),(3700,26),
    (3750,64),(3820,56),(3940,16),(4000,45),(4070,52),(4190,29),
    (4250,18),(4500,18),(4750,22),(4860,22),(4940,26),(5010,56),
    (5110,50),(5160,58),(5260,15),(5400,12),(5470,46),(5530,34),
    (5580,16),(5630,31),(5700,47),(5770,25),(5840,14),(5900,12)]
RIGHT = [
    (0,10),(320,10),(400,34),(480,26),(530,25),(650,57),(780,68),
    (815,44),(850,24),(940,18),(1010,13),(1090,44),(1150,48),
    (1200,35),(1290,76),(1370,56),(1450,28),(1580,12),(1870,18),
    (1920,39),(1960,64),(2010,54),(2100,28),(2270,34),(2330,25),
    (2360,15),(2470,19),(2620,11),(3000,10),(3080,19),(3180,12),
    (3320,16),(3540,26),(3690,25),(3760,32),(3810,66),(3910,71),
    (3980,32),(4090,23),(4120,34),(4210,34),(4420,14),(4700,19),
    (4960,26),(5000,13),(5080,43),(5170,42),(5270,15),(5370,26),
    (5480,38),(5510,59),(5580,77),(5650,74),(5710,25),(5800,12),(5900,10)]


def boundaries(j, layers):
    c = np.array([j['x'], j['y']]).T
    direction = np.roll(c,-1,0) - np.roll(c,1,0)
    normal = direction[:,::-1] * [-1,1] / np.linalg.norm(direction,axis=1)[:,None]
    g = j['ground']
    origin = [g['x0'],g['y0']]
    mask = np.zeros_like(layers[1])
    for side, trace, width in [(1, LEFT, 'wl'), (-1, RIGHT, 'wr')]:
        d = np.interp(np.arange(len(c))*j['step'], *zip(*trace))
        edge = c + side * normal * np.maximum(d,np.array(j[width])+2)[:,None]
        for i in range(len(c)):
            quad = np.array([c[i-1], c[i], edge[i], edge[i-1]])
            cv2.fillConvexPoly(mask, np.rint((quad-origin)/g['g']).astype('i'), 1)
    mask = cv2.morphologyEx(mask,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(15,15)))
    field = cv2.GaussianBlur(mask.astype('f'),(0,0),3)
    mask = (field > .5).astype('uint8')
    dist = lambda a: cv2.distanceTransform(a,cv2.DIST_L2,5)
    layers[1] = np.clip(128 + (dist(mask)-dist(1-mask))*8*g['g'],0,255)
    j['walls'] = []
    for ring in contourpy.contour_generator(z=field).lines(.5):
        pts = cv2.approxPolyDP(ring.astype('f'),.4,False).reshape(-1,2)
        if len(pts)>3:
            j['walls'].append(np.round((pts+.5)*g['g']+origin,2).flatten().tolist())


def outline(path, j):
    x, y = j['x'], j['y']
    scale = min(290/(max(x)-min(x)), 145/(max(y)-min(y)))
    cx, cy = (max(x)+min(x))/2, (max(y)+min(y))/2
    points = [f'{160+(a-cx)*scale:.1f},{84-(b-cy)*scale:.1f}'
              for a,b in zip(x[::6], y[::6])]
    start_x, start_y = points[0].split(',')
    svg = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 168">'
           '<path fill="none" stroke="#f4f5f7" stroke-width="3.5" '
           f'stroke-linejoin="round" d="M{" ".join(points)}Z"/>'
           f'<circle cx="{start_x}" cy="{start_y}" r="5" fill="#ff3844"/></svg>')
    (path/'outline.svg').write_text(svg)


def revise(path):
    meta = path/'track.json'
    j = json.loads(meta.read_text())
    outline(path,j)
    g = j['ground']
    data = path/'ground.bin'
    layers = np.frombuffer(gzip.decompress(data.read_bytes()),np.uint8).reshape(3,g['h'],g['w']).copy()
    surf,wall,road = layers
    if j['id']=='silverstone':
        boundaries(j,layers)
        meta.write_text(json.dumps(j,separators=(',',':')))
    # Only reclassify the apron. Resolve small isolated grass/gravel flecks
    # from aerial shadows by majority, preserving narrow painted stripes.
    apron = (wall>=128)&(road>142)
    y,x = np.where(apron)
    photo = cv2.resize(cv2.imread(str(path/'sat.jpg')),(g['w'],g['h']))[::-1]
    b,green,r = photo[y,x].astype('i').T
    s = surf[y,x]
    config = Path(__file__).parent/'circuits'/f"{j['id']}.json"
    if json.loads(config.read_text(encoding='utf8')).get('auto'):
        pass  # already judged against its own road colour
    elif j['id']=='las-vegas':
        s[(s==2)|(s==3)] = 0  # roadside shadows on the paved street
    elif j['id']=='silverstone':
        s[(green>r*0.94)&(green>b*1.20)] = 2
        s[(r>140)&(r>green*1.035)&(green>b*1.08)&(r<green*1.32)] = 3
    elif j['id']=='cota':
        s[s==3] = 4  # pale paved runoff, not sand
        s[(r>green*1.35)|(b>r*1.3)] = 1
    elif j['id']=='yas-marina':
        s[(b>r*1.3)&(b>green*1.05)] = 1
        s[(s==3)&(r<green*1.08)] = 4
    else:  # Monza and Spa, turf under tree shadows and light gravel traps
        s[(green>r*1.09)&(green>b*1.22)&(green>36)] = 2
        s[(s==3)&(r<110)] = 0
    surf[y,x] = s
    for kind in [2,3]:
        mask = (surf==kind).astype('uint8')
        sparse = cv2.boxFilter(mask,cv2.CV_16U,(7,7),normalize=False)<10
        surf[apron & (surf==kind) & sparse] = 0
    print(path.name,np.bincount(surf[apron]))
    data.write_bytes(gzip.compress(layers.tobytes(),6,mtime=0))


if __name__=='__main__':
    for path in Path('public/tracks').glob('*/track.json'):
        if len(sys.argv)==1 or path.parent.name in sys.argv[1:]:
            revise(path.parent)
