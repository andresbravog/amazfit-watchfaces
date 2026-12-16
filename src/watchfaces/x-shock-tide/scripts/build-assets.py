"""Draws the images of every screen size from the 480 px design.

The watch draws images at their real size, only px() values are scaled, so
each size needs its own copy. Texts are images too (utils/createImageText.js),
because the text widget of the watch scrolls or hides some of them.
Run from the project folder: python3 scripts/build-assets.py  (needs Pillow)
"""
import json
import math
import shutil
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

WIDTHS = [480, 466, 454, 416, 360]  # of the targets of app.json
DESIGN = Path('design')
SOURCE = DESIGN / 'assets'
UNUSED = {'moon', 'diagram/background.png', 'diagram/empty_bar.png'}

PRIMARY = (0xD8, 0xD8, 0xD8)
DARK = (0x28, 0x28, 0x2B)
AOD = (0xB1, 0xB1, 0xB1)
LIGHT_FONT = 'Handjet-Light.ttf'
BOLD_FONT = 'Tomorrow-SemiBold.ttf'
DIGITS = list('0123456789')
FILE_NAMES = {
    '%': 'percent', ' ': 'space', '/': 'slash', '-': 'dash', "'": 'quote',
    '.': 'dot', ':': 'colon', 'Á': 'A-acute', 'É': 'E-acute',
}
SETS = {
    'battery': (LIGHT_FONT, 28, DARK, DIGITS + ['%']),
    'city': (LIGHT_FONT, 26, PRIMARY, list("ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 /-'.")),
    'time': (BOLD_FONT, 88, PRIMARY, DIGITS + [':', ' ']),
    'timeAod': (BOLD_FONT, 88, AOD, DIGITS + [':', ' ']),
    'postfix': (BOLD_FONT, 34, PRIMARY, ['P', ' ']),
    'postfixAod': (BOLD_FONT, 34, AOD, ['P', ' ']),
    'seconds': (BOLD_FONT, 56, PRIMARY, DIGITS),
    'small': (LIGHT_FONT, 34, PRIMARY, DIGITS + list(' :/-ABDEFHIJLMNOPRSTUVWÁÉ')),
    'title': (LIGHT_FONT, 34, DARK, ['TODAY', 'HOY']),
    'today': (BOLD_FONT, 32, PRIMARY, DIGITS + [' steps', ' pasos', ' pai']),
}


def get_font(name, size):
    return ImageFont.truetype(str(DESIGN / 'fonts' / name), size)


def scale_images(target, scale):
    for path in sorted(SOURCE.rglob('*.png')):
        name = path.relative_to(SOURCE)
        if str(name) in UNUSED or name.parts[0] in UNUSED:
            continue
        # Premultiplied alpha keeps dark fringes away from the edges
        image = Image.open(path).convert('RGBA').convert('RGBa')
        size = [max(1, round(side * scale)) for side in image.size]
        (target / name).parent.mkdir(parents=True, exist_ok=True)
        image.resize(size, Image.LANCZOS).convert('RGBA').save(target / name)


def align_divider(target, scale):
    """Whole pixels for the divider, and the same rows for the dash in it"""
    path = target / 'common/background.png'
    background = Image.open(path).convert('RGBA')
    top = round(262.5 * scale)
    rows = range(top, top + round(4.2 * scale))
    sample_x = round(106 * scale)
    dark = background.getpixel((sample_x, top - 4))
    light = background.getpixel((sample_x, top + 1))
    for x in range(background.width):
        if background.getpixel((x, top + 1))[0] > 128:
            for y in range(top - 2, top + 6):
                background.putpixel((x, y), light if y in rows else dark)
    background.save(path)

    mark_y = math.ceil(248 * scale)  # y of DIAGRAM_MARK_PROPS
    path = target / 'diagram/mark.png'
    mark = Image.open(path).convert('RGBA')
    middle = mark.height // 2
    is_dash = [mark.getpixel((x, middle))[0] > 128 for x in range(mark.width)]
    plain = mark.getpixel((is_dash.index(True) - 3, middle))
    for x in range(mark.width):
        for y in range(mark.height):
            color = background.getpixel((sample_x, mark_y + y)) if is_dash[x] else plain
            mark.putpixel((x, y), color)
    mark.save(path)


def draw_chart_scales(target, scale):
    """The chart needs a different top for each place, in metres"""
    font = get_font(LIGHT_FONT, round(30 * scale))
    path = target / 'tide/scale.png'
    chart = Image.open(path).convert('RGBA')
    text_x = round(281.2 * scale)  # between the marks and their labels
    half = chart.height // 2
    for metres in (1, 2, 5, 10, 16):
        image = chart.copy()
        if metres != 5:
            image.paste((0, 0, 0, 0), (text_x, 0, image.width, half))
            mask = Image.new('L', image.size, 0)
            box = chart.crop((text_x, 0, chart.width, half)).getbbox()
            draw = ImageDraw.Draw(mask)
            top = draw.textbbox((0, 0), '5m', font=font)
            position = (text_x + box[0] - top[0], box[1] - top[1])
            draw.text(position, f'{metres}m', font=font, fill=255)
            image.paste(Image.new('RGBA', image.size, PRIMARY + (255,)), (0, 0), mask)
        image.save(path.with_name(f'scale-{metres}.png'))
    path.unlink()


def draw_glyphs(target, scale):
    """Returns the height and the width of every character of every set"""
    sizes = {}
    for name, (font_file, size, color, texts) in SETS.items():
        font = get_font(font_file, round(size * scale))
        height = sum(font.getmetrics())
        folder = target / 'glyphs' / name
        folder.mkdir(parents=True)
        widths = {}
        for text in texts:
            width = math.ceil(font.getlength(text))
            mask = Image.new('L', (width, height), 0)
            ImageDraw.Draw(mask).text((0, 0), text, font=font, fill=255)
            image = Image.new('RGBA', mask.size, color + (0,))
            image.putalpha(mask)
            image.save(folder / f'{FILE_NAMES.get(text, text.strip())}.png')
            widths[text.strip() or text] = width
        sizes[name] = [height, widths]
    return sizes


glyphs = {}
for screen in WIDTHS:
    folder = Path(f'assets/round-{screen}')
    shutil.rmtree(folder, ignore_errors=True)
    scale_images(folder, screen / 480)
    align_divider(folder, screen / 480)
    draw_chart_scales(folder, screen / 480)
    glyphs[screen] = draw_glyphs(folder, screen / 480)
    shutil.copy(DESIGN / 'icon.png', folder)
    shutil.copytree(DESIGN / 'raw', folder / 'raw')

lines = [
    '// Generated by scripts/build-assets.py, do not edit',
    f'export const GLYPH_FILES = {json.dumps(FILE_NAMES, ensure_ascii=False)};',
    '// Screen width -> set -> [height, width of each character]',
    'export const GLYPHS = {',
    *(f'  {screen}: {json.dumps(sizes, ensure_ascii=False)},' for screen, sizes in glyphs.items()),
    '};',
]
Path('utils/glyphs.js').write_text('\n'.join(lines) + '\n')
