"""Cuts the design of draw.py into the images that the watch moves.

Run from anywhere: python3 c-chrono-bm/design/export.py  (needs Pillow, numpy)
"""
import importlib.util
from pathlib import Path


def load(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


# Both folders have a draw.py and an export.py
B = load('c_chrono_draw', Path(__file__).resolve().parent / 'draw.py')
X = load('tidemaster_export', B.TIDEMASTER / 'design/export.py')

ROOT = B.HERE.parent
WIDTHS = [480, 466, 454, 416, 360]  # screen widths of the targets of app.json
LANGUAGES = (('es', 'ALTA', 'BAJA'), ('en', 'HIGH', 'LOW'))
SETS = {
    'port': (B.FIRA, 19, B.WHITE, 0, 1.2, X.SETS['port'][5]),
    'tide': (B.FIRA, 18, B.WHITE, 0, 0.6, X.SETS['tide'][5]),
    'steps': (B.FIRA, 18, B.WHITE, 0, 0.6, X.DIGITS + [' ', 'PASOS', 'STEPS']),
    'date': (B.FIRA, 27, B.INK, 0, 0, X.DIGITS),
}


def export(width):
    to = X.Export(ROOT, width)
    for language, high, low in LANGUAGES:
        to.screen(f'dial-{language}', B.dial(), B.tide_dial(high, low), B.sun_dial(), B.date_window())
    # One image for each half hour of daylight
    for halves in range(1, 48):
        to.hand(f'day-{halves}', B.daylight(halves / 2), *B.RIGHT, halo=False)
    # It has no text that depends on the language
    background = B.layer()
    for part in (B.dial(), B.sun_dial()):
        background.alpha_composite(part)
    to.hand('day-frame', B.day_frame(background), *B.RIGHT, halo=False)
    to.hand('tide', B.small_hand(B.LEFT, 0), *B.LEFT)
    to.hand('sun', B.small_hand(B.RIGHT, 0), *B.RIGHT)
    to.hand('hour', B.metal_hand(B.HOUR, 0))
    to.hand('minute', B.metal_hand(B.MINUTE, 0))
    to.hand('second', B.second_hand(0))
    cap = B.layer()
    B.cap(cap)
    to.hand('cap', cap)
    to.screen('aod', B.aod_marks())
    to.hand('aod-hour', B.aod_hand(B.HOUR), halo=False)
    to.hand('aod-minute', B.aod_hand(B.MINUTE), halo=False)
    return to


X.finish([export(width) for width in WIDTHS], B.HERE / 'preview.png', SETS)
