// Time of day: photographed skies, one shadow-casting key light (the low sun, then the floodlights) and haze.
import { BOUNCE } from './build.js';
import * as THREE from 'three';
import { grab, picture, rng } from './util.js';

import { PLACE } from './places.js';
import { LAMPS as BULBS, ShadePicker, switchOn } from './lamps.js';
const SUN_AZIMUTH = PLACE.sun; // degrees clockwise from north, late on race day
// exposure and key belong together: how bright the picture is, and how bright the ground usually is at that hour, from which the camera's iris (post.js) judges shade and glare
// grade: how the film turns out (post.js): the tint of shade and of light, how far shade is opened up (as a television camera does), how black black is, how strong the contrast is and how much the corners darken; leaf: how far greens turn to gold, and how much green they lose; sheen: the sky's gleam on the tyres; glow: how bright the lights on the steering wheel are; dark: how far the cockpit falls into the dark (seat.js). veil: thin cloud or haze that turns the sky pale, as [colour, how much of the sky it hides, and its colour overhead if that differs].
const PLAIN = { low: [1, 1, 1], high: [1, 1, 1], open: 0.5, black: 0.03, curve: 0.02, edge: 0.6, sat: 1.06, glow: 1, dark: 0.9, leaf: [0, 0], sheen: [0, 0, 0] }, GOLD = { low: [0.97, 0.98, 1.03], high: [1.02, 1.0, 0.95], open: 0.45, black: 0.03, curve: 0.15, edge: 0.9, sat: 1.0, glow: 1.2, dark: 0.92, leaf: [0.85, 0.06], sheen: [0.020, 0.026, 0.030] }, STORM = { low: [0.80, 0.94, 1.12], high: [0.99, 1.0, 0.98], open: 0.45, black: 0.035, curve: 0.15, edge: 0.9, sat: 0.74, glow: 2, dark: 0.92, leaf: [0, 0.6], sheen: [0.030, 0.052, 0.078] };
const LIT = { ...PLAIN, sat: 1.12, dark: 0.35 }; // under floodlights: strong colours, and a cockpit that still catches some light
export const TIMES = {
  day: { label: 'Daylight', file: 'sky_day', night: 0, sun: 9.4, color: 0xfff0da, at: PLACE.day, hemi: 0.4, hemiColor: 0xcfe0f7, env: 0.92, sky: 0.95, exposure: 0.7, key: 0.185, bloom: 0.004, fog: 0xb9c7d6, fogD: 0.00013, haze: 0.00012, grade: { ...PLAIN, low: [1.06, 1.0, 0.88], dark: 0.25, leaf: [0.2, 0], sheen: [0.02, 0.024, 0.03] } },
  sunset: { label: 'Sunset', file: 'sky_sunset', night: 0, sun: 10.5, color: 0xffdcae, elev: 13, hemi: 0.16, hemiColor: 0xd6dce4, env: 0.27, sky: 0.95, exposure: 0.95, key: 0.1, bloom: 0.012, fog: 0xc7a68c, fogD: 0.00016, haze: 0.00055, veil: [[1.6, 0.98, 0.48], 0.7, [0.34, 0.44, 0.64]], grade: GOLD },
  twilight: { label: 'Floodlit dusk', file: 'sky_dusk', night: 0.75, lamps: 4.4, sun: 3.7, second: 2.6, color: 0xfff6ea, elev: 48, hemi: 0.3, env: 0.15, sky: 0.2, exposure: 1.08, key: 0.095, bloom: 0.04, fog: 0x2b2b3a, fogD: 0.00022, haze: 0.00008, grade: LIT },
  night: { label: 'Night', file: null, night: 1, lamps: 4.7, sun: 3.9, second: 2.7, color: 0xf6f6ff, elev: 48, hemi: 0.3, env: 0.55, sky: 1, exposure: 1.22, key: 0.08, bloom: 0.05, fog: 0x15131c, fogD: 0.0002, haze: 0.00006, grade: LIT },
};

// The weather a circuit is known for. A look file names one of these (`sky: 'white'`), and may change single numbers of any hour as well (`sky: { as: 'white', day: { sun: 3 } }`).
const SKIES = {
  clear: { file: 'sky_clear', sky: 4.6, env: 1.95, fog: 0xc3d0dc }, // not a cloud, pale towards the horizon
  cumulus: { file: 'sky_cumulus', sky: 2.1, env: 0.86 }, // heaps of cloud in a blue sky, white far away
  veil: { file: 'sky_veil', sky: 3, env: 0.86, sun: 7.6, hemi: 0.5 }, // big bright streaks of cloud with the sun behind them
  white: { file: 'sky_white', sky: 4.6, env: 1.5, sun: 2.6, color: 0xfbf7f0, hemi: 0.75, hemiColor: 0xe6ebf2, fog: 0xc9ced4, fogD: 0.00018 }, // an even white sheet of cloud: hardly any shadow
};
{ const own = typeof PLACE.sky === 'string' ? { as: PLACE.sky } : PLACE.sky ?? {}; for (const k of Object.keys(TIMES)) { const more = { ...(k === 'day' ? SKIES[own.as] : null), ...own[k] }; TIMES[k] = { ...TIMES[k], ...more, grade: { ...TIMES[k].grade, ...more.grade } }; } }

// The same hours in the rain: no sun to speak of, light from the whole sky, and air you can see.
const RAIN = { file: 'sky_rain', at: undefined, sun: 0.9, color: 0xe6ecf2, elev: 62, hemi: 0.42, hemiColor: 0xd5dde6, env: 0.5, sky: 1.5, exposure: 0.74, key: 0.06, fog: 0x7d8b98, fogD: 0.0006, haze: 0.0032, bloom: 0.02, veil: [[1.25, 1.24, 1.12], 0.8], grade: STORM };
export const WET_TIMES = { day: { ...TIMES.day, ...RAIN }, sunset: { ...TIMES.sunset, ...RAIN, color: 0xffe0c8, hemiColor: 0xe8d8cc, sun: 0.7, env: 0.45, sky: 1.0, exposure: 0.8, key: 0.06, fog: 0x77716e, bloom: 0.04, veil: [[1.3, 1.1, 0.86], 0.8] }, twilight: { ...TIMES.twilight, file: 'sky_rain', env: 0.16, sky: 0.085, fog: 0x2a2d35, haze: 0.0008, fogD: 0.0004 }, night: { ...TIMES.night, fog: 0x1d1c22, haze: 0.0007, fogD: 0.0004 } };

// The photographed skies come packed small (scripts/sky.py): a JPEG, a coarse map of how much brighter each part really is, and the pixels too bright for
// either, mostly the sun. The graphics card puts them back together at full range, turned so the sun sits at the circuit's real bearing.
// The haze and the bright veil that lie over the photograph. The brightest pixels, which come apart from the rest, get exactly the same: without it their patch had a hard edge.
const haze = `precision highp float; precision highp int; uniform int uShift, uW, uH; uniform float uSoft, uVeilK, uSunX; uniform vec3 uVeil, uOver;
  vec3 hazed(vec3 c, int x, int y) {
    float el = (0.5 - (float(y) + 0.5) / float(uH)) * 180.0; vec3 milk = vec3(0.80, 0.91, 1.04) * 1.35; // humid air: pale and bright low down, less blue overhead, as a camera on a car sees it
    c = mix(c, mix(vec3(dot(c, vec3(0.25, 0.6, 0.15))), c, 0.86) * 1.3 + 0.03, uSoft); c = mix(c, milk, uSoft * (el > 0.0 ? 0.10 + 0.66 * exp(-el / 8.0) : 0.0)); if (uVeilK > 0.0 && el > 0.0) { float side = abs(fract((float(x) - uSunX) / float(uW) + 0.5) - 0.5) * 2.0; float up_ = smoothstep(4.0, 34.0, el); c = mix(c, mix(uVeil * (0.62 + 0.3 * exp(-el / 22.0)) * (0.72 + 0.6 * exp(-side * side * 9.0)), uOver, up_), uVeilK * mix(1.0, uOver == uVeil ? 1.0 : 0.6, up_)); } return c;
  }`;
const unpack = { vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: `${haze} uniform sampler2D tBase, tGain; uniform int uGW, uGH; uniform vec3 uFloor;
  float gain(int x, int y) { return texelFetch(tGain, ivec2(x, y), 0).r * 255.0 / 16.0 - 12.0; }
  void main() {
    int x = (int(gl_FragCoord.x) - uShift + uW) % uW, y = uH - 1 - int(gl_FragCoord.y); vec3 s = texelFetch(tBase, ivec2(x, y), 0).rgb, c = mix(s / 12.92, pow((s + 0.055) / 1.055, vec3(2.4)), step(0.04045, s));
    vec2 g = (vec2(x, y) + 0.5) / 16.0 - 0.5; float gy = clamp(g.y, 0.0, float(uGH - 1)); int y0 = int(floor(gy)), y1 = min(y0 + 1, uGH - 1), x0 = int(floor(g.x)), x1 = (x0 + 1) % uGW; float fy = gy - float(y0), fx = g.x - float(x0); x0 = (x0 + uGW) % uGW;
    c *= exp2(mix(mix(gain(x0, y0), gain(x1, y0), fx), mix(gain(x0, y1), gain(x1, y1), fx), fy));
    c = hazed(c, x, y); float el = (0.5 - (float(y) + 0.5) / float(uH)) * 180.0; if (uFloor.r > 0.0) c = mix(c, uFloor, smoothstep(0.0, -2.5, el)); gl_FragColor = vec4(c, 1.0);
  }` };
const dots = { vertexShader: 'attribute vec3 color; varying vec3 vC; void main() { vC = color; gl_PointSize = 1.0; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: `${haze} varying vec3 vC; void main() { gl_FragColor = vec4(hazed(vC, (int(gl_FragCoord.x) - uShift + uW) % uW, uH - 1 - int(gl_FragCoord.y)), 1.0); }` };
// shade(texture) is handed the sky without its sun, which is what lights the shade: the sun itself is the key light, and counting it here too would light every shadow.
// floor: the colour of the track, which is what paint and shade see below the horizon instead of the ground in the photograph.
export async function packedSky(renderer, url, azimuth, shade, soft = 0, floor = null, veil = null) {
  const [{ img }, bin] = await Promise.all([grab(url + '.jpg').then((b) => picture(b, false)), grab(url + '.bin').then((b) => b.arrayBuffer())]);
  const [w, h, gw, gh, sunX, n] = new Uint32Array(bin, 0, 8), a = THREE.MathUtils.degToRad(azimuth), want = (Math.atan2(-Math.cos(a), Math.sin(a)) / (2 * Math.PI) + 0.5) * w, shift = ((Math.round(want - sunX) % w) + w) % w;
  const base = new THREE.Texture(img); base.flipY = false; base.generateMipmaps = false; base.minFilter = base.magFilter = THREE.NearestFilter; base.colorSpace = THREE.NoColorSpace; base.needsUpdate = true;
  const gain = new THREE.DataTexture(new Uint8Array(bin, 32, gw * gh), gw, gh, THREE.RedFormat); gain.needsUpdate = true;
  const at = new Uint16Array(bin, 32 + gw * gh, n * 2), e = new Uint8Array(bin, 32 + gw * gh + n * 4, n * 4), pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const k = 2 ** (e[i * 4 + 3] - 128) / 255; pos.set([(((at[i * 2] + shift) % w) + 0.5) / w * 2 - 1, (h - at[i * 2 + 1] - 0.5) / h * 2 - 1, 0], i * 3); col.set([e[i * 4] * k, e[i * 4 + 1] * k, e[i * 4 + 2] * k], i * 3); }
  const out = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), scene = new THREE.Scene(), cam = new THREE.Camera();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...unpack, uniforms: { tBase: { value: base }, tGain: { value: gain }, uShift: { value: shift }, uW: { value: w }, uH: { value: h }, uGW: { value: gw }, uGH: { value: gh }, uSoft: { value: soft }, uSunX: { value: sunX }, uVeil: { value: new THREE.Vector3(...(veil?.[0] ?? [0, 0, 0])) }, uOver: { value: new THREE.Vector3(...(veil?.[2] ?? veil?.[0] ?? [0, 0, 0])) }, uVeilK: { value: veil?.[1] ?? 0 }, uFloor: { value: new THREE.Color(0, 0, 0) } }, depthTest: false, depthWrite: false }));
  const pts = new THREE.BufferGeometry(); pts.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pts.setAttribute('color', new THREE.BufferAttribute(col, 3)); const sun = new THREE.Points(pts, new THREE.ShaderMaterial({ ...dots, uniforms: quad.material.uniforms, depthTest: false, depthWrite: false })); sun.renderOrder = 1; quad.frustumCulled = sun.frustumCulled = false; scene.add(quad, sun);
  const was = renderer.getRenderTarget(), tone = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; out.texture.mapping = THREE.EquirectangularReflectionMapping; out.texture.colorSpace = THREE.LinearSRGBColorSpace; if (shade) { const under = quad.material.uniforms.uFloor.value; if (floor) under.copy(floor); sun.visible = false; renderer.setRenderTarget(out); renderer.render(scene, cam); renderer.setRenderTarget(was); shade(out.texture); sun.visible = true; under.setRGB(0, 0, 0); }
  renderer.setRenderTarget(out); renderer.render(scene, cam); renderer.setRenderTarget(was); renderer.toneMapping = tone;
  img.close?.(); for (const d of [base, gain, pts, quad.geometry, quad.material, sun.material]) d.dispose(); return out;
}
// After dark: near-black overhead, a hazy glow of city and track light low down, and a few stars.
function nightSky() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 1024);
  for (const [at, col] of PLACE.uplit ? [[0, '#030409'], [0.28, '#080910'], [0.4, '#14121b'], [0.46, '#2a2024'], [0.49, '#4a332a'], [0.5, '#5c3f2e'], [0.52, '#1a1414'], [1, '#08080a']] : [[0, '#010207'], [0.3, '#03060f'], [0.44, '#0b1124'], [0.485, '#1d2034'], [0.5, '#2c2836'], [0.52, '#121217'], [1, '#08080a']]) gr.addColorStop(at, col); // over a big city the air itself glows brown, and hides most stars
  g.fillStyle = gr; g.fillRect(0, 0, 2048, 1024);
  for (let k = 0; k < (PLACE.uplit ? 90 : 900); k++) { const y = Math.random() ** 1.6 * 400; g.fillStyle = `rgba(255,255,255,${0.15 + Math.random() * 0.5 * (1 - y / 400)})`; g.fillRect(Math.random() * 2048, y, 1.4, 1.4); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; return t;
}
// What car paint reflects under floodlights, apart from the lamps themselves (lamps.js): the lit road below, walls, fences and boards along the horizon, and a dark sky with a little haze.
function litSurroundings() {
  const w = 512, h = 256, data = new Float32Array(w * h * 4), r = rng(511), smooth_ = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, boards = [];
  for (let x = 0; x < w;) { const n = 10 + Math.floor(r() * 34), c = [[0.30, 0.30, 0.31], [0.27, 0.05, 0.05], [0.05, 0.10, 0.27], [0.25, 0.20, 0.05], [0.06, 0.20, 0.12], [0.12, 0.12, 0.13], [0.22, 0.22, 0.23]][Math.floor(r() * 7)], high = 4 + r() * 3; for (let k = 0; k < n && x < w; k++, x++) boards.push({ c, high, post: k % 9 === 0 ? 1.6 : 1, crowd: 0.6 + 0.4 * r() }); }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const el = -90 + ((y + 0.5) / h) * 180, b = boards[x], sky = 0.004 + 0.035 * Math.exp(-Math.max(0, el) / 9), road = 0.15 - 0.05 * smooth_(-8, -60, el), wall = smooth_(-3.2, -2.4, el) * (1 - smooth_(b.high - 0.6, b.high, el)), mesh = 0.05 * b.post * b.crowd * smooth_(b.high - 0.6, b.high, el) * (1 - smooth_(13, 17, el));
    const under = el < 0 ? [road, road * 0.98, road * 0.94] : [sky * 0.95 + mesh, sky + mesh, sky * 1.15 + mesh]; data.set([...under.map((v, i) => v * (1 - wall) + b.c[i] * wall), 1], (y * w + x) * 4);
  }
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.LinearSRGBColorSpace; t.needsUpdate = true; return t;
}

// Two layers of shadow for the key light: a sharp one round the car, redrawn every frame, and one over the whole circuit, drawn once each time the light
// changes. The second belongs to a light of its own without any brightness, the first in the list, so three.js looks after its picture; here the sun's shade fades over to it.
const SHADE = 'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;', CHUNK = THREE.ShaderChunk.lights_fragment_begin, DIR = CHUNK.lastIndexOf('RE_Direct( directLight', CHUNK.indexOf('NUM_RECT_AREA_LIGHTS'));
if (!CHUNK.includes(SHADE) || DIR < CHUNK.indexOf(SHADE)) throw new Error('three.js lights its scenes differently now: see the two layers of shadow in sky.js');
THREE.ShaderChunk.lights_fragment_begin = (CHUNK.slice(0, DIR) + `if ( directLight.color != vec3( 0.0 ) )
		` + CHUNK.slice(DIR)).replace(SHADE, `if ( directLight.color != vec3( 0.0 ) ) {
		#if UNROLLED_LOOP_INDEX > 0 && UNROLLED_LOOP_INDEX == NUM_DIR_LIGHT_SHADOWS - 1
		if ( directLight.visible && receiveShadow && directionalLights[ 0 ].color == vec3( 0.0 ) ) {
			vec2 off = abs( vDirectionalShadowCoord[ i ].xy - 0.5 ); float far_ = smoothstep( 0.43, 0.49, max( off.x, off.y ) ), shade = 1.0;
			if ( far_ < 1.0 ) shade = getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] );
			vec3 w = vDirectionalShadowCoord[ 0 ].xyz + vec3( 0.0, 0.0, directionalLightShadows[ 0 ].shadowBias );
			if ( far_ > 0.0 && w.x > 0.0 && w.x < 1.0 && w.y > 0.0 && w.y < 1.0 && w.z < 1.0 ) shade = mix( shade, texture( directionalShadowMap[ 0 ], w ), far_ ); // one look is enough that far away
			directLight.color *= shade;
		}
		else
		#endif
		${SHADE}
		}`);

// three.js looks at five scattered places behind a soft shadow's edge, which leaves gaps: thin things such as a front wing came out as rows of dots. Four looks placed
// and weighted so that together they cover three dots by three evenly (I. Castano, "Shadow Mapping Summary") leave none, and cost less.
const LOOKS = /vec2 radius = shadowRadius \* texelSize;[\s\S]*?\) \* 0\.2;/, SOFT = THREE.ShaderChunk.shadowmap_pars_fragment; if (!LOOKS.test(SOFT)) throw new Error('three.js softens its shadows differently now: see sky.js');
THREE.ShaderChunk.shadowmap_pars_fragment = SOFT.replace(LOOKS, `vec2 at = shadowCoord.xy * shadowMapSize, corner = floor( at + 0.5 ), s = at + 0.5 - corner, w0 = 3.0 - 2.0 * s, w1 = 1.0 + 2.0 * s;
				vec2 p0 = ( corner - 0.5 + ( 2.0 - s ) / w0 - 1.0 ) * texelSize, p1 = ( corner - 0.5 + s / w1 + 1.0 ) * texelSize;
				shadow = (
					w0.x * w0.y * texture( shadowMap, vec3( p0, shadowCoord.z ) ) + w1.x * w0.y * texture( shadowMap, vec3( p1.x, p0.y, shadowCoord.z ) ) +
					w0.x * w1.y * texture( shadowMap, vec3( p0.x, p1.y, shadowCoord.z ) ) + w1.x * w1.y * texture( shadowMap, vec3( p1, shadowCoord.z ) )
				) / 16.0;`);

const LAMPS = new THREE.Color(0xffefd8); // the light of a tunnel's lamps
export function makeSky(scene, renderer, base, shadowSize, spots) { // spots: points all round the circuit, which the wide shadow picture has to cover
  const R = 40, pmrem = new THREE.PMREMGenerator(renderer), cache = {}, sun = new THREE.DirectionalLight(0xffffff, 1), hemi = new THREE.HemisphereLight(0xc8d4ea, 0x7a6a55, 0.4), dir = new THREE.Vector3(), snap = new THREE.Matrix4(), inv = new THREE.Matrix4(), q = new THREE.Vector3();
  sun.castShadow = true; sun.shadow.mapSize.set(shadowSize, shadowSize); Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 900 });
  const wide = new THREE.DirectionalLight(0xffffff, 0), tiny = new THREE.WebGLRenderTarget(4, 4), blind = new THREE.PerspectiveCamera(1, 1, 0.01, 0.02), MARGIN = 180, DEEP = 4000; wide.castShadow = true; wide.shadow.autoUpdate = false; wide.shadow.mapSize.setScalar(shadowSize >= 2048 ? 4096 : 2048); Object.assign(wide.shadow, { bias: -0.0002, normalBias: 1.5 }); scene.add(wide, wide.target); /* first of the lights, and the sun last: the shader counts on it */
  // after dark the lamps themselves give the light (lamps.js); these two only carry the shadows of the two strongest near the car, each seen from its lamp
  const eyes = [0, 1].map(() => new THREE.PerspectiveCamera(60, 1, 5, 220)), flat = [], lamp = new THREE.DirectionalLight(0xfff4e4, 0), R2 = 20; lamp.castShadow = true; lamp.shadow.mapSize.set(shadowSize / 2, shadowSize / 2); Object.assign(lamp.shadow.camera, { left: -R2, right: R2, top: R2, bottom: -R2, near: 1, far: 300 }); lamp.shadow.bias = -0.0004; lamp.shadow.normalBias = 0.02; scene.add(lamp, lamp.target);
  // Under floodlights each shadow picture is only of what can shade the road round the car. Trees, posts and seats in their thousands stand too far away for that, and the driver's clothes only shade the driver.
  let floodlit = false; for (const l of [lamp, sun]) { const own = l.shadow.getFrustum(), near = { intersectsObject: (o) => !o.isInstancedMesh && !/^(suit|glove|seat|crown|people)$/.test(o.name || o.material.name) && !o.geometry.attributes.aShade && own.intersectsObject(o) }; l.shadow.getFrustum = () => (floodlit ? near : own); }
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.025; scene.add(sun, sun.target, hemi); flat.push(lamp.shadow.camera, sun.shadow.camera); scene.fog = new THREE.FogExp2(0xffffff, 0.0002);
  return {
    night: 0, bloom: 0.1, grade: PLAIN, name: null, cover: 0, air: { density: 0, sun: dir, color: scene.fog.color, glow: new THREE.Color() }, // air: what the haze between us and far things looks like (post.js)
    // Draws the shadows of the whole circuit, once. Things that move are hidden from it.
    layShade(moving) {
      if (!this.stale || !wide.visible) return; this.stale = false; const box = new THREE.Box3(), size = q.clone(), cam = wide.shadow.camera; for (const p of spots) box.expandByPoint(size.copy(p).applyMatrix4(inv)); box.getCenter(q); box.getSize(size);
      Object.assign(cam, { left: -size.x / 2 - MARGIN, right: size.x / 2 + MARGIN, top: size.y / 2 + MARGIN, bottom: -size.y / 2 - MARGIN, near: 1, far: size.z + DEEP }); cam.updateProjectionMatrix(); wide.target.position.copy(q.applyMatrix4(snap)); wide.position.copy(q).addScaledVector(dir, (size.z + DEEP) / 2); wide.target.updateMatrixWorld(); wide.updateMatrixWorld();
      const seen = moving.map((o) => o.visible), was = renderer.getRenderTarget(); for (const o of moving) o.visible = false; wide.shadow.needsUpdate = true; renderer.setRenderTarget(tiny); renderer.render(scene, blind); renderer.setRenderTarget(was); moving.forEach((o, i) => { o.visible = seen[i]; });
    },
    // Under a tunnel's roof most of the sky is hidden. in_: 0 or 1; the change takes about a third of a second, like driving in.
    shelter(in_, dt) { this.cover += (in_ - this.cover) * Math.min(1, dt * 6); const t = this.now; if (!t) return; const k = this.cover * (1 - t.night); scene.environmentIntensity = t.env * (1 - 0.55 * k); hemi.intensity = t.hemi + 0.4 * k; hemi.color.set(t.hemiColor ?? 0xc8d4ea).lerp(LAMPS, k); this.bloom = t.bloom * (1 - 0.9 * this.cover * t.night); /* so many lamps so close would veil the whole picture */ },
    async set(name, wet = false) {
      if (name === 'race') name = PLACE.time; const t = (wet ? WET_TIMES : TIMES)[name], key = (t.file ?? 'night') + (t.night ? '*' : '') + (t.veil ?? ''), ask = this.ask = {}; this.name = name;
      if (!cache[key]) {
        if (t.file) { let env; const flat = await packedSky(renderer, `${base}tex/${t.file}`, t.at?.[0] ?? SUN_AZIMUTH, (sky) => { env = pmrem.fromEquirectangular(sky).texture; }, PLACE.wild && key === 'sky_day' ? 1 : 0, new THREE.Color(t.color).lerp(new THREE.Color(1, 1, 1), 0.5).multiplyScalar(t.key / t.env), t.veil), cube = new THREE.WebGLCubeRenderTarget(flat.height).fromEquirectangularTexture(renderer, flat.texture); cache[key] = { bg: cube.texture, env }; flat.dispose(); } // the sky is drawn from the cube; the flat picture is only needed to make it
        else { const bg = nightSky(); cache[key] = { bg, env: pmrem.fromEquirectangular(litSurroundings()).texture }; }
      }
      if (this.ask !== ask) return; this.now = t; // another choice was made while this one loaded
      scene.background = cache[key].bg; scene.environment = cache[key].env; scene.backgroundIntensity = t.sky; scene.environmentIntensity = t.env;
      const a = THREE.MathUtils.degToRad(t.at?.[0] ?? SUN_AZIMUTH), e = THREE.MathUtils.degToRad(t.at?.[1] ?? t.elev); dir.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); snap.lookAt(dir, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)); inv.copy(snap).invert();
      floodlit = !!t.night; switchOn(t.night); lamp.visible = !!t.second; wide.visible = !t.second; /* floodlights only reach so far, and some surfaces have no room for a third shadow picture */ lamp.intensity = 0; BULBS.uLampLevel.value.set(t.night ? t.lamps : 0, this.always ? 1.6 * (1 - 0.45 * t.night) : 0); [lamp, sun].forEach((l, i) => { l.shadow.camera = (t.night ? eyes : flat)[i]; l.shadow.normalBias = t.night ? 0.04 : [0.02, 0.025][i]; l.shadow.bias = t.night ? -0.00006 : -0.0004; }); BULBS.uLampShade.value.set(-1, -1, 0, 0); lamp.shadow.intensity = 0.92;
      sun.intensity = t.night ? 0 : t.sun; sun.shadow.intensity = 1 - 0.08 * t.night; sun.color.set(t.color); hemi.intensity = t.hemi; hemi.color.set(t.hemiColor ?? 0xc8d4ea); scene.fog.color.set(t.fog); scene.fog.density = t.fogD; renderer.toneMappingExposure = t.exposure; this.key = t.key; this.stale = true; this.night = t.night; BOUNCE.value = 0.028 * t.sun * Math.sin(e) * (1 - 0.6 * t.night); this.grade = t.grade; this.bloom = t.bloom; this.air.density = t.haze; this.air.glow.set(t.color).multiplyScalar(0.55 * (1 - t.night));
    },
    lamps(list) { this.pick = new ShadePicker(list); this.bulbs = list; this.always = list.some((l) => l.always); },
    // Which lamps stand nearest the car: car paint mirrors them, and the two strongest throw its shadows.
    underLamps(p, camera, roofed) {
      const s = this.pick.at(p.x, -p.z, p.y + 0.5, roofed); BULBS.uLampRow.value.fill(-1).set(s.row); if (!this.night) return;
      q.set(0, 0, 0); if (camera.position.distanceTo(p) < 15) camera.getWorldDirection(q).setY(0).setLength(7); q.add(p); // mostly ahead of the car when the camera rides along
      [lamp, sun].forEach((l, i) => { const b = this.bulbs[s.slots[i]]; if (!b) return; l.position.set(b.x, b.z, -b.y); l.target.position.copy(q); l.updateMatrixWorld(); l.target.updateMatrixWorld(); const cam = l.shadow.camera, far = l.position.distanceTo(q); cam.near = far * 0.25; cam.far = far + 45; cam.fov = Math.min(90, 2 * THREE.MathUtils.radToDeg(Math.atan(21 / far))); cam.updateProjectionMatrix(); });
      BULBS.uLampShade.value.set(s.slots[0], s.slots[1], s.fade[0], s.fade[1]);
    },
    follow(p, camera, roofed = false) {
      if (this.pick && (this.night || this.always)) this.underLamps(p, camera, roofed); if (this.night) return;
      // keep the sharp shadows round the car, and mostly ahead of it when the camera rides along; moving in whole texels so they don't shimmer
      const texel = (2 * R) / sun.shadow.mapSize.x; q.set(0, 0, 0); if (camera.position.distanceTo(p) < 15) { camera.getWorldDirection(q).setY(0); q.setLength(Math.min(1, q.length()) * 22); } q.add(p).applyMatrix4(inv); q.x = Math.round(q.x / texel) * texel; q.y = Math.round(q.y / texel) * texel; q.applyMatrix4(snap);
      sun.target.position.copy(q); sun.position.copy(q).addScaledVector(dir, 400); sun.target.updateMatrixWorld();
    },
  };
}
