"""Cuts the design of draw.py into the images that the watch moves.

Run from anywhere: python3 s-chrono-black/design/export.py  (needs Pillow, numpy)
"""
import importlib.util
from pathlib import Path


def load(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


# Both folders have a draw.py and an export.py
S = load('s_chrono_draw', Path(__file__).resolve().parent / 'draw.py')
X = load('tidemaster_export', S.TIDEMASTER / 'design/export.py')

ROOT = S.HERE.parent
WIDTHS = [480, 466, 454, 416, 360]  # screen widths of the targets of app.json
LANGUAGES = (('es', 'ALTA', 'BAJA'), ('en', 'HIGH', 'LOW'))
SETS = {
    'port': (S.FIRA, 19, S.WHITE, 0, 1.2, X.SETS['port'][5]),
    'tide': (S.FIRA, 18, S.SOFT, 0, 0.6, X.SETS['tide'][5]),
    'steps': (S.FIRA, 16, S.SOFT, 0, 0, X.DIGITS),
    'date': (S.FIRA, 23, S.WHITE, 0, 0, X.DIGITS),
}


def export(width):
    to = X.Export(ROOT, width)
    for language, high, low in LANGUAGES:
        to.screen(f'dial-{language}', S.dial('', ''), S.date_window(), S.steps_dial(None), S.tide_dial(high, low), S.sun_dial())
    # One image for each half hour of daylight
    for halves in range(1, 48):
        to.hand(f'day-{halves}', S.daylight(halves / 2), *S.RIGHT, halo=False)
    for hour in range(24):
        to.hand(f'day-tick-{hour}', S.day_tick(hour), *S.RIGHT, halo=False)
    to.hand('day-shade', S.sun_shade(), *S.RIGHT, halo=False)
    for name, center in (('tide', S.LEFT), ('sun', S.RIGHT), ('steps', S.BOTTOM)):
        to.hand(name, S.small_hand(center, 0), *center)
    to.hand('hour', S.hand(128, 14, 0))
    to.hand('minute', S.hand(196, 12, 0))
    to.hand('second', S.second_hand(0))
    cap = S.layer()
    S.cap(cap)
    to.hand('cap', cap)
    to.screen('aod', S.aod_marks())
    to.hand('aod-hour', S.aod_hand(128, 14), halo=False)
    to.hand('aod-minute', S.aod_hand(196, 12), halo=False)
    return to


X.finish([export(width) for width in WIDTHS], S.HERE / 'preview.png', SETS)
