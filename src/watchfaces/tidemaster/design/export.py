"""Cuts the designs into the images that the watch moves.

Makes both versions: the one with compass (draw.py) and the full dial without
it (explore.py), which is in variants/dial.
Run from the tidemaster folder: python3 design/export.py  (needs Pillow, numpy)
"""
import json
import shutil
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

import draw as D
import explore as E

# Screen widths of the targets of each app.json
COMPASS_WIDTHS = [454]
DIAL_WIDTHS = [480, 466, 454, 416, 360]
LANGUAGES = (('es', 'O', 'ALTA', 'BAJA'), ('en', 'W', 'HIGH', 'LOW'))
DIGITS = list('0123456789')
# Texts are one image per character, see createImageText.js
FILES = {
    ' ': 'space', ':': 'colon', '/': 'slash', '-': 'dash', "'": 'quote', '.': 'dot',
    'HIGH TIDE': 'HIGH-TIDE', 'LOW TIDE': 'LOW-TIDE',
}
SETS = {
    'port': (D.JOST, 14, D.WHITE, 0.2, 1.2, list("ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 /-'.")),
    'tide': (D.FIRA, 15, D.YELLOW, 0, 0.4, DIGITS + [' ', ':', 'PLEAMAR', 'BAJAMAR', 'HIGH TIDE', 'LOW TIDE', 'AM', 'PM']),
    'steps': (D.FIRA, 16, D.ORANGE, 0, 0, DIGITS),
    'date': (D.FIRA, 28, D.WHITE, 0, 0, DIGITS),
}


class Export:
    """`zoom` enlarges the design around the centre of the screen"""

    def __init__(self, root, width, zoom=1):
        self.root, self.width, self.zoom, self.hands = Path(root), width, zoom, {}
        self.scale = width / D.SIZE
        self.out = self.root / f'assets/round-{width}'
        shutil.rmtree(self.out, ignore_errors=True)
        self.out.mkdir(parents=True)

    def shrink(self, image, size, zoom=1):
        # Premultiplied alpha keeps dark fringes away from the edges
        side = image.width / zoom
        edge = (image.width - side) / 2
        box = (edge, edge, edge + side, edge + side) if zoom != 1 else None
        return image.convert('RGBa').resize(size, Image.LANCZOS, box=box).convert('RGBA')

    def screen(self, name, *layers):
        image = D.layer()
        for part in layers:
            image.alpha_composite(part)
        image = self.shrink(image, (self.width, self.width), self.zoom)
        image.save(self.out / f'{name}.png')
        return image

    def hand(self, name, image, x=D.C, y=D.C, halo=True):
        """Saves the hand pointing to 12, and where its axis is in the picture"""
        if halo:
            # The shadow turns with the hand, so it is the same on every side
            dark = Image.new('RGBA', image.size, (0, 0, 0, 0))
            dark.putalpha(image.getchannel('A').filter(ImageFilter.GaussianBlur(2 * D.S)).point(lambda v: int(v * 0.6)))
            dark.alpha_composite(image)
            image = dark
        small = self.shrink(image, (self.width, self.width), self.zoom)
        box = small.getbbox()
        small.crop(box).save(self.out / f'{name}.png')
        place = lambda v: round((D.C + (v - D.C) * self.zoom) * self.scale)
        self.hands[name] = [place(x) - box[0], place(y) - box[1]]

    def texts(self, sets=SETS):
        glyphs = {}
        scale = self.scale * self.zoom
        for name, (font_file, size, color, bold, spacing, texts) in sets.items():
            size *= self.zoom
            font = ImageFont.truetype(font_file, round(size * self.scale * D.S))
            cap = font.getbbox('H', anchor='ls')
            height = round(size * 1.3 * self.width / 454)
            baseline = (height * D.S + cap[3] - cap[1]) / 2
            folder = self.out / 'glyphs' / name
            folder.mkdir(parents=True)
            widths = {}
            for value in texts:
                gap = spacing * scale * D.S
                advance = sum(font.getlength(c) + gap for c in value)
                width = max(1, round(advance / D.S))
                image = Image.new('RGBA', (width * D.S, height * D.S), color + (0,))
                draw = ImageDraw.Draw(image)
                x = (width * D.S - advance + gap) / 2
                for c in value:
                    draw.text((x, baseline), c, font=font, fill=color, anchor='ls', stroke_width=round(bold * D.S), stroke_fill=color)
                    x += font.getlength(c) + gap
                self.shrink(image, (width, height)).save(folder / f'{FILES.get(value, value)}.png')
                widths[value] = width
            glyphs[name] = [height, widths]
        return glyphs

    def icon(self, preview):
        icon = Image.open(preview).convert('RGBA')
        mask = Image.new('L', (960, 960), 0)
        ImageDraw.Draw(mask).ellipse([0, 0, 959, 959], fill=255)
        icon.putalpha(mask.resize(icon.size, Image.LANCZOS))
        icon.resize((240, 240), Image.LANCZOS).save(self.out / 'icon.png')


def finish(sizes, preview, sets=SETS):
    """Saves what the code needs to know about the images of every size"""
    glyphs = {to.width: to.texts(sets) for to in sizes}
    hands = {to.width: to.hands for to in sizes}
    for to in sizes:
        to.icon(preview)
    (sizes[0].root / 'utils/glyphs.js').write_text(
        '// Generated by design/export.py, do not edit\n'
        f'export const GLYPH_FILES = {json.dumps(FILES)};\n'
        '// Screen width -> set -> [height, width of each character]\n'
        f'export const GLYPHS = {json.dumps(glyphs)};\n'
        '// Screen width -> axis of each hand inside its image, in screen pixels\n'
        f'export const HAND_AXES = {json.dumps(hands)};\n')


def always_on(to):
    to.screen('aod', D.aod_marks())
    to.hand('aod-hour', D.aod_hand(112, 15, 0), halo=False)
    to.hand('aod-minute', D.aod_hand(166, 13, 0), halo=False)


def with_compass(width):
    to = Export('.', width)
    for language, west, high, low in LANGUAGES:
        ring = to.screen(f'ring-{language}', D.compass_ring(west))
        ring.putalpha(ring.getchannel('A').point(lambda v: int(v * 0.35)))
        ring.save(to.out / f'ring-{language}-dim.png')
        to.screen(f'dial-{language}', D.dial(), D.tide_subdial(high, low), D.steps_subdial(None), D.lower_text('', '', ''))
    to.hand('tide', D.small_hand(D.LEFT, 0, D.YELLOW), D.LEFT, D.SUB_Y)
    to.hand('steps', D.small_hand(D.RIGHT, 0, D.ORANGE), D.RIGHT, D.SUB_Y)
    to.hand('hour', D.hand(112, 15, 46, 0))
    to.hand('minute', D.hand(166, 13, 46, 0))
    second = D.plane_hand(0)
    d = ImageDraw.Draw(second)
    D.circle(d, 7, fill=(20, 20, 21))
    D.circle(d, 3, fill=(190, 190, 190))
    to.hand('second', second)
    always_on(to)
    return to


def full_dial(width):
    to = Export('variants/dial', width, E.FULL)
    for language, _, high, low in LANGUAGES:
        to.screen(f'dial-{language}', E.dial(), E.tide_subdial(high, low), E.steps_subdial(None), E.lower_text('', '', ''))
    to.hand('tide', E.small_hand(D.LEFT, 0, *E.TIDE_HAND), D.LEFT, D.SUB_Y)
    to.hand('steps', E.small_hand(D.RIGHT, 0, *E.STEPS_HAND), D.RIGHT, D.SUB_Y)
    to.hand('hour', E.hand(112, 15, 46, 0))
    to.hand('minute', E.hand(166, 13, 46, 0))
    second = E.plane_hand(0)
    E.cap(second)
    to.hand('second', second)
    always_on(to)
    return to


if __name__ == '__main__':
    finish([with_compass(width) for width in COMPASS_WIDTHS], 'design/preview.png')
    finish([full_dial(width) for width in DIAL_WIDTHS], 'design/idea-b-full.png')
