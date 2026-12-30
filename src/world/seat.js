import { Color, Vector3 } from 'three';

// The player's own car, seen from close by. From the driver's seat the camera is set for the bright road, so towards the evening the cockpit goes almost black: what glows on the wheel stands
// out, and only edges that catch the sun shine. In the rain the bodywork is covered in drops.
export const SEAT = { uSeat: { value: 0 }, uGlow: { value: 1 }, uRev: { value: 0 }, uDrops: { value: 0 }, uDropT: { value: 0 }, uSheen: { value: new Vector3() }, uDark: { value: 1 }, uCab: { value: new Vector3(0.28, 0.7, 0) }, uPad: { value: new Color(0x101114) }, uSew: { value: new Color(0x808080) } }; // uCab: where the driver sits along the car, and how high the edge of the cockpit is there; uPad, uSew: the colours of the padding beside the driver's head and of its stitches; // uDark: how far the cockpit falls into the dark; in daylight the road and the sky still light it, uGlow: how bright the wheel's lights are, uSeat: 1 while looking out of the cockpit, uRev: how many shift lights are on (0 to 1), uSheen: the sky's gleam on the shoulders of the tyres
const CLOTH = /^(glove|suit)$/, PLAIN = /plastic_interior|black_s|rubber/i, LIT = /steeringwheel|(^|_)sw(_|\.|$)|kers|indicator|clearled/i, SHIFT = /clearled/i, SPARE = /^generics/i, STUCK = /decals|_generics/i;

const DROPS = `
  vec4 sHash(vec3 p) { vec4 q = fract(vec4(p.xyzx) * vec4(0.1031, 0.1030, 0.0973, 0.1099)); q += dot(q, q.wzxy + 33.33); return fract((q.xxyz + q.yzzw) * q.zywx); }
  // one drop per cell of space, where the bodywork cuts through it: xyz is which way its surface leans, w how much of the point it covers
  vec4 bead(vec3 p, float size, float much, float rate) {
    vec3 q = p / size, id = floor(q), f = q - id; vec4 h = sHash(id + 71.0); float age = uDropT * rate * (0.5 + h.x) + h.y * 9.0, turn = floor(age); age -= turn; h = sHash(id + turn * 3.7); if (h.w > much) return vec4(0.0);
    vec3 d = f - 0.5 - (h.xyz - 0.5) * 0.34; float r = mix(0.16, 0.33, h.x * h.x) * smoothstep(0.0, 0.06, age) * smoothstep(1.0, 0.8, age), l = length(d); return vec4(d / max(r, 1e-3), smoothstep(r, r * 0.8, l));
  }`;

// The models' inner walls are bare painted sheets. In a real car the driver's head is held by thick padding, covered and stitched in the team's colour; in front of it and below, the monocoque's bare carbon shows.
const LINING = `
  void lineCab(vec3 n, float pads, inout vec3 c) { // pads: 0 for the parts that lie deeper, behind the padding
    vec3 p = vSeat - vec3(uCab.xy, 0.0); if (abs(p.z) > 0.30 || p.x < -0.6 || p.x > 0.9 || p.y > 0.09) return; gIn = smoothstep(0.02, -0.03, p.y) * smoothstep(0.29, 0.26, abs(p.z)); vec3 s = normalMatrix[2]; float wall = smoothstep(0.35, 0.60, abs(dot(n, normalize(s)))) * step(0.06, abs(p.z)) * max(smoothstep(0.70, 0.64, p.x), smoothstep(-0.06, -0.10, p.y)); c *= mix(1.0, 0.4, gIn * smoothstep(-0.08, -0.26, p.y)); if (wall <= 0.0) return;
    vec2 q = vec2(p.x - 0.13, p.y + 0.040), d = abs(q) - vec2(0.27, 0.052) + 0.030; float edge = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - 0.030; /* how far inside the padding, whose corners are round */ gPad = pads * wall * smoothstep(0.0008, -0.0008, edge); gBare = wall - gPad;
    vec2 w = p.xy / 0.0030, id = floor(w); float twill = mod(id.x + id.y, 4.0) < 2.0 ? w.x - id.x : w.y - id.y, fine = 1.0 - smoothstep(0.35, 0.9, max(fwidth(w.x), fwidth(w.y))); vec3 carbon = vec3(0.050, 0.052, 0.057) * mix(1.0, 0.8 + 0.4 * twill, fine);
    float sewn = smoothstep(0.0011, 0.0004, abs(edge + 0.011)) * step(0.35, fract((p.x + p.y) * 210.0)), piped = smoothstep(-0.0045, -0.0025, edge), grain = sHash(floor(vec3(p.xy, 0.0) / 0.0011)).x, soft = 0.5 + 0.5 * sin(p.x * 61.0 + 2.0 * sin(p.y * 47.0)) * sin(p.y * 73.0 + p.x * 23.0);
    vec3 pad = uPad * (0.80 + 0.10 * grain + 0.14 * soft) * mix(1.0, 0.45, smoothstep(0.004, 0.0, abs(edge + 0.011)) * 0.7) * mix(1.0, 0.35, piped); pad = mix(pad, uSew, sewn); pad *= mix(0.45, 1.0, smoothstep(-0.105, -0.02, p.y)); c = mix(mix(c, carbon, gBare), pad, gPad);
  }`;

export const seatKey = (name) => (SHIFT.test(name) ? 'shift' : LIT.test(name) ? 'lit' : CLOTH.test(name) ? 'cloth' : PLAIN.test(name) ? 'plain' : SPARE.test(name) ? 'spare' : STUCK.test(name) ? 'stuck' : ''); // which of the shaders below a material gets

const SHADED = 'if (uSeat > 0.0 && abs(vSeat.z) < 0.34 && abs(vSeat.x - uCab.x) < 0.9) diffuseColor.rgb *= mix(1.0, 0.30, smoothstep(-0.04, -0.09, vSeat.y - uCab.y));'; // stickers down inside the cockpit get hardly any light

/** Whether a see-through material holds stickers, which need stickered(). */
export const isSticker = (m) => !!m.isMeshStandardMaterial && STUCK.test(m.name || '') && !LIT.test(m.name || '');

/** The same shade for stickers that are see-through and lie on the paint, and get nothing else from seated(). */
export function stickered(shader) {
  shader.uniforms.uSeat = SEAT.uSeat; shader.uniforms.uCab = SEAT.uCab;
  shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSeat;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSeat = position;');
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSeat; uniform vec3 uCab; uniform float uSeat;').replace('#include <color_fragment>', `#include <color_fragment>\n${SHADED}`);
}

/** Adds the darkness of the cockpit, the glow of the wheel and the drops to one of a car's materials. */
export function seated(shader, name) {
  Object.assign(shader.uniforms, SEAT); const lit = LIT.test(name), put = (chunk, code) => { shader.fragmentShader = shader.fragmentShader.replace(`#include <${chunk}>`, `#include <${chunk}>\n${code}`); };
  shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSeat;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSeat = position;');
  put('common', `varying vec3 vSeat; uniform mat3 normalMatrix; uniform vec3 uSheen, uCab, uPad, uSew; uniform float uDark, uSeat, uGlow, uRev, uDrops, uDropT; float gDrop; float gPad = 0.0, gBare = 0.0, gIn = 0.0; ${DROPS} ${LINING}`);
  put('clearcoat_normal_fragment_maps', `gDrop = 0.0;
    if (gPad > 0.0) { vec2 b_ = vec2(vSeat.x - uCab.x - 0.13, vSeat.y - uCab.y + 0.040) / vec2(0.27, 0.052); normal = normalize(normal + gPad * (normalMatrix * vec3(0.7 * pow(max(b_.x, 0.0), 9.0), 0.9 * b_.y, 0.0))); }
    if (uDrops > 0.0) { float near_ = length(vViewPosition), k = uDrops * (1.0 - smoothstep(2.2, 5.0, near_)); if (k > 0.0) {
      vec4 a = bead(vSeat, 0.013, 0.42, 0.10), b = bead(vSeat + 3.1, 0.0062, 0.34, 0.16), c = bead(vec3(vSeat.x * 0.13 + uDropT * 0.09, vSeat.yz) + 7.7, 0.0085, 0.13, 0.05); /* standing drops, fine spray, and streaks the wind drags backwards */
      if (b.w > a.w) a = b; if (c.w > a.w) a = c; gDrop = a.w * k * (1.0 - smoothstep(1.2, 3.0, near_) * 0.6); vec3 lean = normalize(normalMatrix * a.xyz + normal * 0.05); normal = normalize(mix(normal, lean, gDrop * 0.62)); roughnessFactor = mix(roughnessFactor, 0.06, gDrop);
      #ifdef USE_CLEARCOAT
        clearcoatNormal = normalize(mix(clearcoatNormal, lean, gDrop * 0.62));
      #endif
    } }`);
  if (!lit && !CLOTH.test(name)) {
    if (SPARE.test(name)) put('color_fragment', 'if (uSeat > 0.0 && length(vViewPosition) < 1.8) { float red = smoothstep(0.02, 0.10, diffuseColor.r - 1.6 * max(diffuseColor.g, diffuseColor.b)); diffuseColor.rgb = mix(diffuseColor.rgb, uPad * (0.6 + 1.2 * diffuseColor.r), red); }'); // the models share one red leather for the pads by the driver's knees; real ones are the colour of the rest of the padding
    if (STUCK.test(name)) put('color_fragment', SHADED);
    put('color_fragment', `if (uSeat > 0.0 && length(vViewPosition) < 1.8) lineCab(vNormal, ${SPARE.test(name) ? '0.0' : '1.0'}, diffuseColor.rgb);`); put('roughnessmap_fragment', 'roughnessFactor = mix(mix(roughnessFactor, 0.40, gBare), 0.78, gPad);'); put('metalnessmap_fragment', 'metalnessFactor *= 1.0 - max(gPad, gBare);');
    put('lights_physical_fragment', '#ifdef USE_CLEARCOAT\nmaterial.clearcoat *= 1.0 - max(gPad, gBare);\n#endif');
  }
  if (lit || PLAIN.test(name)) put('color_fragment', 'if (uSeat > 0.0 && length(vViewPosition) < 1.6) diffuseColor.rgb = max(diffuseColor.rgb * 1.3, vec3(0.040, 0.041, 0.044));'); // the models' black parts are perfectly black, which nothing real is: worn rubber and carbon still show their shape
  if (!lit && !CLOTH.test(name)) put('color_fragment', `if (uSeat > 0.0) { float near_ = length(vViewPosition); if (near_ < 2.4) {
      vec4 h = sHash(floor(vSeat / 0.011) + 5.0), h2 = sHash(floor(vSeat / 0.0045) + 9.0); vec3 q = fract(vSeat / 0.011) - 0.5 - (h.xyz - 0.5) * 0.5, q2 = fract(vSeat / 0.0045) - 0.5 - (h2.xyz - 0.5) * 0.4; // specks of rubber, thrown up by the cars in front
      float fade = 1.0 - smoothstep(1.0, 2.4, near_), speck = step(0.93, h.w) * smoothstep(0.13, 0.05, length(q * vec3(0.45, 1.0, 1.0))) + 0.8 * step(0.93, h2.w) * smoothstep(0.24, 0.12, length(q2));
      float cloud = 0.5 + 0.17 * (sin(vSeat.x * 17.0 + 2.0 * sin(vSeat.z * 9.0)) + sin(vSeat.y * 31.0 + vSeat.x * 7.0 + 1.3) + sin(vSeat.z * 23.0 - vSeat.x * 11.0 + 3.0 * sin(vSeat.y * 13.0))), streak = 0.5 + 0.5 * sin(vSeat.z * 260.0 + vSeat.y * 210.0 + 2.5 * sin(vSeat.x * 3.0)); // a film of dust, wiped unevenly, and faint streaks along the airflow
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.145, 0.125), uSeat * fade * (0.05 + 0.13 * smoothstep(0.35, 0.85, cloud) + 0.035 * streak * cloud)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.02), uSeat * fade * 0.8 * smoothstep(0.42, 0.75, near_) * clamp(speck, 0.0, 1.0));
      diffuseColor.rgb = max(diffuseColor.rgb, vec3(0.030, 0.031, 0.033) * uSeat * fade); float under = smoothstep(-0.1, -0.7, dot(vNormal, normalMatrix[1])); diffuseColor.rgb *= 1.0 - uSeat * (0.62 - 0.62 * under) * (1.0 - smoothstep(0.3, 1.15, near_)); diffuseColor.rgb *= 1.0 + 1.6 * uSeat * under * fade; // the driver, the halo and the sides of the cockpit take the light from what is close by, but the bright road and nose light the halo from below
    } }`);
  if (lit) put('emissivemap_fragment', SHIFT.test(name)
    ? `if (uSeat > 0.0) { float at_ = clamp((vSeat.z + 0.075) / 0.15, 0.0, 0.999), on_ = step(at_, uRev); vec3 lamp = at_ < 0.34 ? vec3(0.01, 0.8, 0.06) : at_ < 0.67 ? vec3(1.0, 0.045, 0.02) : vec3(0.12, 0.22, 1.0); totalEmissiveRadiance += uSeat * uGlow * 1.5 * on_ * lamp; }`
    : `if (uSeat > 0.0) { float hi = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), lo = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b)), pure = (hi - lo) / max(hi, 1e-3); /* the rings and buttons are lit from inside: whatever is brightly coloured glows */
        totalEmissiveRadiance += uSeat * uGlow * diffuseColor.rgb * mix(vec3(1.0), diffuseColor.rgb / max(hi, 1e-3), pure) * (0.85 * smoothstep(0.45, 0.85, pure) * smoothstep(0.05, 0.25, hi) + 0.35 * smoothstep(0.35, 0.7, lo)); diffuseColor.rgb *= 1.0 - 0.6 * uSeat * smoothstep(0.75, 1.0, uDark); }`);
  put('aomap_fragment', `{ float own = uSeat * uDark * (1.0 - smoothstep(2.6, 4.4, length(vViewPosition))) * (1.0 - 0.75 * gDrop)${CLOTH.test(name) ? ' * 0.16' : lit ? ' * 0.72' : ''}; if (own > 0.0) { float up = smoothstep(0.35, 0.95, dot(normal, normalMatrix[1])); own *= 1.0 - up * (0.10 + 0.32 * uDrops); // what faces the sky keeps a little of its sheen, and more when it is wet
      reflectedLight.indirectSpecular = min(reflectedLight.indirectSpecular * (1.0 - 0.80 * own), vec3(mix(9.0, 0.2, own))); /* lamps mirrored in the paint must not outshine the road */ reflectedLight.indirectDiffuse *= 1.0 - 0.62 * own; reflectedLight.directSpecular *= 1.0 - 0.45 * own;${CLOTH.test(name) ? ' reflectedLight.directDiffuse *= 1.0 - 1.5 * own; reflectedLight.indirectDiffuse += uSeat * uSheen * (diffuseColor.rgb + 0.02) * mix(0.4, 3.0, smoothstep(0.5, 1.0, uDark)); reflectedLight.indirectDiffuse *= mix(0.9, 1.35, smoothstep(0.5, 1.0, uDark)); reflectedLight.directSpecular *= 0.3; reflectedLight.indirectSpecular *= 0.4;' : ''}
      #ifdef USE_CLEARCOAT
        clearcoatSpecularIndirect = min(clearcoatSpecularIndirect * (1.0 - 0.86 * own), vec3(mix(9.0, 0.16, own))); clearcoatSpecularDirect = min(clearcoatSpecularDirect * (1.0 - 0.5 * own), vec3(mix(9.0, 0.5, own)));
      #endif
      float deep = gIn * smoothstep(-0.05, -0.38, vSeat.y - uCab.y); reflectedLight.directDiffuse *= 1.0 - 0.55 * deep; reflectedLight.indirectDiffuse *= 1.0 - 0.5 * deep; reflectedLight.indirectDiffuse *= 1.0 + 1.6 * max(gPad, gBare); reflectedLight.indirectDiffuse += uSeat * gIn * uSheen * diffuseColor.rgb * mix(1.1, 0.45, deep); // the light that comes in over the edge and is thrown about inside
      reflectedLight.indirectSpecular += uSheen * own * (0.12 + 0.88 * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0)); // the sky's faint gleam round the edges
    } }`);
}
