# Modelling kit for the counter scene. X runs along the counter, Y goes away from the viewer, Z is up. Metres.
# Every mesh is written in world space with no object transform, so textures can use world position and survive joining.
import math, os, random
import bpy, bmesh
from mathutils import Matrix, Vector, Euler, noise

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SHOTS = os.path.join(ROOT, 'public', 'shots')
ART = os.path.join(HERE, 'art')

_stack = [Matrix.Identity(4)]
_group = [None]
screens = []  # filled by screen(): corners and captures for the browser


class at:
    """with at(x, y, z, rz=30): everything inside is placed relative to that point."""
    def __init__(self, x=0, y=0, z=0, rx=0, ry=0, rz=0, s=1):
        r = Euler([math.radians(a) for a in (rx, ry, rz)]).to_matrix().to_4x4()
        self.m = Matrix.Translation((x, y, z)) @ r @ Matrix.Scale(s, 4)
    def __enter__(self): _stack.append(_stack[-1] @ self.m)
    def __exit__(self, *a): _stack.pop()


class group:
    """Objects made inside go to this collection (one per stop)."""
    def __init__(self, name): self.name = name
    def __enter__(self):
        c = bpy.data.collections.get(self.name) or bpy.data.collections.new(self.name)
        if c.name not in bpy.context.scene.collection.children: bpy.context.scene.collection.children.link(c)
        _group.append(c)
    def __exit__(self, *a): _group.pop()


def link(ob):
    (_group[-1] or bpy.context.scene.collection).objects.link(ob); ob['n'] = len(bpy.data.objects)  # order of creation
    return ob


def lin(h, a=1.0):
    c = [int(h.lstrip('#')[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in c) + (a,)


# ---------- materials ----------
def mat(name, color='#888888', color2=None, kind=None, rough=.55, metal=0, scale=1.0, bump=0.0, edge=.0015, emit=None, power=1.0, image=None, coat=0.0, sub=0.0):
    if name in bpy.data.materials: return bpy.data.materials[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    N, L = nt.nodes, nt.links
    N.clear()
    def node(t, **k):
        n = N.new('ShaderNode' + t)
        for a, v in k.items(): setattr(n, a, v)
        return n
    out = node('OutputMaterial')
    if emit:
        e = node('Emission'); e.inputs[0].default_value = lin(emit); e.inputs[1].default_value = power
        L.new(e.outputs[0], out.inputs[0]); return m
    p = node('BsdfPrincipled'); L.new(p.outputs[0], out.inputs[0])
    c1, c2 = lin(color), lin(color2 or color)
    p.inputs['Base Color'].default_value = c1
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    p.inputs['Coat Weight'].default_value = coat
    if sub:
        p.inputs['Subsurface Weight'].default_value = sub
        p.inputs['Subsurface Radius'].default_value = (.01, .006, .004)
    pos = node('NewGeometry').outputs['Position']
    def mapped(sx, sy, sz):
        n = node('Mapping'); n.inputs['Scale'].default_value = (sx * scale, sy * scale, sz * scale); L.new(pos, n.inputs[0]); return n.outputs[0]
    def ramp(fac, stops):
        r = node('ValToRGB'); r.color_ramp.elements[0].position, r.color_ramp.elements[0].color = stops[0]
        r.color_ramp.elements[1].position, r.color_ramp.elements[1].color = stops[-1]
        for s in stops[1:-1]:
            e = r.color_ramp.elements.new(s[0]); e.color = s[1]
        L.new(fac, r.inputs[0]); return r.outputs[0]
    def tex_noise(vec, s, detail=4, rough_=.55, dist=0):
        n = node('TexNoise'); n.inputs['Scale'].default_value = s; n.inputs['Detail'].default_value = detail
        n.inputs['Roughness'].default_value = rough_; n.inputs['Distortion'].default_value = dist; L.new(vec, n.inputs['Vector']); return n.outputs[0]
    height = None
    if kind in ('wood', 'ply'):
        g = tex_noise(mapped(1.1, 16, 16), 3.2, 7, .62, .5)
        L.new(ramp(g, [(.28, c1), (.5, tuple(a * .55 + b * .45 for a, b in zip(c1, c2))), (.74, c2)]), p.inputs['Base Color'])
        height = g
    elif kind == 'terrazzo':
        v = node('TexVoronoi'); v.inputs['Scale'].default_value = 60 * scale; L.new(pos, v.inputs['Vector'])
        sep = node('SeparateColor'); L.new(v.outputs['Color'], sep.inputs[0])
        chip = ramp(sep.outputs[0], [(0, c2), (.33, lin('#3A63FF')), (.55, lin('#E9B872')), (.8, lin('#FFFFFF'))])
        mask = node('Math', operation='LESS_THAN'); L.new(v.outputs['Distance'], mask.inputs[0]); mask.inputs[1].default_value = .24
        keep = node('Math', operation='GREATER_THAN'); L.new(sep.outputs[1], keep.inputs[0]); keep.inputs[1].default_value = .45
        both = node('Math', operation='MULTIPLY'); L.new(mask.outputs[0], both.inputs[0]); L.new(keep.outputs[0], both.inputs[1])
        mix = node('Mix', data_type='RGBA'); L.new(both.outputs[0], mix.inputs[0]); mix.inputs[6].default_value = c1; L.new(chip, mix.inputs[7])
        L.new(mix.outputs[2], p.inputs['Base Color'])
    elif kind == 'tile':
        b = node('TexBrick', offset=0.0, squash=1.0); L.new(mapped(1, 1, 1), b.inputs['Vector'])
        b.inputs['Color1'].default_value = c1; b.inputs['Color2'].default_value = c1; b.inputs['Mortar'].default_value = c2
        b.inputs['Scale'].default_value = 1; b.inputs['Mortar Size'].default_value = .0025; b.inputs['Brick Width'].default_value = .1; b.inputs['Row Height'].default_value = .1
        L.new(b.outputs[0], p.inputs['Base Color'])
        inv = node('Math', operation='SUBTRACT'); inv.inputs[0].default_value = 1; L.new(b.outputs[1], inv.inputs[1]); height = inv.outputs[0]
    elif kind == 'marble':
        g = tex_noise(mapped(1, 1, 1), 2.4, 9, .6, 2.6)
        L.new(ramp(g, [(.40, c1), (.495, c2), (.52, c1)]), p.inputs['Base Color'])
    elif kind == 'speckle':
        v = node('TexVoronoi'); v.inputs['Scale'].default_value = 170 * scale; L.new(pos, v.inputs['Vector'])
        sep = node('SeparateColor'); L.new(v.outputs['Color'], sep.inputs[0])
        near = node('Math', operation='LESS_THAN'); L.new(v.outputs['Distance'], near.inputs[0]); near.inputs[1].default_value = .28
        few = node('Math', operation='GREATER_THAN'); L.new(sep.outputs[0], few.inputs[0]); few.inputs[1].default_value = .72
        both = node('Math', operation='MULTIPLY'); L.new(near.outputs[0], both.inputs[0]); L.new(few.outputs[0], both.inputs[1])
        mix = node('Mix', data_type='RGBA'); L.new(both.outputs[0], mix.inputs[0]); mix.inputs[6].default_value = c1; mix.inputs[7].default_value = c2
        L.new(mix.outputs[2], p.inputs['Base Color']); height = tex_noise(pos, 420, 2)
    elif kind == 'cloth':
        w1 = node('TexWave', bands_direction='X'); w1.inputs['Scale'].default_value = 260 * scale; L.new(pos, w1.inputs['Vector'])
        w2 = node('TexWave', bands_direction='Y'); w2.inputs['Scale'].default_value = 260 * scale; L.new(pos, w2.inputs['Vector'])
        add = node('Math', operation='ADD'); L.new(w1.outputs[1], add.inputs[0]); L.new(w2.outputs[1], add.inputs[1]); height = add.outputs[0]
    elif kind == 'mottle':
        g = tex_noise(pos, 26 * scale, 5)
        L.new(ramp(g, [(.35, c1), (.68, c2)]), p.inputs['Base Color']); height = g
    if image:
        t = node('TexImage'); t.image = bpy.data.images.load(image, check_existing=True); t.extension = 'EXTEND'
        uv = node('UVMap'); uv.uv_map = 'img'; L.new(uv.outputs[0], t.inputs[0]); L.new(t.outputs[0], p.inputs['Base Color'])
    normal = None
    if edge:
        b = node('Bevel', samples=4); b.inputs['Radius'].default_value = edge; normal = b.outputs[0]
    if bump:
        if height is None: height = tex_noise(pos, 140 * scale, 3)
        bn = node('Bump'); bn.inputs['Strength'].default_value = bump; bn.inputs['Distance'].default_value = .002
        L.new(height, bn.inputs['Height'])
        if normal: L.new(normal, bn.inputs['Normal'])
        normal = bn.outputs[0]
    if normal: L.new(normal, p.inputs['Normal'])
    return m


# ---------- meshes ----------
def _emit(bm, name, material, smooth=None, uv=None):
    """Write a bmesh into the scene, in world space. smooth is an angle in degrees, or None for flat."""
    bm.transform(_stack[-1])
    if uv is None: bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me); bm.free()
    me.materials.append(material)
    if smooth is not None:
        me.shade_smooth()
        me.set_sharp_from_angle(angle=math.radians(smooth))
    return link(bpy.data.objects.new(name, me))


def _place(bm, loc, rot):
    bm.transform(Matrix.Translation(loc) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4())


def _round(bm, bevel, seg, sharp=30):
    if bevel <= 0: return
    edges = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(sharp)]
    bmesh.ops.bevel(bm, geom=edges, offset=bevel, segments=seg, profile=.5, affect='EDGES', clamp_overlap=True)


def box(w, d, h, material, loc=(0, 0, 0), rot=(0, 0, 0), bevel=.003, seg=2, name='box'):
    """loc is the centre of the bottom face."""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    bm.transform(Matrix.Translation((0, 0, h / 2)) @ Matrix.Diagonal((w, d, h, 1)))
    _round(bm, min(bevel, w * .45, d * .45, h * .45), seg); _place(bm, loc, rot)
    return _emit(bm, name, material, 40 if bevel else None)


def slab(w, d, h, r, material, loc=(0, 0, 0), rot=(0, 0, 0), bevel=.0015, seg=2, corner=6, name='slab'):
    """A box with rounded vertical corners (phones, trays, tablets)."""
    pts = []
    for cx, cy, a0 in ((w / 2 - r, d / 2 - r, 0), (-w / 2 + r, d / 2 - r, 90), (-w / 2 + r, -d / 2 + r, 180), (w / 2 - r, -d / 2 + r, 270)):
        for i in range(corner + 1):
            a = math.radians(a0 + 90 * i / corner); pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, y, 0)) for x, y in pts])
    top = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(0, 0, h), verts=[v for v in top['geom'] if isinstance(v, bmesh.types.BMVert)])
    _round(bm, min(bevel, h * .45), seg, 60); _place(bm, loc, rot)
    return _emit(bm, name, material, 40)


def prism(points, h, material, loc=(0, 0, 0), rot=(0, 0, 0), bevel=0, name='prism'):
    """Extrude a flat outline of (x, y) points upward."""
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, y, 0)) for x, y in points])
    top = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(0, 0, h), verts=[v for v in top['geom'] if isinstance(v, bmesh.types.BMVert)])
    _round(bm, bevel, 2); _place(bm, loc, rot)
    return _emit(bm, name, material, 40)


def cyl(r, h, material, loc=(0, 0, 0), rot=(0, 0, 0), r2=None, seg=32, bevel=0, bseg=2, name='cyl'):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h)
    bm.transform(Matrix.Translation((0, 0, h / 2))); _round(bm, bevel, bseg, 50); _place(bm, loc, rot)
    return _emit(bm, name, material, 40 if seg > 8 else 20)


def lathe(profile, material, loc=(0, 0, 0), rot=(0, 0, 0), seg=40, wobble=None, sharp=45, name='lathe'):
    """profile is [(radius, height), ...] from bottom to top; wobble(angle, height) scales the radius."""
    bm = bmesh.new(); rings = []
    for r, z in profile:
        if r < 1e-5: rings.append([bm.verts.new((0, 0, z))]); continue
        ring = []
        for i in range(seg):
            a = 2 * math.pi * i / seg; k = r * (wobble(a, z) if wobble else 1)
            ring.append(bm.verts.new((k * math.cos(a), k * math.sin(a), z)))
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for i in range(seg):
            j = (i + 1) % seg
            if len(a) == 1 and len(b) == 1: continue
            if len(a) == 1: bm.faces.new((a[0], b[j], b[i]))
            elif len(b) == 1: bm.faces.new((a[i], a[j], b[0]))
            else: bm.faces.new((a[i], a[j], b[j], b[i]))
    _place(bm, loc, rot)
    return _emit(bm, name, material, sharp)


def ball(r, material, loc=(0, 0, 0), scale=(1, 1, 1), rot=(0, 0, 0), seg=20, rough=0.0, seed=0, name='ball'):
    """rough pushes vertices along a noise field, for bread, rice and greens."""
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=max(6, seg // 2), radius=r)
    if rough:
        for v in bm.verts: v.co *= 1 + rough * noise.noise(v.co * (2.2 / r) + Vector((seed * 7.1, seed * 3.3, 0)))
    bm.transform(Matrix.Diagonal((*scale, 1))); _place(bm, loc, rot)
    return _emit(bm, name, material, 80)


def tube(points, radius, material, seg=10, closed=False, name='tube'):
    """Sweep a circle along points; radius is a number or one number per point."""
    P = [Vector(p) for p in points]; n = len(P); R = radius if hasattr(radius, '__len__') else [radius] * n
    bm = bmesh.new(); rings = []; up = Vector((0, 0, 1))
    for i, p in enumerate(P):
        t = (P[(i + 1) % n] - P[i - 1]) if closed else (P[min(i + 1, n - 1)] - P[max(i - 1, 0)])
        t.normalize()
        side = t.cross(up)
        if side.length < 1e-4: side = Vector((1, 0, 0))
        side.normalize(); nrm = side.cross(t).normalized(); up = nrm
        rings.append([bm.verts.new(p + (side * math.cos(2 * math.pi * k / seg) + nrm * math.sin(2 * math.pi * k / seg)) * R[i]) for k in range(seg)])
    pairs = list(zip(rings, rings[1:])) + ([(rings[-1], rings[0])] if closed else [])
    for a, b in pairs:
        for k in range(seg): bm.faces.new((a[k], a[(k + 1) % seg], b[(k + 1) % seg], b[k]))
    if not closed: bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
    return _emit(bm, name, material, 60)


def sheet(w, h, material, loc=(0, 0, 0), rot=(0, 0, 0), nx=1, ny=1, shape=None, thick=0.0, name='sheet'):
    """A flat page, UV-mapped for an image. shape(u, v) returns an (x, y, z) offset for curls and folds. Lies in XY, face up."""
    bm = bmesh.new(); uv = bm.loops.layers.uv.new('img'); grid = []
    for j in range(ny + 1):
        row = []
        for i in range(nx + 1):
            u, v = i / nx, j / ny; o = shape(u, v) if shape else (0, 0, 0)
            row.append((bm.verts.new(((u - .5) * w + o[0], (v - .5) * h + o[1], o[2])), (u, v)))
        grid.append(row)
    for j in range(ny):
        for i in range(nx):
            q = [grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]]
            f = bm.faces.new([a[0] for a in q])
            for lp, a in zip(f.loops, q): lp[uv].uv = a[1]
    _place(bm, loc, rot)
    ob = _emit(bm, name, material, 60, uv=True)
    if thick:
        mod = ob.modifiers.new('t', 'SOLIDIFY'); mod.thickness = thick; mod.offset = -1
        apply(ob)
    return ob


def apply(ob):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); ob.modifiers.clear(); ob.data = me


def screen(w, h, stop, captures, loc=(0, 0, 0), rot=(0, 0, 0), power=1.0, centre=False, name='screen'):
    """A lit display in the XZ plane, facing the viewer (-Y). loc is its centre. The first capture lights the bake; the browser swaps them."""
    img = bpy.data.images.load(os.path.join(SHOTS, *captures[0].split('/')), check_existing=True)
    iw, ih = img.size; want, have = w / h, iw / ih
    span, v0 = (want / have, 0.0) if have > want else (1.0, 1 - have / want)  # cover, anchored top left unless centred
    u0 = (1 - span) / 2 if centre else 0.0; u1 = u0 + span
    bm = bmesh.new(); uv = bm.loops.layers.uv.new('img')
    corners = [(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)]
    f = bm.faces.new([bm.verts.new(c) for c in corners])
    for lp, t in zip(f.loops, [(u0, v0), (u1, v0), (u1, 1), (u0, 1)]): lp[uv].uv = t
    _place(bm, loc, rot); bm.transform(_stack[-1])
    world = [tuple(v.co) for v in bm.verts]
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    m = bpy.data.materials.new(name); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear()
    t = N.new('ShaderNodeTexImage'); t.image = img; t.extension = 'EXTEND'; u = N.new('ShaderNodeUVMap'); u.uv_map = 'img'; L.new(u.outputs[0], t.inputs[0])
    e = N.new('ShaderNodeEmission'); e.name = 'glow'; e.inputs[1].default_value = power; L.new(t.outputs[0], e.inputs[0])
    o = N.new('ShaderNodeOutputMaterial'); L.new(e.outputs[0], o.inputs[0])
    me.materials.append(m); ob = link(bpy.data.objects.new(name, me)); ob['screen'] = True; ob['power'] = power
    screens.append({'stop': stop, 'corners': world, 'captures': captures, 'aspect': w / h, 'centre': centre})
    return ob


def lamp_light(loc, power=14, color='#FFC27A', size=.05, spot=120):
    d = bpy.data.lights.new('lamp', 'SPOT'); d.energy = power; d.color = lin(color)[:3]; d.shadow_soft_size = size
    d.spot_size = math.radians(spot); d.spot_blend = .55
    ob = bpy.data.objects.new('lamp', d); ob.location = _stack[-1] @ Vector(loc); ob['lamp'] = True
    return link(ob)


def rnd(seed): return random.Random(seed)
