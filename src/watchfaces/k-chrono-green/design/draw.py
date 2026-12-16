"""Design of K-Chrono Green, a light chronograph with a textured centre.

It uses the drawing tools of TideMaster. export.py cuts it for the watch.
Run from anywhere: python3 k-chrono-green/design/draw.py  (needs Pillow, numpy)
"""
import os
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = Path(__file__).resolve().parent
TIDEMASTER = HERE.parents[1] / 'tidemaster'
os.chdir(TIDEMASTER)
sys.path.insert(0, str(TIDEMASTER / 'design'))
import draw as D  # noqa: E402
from draw import C, FIRA, S, SIZE, circle, layer, text, tick, turn  # noqa: E402
from explore import N, disc, facets, fill, inner_shadow, poly, radial, sweep, vertical, xx, yy  # noqa: E402

INK, GREY, WHITE, RED = (24, 25, 27), (92, 95, 99), (250, 250, 248), (226, 38, 28)
SILVER = [(0, (250, 250, 250)), (.18, (150, 153, 156)), (.35, (226, 228, 230)), (.5, (120, 123, 126)), (.68, (205, 207, 210)), (.85, (246, 247, 248)), (1, (250, 250, 250))]
CENTRE, SUB = 150, 63
LEFT, RIGHT, DATE = (142, 240), (338, 240), (240, 350)
# Top, middle and bottom of the textured centre
GREEN = ((30, 138, 74), (16, 122, 104), (14, 92, 128))


def pyramids(colors, size=7.0):
    """Small pyramids pressed into the metal, lit from the top left"""
    u, v = (xx % size) / size - .5, (yy % size) / size - .5
    flat = np.abs(u) > np.abs(v)
    light = np.where(flat, np.where(u < 0, 1.16, .74), np.where(v < 0, 1.42, .52))
    light = light * (1.12 - np.hypot(xx - 200, yy - 170) / 620)
    t = np.clip((yy - (C - CENTRE)) / (2 * CENTRE), 0, 1)
    rgb = [np.interp(t, [0, .5, 1], [c[i] for c in colors]) * light for i in range(3)]
    return Image.fromarray(np.dstack(rgb).clip(0, 255).astype('uint8'), 'RGB')


def dial(colors=GREEN, port='', tide=''):
    im = layer()
    fill(im, sweep(SILVER), disc(240))
    fill(im, vertical(0, SIZE, [(0, (40, 41, 43)), (1, (14, 14, 15))]), disc(235))
    d = ImageDraw.Draw(im)
    for i in range(300):
        if i % 5:
            tick(d, 231, 225, i * 1.2, .8, (190, 191, 192))
    for m in range(60):
        big = m % 5 == 0
        tick(d, 231, 215 if big else 220, m * 6, 3.4 if big else 1.6, WHITE)
    fill(im, radial(0, 212, [(0, (255, 255, 253)), (.8, (247, 247, 243)), (1, (226, 227, 224))]), disc(212))
    inner_shadow(im, 212, C, C, 4, .5)
    d = ImageDraw.Draw(im)
    for h in range(12):
        tick(d, 206, 178, h * 30, 4.2, INK)
    fill(im, sweep(SILVER), disc(CENTRE + 4))
    fill(im, pyramids(colors), disc(CENTRE))
    quiet(im)
    inner_shadow(im, CENTRE, C, C, 5, .6)
    if port:
        text(im, port, C, 135, 19, WHITE, FIRA, spacing=1.2)
        text(im, tide, C, 158, 18, WHITE, FIRA, spacing=.6)
    return im


def quiet(im):
    """Calms and darkens the texture behind the port and the tide, so that they can be read"""
    far = np.maximum(np.abs(xx - C) - 62, 0) ** 2 + (np.maximum(np.abs(yy - 147) - 9, 0) * 1.6) ** 2
    strength = np.exp(-far / (2 * 17 ** 2))
    flat = im.filter(ImageFilter.GaussianBlur(5 * S)).point(lambda v: int(v * .64))
    flat.putalpha(Image.fromarray((strength * 190).astype('uint8'), 'L'))
    inside = layer(); fill(inside, flat.convert('RGB'), disc(CENTRE))
    inside.putalpha(Image.fromarray(np.minimum(np.asarray(inside.getchannel('A')), np.asarray(flat.getchannel('A')))))
    im.alpha_composite(inside)


def sunken(center):
    im = layer(); cx, cy = center
    fill(im, sweep(SILVER, cx, cy), disc(SUB + 3.5, cx, cy))
    r = np.hypot(xx - cx, yy - cy); angle = np.arctan2(yy - cy, xx - cx)
    tone = 238 + 5 * np.sin(r * 2 * np.pi / 2.2) + 12 * np.cos(2 * (angle + .9))
    fill(im, Image.fromarray(np.dstack([tone, tone, tone - 4]).clip(0, 255).astype('uint8'), 'RGB'), disc(SUB, cx, cy))
    inner_shadow(im, SUB, cx, cy, 3, .5)
    return im


def tide_dial(high='HIGH', low='LOW'):
    im = sunken(LEFT); cx, cy = LEFT; d = ImageDraw.Draw(im)
    for i in range(24):
        big = i % 6 == 0
        tick(d, SUB - 3, SUB - (13 if big else 9), i * 15, 2.4 if big else 1.2, INK, cx, cy)
    text(im, high, cx, cy - 33, 16, INK, FIRA)
    text(im, low, cx, cy + 33, 16, INK, FIRA)
    return im


def steps_dial(steps=None):
    im = sunken(RIGHT); cx, cy = RIGHT; d = ImageDraw.Draw(im)
    for i in range(40):
        big = i % 10 == 0
        tick(d, SUB - 3, SUB - (11 if big else 8), i * 9, 2.4 if big else 1.2, INK, cx, cy)
    for value, dx, dy in (('100', 0, -1), ('25', 1, 0), ('50', 0, 1), ('75', -1, 0)):
        text(im, value, cx + dx * 39, cy + dy * 41, 15, INK, FIRA)
    if steps is not None:
        text(im, str(steps), cx, cy + 22, 16, GREY, FIRA)
    return im


def date_window(day=None):
    im = layer(); x, y = DATE
    fill(im, sweep(SILVER, x, y), disc(19.5, x, y))
    fill(im, vertical(y - 17, y + 17, [(0, (226, 227, 224)), (.3, (250, 250, 247)), (1, (255, 255, 253))]), disc(17, x, y))
    if day:
        text(im, day, x, y, 23, INK, FIRA)
    return im


def small_hand(center, deg, light, dark):
    """A thin needle with a round hub and a wide, straight tail"""
    im = layer(); cx, cy = center
    facets(im, [(-5, -27), (5, -27), (3, -4), (2.8, 4), (.7, 49), (-.7, 49), (-2.8, 4), (-3, -4)], light, dark, cx, cy)
    im = turn(im, deg, cx, cy)
    circle(ImageDraw.Draw(im), 6.4, cx, cy, fill=dark[0])
    circle(ImageDraw.Draw(im), 5.4, cx, cy, fill=light[1])
    fill(im, radial(0, 4, [(0, (255, 255, 255)), (1, (90, 92, 95))], cx - 1, cy - 1), disc(2.4, cx, cy))
    return im


RED_FACETS = ((255, 92, 78), (240, 48, 36)), ((214, 30, 22), (166, 18, 14))
GREY_FACETS = ((150, 153, 157), (116, 119, 123)), ((92, 95, 99), (62, 64, 68))
STEEL_FACETS = ((255, 255, 255), (222, 224, 227)), ((168, 171, 175), (104, 107, 111))


LUME = (252, 252, 249)
# Outlines: wide near the axis, pointed at both ends. Then the white inlay
HOUR = ([(0, -42), (13, 12), (7, 78), (22, 66), (0, 121), (-22, 66), (-7, 78), (-13, 12)],
        [(0, 81), (15.2, 73.4), (0, 111.5), (-15.2, 73.4)])
MINUTE = ([(0, -50), (11.5, 16), (0, 197), (-11.5, 16)],
          [(-6.2, 24), (6.2, 24), (1.2, 140), (-1.2, 140)])


def metal_hand(shape, deg):
    """Polished metal with a dark edge, so that it stands out on white"""
    outline, inlay = shape
    metal = layer()
    facets(metal, outline, *STEEL_FACETS)
    im = Image.new('RGBA', metal.size, (58, 61, 65, 0))
    im.putalpha(metal.getchannel('A').filter(ImageFilter.MaxFilter(2 * S + 1)))
    im.alpha_composite(metal)
    edge = layer()
    fill(edge, Image.new('RGB', im.size, (132, 136, 140)), poly(inlay))
    edge.putalpha(edge.getchannel('A').filter(ImageFilter.MaxFilter(S // 2 * 2 + 1)))
    im.alpha_composite(edge)
    fill(im, Image.new('RGB', im.size, LUME), poly(inlay))
    return turn(im, deg)


def hour_hand(deg):
    return metal_hand(HOUR, deg)


def minute_hand(deg):
    return metal_hand(MINUTE, deg)


def second_hand(deg):
    im = layer()
    facets(im, [(-5, -66), (5, -66), (3.2, -6), (2.8, 8), (.7, 222), (-.7, 222), (-2.8, 8), (-3.2, -6)], *RED_FACETS)
    return turn(im, deg)


def cap(im):
    circle(ImageDraw.Draw(im), 9, fill=RED)
    fill(im, radial(0, 8, [(0, (255, 255, 255)), (.6, (190, 192, 195)), (1, (96, 98, 102))], C - 1.5, C - 1.5), disc(4.6))


def aod_marks():
    """Always on screen: black, to spare the battery"""
    im = layer(); d = ImageDraw.Draw(im)
    for h in range(12):
        tick(d, 206, 182, h * 30, 3, (112, 116, 118))
    return im


def aod_hand(shape, deg=0):
    """Dim metal and a brighter inlay: few lit pixels, easy to read"""
    im = layer()
    for outline, tone in zip(shape, ((104, 109, 111), (206, 210, 210))):
        fill(im, Image.new('RGB', im.size, tone), poly(outline))
    return turn(im, deg)


def face(colors=GREEN):
    im = Image.new('RGBA', (N, N), (0, 0, 0, 255))
    for part in (dial(colors, 'BILBAO', 'LOW TIDE 14:19'), tide_dial(), steps_dial(7126), date_window('16')):
        im.alpha_composite(part)
    hour, minute, second = 10, 9, 36
    for part, drop in ((small_hand(LEFT, 58, *RED_FACETS), 2), (small_hand(RIGHT, 256.5, *GREY_FACETS), 2),
                       (hour_hand((hour + minute / 60) * 30), 4), (minute_hand((minute + second / 60) * 6), 5), (second_hand(second * 6), 6)):
        im.alpha_composite(D.shadow(part, drop, .5)); im.alpha_composite(part)
    cap(im)
    return D.finish(im)


if __name__ == '__main__':
    face().save(HERE / 'preview.png')
