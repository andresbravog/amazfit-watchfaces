"""Design of C-Chrono BM, a chronograph with a grainy green dial and colour blocks.

It uses the drawing tools of TideMaster. export.py cuts it for the watch.
Run from anywhere: python3 c-chrono-bm/design/draw.py  (needs Pillow, numpy)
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
from draw import C, FIRA, JOST, S, SIZE, circle, layer, text, tick, turn  # noqa: E402
from explore import N, disc, facets, fill, inner_shadow, poly, radial, sweep, vertical, xx, yy  # noqa: E402

WHITE, CREAM, INK = (248, 248, 245), (238, 229, 205), (22, 22, 23)
YELLOW, WINE, BLUE, BROWN, BLACK = (246, 178, 8), (124, 18, 42), (14, 152, 222), (98, 52, 44), (24, 25, 28)
ORANGE = ((255, 140, 66), (255, 112, 32)), ((240, 88, 16), (204, 66, 8))
SILVER = [(0, (250, 250, 250)), (.18, (150, 153, 156)), (.35, (226, 228, 230)), (.5, (120, 123, 126)), (.68, (205, 207, 210)), (.85, (246, 247, 248)), (1, (250, 250, 250))]
DIAL, RING = 187, 206  # outer radius of the green and of the cream ring
LEFT, RIGHT, DATE = (131, 242), (349, 242), (240, 405)
SUB = 60
SPEEDS = (60, 65, 70, 75, 80, 85, 90, 100, 110, 120, 130, 140, 150, 160, 180, 200, 225, 250, 300, 400)


def grain():
    """Green lacquer full of tiny sparks, black towards the edge"""
    rng = np.random.default_rng(7)
    def noise(cells):
        small = Image.fromarray(rng.integers(0, 256, (cells, cells), 'uint8').astype('uint8'), 'L')
        return np.asarray(small.resize((N, N), Image.BICUBIC)).astype(float) / 255
    fine, sparks = noise(SIZE), noise(SIZE * 3 // 4)
    r = np.hypot(xx - C, yy - C)
    stops = [0, 70, 125, 160, DIAL]
    rgb = [np.interp(r, stops, v) for v in ((14, 10, 8, 12, 10), (140, 122, 72, 30, 14), (98, 86, 54, 26, 14))]
    light = .58 + .84 * fine
    glow = np.clip((sparks - .78) / .22, 0, 1) * np.interp(r, [0, 120, DIAL], [60, 70, 78])
    return Image.fromarray(np.dstack([c * light + glow * k for c, k in zip(rgb, (.55, 1, .85))]).clip(0, 255).astype('uint8'), 'RGB')


def ring_text(im, value, r, deg, size, spacing=0):
    """Follows the ring; upside down in the lower half, to be read"""
    low = 100 < deg % 360 < 265
    x, y = C + r * np.sin(np.radians(deg)), C - r * np.cos(np.radians(deg))
    text(im, value, x, y, size, WHITE, FIRA, angle=deg + (180 if low else 0), spacing=spacing)


def baton(im, deg, r1, r2, width, shift=0):
    part = layer(); w = width / 2
    fill(part, Image.new('RGB', part.size, (70, 74, 76)), poly([(shift - w - 1.3, r1 - 1.3), (shift + w + 1.3, r1 - 1.3), (shift + w + 1.3, r2 + 1.3), (shift - w - 1.3, r2 + 1.3)]))
    fill(part, Image.new('RGB', part.size, (212, 215, 217)), poly([(shift - w - .4, r1 - .4), (shift + w + .4, r1 - .4), (shift + w + .4, r2 + .4), (shift - w - .4, r2 + .4)]))
    fill(part, Image.new('RGB', part.size, (253, 253, 250)), poly([(shift - w + .7, r1 + .7), (shift + w - .7, r1 + .7), (shift + w - .7, r2 - .7), (shift - w + .7, r2 - .7)]))
    part = turn(part, deg)
    im.alpha_composite(D.shadow(part, 2, .55)); im.alpha_composite(part)


def dial(port='', tide='', steps=''):
    im = layer()
    fill(im, sweep(SILVER), disc(240))
    fill(im, vertical(0, SIZE, [(0, (34, 33, 34)), (1, (12, 12, 13))]), disc(236))
    for speed in SPEEDS:
        ring_text(im, str(speed), 221, 3600 / speed * 6, 14.5, .2)
    for i, letter in enumerate('TACHYMETER'):
        ring_text(im, letter, 221, 13 + i * 3.35, 14)
    fill(im, Image.new('RGB', im.size, CREAM), disc(RING))
    d = ImageDraw.Draw(im)
    for speed in SPEEDS:
        tick(d, RING + 3, DIAL - 1, 3600 / speed * 6, 1.8, INK)
    fill(im, Image.new('RGB', im.size, (12, 46, 34)), disc(DIAL + 2))
    fill(im, grain(), disc(DIAL))
    inner_shadow(im, DIAL, C, C, 4, .5)
    d = ImageDraw.Draw(im)
    for m in range(60):
        if m % 5:
            tick(d, DIAL - 2, DIAL - 11, m * 6, 1.5, (226, 230, 228))
    for h in range(1, 12):
        if h in (3, 9):
            baton(im, h * 30, DIAL - 11, DIAL - 2, 6)
        elif h != 6:
            baton(im, h * 30, DIAL - 48, DIAL - 5, 9)
    for side in (-1, 1):
        baton(im, 0, DIAL - 51, DIAL - 3, 10, side * 7.6)
    if port:
        text(im, port, C, 137, 19, WHITE, FIRA, spacing=1.2)
        text(im, tide, C, 160, 18, WHITE, FIRA, spacing=.6)
    if steps:
        text(im, steps, C, 322, 18, WHITE, FIRA, spacing=.6)
    return im


def cushion(cx, cy, size):
    return (np.abs((xx - cx) / size) ** 3 + np.abs((yy - cy) / (size * .97)) ** 3) <= 1


def blocks(center, top_left, top_right, low_left, low_right):
    im = layer(); cx, cy = center
    def paste(array, where):
        part = Image.fromarray(array.clip(0, 255).astype('uint8'), 'RGB').convert('RGBA')
        part.putalpha(Image.fromarray((where * 255).astype('uint8'), 'L')); im.alpha_composite(part)
    flat = lambda color: np.ones((N, N, 1)) * np.array(color, float)
    paste(flat((6, 58, 40)), cushion(cx, cy, SUB + 3.2))
    paste(flat((16, 122, 84)), cushion(cx, cy, SUB + 2))
    r = np.hypot(xx - cx, yy - cy)
    groove = (1 + .045 * np.sin(r * 2 * np.pi / 2.4))[..., None]
    west, north = (xx < cx)[..., None], (yy < cy)[..., None]
    colors = np.where(north, np.where(west, flat(top_left), flat(top_right)), np.where(west, flat(low_left), flat(low_right)))
    paste(colors * groove, cushion(cx, cy, SUB))
    return im


def cushion_tick(d, center, deg, length, width, color):
    """Ends at the edge of the cushion"""
    a = np.radians(deg); x, y = abs(np.sin(a)), abs(np.cos(a))
    edge = (x ** 3 + (y / .97) ** 3) ** (-1 / 3) * SUB
    tick(d, edge - 3, edge - 3 - length, deg, width, color, *center)


def tide_dial(high='HIGH', low='LOW'):
    im = blocks(LEFT, YELLOW, WINE, BLUE, BLUE); d = ImageDraw.Draw(im)
    for i in range(24):
        cushion_tick(d, LEFT, i * 15, 10 if i % 6 == 0 else 7, 2 if i % 6 == 0 else 1.4, WHITE)
    text(im, high, LEFT[0], LEFT[1] - 31, 17, WHITE, FIRA, spacing=.6)
    text(im, low, LEFT[0], LEFT[1] + 31, 17, WHITE, FIRA, spacing=.6)
    return im


def sun_dial():
    im = blocks(RIGHT, CREAM, CREAM, BROWN, BLACK); d = ImageDraw.Draw(im); cx, cy = RIGHT
    for hour in range(24):
        top = hour < 6 or hour > 18
        cushion_tick(d, RIGHT, hour * 15, 10 if hour % 8 == 0 else 7, 2 if hour % 8 == 0 else 1.4, INK if top else WHITE)
    text(im, '24', cx, cy - 31, 20, INK, JOST, bold=.35)
    text(im, '8', cx + 30, cy + 17, 20, WHITE, JOST, bold=.35)
    text(im, '16', cx - 28, cy + 17, 20, WHITE, JOST, bold=.35)
    return im


BAND = SUB + 5.5  # outer edge of the yellow border, around the cushion
FRAME = 80  # radius that the turning light stays inside


def daylight(hours):
    """Light for the border, with noon at the top: the watch turns it"""
    cx, cy = RIGHT
    r = np.hypot(xx - cx, yy - cy)
    angle = np.abs(np.degrees(np.arctan2(xx - cx, cy - yy)))
    im = Image.new('RGBA', (N, N), YELLOW + (255,))
    im.putalpha(Image.fromarray((((r > 56) & (r < FRAME - 2) & (angle <= hours * 7.5)) * 255).astype('uint8'), 'L'))
    return im


def day_frame(background):
    """What surrounds the border, to cover the rest of the light"""
    im = background.copy(); cx, cy = RIGHT
    band = cushion(cx, cy, BAND) & ~cushion(cx, cy, SUB)
    inside = np.hypot(xx - cx, yy - cy) < FRAME
    im.putalpha(Image.fromarray(((inside & ~band) * 255).astype('uint8'), 'L'))
    return im


def date_window(day=None):
    im = layer(); x, y = DATE
    def box(w, h, paint):
        fill(im, paint, lambda d: d.rectangle([(x - w) * S, (y - h) * S, (x + w) * S, (y + h) * S], fill=255))
    box(21, 23, Image.new('RGB', im.size, (40, 42, 43)))
    box(20, 22, vertical(y - 22, y + 22, [(0, (120, 123, 124)), (.5, (196, 198, 198)), (1, (240, 241, 240))]))
    box(15.5, 17.5, vertical(y - 17, y + 17, [(0, (214, 215, 214)), (.25, (248, 248, 246)), (1, (254, 254, 252))]))
    if day:
        text(im, day, x, y, 27, INK, FIRA)
    return im


def small_hand(center, deg):
    """White needle with a dark edge, so that it is seen on every colour"""
    im = layer(); cx, cy = center
    fill(im, Image.new('RGB', im.size, (20, 20, 22)), poly([(-3.8, -13), (3.8, -13), (2.4, 49), (-2.4, 49)], cx, cy))
    fill(im, Image.new('RGB', im.size, WHITE), poly([(-2.7, -12), (2.7, -12), (1.3, 48), (-1.3, 48)], cx, cy))
    im = turn(im, deg, cx, cy); d = ImageDraw.Draw(im)
    circle(d, 6.8, cx, cy, fill=(20, 20, 22)); circle(d, 5.7, cx, cy, fill=WHITE); circle(d, 2, cx, cy, fill=(96, 98, 100))
    return im


HOUR, MINUTE = (111, 7.2, 41, 101), (186, 6.6, 56, 176)
TAIL = 43


def outline(length, width, grow=0):
    w = width + grow
    return [(-w - .8, -TAIL - grow), (w + .8, -TAIL - grow), (w, length - 9), (w * .28, length + grow), (-w * .28, length + grow), (-w, length - 9)]


def inlay(w, start, end):
    return [(-w, start), (w, start), (w, end - 2), (w * .45, end + 2), (-w * .45, end + 2), (-w, end - 2)]


def metal_hand(shape, deg):
    """Dark polished steel with light edges; white only in the outer half"""
    length, width, start, end = shape
    im = layer()
    fill(im, Image.new('RGB', im.size, (16, 17, 18)), poly(outline(length, width, .9)))
    facets(im, outline(length, width), ((236, 238, 240), (168, 172, 175)), ((120, 124, 128), (190, 194, 197)))
    facets(im, [(-width + 1.9, -TAIL + 1.5), (width - 1.9, -TAIL + 1.5), (width - 1.9, length - 10), (0, length - 4), (-width + 1.9, length - 10)], ((30, 31, 33), (64, 66, 69)), ((40, 42, 44), (20, 21, 23)))
    fill(im, Image.new('RGB', im.size, (253, 253, 249)), poly(inlay(width - 2.9, start, end)))
    return turn(im, deg)


def second_hand(deg):
    im = layer()
    facets(im, [(-3.4, -47), (3.4, -47), (2.8, 0), (1.2, 190), (-1.2, 190), (-2.8, 0)], *ORANGE)
    return turn(im, deg)


def cap(im):
    fill(im, radial(0, 10, [(0, (255, 146, 72)), (1, (226, 82, 14))], C - 2, C - 2), disc(10))
    circle(ImageDraw.Draw(im), 3, fill=(96, 52, 30))
    circle(ImageDraw.Draw(im), 2, fill=(208, 204, 200))


def aod_marks():
    """Always on screen: black, to spare the battery"""
    im = layer()
    for h in range(12):
        for shift in ((-5, 5) if h == 0 else (0,)):
            part = layer()
            fill(part, Image.new('RGB', im.size, (112, 116, 114)), poly([(shift - 1.6, DIAL - 34), (shift + 1.6, DIAL - 34), (shift + 1.6, DIAL - 8), (shift - 1.6, DIAL - 8)]))
            im.alpha_composite(turn(part, h * 30))
    return im


def aod_hand(shape, deg=0):
    """Dim metal and a brighter inlay: few lit pixels, easy to read"""
    length, width, start, end = shape
    im = layer()
    fill(im, Image.new('RGB', im.size, (92, 97, 98)), poly(outline(length, width)))
    fill(im, Image.new('RGB', im.size, (24, 26, 26)), poly([(-width + 1.6, -TAIL + 1.6), (width - 1.6, -TAIL + 1.6), (width - 1.6, length - 10), (0, length - 4), (-width + 1.6, length - 10)]))
    fill(im, Image.new('RGB', im.size, (206, 210, 208)), poly(inlay(width - 2.9, start, end)))
    return turn(im, deg)


def face(sunrise=8.6, sunset=17.6):
    im = Image.new('RGBA', (N, N), (0, 0, 0, 255))
    for part in (dial('BILBAO', 'LOW TIDE 14:19', '7126 STEPS'), tide_dial(), sun_dial(), date_window('16')):
        im.alpha_composite(part)
    frame = day_frame(im)
    im.alpha_composite(turn(daylight(sunset - sunrise), (sunrise + sunset) / 2 * 15, *RIGHT)); im.alpha_composite(frame)
    hour, minute, second = 10, 9, 36
    for part, drop in ((small_hand(LEFT, 58), 2), (small_hand(RIGHT, (hour + minute / 60) * 15), 2),
                       (metal_hand(HOUR, (hour + minute / 60) * 30), 4), (metal_hand(MINUTE, (minute + second / 60) * 6), 5), (second_hand(second * 6), 6)):
        im.alpha_composite(D.shadow(part, drop, .6)); im.alpha_composite(part)
    cap(im)
    return D.finish(im)


if __name__ == '__main__':
    face().save(HERE / 'preview.png')
