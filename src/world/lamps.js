// Lamps after dark. Every one stands in its real place and lights what is near it: the road under it, the wall across from it, the paint of a car that passes.
// A list of lamps is sorted into a grid that says which few are the strongest at each spot, and every lit surface looks them up there.
import * as THREE from 'three';
import { PLACE } from './places.js';

const CELL = 8, MOST = 4, NONE = 65535; // m along one side of a cell; lamps that light one spot; an empty place in a cell
const SPILL = 0.07, BOUNCE = 0.3, GLARE = 1.4; // how much of a lamp's light leaves it to all sides, past its beam; how much of the light that falls on a place is thrown back by the road, walls and stands round it; from how many times the light on the road a place gets no brighter in step
/** A lamp: {x, y, z} east, north and metres up; aim: the way it points as [east, north, up]; wide: cosine of the angle at which its beam has died away (-1: shines all round); reach: m; color: [r, g, b]; power: how strong it is beside the others; under: it hangs in a tunnel; always: it burns by day as well; fixed: its power is as given (1 lights a spot 20 m away as brightly as the road is lit), instead of being balanced with the others; soft: it stands for a whole row of lamps (see rows), and this many metres take the sharpness out of its light; when: 'day' or 'night' if it only counts then; mirrored: its light comes from a soft lamp, and only car paint still shows the lamp itself. */
const LAMP = { aim: [0, 0, -1], wide: 0.05, reach: 80, color: [1, 1, 1], power: 1, under: false, always: false, fixed: false, soft: 0, when: null, mirrored: false };
export const lamp = (o) => { const l = { ...LAMP, ...o }, n = Math.hypot(...l.aim) || 1; l.aim = l.aim.map((v) => v / n); return l; };

/** How brightly a lamp shines on a spot that faces it, by the same sum as the shader's below. */
export function shine(l, x, y, z) {
  const dx = l.x - x, dy = l.y - y, dz = l.z - z, d2 = dx * dx + dy * dy + dz * dz, q = d2 / (l.reach * l.reach); if (q >= 1) return 0;
  if (l.soft) return (l.power * (1 - q) * (1 - q) * 400) / (d2 + l.soft * l.soft);
  const d = Math.sqrt(d2) || 1, along = -(dx * l.aim[0] + dy * l.aim[1] + dz * l.aim[2]) / d, t = Math.min(1, Math.max(0, (along - l.wide) / 0.45)), beam = SPILL + (1 - SPILL) * t * t * (3 - 2 * t);
  return (l.power * beam * (1 - q) * (1 - q) * 400) / Math.max(d2, 6);
}
/** How much of a lamp's light a surface takes that turns its face away from it by an angle with this cosine. A soft lamp is a row many metres long, so its light still reaches round where a single bulb's would not. */
export const takes = (l, cos) => (l.soft ? Math.max(0, (cos + 0.5) / 1.5) : Math.max(0, cos));
const ROWS = { gap: 12.5, reach: 18, soft: 11 }; // m: from one soft lamp to the next, how far each shines, and how soft it is
/** A tunnel has so many small lamps close together that the few strongest at a spot change every couple of metres, and the light on the road with them: a hard edge across it each time. So each side's row is gathered into a few broad, soft lamps, far enough apart that no spot is ever in reach of more than four of a side. They give the road as much light as the small ones did, and nothing is left out anywhere. Marks the small ones as only mirrored, and returns the soft ones. */
export function rows(list, track, ground = () => 0) {
  const out = [], small = list.filter((l) => l.under && !l.mirrored); if (!small.length || !track.tunnels?.length) return out;
  const at = small.map((l) => track.locate(l.x, l.y, track.nearest(l.x, l.y), {})).map((q) => ({ s: q.s, d: q.d }));
  for (const [from, to] of track.tunnels) {
    const inside = small.map((l, k) => ({ l, ...at[k] })).filter((q) => q.s > from - 3 && q.s < to + 3), spots = []; for (let s = from + 2; s < to - 1; s += 2) for (const d of [-4, -2, 0, 2, 4]) { const p = track.posAt(s, d); spots.push([p.x, p.y, p.z]); }
    for (const always of [true, false]) {
      const set = inside.filter((q) => q.l.always === always), made = []; if (!set.length) continue; const own = set.map((q) => q.l), falls = (l, [x, y, z]) => { const i = shine(l, x, y, z); return i && i * takes(l, (l.z - z) / Math.hypot(l.x - x, l.y - y, l.z - z)); };
      for (const side of [1, -1]) {
        const mine = set.filter((q) => q.d * side > 0), n = Math.max(1, Math.round((to - from) / ROWS.gap)); if (!mine.length) continue; const power = mine.reduce((a, q) => a + q.l.power, 0), mean = (f) => mine.reduce((a, q) => a + f(q) * q.l.power, 0) / power, d = mean((q) => q.d), high = mean((q) => q.l.z - track.posAt(q.s).z), color = [0, 1, 2].map((c) => mean((q) => q.l.color[c]));
        const row = Array.from({ length: n }, (_, k) => { const s = from + ((k + 0.5) * (to - from)) / n, p = track.posAt(s, d); return lamp({ x: p.x, y: p.y, z: track.posAt(s).z + high, reach: ROWS.reach, wide: -1, color, under: true, fixed: true, always, soft: ROWS.soft, when: inside.some((q) => q.l.always !== always) ? (always ? 'day' : 'night') : null }); });
        const light = (L) => spots.reduce((a, q) => a + L.reduce((b, l) => b + falls(l, q), 0), 0), scale = light(mine.map((q) => q.l)) / light(row); for (const l of row) l.power = scale; made.push(...row);
      }
      const c = lampCells(own, ground, () => true, true), was = spots.reduce((a, q) => { const k = Math.floor((q[1] - c.y0) / CELL) * c.w + Math.floor((q[0] - c.x0) / CELL); let sum = 0; for (let m = 0; m < MOST; m++) sum += own[c.at[k * MOST + m]] ? falls(own[c.at[k * MOST + m]], q) : 0; return a + sum * c.gain[k]; }, 0), is = spots.reduce((a, q) => a + made.reduce((b, l) => b + falls(l, q), 0), 0);
      for (const l of made) l.power *= was / is; out.push(...made); // as bright on average as the four strongest made it, which is what the look of each tunnel was judged by
    }
    for (const q of inside) q.l.mirrored = true;
  }
  return out;
}
/** The strongest lamps of every cell, strongest first. ground: the height of the ground at a spot. night: false leaves out all lamps but those that always burn. more: four further ones, for cells in reach of soft lamps. */
export function lampCells(list, ground = () => 0, roofed = () => false, night = true) {
  const burns = (l) => (night || l.always) && !l.mirrored && l.when !== (night ? 'day' : 'night'), burning = list.filter(burns); if (!burning.length) return { x0: 0, y0: 0, w: 1, h: 1, at: new Uint16Array(MOST).fill(NONE), more: new Uint16Array(MOST).fill(NONE), gain: new Float32Array(1).fill(1) };
  const pad = 4, X = burning.map((l) => [l.x - l.reach, l.x + l.reach]).flat(), Y = burning.map((l) => [l.y - l.reach, l.y + l.reach]).flat(), x0 = Math.min(...X) - pad, y0 = Math.min(...Y) - pad, w = Math.max(1, Math.ceil((Math.max(...X) + pad - x0) / CELL)), h = Math.max(1, Math.ceil((Math.max(...Y) + pad - y0) / CELL));
  const ALL = burning.some((l) => l.soft) ? 2 * MOST : MOST, top = new Uint16Array(w * h * ALL).fill(NONE), how = new Float32Array(w * h * ALL), all = new Float32Array(w * h), G = new Float32Array(w * h).fill(NaN), roof = new Uint8Array(w * h);
  list.forEach((l, id) => { if (!burns(l)) return; for (let b = Math.max(0, Math.floor((l.y - l.reach - y0) / CELL)); b < h && y0 + b * CELL < l.y + l.reach; b++) for (let a = Math.max(0, Math.floor((l.x - l.reach - x0) / CELL)); a < w && x0 + a * CELL < l.x + l.reach; a++) {
    const c = b * w + a, x = x0 + (a + 0.5) * CELL, y = y0 + (b + 0.5) * CELL; if (Number.isNaN(G[c])) { G[c] = ground(x, y); roof[c] = roofed(x, y) ? 1 : 0; } if (roof[c] && !l.under) continue;
    const i = Math.max(shine(l, x, y, G[c] + 1), 0.6 * shine(l, x, y, G[c] + 5), 1e-4 * (Math.hypot(l.x - x, l.y - y) < l.reach + CELL)); if (!i) continue; all[c] += i;
    let k = c * ALL + ALL - 1; if (i <= how[k]) continue; while (k > c * ALL && how[k - 1] < i) { how[k] = how[k - 1]; top[k] = top[k - 1]; k--; } how[k] = i; top[k] = id;
  } });
  const at = new Uint16Array(w * h * MOST).fill(NONE), more = new Uint16Array(w * h * MOST).fill(NONE), gain = all.map((v, c) => {
    const o = c * ALL, soft = ALL > MOST && top.subarray(o, o + ALL).some((id) => list[id]?.soft), n = soft ? ALL : MOST; let used = 0; for (let k = 0; k < n; k++) { used += how[o + k]; (k < MOST ? at : more)[c * MOST + (k % MOST)] = top[o + k]; } return used ? Math.min(1.6, v / used) : 1;
  }); return { x0, y0, w, h, at, more, gain }; // gain: the lamps of a cell stand in for the light of the ones left out
}
/** Balances the lamps as the people who set them up for television do, until the road is lit at 1 all along, or as near as the places of the lamps allow. Returns the light at every 6 m of the lap. */
export function balance(list, track) {
  const every = Math.max(1, Math.round(6 / track.step)), S = []; for (let i = 0; i < track.n; i += every) S.push([track.x[i], track.y[i], track.heightAt?.(i, 0) ?? 0]);
  const free = list.filter((l) => !l.fixed && !l.under); for (const l of free) l.power = 1;
  const hits = free.map((l) => S.flatMap(([x, y, z], k) => { if (Math.abs(l.x - x) > l.reach || Math.abs(l.y - y) > l.reach) return []; const i = (shine(l, x, y, z) * (l.z - z)) / Math.hypot(l.x - x, l.y - y, l.z - z); return i > 0 ? [[k, i]] : []; })), light = () => { const E = new Float32Array(S.length); free.forEach((l, q) => { for (const [k, i] of hits[q]) E[k] += i * l.power; }); return E; };
  let E = light(); const mean = E.reduce((a, v) => a + v, 0) / S.length || 1; for (const l of free) l.power /= mean;
  for (let turn = 0; turn < 12; turn++) { E = light(); free.forEach((l, q) => { let sum = 0, w = 0; for (const [k, i] of hits[q]) { sum += E[k] * i; w += i; } if (w) l.power = Math.min(3.2 / mean, Math.max(0.25 / mean, l.power * (w / sum) ** 0.7)); }); }
  return { light: light(), at: S };
}
/** Adds lamps where the road would stay dark. place(x, y, others): a new lamp for that spot, or null. */
export function fillDark(list, track, place) {
  const added = [], given_up = new Set(); for (let turn = 0; turn < 60; turn++) { const { light, at } = balance(list, track); let k = -1; light.forEach((v, i) => { if (v < 0.72 && !given_up.has(i) && (k < 0 || v < light[k])) k = i; }); if (k < 0) break; const l = place(...at[k], list); if (l) { list.push(l); added.push(l); } else given_up.add(k); } return added;
}

const ROW = 12; // how many lamps car paint mirrors
const DEEP = PLACE.tunnel ? 2 : 1; // texels with lamps for every cell: a circuit with tunnels has a second one, for soft lamps. Others don't pay for it
/** Cells first, four lamps to a texel, then three texels for every lamp: [east, up, south, reach], [colour, width of the beam], [aim, whether it burns by day too]. */
function sheet(px, w, h) { const t = new THREE.DataTexture(px, w, h, THREE.RGBAIntegerFormat, THREE.UnsignedIntType); t.needsUpdate = true; return t; }
// uLampLevel: how bright the lamps are, and how bright those that burn by day too. uLampShade: the two lamps that throw shadows, and how much of each one's shadow counts. uLampRow: the lamps nearest the car.
export const LAMPS = { tLamps: { value: sheet(new Uint32Array(4).fill(NONE), 1, 1) }, uLampBox: { value: new THREE.Vector4(0, 0, 0, 0) }, uLampLevel: { value: new THREE.Vector2(0, 0) }, uLampShade: { value: new THREE.Vector4(-1, -1, 0, 0) }, uLampRow: { value: new Int32Array(ROW).fill(-1) } };
const half = THREE.DataUtils.toHalfFloat, halves = (a, b) => (half(a) | (half(b) << 16)) >>> 0, signed = (a, b) => ((Math.round(a * 32767) & 65535) | (Math.round(b * 32767) << 16)) >>> 0; // two numbers in one: what GLSL's packHalf2x16 and packSnorm2x16 do
let tables = null;
/** By day only the lamps that always burn are looked at, so daylight costs nothing extra. */
export function switchOn(night) { if (!tables) return; const t = tables[+!!night]; LAMPS.tLamps.value = t.sheet; LAMPS.uLampBox.value.set(...t.box); }
/** Hands the lamps of a circuit to the shaders. roofed(x, y): whether that spot is in a tunnel, where only the tunnel's own lamps reach. */
export function lightUp(list, track, ground, roofed) {
  if (!list.length) return list;
  balance(list, track); const every = DEEP > 1 ? [...list, ...rows(list, track, ground)] : list; tables = [false, true].map((night) => {
    const c = lampCells(every, ground, roofed, night), n = c.w * c.h * DEEP, high = c.h * DEEP + Math.ceil((every.length * 2) / c.w), px = new Uint32Array(c.w * high * 4), f = new Float32Array(px.buffer); for (let k = 0; k < c.at.length; k++) px[k] = (c.at[k] | (k % MOST ? 0 : (Math.round(c.gain[k / MOST] * 1024) << 16) | (c.more[k] !== NONE ? 1 << 31 : 0))) >>> 0; // the first of the four carries the gain, and whether there are more
    if (DEEP > 1) px.set(c.more, c.w * c.h * 4);
    every.forEach((l, i) => { const o = (n + i * 2) * 4, [red, green, blue] = l.color.map((v) => v * l.power * 400); f.set([l.x, l.z, -l.y, l.reach], o); px.set([halves(red, green), halves(blue, l.soft ? -1 - l.soft : l.wide) /* soft ones have no beam, and their softness in its place */, signed(l.aim[0], l.aim[2]), signed(-l.aim[1], l.always ? 1 : 0)], o + 4); });
    return { sheet: sheet(px, c.w, high), box: [c.x0, c.y0, c.w, c.h] };
  });
  switchOn(false); return list;
}

/** Which two lamps throw the shadows round a car. A lamp keeps its place while it is among the two strongest, and its shadow fades out before another one takes over, so nothing jumps. */
export class ShadePicker {
  constructor(list) { this.list = list; this.slots = [-1, -1]; this.fade = [0, 0]; this.row = []; }
  at(x, y, z, roofed = false) {
    const top = []; this.list.forEach((l, id) => { if (l.under !== roofed || Math.abs(l.x - x) > l.reach || Math.abs(l.y - y) > l.reach) return; const i = shine(l, x, y, z); if (i > 0) top.push([i, id]); }); top.sort((a, b) => b[0] - a[0]); this.row = top.slice(0, ROW).map((t) => t[1]);
    if (roofed) { this.slots = [-1, -1]; this.fade = [0, 0]; return this; } // long rows of tubes throw no shadow worth the name
    const best = top.slice(0, 2), third = top[2]?.[0] ?? 0, ids = best.map((b) => b[1]), keep = this.slots.map((s) => (ids.includes(s) ? s : -1)), rest = ids.filter((i) => !keep.includes(i));
    this.slots = keep.map((s) => (s >= 0 ? s : rest.shift() ?? -1)); this.fade = this.slots.map((s) => { const b = best.find((q) => q[1] === s); return b ? Math.min(1, (b[0] - third) / (0.3 * b[0])) : 0; }); return this;
  }
}

// ---- the shaders ----
const C = THREE.ShaderChunk, HEAD = 'IncidentLight directLight;'; if (C.lights_fragment_begin.split(HEAD).length !== 2) throw new Error('three.js lights its scenes differently now: see lamps.js');
C.lights_pars_begin = `#define HAS_LAMPS
#if defined( STANDARD ) && ! defined( USE_SHEEN ) && ! defined( USE_ANISOTROPY ) && ! defined( USE_RETROREFLECTION ) && ! defined( USE_DIFFUSE_ROUGHNESS )
	#define LAMP_GLOSS // the plain kind of surface, which nearly everything has
#endif
uniform highp usampler2D tLamps; uniform vec4 uLampBox, uLampShade; uniform vec2 uLampLevel; uniform int uLampRow[ ${ROW} ]; vec3 lampSum = vec3( 0.0 ), lampFloor = vec3( 0.0 ); bool lampSoft = false; // lampSoft: whether the last one looked at stands for a whole row; lampSum: all the lamplight that arrives at this spot, from whatever side; lampFloor: what lights the floor of a tunnel, whose walls and roof throw it about (out in the open the picture of the surroundings, sky.js, has the lit road in it)
uvec4 lampRaw( int i ) { int w = int( uLampBox.z ); return texelFetch( tLamps, ivec2( i % w, i / w ), 0 ); }
bool lampBeam( uint id, vec3 at, out vec3 to, out vec3 light ) { // where lamp id stands as seen from this spot, and how much of its light arrives
	int i = int( uLampBox.z * uLampBox.w ) * ${DEEP} + int( id ) * 2; vec4 a = uintBitsToFloat( lampRaw( i ) ); to = a.xyz - at; float d2 = dot( to, to ), q = d2 / ( a.w * a.w ); if ( q >= 1.0 ) return false;
	uvec4 b = lampRaw( i + 1 ); vec2 blueWide = unpackHalf2x16( b.y ), last = unpackSnorm2x16( b.w ); vec3 aim = vec3( unpackSnorm2x16( b.z ), last.x ); to *= inversesqrt( d2 );
	light = vec3( unpackHalf2x16( b.x ), blueWide.x ) * ( mix( uLampLevel.x, uLampLevel.y, last.y ) * ( 1.0 - q ) * ( 1.0 - q ) );
	${DEEP > 1 ? 'lampSoft = blueWide.y < - 1.01; if ( lampSoft ) light /= d2 + ( blueWide.y + 1.0 ) * ( blueWide.y + 1.0 ); else ' : ''}light *= mix( ${SPILL.toFixed(3)}, 1.0, smoothstep( blueWide.y, blueWide.y + 0.45, - dot( to, aim ) ) ) / max( d2, 6.0 );
	 lampFloor += light * max( to.y, 0.0 ) * last.y; return light.g > 0.0;
}
` + C.lights_pars_begin;
const shadow = (k) => `if ( uLampShade.${'xy'[k]} >= 0.0 && vDirectionalShadowCoord[ ${k} ].w > 0.0 ) {
					vec2 off = abs( vDirectionalShadowCoord[ ${k} ].xy / vDirectionalShadowCoord[ ${k} ].w - 0.5 ); float edge = max( off.x, off.y );
					if ( edge < 0.5 ) shade.${'xy'[k]} = mix( 1.0, getShadow( directionalShadowMap[ ${k} ], directionalLightShadows[ ${k} ].shadowMapSize, directionalLightShadows[ ${k} ].shadowIntensity, directionalLightShadows[ ${k} ].shadowBias, directionalLightShadows[ ${k} ].shadowRadius, vDirectionalShadowCoord[ ${k} ] ), uLampShade.${'zw'[k]} * smoothstep( 0.5, 0.42, edge ) );
				}`;
C.lights_fragment_begin = C.lights_fragment_begin.replace(HEAD, `${HEAD}
#if defined( RE_Direct )
	if ( uLampLevel.x + uLampLevel.y > 0.0 ) {
		vec3 lampAt = cameraPosition - ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz; ivec2 cell = ivec2( floor( ( vec2( lampAt.x, - lampAt.z ) - uLampBox.xy ) / ${CELL.toFixed(1)} ) );
		if ( cell.x >= 0 && cell.y >= 0 && cell.x < int( uLampBox.z ) && cell.y < int( uLampBox.w ) ) {
			uvec4 ids = texelFetch( tLamps, cell, 0 ); float gain = float( ( ids.x >> 16 ) & 2047u ) / 1024.0; ${DEEP > 1 ? `uvec4 more = uvec4( ${NONE}u ); if ( ids.x >> 31 == 1u ) more = texelFetch( tLamps, cell + ivec2( 0, int( uLampBox.w ) ), 0 ); ` : ''}ids.x &= 65535u; vec3 to, light; vec3 up_ = geometryNormal * mat3( viewMatrix ), eye_ = geometryViewDir * mat3( viewMatrix ); // the lamps are where they are in the world: turning two directions once is cheaper than turning every lamp
			#ifdef STANDARD
				float ownRough = material.roughness, smooth_ = 1.0 - smoothstep( 0.52, 0.62, ownRough ); material.roughness = mix( ownRough, max( ownRough * 0.55, 0.15 ), smooth_ ); // a bank of lamps is no point, so its gleam is never smaller than itself; but it is a small one, not a wide smear
				#ifdef USE_CLEARCOAT
					float ownCoat = material.clearcoatRoughness; material.clearcoatRoughness = max( material.clearcoatRoughness, 0.055 );
				#endif
			#endif
			#ifdef LAMP_GLOSS
				float nv = saturate( dot( geometryNormal, geometryViewDir ) ), a2 = pow4( material.roughness ), gv = sqrt( a2 + ( 1.0 - a2 ) * nv * nv ), sheen_ = 0.5 * RECIPROCAL_PI; float gleam = max( smooth_, 1.0 - smoothstep( 0.16, 0.3, nv ) ); bool gleams = gleam > 0.0; sheen_ *= gleam; // seen at a flat angle even asphalt shines. It sets in little by little: all at once, it drew a line across the road and down every wall
				#ifdef USE_CLEARCOAT
					sheen_ *= 0.15; // most of the gleam of lacquered paint is the lacquer's: small and sharp
				#endif
			#endif
			vec2 shade = vec2( 1.0 );
			#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1
			if ( receiveShadow ) { // looked up once, outside the loop: inside it this cost as much as all four lamps
				${shadow(0)}
				${shadow(1)}
			}
			#endif
			for ( int k = 0; k < ${MOST * DEEP}; k ++ ) {
				uint id = ${DEEP > 1 ? `k < ${MOST} ? ids[ k ] : more[ k - ${MOST} ]` : 'ids[ k ]'}; if ( id == ${NONE}u ) break; if ( ! lampBeam( id, lampAt, to, light ) ) continue; light *= gain;
				lampSum += light; float nl = dot( up_, to ); ${DEEP > 1 ? 'if ( lampSoft ) nl = ( nl + 0.5 ) / 1.5; ' : ''}if ( nl <= 0.0 ) continue;
				directLight.color = light * ( float( id ) == uLampShade.x ? shade.x : float( id ) == uLampShade.y ? shade.y : 1.0 );
				#ifdef LAMP_GLOSS
					vec3 arrives = nl * directLight.color; reflectedLight.directDiffuse += arrives * RECIPROCAL_PI * material.diffuseContribution;
					if ( gleams ) { // three.js's own formula for gloss (BRDF_GGX), with all that is the same for every lamp worked out beforehand
						vec3 h = normalize( to + eye_ ); float nh = saturate( dot( up_, h ) ), d = nh * nh * ( a2 - 1.0 ) + 1.0, f = pow( 1.0 - saturate( dot( eye_, h ) ), 5.0 );
						reflectedLight.directSpecular += arrives * mix( material.specularColorBlended, vec3( material.specularF90 ), f ) * ( sheen_ * a2 / ( d * d * max( nl * gv + nv * sqrt( a2 + ( 1.0 - a2 ) * nl * nl ), 1e-6 ) ) );
					}
					#ifdef USE_CLEARCOAT
						vec3 dir = ( viewMatrix * vec4( to, 0.0 ) ).xyz; clearcoatSpecularDirect += saturate( dot( geometryClearcoatNormal, dir ) ) * directLight.color * BRDF_GGX_Clearcoat( dir, geometryViewDir, geometryClearcoatNormal, material );
					#endif
				#else
					directLight.direction = ( viewMatrix * vec4( to, 0.0 ) ).xyz; directLight.visible = true; RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
				#endif
			}
			float glare = max( lampSum.g / max( max( uLampLevel.x, uLampLevel.y ), 0.001 ), ${GLARE.toFixed(2)} ); glare = pow( ${GLARE.toFixed(2)} / glare, 0.65 ); reflectedLight.directDiffuse *= glare; reflectedLight.directSpecular *= glare; lampSum *= glare; // right under a mast the ground gets many times the light of the road; a camera set for the road would show it pure white
			#ifdef STANDARD
				reflectedLight.indirectDiffuse += lampSum * material.diffuseContribution * RECIPROCAL_PI * ${BOUNCE.toFixed(3)} * ( 0.5 - 0.4 * dot( geometryNormal, viewMatrix[ 1 ].xyz ) ); // what faces away from the lamps is lit by what faces them
				reflectedLight.indirectDiffuse += min( lampFloor, vec3( 1.5 * uLampLevel.y ) ) * material.diffuseContribution * RECIPROCAL_PI * ( 0.25 - 0.19 * dot( geometryNormal, viewMatrix[ 1 ].xyz ) );
				#ifdef USE_CLEARCOAT
				for ( int k = 0; k < ${ROW}; k ++ ) { // the lamps further along the track, mirrored in the paint
					int id = uLampRow[ k ]; if ( id < 0 ) break; if ( any( equal( ids, uvec4( id ) ) ) || ! lampBeam( uint( id ), lampAt, to, light ) ) continue;
					vec3 dir = ( viewMatrix * vec4( to, 0.0 ) ).xyz; float nl = dot( geometryClearcoatNormal, dir ); if ( nl > 0.0 ) clearcoatSpecularDirect += nl * light * BRDF_GGX_Clearcoat( dir, geometryViewDir, geometryClearcoatNormal, material );
				}
				material.clearcoatRoughness = ownCoat;
				#endif
				material.roughness = ownRough;
			#endif
		}
	}
#endif`);
// Every material gets the lamps, whoever wrote it.
THREE.Material.prototype.onBeforeCompile = function lampsEverywhere(shader) { Object.assign(shader.uniforms, LAMPS); };
