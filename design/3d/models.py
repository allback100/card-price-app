from kit import *
from bpy_extras.object_utils import world_to_camera_view
M = {}
def pal():
    M.clear(); M.update(ivory=mat('ivory', '#EDE5D6', rough=.4, coat=.3, coat_rough=.3), char=mat('char', '#25272D', rough=.4, coat=.25, coat_rough=.3), soft=mat('soft', '#2C2E34', rough=.75, sheen=.3), gold=gold(.24), gold2=mat('gold2', GOLD, metal=1, rough=.2), glass=mat('glass', '#0C0D10', rough=.06, coat=1, coat_rough=.03), grey=mat('grey', '#A79F92', rough=.55), kraft=mat('kraft', '#CDA878', rough=.82, bump=(40, .05, (1, 1, 1))), tape=mat('tape', '#EFE3CB', rough=.35, coat=.4), paper=mat('paper', '#F1E9DA', rough=.8), smoke=mat('smoke', '#6B6F78', rough=.08, trans=.85, ior=1.3), leather=mat('leather', '#7A5A3C', rough=.55, bump=(60, .25, (1, 1, 1))), leather2=mat('leather2', '#5E432B', rough=.6, bump=(60, .25, (1, 1, 1))), white=mat('white', '#F7F3EA', rough=.45), lens=mat('lens', '#DCE6EE', rough=.02, trans=1, ior=1.12))
def glow(c, e=1.0): return mat('glow', c, rough=.35, emit=e)
def screen(w, h, r, parent, loc, rot=(90, 0, 0), kind=0):  # 글자 없는 화면: 어두운 바탕에 금빛 원과 언덕
    e = empty(loc, rot, 1, parent); plate('scr', outline(w, h, r), 0, .03, glow('#1B1D23', .55), 0, 1, e); a = min(w, h)
    def clip(pts): return [(max(-w / 2 + .02, min(w / 2 - .02, x)), max(-h / 2 + .02, min(h / 2 - .02, y))) for x, y in pts]
    if kind == 0:
        plate('sun', [(w * .16 + a * .24 * math.cos(R(k * 6)), h * .1 + a * .24 * math.sin(R(k * 6))) for k in range(60)], .03, .04, glow('#E8C486', 1.25), 0, 1, e)
        for k, (c, y0, amp, ph) in enumerate((('#3A3D47', -.02, .10, .4), ('#282A32', -.17, .09, 2.2))): plate('hill', [(-w / 2 + .03, -h / 2 + .03)] + [(w / 2 - .03, -h / 2 + .03)] + [(w / 2 - .03 - (w - .06) * q / 40, h * (y0 + amp * math.sin(ph + q / 40 * 5))) for q in range(41)], .042 + k * .01, .048 + k * .01, glow(c, .6), 0, 1, e)
    return e
# ───── 상품 ─────
def earbuds():
    e = empty((.6, 1.0, 0), (0, 0, -16)); box('case', (5.0, 2.6, 4.2), M['ivory'], 1.2, 12, (0, 0, 2.1), parent=e); plate('seam', outline(5.02, 2.62, 1.2, 16), 2.82, 2.89, M['grey'], 0, 1, e); cyl('led', .16, .1, M['gold2'], .03, 32, (0, -1.29, 1.9), (90, 0, 0), e)
    for x, y, rz, s in ((-2.5, -2.0, 25, 1), (.35, -3.0, -35, -1)):
        b = empty((x, y, 0), (0, s * 7, rz)); box('stem', (.62, .62, 2.3), M['char'], .3, 8, (0, 0, 1.2), parent=b); cyl('cap', .3, .22, M['gold2'], .06, 40, (0, 0, .14), parent=b); ball('head', .86, M['char'], (1.05, .92, .95), (s * .32, 0, 2.55), (0, s * 20, 0), b); lathe('tip', [(0, .75), (.28, .72), (.5, .5), (.56, .2), (.5, 0), (.3, -.05)], M['grey'], 48, (s * 1.02, 0, 2.62), (0, s * 82, 0), b)
def monitor():
    box('body', (11.4, .5, 6.9), M['char'], .2, 6, (0, 0, 5.6)); screen(10.9, 6.35, .12, None, (0, -.25, 5.65)); box('neck', (1.7, .36, 3.4), M['gold'], .14, 5, (0, .55, 1.9)); plate('base', outline(5.2, 3.2, .7), 0, .24, M['gold'], .08, 5, None, (0, .3, 0))
def vacuum():
    e = empty((0, 0, 0), (0, 24, 0)); h = empty((-2.35, 0, .55), (0, 0, -14)); box('head', (4.6, 2.3, 1.05), M['char'], .42, 8, parent=h); box('strip', (4.0, .1, .28), M['gold2'], .05, 3, (0, -1.13, .05), parent=h); cyl('joint', .5, 1.2, M['grey'], .1, 40, (.1, .2, .75), (0, 24, 0), h)
    b = empty((-2.2, .2, 1.1), (0, 24, 0)); cyl('tube', .36, 5.2, M['gold'], .04, 48, (0, 0, 2.8), parent=b); cyl('neck', .62, .9, M['char'], .12, 48, (0, 0, 5.5), parent=b); cyl('cup', 1.12, 2.5, M['smoke'], .12, 64, (0, 0, 7.0), parent=b); cyl('cone', .3, 2.2, M['gold2'], .05, 48, (0, 0, 7.0), parent=b, r2=.72); cyl('motor', 1.2, 1.7, M['ivory'], .3, 64, (0, 0, 9.0), parent=b); cyl('ring', 1.215, .16, M['gold2'], .04, 64, (0, 0, 8.3), parent=b); tube('grip', [(.9, 0, 9.4), (2.4, 0, 9.7), (3.0, 0, 8.6), (2.7, 0, 7.2), (1.0, 0, 6.9)], .36, M['char'], b)
def purifier():
    e = empty((0, 0, 0), (0, 0, 24)); box('b', (5, 5, 8.2), M['ivory'], 1.1, 12, (0, 0, 4.1), parent=e)
    for k in range(9):
        z = .95 + k * .46; box('s', (3.3, .12, .17), M['char'], .06, 3, (0, -2.47, z), parent=e); box('s', (.12, 3.3, .17), M['char'], .06, 3, (-2.47, 0, z), parent=e)
    cyl('vent', 1.75, .1, M['char'], .03, 80, (0, 0, 8.18), parent=e); lathe('vr', [(1.72, 0), (1.72, .16), (1.95, .16), (1.95, 0)], M['gold2'], 96, (0, 0, 8.16), parent=e)
    for k in range(6): box('bl', (1.5, .16, .06), M['grey'], .03, 2, (.85 * math.cos(R(60 * k)), .85 * math.sin(R(60 * k)), 8.26), (0, 0, 60 * k), e)
    cyl('dot', .26, .1, M['gold2'], .03, 40, (0, -2.5, 6.3), (90, 0, 0), e)
def console():
    e = empty((0, 0, 3.0), (64, 0, 0)); e2 = empty((0, 0, 0), (0, 0, 12), 1, e); plate('b', outline(12.4, 5.4, 1.5, 20), -.42, .42, M['char'], .2, 8, e2); plate('rim', outline(7.1, 4.4, .3), .38, .46, M['glass'], .03, 3, e2); screen(6.6, 3.9, .15, e2, (0, 0, .46), (0, 0, 0))
    for x, y in ((-4.75, .95), (4.75, -1.05)): cyl('st', .52, .5, M['soft'], .08, 48, (x, y, .6), parent=e2); cyl('cap', .82, .28, M['grey'], .12, 48, (x, y, .92), parent=e2)
    box('d', (1.5, .5, .3), M['ivory'], .09, 4, (-4.75, -1.15, .5), parent=e2); box('d', (.5, 1.5, .3), M['ivory'], .09, 4, (-4.75, -1.15, .5), parent=e2)
    for dx, dy in ((.62, 0), (-.62, 0), (0, .62), (0, -.62)): cyl('bt', .3, .3, M['gold2'], .1, 40, (4.75 + dx, 1.15 + dy, .52), parent=e2)
def sheet_mesh(name, f, m, nx=24, ny=16, thick=.14, parent=None):
    me = bpy.data.meshes.new(name); me.from_pydata([f(i / nx, j / ny) for j in range(ny + 1) for i in range(nx + 1)], [], [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]); o = link(bpy.data.objects.new(name, me), m, parent=parent); smooth(o, 60); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = thick; s.offset = 0; return o
def chair():
    e = empty((0, 0, 0), (0, 0, 28)); r = .2; W = 2.9
    for x in (-W, W): tube('l', [(x, -2.5, 0), (x, 2.0, 3.9)], r, M['gold'], e, curve=False); tube('l', [(x, 2.6, 0), (x, -2.1, 3.7)], r, M['gold'], e, curve=False); tube('p', [(x, 1.9, 3.8), (x, 2.6, 6.0), (x, 3.3, 9.0)], r, M['gold'], e); tube('q', [(x, -2.1, 3.6), (x, -2.1, 5.9)], r, M['gold'], e, curve=False); box('arm', (.95, 5.0, .34), M['ivory'], .15, 5, (x, .1, 6.05), parent=e)
    for y, z in ((-2.5, .2), (2.6, .2)): tube('c', [(-W, y, z), (W, y, z)], r * .85, M['gold'], e, curve=False)
    sheet_mesh('seat', lambda u, v: (-W + 2 * W * u, -2.2 + 4.2 * v, 3.75 - .75 * (1 - (2 * u - 1) ** 2) * (1 - .3 * abs(2 * v - 1)) - .25 * v), M['soft'], parent=e); sheet_mesh('back', lambda u, v: (-W + 2 * W * u, 2.05 + 1.2 * v + .55 * (1 - (2 * u - 1) ** 2), 4.6 + 4.3 * v), M['soft'], parent=e)
def bag(body=None, tag=False, emblem=True):
    body = body or mat('bagc', '#26282E', rough=.62, coat=.15, coat_rough=.4); e = empty((0, 0, 0), (0, 0, -20)); w, d, h = 2.9, 1.35, 6.6; g = .55; hh = .02
    v = [(-w, -d, 0), (w, -d, 0), (w, d, 0), (-w, d, 0), (-w, -d, h), (w, -d, h), (w, d, h), (-w, d, h), (-w + .02, 0, 1.6), (-w + g, 0, h), (w - .02, 0, 1.6), (w - g, 0, h)]
    f = [(0, 1, 5, 4), (2, 3, 7, 6), (0, 3, 2, 1), (0, 4, 9, 8), (3, 8, 9, 7), (0, 8, 3), (1, 10, 11, 5), (2, 6, 11, 10), (1, 2, 10)]; me = bpy.data.meshes.new('bag'); me.from_pydata(v, [], f); o = link(bpy.data.objects.new('bag', me), body, parent=e); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .1; s.offset = 0; bev(o, .04, 3)
    for y in (-d - .1, d + .1): tube('h', [(-1.25, y, h - .9), (-1.3, y, h + .6), (-.95, y * .8, h + 2.3), (0, y * .72, h + 2.75), (.95, y * .8, h + 2.3), (1.3, y, h + .6), (1.25, y, h - .9)], .17, M['gold'], e)
    if emblem: plate('em', rtri(2.0, .2), 0, .1, M['gold2'], .03, 4, e, (0, -d - .03, 3.1), (90, 0, 0))
    if tag: t = empty((2.55, -d - .35, h - .5), (84, 0, 10), 1, e); tube('str', [(-1.3, 1.55, .3), (-.7, .9, .35), (0, .0, .12)], .05, M['gold2'], t); plate('tg', [(-.95, -3.0), (.95, -3.0), (.95, -.35), (.45, .3), (-.45, .3), (-.95, -.35)], 0, .16, M['gold'], .06, 4, t); cyl('hole', .17, .2, M['char'], .02, 32, (0, -.15, .08), parent=t)
def parcel(s=1, loc=(0, 0, 0), rz=26):
    e = empty(loc, (0, 0, rz), s); box('b', (6.6, 5.4, 4.9), M['kraft'], .09, 3, (0, 0, 2.45), parent=e); box('t', (1.25, 5.44, 4.94), M['tape'], .05, 2, (0, 0, 2.45), parent=e); plate('lb', outline(2.0, 1.35, .1), 0, .04, M['white'], .01, 2, e, (-2.0, -2.72, 1.5), (90, 0, 0))
    for k, wd in enumerate((1.3, 1.5, .8)): plate('ln', outline(wd, .14, .07), .04, .06, M['grey'], 0, 1, e, (-2.0 - (1.5 - wd) / 2, -2.75, 1.85 - k * .34), (90, 0, 0))
def phone(loc=(0, .3, .1), rot=(-13, 0, -20), scr=True, s=1.0):
    e = empty(loc, rot, s); f = empty((0, 0, 4.9), (90, 0, 0), 1, e); plate('b', outline(4.7, 9.7, .85, 20), -.3, .3, M['gold'], .13, 6, f); plate('g', outline(4.5, 9.5, .77, 20), .28, .34, M['glass'], .03, 3, f)
    if scr: screen(4.28, 9.28, .66, f, (0, 0, .32), (0, 0, 0)); plate('isl', outline(1.15, .32, .16), .37, .42, M['glass'], .01, 2, f, (0, 4.15, 0))
    return f
def laptop():
    e = empty((0, 0, 0), (0, 0, 22)); plate('base', outline(10.4, 7.0, .55), .12, .5, M['gold'], .1, 5, e); plate('kb', outline(9.2, 3.5, .2), .48, .52, M['char'], .01, 2, e, (0, .95, 0)); plate('pad', outline(3.4, 1.9, .2), .48, .53, mat('pad', '#D8BE8E', metal=1, rough=.4), .01, 2, e, (0, -2.25, 0))
    for j in range(4):
        for i in range(12): plate('k', outline(.62, .68, .1), .5, .6, M['soft'], .03, 2, e, (-4.13 + i * .751, 2.2 - j * .84, 0))
    l = empty((0, 3.42, .42), (-14, 0, 0), 1, e); plate('lid', outline(10.4, 6.7, .55), -.14, .14, M['gold'], .08, 5, l, (0, 0, 3.38), (90, 0, 0)); plate('bz', outline(10.1, 6.4, .42), .13, .17, M['glass'], .01, 2, l, (0, 0, 3.38), (90, 0, 0)); screen(9.6, 5.9, .25, l, (0, -.17, 3.4))
def drink():
    b = [(0, 0), (1.35, 0), (1.5, .15), (1.5, 5.2), (1.35, 6.0), (.75, 7.1), (.6, 7.5), (.6, 8.3), (0, 8.3)]; lathe('bt', b, mat('gl', '#2F4A3C', rough=.12, coat=1), 96, (-1.25, .6, 0)); cyl('cap', .74, .95, M['gold2'], .1, 64, (-1.25, .6, 8.55)); cyl('lab', 1.53, 2.7, M['ivory'], .03, 96, (-1.25, .6, 3.0)); plate('em', rtri(1.2, .12), 0, .06, M['gold2'], .02, 3, None, (-1.35, -.95, 3.0), (90, 0, 0))
    c = [(0, .1), (1.0, .1), (1.12, 0), (1.3, .35), (1.36, .7), (1.36, 4.1), (1.15, 4.5), (1.15, 4.62), (1.05, 4.62), (1.0, 4.45), (0, 4.45)]; lathe('can', c, mat('cn', '#2A2C32', metal=.7, rough=.32), 96, (1.75, -1.0, 0)); lathe('band', [(1.375, 1.1), (1.375, 1.5)], M['gold2'], 96, (1.75, -1.0, 0)); plate('tab', outline(.5, .9, .2), 0, .08, M['gold2'], .03, 3, None, (1.75, -1.15, 4.48))
def beauty():
    e = empty((-1.4, .5, 0), (0, 0, -20)); box('b', (2.9, 2.0, 5.2), M['ivory'], .42, 8, (0, 0, 2.6), parent=e); cyl('col', .62, .7, M['gold2'], .06, 64, (0, 0, 5.5), parent=e); cyl('st', .22, .8, M['gold2'], .02, 32, (0, 0, 6.1), parent=e); box('noz', (.8, 1.9, .5), M['gold2'], .2, 5, (0, -.45, 6.6), parent=e); plate('lb', outline(1.6, .16, .08), 0, .03, M['gold2'], .01, 2, e, (0, -1.0, 3.2), (90, 0, 0)); plate('lb', outline(1.0, .13, .06), 0, .03, M['grey'], .01, 2, e, (0, -1.0, 2.75), (90, 0, 0))
    cyl('jar', 1.65, 1.7, M['char'], .3, 96, (1.9, -1.3, .85)); cyl('lid', 1.7, .9, M['gold2'], .14, 96, (1.9, -1.3, 2.15))
def washer():
    e = empty((0, 0, 0), (0, 0, 22)); box('b', (6.4, 6.0, 8.0), M['ivory'], .3, 6, (0, 0, 4.0), parent=e); lathe('r', [(1.95, 0), (1.95, .22), (2.45, .22), (2.45, 0)], M['gold2'], 96, (0, -2.98, 3.6), (90, 0, 0), e); lathe('dr', [(0, .5), (1.0, .42), (1.6, .25), (1.98, .05)], M['glass'], 96, (0, -2.98, 3.6), (90, 0, 0), e); plate('pn', outline(5.6, .95, .2), 0, .06, M['char'], .02, 3, e, (0, -3.0, 7.15), (90, 0, 0)); cyl('kn', .4, .35, M['gold2'], .06, 48, (0, -3.15, 7.15), (90, 0, 0), e); plate('dp', outline(1.2, .42, .1), .05, .08, glow('#E8C486', 1.0), 0, 1, e, (1.8, -3.0, 7.15), (90, 0, 0))
def fridge():
    e = empty((0, 0, 0), (0, 0, 24)); box('b', (6.0, 5.4, 11.0), M['grey'], .16, 4, (0, .15, 5.5), parent=e); box('d1', (5.96, .7, 6.5), M['ivory'], .16, 5, (0, -2.75, 7.7), parent=e)
    for x in (-1.51, 1.51): box('d2', (2.94, .7, 4.2), M['char'], .16, 5, (x, -2.75, 2.2), parent=e)
    box('h', (.18, .22, 2.6), M['gold2'], .08, 4, (2.45, -3.2, 6.3), parent=e); [box('h', (.18, .22, 1.7), M['gold2'], .08, 4, (x, -3.2, 3.1), parent=e) for x in (-.4, .4)]
def clothes():
    e = empty((0, 0, 0), (0, 0, 20)); knit = lambda c: mat('kn', c, rough=.92, sheen=.4, bump=(28, .35, (1, 6, 1))); z = 0
    for c, w, d, h, r in (('#2B2D34', 7.4, 5.6, .95, 3), ('#C9B28A', 7.1, 5.4, .9, -2), ('#EDE5D6', 6.9, 5.3, 1.0, 2)):
        m = knit(c); [box('f', (w - k * .14, d - k * .1, h), m, h * .46, 8, (0, -k * .06, z + h * (.5 + k * .9)), (0, 0, r), e) for k in (0, 1)]; z += h * 1.9
    plate('lb', outline(1.1, .55, .06), 0, .05, M['gold2'], .02, 2, e, (0, -.9, z + .03), (0, 0, 2))
def book():
    e = empty((0, 0, 0), (0, 0, 24))
    for z, c, w, d, r in ((0, M['char'], 7.6, 5.6, 0), (1.6, M['ivory'], 7.0, 5.1, -9)):
        b = empty((0, 0, z), (0, 0, r), 1, e); box('pg', (w - .35, d - .35, 1.15), M['paper'], .04, 2, (.12, 0, .75), parent=b); [plate('cv', outline(w, d, .12), zz, zz + .17, c, .05, 3, b) for zz in (0, 1.33)]; box('sp', (.22, d, 1.45), c, .09, 4, (-w / 2 + .08, 0, .75), parent=b)
    plate('em', rtri(1.7, .16), 0, .07, M['gold2'], .03, 3, b, (.2, .1, 1.5)); tube('rb', [(1.6, -2.3, .8), (1.65, -2.9, .75), (1.7, -3.3, .1), (1.8, -3.5, -.7)], .09, M['gold2'], b)
def watch():
    e = empty((0, 0, 0), (0, 0, -26)); st = lambda u, v: (-1.15 + 2.3 * u, 2.5 * math.cos(2 * math.pi * v) * (1 if math.cos(2 * math.pi * v) > 0 else .92), 3.4 + 3.4 * math.sin(2 * math.pi * v)); sheet_mesh('strap', st, M['soft'], 6, 72, .34, e); f = empty((0, -2.42, 3.5), (90, 0, 0), 1, e); plate('b', outline(3.7, 4.4, 1.0, 20), -.25, .5, M['gold'], .2, 7, f); plate('g', outline(3.4, 4.1, .86, 20), .48, .56, M['glass'], .04, 3, f); screen(3.0, 3.7, .7, f, (0, 0, .55), (0, 0, 0)); cyl('cr', .28, .3, M['gold2'], .06, 40, (1.95, .7, .1), (0, 90, 0), f)
def pills():
    lathe('b', [(0, 0), (1.95, 0), (2.1, .15), (2.1, 5.0), (1.9, 5.45), (1.5, 5.7), (1.5, 5.9), (0, 5.9)], M['ivory'], 96, (-.7, .5, 0)); cyl('cap', 1.75, 1.35, M['gold2'], .14, 96, (-.7, .5, 6.45)); cyl('lb', 2.13, 2.9, M['char'], .03, 96, (-.7, .5, 2.6)); plate('em', rtri(1.5, .15), 0, .07, M['gold2'], .02, 3, None, (-.85, -1.66, 2.6), (90, 0, 0))
    for x, y, r in ((2.7, -.9, 28), (1.5, -2.5, 118)): c = empty((x, y, .5), (0, 0, r), 1); box('c1', (1.7, 1.0, 1.0), M['ivory'], .49, 8, (-.5, 0, 0), parent=c); box('c2', (1.7, 1.03, 1.03), M['gold2'], .505, 8, (.5, 0, 0), parent=c)
# ───── 빈 화면과 안내 ─────
def e_bag(): bag(mat('bagi', '#E9DFCB', rough=.7), tag=True, emblem=False)
def e_wallet():
    for s, rz in ((-1, 32), (1, -32)):
        h = empty((0, 1.6, 0), (0, 0, rz)); box('p', (5.6, .34, 5.6), M['leather'], .14, 5, (s * 2.8, 0, 2.8), parent=h); [box('k', (4.8, .16, 4.4 - k * 1.15), M['leather2'], .07, 3, (s * 2.85, -.22 - k * .12, .35 + (4.4 - k * 1.15) / 2), parent=h) for k in range(3)]
        if s > 0: card(M['gold'], tri='#0D0B08', parent=h, thick=.12, loc=(2.85, -.4, 5.35), rot=(90, 0, 0), tri_s=1.45, tri_at=(1.45, .45), chip_s=.95, chip_at=(-1.5, .6), edge=.04, W=5.1, H=3.5, rad=.34)
    bpy.context.view_layer.update()
def e_receipt():
    e = empty((0, 0, 0), (0, 0, -20)); H = 9.0; f = lambda u, v, o=0: (-2.5 + 5.0 * u, .55 * math.sin(v * 3.6) - 1.0 * max(0, v - .82) ** 2 * 26 - o, .15 + H * v - 2.2 * max(0, v - .82) ** 2 * 8); sheet_mesh('rc', f, M['paper'], 10, 60, .06, e)
    for v0, u0, u1, hh, m in ((.80, .28, .72, .022, 'char'), (.70, .12, .55, .013, 'grey'), (.70, .72, .88, .013, 'grey'), (.63, .12, .48, .013, 'grey'), (.63, .70, .88, .013, 'grey'), (.56, .12, .60, .013, 'grey'), (.56, .74, .88, .013, 'grey'), (.47, .12, .88, .004, 'grey'), (.36, .12, .40, .022, 'char'), (.36, .56, .88, .026, 'gold2')): sheet_mesh('ln', lambda u, v, a=v0, b=u0, c=u1, h=hh: f(b + (c - b) * u, a + h * (2 * v - 1), .06), M[m], 6, 3, .03, e)
    for k in range(8): plate('z', [(-.32, 0), (.32, 0), (0, -.5)], -.03, .03, M['paper'], 0, 1, e, (-2.18 + k * .623, 0, .2), (90, 0, 0))
def e_search():
    parcel(.62, (-1.4, 1.6, 0), 24); m = empty((1.35, -1.9, 3.5), (72, -28, 6)); lathe('rg', [(2.05, -.28), (2.05, .28), (2.5, .28), (2.5, -.28), (2.05, -.28)], M['gold'], 96, parent=m); lathe('ln', [(0, .1), (1.2, .08), (2.06, 0), (1.2, -.08), (0, -.1)], M['lens'], 96, parent=m); cyl('n', .3, .8, M['gold2'], .05, 48, (0, -2.85, 0), (90, 0, 0), m); cyl('hd', .46, 3.0, M['char'], .18, 64, (0, -4.6, 0), (90, 0, 0), m); cyl('en', .47, .3, M['gold2'], .06, 64, (0, -5.9, 0), (90, 0, 0), m)
def guide():
    f = phone((-.9, .6, .1), (-12, 0, -16), scr=False); plate('s', outline(4.28, 9.28, .66), .32, .35, glow('#F6F3EC', .8), 0, 1, f); L = lambda x, y, w, h, c, r=.1, z=.36, e=.75: plate('l', outline(w, h, min(r, h / 2.01)), z, z + .02, glow(c, e), 0, 1, f, (x, y, 0))
    L(-1.05, 3.55, 1.4, .3, '#3B3833'); L(0, 2.0, 3.6, 1.7, '#FFFFFF', .25); L(-1.15, 2.0, .9, .9, '#E3DED2', .15, .39); L(.55, 2.25, 1.9, .2, '#A79F92', .1, .39); L(.2, 1.75, 1.2, .2, '#CFC8B8', .1, .39)
    for k in range(3): L(-1.05, .45 - k * .62, 1.4 - .2 * k, .2, '#B9B1A2'); L(1.2, .45 - k * .62, 1.0, .2, '#B9B1A2')
    L(-1.0, -1.65, 1.5, .28, '#25272D'); L(.95, -1.65, 1.6, .36, '#B98F46'); L(0, -3.35, 3.6, .95, '#D9B877', .47)
    card(M['gold'], tri='#0D0B08', thick=.34, loc=(2.0, -2.9, 1.55), rot=(78, -9, 14), tri_s=2.0, tri_at=(2.3, -.45), chip_s=1.25, chip_at=(-2.45, .6), W=6.9, H=4.35)
def stand(objs=None):  # 바닥에 서 있는 물건용 빛
    world('#D9D4CA', '#5B564E', .62, '#A8A296'); area((-15, -13, 19), (0, 0, 4), 11, 2300, '#FFF3E0', 9); area((17, -11, 9), (0, 0, 3), 9, 620, '#DDE5FF'); area((5, 19, 15), (0, 0, 4), 12, 1700, '#FFE9C4', 5); area((-19, 4, 7), (0, 0, 4), 3, 500, '#FFE2AE', 12)
def frame(cam_loc=(7, -34, 17), target=(0, 0, 4), fill=.74, aspect=1.0, dy=0.0):
    c = camera(cam_loc, target, lens=110); bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); U = []; V = []; s = bpy.context.scene
    for o in s.objects:
        if o.type not in ('MESH', 'CURVE') or o.name.startswith('floor'): continue
        ev = o.evaluated_get(dg); me = ev.to_mesh()
        for v in list(me.vertices)[:: max(1, len(me.vertices) // 400)]: p = world_to_camera_view(s, c, ev.matrix_world @ v.co); U.append(p.x); V.append(p.y)
        ev.to_mesh_clear()
    k = fill / max(max(U) - min(U), max(V) - min(V)); c.data.lens *= k; c.data.shift_x = k * ((max(U) + min(U)) / 2 - .5); c.data.shift_y = (k * ((max(V) + min(V)) / 2 - .5) + dy) / aspect; return c
THUMBS = dict(earbuds=earbuds, monitor=monitor, vacuum=vacuum, purifier=purifier, console=console, chair=chair, bag=bag, parcel=parcel, phone=phone, laptop=laptop, drink=drink, beauty=beauty, washer=washer, fridge=fridge, clothes=clothes, book=book, watch=watch, pills=pills, e_bag=e_bag, e_wallet=e_wallet, e_receipt=e_receipt, e_search=e_search, guide=guide)
def thumb(name, size=640, spp=110, fill=.74): reset(size, spp, exposure=.12); pal(); stand(); catcher(0); THUMBS[name](); frame(fill=fill)
if __name__ == '__main__':
    size, spp = int(sys.argv[1]), int(sys.argv[2])
    for n in sys.argv[3:]:
        try: thumb(n, size, spp); save('t_' + n)
        except Exception as ex: import traceback; print('실패', n, ex); traceback.print_exc()
