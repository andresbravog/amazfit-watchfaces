"""Ideas without the compass, with gradients and shaded hands (pictures only).

Run from the tidemaster folder: python3 design/explore.py  (needs Pillow, numpy)
"""
import math

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

import draw as D
from draw import BLUE, C, FIRA, JOST, LEFT, ORANGE, RIGHT, S, SIZE, SUB_R, SUB_Y, WHITE, YELLOW, at, circle, layer, text, tick, turn

N = SIZE * S
yy, xx = np.mgrid[0:N, 0:N].astype('float32') / S
AMBER = (255, 158, 40)


def blend(amount, stops):
    """Picture whose colours follow `amount` (0 to 1) along the stops"""
    places = [p for p, _ in stops]
    bands = [np.interp(amount, places, [c[i] for _, c in stops]) for i in range(3)]
    return Image.fromarray(np.dstack(bands).astype('uint8'), 'RGB')


def vertical(top, bottom, stops):
    return blend(np.clip((yy - top) / (bottom - top), 0, 1), stops)


def horizontal(left, right, stops):
    return blend(np.clip((xx - left) / (right - left), 0, 1), stops)


def radial(r1, r2, stops, cx=C, cy=C):
    return blend(np.clip((np.hypot(xx - cx, yy - cy) - r1) / (r2 - r1), 0, 1), stops)


def sweep(stops, cx=C, cy=C):
    """Around the centre, clockwise from 12: how light runs over brushed metal"""
    return blend((np.degrees(np.arctan2(xx - cx, cy - yy)) % 360) / 360, stops)


def stencil(paint):
    mask = Image.new('L', (N, N), 0)
    paint(ImageDraw.Draw(mask))
    return mask


def fill(im, colors, paint):
    part = colors.convert('RGBA'); part.putalpha(stencil(paint)); im.alpha_composite(part)


def disc(r, cx=C, cy=C, hole=None):
    def paint(d):
        circle(d, r, cx, cy, fill=255)
        if hole: circle(d, hole, cx, cy, fill=0)
    return paint


def poly(points, cx=C, cy=C):
    return lambda d: d.polygon([((cx + x) * S, (cy - y) * S) for x, y in points], fill=255)


def darken(im, mask, strength):
    dark = Image.new('RGBA', im.size, (0, 0, 0, 0)); dark.putalpha(mask.point(lambda v: int(v * strength))); im.alpha_composite(dark)


def inner_shadow(im, r, cx, cy, depth=5, strength=0.85):
    """The rim throws its shadow on a sunken dial, the light comes from above"""
    inside = stencil(disc(r, cx, cy))
    lit = ImageChops.offset(inside, 0, round(depth * S)).filter(ImageFilter.GaussianBlur(depth * S * 0.8))
    darken(im, ImageChops.multiply(ImageChops.invert(lit), inside), strength)


STEEL = [(0, (232, 234, 236)), (.12, (120, 123, 126)), (.28, (186, 189, 192)), (.5, (92, 94, 97)), (.68, (170, 173, 176)), (.86, (236, 238, 240)), (1, (232, 234, 236))]
TRACK = [(0, (192, 194, 196)), (.15, (142, 144, 147)), (.32, (172, 174, 177)), (.5, (118, 120, 123)), (.7, (150, 152, 155)), (.87, (208, 210, 212)), (1, (192, 194, 196))]


def bezel():
    im = layer()
    fill(im, sweep(STEEL), disc(240))
    fill(im, vertical(0, SIZE, [(0, (46, 47, 50)), (.3, (17, 17, 19)), (.7, (6, 6, 7)), (1, (28, 29, 31))]), disc(237.5))
    d = ImageDraw.Draw(im)
    # A real tachymeter: 3600 divided by the seconds
    for value in (60, 65, 70, 75, 80, 85, 90, 100, 110, 120, 130, 140, 150, 160, 170, 180, 190, 200, 225, 250, 275, 300):
        deg = 3600 / value * 6
        x, y = at(219.5, deg)
        text(im, str(value), x / S, y / S, 15.5, (236, 236, 234), FIRA)
        circle(d, 1.5, *(v / S for v in at(207, deg)), fill=WHITE)
    for value in (62.5, 67.5, 72.5, 77.5, 95, 105, 115, 125, 135, 145):
        tick(d, 224, 214, 3600 / value * 6, 1.3, (190, 190, 190))
    words, deg = 'TACHYMETER BASE 1000', 10.5
    for c in words:
        x, y = at(219.5, deg)
        text(im, c, x / S, y / S, 13.5, AMBER, JOST, bold=0.4, angle=deg)
        deg += 0.93 * {'I': 1.6, ' ': 2, '1': 2.4, 'M': 3.5, 'E': 2.5, 'S': 2.5}.get(c, 2.95)
    return im


def dial(branding=True):
    im = layer()
    fill(im, sweep(STEEL), disc(204))
    fill(im, vertical(C - 202, C + 202, [(0, (10, 10, 11)), (1, (84, 86, 89))]), disc(201.5))
    fill(im, sweep(TRACK), disc(198))
    d = ImageDraw.Draw(im)
    for i in range(300):
        tick(d, 195, 185 if i % 5 == 0 else 189, i * 1.2, 1.1 if i % 5 == 0 else 0.6, (24, 24, 26))
    inner_shadow(im, 198, C, C, 4, 0.7)
    # Grained black, lit from the top left
    light = np.clip(np.hypot(xx - 190, yy - 150) / 250, 0, 1)
    rng = np.random.default_rng(4)
    grain = np.asarray(Image.fromarray(rng.integers(0, 255, (N // 3, N // 3)).astype('uint8')).resize((N, N), Image.BICUBIC).filter(ImageFilter.GaussianBlur(1.1))).astype('float32')
    relief = np.clip((grain - np.roll(grain, (4, 4), (0, 1))) * 0.16, -9, 9)
    base = np.interp(light, [0, .55, 1], [52, 31, 15])
    tone = np.clip(base + relief * (base / 34), 0, 255)
    fill(im, Image.fromarray(np.dstack([tone, tone, tone * 1.03]).clip(0, 255).astype('uint8'), 'RGB'), disc(178))
    d = ImageDraw.Draw(im); circle(d, 178, outline=(8, 8, 9), width=1)

    for h in range(12):
        deg = h * 30
        marks = layer()
        fill(marks, horizontal(C - 5.5, C + 5.5, [(0, (255, 132, 70)), (.5, (250, 92, 28)), (1, (196, 62, 12))]), poly([(-5.5, 190), (5.5, 190), (5.5, 198), (-5.5, 198)]))
        if h != 6:
            low, high, w = (177, 189.5, 4.6) if h in (3, 9) else (152, 189.5, 5.2)
            fill(marks, horizontal(C - w, C + w, [(0, (250, 252, 250)), (.5, (120, 126, 122)), (1, (64, 68, 66))]), poly([(-w, low), (w, low), (w, high), (-w, high)]))
            g = w - 1.1
            fill(marks, horizontal(C - g, C + g, [(0, (190, 214, 196)), (.3, (224, 240, 226)), (1, (186, 208, 192))]), poly([(-g, low + 1.1), (g, low + 1.1), (g, high), (-g, high)]))
        marks = turn(marks, deg)
        im.alpha_composite(D.shadow(marks, 1.6, 0.8)); im.alpha_composite(marks)
    d = ImageDraw.Draw(im)
    for x in (-13, 13):
        circle(d, 4, C + x, 85, fill=(96, 102, 98)); circle(d, 3.2, C + x, 85, fill=(216, 234, 220))
    D.script(im, 'Tidemaster', C, 135, 36, WHITE)
    text(im, 'TIDES & STEPS', C, 153, 11.5, YELLOW, bold=0.25, spacing=0.8)
    return im


def sunken(im, cx):
    fill(im, vertical(SUB_Y - SUB_R, SUB_Y + SUB_R, [(0, (6, 6, 7)), (.5, (44, 45, 47)), (1, (116, 118, 121))]), disc(SUB_R + 1.8, cx, SUB_Y))
    r = np.hypot(xx - cx, yy - SUB_Y)
    groove = 15 + 5 * np.sin(r * 2 * math.pi / 1.5)  # fine turned circles
    shine = 13 * np.abs(np.cos(np.arctan2(yy - SUB_Y, xx - cx) - math.radians(50))) ** 6
    tone = np.clip(groove + shine, 0, 255)
    fill(im, Image.fromarray(np.dstack([tone, tone, tone * 1.04]).astype('uint8'), 'RGB'), disc(SUB_R, cx, SUB_Y))


def tide_subdial(high='ALTA', low='BAJA'):
    im = layer(); sunken(im, LEFT); d = ImageDraw.Draw(im); r = 50
    for i in range(60):
        big = i % 5 == 0
        tick(d, SUB_R - 2, SUB_R - (12 if big else 9), i * 6, 2 if big else 1, WHITE, LEFT, SUB_Y)
    half = lambda a, b: lambda q: q.pieslice([(LEFT - r) * S, (SUB_Y - r) * S, (LEFT + r) * S, (SUB_Y + r) * S], a, b, fill=255)
    fill(im, vertical(SUB_Y - r, SUB_Y, [(0, (6, 92, 150)), (.55, (20, 142, 200)), (1, (92, 200, 236))]), half(180, 360))
    fill(im, vertical(SUB_Y, SUB_Y + r, [(0, (9, 34, 52)), (.35, (12, 18, 24)), (1, (5, 5, 6))]), half(0, 180))
    inner_shadow(im, r, LEFT, SUB_Y, 4, 0.55)
    fill(im, sweep([(0, (255, 236, 90)), (.3, (214, 170, 8)), (.5, (170, 130, 4)), (.8, (255, 226, 60)), (1, (255, 236, 90))], LEFT, SUB_Y), disc(r + .6, LEFT, SUB_Y, r - 2.2))
    d = ImageDraw.Draw(im)
    d.line([((LEFT - SUB_R + 3) * S, SUB_Y * S), ((LEFT + SUB_R - 3) * S, SUB_Y * S)], fill=WHITE, width=round(1.3 * S))
    text(im, high, LEFT, SUB_Y - 30, 15.5, WHITE, FIRA, spacing=0.4)
    text(im, low, LEFT, SUB_Y + 30, 15.5, WHITE, FIRA, spacing=0.4)
    inner_shadow(im, SUB_R, LEFT, SUB_Y, 3, 0.7)
    return im


def steps_subdial(steps):
    im = layer(); sunken(im, RIGHT); d = ImageDraw.Draw(im)
    fill(im, radial(0, 44, [(0, (34, 35, 37)), (1, (12, 12, 13))], RIGHT - 8, SUB_Y - 12), disc(34, RIGHT, SUB_Y))
    for i in range(40):
        big = i % 10 == 0
        tick(d, SUB_R - 2, SUB_R - (12 if big else 9), i * 9, 2 if big else 1, WHITE, RIGHT, SUB_Y)
    r = SUB_R - 2
    fill(im, sweep([(0, (255, 120, 50)), (.55, (200, 60, 10)), (.75, (236, 80, 20)), (1, (255, 130, 60))], RIGHT, SUB_Y),
         lambda q: q.arc([(RIGHT - r) * S, (SUB_Y - r) * S, (RIGHT + r) * S, (SUB_Y + r) * S], 198, 270, fill=255, width=round(4.5 * S)))
    for value, dx, dy in (('100', 0, -42), ('25', 42, 0), ('50', 0, 43), ('75', -42, 0)):
        text(im, value, RIGHT + dx, SUB_Y + dy, 15, WHITE, FIRA)
    if steps is not None:
        text(im, str(steps), RIGHT, SUB_Y + 23, 16, ORANGE, FIRA)
    inner_shadow(im, SUB_R, RIGHT, SUB_Y, 3, 0.7)
    return im


def facets(im, shape, light, dark, cx=C, cy=C):
    """A ridge along the middle: one side takes the light, the other does not"""
    for side, (a, b) in ((-1, light), (1, dark)):
        half = ImageChops.multiply(stencil(poly(shape, cx, cy)), stencil(lambda d: d.rectangle([0 if side < 0 else cx * S, 0, cx * S if side < 0 else N, N], fill=255)))
        part = horizontal(cx - 8, cx, [(0, a), (1, b)]) if side < 0 else horizontal(cx, cx + 8, [(0, a), (1, b)])
        part = part.convert('RGBA'); part.putalpha(half); im.alpha_composite(part)


def small_hand(cx, deg, light, dark):
    im = layer()
    facets(im, [(-5.5, -13), (5.5, -13), (4, 14), (0, 54), (-4, 14)], light, dark, cx, SUB_Y)
    im = turn(im, deg, cx, SUB_Y)
    fill(im, radial(0, 6, [(0, (250, 250, 250)), (1, (92, 94, 96))], cx - 1.5, SUB_Y - 1.5), disc(3.8, cx, SUB_Y))
    circle(ImageDraw.Draw(im), 1.3, cx, SUB_Y, fill=(30, 30, 30))
    return im


def hand(length, width, stem, deg):
    im = layer(); w = width / 2
    shape = lambda g: [(-w - g, stem - g), (w + g, stem - g), (w + g, length - width + g * .4), (0, length + g * 1.6), (-w - g, length - width + g * .4)]
    # Blackened metal frame and stem with a ridge, then the luminous filling
    facets(im, [(-5, -16), (5, -16), (w + 1.8, stem), (-w - 1.8, stem)], ((34, 35, 37), (92, 94, 98)), ((26, 27, 29), (4, 4, 5)))
    facets(im, shape(2), ((128, 131, 135), (60, 62, 65)), ((38, 39, 41), (8, 8, 9)))
    fill(im, horizontal(C - w, C + w, [(0, (176, 202, 184)), (.22, (226, 242, 229)), (.5, (238, 250, 240)), (.52, (206, 226, 211)), (1, (158, 184, 167))]), poly(shape(0)))
    return turn(im, deg)


def plane_hand(deg):
    im = layer(); light, dark = ((255, 150, 84), (255, 116, 46)), ((232, 76, 20), (186, 54, 8))
    facets(im, [(-2, -34), (2, -34), (1.6, 118), (-1.6, 118)], ((70, 71, 74), (112, 114, 118)), ((30, 30, 32), (6, 6, 7)))
    for shape in ([(-1.6, 112), (1.6, 112), (0.7, 188), (-0.7, 188)], [(-13, 119), (13, 119), (13, 122), (2, 131), (-2, 131), (-13, 122)],
                  [(-6, 110), (6, 110), (6, 112.5), (0, 117), (-6, 112.5)], [(-3, 112), (3, 112), (3, 134), (0, 142), (-3, 134)]):
        facets(im, shape, light, dark)
    return turn(im, deg)


def cap(im):
    fill(im, radial(0, 13, [(0, (98, 100, 104)), (.6, (30, 31, 33)), (1, (6, 6, 7))], C - 3, C - 4), disc(8))
    fill(im, radial(0, 5, [(0, (255, 255, 255)), (1, (110, 112, 115))], C - 1, C - 1), disc(3))


def lower_text(date, port, tide):
    im = layer()
    text(im, port, C, 317, 14, WHITE, bold=0.2, spacing=1.2)
    text(im, tide, C, 335, 15, YELLOW, FIRA, spacing=0.4)
    box = lambda g: lambda d: d.rectangle([(C - 17 - g) * S, (358 - g) * S, (C + 17 + g) * S, (390 + g) * S], fill=255)
    fill(im, vertical(355, 393, [(0, (8, 8, 9)), (1, (128, 130, 133))]), box(2.4))
    fill(im, vertical(358, 390, [(0, (0, 0, 0)), (.3, (16, 16, 18)), (1, (34, 35, 37))]), box(0))
    text(im, date, C, 374, 28, WHITE, FIRA)
    return im


TIDE_HAND = ((255, 240, 120), (250, 216, 30)), ((222, 178, 6), (176, 136, 0))
STEPS_HAND = ((255, 160, 96), (255, 112, 44)), ((224, 72, 18), (176, 50, 8))
FULL = 240 / 204.5  # the dial fills the screen


def face(zoom=1, with_bezel=True):
    im = Image.new('RGBA', (N, N), (0, 0, 0, 255))
    parts = ([bezel()] if with_bezel else []) + [dial(), tide_subdial(), steps_subdial(7126), lower_text('16', 'BILBAO', 'BAJAMAR 14:19')]
    for part in parts:
        im.alpha_composite(part)
    hour, minute, second = 10, 9, 36
    for part, drop in ((small_hand(LEFT, 58, *TIDE_HAND), 2),
                       (small_hand(RIGHT, 256.5, *STEPS_HAND), 2),
                       (hand(112, 15, 46, (hour + minute / 60) * 30), 4), (hand(166, 13, 46, (minute + second / 60) * 6), 5), (plane_hand(second * 6), 6)):
        im.alpha_composite(D.shadow(part, drop, 0.75)); im.alpha_composite(part)
    cap(im)
    if zoom != 1:
        side = N / zoom; edge = (N - side) / 2
        im = im.resize((N, N), Image.LANCZOS, box=(edge, edge, edge + side, edge + side))
    return D.finish(im)


if __name__ == '__main__':
    a, b = face(), face(FULL, False)
    a.save('design/idea-a-bezel.png'); b.save('design/idea-b-full.png')
    both = Image.new('RGB', (SIZE * 2 + 16, SIZE), (60, 60, 62)); both.paste(a, (0, 0)); both.paste(b, (SIZE + 16, 0)); both.save('design/ideas.png')
