// Glass with rooms behind it: after dark you look through it at a ceiling with lamps, a back wall and side walls that shift as you pass, so a lit front reads as a building and not as a row of beige panels. Nothing is modelled; the shader works out what the line of sight meets in a box behind the pane.
import * as THREE from 'three';
import { NOISE, flooded, patch } from './util.js';

const LIT = `
  varying vec3 vKey, vPane, vOut; varying vec2 vGlass; ${NOISE}
  // where the wall between room k-1 and room k stands: rooms are not all the same width
  float party(float k, float storey) { return (k + 0.55 * (nHash(vec2(k * 0.37, storey * 1.71)) - 0.5)) * 6.4; }
  vec3 room(vec2 p, vec3 look, vec3 key, float blur) {
    float high = max(key.z, 1.0), n = floor((p.y - key.y) / high), storey = n * 3.1 + key.x * 5.3 + 0.7, k = floor(p.x / 6.4);
    if (p.x < party(k, storey)) k -= 1.0; else if (p.x > party(k + 1.0, storey)) k += 1.0;
    float a = party(k, storey), wide = party(k + 1.0, storey) - a, x = clamp(p.x - a, 0.0, wide), y = clamp(p.y - key.y - n * high, 0.0, high);
    // a floor is mostly lit alike; some rooms are empty and dark, and a dark one still gets a little light through its door
    float who = nHash(vec2(k * 0.61, storey)), on = who < 0.24 ? 0.05 : 0.72 + 0.28 * nHash(vec2(storey, k * 0.83)); if (nHash(vec2(storey, 9.13)) < 0.14) on *= 0.16;
    vec3 tint = mix(vec3(1.0, 0.61, 0.31), vec3(1.0, 0.78, 0.53), nHash(vec2(storey * 0.7, floor(k / 3.0) + 2.3)));
    vec3 d = vec3(look.xy, max(look.z, 0.04)); float deep = 4.2 + 2.2 * who;
    float tx = (d.x > 0.0 ? wide - x : x) / max(abs(d.x), 1e-4), ty = (d.y > 0.0 ? high - y : y) / max(abs(d.y), 1e-4), tz = deep / d.z, t = min(tx, min(ty, tz));
    vec3 q = vec3(x, y, 0.0) + d * t; float c;
    if (t == ty) { // ceiling with rows of lamps, or the floor
      vec2 lamp = abs(fract(vec2(q.x / 1.6, q.z / 2.1)) - 0.5); c = d.y > 0.0 ? 0.40 + 1.5 * (1.0 - smoothstep(0.10, 0.10 + 0.05 + blur, max(lamp.x * 0.55, lamp.y))) : 0.13;
    } else {
      float u = t == tz ? q.x : q.z + 3.7, up = q.y / high; c = (t == tz ? 0.46 : 0.34) * (0.55 + 0.55 * up); // walls, brighter towards the lamps
      float thing = nHash(vec2(floor(u / 1.15) * 0.77 + k, storey)), top = 0.22 + 0.36 * thing; c *= mix(1.0, 0.30, (1.0 - smoothstep(top - 0.02 - blur, top + 0.02 + blur, up)) * step(0.35, thing)); // counters, shelves and people in front of them
      if (thing > 0.86 && up > 0.45 && up < 0.72) c *= 1.7; // a screen on the wall
    }
    c *= 1.0 - 0.45 * clamp(q.z / deep, 0.0, 1.0);
    if (nHash(vec2(k * 1.3 + 4.0, storey)) > 0.80) c = mix(c, 0.20, step(0.42, y / high)); // a blind half way down
    c = mix(c, 0.34, clamp(blur * 1.6, 0.0, 1.0)); // too far off to see into: the room's own average
    return tint * c * on;
  }`;

/** The material: see glazing() for how a wall gets it. */
export function roomGlass(flood) {
  const m = new THREE.MeshStandardMaterial({ color: 0x0b1013, roughness: 0.06, metalness: 0.25, envMapIntensity: 1.1, emissive: 0xffffff, emissiveIntensity: 0, side: THREE.DoubleSide });
  patch(m, 'litrooms', { vertHead: 'attribute vec3 color; varying vec3 vKey, vPane, vOut; varying vec2 vGlass;', vert: { begin_vertex: '@\nvKey = color; vPane = position; vOut = normal; vGlass = uv;' }, fragHead: LIT, frag: {
    color_fragment: '@\nfloat bar; { float w = fwidth(vGlass.x) + fwidth(vGlass.y), lift = fract((vGlass.y - vKey.y) / max(vKey.z, 1.0)) * vKey.z; bar = max(1.0 - smoothstep(0.03, 0.05 + w, abs(fract(vGlass.x / 1.6) - 0.5) * 1.6), 1.0 - smoothstep(0.10, 0.12 + w, min(lift, vKey.z - lift))) * (1.0 - 0.6 * smoothstep(0.1, 0.5, w)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.20), bar); }',
    emissivemap_fragment: `{ vec3 n = normalize(vOut), side = normalize(cross(vec3(0.0, 1.0, 0.0), n)), see = normalize(vPane - cameraPosition);
      vec3 look = vec3(dot(see, side), see.y, abs(dot(see, n))); totalEmissiveRadiance *= room(vGlass, look, vKey, max(fwidth(vGlass.x), fwidth(vGlass.y))) * (1.0 - 0.92 * bar) * (0.5 + 0.5 * smoothstep(0.02, 0.3, look.z)); }` } });
  return flooded(m, flood, 0.3);
}

/** A glass wall with rooms: like Kit.box, plus where the lowest floor lies (metres above the frame) and how high a storey is. The three numbers travel as the vertex colour. */
export const glazing = (K, F, s, o, h, { floor = h[0], storey = h[1] - h[0], seed = 0 } = {}, skip = 'tb') => K.box('rooms', F, s, o, h, new THREE.Color(seed, F.z + floor, storey), skip);
