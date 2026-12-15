// Makes public/models/crew.glb from the Mixamo "X Bot" character: keeps idle, walk and run, and cuts the triangles to suit 40 people at once.
// node scripts/people.mjs data-raw/xbot/Xbot.glb
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { weld, simplify, prune, dedup, resample, meshopt, joinPrimitives } from '@gltf-transform/functions'; import { MeshoptSimplifier, MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
await Promise.all([MeshoptSimplifier.ready, MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder }), d = await io.read(process.argv[2]), root = d.getRoot();
for (const a of root.listAnimations()) if (!['idle', 'walk', 'run'].includes(a.getName())) { a.listChannels().forEach((c) => c.dispose()); a.listSamplers().forEach((s) => s.dispose()); a.dispose(); }
for (const m of root.listMaterials()) { m.setBaseColorTexture(null); m.setNormalTexture(null); m.setMetallicRoughnessTexture(null); }
const [a, b] = root.listMeshes(), mat = a.listPrimitives()[0].getMaterial(); for (const p of b.listPrimitives()) p.setMaterial(mat); a.listPrimitives()[0].setMaterial(mat); for (const m of [a, b]) for (const p of m.listPrimitives()) for (const s of p.listSemantics()) if (!['POSITION', 'NORMAL', 'JOINTS_0', 'WEIGHTS_0'].includes(s)) p.setAttribute(s, null);
await d.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: 0.14, error: 0.004 }), resample(), dedup(), prune(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
for (const m of root.listMeshes()) for (const p of m.listPrimitives()) console.log(m.getName(), p.getAttribute('POSITION').getCount(), 'verts', p.getIndices().getCount() / 3, 'triangles'); await io.write('public/models/crew.glb', d);
