# 최저픽 3D 그림 공통 도구: 재질, 빛, 카메라, 기본 모양
import bpy, bmesh, math, sys, os
from mathutils import Vector, Matrix, Euler
R = math.radians
def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]; return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)
def reset(size=640, spp=96, transparent=True, look='AgX - Medium High Contrast', exposure=0.0, w=None):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .02; c.use_denoising = True
    try: c.denoiser = 'OPENIMAGEDENOISE'
    except Exception as e: print('denoiser', e)
    c.max_bounces = 8; c.diffuse_bounces = 4; c.glossy_bounces = 5; c.transmission_bounces = 6; c.caustics_reflective = False; c.caustics_refractive = False; c.sample_clamp_indirect = 6
    s.render.resolution_x = w or size; s.render.resolution_y = size; s.render.film_transparent = transparent; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.render.image_settings.color_depth = '16'
    s.render.threads_mode = 'FIXED'; s.render.threads = int(os.environ.get('T', '4'))
    s.view_settings.view_transform = 'AgX'
    try: s.view_settings.look = look
    except Exception as e: print('look', e)
    s.view_settings.exposure = exposure; return s
def mat(name, color, metal=0, rough=.5, coat=0, coat_rough=.05, spec=.5, sheen=0, emit=0, trans=0, aniso=0, bump=None, ior=1.5):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; b = n.get('Principled BSDF'); i = b.inputs
    i['Base Color'].default_value = lin(color); i['Metallic'].default_value = metal; i['Roughness'].default_value = rough; i['Coat Weight'].default_value = coat; i['Coat Roughness'].default_value = coat_rough; i['Specular IOR Level'].default_value = spec; i['IOR'].default_value = ior; i['Sheen Weight'].default_value = sheen; i['Transmission Weight'].default_value = trans; i['Anisotropic'].default_value = aniso
    if emit: i['Emission Color'].default_value = lin(color); i['Emission Strength'].default_value = emit
    if bump:
        scale, strength, stretch = bump; L = m.node_tree.links; tc = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch; nz = n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = scale; nz.inputs['Detail'].default_value = 4; bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = strength; bp.inputs['Distance'].default_value = .02
        L.new(tc.outputs['Object'], mp.inputs['Vector']); L.new(mp.outputs['Vector'], nz.inputs['Vector']); L.new(nz.outputs['Fac'], bp.inputs['Height']); L.new(bp.outputs['Normal'], i['Normal'])
    return m
def link(o, m=None, loc=(0, 0, 0), rot=(0, 0, 0), parent=None):
    bpy.context.scene.collection.objects.link(o)
    if m: o.data.materials.append(m)
    o.location = loc; o.rotation_euler = Euler([R(a) for a in rot]);
    if parent: o.parent = parent
    return o
def smooth(o, ang=35):
    bpy.context.view_layer.objects.active = o; [x.select_set(False) for x in bpy.context.selected_objects]; o.select_set(True); bpy.ops.object.shade_smooth_by_angle(angle=R(ang)); return o
def bev(o, w, seg=4, ang=30):
    m = o.modifiers.new('b', 'BEVEL'); m.width = w; m.segments = seg; m.limit_method = 'ANGLE'; m.angle_limit = R(ang); m.harden_normals = True; return o
def outline(w, h, r, n=14):
    p = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for k in range(n + 1): a = R(a0 + 90 * k / n); p.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return p
def rtri(s, r, n=10):  # 아래를 보는 둥근 삼각형
    P = [Vector((-s / 2, s * .433)), Vector((s / 2, s * .433)), Vector((0, -s * .433))]; out = []
    for k in range(3):
        a, b, c = P[k - 1], P[k], P[(k + 1) % 3]; d1 = (a - b).normalized(); d2 = (c - b).normalized(); half = math.acos(max(-1, min(1, d1.dot(d2)))) / 2; t = r / math.tan(half); p1 = b + d1 * t; p2 = b + d2 * t; ctr = b + (d1 + d2).normalized() * (r / math.sin(half)); a1 = math.atan2(p1.y - ctr.y, p1.x - ctr.x); a2 = math.atan2(p2.y - ctr.y, p2.x - ctr.x); da = (a2 - a1 + math.pi) % (2 * math.pi) - math.pi
        for q in range(n + 1): g = a1 + da * q / n; out.append((ctr.x + r * math.cos(g), ctr.y + r * math.sin(g)))
    return out[::-1]
def plate(name, pts, z0, z1, m, edge=.02, seg=4, parent=None, loc=(0, 0, 0), rot=(0, 0, 0)):  # 납작한 모양을 두껍게
    me = bpy.data.meshes.new(name); bm = bmesh.new(); vs = [bm.verts.new((x, y, z0)) for x, y in pts]; f = bm.faces.new(vs)
    if f.normal.z > 0: f.normal_flip()
    e = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, verts=[v for v in e['geom'] if isinstance(v, bmesh.types.BMVert)], vec=(0, 0, z1 - z0)); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); o = link(bpy.data.objects.new(name, me), m, loc, rot, parent); smooth(o)
    if edge: bev(o, edge, seg)
    return o
def box(name, size, m, r=.1, seg=5, loc=(0, 0, 0), rot=(0, 0, 0), parent=None):
    me = bpy.data.meshes.new(name); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); [setattr(v, 'co', Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))) for v in bm.verts]
    if r: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=r, segments=seg, profile=.5, affect='EDGES')
    bm.to_mesh(me); bm.free(); o = link(bpy.data.objects.new(name, me), m, loc, rot, parent); return smooth(o)
def cyl(name, r, h, m, bevel=.05, seg=64, loc=(0, 0, 0), rot=(0, 0, 0), parent=None, r2=None):
    me = bpy.data.meshes.new(name); bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h); bm.to_mesh(me); bm.free(); o = link(bpy.data.objects.new(name, me), m, loc, rot, parent); smooth(o)
    if bevel: bev(o, bevel, 5)
    return o
def ball(name, r, m, scale=(1, 1, 1), loc=(0, 0, 0), rot=(0, 0, 0), parent=None):
    me = bpy.data.meshes.new(name); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=32, radius=r); [setattr(v, 'co', Vector((v.co.x * scale[0], v.co.y * scale[1], v.co.z * scale[2]))) for v in bm.verts]; bm.to_mesh(me); bm.free(); o = link(bpy.data.objects.new(name, me), m, loc, rot, parent); return smooth(o, 80)
def lathe(name, prof, m, seg=96, loc=(0, 0, 0), rot=(0, 0, 0), parent=None):  # (반지름, 높이) 옆모습을 돌려서
    me = bpy.data.meshes.new(name); bm = bmesh.new(); rings = []
    for r, z in prof: rings.append([bm.verts.new((r * math.cos(2 * math.pi * k / seg), r * math.sin(2 * math.pi * k / seg), z)) for k in range(seg)] if r > 1e-6 else [bm.verts.new((0, 0, z))])
    for a, b in zip(rings, rings[1:]):
        for k in range(seg):
            q = [a[k % len(a)], a[(k + 1) % len(a)], b[(k + 1) % len(b)], b[k % len(b)]]; u = []; [u.append(v) for v in q if v not in u]
            if len(u) > 2: bm.faces.new(u)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); return smooth(link(bpy.data.objects.new(name, me), m, loc, rot, parent), 40)
def tube(name, pts, r, m, parent=None, loc=(0, 0, 0), rot=(0, 0, 0), closed=False, curve=True):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 8; cu.resolution_u = 24; cu.use_fill_caps = True; sp = cu.splines.new('NURBS' if curve else 'POLY'); sp.points.add(len(pts) - 1)
    for p, q in zip(sp.points, pts): p.co = (*q, 1)
    if curve: sp.order_u = min(4, len(pts)); sp.use_endpoint_u = not closed
    sp.use_cyclic_u = closed; return link(bpy.data.objects.new(name, cu), m, loc, rot, parent)
def empty(loc=(0, 0, 0), rot=(0, 0, 0), scale=1, parent=None):
    o = bpy.data.objects.new('e', None); bpy.context.scene.collection.objects.link(o); o.location = loc; o.rotation_euler = Euler([R(a) for a in rot]); o.scale = (scale,) * 3
    if parent: o.parent = parent
    return o
def area(loc, target, size, power, color='#FFFFFF', size_y=None, spread=180):
    l = bpy.data.lights.new('a', 'AREA'); l.shape = 'RECTANGLE'; l.size = size; l.size_y = size_y or size; l.energy = power; l.color = lin(color)[:3]; l.spread = R(spread); o = bpy.data.objects.new('a', l); bpy.context.scene.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
def camera(loc, target, lens=85, ortho=None, roll=0):
    c = bpy.data.cameras.new('c'); c.lens = lens; c.sensor_width = 36; c.sensor_fit = 'HORIZONTAL'; c.clip_end = 1000
    if ortho: c.type = 'ORTHO'; c.ortho_scale = ortho
    o = bpy.data.objects.new('c', c); bpy.context.scene.collection.objects.link(o); o.location = loc; q = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y'); o.rotation_euler = (q.to_matrix().to_4x4() @ Matrix.Rotation(R(roll), 4, 'Z')).to_euler(); bpy.context.scene.camera = o; return o
def world(top='#FFFFFF', bottom='#8C857A', strength=.6, mid='#CFCAC0'):  # 위는 밝고 아래는 어두운 방
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; n = w.node_tree.nodes; L = w.node_tree.links; bg = n.get('Background'); tc = n.new('ShaderNodeTexCoord'); sep = n.new('ShaderNodeSeparateXYZ'); mr = n.new('ShaderNodeMapRange'); mr.inputs[1].default_value = -1; mr.inputs[2].default_value = 1; cr = n.new('ShaderNodeValToRGB'); e = cr.color_ramp.elements; e[0].color = lin(bottom); e[0].position = .15; e[1].color = lin(top); e[1].position = .9; k = e.new(.5); k.color = lin(mid)
    L.new(tc.outputs['Generated'], sep.inputs[0]); L.new(sep.outputs['Z'], mr.inputs[0]); L.new(mr.outputs[0], cr.inputs[0]); L.new(cr.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = strength; return w
def catcher(z=0, size=60):
    me = bpy.data.meshes.new('floor'); me.from_pydata([(-size, -size, z), (size, -size, z), (size, size, z), (-size, size, z)], [], [(0, 1, 2, 3)]); o = link(bpy.data.objects.new('floor', me), mat('floor', '#E9E2D4', rough=.9)); o.is_shadow_catcher = True; return o
def save(name):
    s = bpy.context.scene; s.render.filepath = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out', name + '.png'); bpy.ops.render.render(write_still=True)

# ───── 카드 ─────
GOLD = '#EACB95'
def gold(rough=.26, name='gold', color=GOLD, bump=(9, .05, (1, 26, 1))): return mat(name, color, metal=1, rough=rough, bump=bump)
def chip(parent, x, y, z, s=1.0, tone='#26231D', gap='#D9B877'):
    w, h = 1.42 * s, 1.12 * s; g = mat('chipgap', gap, metal=1, rough=.35); t = mat('chip', tone, metal=.6, rough=.38); plate('chipbase', outline(w, h, .2 * s), z - .01, z + .025, g, .01, 2, parent, (x, y, 0)); q = .035 * s; cw, ch = w * .36, h * .52; lx = (w - cw) / 2 - q * 1.5; rows = 3; rh = (h - q * (rows + 1)) / rows
    plate('cc', outline(cw, ch, .1 * s), z + .02, z + .05, t, .012, 3, parent, (x, y, 0))
    for sx in (-1, 1):
        for k in range(rows): plate('cp', outline(lx, rh, .05 * s), z + .02, z + .05, t, .012, 3, parent, (x + sx * (cw / 2 + q + lx / 2), y + (k - 1) * (rh + q), 0))
    for sy in (-1, 1): plate('cv', outline(cw, (h - ch) / 2 - q * 2, .05 * s), z + .02, z + .05, t, .012, 3, parent, (x, y + sy * (ch / 2 + q + ((h - ch) / 2 - q * 2) / 2), 0))
def card(m, tri=None, chipon=True, thick=.2, parent=None, loc=(0, 0, 0), rot=(0, 0, 0), chip_s=1.0, tri_s=1.55, edge=.055, line=None, W=8.56, H=5.4, rad=.5, chip_at=(-2.55, .62), tri_at=(2.35, -.62), tri_m=None):
    e = empty(loc, rot, 1, parent); plate('card', outline(W, H, rad, 20), -thick / 2, thick / 2, m, edge, 6, e); z = thick / 2
    if chipon: chip(e, chip_at[0], chip_at[1], z, chip_s)
    if tri: plate('tri', rtri(tri_s, .13 * tri_s / 1.55), z - .02, z + .045, tri_m or mat('tri', tri, rough=.5, spec=.22), .022, 4, e, (tri_at[0], tri_at[1], 0))
    if line: plate('line', outline(2.7, .2, .1), z - .01, z + .02, line, .01, 2, e, (-2.55 + (2.7 - 1.42) / 2, -1.55, 0))
    return e

# ───── 공통 무대: 왼쪽 위 큰 창 하나, 뒤에서 오는 금빛 테두리빛 ─────
def studio(key=1.0, rim=1.0, fill=1.0, warm='#FFF1DC', k=1.0):
    world('#7C7870', '#0B0B0D', .5, '#2C2C30')
    area((-13*k, 12*k, 14*k), (0,0,0), 9*k, 1500*key*k*k, warm, 6*k); area((13*k, -9*k, 12*k), (0,0,0), 7*k, 300*fill*k*k, '#C9D6FF'); area((2*k, 17*k, 3*k), (0,0,0), 18*k, 1300*rim*k*k, '#FFE3AE', 1.4*k); area((-16*k,-5*k,3*k),(0,0,0),2*k,380*rim*k*k,'#FFDF9F',12*k)
def grad_bg(size, a='#2B2D34', b='#0A0B0D', cx=.28, cy=.18):
    from PIL import Image
    import numpy as np
    h=size if isinstance(size,int) else size[1]; w=size if isinstance(size,int) else size[0]; y,x=np.mgrid[0:h,0:w]; d=np.clip(np.hypot(x/w-cx,(y/h-cy)*h/w)/1.05,0,1)[...,None]; d=d*d*(3-2*d); A=np.array([int(a[i:i+2],16) for i in (1,3,5)]); B=np.array([int(b[i:i+2],16) for i in (1,3,5)]); im=A*(1-d)+B*d+np.random.default_rng(1).normal(0,.6,(h,w,1)); return Image.fromarray(np.clip(im,0,255).astype('uint8')).convert('RGBA')
def over(fg, bg):
    from PIL import Image
    f=Image.open(fg).convert('RGBA'); b=bg.copy(); b.alpha_composite(f); return b
