"""Draws the design of the Tidemaster face, 480 px, as a picture to review.

Run from the tidemaster folder: python3 design/draw.py  (needs Pillow)
"""
import math
import random
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

SIZE, S = 480, 4
C = SIZE / 2
LUME, LUME_EDGE = (214, 235, 220), (150, 176, 160)
WHITE, GREY, SILVER = (240, 240, 238), (120, 122, 124), (158, 160, 162)
ORANGE, YELLOW, BLUE = (255, 98, 32), (250, 214, 20), (22, 150, 205)
DIAL, BLACK = (27, 28, 29), (0, 0, 0)
DAMION = 'design/fonts/Damion-Regular.ttf'
JOST, FIRA = 'design/fonts/Jost-Regular.ttf', 'design/fonts/FiraSansCondensed-Medium.ttf'


def layer():
    return Image.new('RGBA', (SIZE * S, SIZE * S), (0, 0, 0, 0))


def at(r, deg, cx=C, cy=C):
    t = math.radians(deg)
    return (cx + r * math.sin(t)) * S, (cy - r * math.cos(t)) * S


def circle(d, r, cx=C, cy=C, **k):
    if 'width' in k:
        k['width'] = round(k['width'] * S)
    d.ellipse([(cx - r) * S, (cy - r) * S, (cx + r) * S, (cy + r) * S], **k)


def tick(d, r1, r2, deg, width, color, cx=C, cy=C):
    t = math.radians(deg)
    nx, ny = math.cos(t) * width / 2 * S, math.sin(t) * width / 2 * S
    (x1, y1), (x2, y2) = at(r1, deg, cx, cy), at(r2, deg, cx, cy)
    d.polygon([(x1 - nx, y1 - ny), (x1 + nx, y1 + ny), (x2 + nx, y2 + ny), (x2 - nx, y2 - ny)], fill=color)


def text(image, value, x, y, size, color, font=JOST, bold=0.0, angle=0, spacing=0):
    """Centred on (x, y) in design pixels; spacing goes between the letters"""
    f = ImageFont.truetype(font, round(size * S))
    widths = [f.getlength(c) + spacing * S for c in value]
    box = round(max(sum(widths), size * S) * 1.5)
    stamp = Image.new('RGBA', (box, box), color + (0,))
    d, left = ImageDraw.Draw(stamp), (box - sum(widths) + spacing * S) / 2
    middle = box / 2 + f.getbbox('H', anchor='ls')[3] / 2 - f.getbbox('H', anchor='ls')[1] / 2
    for c, w in zip(value, widths):
        d.text((left, middle), c, font=f, fill=color, anchor='ls', stroke_width=round(bold * S), stroke_fill=color)
        left += w
    stamp = stamp.rotate(-angle, resample=Image.BICUBIC)
    image.alpha_composite(stamp, (max(0, round(x * S - box / 2)), max(0, round(y * S - box / 2))))


def script(image, value, x, y, size, color):
    """Joined letters have to be drawn as one piece"""
    f = ImageFont.truetype(DAMION, round(size * S))
    left, top, right, bottom = f.getbbox(value, anchor='ls')
    ImageDraw.Draw(image).text((x * S - (left + right) / 2, y * S), value, font=f, fill=color, anchor='ls')


def turn(image, deg, cx=C, cy=C):
    return image.rotate(-deg, resample=Image.BICUBIC, center=(cx * S, cy * S))


def shadow(image, dy=3, strength=0.65):
    alpha = image.getchannel('A').filter(ImageFilter.GaussianBlur(2.5 * S)).point(lambda v: int(v * strength))
    dark = Image.new('RGBA', image.size, (0, 0, 0, 0))
    dark.putalpha(ImageChops.offset(alpha, S, round(dy * S)))
    return dark


def compass_ring(west='O'):
    """Turns with the compass: whatever is at 12 is the heading"""
    im = layer(); d = ImageDraw.Draw(im)
    for deg in range(0, 360, 5):
        if deg % 30:
            tick(d, 229, 221 if deg % 10 else 216, deg, 1.5, WHITE)
    for deg in range(0, 360, 30):
        name = {0: 'N', 90: 'E', 180: 'S', 270: west}.get(deg)
        x, y = at(219, deg)
        text(im, name or str(deg), x / S, y / S, 25 if name else 17, ORANGE if deg == 0 else WHITE, bold=0.8 if name else 0.35, angle=deg)
    for side in (-1, 1):
        # The orange sector replaces the orange lettering of a classic bezel
        box = [(C - 232) * S, (C - 232) * S, (C + 232) * S, (C + 232) * S]
        start, end = sorted((-90 + side * 6, -90 + side * 24))
        d.arc(box, start, end, fill=ORANGE, width=3 * S)
    return im


def dial():
    im = layer(); d = ImageDraw.Draw(im)
    circle(d, 203, fill=(70, 72, 74)); circle(d, 200, fill=(12, 12, 13))
    circle(d, 197, fill=SILVER)
    circle(d, 178, fill=DIAL)
    random.seed(4)
    noise = Image.effect_noise((SIZE * 2, SIZE * 2), 26).resize(im.size, Image.BICUBIC)
    grain = Image.merge('RGBA', [noise.point(lambda v: max(0, min(255, 28 + (v - 128) // 5)))] * 3 + [Image.new('L', im.size, 255)])
    mask = Image.new('L', im.size, 0); circle(ImageDraw.Draw(mask), 178, fill=255)
    im.paste(grain, (0, 0), mask)
    d = ImageDraw.Draw(im)
    for i in range(300):
        tick(d, 195, 185 if i % 5 == 0 else 189, i * 1.2, 1.1 if i % 5 == 0 else 0.6, (30, 30, 32))
    for h in range(12):
        tick(d, 197, 189, h * 30, 11, ORANGE)
        if h in (3, 9):
            tick(d, 189, 176, h * 30, 9, LUME)
        elif h != 6:
            tick(d, 188, 152, h * 30, 10.4, LUME_EDGE); tick(d, 187, 153, h * 30, 8.4, LUME)
    d.polygon([at(206, -2.6), at(206, 2.6), at(197, 0)], fill=WHITE)
    for x in (-13, 13):
        circle(d, 3.4, C + x, 85, fill=LUME)
    script(im, 'Tidemaster', C, 135, 36, WHITE)
    text(im, 'COMPASS & TIDES', C, 153, 11.5, YELLOW, bold=0.25, spacing=0.8)
    return im


SUB_R, LEFT, RIGHT, SUB_Y = 66, 143, 337, 240


def subdial_base(im, cx, ticks, major):
    d = ImageDraw.Draw(im)
    circle(d, SUB_R + 1.5, cx, SUB_Y, fill=(52, 53, 55)); circle(d, SUB_R, cx, SUB_Y, fill=(10, 10, 11))
    for i in range(ticks):
        big = i % major == 0
        tick(d, SUB_R - 2, SUB_R - (12 if big else 9), i * 360 / ticks, 2 if big else 1, WHITE, cx, SUB_Y)
    return d


def tide_subdial(high='ALTA', low='BAJA'):
    im = layer(); d = subdial_base(im, LEFT, 60, 5)
    r = 50
    box = [(LEFT - r) * S, (SUB_Y - r) * S, (LEFT + r) * S, (SUB_Y + r) * S]
    d.pieslice(box, 180, 360, fill=BLUE); d.pieslice(box, 0, 180, fill=(18, 19, 21))
    circle(d, r, LEFT, SUB_Y, outline=YELLOW, width=2.6)
    d.line([((LEFT - SUB_R + 3) * S, SUB_Y * S), ((LEFT + SUB_R - 3) * S, SUB_Y * S)], fill=WHITE, width=round(1.3 * S))
    text(im, high, LEFT, SUB_Y - 30, 15.5, WHITE, FIRA, spacing=0.4)
    text(im, low, LEFT, SUB_Y + 30, 15.5, WHITE, FIRA, spacing=0.4)
    return im


def steps_subdial(steps):
    im = layer(); d = subdial_base(im, RIGHT, 40, 10)
    r = SUB_R - 2
    d.arc([(RIGHT - r) * S, (SUB_Y - r) * S, (RIGHT + r) * S, (SUB_Y + r) * S], 198, 270, fill=ORANGE, width=round(4.5 * S))
    for value, dx, dy in (('100', 0, -42), ('25', 42, 0), ('50', 0, 43), ('75', -42, 0)):
        text(im, value, RIGHT + dx, SUB_Y + dy, 15, WHITE, FIRA)
    if steps is not None:
        text(im, str(steps), RIGHT, SUB_Y + 23, 16, ORANGE, FIRA)
    return im


def small_hand(cx, deg, color):
    im = layer(); d = ImageDraw.Draw(im)
    d.polygon([((cx + x) * S, (SUB_Y + y) * S) for x, y in ((-5.5, 13), (5.5, 13), (4, -14), (0, -54), (-4, -14))], fill=color)
    circle(d, 3.4, cx, SUB_Y, fill=(205, 205, 205)); circle(d, 1.5, cx, SUB_Y, fill=(40, 40, 40))
    return turn(im, deg, cx, SUB_Y)


def hand(length, width, stem, deg):
    im = layer(); d = ImageDraw.Draw(im); w = width / 2
    shape = lambda g: [((C + x) * S, (C - y) * S) for x, y in ((-w - g, stem), (w + g, stem), (w + g, length - width), (0, length + g), (-w - g, length - width))]
    d.polygon([((C + x) * S, (C - y) * S) for x, y in ((-5, -16), (5, -16), (w + 1.4, stem), (-w - 1.4, stem))], fill=(8, 8, 9))
    d.polygon(shape(1.6), fill=(8, 8, 9)); d.polygon(shape(0), fill=LUME)
    return turn(im, deg)


def plane_hand(deg):
    im = layer(); d = ImageDraw.Draw(im)
    p = lambda pts: d.polygon([((C + x) * S, (C - y) * S) for x, y in pts], fill=ORANGE)
    d.polygon([((C + x) * S, (C - y) * S) for x, y in ((-2, -34), (2, -34), (1.6, 118), (-1.6, 118))], fill=(16, 16, 17))
    p(((-1.6, 112), (1.6, 112), (0.7, 188), (-0.7, 188)))
    p(((-3, 112), (3, 112), (3, 134), (0, 142), (-3, 134)))
    p(((-13, 119), (13, 119), (13, 122), (2, 131), (-2, 131), (-13, 122)))
    p(((-6, 110), (6, 110), (6, 112.5), (0, 117), (-6, 112.5)))
    return turn(im, deg)


def lower_text(date, port, tide):
    im = layer(); d = ImageDraw.Draw(im)
    if port:
        text(im, port, C, 317, 14, WHITE, bold=0.2, spacing=1.2)
        text(im, tide, C, 335, 15, YELLOW, FIRA, spacing=0.4)
    d.rectangle([(C - 19) * S, 356 * S, (C + 19) * S, 392 * S], fill=(70, 71, 73))
    d.rectangle([(C - 17) * S, 358 * S, (C + 17) * S, 390 * S], fill=(4, 4, 4))
    if date:
        text(im, date, C, 374, 28, WHITE, FIRA)
    return im


def finish(im):
    mask = Image.new('L', im.size, 0); circle(ImageDraw.Draw(mask), C - 0.5, fill=255)
    out = Image.new('RGB', im.size, BLACK); out.paste(im.convert('RGB'), (0, 0), mask)
    return out.resize((SIZE, SIZE), Image.LANCZOS)


def face(hour, minute, second, heading, tide, steps, goal):
    im = Image.new('RGBA', (SIZE * S, SIZE * S), BLACK + (255,))
    for part in (turn(compass_ring(), -heading), dial(), tide_subdial(), steps_subdial(steps), lower_text('16', 'BILBAO', 'BAJAMAR 14:19')):
        im.alpha_composite(part)
    for part in (small_hand(LEFT, tide, YELLOW), small_hand(RIGHT, min(1, steps / goal) * 360, ORANGE),
                 hand(112, 15, 46, (hour % 12 + minute / 60) * 30), hand(166, 13, 46, (minute + second / 60) * 6), plane_hand(second * 6)):
        im.alpha_composite(shadow(part)); im.alpha_composite(part)
    d = ImageDraw.Draw(im); circle(d, 7, fill=(20, 20, 21)); circle(d, 3, fill=(190, 190, 190))
    return finish(im)


def aod_hand(length, width, deg):
    im = layer(); d = ImageDraw.Draw(im); w = width / 2
    d.line([(C * S, C * S), (C * S, (C - 46) * S)], fill=(90, 92, 92), width=4 * S)
    d.polygon([((C + x) * S, (C - y) * S) for x, y in ((-w, 46), (w, 46), (w, length - width), (0, length), (-w, length - width))], fill=(176, 194, 182))
    return turn(im, deg)


def aod_marks():
    im = layer(); d = ImageDraw.Draw(im)
    for h in range(12):
        tick(d, 188, 170, h * 30, 4, (120, 132, 124))
    return im


def always_on(hour, minute):
    im = Image.new('RGBA', (SIZE * S, SIZE * S), BLACK + (255,))
    im.alpha_composite(aod_marks())
    for part in (aod_hand(112, 15, (hour % 12 + minute / 60) * 30), aod_hand(166, 13, minute * 6)):
        im.alpha_composite(part)
    circle(ImageDraw.Draw(im), 5, fill=(90, 92, 92))
    return finish(im)


if __name__ == '__main__':
    # 10:09, low tide at 14:19, so a third of the way down from the high tide
    face(10, 9, 36, 330, 58, 7126, 10000).save('design/preview.png')
    always_on(10, 9).save('design/preview-aod.png')
