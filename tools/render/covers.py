"""Заставки лекций курсов 2–4: короткие бесшовные циклы (pose(t), t ∈ [0; 1)).

Каждая функция строит сцену и возвращает pose. Регистрируются в assets.ASSETS под именами cover-2x / cover-3x / cover-4x.
"""
import math
import random
from math import comb

from mathutils import Euler, Quaternion, Vector

import scene_lib as S

TAU = 2 * math.pi
PINK = dict(center=(1.0, 0.12, 0.72), rim=(1.0, 0.55, 0.95))


def _rod(a, b, radius, material):
    import bpy

    a, b = Vector(a), Vector(b)
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=radius, depth=(b - a).length, location=(a + b) / 2)
    rod = bpy.context.active_object
    rod.rotation_mode = 'QUATERNION'
    rod.rotation_quaternion = (b - a).to_track_quat('Z', 'Y')
    for polygon in rod.data.polygons:
        polygon.use_smooth = True
    rod.data.materials.append(material)
    return rod


def _coin(location, radius):
    import bpy

    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=radius, depth=radius * 0.16, location=location)
    coin = bpy.context.active_object
    bevel = coin.modifiers.new('Bevel', 'BEVEL')
    bevel.width = radius * 0.05
    bevel.segments = 6
    bevel.harden_normals = True
    coin.data.materials.append(S.chrome())
    return coin


def _floaters(specs):
    """Мелкие шарики, покачивающиеся с периодом 1/2 цикла."""
    out = []
    for loc, r, glass, phase in specs:
        out.append((S.sphere(loc, r, S.glass() if glass else S.chrome()), Vector(loc), phase))

    def pose(t):
        for ball, home, phase in out:
            ball.location = home + Vector((0, 0, 0.1 * math.sin(TAU * (2 * t + phase))))

    return pose


# ---------- Курс 2 ----------


def cover_21():
    """Шарики текут сквозь штырьки доски Гальтона: каждый выбирает вправо или влево."""
    S.lights((0, 0, 1.4))
    S.camera((0.6, -8.2, 2.0), (0.2, 0, 1.4))
    rows, step, top = 5, 0.55, 2.9
    for row in range(rows):
        for k in range(row + 1):
            S.sphere(((k - row / 2) * step, 0, top - row * 0.5), 0.08, S.chrome())
    rng = random.Random(21)
    paths = []
    for _ in range(4):
        x, pts = 0.0, [(0.0, top + 0.9)]
        for row in range(rows):
            pts.append((x, top - row * 0.5 + 0.18))
            x += step / 2 * (1 if rng.random() < 0.5 else -1)
        pts.append((x, -0.6))
        paths.append(pts)
    balls = [S.sphere((0, 0, 4), 0.15, S.glass()) for _ in paths]
    stacks = [S.rounded_box(((i - 3) * 0.55, 0, 0.0), (0.04, 0.4, 0.7), 0.02, S.chrome(), segments=3) for i in range(7)]
    for s in stacks:
        s.location.z = 0.0
    coin = _coin((1.95, -0.3, 2.2), 0.38)
    coin.rotation_mode = 'XYZ'

    def pose(t):
        for i, (ball, pts) in enumerate(zip(balls, paths)):
            u = (t + i / len(balls)) % 1.0
            f = u * (len(pts) - 1)
            j = min(int(f), len(pts) - 2)
            a, b = pts[j], pts[j + 1]
            s = f - j
            hop = 0.12 * math.sin(math.pi * s)
            ball.location = (a[0] + (b[0] - a[0]) * s, 0, a[1] + (b[1] - a[1]) * s + hop)
        coin.rotation_euler = (math.radians(70), TAU * t, math.radians(20))

    return pose


def cover_22():
    """Стеклянные столбики биномиального распределения «дышат», а хромовая опора стоит в среднем mp."""
    S.lights((0, 0, 0.9))
    S.camera((1.0, -7.4, 2.2), (0, 0, 0.9))
    m, w = 8, 0.42
    cols = [S.rounded_box(((k - m / 2) * w, 0, 0.5), (0.34, 0.34, 1.0), 0.05, S.glass(), segments=5) for k in range(m + 1)]
    S.rounded_box((0, 0, -0.06), ((m + 1) * w + 0.1, 0.5, 0.06), 0.025, S.chrome(), segments=4)
    pivot = S.prism((0, 0, -0.38), 0.2, 0.24, S.glass(**PINK))
    floats = _floaters([((-2.4, 0.4, 2.2), 0.14, False, 0.0), ((2.3, -0.2, 2.0), 0.17, True, 0.4)])

    def pose(t):
        p = 0.5 + 0.22 * math.sin(TAU * t)
        for k, c in enumerate(cols):
            h = max(0.05, comb(m, k) * p ** k * (1 - p) ** (m - k) * 6.5)
            c.scale = (1, 1, h)
            c.location.z = h / 2
        pivot.location.x = (m * p - m / 2) * w
        floats(t)

    return pose


def cover_23():
    """Частица блуждает по хромовой оси шагами ±1 и к концу цикла возвращается в ноль."""
    S.lights((0, 0, 0.6))
    S.camera((0.0, -6.6, 1.6), (0, 0, 0.55))
    unit = 0.32
    S.rounded_box((0, 0, 0.0), (5.4, 0.06, 0.05), 0.02, S.chrome(), segments=3)
    for i in range(-8, 9):
        S.rounded_box((i * unit, 0, 0.0), (0.02, 0.1, 0.14 if i % 4 else 0.24), 0.008, S.chrome(), segments=2)
    steps = [1, 1, -1, 1, 1, 1, -1, 1, -1, -1, -1, 1, -1, -1, -1, -1]  # сумма 0: цикл замкнут
    path = [0]
    for s in steps:
        path.append(path[-1] + s)
    ball = S.sphere((0, 0, 0.3), 0.2, S.glass())
    ghosts = [S.sphere((0, 0.3, 0.12), 0.07, S.chrome()) for _ in range(4)]
    floats = _floaters([((-2.2, 0.5, 1.8), 0.13, True, 0.2), ((2.1, 0.3, 1.5), 0.1, False, 0.6)])

    def pose(t):
        f = t * len(steps)
        j = int(f)
        s = f - j
        x = path[j] + (path[j + 1] - path[j]) * s
        ball.location = (x * unit, 0, 0.3 + 0.35 * math.sin(math.pi * s))
        for g, ghost in enumerate(ghosts):
            k = max(0, j - g)
            ghost.location = (path[k] * unit, 0.3, 0.12)
        floats(t)

    return pose


def cover_24():
    """Хромовый колокол Гаусса «дышит», рядом — столбики биномиального распределения."""
    S.lights((0, 0, 0.6))
    S.camera((0.4, -7.6, 3.0), (0, 0, 0.5))
    _, set_var = S.bell(var=0.3, height=0.95)
    floats = _floaters([((1.6, -0.6, 1.3), 0.2, True, 0.0), ((-1.5, -0.4, 1.0), 0.14, False, 0.3), ((0.9, 1.0, 1.7), 0.11, False, 0.7)])

    def pose(t):
        set_var(0.3 + 0.08 * math.sin(TAU * 2 * t))
        floats(t)

    return pose


# ---------- Курс 3 ----------


def cover_31():
    """Монета кувыркается, а стеклянный шарик-частота колеблется вокруг хромовой отметки 0,5 всё слабее и снова раскачивается."""
    S.lights((0, 0, 1.0))
    S.camera((0.3, -8.0, 2.0), (0.2, 0, 1.0))
    S.rounded_box((0.6, 0, 0.6), (4.0, 0.06, 0.05), 0.02, S.chrome(), segments=3)
    S.rounded_box((0.6, 0, 0.6), (0.04, 0.12, 0.4), 0.015, S.glass(**PINK), segments=3)
    freq = S.sphere((0.6, 0, 0.85), 0.17, S.glass())
    coin = _coin((-1.35, -0.2, 1.6), 0.45)
    coin.rotation_mode = 'XYZ'

    def pose(t):
        amp = 1.5 * (0.5 + 0.5 * math.cos(TAU * t))
        freq.location.x = 0.6 + amp * math.sin(TAU * 4 * t)
        coin.rotation_euler = (TAU * 2 * t, math.radians(20), math.radians(15))
        coin.location.z = 1.6 + 0.2 * abs(math.sin(TAU * 2 * t))

    return pose


def cover_32():
    """Поле хромовых столбиков: сигнал-волна плюс шум; шум то нарастает, то исчезает."""
    S.lights((0, 0, 0.6))
    S.camera((2.6, -6.8, 3.4), (0, 0, 0.3))
    rng = random.Random(32)
    bars = []
    for i in range(12):
        for j in range(6):
            x, y = (i - 5.5) * 0.36, (j - 2.5) * 0.36
            b = S.rounded_box((x, y, 0.3), (0.28, 0.28, 1.0), 0.04, S.glass() if (i + j) % 5 == 0 else S.chrome(), segments=3)
            bars.append((b, 0.45 + 0.3 * math.sin(i * 0.6) * math.cos(j * 0.7), rng.gauss(0, 1)))

    def pose(t):
        noise = 0.35 * (0.5 + 0.5 * math.cos(TAU * t))
        for b, signal, n in bars:
            h = max(0.05, signal + noise * n)
            b.scale = (1, 1, h)
            b.location.z = h / 2

    return pose


def cover_33():
    """Три кубика кувыркаются над стеклянным колоколом из столбиков — сумма кубиков становится нормальной."""
    S.lights((0, 0, 1.0))
    S.camera((0.8, -7.8, 2.6), (0, 0, 1.05))
    m = 12
    for k in range(m + 1):
        h = max(0.05, comb(m, k) / 2 ** m * 6.5)
        S.rounded_box(((k - 6) * 0.3, 0, h / 2), (0.24, 0.26, h), 0.05, S.glass(), segments=5)
    S.rounded_box((0, 0, -0.04), (4.1, 0.34, 0.06), 0.025, S.chrome(), segments=4)
    dice = []
    for (x, z), axis, turns in zip([(-1.2, 2.3), (0.0, 2.6), (1.2, 2.25)], [(0.4, 0.2, 1), (0.9, 0.3, 0.2), (0.1, 1, 0.5)], [1, -1, 1]):
        d = S.die((x, -0.2, z), size=0.5)
        d.rotation_mode = 'QUATERNION'
        dice.append((d, Vector((x, -0.2, z)), Vector(axis).normalized(), turns))

    def pose(t):
        for i, (d, home, axis, turns) in enumerate(dice):
            d.rotation_quaternion = Quaternion(axis, TAU * turns * t)
            d.location = home + Vector((0, 0, 0.15 * math.sin(TAU * (t + i / 3))))

    return pose


def cover_34():
    """Треугольник Серпинского из стеклянных шариков медленно поворачивается на 120° — цикл бесшовный по симметрии."""
    S.lights((0, 0, 1.0))
    S.camera((0.0, -7.2, 1.2), (0, 0, 0.9))
    root = S._empty('Root', (0, 0, 0.9))
    corners = [(0.0, 1.3), (-1.3 * math.sqrt(3) / 2 * 1.15, -0.65), (1.3 * math.sqrt(3) / 2 * 1.15, -0.65)]

    def centers(level, a, b, c):
        if level == 0:
            return [((a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3)]
        ab = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        bc = ((b[0] + c[0]) / 2, (b[1] + c[1]) / 2)
        ca = ((c[0] + a[0]) / 2, (c[1] + a[1]) / 2)
        return centers(level - 1, a, ab, ca) + centers(level - 1, ab, b, bc) + centers(level - 1, ca, bc, c)

    for i, (x, z) in enumerate(centers(4, *corners)):
        s = S.sphere((x, 0, z), 0.05, S.glass() if i % 3 else S.chrome())
        s.parent = root
    for x, z in corners:
        s = S.sphere((x, 0, z), 0.12, S.glass(**PINK))
        s.parent = root

    def pose(t):
        root.rotation_euler = (0, TAU / 3 * t, 0)

    return pose


# ---------- Курс 4 ----------


def cover_41():
    """Сетка плиток: волна открывает и закрывает клетки — выборка из совокупности."""
    S.lights((0, 0, 1.2))
    S.camera((1.4, -7.4, 2.8), (0, 0, 1.15))
    n, step = 7, 0.44
    tiles = []
    rng = random.Random(41)
    for row in range(n):
        for col in range(n):
            x, z = (col - (n - 1) / 2) * step, 0.05 + row * step
            picture = (col - 3) ** 2 + (row - 3) ** 2 < 6
            t = S.rounded_box((x, 0, z), (0.38, 0.08, 0.38), 0.05, S.glass() if picture else S.graphite(), segments=4)
            t.rotation_mode = 'XYZ'
            tiles.append((t, rng.random()))

    def pose(t):
        for tile, phase in tiles:
            a = (math.sin(TAU * (t + phase)) + 1) / 2
            tile.rotation_euler = (math.pi * min(1.0, max(0.0, a * 1.6 - 0.3)), 0, 0)

    return pose


def cover_42():
    """Шарики сыплются в квадрат с кольцом: внутри круга — стекло, снаружи — графит."""
    S.lights((0, 0, 0))
    S.camera((0.0, -5.6, 4.4), (0, 0, -0.1))
    S.torus((0, 0, 0.06), 1.15, 0.07, S.chrome())
    half = 1.35
    for x, y, sx, sy in [(0, half, 2 * half + 0.08, 0.08), (0, -half, 2 * half + 0.08, 0.08), (half, 0, 0.08, 2 * half), (-half, 0, 0.08, 2 * half)]:
        S.rounded_box((x, y, 0.04), (sx, sy, 0.08), 0.035, S.chrome(), segments=4)
    rng = random.Random(42)
    drops = []
    for i in range(24):
        x, y = rng.uniform(-1.25, 1.25), rng.uniform(-1.25, 1.25)
        inside = x * x + y * y <= 1.15 ** 2
        drops.append((S.sphere((x, y, 3), 0.06, S.glass() if inside else S.graphite()), x, y, i / 24))

    def pose(t):
        for ball, x, y, phase in drops:
            u = (t + phase) % 1.0
            z = 0.06 if u > 0.25 else 0.06 + (1 - u / 0.25) ** 2 * 3.0
            ball.location = (x, y, z if u < 0.95 else 3.5)

    return pose


def cover_43():
    """Три мишени: оценки-шарики кучкуются к центру — чем больше точек, тем кучнее."""
    S.lights((0, 0, 1.0))
    S.camera((0.0, -8.6, 2.0), (0, 0, 1.0))
    rng = random.Random(43)
    shots = []
    for i, spread in enumerate([0.42, 0.21, 0.1]):
        cx = (i - 1) * 2.0
        ring = S.torus((cx, 0, 1.0), 0.72, 0.035, S.chrome())
        ring.rotation_euler = (math.radians(90), 0, 0)
        S.sphere((cx, -0.06, 1.0), 0.07, S.glass(**PINK))
        for _ in range(12):
            dx, dz = rng.gauss(0, 1), rng.gauss(0, 1)
            shots.append((S.sphere((cx, -0.05, 1.0), 0.06, S.glass()), cx, dx, dz, spread, rng.random()))

    def pose(t):
        for ball, cx, dx, dz, spread, ph in shots:
            k = spread * (0.85 + 0.15 * math.sin(TAU * (t + ph)))
            ball.location = (cx + dx * k, -0.05, 1.0 + dz * k)

    return pose


def cover_44():
    """Кубик кувыркается, под ним ряд индикаторов 0/1 переворачивается: «да» — стекло, «нет» — графит."""
    S.lights((0, 0, 0.8))
    S.camera((0.6, -8.2, 2.3), (0.3, 0, 0.9))
    S.rounded_box((0, 0, 0.0), (4.6, 0.08, 0.05), 0.02, S.chrome(), segments=3)
    flips = []
    for i in range(7):
        tile = S.rounded_box(((i - 3) * 0.62, 0, 0.45), (0.46, 0.1, 0.62), 0.06, S.glass() if i % 3 == 0 else S.graphite(), segments=4)
        tile.rotation_mode = 'XYZ'
        flips.append((tile, i / 7))
    die = S.die((1.7, -0.2, 1.45), size=0.55)
    die.rotation_mode = 'QUATERNION'
    axis = Vector((0.4, 0.3, 1)).normalized()

    def pose(t):
        die.rotation_quaternion = Quaternion(axis, TAU * t)
        for tile, ph in flips:
            a = (t + ph) % 1.0
            tile.rotation_euler = (0, 0, math.pi * 2 * max(0.0, min(1.0, (a - 0.6) / 0.2)))

    return pose


COVERS = {
    'cover-21': cover_21,
    'cover-22': cover_22,
    'cover-23': cover_23,
    'cover-24': cover_24,
    'cover-31': cover_31,
    'cover-32': cover_32,
    'cover-33': cover_33,
    'cover-34': cover_34,
    'cover-41': cover_41,
    'cover-42': cover_42,
    'cover-43': cover_43,
    'cover-44': cover_44,
}

__all__ = ['COVERS', 'Euler']
