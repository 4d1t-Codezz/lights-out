// The app icon: the game's own car in plain black under the five red start lights. Drawn by scripts/icon/make.mjs, which opens this page.
import * as THREE from 'three';
import { loadCar } from '../../src/world/car-models.js';
import { CAR } from '../../src/sim/params.js';

const N = 1024, BOX = 832, EDGE = (N - BOX) / 2, ROUND = 188, r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(N * 2, N * 2, false); r.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(19.6, 1, 0.1, 100), glow = (w, h, color, power, at, look = [0, 0.4, 0]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide })); m.position.set(...at); m.lookAt(...look); return m; };
// What the black paint mirrors: the red lights above, two cold strips at the sides and a thin one behind.
const studio = new THREE.Scene(); studio.background = new THREE.Color(0x020203); for (let i = -2; i <= 2; i++) studio.add(glow(1.1, 0.8, 0xff1408, 60, [5, 4.2, i * 1.5])); studio.add(glow(1.2, 5, 0x9fc4ff, 11, [1.5, 1.6, 6.5]), glow(1.2, 5, 0x9fc4ff, 11, [1.5, 1.6, -6.5]), glow(9, 0.7, 0xff3a20, 14, [-6, 3.4, 0]), glow(6, 0.5, 0xffffff, 3, [8, 0.25, 0]));
scene.environment = new THREE.PMREMGenerator(r).fromScene(studio, 0.015).texture; scene.environmentIntensity = 1.15;
const { model, ...rest } = await loadCar('/', 'McLaren', CAR).then((m) => (m.isObject3D ? { model: m } : m));
const black = new THREE.MeshPhysicalMaterial({ color: 0x07080b, roughness: 0.3, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 }), rubber = new THREE.MeshPhysicalMaterial({ color: 0x060607, roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.35 }), shine = new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.25, metalness: 0.9 });
model.traverse((o) => { if (!o.isMesh) return; const n = `${o.name} ${[o.material].flat()[0]?.name}`.toLowerCase(); if (/shadow|ground|decal|logo|sticker/.test(n)) { o.visible = false; return; } o.material = /tyre|tire|rubber/.test(n) ? rubber : /rim|chrome|metal|susp/.test(n) ? shine : black; });
model.position.set(0, 0, 0); scene.add(model); model.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(model), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3()); model.position.y -= box.min.y; model.position.x -= mid.x; model.position.z -= mid.z;
const key = new THREE.DirectionalLight(0xff3020, 3.2); key.position.set(4, 6, 0); scene.add(key); for (const s of [1, -1]) { const cold = new THREE.DirectionalLight(0xa9c8ff, 1.7); cold.position.set(-1, 1.8, 5 * s); scene.add(cold); }
const under = model.clone(); under.scale.y = -1; under.position.y = 0; const mirror = new THREE.Scene(); mirror.environment = scene.environment; mirror.environmentIntensity = 1.1; mirror.add(under, ...scene.children.filter((o) => o.isLight).map((l) => l.clone()));
camera.position.set(9.2, 1.02, 0); camera.lookAt(0, 0.72, 0); camera.updateMatrixWorld();
const shot = (s) => { r.setClearColor(0, 0); r.render(s, camera); const c = document.createElement('canvas'); c.width = c.height = N * 2; c.getContext('2d').drawImage(r.domElement, 0, 0); return c; };
const car = shot(scene), ghost = shot(mirror), ground = new THREE.Vector3(size.x / 2, 0, 0).project(camera), floor = N * (0.5 - ground.y / 2);
const out = document.createElement('canvas'); out.width = out.height = N; const g = out.getContext('2d'); g.imageSmoothingQuality = 'high'; const tile = new Path2D(); tile.roundRect(EDGE, EDGE, BOX, BOX, ROUND);
g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 26; g.shadowOffsetY = 12; g.fillStyle = '#0a0b10'; g.fill(tile); g.restore(); g.save(); g.clip(tile);
const fill = (stops, make) => { const q = make(); for (const [k, c] of stops) q.addColorStop(k, c); g.fillStyle = q; g.fillRect(0, 0, N, N); };
fill([[0, '#2b0a0d'], [0.42, '#19090d'], [0.62, '#0c0a10'], [1, '#050509']], () => g.createLinearGradient(0, EDGE, 0, N - EDGE)); g.globalCompositeOperation = 'screen';
fill([[0, 'rgba(255,46,24,.62)'], [0.4, 'rgba(200,20,14,.26)'], [1, 'rgba(120,0,0,0)']], () => g.createRadialGradient(N / 2, 300, 20, N / 2, 330, 560)); g.globalCompositeOperation = 'source-over';
const DROP = 872 - floor; g.save(); g.globalAlpha = 0.5; g.filter = 'blur(3px)'; g.drawImage(ghost, 0, DROP, N, N); g.restore(); fill([[0, 'rgba(5,5,9,0)'], [1, 'rgba(5,5,9,.96)']], () => g.createLinearGradient(0, floor + DROP - 10, 0, N - EDGE + 10)); g.drawImage(car, 0, DROP, N, N);
// The gantry: five lamps, each with a hot middle and its light on the haze.
const y = 292, gap = 137, R = 56; g.fillStyle = 'rgba(6,6,9,.78)'; g.beginPath(); g.roundRect(N / 2 - gap * 2 - 80, y - 80, gap * 4 + 160, 160, 80); g.fill(); g.strokeStyle = 'rgba(255,255,255,.13)'; g.lineWidth = 2.5; g.stroke();
for (let i = -2; i <= 2; i++) { const x = N / 2 + i * gap, lamp = (rad, stops, mode = 'screen') => { const q = g.createRadialGradient(x, y, 0, x, y, rad); for (const [k, c] of stops) q.addColorStop(k, c); g.globalCompositeOperation = mode; g.fillStyle = q; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill(); };
  lamp(150, [[0, 'rgba(255,40,20,.75)'], [0.38, 'rgba(255,30,16,.4)'], [1, 'rgba(255,0,0,0)']]); lamp(R, [[0, '#ffe9df'], [0.22, '#ffa08c'], [0.5, '#ff3a26'], [0.86, '#f0120a'], [1, '#c50a06']], 'source-over'); }
g.globalCompositeOperation = 'source-over'; g.restore(); g.save(); g.clip(tile); const rim = g.createLinearGradient(EDGE, EDGE, N - EDGE, N - EDGE); for (const [k, c] of [[0, 'rgba(255,255,255,.62)'], [0.3, 'rgba(255,255,255,.12)'], [0.7, 'rgba(255,255,255,.05)'], [1, 'rgba(255,255,255,.4)']]) rim.addColorStop(k, c); g.strokeStyle = rim; g.lineWidth = 7; g.stroke(tile); g.restore();
document.body.replaceChildren(out); window.icon = out.toDataURL('image/png');
