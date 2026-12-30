// A driver's helmet: the shell with its chin, the lip at the back and the vents, and every driver's own paint. The designs are this project's own, in the colours each driver usually wears; no emblem or sponsor is copied.
// The paint is drawn as the helmet is seen from straight above and laid out flat: the crown is the middle, forward is up, and every step outwards is a step down the side. That is also how the camera above the driver sees it.
import * as THREE from 'three';
import { DRIVERS } from '../game/drivers.js';
import { canvasTexture } from './util.js';

const LOW = 150, rad = Math.PI / 180; // degrees down from the crown at which the shell ends
const KIT = { // shell, second colour, third colour, design
  HAD: ['#0d1a3a', '#e6e7ea', '#c8102e', 'star'], VER: ['#efeeea', '#c1121c', '#14275c', 'star'], ANT: ['#e6eaee', '#0fae9f', '#0d0f14', 'shards'], RUS: ['#0f1c3f', '#2f7fd6', '#dfe5ec', 'stripe'], PIA: ['#111318', '#f47a08', '#3fa7e0', 'shards'], NOR: ['#c4de08', '#14161a', '#2aa0d8', 'wave'],
  HAM: ['#f2c800', '#c9101f', '#141414', 'stripe'], LEC: ['#c8101c', '#f0efea', '#141414', 'rings'], LIN: ['#eec81a', '#1a4fae', '#f0f0f0', 'wave'], LAW: ['#ecece8', '#bf151b', '#101114', 'shards'], GAS: ['#e9edf2', '#1746a8', '#ea7bb0', 'stripe'], COL: ['#6fb3e2', '#f2f5f8', '#12336b', 'rings'],
  HUL: ['#121317', '#cfe61f', '#ececec', 'star'], BOR: ['#efd30e', '#0d8a43', '#123a94', 'wave'], SAI: ['#bd161c', '#f0c314', '#101320', 'stripe'], ALB: ['#eff1f4', '#20366f', '#c41429', 'rings'], BEA: ['#eceef1', '#1f57b8', '#cd1729', 'shards'], CAM: ['#1a9450', '#f0ce16', '#163f95', 'star'],
  ALO: ['#1c56b5', '#efcb18', '#128658', 'wave'], STR: ['#0e3b31', '#cfe836', '#e4e8e5', 'rings'], PER: ['#ecece8', '#0f7a48', '#c31729', 'stripe'], BOT: ['#0f1116', '#4bbbe0', '#eef1f4', 'wave'],
};
/** The colours and design of a driver. A name nobody knows (somebody playing online) gets a design made up from the letters, in the team's colour. */
export const kitOf = (code, color = '#8a9099') => KIT[code] || ['#e9eaec', color, '#15171b', ['star', 'stripe', 'rings', 'wave', 'shards'][[...String(code)].reduce((a, c) => a + c.charCodeAt(0), 0) % 5]];
const seeded = (code) => { let h = 7; for (const c of String(code)) h = (h * 31 + c.charCodeAt(0)) % 9973; return () => (h = (h * 137 + 71) % 9973) / 9973; };

function draw(c, S, code, color) {
  const [shell, two, three, design] = kitOf(code, color), rnd = seeded(code), who = DRIVERS.find((d) => d.code === code), k = S / 2 / LOW, at = (down, a) => [S / 2 + Math.sin(a * rad) * down * k, S / 2 - Math.cos(a * rad) * down * k]; // a: degrees from straight ahead, to the right
  const shape = (fill, points) => { c.fillStyle = fill; c.beginPath(); points.forEach(([d, a], i) => c[i ? 'lineTo' : 'moveTo'](...at(d, a))); c.closePath(); c.fill(); }, ring = (fill, down, wide) => { c.strokeStyle = fill; c.lineWidth = wide * k; c.beginPath(); c.arc(S / 2, S / 2, down * k, 0, 7); c.stroke(); }, round = (f, step = 2) => Array.from({ length: 360 / step }, (_, i) => [f(i * step), i * step]);
  c.fillStyle = shell; c.fillRect(0, 0, S, S); c.lineJoin = 'miter';
  const below = (edge, fill) => { c.fillStyle = fill; c.beginPath(); c.rect(0, 0, S, S); round(edge).forEach(([d, a], i) => c[i ? 'lineTo' : 'moveTo'](...at(d, a))); c.closePath(); c.fill('evenodd'); };
  if (design === 'star') { const n = 5 + Math.floor(rnd() * 4), star = (r1, r2) => Array.from({ length: n * 2 }, (_, i) => [i % 2 ? r1 : r2, (i * 180) / n]); below(() => 70, two); shape(three, star(33, 82)); shape(shell, star(29, 72)); shape(two, star(21, 53)); shape(shell, star(14, 34)); ring(three, 96, 3); }
  if (design === 'stripe') { const half = 13 + rnd() * 5, strip = (w, fill, far) => { c.fillStyle = fill; c.beginPath(); c.moveTo(...at(far, 0)); c.lineTo(S / 2 + w * k, S / 2 - 24 * k); c.lineTo(S / 2 + w * 1.25 * k, S / 2 + 110 * k); c.lineTo(S / 2 - w * 1.25 * k, S / 2 + 110 * k); c.lineTo(S / 2 - w * k, S / 2 - 24 * k); c.closePath(); c.fill(); }; below((a) => 74 + 16 * Math.cos(a * rad), three); below((a) => 78 + 16 * Math.cos(a * rad), two); strip(half + 4, three, 66); strip(half, two, 58); for (const s of [-1, 1]) shape(three, [[30, s * 62], [62, s * 48], [66, s * 60], [40, s * 92], [70, s * 140], [62, s * 146]]); }
  if (design === 'rings') { below(() => 66, two); ring(three, 66, 5); ring(shell, 73, 2.5); ring(two, 44, 7); ring(three, 37.5, 2); const n = 10 + Math.floor(rnd() * 5); for (let i = 0; i < n; i++) shape(three, [[78, (i * 360) / n], [78, ((i + 0.5) * 360) / n], [92, ((i + 0.75) * 360) / n], [92, ((i + 0.25) * 360) / n]]); }
  if (design === 'wave') { const n = 2 + Math.floor(rnd() * 3), p = rnd() * 360, f = (base, tall, q) => (a) => base + tall * Math.sin((a * n + p + q) * rad) + 5 * Math.sin((a * (n + 2) + p * 2) * rad); below(f(50, 13, 0), three); below(f(56, 13, 8), two); below(f(80, 9, 60), shell); below(f(85, 9, 60), three); }
  if (design === 'shards') { const n = 9 + Math.floor(rnd() * 5); below(() => 84, three); for (let i = 0; i < n; i++) { const a = ((i + 0.35 * rnd()) * 360) / n, far = 58 + 34 * rnd(), w = 9 + 9 * rnd(); shape(i % 3 ? two : three, [[24 + 14 * rnd(), a], [far, a - w], [far + 7, a + w * 0.3], [far - 8, a + w]]); } }
  const light = (h) => { const v = new THREE.Color(h); return 0.3 * v.r + 0.6 * v.g + 0.1 * v.b; }, ink = light(design === 'stripe' ? two : shell) > 0.25 ? '#101114' : '#f4f4f2', edge = ink === '#101114' ? '#f4f4f2' : '#101114', text = (words, down, a, size, fill, line) => { c.save(); c.translate(...at(down, a)); c.rotate(a > 90 && a < 270 ? (a - 180) * rad : a * rad); c.font = `italic 900 ${size * k}px "Arial Narrow", "Helvetica Neue", Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; if (line) { c.strokeStyle = line; c.lineWidth = size * k * 0.14; c.strokeText(words, 0, 0); } c.fillStyle = fill; c.fillText(words, 0, 0); c.restore(); };
  if (who) { text(String(who.number), 3, 180, 25, ink, edge); text(who.name.split(' ').at(-1).toUpperCase(), 97, 180, 11, light(three) > 0.25 ? '#101114' : '#f4f4f2', three); }
  const eye = (a0, a1, up, low, fill) => shape(fill, [...Array.from({ length: 21 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / 20; return [up + 7 * (Math.abs(a) / 74) ** 3, a]; }), ...Array.from({ length: 21 }, (_, i) => { const a = a1 - ((a1 - a0) * i) / 20; return [low - 9 * (Math.abs(a) / 74) ** 3, a]; })]);
  eye(-78, 78, 63, 116, '#0b0b0d'); eye(-74, 74, 65, 73, two); eye(-72, 72, 73, 112, '#08090c'); // the rubber frame, the strip along the top of the visor, the visor
  for (const a of [-34, -13, 13, 34]) { c.fillStyle = '#08080a'; c.save(); c.translate(...at(43, a)); c.rotate(a * rad); c.fillRect(-2.6 * k, -1.5 * k, 5.2 * k, 3 * k); c.restore(); } for (const a of [160, 200]) { c.save(); c.translate(...at(58, a)); c.rotate(a * rad); c.fillRect(-5 * k, -1.3 * k, 10 * k, 2.6 * k); c.restore(); } // vents
  c.fillStyle = 'rgba(12,12,12,0.55)'; for (let i = 0; i < 70; i++) { const [x, y] = at(8 + 100 * Math.sqrt(rnd()), 360 * rnd()), r = (0.15 + 0.35 * rnd() ** 3) * k; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } // rubber crumbs and stone chips
}

/** The shell. Seen from the side it is longer at the back than a ball, has a chin in front and a lip that throws the air off behind. */
function shellGeometry(around, down) {
  const pos = [], uv = [], idx = [], soft = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let j = 0; j <= down; j++) for (let i = 0; i <= around; i++) {
    const d = (j / down) * LOW, a = (i / around) * 360, front = Math.cos(a * rad), s = Math.sin(d * rad), y = Math.cos(d * rad), behind = soft(0.55, 0.95, -front), ahead = soft(0.35, 0.95, front);
    const lip = 0.013 * behind * soft(44, 60, d) * (1 - soft(61, 64, d)), chin = 0.017 * ahead * soft(104, 122, d) * (1 - soft(140, 150, d)), glass = -0.004 * soft(0.1, 0.35, front) * soft(63, 66, d) * (1 - soft(110, 114, d)), out = 1 + (lip + chin + glass) / 0.14;
    pos.push(front * s * 0.150 * out - 0.004 * behind * s, y * (y > 0 ? 0.143 : 0.138), Math.sin(a * rad) * s * 0.129 * (1 + (chin * 0.3 + glass) / 0.14)); const r = d / LOW / 2; uv.push(0.5 + Math.sin(a * rad) * r, 0.5 + front * r);
    if (j < down && i < around) { const p = j * (around + 1) + i, q = p + around + 1; idx.push(p, p + 1, q, p + 1, q + 1, q); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const N = g.attributes.normal; for (let j = 0; j <= down; j++) { const p = j * (around + 1), q = p + around, n = new THREE.Vector3(N.getX(p) + N.getX(q), N.getY(p) + N.getY(q), N.getZ(p) + N.getZ(q)).normalize(); N.setXYZ(p, n.x, n.y, n.z); N.setXYZ(q, n.x, n.y, n.z); } for (let i = 0; i <= around; i++) N.setXYZ(i, 0, 1, 0); // no seam at the front or on the crown
  return g;
}
const shapes = new Map(), paints = new Map();
/** fine: for your own car, seen from half a metre away. Returns the helmet and wear(code), which puts a driver's paint on it. */
export function helmet(color, fine) {
  if (!shapes.has(fine)) shapes.set(fine, shellGeometry(fine ? 72 : 20, fine ? 60 : 16)); const mat = new THREE.MeshPhysicalMaterial({ roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.06 }), m = new THREE.Mesh(shapes.get(fine), mat); m.castShadow = true; m.name = 'helmet';
  const wear = (code) => { const key = `${code}${color}${fine}`; if (!paints.has(key)) { const S = fine ? 1024 : 256, t = canvasTexture(S, S, (c) => draw(c, S, code, color), { wrap: false }); t.anisotropy = fine ? 8 : 1; paints.set(key, t); } mat.map = paints.get(key); }; wear(''); return { mesh: m, wear };
}
