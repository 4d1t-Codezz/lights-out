"""Closes an open right hand round the wheel's grip and turns it into a glove. blender -b -P hand.py -- <right.glb> <out.npz> [picture prefix]
The hand: "generic-hand" of @webxr-input-profiles/assets 1.0.20, MIT licence, (c) 2019 Amazon.
Out: the frame hands.js uses. Origin in the middle of the grip; x forward (away from the driver), y up along the grip, z outward."""
import sys, bpy, numpy as np
glb, out, *pic = sys.argv[sys.argv.index('--') + 1:]; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=glb)
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); ob = next(o for o in bpy.data.objects if o.type == 'MESH' and 'hand' in o.name.lower())
TO = np.array([[0, 0, -1.0], [0, 1, 0], [1, 0, 0]])  # the model's fingers point along -z, its thumb up along y, the back of the hand is +x
X = np.array([TO @ np.array(ob.matrix_world @ v.co) for v in ob.data.vertices]); J = {b.name: TO @ np.array(arm.matrix_world @ b.head_local) for b in arm.data.bones}
names = {g.index: g.name for g in ob.vertex_groups}; bones = list(J); W = np.zeros((len(X), len(bones)))
for v in ob.data.vertices:
    for g in v.groups: W[v.index, bones.index(names[g.group])] += g.weight
W /= W.sum(1, keepdims=True)
def turn(axis, a):
    x, y, z = np.array(axis, float) / np.linalg.norm(axis); c, s = np.cos(a), np.sin(a); K = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]]); return np.eye(3) + s * K + (1 - c) * K @ K
M = {b: np.eye(4) for b in bones}; THUMB = ((0.30, 0.48, -0.82), (0.16, 0.74, -0.65), (0.42, 0.55, -0.72))
def bend(chain, axes, angles, close=0):  # each joint turns itself and all that follows
    T = np.eye(4)
    if close: T[:3, :3] = turn((0, 0, 1), np.radians(close)); T[:3, 3] = J[chain[0]] - T[:3, :3] @ J[chain[0]]
    for q, name in enumerate(chain):
        if q < len(angles):
            R = np.eye(4); R[:3, :3] = turn(axes[q], np.radians(angles[q])); p = J[name]; R[:3, 3] = p - R[:3, :3] @ p; T = T @ R
        M[name] = T.copy()
for f, a, lean in (('index', (50, 62, 34), 4), ('middle', (58, 68, 40), 1), ('ring', (62, 70, 42), -2), ('pinky', (66, 68, 42), -4)):
    c = [f'{f}-finger-{k}' for k in ('phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip')]; d = J[c[1]] - J[c[0]]; d[2] = 0; ax = np.array([np.sin(np.radians(lean)), np.cos(np.radians(lean)), 0]); bend(c, [ax] * 3, a, {'index': -2, 'middle': 4, 'ring': 11, 'pinky': 17}[f])
t = ['thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip']; T = np.eye(4)  # the thumb lies up the front of the grip, where the driver sees it: each of its bones is turned to point along the wheel
unit = lambda v: np.array(v, float) / np.linalg.norm(v)
for a, b, way in zip(t, t[1:], THUMB):
    d = unit(T[:3, :3] @ (J[b] - J[a])); way = unit(way); ax = np.cross(d, way); R = np.eye(4); R[:3, :3] = turn(ax, np.arctan2(np.linalg.norm(ax), d @ way)); p = (T @ np.append(J[a], 1))[:3]; R[:3, 3] = p - R[:3, :3] @ p; T = R @ T; M[a] = T.copy()
M[t[3]] = T.copy(); print('thumb at rest', [np.round(unit(J[b] - J[a]), 2).tolist() for a, b in zip(t, t[1:])])
H = np.concatenate([X, np.ones((len(X), 1))], 1); P = sum(W[:, k, None] * (H @ M[b].T)[:, :3] for k, b in enumerate(bones)); at = lambda n: (np.append(J[n], 1) @ M[n].T)[:3]
# where the grip goes: as far from the bones of the first and second joints of the middle finger as from the palm
pts = np.array([at('middle-finger-phalanx-proximal'), (at('middle-finger-phalanx-proximal') + at('middle-finger-phalanx-intermediate')) / 2, at('middle-finger-phalanx-intermediate'), at('middle-finger-phalanx-distal'), at('middle-finger-tip')])[:, [0, 2]]
A = np.c_[2 * pts, np.ones(len(pts))]; cx, cz, _ = np.linalg.lstsq(A, (pts ** 2).sum(1), rcond=None)[0]; rad = np.linalg.norm(pts - [cx, cz], axis=1).mean(); cy = (at('index-finger-phalanx-intermediate')[1] + at('pinky-finger-phalanx-intermediate')[1]) / 2; print('thumb from the grip (mm)', [np.round((at(n) - [cx, cy, cz]) * 1000).tolist() for n in t]); print('grip at', cx, cy, cz, 'room to the bones', rad, 'wrist', J['wrist'] - [cx, cy, cz])
P -= [cx, cy, cz]
for v, p in zip(ob.data.vertices, P): v.co = p
rest = ob.data.copy(); [setattr(v, 'co', p) for v, p in zip(rest.vertices, X)]
ob.modifiers.clear(); ob.parent = None; ob.matrix_world.identity(); ob.data.update()
import bmesh
sm = ob.modifiers.new('s', 'SMOOTH'); sm.factor = 0.35; sm.iterations = 2; sd = ob.modifiers.new('d', 'SUBSURF'); sd.levels = sd.render_levels = 1; bpy.context.view_layer.objects.active = ob; ob.select_set(True)
bm = bmesh.new(); bm.from_mesh(rest); pairs = bmesh.ops.find_doubles(bm, verts=bm.verts, dist=1e-6)['targetmap']; pairs = [(a.index, b.index) for a, b in pairs.items()]; bm.free()
def weld(mesh):
    bm = bmesh.new(); bm.from_mesh(mesh); bm.verts.ensure_lookup_table(); bmesh.ops.weld_verts(bm, targetmap={bm.verts[a]: bm.verts[b] for a, b in pairs}); bm.to_mesh(mesh); bm.free()
def grown():
    bpy.context.view_layer.update(); return bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
weld(ob.data); weld(rest); posed = ob.data; ob.data = rest; R = np.array([v.co for v in grown().vertices]); ob.data = posed; me = grown(); me.calc_loop_triangles(); V = np.array([v.co for v in me.vertices]); N = np.array([v.normal for v in me.vertices]); V += N * 0.0019; ax = J['wrist'] - [cx, cy, cz]; snug = (1 - 0.17 * np.clip((-0.05 - R[:, 0]) / 0.03, 0, 1))[:, None]; V[:, 1:] = ax[1:] + (V[:, 1:] - ax[1:]) * snug  # the glove's own thickness
T = np.array([q.vertices for q in me.loop_triangles]); wrist = J['wrist'] - [cx, cy, cz]; print(len(V), 'points', len(T), 'triangles; x from', V[:, 0].min(), 'to', V[:, 0].max())
E = {}
for a, b, c in T:
    for q in ((a, b), (b, c), (c, a)): E[tuple(sorted(q))] = E.get(tuple(sorted(q)), 0) + 1
rim = {v for e, n in E.items() if n == 1 for v in e}; print('open edge:', len(rim), 'points at x', V[list(rim)][:, 0].min() if rim else None, V[list(rim)][:, 0].max() if rim else None, 'middle', V[list(rim)].mean(0) if rim else None); 
# how much sky each point sees past the other fingers and the grip
from mathutils import Vector; from mathutils.bvhtree import BVHTree
ring = [(np.cos(a) * 0.0165, y, np.sin(a) * 0.0205) for y in (-0.06, 0.06) for a in np.linspace(0, 2 * np.pi, 24, endpoint=False)]; tree = BVHTree.FromPolygons([tuple(v) for v in V] + ring, [tuple(t) for t in T] + [(len(V) + i, len(V) + (i + 1) % 24, len(V) + 24 + (i + 1) % 24, len(V) + 24 + i) for i in range(24)])
rng = np.random.default_rng(2); D = rng.normal(size=(72, 3)); D /= np.linalg.norm(D, axis=1, keepdims=True); ao = np.zeros(len(V))
for i in range(len(V)):
    d = D + N[i] * 1.001; d /= np.linalg.norm(d, axis=1, keepdims=True); p = Vector(V[i] + N[i] * 0.0008); ao[i] = np.mean([tree.ray_cast(p, Vector(q), 0.06)[0] is None for q in d])
np.savez(out, V=V, N=N, T=T, R=R, ao=ao, wrist=wrist, rad=rad); print('shade from', ao.min(), 'to', ao.max(), 'rest', R.min(0), R.max(0))
if pic:
    from mathutils import Vector
    for i, v in enumerate(me.vertices): v.co = V[i]
    for p in me.polygons: p.use_smooth = True
    ob.hide_render = True; o = bpy.data.objects.new('g', me); sc = bpy.context.scene; sc.collection.objects.link(o)
    for q in list(bpy.data.objects):
        if q.type == 'MESH' and q is not o: q.hide_render = True
    mat = bpy.data.materials.new('m'); mat.use_nodes = True; mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.3, .3, .32, 1); mat.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .8; me.materials.clear(); me.materials.append(mat)
    bpy.ops.mesh.primitive_cylinder_add(radius=max(0.008, rad - 0.0115), depth=0.14); g = bpy.context.object; g.rotation_euler = (np.pi / 2, 0, 0); gm = bpy.data.materials.new('k'); gm.use_nodes = True; gm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.9, .35, .02, 1); g.data.materials.append(gm)
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.5, .55, .6, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .6; L = bpy.data.objects.new('l', bpy.data.lights.new('l', 'SUN')); L.data.energy = 3; L.rotation_euler = (-1.0, .5, 0); sc.collection.objects.link(L)
    c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(c); sc.camera = c; c.data.lens = 55; sc.render.engine = 'BLENDER_EEVEE'; sc.render.resolution_x = 600; sc.render.resolution_y = 520
    for k, pos in enumerate([(-.36, .24, -.10), (-.2, .1, .38), (.3, .12, -.28)]):  # from the driver's eyes, from outside, from the front
        c.location = pos; d = (Vector((-.02, 0, .01)) - Vector(pos)).normalized(); up = Vector((0, 1, 0)); x = d.cross(up).normalized(); from_ = __import__('mathutils').Matrix((x, x.cross(d), -d)).transposed(); c.rotation_euler = from_.to_euler(); sc.render.filepath = f'{pic[0]}{k}.png'; bpy.ops.render.render(write_still=True)
