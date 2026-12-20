"""Design of V-Chrono Orange, a racing chronograph with three dials.

It uses the drawing tools of TideMaster. export.py cuts it for the watch.
Run from anywhere: python3 v-chrono-orange/design/draw.py  (needs Pillow, numpy)
"""
import os
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
TIDEMASTER = HERE.parents[1] / 'tidemaster'
os.chdir(TIDEMASTER)
sys.path.insert(0, str(TIDEMASTER / 'design'))
import draw as D  # noqa: E402
from draw import C, FIRA, JOST, S, SIZE, circle, layer, text, tick, turn  # noqa: E402
from explore import N, disc, facets, fill, inner_shadow, poly, radial, sweep, vertical, xx, yy  # noqa: E402

WHITE, INK, GREY = (250, 250, 247), (20, 20, 22), (92, 93, 90)
ORANGE, PEACH, CREAM, YELLOW = (255, 62, 14), (255, 204, 160), (236, 230, 204), (255, 206, 48)
SILVER = [(0, (250, 250, 250)), (.18, (150, 153, 156)), (.35, (226, 228, 230)), (.5, (120, 123, 126)), (.68, (205, 207, 210)), (.85, (246, 247, 248)), (1, (250, 250, 250))]
DIAL, SUB, INNER = 203, 71, 61  # radius of the orange, of the small dials and of their centres
LEFT, RIGHT, BOTTOM, DATE = (119, 241), (361, 241), (240, 365), (353, 353)


def plain(color):
    return Image.new('RGB', (N, N), color)


def box(x1, y1, x2, y2):
    """y goes up, like the hands"""
    return poly([(x1, y1), (x2, y1), (x2, y2), (x1, y2)])


def dial(port='', tide=''):
    im = layer()
    fill(im, sweep(SILVER), disc(240))
    fill(im, vertical(0, SIZE, [(0, (30, 31, 34)), (1, (14, 14, 16))]), disc(236.5))
    # Cream blocks between the numbers, split by a black line
    angle = np.degrees(np.arctan2(xx - C, C - yy)) % 30
    r = np.hypot(xx - C, yy - C)
    block = (angle > 6.6) & (angle < 23.4) & (r > 216.5) & (r < 234)
    gap = (np.abs((angle + 3) % 6 - 3) < .22) | ((np.abs(r - 225.2) < .7) & (np.abs(angle - 15) < 8.4))
    cream = plain(CREAM).convert('RGBA'); cream.putalpha(Image.fromarray(((block & ~gap) * 255).astype('uint8'), 'L'))
    im.alpha_composite(cream)
    d = ImageDraw.Draw(im)
    for i in range(300):
        if i % 25:
            tick(d, 213.5 if i % 5 == 0 else 211, DIAL, i * 1.2, 1.3 if i % 5 == 0 else .8, (232, 234, 234))
    for m in range(5, 61, 5):
        deg = m * 6; low = 95 < deg < 265; a = np.radians(deg)
        text(im, f'{m:02}', C + 223.5 * np.sin(a), C - 223.5 * np.cos(a), 16.5, WHITE, FIRA, angle=deg + (180 if low else 0), spacing=.4)
        tick(d, 214, DIAL, deg, 2.6, WHITE)
    fill(im, radial(0, DIAL, [(0, (255, 70, 18)), (.7, ORANGE), (1, (244, 50, 8))]), disc(DIAL))
    inner_shadow(im, DIAL, C, C, 3, .35)
    for h in (1, 2, 4, 5, 7, 8, 10, 11, 12):
        marker(im, h)
    if port:
        text(im, port, C, 131, 19, INK, FIRA, bold=.25, spacing=1.2)
        text(im, tide, C, 154, 18, INK, FIRA, bold=.25, spacing=.6)
    return im


def marker(im, hour):
    """A silver bar with a white inlay; two joined at 12"""
    part = layer()
    r1, r2 = (151 if hour in (11, 12, 1) else 159), 196
    wide = 14.5 if hour == 12 else 7
    fill(part, plain((96, 98, 101)), box(-wide - .7, r1 - .7, wide + .7, r2 + .7))
    fill(part, plain((206, 209, 212)), box(-wide, r1, wide, r2))
    for x in ((-7.2, 7.2) if hour == 12 else (0,)):
        fill(part, plain((158, 161, 165)), box(x - 3.6, r1, x + 3.6, r2 - 5))
        fill(part, plain((253, 253, 250)), box(x - 2.8, r1, x + 2.8, r2 - 6))
    if hour == 12:
        fill(part, plain((120, 123, 127)), box(-.6, r1, .6, r2))
    part = turn(part, hour * 30)
    im.alpha_composite(D.shadow(part, 2, .45)); im.alpha_composite(part)


def sunken(center, count, centre):
    """Peach ring with black marks around a grooved centre"""
    im = layer(); cx, cy = center
    fill(im, plain((206, 40, 4)), disc(SUB + 1, cx, cy))
    fill(im, plain(PEACH), disc(SUB, cx, cy))
    d = ImageDraw.Draw(im)
    for i in range(count):
        tick(d, SUB - 1.5, INNER, i * 360 / count, 1.5, INK, cx, cy)
    r = np.hypot(xx - cx, yy - cy)
    groove = (1 + .05 * np.sin(r * 2 * np.pi / 2.4))[..., None]
    fill(im, Image.fromarray((centre * groove).clip(0, 255).astype('uint8'), 'RGB'), disc(INNER, cx, cy))
    inner_shadow(im, INNER, cx, cy, 2, .4)
    return im


def flat(color):
    return np.ones((N, N, 1)) * np.array(color, float)


def tide_dial(high='HIGH', low='LOW'):
    cx, cy = LEFT
    im = sunken(LEFT, 60, np.where((xx < cx)[..., None], flat(ORANGE), flat((24, 25, 30))))
    text(im, high, cx, cy - 44, 17, WHITE, FIRA, bold=.2, spacing=.6)
    text(im, low, cx, cy + 44, 17, WHITE, FIRA, bold=.2, spacing=.6)
    return im


def sun_dial():
    """All night: the watch adds the light of the day and then the marks"""
    im = sunken(RIGHT, 24, flat((22, 23, 26)))
    im.alpha_composite(sun_marks())
    return im


def daylight(hours):
    """The orange part, with noon at the top: the watch turns it"""
    cx, cy = RIGHT
    r = np.hypot(xx - cx, yy - cy)
    groove = (1 + .05 * np.sin(r * 2 * np.pi / 2.4))[..., None]
    where = (r < INNER) & (np.abs(np.degrees(np.arctan2(xx - cx, cy - yy))) <= hours * 7.5)
    im = Image.fromarray((flat(ORANGE) * groove).clip(0, 255).astype('uint8'), 'RGB').convert('RGBA')
    im.putalpha(Image.fromarray((where * 255).astype('uint8'), 'L'))
    return im


def sun_marks():
    im = layer(); cx, cy = RIGHT; d = ImageDraw.Draw(im)
    inner_shadow(im, INNER, cx, cy, 2, .4)
    circle(d, 54.5, cx, cy, outline=YELLOW, width=1.7)
    for hour in range(24):
        tick(d, INNER - 1, 54, hour * 15, 1.5, YELLOW, cx, cy)
    for value, dx, dy in (('24', 0, -39), ('6', 42, 0), ('12', 0, 40), ('18', -39, 0)):
        text(im, value, cx + dx, cy + dy, 18.5, WHITE, JOST, bold=.45)
    return im


def steps_dial(steps=None):
    cx, cy = BOTTOM
    angle = np.arctan2(yy - cy, xx - cx)
    tone = 220 + 16 * np.cos(2 * (angle + .9))
    im = sunken(BOTTOM, 50, np.dstack([tone, tone, tone - 18]))
    for value, dx, dy, color in (('100', 0, -44, INK), ('25', 43, 0, GREY), ('50', 0, 45, INK), ('75', -43, 0, GREY)):
        text(im, value, cx + dx, cy + dy, 17.5, color, JOST, bold=.4)
    if steps is not None:
        text(im, str(steps), cx, cy + 23, 17, INK, FIRA)
    return im


def date_window(day=None):
    im = layer(); x, y = DATE
    fill(im, plain((206, 40, 4)), disc(18, x, y))
    fill(im, plain(PEACH), disc(17.2, x, y))
    fill(im, vertical(y - 15, y + 15, [(0, (14, 14, 16)), (1, (34, 35, 39))]), disc(14.8, x, y))
    if day:
        text(im, day, x, y, 20, WHITE, FIRA)
    return im


def small_hand(center, deg, color=WHITE, edge=INK):
    """`color` with a thin edge, so that it is seen on both halves of the tide dial"""
    im = layer(); cx, cy = center
    fill(im, plain(edge), poly([(-3.2, 0), (3.2, 0), (2, 51), (-2, 51)], cx, cy))
    fill(im, plain(color), poly([(-2.3, 0), (2.3, 0), (1.2, 50), (-1.2, 50)], cx, cy))
    im = turn(im, deg, cx, cy); d = ImageDraw.Draw(im)
    circle(d, 8.6, cx, cy, fill=edge); circle(d, 7.7, cx, cy, fill=color)
    circle(d, 3, cx, cy, fill=(110, 112, 115)); circle(d, 1.6, cx, cy, fill=INK)
    return im


# tip, end of the wide part, half width of the wide part
HOUR, MINUTE = (151, 112, 10), (205, 166, 9)


def outline(tip, end, w, grow=0):
    g = grow
    right = [(3.6 + g, 0), (3.6 + g, 26), (w + g, 33 - g), (w + g, end), (2.7 + g, end + 11 + g), (2.2 + g, tip + g)]
    return right + [(-x, y) for x, y in reversed(right)]


def inlay(end, w):
    i = w - 3.7
    return [(-i + 1.6, 37.5), (i - 1.6, 37.5), (i, 40), (i, end - 2), (i * .35, end + 4.5), (-i * .35, end + 4.5), (-i, end - 2), (-i, 40)]


def metal_hand(shape, deg):
    """Brushed silver with a wide white inlay and a thin rod at the tip"""
    tip, end, w = shape
    im = layer()
    fill(im, plain((70, 72, 75)), poly(outline(tip, end, w, .9)))
    facets(im, outline(tip, end, w), ((240, 241, 243), (214, 217, 220)), ((200, 203, 207), (168, 171, 175)))
    fill(im, plain((140, 143, 147)), poly(inlay(end + .9, w + .9)))
    fill(im, plain((254, 254, 251)), poly(inlay(end, w)))
    return turn(im, deg)


def second_hand(deg):
    im = layer()
    facets(im, [(-5, -64), (5, -64), (2.8, -6), (2.4, 8), (.9, 208), (-.9, 208), (-2.4, 8), (-2.8, -6)], ((255, 224, 96), (255, 212, 62)), ((246, 190, 30), (222, 160, 16)))
    return turn(im, deg)


def hub(im):
    """Silver disc of the hands, under the yellow one"""
    fill(im, plain((70, 72, 75)), disc(16.5))
    fill(im, sweep(SILVER), disc(15.6))


def cap(im):
    fill(im, radial(0, 10, [(0, (255, 226, 104)), (1, (236, 176, 24))], C - 2, C - 2), disc(10))
    circle(ImageDraw.Draw(im), 3.4, fill=(120, 96, 40)); circle(ImageDraw.Draw(im), 2.6, fill=(196, 192, 180)); circle(ImageDraw.Draw(im), 1.3, fill=INK)


def aod_marks():
    """Always on screen: black, to spare the battery"""
    im = layer()
    for h in range(12):
        for shift in ((-5, 5) if h == 0 else (0,)):
            part = layer()
            fill(part, plain((116, 116, 114)), box(shift - 1.6, 170, shift + 1.6, 196))
            im.alpha_composite(turn(part, h * 30))
    return im


def aod_hand(shape, deg=0):
    """Dim metal and a brighter inlay: few lit pixels, easy to read"""
    tip, end, w = shape
    im = layer()
    fill(im, plain((104, 107, 109)), poly(outline(tip, end, w)))
    fill(im, plain((104, 107, 109)), disc(9))
    fill(im, plain((208, 210, 208)), poly(inlay(end, w)))
    return turn(im, deg)


def face(sunrise=8.6, sunset=17.6):
    im = Image.new('RGBA', (N, N), (0, 0, 0, 255))
    for part in (dial('BILBAO', 'LOW TIDE 14:19'), tide_dial(), sun_dial(), turn(daylight(sunset - sunrise), (sunrise + sunset) / 2 * 15, *RIGHT), sun_marks(), steps_dial(7126), date_window('16')):
        im.alpha_composite(part)
    hour, minute, second = 10, 9, 36
    middle = layer(); hub(middle)
    for part, drop in ((small_hand(LEFT, 58), 2), (small_hand(RIGHT, (hour + minute / 60) * 15), 2), (small_hand(BOTTOM, 256.5, ORANGE, (168, 36, 6)), 2),
                       (metal_hand(HOUR, (hour + minute / 60) * 30), 4), (metal_hand(MINUTE, (minute + second / 60) * 6), 5), (middle, 2), (second_hand(second * 6), 6)):
        im.alpha_composite(D.shadow(part, drop, .5)); im.alpha_composite(part)
    cap(im)
    return D.finish(im)


if __name__ == '__main__':
    face().save(HERE / 'preview.png')
