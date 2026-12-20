"""Cuts the design of draw.py into the images that the watch moves.

Run from anywhere: python3 v-chrono-orange/design/export.py  (needs Pillow, numpy)
"""
import importlib.util
from pathlib import Path


def load(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


# Both folders have a draw.py and an export.py
V = load('v_chrono_draw', Path(__file__).resolve().parent / 'draw.py')
X = load('tidemaster_export', V.TIDEMASTER / 'design/export.py')

ROOT = V.HERE.parent
WIDTHS = [480, 466, 454, 416, 360]  # screen widths of the targets of app.json
LANGUAGES = (('es', 'ALTA', 'BAJA'), ('en', 'HIGH', 'LOW'))
SETS = {
    'port': (V.FIRA, 19, V.INK, 0.25, 1.2, X.SETS['port'][5]),
    'tide': (V.FIRA, 18, V.INK, 0.25, 0.6, X.SETS['tide'][5]),
    'steps': (V.FIRA, 17, V.INK, 0, 0, X.DIGITS),
    'date': (V.FIRA, 20, V.WHITE, 0, 0, X.DIGITS),
}


def export(width):
    to = X.Export(ROOT, width)
    for language, high, low in LANGUAGES:
        to.screen(f'dial-{language}', V.dial(), V.tide_dial(high, low), V.sun_dial(), V.steps_dial(), V.date_window())
    # One image for each half hour of daylight
    for halves in range(1, 48):
        to.hand(f'day-{halves}', V.daylight(halves / 2), *V.RIGHT, halo=False)
    to.hand('day-marks', V.sun_marks(), *V.RIGHT, halo=False)
    to.hand('tide', V.small_hand(V.LEFT, 0), *V.LEFT)
    to.hand('sun', V.small_hand(V.RIGHT, 0), *V.RIGHT)
    to.hand('steps', V.small_hand(V.BOTTOM, 0, V.ORANGE, (168, 36, 6)), *V.BOTTOM)
    to.hand('hour', V.metal_hand(V.HOUR, 0))
    to.hand('minute', V.metal_hand(V.MINUTE, 0))
    to.hand('second', V.second_hand(0))
    for name, draw in (('hub', V.hub), ('cap', V.cap)):
        part = V.layer()
        draw(part)
        to.hand(name, part)
    to.screen('aod', V.aod_marks())
    to.hand('aod-hour', V.aod_hand(V.HOUR), halo=False)
    to.hand('aod-minute', V.aod_hand(V.MINUTE), halo=False)
    return to


X.finish([export(width) for width in WIDTHS], V.HERE / 'preview.png', SETS)
