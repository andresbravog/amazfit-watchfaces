"""First idea of S-chrono Black, a black chronograph with tides, sun and steps.

Pictures only. It uses the drawing tools of Tidemaster.
Run from anywhere: python3 s-chrono-black/design/draw.py  (needs Pillow, numpy)
"""
import math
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
import explore as E  # noqa: E402
from draw import C, FIRA, S, SIZE, at, circle, layer, text, tick, turn  # noqa: E402
from explore import N, disc, facets, fill, horizontal, inner_shadow, poly, radial, sweep, vertical, xx, yy  # noqa: E402

WHITE, SOFT, DIM = (244, 244, 242), (196, 197, 198), (128, 130, 132)
SUB = 58
LEFT, RIGHT, BOTTOM = (144, 240), (336, 240), (240, 338)


def grey(tone):
    tone = np.clip(tone, 0, 255)
    return Image.fromarray(np.dstack([tone, tone, tone * 1.02]).clip(0, 255).astype('uint8'), 'RGB')


def maze():
    """Nested hexagons pressed into the dial, lit from the top left"""
    side = 74.0
    best = np.full(xx.shape, 1e9, 'float32')
    for row in range(-5, 6):
        for col in range(-5, 6):
            cx = C + (col + (row % 2) / 2) * side
            cy = C + row * side * math.sqrt(3) / 2
            dx, dy = np.abs(xx - cx), np.abs(yy - cy)
            best = np.minimum(best, np.maximum(dx, dx / 2 + dy * math.sqrt(3) / 2))
    wave = np.clip(np.abs((best % 9) - 4.5) - 1.2, 0, 2)
    relief = np.clip((wave - np.roll(wave, (3, 3), (0, 1))) * 26, -13, 13)
    light = np.clip(np.hypot(xx - 180, yy - 140) / 300, 0, 1)
    return grey(np.interp(light, [0, .5, 1], [40, 25, 13]) + relief)


def dial(port, tide):
    im = layer()
    fill(im, sweep([(0, (120, 122, 125)), (.2, (34, 35, 37)), (.5, (70, 72, 74)), (.75, (26, 27, 28)), (1, (120, 122, 125))]), disc(240))
    fill(im, vertical(0, SIZE, [(0, (26, 27, 28)), (.5, (12, 12, 13)), (1, (34, 35, 36))]), disc(237))
    d = ImageDraw.Draw(im)
    for i in range(300):
        if i % 5:
            tick(d, 232, 227, i * 1.2, 0.8, DIM)
    for m in range(60):
        if m % 5:
            tick(d, 232, 221, m * 6, 1.8, WHITE)
    for m in range(5, 65, 5):
        x, y = at(224.5, m * 6)
        angle = m * 6 if m <= 15 or m >= 45 else m * 6 - 180
        text(im, f'{m:02d}', x / S, y / S, 15, WHITE, FIRA, angle=angle)
    fill(im, maze(), disc(212))
    inner_shadow(im, 212, C, C, 5, 0.8)
    for h in range(12):
        low = 168 if h in (3, 6, 9) else 150
        w = 6.4 if h else 8.4
        mark = layer()
        facets(mark, [(-w, low), (w, low), (w, 207), (-w, 207)], ((150, 152, 155), (236, 237, 238)), ((120, 122, 125), (60, 62, 64)))
        fill(mark, horizontal(C - w + 1.6, C + w - 1.6, [(0, (255, 255, 255)), (.5, (246, 247, 247)), (.52, (222, 224, 225)), (1, (206, 208, 210))]),
             poly([(-w + 1.6, low + 1.6), (w - 1.6, low + 1.6), (w - 1.6, 205.4), (-w + 1.6, 205.4)]))
        mark = turn(mark, h * 30)
        im.alpha_composite(D.shadow(mark, 2.5, 0.9)); im.alpha_composite(mark)
    if port:
        text(im, port, C, 135, 19, WHITE, FIRA, spacing=1.2)
        text(im, tide, C, 158, 18, SOFT, FIRA, spacing=0.6)
    return im


def sunken(im, cx, cy, ring):
    fill(im, vertical(cy - SUB, cy + SUB, [(0, (5, 5, 6)), (.5, (44, 45, 46)), (1, (126, 128, 130))]), disc(SUB + 1.6, cx, cy))
    r = np.hypot(xx - cx, yy - cy)
    shine = 16 * np.abs(np.cos(np.arctan2(yy - cy, xx - cx) - math.radians(50))) ** 6
    fill(im, grey(11 + 4 * np.sin(r * 2 * math.pi / 1.5) + shine), disc(SUB, cx, cy))
    if ring:
        fill(im, sweep([(0, (150, 148, 143)), (.2, (92, 91, 88)), (.45, (126, 124, 120)), (.7, (78, 77, 75)), (1, (150, 148, 143))], cx, cy), disc(SUB, cx, cy, SUB - 9))
        fill(im, vertical(cy - 48, cy + 48, [(0, (0, 0, 0)), (1, (70, 71, 72))]), disc(SUB - 8, cx, cy, SUB - 9.4))


def labels(im, cx, cy, values, r=33, size=16):
    for value, dx, dy in zip(values, (0, 1, 0, -1), (-1, 0, 1, 0)):
        if value:
            text(im, value, cx + dx * r, cy + dy * r, size, WHITE, FIRA)


def tide_dial(high='HIGH', low='LOW'):
    im = layer(); cx, cy = LEFT; sunken(im, cx, cy, True); d = ImageDraw.Draw(im)
    for i in range(24):
        tick(d, SUB - 1.5, SUB - (8.5 if i % 6 == 0 else 6), i * 15, 2.2 if i % 6 == 0 else 1.1, WHITE if i % 6 == 0 else (24, 24, 25), cx, cy)
    half = lambda q: q.pieslice([(cx - 47.5) * S, (cy - 47.5) * S, (cx + 47.5) * S, (cy + 47.5) * S], 0, 180, fill=255)
    fill(im, vertical(cy, cy + 48, [(0, (66, 70, 74)), (.5, (38, 41, 44)), (1, (16, 17, 18))]), half)
    ImageDraw.Draw(im).line([((cx - 47) * S, cy * S), ((cx + 47) * S, cy * S)], fill=DIM, width=S)
    labels(im, cx, cy, (high, '', low, ''), 31, 16)
    inner_shadow(im, SUB, cx, cy, 3, 0.75)
    return im


def sun_ring(start, end, top, bottom):
    cx, cy = RIGHT; r = SUB - 0.5
    im = layer()
    fill(im, vertical(cy - SUB, cy + SUB, [(0, top), (1, bottom)]),
         lambda d: d.arc([(cx - r) * S, (cy - r) * S, (cx + r) * S, (cy + r) * S], start * 15 - 90, end * 15 - 90, fill=255, width=round(8.4 * S)))
    return im


def sun_tick(im, hour, color):
    big = hour % 6 == 0
    tick(ImageDraw.Draw(im), SUB - 1.5, SUB - (8.5 if big else 6), hour * 15, 2 if big else 1.1, color, *RIGHT)


def sun_dial():
    """24 hours, midnight at the top, with the whole ring at night"""
    im = layer(); cx, cy = RIGHT; sunken(im, cx, cy, True)
    im.alpha_composite(sun_ring(0, 24, (54, 55, 57), (34, 35, 36)))
    for hour in range(24):
        sun_tick(im, hour, WHITE)
    labels(im, cx, cy, ('24', '6', '12', '18'))
    inner_shadow(im, SUB, cx, cy, 3, 0.6)
    return im


def daylight(hours):
    """The light part of the ring, with noon at the top: the watch turns it"""
    return sun_ring(-hours / 2, hours / 2, (224, 224, 220), (224, 224, 220))


def day_tick(hour):
    """Marks are white at night and black by day"""
    im = layer(); sun_tick(im, hour, (20, 20, 21))
    return im


def sun_shade():
    im = layer(); inner_shadow(im, SUB, *RIGHT, 3, 0.6)
    return im


def steps_dial(steps):
    im = layer(); cx, cy = BOTTOM; sunken(im, cx, cy, False); d = ImageDraw.Draw(im)
    for i in range(40):
        big = i % 10 == 0
        tick(d, SUB - 2.5, SUB - (11 if big else 7.5), i * 9, 2.2 if big else 1.1, WHITE, cx, cy)
    labels(im, cx, cy, ('100', '25', '50', '75'), 35, 15)
    if steps is not None:
        text(im, str(steps), cx, cy + 18, 14, SOFT, FIRA)
    inner_shadow(im, SUB, cx, cy, 3, 0.75)
    return im


def small_hand(center, deg):
    im = layer(); cx, cy = center
    facets(im, [(-2.4, -13), (2.4, -13), (1.9, 30), (0, 46), (-1.9, 30)], ((255, 255, 255), (240, 241, 241)), ((206, 208, 210), (150, 152, 155)), cx, cy)
    im = turn(im, deg, cx, cy)
    fill(im, radial(0, 7, [(0, (236, 236, 234)), (.5, (120, 121, 122)), (1, (40, 41, 42))], cx - 1.5, cy - 1.5), disc(4.8, cx, cy))
    circle(ImageDraw.Draw(im), 1.4, cx, cy, fill=(20, 20, 21))
    return im


def hand(length, width, deg):
    im = layer(); w = width / 2
    facets(im, [(-8, -24), (8, -24), (w + 1.5, 46), (-w - 1.5, 46)], ((112, 109, 105), (176, 172, 166)), ((98, 95, 91), (50, 49, 47)))
    facets(im, [(-w - 1.5, 45), (w + 1.5, 45), (w * .62 + 1.4, length - 12), (0, length + 2), (-w * .62 - 1.4, length - 12)], ((110, 112, 114), (196, 198, 200)), ((84, 86, 88), (34, 35, 36)))
    facets(im, [(-w, 47), (w, 47), (w * .62, length - 13), (0, length - 1), (-w * .62, length - 13)], ((246, 247, 247), (255, 255, 255)), ((222, 224, 226), (186, 188, 191)))
    return turn(im, deg)


def second_hand(deg):
    im = layer()
    facets(im, [(-3.4, -46), (3.4, -46), (2.2, -8), (1.3, 120), (0.6, 208), (-0.6, 208), (-1.3, 120), (-2.2, -8)], ((255, 255, 255), (250, 250, 250)), ((214, 216, 218), (160, 162, 165)))
    return turn(im, deg)


def cap(im):
    fill(im, radial(0, 15, [(0, (214, 210, 204)), (.5, (120, 117, 112)), (1, (44, 43, 42))], C - 3, C - 4), disc(9.5))
    fill(im, radial(0, 6, [(0, (255, 255, 255)), (1, (120, 121, 122))], C - 1, C - 1), disc(4))


def date_window(day=None):
    im = layer(); x, y = at(146, 135); x, y = x / S, y / S
    fill(im, vertical(y - 19, y + 19, [(0, (6, 6, 7)), (1, (150, 152, 154))]), disc(18.5, x, y))
    fill(im, vertical(y - 17, y + 17, [(0, (0, 0, 0)), (1, (30, 31, 32))]), disc(16.6, x, y))
    if day:
        text(im, day, x, y, 23, WHITE, FIRA)
    return im


def aod_hand(length, width):
    im = layer(); w = width / 2
    d = ImageDraw.Draw(im)
    d.line([(C * S, C * S), (C * S, (C - 46) * S)], fill=(84, 85, 86), width=4 * S)
    fill(im, Image.new('RGB', im.size, (176, 178, 180)), poly([(-w, 46), (w, 46), (w * .62, length - 12), (0, length), (-w * .62, length - 12)]))
    return im


def aod_marks():
    im = layer()
    for h in range(12):
        tick(ImageDraw.Draw(im), 207, 186, h * 30, 5, (118, 120, 122))
    return im


def face():
    im = Image.new('RGBA', (N, N), (0, 0, 0, 255))
    for part in (dial('BILBAO', 'LOW TIDE 14:19'), date_window('16'), steps_dial(7126), tide_dial(), sun_dial(), turn(daylight(9), 13.1 * 15, *RIGHT), *map(day_tick, range(9, 18)), sun_shade()):
        im.alpha_composite(part)
    hour, minute, second = 10, 9, 36
    for part, drop in ((small_hand(LEFT, 58), 2), (small_hand(RIGHT, (hour + minute / 60) * 15), 2), (small_hand(BOTTOM, 256.5), 2),
                       (hand(128, 14, (hour + minute / 60) * 30), 4), (hand(196, 12, (minute + second / 60) * 6), 5), (second_hand(second * 6), 6)):
        im.alpha_composite(D.shadow(part, drop, 0.8)); im.alpha_composite(part)
    cap(im)
    return D.finish(im)


if __name__ == '__main__':
    face().save(HERE / 'preview.png')
