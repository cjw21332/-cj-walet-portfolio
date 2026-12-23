# The counter: eight stops, one per project, newest at the right. Moving left goes back in time, like GitHub's own calendar.
# Needs Blender 5. Run from the repo root:
#   blender -b --factory-startup -P scene/counter.py -- still <views> <night|off|day> <outDir> [width height samples]
#   blender -b --factory-startup -P scene/counter.py -- mesh  <outDir>                                   (first: also saves scene/counter.blend for the bakes)
#   blender -b --factory-startup -P scene/counter.py -- bake  <stops> <night|off|day> <outDir> [size samples]
#   blender -b --factory-startup -P scene/counter.py -- env   <outDir>        (sky, haze and floor as one panorama per theme)
# Then: python scene/textures.py <bakeDir>
# views: hero, 1 to 8, city. stops: 0 (open end) to 9 (far end). Lists are comma separated.
import json, math, os, sys, time
T0 = time.time()
import bpy, bmesh
import numpy as np
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import kit
from pack import pack

PITCH, TOP, DEPTH = 2.4, .92, .62
# Blender's bevel and UV tools order their output differently every run, so the finished geometry is saved once and every bake opens it.
BUILT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'counter.blend')
STOPS = ['physiquequest', 'tristone', 'upc', 'choosedae', 'library', 'look', 'kaivegan', 'cafepos']
X = lambda k: -k * PITCH


def art(name): return mat('art_' + name, rough=.85, edge=0, image=os.path.join(ART, name + '.png'))


def shared():
    g = globals()
    g['navy'] = mat('navy', '#3A63E6', '#3155CC', 'mottle', rough=.5, bump=.12, scale=.4)
    g['navy_dark'] = mat('navy_dark', '#1A2F7E', rough=.6)
    g['frame'] = mat('frame', '#3C5DC0', '#3150AC', 'mottle', rough=.42, bump=.08, scale=.4)
    g['brass'] = mat('brass', '#C99A4B', rough=.32, metal=1)
    g['steel'] = mat('steel', '#C9CDD4', rough=.3, metal=1)
    g['iron'] = mat('iron', '#23262E', rough=.45, metal=.6)
    g['black'] = mat('black', '#15171C', rough=.42)
    g['charcoal'] = mat('charcoal', '#2B2E37', rough=.5)
    g['grey'] = mat('grey', '#B9BEC8', rough=.42, metal=.35)
    g['white'] = mat('white', '#EDEDEA', rough=.45)
    g['paper'] = mat('paper', '#F4F1EA', rough=.85, bump=.15, edge=0)
    g['kraft'] = mat('kraft', '#B88B5C', '#A87B4E', 'mottle', rough=.85, bump=.2)
    g['oak'] = mat('oak', '#8A5A32', '#B98450', 'wood', rough=.5, bump=.25)
    g['pale'] = mat('pale', '#C9A373', '#DFC197', 'wood', rough=.55, bump=.2)
    g['walnut'] = mat('walnut', '#43291A', '#6B4429', 'wood', rough=.45, bump=.2)
    g['leaf'] = mat('leaf', '#2F7A34', '#5BA548', 'mottle', rough=.55, bump=.35)
    g['cobalt'] = mat('cobalt', '#2A55E0', rough=.35, coat=.3)
    g['terracotta'] = mat('terracotta', '#B4603C', '#C97650', 'mottle', rough=.8, bump=.2)
    g['bulb'] = mat('bulb', emit='#FFD9A0', power=22)
    g['strip'] = mat('strip', emit='#FFD7A6', power=48)
    g['cord'] = mat('cord', '#0E1330', rough=.7, edge=0)
    g['floor'] = mat('floor', '#101B40', '#0D1738', 'mottle', rough=.38, scale=.12, edge=0)


# ---------- the building ----------
def segment(k, top, nosing, lamp=None, width=PITCH, lx=-.02):
    """One length of counter, wall and window, with its own top and its own lamp."""
    W = width
    with at(X(k)):
        if W < PITCH: box(W, DEPTH + .03, .036, top, (0, DEPTH / 2 - .015, TOP - .036), bevel=0, name='side')
        else:
            box(1.4, DEPTH + .03, .036, top, (0, DEPTH / 2 - .015, TOP - .036), bevel=0, name='top')
            for i in (-1, 1): box((W - 1.4) / 2, DEPTH + .03, .036, top, (i * (W + 1.4) / 4, DEPTH / 2 - .015, TOP - .036), bevel=0, name='side')
        box(W, .022, .044, nosing, (0, -.026, TOP - .042), bevel=.004, name='nosing')
        box(W, .006, .005, strip, (0, .006, TOP - .043), bevel=0, name='strip')
        box(W, .02, TOP - .13, navy, (0, .05, .09), bevel=0, name='front')
        n = round(16 * W / PITCH)
        for i in range(n): box(.006, .006, TOP - .15, navy_dark, (-W / 2 + (i + .5) * W / n, .039, .1), bevel=0, name='groove')
        box(W, .02, .09, navy_dark, (0, .09, 0), bevel=0, name='kick')
        box(W, .03, .16, navy, (0, DEPTH + .015, TOP), bevel=0, name='splash')
        box(W, .17, .035, frame, (0, DEPTH + .055, TOP + .16), bevel=.004, name='sill')
        box(W, .06, .05, frame, (0, DEPTH + .1, TOP + .195), bevel=.004, name='rail')
        for i in range(round(W / 1.2)): box(.04, .06, 1.42, frame, (-W / 2 + i * 1.2, DEPTH + .1, TOP + .2), bevel=.004, name='mullion')
        box(W, .05, .035, frame, (0, DEPTH + .1, 2.0), bevel=.004, name='transom')
        box(W, .07, .05, frame, (0, DEPTH + .1, 2.52), bevel=.004, name='head')
        box(W, 1.15, .004, floor, (0, -.52, -.004), bevel=0, name='floor')
        if lamp:
            box(.05, .05, 2.5 - TOP + .1, frame, (lx, DEPTH + .1, TOP + .1), bevel=.004, name='post')
            box(.03, .52, .03, frame, (lx, DEPTH - .13, 2.54), bevel=.004, name='arm')
            with at(lx, .3): lamp()


def pendant(profile, material, z=1.6, inner=None, power=30, globe=False):
    """Lamp shade from a profile (outer wall, bottom to top), hung on a cord, with a bulb and a light."""
    top = max(p[1] for p in profile)
    lathe(profile, material, (0, 0, z), seg=44, sharp=35, name='shade')
    if not globe: lathe([(max(r - .004, 0), h - .002) for r, h in profile], inner or mat('shade_in', '#F3E3C6', rough=.6, edge=0), (0, 0, z), seg=44, sharp=35, name='shade_in')
    cyl(.012, .05, brass, (0, 0, z + top - .004), seg=16, name='cap'); cyl(.0035, 2.55 - z - top, cord, (0, 0, z + top), seg=6, name='cord')
    if not globe: ball(.028, bulb, (0, 0, z + top * .42), seg=14, name='bulb')
    lamp_light((0, 0, z - .012 if globe else z + top * .42 - .035), power)


# ---------- devices ----------
def terminal(stop, captures, body=None, w=.37, tilt=17, centre=False):
    """Countertop touch till: screen on a weighted foot."""
    body = body or charcoal; h = w * .625 + .024
    slab(.22, .19, .016, .02, body, bevel=.003); box(.07, .03, .1, body, (0, .045, .012), (-14, 0, 0), .006)
    with at(0, .035, .085, rx=-tilt):
        with at(rx=90): slab(w + .02, h, .024, .012, body, (0, h / 2, -.012), bevel=.004)
        screen(w, w * .625, stop, captures, (0, -.0127, h / 2), centre=centre)


def laptop(stop, captures, body=None, tilt=16):
    body = body or grey; w, d = .356, .245
    slab(w, d, .014, .014, body, bevel=.004)
    box(.3, .105, .0012, mat('keywell', '#3A3D46', rough=.7, edge=0), (0, .042, .0136), bevel=0)
    key = mat('key', '#17181D', rough=.6, edge=0)
    for r in range(5):
        for c in range(14 if r < 4 else 1):
            box(.0185 if r < 4 else .1, .017, .003, key, (-.137 + c * .0211 if r < 4 else 0, .084 - r * .0205, .0142), bevel=0, name='key')
    slab(.11, .068, .0008, .005, mat('pad', '#A3A8B3', rough=.35, metal=.35), (0, -.062, .0138), bevel=0)
    with at(0, d / 2 - .004, .012, rx=-tilt):
        with at(rx=90): slab(w, .235, .007, .012, body, (0, .1175, -.0035), bevel=.0025)
        slab_h = .21; box(w - .008, .0012, .226, black, (0, -.0038, .0055), bevel=0)
        screen(slab_h * 1.6, slab_h, stop, captures, (0, -.0048, .1215))


def printer(name):
    """80 mm receipt printer with a fresh receipt curling out."""
    box(.142, .19, .098, charcoal, bevel=.012, seg=3); box(.1, .014, .006, black, (0, .012, .096), bevel=.001)
    box(.018, .003, .005, mat('led', emit='#7CFFB0', power=3), (.045, -.0955, .072), bevel=0)
    L = .235
    def curl(u, v):  # v = 1 is the top of the receipt: rises, then leans back over the printer
        s = v * L; lean = .05 + 1.1 * v * v
        return (0, -(v - .5) * L + .5 * L * 0 + .075 * v ** 2.6, .9 * s - .055 * v ** 3)
    sheet(.079, L, art(name), (0, .012, .098), (0, 0, 0), 1, 16, curl, thick=.0004, name='receipt')


def blade(length, width, material, bend=.3, fold=.25, loc=(0, 0, 0), rot=(0, 0, 0), tip=1.0, n=7):
    """A leaf standing up from its base, curving toward +Y, creased along the middle."""
    def shape(u, v):
        half = math.sin(math.pi * min(1, .12 + v * .88)) ** .75 if tip == 1 else (1 - v ** tip * .97)
        x = (u - .5) * width * half; a = bend * v
        return (x - (u - .5) * width, -(v - .5) * length + length * v * math.sin(a), length * v * math.cos(a) - abs(u - .5) * width * fold * half)
    return sheet(width, length, material, loc, rot, 4, n, shape, name='blade')


def pot_plant(leaves, h, width, material, pot, r=.055, seed=1):
    lathe([(r * .72, 0), (r, r * 1.5), (r * 1.08, r * 1.5), (r * 1.08, r * 1.8), (r * .92, r * 1.8), (r * .9, r * 1.62), (0, r * 1.62)], pot, seg=30)
    q = rnd(seed)
    for i in range(leaves):
        a = i * 137.5; d = r * .55 * math.sqrt(i / leaves)
        blade(h * q.uniform(.65, 1), width, material, q.uniform(.08, .5), .35, (d * math.cos(math.radians(a)), d * math.sin(math.radians(a)), r * 1.55), (0, 0, a - 90), tip=2.2)


# ---------- 1: PhysiqueQuest, a gym bench ----------
def stop_physiquequest(k):
    segment(k, mat('rubber', '#1B1E27', '#5A82F0', 'speckle', rough=.85, bump=.3), steel,
            lambda: pendant([(.085, 0), (.09, .012), (.09, .13), (.06, .15), (.02, .155)], iron))
    with at(X(k), 0, TOP):
        hexm = mat('hexrubber', '#23252C', rough=.62, bump=.15)
        with at(.15, .27, rz=-6):  # phone, a little larger than life so the screen reads
            slab(.1, .075, .014, .016, walnut, bevel=.004); box(.1, .012, .03, walnut, (0, .024, .012), (-14, 0, 0), .003)
            with at(0, .0, .0165, rx=-14):
                with at(rx=90): slab(.1165, .243, .0095, .017, black, (0, .1215, -.0048), bevel=.0028, corner=8)
                screen(.108, .108 * 844 / 390, 'physiquequest', ['physiquequest/04-home.jpg', 'physiquequest/08-meal-review.jpg', 'physiquequest/09-quests.jpg'], (0, -.00515, .1215))
        def dumbbell(x, y, rz, z=0):
            with at(x, y, .044 + z, rz=rz):
                for s in (-1, 1): cyl(.05, .058, hexm, (.052 if s > 0 else -.11, 0, 0), (0, 90, 0), seg=6, bevel=.008, bseg=3)
                cyl(.0145, .13, steel, (-.065, 0, 0), (0, 90, 0), seg=20)
        dumbbell(-.13, .13, 24); dumbbell(-.3, .33, -8)
        with at(.42, .42):  # kettlebell
            lathe([(0, 0), (.05, 0), (.072, .022), (.08, .055), (.074, .09), (.05, .116), (.02, .126), (0, .127)], cobalt, seg=40)
            tube([(.047 * math.cos(math.radians(a)), 0, .108 + .07 * math.sin(math.radians(a)) ** .8 if 0 < a < 180 else .1) for a in range(-10, 191, 10)], .0125, steel, seg=12)
        with at(.33, .14, rz=14):  # rice, egg and greens
            lathe([(0, .006), (.04, .004), (.045, 0), (.05, .003), (.078, .03), (.09, .05), (.0875, .0515), (.073, .032), (.045, .012), (0, .011)], mat('enamel', '#EEF1F6', rough=.25, coat=.6), seg=48)
            lathe([(.0905, .0485), (.0915, .051), (.0885, .053), (.087, .051)], cobalt, seg=48)
            ball(.05, mat('rice', '#F3EFE4', rough=.7, bump=.9, scale=2.4, sub=.2), (-.018, .008, .025), (1, .95, .7), seg=30, rough=.1)
            ball(.034, mat('eggwhite', '#F7F4EC', rough=.35, coat=.3, sub=.2), (.022, -.018, .05), (1.15, 1, .16), seg=24, rough=.22, seed=3)
            ball(.0135, mat('yolk', '#F0A51E', rough=.2, coat=.7, sub=.2), (.024, -.018, .054), (1, 1, .62), seg=18)
            for i in range(6): ball(.02, leaf, (-.02 + i * .016, .05 - abs(i - 2) * .004, .042), (1, .5, .6), (30, i * 25, i * 40), seg=12, rough=.5, seed=i)
        with at(-.44, .2, rz=-10):  # towel
            tw = mat('towel', '#DDE4F2', kind='cloth', rough=.95, bump=.8, scale=.5)
            for i in range(3): box(.2 - i * .004, .15, .026, tw, (0, 0, i * .0255), (0, 0, i * 1.5), .011, 3)
            box(.202, .02, .078, mat('towel_band', '#3A63FF', kind='cloth', rough=.95, bump=.6, scale=.5), (0, .03, .0), bevel=.01)
        with at(-.66, .4):  # shaker
            lathe([(0, 0), (.036, 0), (.038, .004), (.045, .15), (.045, .152)], mat('shaker', '#4C78F0', rough=.25, coat=.4, sub=.25), seg=36)
            lathe([(.047, .148), (.047, .182), (.04, .19), (.015, .192), (.015, .21), (0, .211)], black, seg=36)


# ---------- 2: Tri-Stone, a site office ----------
def stop_tristone(k):
    orange = mat('site_orange', '#F0561D', rough=.35, coat=.3)
    segment(k, mat('plywood', '#D3AC74', '#C08E52', 'ply', rough=.7, bump=.35), pale,
            lambda: pendant([(.14, 0), (.142, .01), (.1, .075), (.045, .11), (.02, .125)], orange))
    with at(X(k), 0, TOP):
        with at(.17, .27, rz=-7): laptop('tristone', ['tristone/02-dashboard.jpg', 'tristone/04-project-detail.jpg', 'tristone/08-payroll.jpg'])
        with at(-.24, .17, rz=11): sheet(.46, .314, art('blueprint'), (0, 0, .0015), nx=26, ny=3, shape=lambda u, v: (-.02 * max(0, u - .86) / .14, 0, .05 * max(0, (u - .84) / .16) ** 2 + .035 * max(0, (.1 - u) / .1) ** 2), thick=.0005)
        with at(-.36, .43):  # hard hat
            shell = mat('hat', '#F3F1EA', rough=.28, coat=.5)
            lathe([(.118, .012), (.117, .04), (.106, .082), (.084, .115), (.05, .138), (0, .147)], shell, seg=44, wobble=lambda a, z: 1 + .1 * abs(math.sin(a)) ** 2)
            lathe([(.114, .014), (.126, .008), (.133, .006), (.133, .011), (.116, .019)], shell, seg=44, wobble=lambda a, z: 1 + .1 * abs(math.sin(a)) ** 2 + (.24 * max(0, -math.sin(a)) ** 3 if z < .013 else .1 * max(0, -math.sin(a)) ** 3))
            for x in (-.03, 0, .03): tube([(x, -.122 * math.cos(math.radians(a)), .02 + .13 * math.sin(math.radians(a))) for a in range(18, 163, 12)], .0055, shell, seg=8)
        chb = mat('concrete', '#9AA0AA', '#7E8591', 'mottle', rough=.95, bump=.8, scale=1.6)
        for z, rz in ((0, 4), (.152, -3)):  # hollow blocks
            with at(.62, .42, z, rz=rz):
                for y in (-.055, .055): box(.31, .024, .15, chb, (0, y, 0), bevel=.002)
                for x in (-.142, -.047, .047, .142): box(.026, .088, .15, chb, (x, 0, 0), bevel=.001)
        roll = mat('plan_roll', '#E9EDF5', rough=.85, edge=0); blue = mat('plan_blue', '#2A57BE', rough=.85, edge=0)
        for i, (y, z) in enumerate(((.52, .024), (.565, .022), (.54, .062))):
            cyl(.022, .5, blue if i == 1 else roll, (-.98, y, z), (0, 90, 4), seg=20); cyl(.0165, .502, navy_dark, (-.981, y, z), (0, 90, 4), seg=16)
        with at(.43, .13, rz=-20):  # tape measure
            slab(.072, .066, .036, .02, mat('tape_yellow', '#F2B61B', rough=.35, coat=.3), rot=(90, 0, 0), loc=(0, .018, .033), bevel=.006, seg=3)
            cyl(.02, .038, black, (0, .019, .035), (90, 0, 0), seg=28, bevel=.002); box(.12, .019, .0008, mat('tape_blade', '#F7D66A', rough=.4), (-.09, 0, .002), bevel=0); box(.003, .021, .01, steel, (-.15, 0, 0), bevel=0)
        with at(-.02, .055, rz=3): cyl(.0042, .17, mat('pencil', '#E7A326', rough=.5), (-.08, 0, .0042), (0, 90, 0), seg=6); cyl(.0042, .02, pale, (.09, 0, .0042), (0, 90, 0), r2=.0008, seg=6)


# ---------- 3: UPC Deparo, a registration table ----------
def stop_upc(k):
    linen = mat('linen', '#E9E7E0', kind='cloth', rough=.95, bump=.5, scale=.7)
    segment(k, linen, linen, lambda: pendant([(.012, 0), (.07, .012), (.1, .055), (.105, .09), (.092, .13), (.06, .16), (.022, .17)], mat('opal', emit='#FFDDAE', power=3.2), power=30, globe=True))
    sheet(PITCH, .3, linen, (X(k), -.043, TOP - .15), (90, 0, 0), 150, 4, lambda u, v: (0, 0, -.004 + (1 - v) * .013 * math.sin(u * 2 * math.pi * 15 + math.sin(u * 23) * .8)), name='drape')
    with at(X(k), 0, TOP):
        with at(.16, .28, rz=-6):  # portrait tablet on a wooden stand
            slab(.2, .12, .02, .012, oak, bevel=.004); box(.03, .012, .17, oak, (0, .052, .012), (-20, 0, 0), .003)
            with at(0, -.004, .019, rx=-18):
                with at(rx=90): slab(.206, .27, .008, .013, grey, (0, .135, -.004), bevel=.0025)
                box(.198, .001, .262, black, (0, -.0046, .004), bevel=0)
                screen(.186, .248, 'upc', ['upc/01-form.jpg', 'upc/02-form-filled.jpg'], (0, -.0056, .135), centre=True)
        q = rnd(8)
        with at(-.12, .17, rz=12):
            for i in range(9): sheet(.14, .09, paper if i < 8 else art('card'), (q.uniform(-.003, .003), q.uniform(-.003, .003), .001 + i * .0011), (0, 0, q.uniform(-2.5, 2.5)), thick=.0006)
        with at(-.02, .06, rz=-14): cyl(.0045, .13, cobalt, (-.065, 0, .0045), (0, 90, 0), seg=14); cyl(.0046, .012, brass, (.03, 0, .0045), (0, 90, 0), seg=14); cyl(.0045, .012, steel, (.065, 0, .0045), (0, 90, 0), r2=.001, seg=14)
        with at(-.42, .4):  # sampaguita in a blue vase
            lathe([(0, 0), (.03, 0), (.046, .03), (.05, .06), (.04, .1), (.022, .128), (.021, .14), (.03, .152), (.026, .152), (.017, .14), (0, .138)], mat('vase', '#2C56D8', '#1D3FA8', 'mottle', rough=.18, coat=.8), seg=40)
            petal = mat('petal', '#FBFAF4', rough=.6, sub=.25)
            for i in range(17):
                a, d = i * 2.4, .02 + .075 * math.sqrt(i / 17); z = .27 - d * .75 + q.uniform(-.012, .012); x, y = d * math.cos(a), d * math.sin(a) * .8
                tube([(0, 0, .13), (x * .45, y * .45, .2), (x, y, z)], .0014, leaf, seg=5)
                for j in range(5): ball(.0105, petal, (x + .0088 * math.cos(j * 1.257 + i), y + .0088 * math.sin(j * 1.257 + i), z + .003), (1, .62, .42), (0, -24, math.degrees(j * 1.257 + i)), seg=8)
                ball(.005, petal, (x, y, z + .006), seg=8)
            for i in range(12): blade(.075, .034, leaf, q.uniform(.7, 1.4), .3, (0, 0, .15), (q.uniform(-20, 5), 0, i * 30 + q.uniform(-9, 9)))
        with at(.47, .34, rz=-15):  # card box with a slot
            box(.17, .12, .12, oak, bevel=.004); box(.18, .13, .012, walnut, (0, 0, .12), bevel=.003); box(.11, .008, .002, black, (0, 0, .1315), bevel=0)
            sheet(.105, .07, art('card'), (.0, .003, .152), (78, 0, 3), thick=.0006)
        with at(.4, .12, rz=10):  # book with a ribbon
            box(.12, .165, .004, mat('bookblue', '#1B2D63', rough=.6, bump=.2), bevel=.001); box(.114, .158, .024, mat('gilt', '#D8B25A', rough=.35, metal=.7), (.002, 0, .004), bevel=.001); box(.12, .165, .004, mat('bookblue'), (0, 0, .028), bevel=.001); box(.006, .165, .032, mat('bookblue'), (-.058, 0, 0), bevel=.002)
            box(.006, .2, .001, mat('ribbon', '#C23B3B', rough=.6), (.02, -.02, .0165), bevel=0)


# ---------- 4: Choosedae, a soft-serve counter ----------
def stop_choosedae(k):
    mint = mat('mint', '#8ED0BE', rough=.4, coat=.2); pink = mat('pink', '#F0A3B5', rough=.32, coat=.4)
    segment(k, mat('terrazzo', '#F1ECE2', '#E58A9C', 'terrazzo', rough=.25, coat=.4), mint,
            lambda: pendant([(.145, 0), (.148, .012), (.135, .06), (.1, .1), (.05, .122), (.02, .13)], pink))
    with at(X(k), 0, TOP):
        with at(.18, .33, rz=-7): terminal('choosedae', ['choosedae/03-build-a-sundae.jpg', 'choosedae/01-home.jpg', 'choosedae/02-menu.jpg'], white, centre=True)
        ube = mat('ube', '#8E6CC9', rough=.42, sub=.25, coat=.2); vanilla = mat('vanilla', '#F6EBD2', rough=.42, sub=.25, coat=.2); waffle = mat('waffle', '#C98C46', '#DDA963', 'mottle', rough=.7, bump=.6, scale=3)
        def swirl(material, r=.036, h=.09, turns=3.3):
            n = 84; tube([((r * (1 - i / n) ** .85) * math.cos(i / n * turns * 6.283), (r * (1 - i / n) ** .85) * math.sin(i / n * turns * 6.283), h * (i / n) ** 1.05) for i in range(n + 1)], [(.0205 * (1 - i / n) ** .7 + .002) * min(1, .1 + i / 9) for i in range(n + 1)], material, seg=12)
            lathe([(r + .006, 0), (r + .004, .012), (0, .03)], material, seg=24)
        def cup(x, y, material, s=1.0, seed=1):
            with at(x, y, 0, s=s):
                lathe([(0, 0), (.032, 0), (.034, .003), (.046, .082), (.0485, .084), (.0475, .087), (.044, .085), (.042, .07), (0, .068)], white, seg=44); lathe([(.0372, .024), (.0432, .062)], mint, seg=44)
                with at(0, 0, .078): swirl(material)
                q = rnd(seed); cols = [mat('sp%d' % i, c, rough=.4) for i, c in enumerate(('#F0566B', '#3A63FF', '#F5B83D', '#58B368', '#FFFFFF'))]
                for i in range(46):
                    t, a = q.random() * .8, q.uniform(0, 6.28); r = (.036 * (1 - t) ** .85 + .02 * (1 - t) ** .7) * .97
                    cyl(.0013, .008, cols[i % 5], (r * math.cos(a), r * math.sin(a), .08 + .088 * t), (q.uniform(40, 130), 0, q.uniform(0, 360)), seg=6)
                box(.012, .0015, .1, waffle, (.024, .012, .09), (0, 16, 30), 0)
        cup(-.12, .15, ube, 1.12, 2); cup(-.28, .26, vanilla, 1.0, 5)
        for i, (c1, c2) in enumerate((('#7A4A2B', '#4A2A17'), ('#F0566B', '#F5B83D'), ('#E9DCC0', '#D8C49A'))):  # topping jars
            with at(-.56 + i * .118, .47 - i * .012):
                lathe([(0, 0), (.044, 0), (.048, .006), (.048, .088), (.044, .096)], mat('topping%d' % i, c1, c2, 'speckle', rough=.2, coat=.9, scale=.55), seg=36); cyl(.049, .02, steel, (0, 0, .094), seg=36, bevel=.003)
        with at(.5, .4):  # cones in a holder
            box(.22, .11, .012, white, (0, 0, .075), bevel=.004)
            for x in (-.1, .1): box(.012, .1, .076, white, (x, 0, 0), bevel=.003)
            for i, m in enumerate((vanilla, pink)):
                with at(-.045 + i * .09, 0, .012): lathe([(.004, 0), (.03, .105), (.034, .112), (.033, .124), (.027, .124), (.022, .1), (0, .098)], waffle, seg=30); 
                with at(-.045 + i * .09, 0, .128, s=.8): swirl(m)
        with at(.42, .12, rz=12): box(.1, .1, .03, white, bevel=.004); [sheet(.094, .094, paper, (0, 0, .031 + i * .0014), (0, 0, i * 1.5 - 4), thick=.0005) for i in range(7)]


# ---------- 5: QCU Library, the lending desk ----------
def stop_library(k):
    segment(k, walnut, brass, lambda: pendant([(.17, 0), (.172, .012), (.15, .055), (.1, .085), (.04, .1), (.018, .11)], mat('lamp_green', '#17603F', rough=.2, coat=.8)))
    cols = ['#2C4FB8', '#A63A2E', '#E0A83C', '#1D2E66', '#4C7D5B', '#D9D2C0', '#6C3F7A', '#C96A3A', '#7FA3E8']
    def book(w, d, h, color, z=0, x=0, y=0, rz=0):
        c = mat('cloth_' + color[1:], color, rough=.7, bump=.35, scale=2)
        with at(x, y, z, rz=rz):
            box(w, d, .0035, c, bevel=.0008); box(w, d, .0035, c, (0, 0, h - .0035), bevel=.0008); box(w, .005, h, c, (0, -d / 2 + .0015, 0), bevel=.002)
            box(w - .008, d - .01, h - .007, paper, (0, .003, .0035), bevel=0); box(w * .5, .0006, h * .28, mat('foil', '#E3C98A', rough=.4, metal=.6), (0, -d / 2 - .0012, h * .36), bevel=0); box(.004, .0006, h * .9, mat('foil'), (-w * .4, -d / 2 - .0012, h * .05), bevel=0)
    with at(X(k), 0, TOP):
        with at(.2, .4, rz=-6):  # monitor
            slab(.24, .19, .012, .02, charcoal, bevel=.003); box(.055, .02, .2, charcoal, (0, .03, .01), bevel=.005)
            with at(0, .012, .105, rx=-4):
                with at(rx=90): slab(.53, .342, .022, .009, charcoal, (0, .171, -.018), bevel=.003)
                screen(.514, .3213, 'library', ['library/03-catalog.jpg', 'library/07-admin-overview.jpg', 'library/06-study-rooms.jpg'], (0, -.0044, .173))
        with at(.2, .13, rz=-5):  # keyboard
            slab(.33, .115, .01, .008, white, bevel=.003); kk = mat('key_light', '#DDE0E6', rough=.6, edge=0)
            for r in range(5):
                for c in range(15 if r < 4 else 1): box(.0185 if r < 4 else .11, .0175, .004, kk, (-.1475 + c * .0211 if r < 4 else 0, .042 - r * .021, .0098), bevel=0, name='key')
        q = rnd(3); z = 0
        for i, (w, d, h) in enumerate(((.24, .17, .034), (.23, .165, .026), (.22, .155, .04), (.205, .15, .022), (.2, .14, .03))): book(w, d, h, cols[i], z, -.34 + q.uniform(-.008, .008), .36 + q.uniform(-.006, .006), q.uniform(-7, 7)); z += h
        z = 0
        for i, (w, d, h) in enumerate(((.21, .15, .03), (.2, .145, .036), (.19, .14, .024))): book(w, d, h, cols[5 + i], z, -.63 + q.uniform(-.01, .01), .42, q.uniform(-6, 6)); z += h
        with at(-.16, .13, rz=9):  # open book
            cv = mat('cover_open', '#233C8C', rough=.7, bump=.3)
            box(.31, .205, .003, cv, bevel=.001)
            for s in (-1, 1): sheet(.148, .195, art('page'), (s * .0755, 0, .004), nx=12, ny=1, shape=lambda u, v, s=s: (0, 0, .017 * math.sin(math.pi * min(1, (u if s > 0 else 1 - u) * .86 + .14)) ** .8), thick=.0005); box(.146, .192, .006, paper, (s * .0755, 0, .003), bevel=0)
        with at(.56, .15, rz=-18):  # date stamp and pad
            box(.09, .06, .012, black, bevel=.003); box(.076, .046, .002, mat('ink', '#1B2F86', rough=.9), (0, 0, .0115), bevel=0)
            with at(-.02, .075): box(.05, .03, .016, steel, bevel=.003); cyl(.0085, .05, walnut, (0, 0, .015), seg=18); ball(.016, walnut, (0, 0, .073), (1, 1, 1.1), seg=20)


# ---------- 6: LOOK, a campus desk ----------
def stop_look(k):
    segment(k, pale, oak, lambda: pendant([(.12, 0), (.122, .012), (.118, .05), (.07, .115), (.03, .135), (.018, .145)], mat('enamel_white', '#E8E6DF', rough=.3, coat=.5)))
    with at(X(k), 0, TOP):
        with at(.17, .29, rz=-7): laptop('look', ['look/02-jobs.jpg', 'look/03-job-details.jpg', 'look/06-events.jpg'], mat('graphite', '#474C58', rough=.42, metal=.35))
        folder = mat('folder', '#2F5AE6', rough=.7, bump=.15)
        with at(-.2, .19, rz=10):
            box(.235, .315, .0022, folder, bevel=.001); box(.06, .012, .0022, folder, (-.07, .163, 0), bevel=.001)
            for i in range(3): sheet(.21, .297, paper if i < 2 else art('resume'), (.004 * i, -.006, .0032 + i * .0011), (0, 0, (-2, 1, -4)[i]), thick=.0005)
            cyl(.0045, .14, black, (.02, -.13, .011), (0, 90, 24), seg=14); cyl(.0046, .012, brass, (.075, -.1055, .011), (0, 90, 24), seg=14)
        with at(.43, .12, rz=-24):  # ID on a lanyard
            sheet(.054, .0825, art('idcard'), (0, 0, .003), thick=.0012); box(.012, .01, .003, steel, (0, .044, .002), bevel=.001)
            tube([(0, .047, .003), (-.012, .08, .003), (-.05, .125, .003), (-.03, .19, .004), (.04, .2, .003), (.07, .15, .003), (.03, .1, .004), (.004, .05, .004)], .0032, cobalt, seg=8)
        with at(.47, .44):  # iced coffee
            lathe([(0, 0), (.03, 0), (.0315, .003), (.038, .075)], mat('coffee', '#6B4024', rough=.15, coat=.9), seg=36); lathe([(.038, .075), (.0415, .112), (.0425, .113)], mat('milk', '#D9B48C', rough=.15, coat=.9), seg=36)
            lathe([(.0435, .112), (.0435, .117), (.039, .121), (.03, .14), (.012, .148), (0, .149)], mat('lid', '#DDE6F4', rough=.2, coat=.6), seg=36); tube([(.004, 0, .12), (.012, .004, .2), (.014, .005, .215)], .0035, cobalt, seg=10)
        with at(-.52, .43): pot_plant(16, .075, .03, mat('succulent', '#5F9E7C', '#7FBF96', 'mottle', rough=.6), terracotta, .046, 6)
        with at(-.4, .1, rz=-12):
            for i in range(10): box(.07, .07, .0012, mat('note', '#F7D65A', rough=.9, edge=0), (0, 0, i * .0012), (0, 0, i * .4), 0)


# ---------- 7: Kai-Vegan, a food stall ----------
def stop_kaivegan(k):
    segment(k, mat('tile_white', '#E9ECEF', '#8D97A8', 'tile', rough=.22, bump=.5, coat=.3), oak,
            lambda: pendant([(.155, 0), (.157, .012), (.15, .03), (.09, .1), (.035, .135), (.018, .15)], mat('enamel_green', '#1F6B4A', rough=.28, coat=.5)))
    with at(X(k), 0, TOP):
        with at(.16, .33, rz=-7): terminal('kaivegan', ['kaivegan/register.jpg', 'kaivegan/orders.jpg', 'kaivegan/receipt.jpg'])
        with at(.47, .36, rz=-16): printer('receipt')
        with at(-.42, .37, rz=9):  # crate of vegetables
            crate = mat('crate', '#A9793F', '#C99A5E', 'wood', rough=.7, bump=.4)
            for z in (0, .052, .104):
                for y in (-.125, .125): box(.36, .01, .04, crate, (0, y, z), bevel=.002)
                for x in (-.175, .175): box(.01, .24, .04, crate, (x, 0, z), bevel=.002)
            for x in (-.165, .165):
                for y in (-.115, .115): box(.018, .018, .15, crate, (x, y, 0), bevel=.002)
            box(.34, .23, .008, crate, bevel=0)
            r = rnd(4); tom = mat('tomato', '#C5271B', rough=.22, coat=.6, sub=.1); egg = mat('aubergine', '#33163F', rough=.18, coat=.8); stem = mat('pechay', '#E4EBD6', rough=.45, sub=.15)
            for i in range(9):
                x, y, z = -.115 + (i % 3) * .062 + r.uniform(-.006, .006), -.07 + (i // 3) * .062, .118 + r.uniform(0, .016)
                ball(.034, tom, (x, y, z), (1, 1, .84), (r.uniform(-20, 20), r.uniform(-20, 20), 0), seg=20); lathe([(0, .004), (.012, .002), (.002, .008), (.0015, .014)], leaf, (x, y, z + .026), seg=5, name='calyx')
            for i in range(3):
                with at(.095 + i * .004, -.07 + i * .062, .13, ry=90 + r.uniform(-6, 6), rz=r.uniform(-12, 12)):
                    lathe([(0, -.075), (.022, -.066), (.031, -.03), (.03, .01), (.021, .05), (.012, .07), (0, .074)], egg, seg=24); lathe([(.013, .062), (.017, .068), (.006, .082), (.005, .1), (0, .101)], leaf, seg=10)
            for i in range(16):  # pechay standing at the back
                x = -.14 + i * .0185; b = r.uniform(-.25, .25); h = r.uniform(.085, .13)
                a, c, d = r.uniform(-12, 12), r.uniform(-20, 20), r.uniform(-60, 60); blade(.125, .04, stem, b * .4, .5, (x, .088, .09), (a, c, d), tip=3); blade(h, .086, leaf, b + r.uniform(.2, .9), .5, (x, .092, .16), (a, c * 1.3, d))
        with at(-.15, .115):  # pizza on a peel
            slab(.29, .29, .012, .144, oak, bevel=.003, corner=12)
            crust = mat('crust', '#C98A45', '#E3B06C', 'mottle', rough=.75, bump=.5, scale=2.2)
            lathe([(0, 0), (.118, 0), (.13, .008), (.131, .017), (.122, .024), (.112, .017), (.108, .0145), (0, .0145)], crust, (0, 0, .012), seg=52, wobble=lambda a, z: 1 + .016 * math.sin(a * 7 + 1) + .01 * math.sin(a * 13))
            cyl(.11, .0035, mat('sauce', '#B8371C', '#D9691F', 'mottle', rough=.35, bump=.5, scale=3), (0, 0, .0255), seg=44)
            r = rnd(11); cream = mat('cashew', '#F1E6CC', rough=.45, sub=.1); basil = mat('basil', '#2C6E2E', rough=.4, coat=.2)
            for i in range(13): a, d = i * 2.4, .1 * math.sqrt((i + .5) / 13); ball(.014, cream, (d * math.cos(a), d * math.sin(a), .029), (1.1, 1, .28), seg=12, rough=.25, seed=i)
            for i in range(7): a, d = i * 2.4 + 1.1, .092 * math.sqrt((i + .6) / 7); cyl(.017, .004, tom, (d * math.cos(a), d * math.sin(a), .0285), (r.uniform(-8, 8), r.uniform(-8, 8), 0), seg=18, bevel=.001)
            for i in range(6): a, d = i * 2.4 + 2.3, .08 * math.sqrt((i + .9) / 6); ball(.016, basil, (d * math.cos(a), d * math.sin(a), .034), (1.25, .62, .12), (r.uniform(-14, 14), r.uniform(-14, 14), r.uniform(0, 360)), seg=10)
        with at(.76, .38, rz=14):
            for i in range(2): box(.17, .17, .055, kraft, (.004 * i, .003 * i, .056 * i), (0, 0, 5 * i), .003)
            box(.03, .171, .0565, mat('tape', '#1F6B4A', rough=.5), (.004, .003, .0565), (0, 0, 5), 0)


# ---------- 8: Cafe POS, a café till ----------
def stop_cafepos(k):
    copper = mat('copper', '#C4703F', rough=.28, metal=1); crema = mat('crema', '#B5793F', '#8A4F24', 'mottle', rough=.3, coat=.5, scale=2); china = mat('china', '#F2F0EA', rough=.18, coat=.7)
    segment(k, mat('marble', '#ECEBE8', '#8A90A0', 'marble', rough=.16, coat=.5), brass, lambda: pendant([(.13, 0), (.132, .01), (.126, .05), (.1, .1), (.055, .135), (.02, .148)], copper))
    with at(X(k), 0, TOP):
        with at(.17, .33, rz=-7): terminal('cafepos', ['cafepos/02-register-order.jpg', 'cafepos/04-payment.jpg', 'cafepos/05-receipt.jpg'], mat('till_brown', '#3B2A22', rough=.45))
        with at(.48, .37, rz=-15): printer('receipt2')
        def coffee(x, y, rz=0):
            with at(x, y, 0, rz=rz):
                lathe([(0, .004), (.03, .003), (.034, 0), (.04, .002), (.068, .012), (.07, .0145), (.066, .015), (.04, .007), (0, .0065)], china, seg=48)
                lathe([(0, .007), (.021, .007), (.024, .01), (.036, .035), (.041, .06), (.0395, .061), (.034, .037), (.03, .03)], china, seg=44); cyl(.0372, .001, crema, (0, 0, .051), seg=36); ball(.017, mat('foam', '#F5E8D2', rough=.5, sub=.2), (.002, 0, .052), (1, .82, .06), seg=16)
                tube([(.034 + .024 * math.sin(math.radians(a)), 0, .038 - .017 * math.cos(math.radians(a))) for a in range(0, 181, 15)], .0042, china, seg=10)
                tube([(-.02, -.055, .0165), (.03, -.053, .0162), (.05, -.05, .017)], [.0016, .0018, .0016], steel, seg=8); ball(.009, steel, (-.03, -.055, .017), (1.5, 1, .25), seg=12)
        coffee(-.1, .13, -30); coffee(-.27, .2, 20)
        with at(-.44, .4, rz=8):  # pandesal in a basket
            cane = mat('cane', '#B07A3E', '#D2A05E', 'mottle', rough=.8, bump=.6, scale=2)
            for i in range(5): tube([((.145 + i * .004) * math.cos(t / 24 * 6.283), (.1 + i * .003) * math.sin(t / 24 * 6.283), .012 + i * .0125) for t in range(24)], .0075, cane, seg=7, closed=True)
            slab(.27, .185, .008, .09, cane, bevel=.002); r = rnd(6); bun = mat('bun', '#C27C35', '#E2A95C', 'mottle', rough=.6, bump=.25, scale=.9)
            for i in range(13): ball(.038, bun, (-.09 + (i % 5) * .046 + r.uniform(-.006, .006), -.045 + (i // 5) * .046, .058 + (i // 5 % 2) * .012 + r.uniform(0, .014)), (1.18, .86, .68), (r.uniform(-15, 15), r.uniform(-15, 15), r.uniform(0, 180)), seg=20, rough=.05, seed=i)
        with at(.38, .11, rz=-12):  # cheesecake
            lathe([(0, .003), (.05, .002), (.053, 0), (.078, .009), (.08, .012), (.076, .0125), (.05, .006), (0, .006)], china, seg=48)
            wedge = [(-.055, 0), (.05, -.03), (.056, 0), (.05, .03)]
            prism(wedge, .008, mat('biscuit', '#8A5428', '#A86B38', 'mottle', rough=.9, bump=.6, scale=3), (0, 0, .007), (0, 0, 200), .001); prism(wedge, .036, mat('cheese', '#F4DE9E', rough=.5, sub=.2), (0, 0, .0145), (0, 0, 200), .002); prism(wedge, .005, mat('bake_top', '#C9822F', '#E0A048', 'mottle', rough=.4, coat=.2), (0, 0, .05), (0, 0, 200), .0015)
        with at(.74, .42):
            for i in range(5): lathe([(.031, 0), (.041, .096), (.0428, .098), (.041, .1)], white if i % 2 else kraft, (0, 0, i * .013), seg=30)


# ---------- the two ends ----------
def end_open(k):
    segment(k, walnut, brass, lambda: pendant([(.16, 0), (.162, .012), (.15, .06), (.09, .11), (.035, .135), (.018, .15)], cobalt), lx=-1.4)
    with at(X(k), 0, TOP):
        with at(-1.47, .3, rz=36):  # the shop sign, turned toward the opening view
            board = mat('sign_edge', '#EDEFF4', rough=.4, coat=.3)
            box(.12, .16, .02, walnut, (0, .02, 0), bevel=.004)
            with at(0, .02, .016, rx=-9):
                with at(rx=90): slab(.45, .285, .012, .016, board, (0, .1425, -.006), bevel=.003)
                sheet(.438, .27375, art('open'), (0, -.0068, .1425), (90, 0, 0))
        with at(-1.08, .14):  # desk bell
            cyl(.05, .012, black, seg=36, bevel=.003); lathe([(.046, .012), (.045, .025), (.035, .045), (.015, .054), (0, .055)], brass, seg=40); cyl(.0055, .012, steel, (0, 0, .054), seg=14, bevel=.001)


def end_far(k):
    segment(k, walnut, brass, width=1.2)
    with at(X(k) + .1, .34, TOP): pot_plant(15, .42, .05, mat('snake', '#3E7D4C', '#8FBF6A', 'mottle', rough=.5, bump=.2), mat('pot_blue', '#2C56D8', rough=.3, coat=.5), .085, 4)


def build(only=None):
    shared()
    makers = [lambda: end_open(-1)] + [lambda k=k, f=f: f(k) for k, f in enumerate((stop_physiquequest, stop_tristone, stop_upc, stop_choosedae, stop_library, stop_look, stop_kaivegan, stop_cafepos))] + [lambda: end_far(7.75)]
    for i, make in enumerate(makers):
        if only is None or i in only:
            with group('stop%d' % i): make()


# ---------- the city: GitHub contributions, one tower per day, oldest at the left ----------
def city(theme):
    from datetime import date
    data = json.load(open(os.path.join(ROOT, 'src', 'data', 'contributions.json'), encoding='utf8'))
    days = sorted((d for y in data['byYear'].values() for d in y['days'] if '2024-11-05' <= d[0] <= data['generatedAt'][:10]))
    last = date.fromisoformat(days[-1][0]); r = rnd(2); lit = theme != 'day'
    m = bpy.data.materials.new('tower'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear()
    o = N.new('ShaderNodeOutputMaterial'); p = N.new('ShaderNodeBsdfPrincipled'); L.new(p.outputs[0], o.inputs[0])
    p.inputs['Base Color'].default_value = lin('#2A3F82' if lit else '#B9CBEA'); p.inputs['Roughness'].default_value = .8
    if lit:
        g = N.new('ShaderNodeNewGeometry'); b = N.new('ShaderNodeTexBrick'); b.offset = 0
        mp = N.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (math.radians(90), 0, 0); L.new(g.outputs['Position'], mp.inputs[0]); L.new(mp.outputs[0], b.inputs['Vector'])
        b.inputs['Scale'].default_value = 1; b.inputs['Brick Width'].default_value = .05; b.inputs['Row Height'].default_value = .07; b.inputs['Mortar Size'].default_value = .016
        b.inputs['Color1'].default_value = lin('#FFC883'); b.inputs['Color2'].default_value = lin('#101A42'); b.inputs['Mortar'].default_value = (0, 0, 0, 1); b.inputs['Bias'].default_value = .2
        L.new(b.outputs[0], p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value = .9
    roof = mat('roof', '#22347A' if lit else '#A7BBE0', rough=.9, edge=0)
    with group('city'):
        for iso, count, _ in days:
            dt = date.fromisoformat(iso); row = dt.isoweekday() % 7; back = ((last - dt).days + (6 - last.isoweekday() % 7)) // 7
            h = .1 + .16 * r.random() ** 2 if not count else .5 + .52 * math.sqrt(count) + .05 * r.random()
            box(.19 if count else .22, .36, h, m if count else roof, (4.4 - back * .25, 13 + (6 - row) * .56, -.4), bevel=0, name='tower')
    gm = bpy.data.materials.new('ground'); gm.use_nodes = True; N, L = gm.node_tree.nodes, gm.node_tree.links; N.clear()
    g = N.new('ShaderNodeNewGeometry'); ln = N.new('ShaderNodeVectorMath'); ln.operation = 'LENGTH'; L.new(g.outputs['Position'], ln.inputs[0])
    mr = N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = 11; mr.inputs['From Max'].default_value = 60; mr.interpolation_type = 'SMOOTHSTEP'; L.new(ln.outputs['Value'], mr.inputs[0])
    cr = N.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = lin('#0B1536' if lit else '#A9BFE6'); cr.color_ramp.elements[1].color = lin('#F39A6E' if lit else '#FFE3BF'); L.new(mr.outputs[0], cr.inputs[0])
    e = N.new('ShaderNodeEmission'); e.inputs[1].default_value = 1.25 if lit else 1.7; L.new(cr.outputs[0], e.inputs[0]); mid = cr.color_ramp.elements.new(.45); mid.color = lin('#3F4796' if lit else '#C3D8FA'); o = N.new('ShaderNodeOutputMaterial'); L.new(e.outputs[0], o.inputs[0])
    with group('ground'):
        box(900, 450, .1, gm, (0, 226, -.5), bevel=0)
        box(500, 220, .1, floor, (0, -109.05, -.105), bevel=0)


# ---------- light ----------
def light(theme):
    s = bpy.context.scene; w = bpy.data.worlds.new('sky'); s.world = w; w.use_nodes = True; N, L = w.node_tree.nodes, w.node_tree.links; N.clear()
    tc = N.new('ShaderNodeTexCoord'); sep = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Generated'], sep.inputs[0])
    def ramp(src, stops):
        r = N.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position, e[0].color = stops[0]; e[1].position, e[1].color = stops[-1]
        for q in stops[1:-1]: n = e.new(q[0]); n.color = q[1]
        L.new(src, r.inputs[0]); return r.outputs[0]
    if theme == 'day':
        sky = ramp(sep.outputs[2], [(0, lin('#FFE3BF')), (.03, lin('#E4ECFF')), (.12, lin('#A9CBFF')), (.4, lin('#5C97FA')), (1, lin('#2F6BE6'))]); room = lin('#CFDDFA'); k_sky, k_room = 1.7, 1.0
    else:
        sky = ramp(sep.outputs[2], [(0, lin('#F39A6E')), (.012, lin('#C9739A')), (.034, lin('#6468D2')), (.085, lin('#3159D2')), (.36, lin('#1D3EA6')), (1, lin('#0B1D5E'))]); room = lin('#1A2C6B'); k_sky, k_room = 1.25, .6
    side = N.new('ShaderNodeMapRange'); side.inputs['From Min'].default_value = -.35; side.inputs['From Max'].default_value = .02; L.new(sep.outputs[1], side.inputs[0])
    a, b = N.new('ShaderNodeBackground'), N.new('ShaderNodeBackground'); L.new(sky, a.inputs[0]); a.inputs[1].default_value = k_sky; b.inputs[0].default_value = room; b.inputs[1].default_value = k_room
    mx = N.new('ShaderNodeMixShader'); L.new(side.outputs[0], mx.inputs[0]); L.new(b.outputs[0], mx.inputs[1]); L.new(a.outputs[0], mx.inputs[2])
    o = N.new('ShaderNodeOutputWorld'); L.new(mx.outputs[0], o.inputs[0])
    if theme == 'day':
        d = bpy.data.lights.new('sun', 'SUN'); d.energy = 6.5; d.color = lin('#FFDDB0')[:3]; d.angle = math.radians(1.6)
        ob = bpy.data.objects.new('sun', d); ob.rotation_euler = Vector((.8, -.75, -.72)).to_track_quat('-Z', 'Y').to_euler(); link(ob)
    if theme != 'night':
        for ob in bpy.data.objects:
            if ob.get('lamp'): ob.data.energy = 0
        for m, v in [(bpy.data.materials.get(n), v) for n, v in (('bulb', .5), ('strip', .15), ('opal', .75))]:
            if m: m.node_tree.nodes['Emission'].inputs[1].default_value = v if theme == 'day' else v * .06
    for ob in bpy.data.objects:
        if ob.get('screen'): ob.data.materials[0].node_tree.nodes['glow'].inputs[1].default_value = {'night': 1.0, 'off': .0, 'day': 1.5}[theme]


# ---------- cameras: position, target, vertical field of view ----------
def view(name, aspect):
    tall = aspect < 1
    if name == 'hero': return ((3.3, -1.75, 1.26), (-1.55, -.5, 1.92), 46) if not tall else ((1.9, -3.7, 1.3), (.35, .3, 2.12), 54)
    if name == 'city': return ((-9.6, 2.2, 6.6), (-9.6, 14.2, -.6), 40) if not tall else ((-2.2, 3.4, 8.6), (-2.2, 14.4, -.6), 40)
    k = int(name) - 1; phone = k == 0
    if tall: return ((X(k) + .15, -1.75, 1.4), (X(k) + .15, .32, 1.0), 26 if phone else 38 if k == 4 else 34)
    return ((X(k) + .02, -1.62, 1.38), (X(k) + (.05 if phone else .0), .32, 1.055 if phone else 1.075), 12.4 if phone else 17.5 if k == 2 else 21.5)


def camera(name, aspect):
    pos, target, fov = view(name, aspect)
    c = bpy.data.cameras.new('cam'); ob = bpy.data.objects.new('cam', c); bpy.context.scene.collection.objects.link(ob)
    ob.location = pos; ob.rotation_euler = (Vector(target) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
    c.sensor_fit = 'VERTICAL'; c.angle = math.radians(fov); c.clip_start = .05; c.clip_end = 2000; bpy.context.scene.camera = ob


EXPOSURE = {'night': .95, 'off': .95, 'day': -.15}


def cycles(samples, theme):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = samples; s.cycles.use_adaptive_sampling = True
    s.cycles.max_bounces = 6; s.cycles.diffuse_bounces = 3; s.cycles.glossy_bounces = 3; s.cycles.transmission_bounces = 2
    pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices()
    for d in pr.devices: d.use = d.type == 'OPTIX'
    s.cycles.device = 'GPU'; s.cycles.use_denoising = True; s.cycles.denoiser = 'OPENIMAGEDENOISE'
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.view_settings.exposure = EXPOSURE[theme]


def visible(ob, k):
    """Drop faces that never face a camera, so the texture is spent on what people see."""
    x = X(k - 1); eyes = [Vector(view('hero', a)[0]) for a in (1.6, .5)] + [Vector((x + d, y, z)) for d in (-1.6, -.5, .5, 1.6) for y, z in ((-1.62, 1.38), (-1.8, 1.7))]
    bm = bmesh.new(); bm.from_mesh(ob.data); bm.normal_update()
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if all((e - f.calc_center_median()).dot(f.normal) <= 0 for e in eyes)], context='FACES'); bm.to_mesh(ob.data); bm.free()


# How much texture each part gets, relative to its real size.
WEIGHT = {'floor': .16, 'front': .3, 'groove': .2, 'kick': .1, 'mullion': .3, 'transom': .25, 'head': .2, 'post': .3, 'arm': .25, 'splash': .55, 'sill': .5, 'rail': .4, 'cord': .3, 'strip': .3, 'drape': .5, 'shade': .55, 'shade_in': .5, 'bulb': .4, 'top': 1.0, 'side': .5, 'nosing': .5, 'key': .7, 'cap': .4}


def merged(k):
    """One mesh per stop with a bake UV map. Displays stay separate."""
    obs = [o for o in bpy.data.collections['stop%d' % k].objects if o.type == 'MESH' and not o.get('screen')]
    for o in obs:
        if o.name.split('.')[0] not in ('blade', 'sheet', 'receipt', 'drape'): visible(o, k)  # single sheets are seen from both sides
        a = o.data.attributes.new('w', 'FLOAT', 'POINT'); v = WEIGHT.get(o.name.split('.')[0], 1.0); a.data.foreach_set('value', [v] * len(a.data))
        if 'img' not in o.data.uv_layers: o.data.uv_layers.new(name='img')
    # Joined by hand in order of creation: Blender's own join gives a different order from run to run.
    bm, mats = bmesh.new(), []
    for o in sorted(obs, key=lambda o: o['n']):
        start, m = len(bm.faces), o.data.materials[0]; bm.from_mesh(o.data); bm.faces.ensure_lookup_table()
        if m not in mats: mats.append(m)
        for f in bm.faces[start:]: f.material_index = mats.index(m)
    me = bpy.data.meshes.new('bake%d' % k); bm.to_mesh(me); bm.free(); [me.materials.append(m) for m in mats]; [bpy.data.objects.remove(o) for o in obs]
    ob = bpy.data.objects.new('bake%d' % k, me); bpy.context.scene.collection.objects.link(ob); bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    uv = me.uv_layers.new(name='bake'); me.uv_layers.active = uv; uv.active_render = True
    n = len(me.vertices); co = np.empty(n * 3, 'f'); me.vertices.foreach_get('co', co); w = np.empty(n, 'f'); me.attributes['w'].data.foreach_get('value', w)
    me.vertices.foreach_set('co', (co.reshape(-1, 3) * w[:, None]).ravel()); me.update()  # islands are sized from these scaled positions
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=.0012, area_weight=0, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, rotate_method='CARDINAL', scale=True, margin_method='FRACTION', margin=.0014, shape_method='CONCAVE')
    bpy.ops.object.mode_set(mode='OBJECT'); me.vertices.foreach_set('co', co); me.update()
    return ob


def bake(k, theme, out, size, samples):
    s = bpy.context.scene; ob = bpy.data.objects['bake%d' % k]; img = bpy.data.images.new('bake', size, size, float_buffer=True); img.colorspace_settings.name = 'Linear Rec.709'
    for m in ob.data.materials:
        N = m.node_tree.nodes; t = N.new('ShaderNodeTexImage'); t.image = img; t.name = 'target'
        for n in N: n.select = False
        t.select = True; N.active = t
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    s.render.bake.margin = max(3, size // 512); s.render.bake.margin_type = 'EXTEND'; s.render.bake.view_from = 'ACTIVE_CAMERA'; s.cycles.samples = samples
    camera(str(min(8, max(1, k))), 1.6); bpy.ops.object.bake(type='COMBINED', uv_layer='bake')
    s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_depth = '16'; img.save_render(os.path.join(out, 'stop%d-%s.png' % (k, theme)), scene=s)


def mesh(k, out):
    """Positions and bake UVs as 16-bit integers inside the stop's bounding box, then indices."""
    me = bpy.data.objects['bake%d' % k].data; me.calc_loop_triangles(); nl, nt = len(me.loops), len(me.loop_triangles)
    co = np.empty(len(me.vertices) * 3, 'f'); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    vi = np.empty(nl, 'i'); me.loops.foreach_get('vertex_index', vi); uv = np.empty(nl * 2, 'f'); me.uv_layers['bake'].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
    tri = np.empty(nt * 3, 'i'); me.loop_triangles.foreach_get('loops', tri)
    p = np.stack([co[vi, 0], co[vi, 2], -co[vi, 1]], 1); lo, hi = p.min(0), p.max(0)
    q = np.concatenate([np.round((p - lo) / (hi - lo) * 65535), np.round(np.clip(uv, 0, 1) * 65535)], 1).astype('<u2')
    verts, idx = np.unique(q, axis=0, return_inverse=True); idx = idx.ravel()[tri]
    order = np.full(len(verts), -1, 'i'); seen = np.unique(idx, return_index=True); order[seen[0][np.argsort(seen[1])]] = np.arange(len(seen[0]))  # vertices in the order triangles use them
    back = np.empty(len(seen[0]), 'i'); back[order[seen[0]]] = seen[0]; verts, idx = verts[back], order[idx]
    big = len(verts) > 65535; packed = pack(verts, idx)
    open(os.path.join(out, 'stop%d.bin' % k), 'wb').write(packed)
    print('TIMING mesh', k, len(verts), 'vertices', nt, 'triangles', '%d KB' % (len(packed) // 1024))
    f = lambda a: [round(float(v), 5) for v in a]
    return {'min': f(lo), 'size': f(hi - lo), 'vertices': len(verts), 'indices': nt * 3, 'wide': big}


def main():
    args = sys.argv[sys.argv.index('--') + 1:]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if args[0] == 'still':
        names, theme, out = args[1].split(','), args[2], args[3]; w, h, n = [int(v) for v in (args[4:7] + ['960', '600', '48'][len(args[4:7]):])]
        cycles(n, theme); build(); light(theme); city(theme); s = bpy.context.scene
        print('TIMING build %.1fs, %d triangles' % (time.time() - T0, sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == 'MESH' and not o.name.startswith('tower') for p in o.data.polygons)))
        s.render.resolution_x, s.render.resolution_y = w, h; s.render.image_settings.file_format = 'PNG'
        for name in names:
            t = time.time(); camera(name, w / h); s.render.filepath = os.path.join(out, '%s-%s%s.png' % (name, theme, '-tall' if w < h else ''))
            bpy.ops.render.render(write_still=True); print('TIMING', name, theme, '%.1fs' % (time.time() - t))
    if args[0] == 'bake':
        stops, theme, out = [int(v) for v in args[1].split(',')], args[2], args[3]; size, n = [int(v) for v in (args[4:6] + ['2048', '256'][len(args[4:6]):])]
        for k in stops:
            t = time.time(); bpy.ops.wm.open_mainfile(filepath=BUILT); cycles(n, theme); light(theme); bake(k, theme, out, size, n); print('TIMING bake', k, theme, '%.1fs' % (time.time() - t))
    if args[0] == 'env':
        for theme in ('night', 'day'):
            bpy.ops.wm.read_factory_settings(use_empty=True); cycles(64, theme); shared(); light(theme); city(theme); s = bpy.context.scene
            bpy.data.collections['city'].hide_render = True
            c = bpy.data.cameras.new('pano'); c.type = 'PANO'; c.panorama_type = 'EQUIRECTANGULAR'; ob = bpy.data.objects.new('pano', c); s.collection.objects.link(ob); s.camera = ob
            ob.location = (0, -1.7, 1.32); ob.rotation_euler = (math.radians(90), 0, 0)
            s.render.resolution_x, s.render.resolution_y = 512, 2048; s.render.pixel_aspect_x = 1; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_depth = '16'
            s.render.filepath = os.path.join(args[1], 'env-%s.png' % theme); bpy.ops.render.render(write_still=True)
    if args[0] == 'mesh':
        out = args[1]; build(); [merged(k) for k in range(10)]; bpy.ops.wm.save_as_mainfile(filepath=BUILT, compress=True); at3 = lambda v: [round(v[0], 5), round(v[2], 5), round(-v[1], 5)]
        views = {n: {a: {'eye': at3(v[0]), 'look': at3(v[1]), 'fov': v[2]} for a, v in (('wide', view(n, 1.6)), ('tall', view(n, .5)))} for n in ['hero', 'city'] + [str(i) for i in range(1, 9)]}
        shown = [{**q, 'corners': [at3(c) for c in q['corners']], 'aspect': round(q['aspect'], 4)} for q in kit.screens]
        json.dump({'stops': [mesh(k, out) for k in range(10)], 'screens': shown, 'views': views}, open(os.path.join(ROOT, 'src', 'scene', 'counter.json'), 'w'), separators=(',', ':'))


if __name__ == '__main__': main()
