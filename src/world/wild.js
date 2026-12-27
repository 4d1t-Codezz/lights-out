// The living land round a circuit that has it (PLACE.wild): its real woods, blades of grass, and everything a race weekend brings.
import * as THREE from 'three';
import { grab } from './util.js';
import { woods } from './woods.js';
import { blades } from './blades.js';
import { raceday } from './raceday.js';

export async function buildWild(C, circuit) {
  const [bin, areas] = await Promise.all([grab(C.dir + 'woods.bin').then((b) => b.arrayBuffer()), grab(C.dir + 'raceday.json').then((b) => b.text()).then(JSON.parse)]), g = new THREE.Group();
  const far = woods(C, bin, circuit.flood); const every = C.scenery.trees; C.scenery.trees = far.close; // only the ones near the road get trunks and branches (oaks.js)
  const day = raceday(C, areas, every.concat(far.close), circuit.flood), lawn = blades(C, circuit.maps, circuit.flood); g.name = 'wild'; far.group.name = 'woods'; day.group.name = 'raceday'; g.add(far.group, day.group, lawn.mesh);
  return { group: g, unseen: [lawn.mesh, day.group], /* what the mirror can do without */ update(time, camera, car, zoom) { day.update(time, camera.position, car, zoom); lawn.update(time, camera); } };
}
