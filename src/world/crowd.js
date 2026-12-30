// Spectators: real people (Microsoft Rocketbox avatars) photographed from eight sides by scripts/people/bake.mjs, drawn as upright
// pictures that turn to the camera and are lit as if they were round. Each gets their own clothes, posture and moment to cheer.
import * as THREE from 'three';
import { loadTexture, patch } from './util.js';
import { PLACE } from './places.js';

const COLS = 42, ROWS = 16, POSES = 5, VIEWS = 8, PEOPLE = 16, LAP = 0, CLAP = 1, PHONE = 3, STAND = 4; // the sheet's layout, as bake.mjs writes it
const FEET = 0.47; // m from the bottom of a picture up to the seat
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
// What race fans wear: mostly dark, white and grey, with the teams' colours in between.
const CLOTHES = ['#d8d8d4', '#d8d8d4', '#e6e4dc', '#191b20', '#191b20', '#24262b', '#53575d', '#8b8f94', '#14204a', '#14204a', '#1b3157', '#4a6484', '#b3121c', '#b3121c', '#a81a20', '#e0660c', '#e0660c', '#0b7f78', '#6d1f28', '#2c4a34', '#b8a27c', '#c9b14a'];

if (PLACE.fans === 'red') CLOTHES.push(...Array(16).fill('#b3121c'), ...Array(8).fill('#c4161f'), ...Array(5).fill('#8f0f17'), '#e8c21c', '#e8c21c'); // the tifosi

let MAT = null;
function crowdMaterial(time) {
  const uniforms = { uTime: time, uFocus: { value: new THREE.Vector3(0, -1e4, 0) }, uPeople: { value: loadTexture(`${import.meta.env.BASE_URL}tex/people.webp`, { srgb: true, wrap: false }) }, uShape: { value: loadTexture(`${import.meta.env.BASE_URL}tex/people_n.webp`, { wrap: false }) } };
  const mat = patch(new THREE.MeshStandardMaterial({ roughness: 0.9, alphaTest: 0.4, alphaToCoverage: true }), 'crowd', { uniforms,
    vertHead: `attribute vec4 iPlace, iWho, iTint; uniform float uTime; uniform vec3 uFocus; varying vec2 vCell; varying vec3 vRight, vFace; varying vec4 vTint; varying float vUp, vSit;`,
    vert: {
      beginnormal_vertex: 'vec3 toCam = cameraPosition - iPlace.xyz; vFace = normalize(vec3(toCam.x, 0.0, toCam.z)); vRight = vec3(vFace.z, 0.0, -vFace.x); vec3 objectNormal = vFace;',
      begin_vertex: `float near = 1.0 - smoothstep(25.0, 110.0, distance(uFocus, iPlace.xyz)), wave = fract(iWho.z * 7.31 + floor(uTime * 0.12 + iWho.z * 5.0) * 0.37), pose = iWho.y;
        if (pose < 3.5 && wave < 0.05 + 0.3 * near) pose = 2.0; else if (pose < 0.5 && wave > 0.93 - 0.25 * near) pose = 3.0; // more of them are on their feet when the cars come by
        bool sit = pose < 1.5 || (pose > 2.5 && pose < 3.5); vec3 way = vec3(sin(iPlace.w), 0.0, cos(iPlace.w)); float a = degrees(atan(-dot(way, vRight), dot(way, vFace))), view = abs(a) > 125.0 ? 7.0 : clamp(floor(a / 30.0 + 3.5), 0.0, 6.0);
        float tall = sit ? 1.5 : 2.32, cell = (iWho.x * ${POSES}.0 + pose) * ${VIEWS}.0 + view, col = mod(cell, ${COLS}.0), row = floor(cell / ${COLS}.0), hop = pose > 1.5 && pose < 2.5 ? 0.05 * abs(sin(uTime * (5.0 + 2.0 * iWho.z) + iWho.z * 40.0)) : 0.0;
        vCell = vec2((col + 0.5 + (uv.x - 0.5) * 0.97) / ${COLS}.0, 1.0 - (row + 1.0 - 0.985 * uv.y - 0.0075) / ${ROWS}.0); vTint = iTint; vUp = uv.y; vSit = sit ? 1.0 : 0.0;
        vec3 transformed = iPlace.xyz + (vRight * (uv.x - 0.5) * tall * 0.75 + vec3(0.0, uv.y * tall, 0.0)) * iWho.w + vec3(0.0, hop - ${FEET}, 0.0);`,
    },
    fragHead: 'uniform sampler2D uPeople, uShape; varying vec2 vCell; varying vec3 vRight, vFace; varying vec4 vTint; varying float vUp, vSit;',
    frag: {
      map_fragment: `vec4 who = texture2D(uPeople, vCell), shape = texture2D(uShape, vCell); vec2 px = fwidth(vCell) * vec2(6048.0, 3072.0); float small = clamp(log2(max(px.x, px.y)), 0.0, 5.0); who.a = clamp((who.a * (1.0 + small * 0.22) - 0.4) / max(fwidth(who.a), 0.12) + 0.4, 0.0, 1.0); // keeps far-off people from thinning away
        float shirt = shape.b * (vTint.a > 1.5 ? 1.0 : step(mix(0.43, 0.40, vSit), vUp)), lum = dot(who.rgb, vec3(0.3, 0.6, 0.1)); vec3 cloth = vTint.rgb * clamp(0.35 + lum * 3.2, 0.3, 1.25); diffuseColor = vec4(mix(who.rgb, cloth, shirt * min(vTint.a, 1.0)), who.a);
        diffuseColor.rgb *= mix(1.0, mix(0.42, 1.0, smoothstep(0.1, 0.62, vUp)), vSit); // legs and laps sit in the shade of the row in front
        diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1))), diffuseColor.rgb, 0.78) * vec3(0.98, 0.91, 1.04); // measured on pictures of eight circuits, a stand full of people is a pinkish grey: red 1, green 0.83, blue 0.84`,
      normal_fragment_maps: 'vec3 bent = vec3(shape.xy * 2.0 - 1.0, 0.0); bent.z = sqrt(max(0.05, 1.0 - dot(bent.xy, bent.xy))); normal = normalize((viewMatrix * vec4(vRight * bent.x + vec3(0.0, bent.y, 0.0) + vFace * bent.z, 0.0)).xyz);',
    } });
  mat.userData.uniforms = uniforms; return mat;
}

const QUAD = new THREE.PlaneGeometry(1, 1);
/** A block of people. seats: matrices with each seat's place and the way it faces (+z). stand: share on their feet, or a function that says so for each; suit: one colour for everybody, like marshals. */
export function makeCrowd(seats, time, { stand = 0, suit = null } = {}) {
  const n = seats.length, place = new Float32Array(n * 4), who = new Float32Array(n * 4), tint = new Float32Array(n * 4), c = new THREE.Color(), box = new THREE.Box3(), v = new THREE.Vector3();
  seats.forEach((m, i) => {
    const e = m.elements, pose = (typeof stand === 'function' ? stand(i) : Math.random() < stand) ? STAND : pick([LAP, LAP, LAP, CLAP, PHONE]); place.set([e[12], e[13], e[14], Math.atan2(e[8], e[10])], i * 4); who.set([(Math.random() * PEOPLE) | 0, pose, Math.random(), 0.93 + Math.random() * 0.12], i * 4);
    c.set(suit || pick(CLOTHES)); tint.set([c.r, c.g, c.b, suit ? 2 : Math.random() < (pose === STAND ? 0.8 : 0.3) ? 0 : 0.92 /* the hem of a shirt shows on somebody standing, so most of them keep the clothes they were photographed in */], i * 4); box.expandByPoint(v.set(e[12], e[13], e[14]));
  });
  const g = new THREE.InstancedBufferGeometry(); g.index = QUAD.index; g.setAttribute('position', QUAD.attributes.position); g.setAttribute('normal', QUAD.attributes.normal); g.setAttribute('uv', QUAD.attributes.uv); g.instanceCount = n;
  for (const [k, a] of [['iPlace', place], ['iWho', who], ['iTint', tint]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(a, 4));
  g.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += 2; g.boundingBox = box.expandByScalar(2);
  const mesh = new THREE.Mesh(g, (MAT ||= crowdMaterial(time))); mesh.receiveShadow = true; mesh.castShadow = false;
  return { group: mesh, material: MAT, center: g.boundingSphere.center.clone(), radius: g.boundingSphere.radius };
}
