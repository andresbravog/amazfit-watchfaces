"""Cuts the design of draw.py into the images that the watch moves.

Run from anywhere: python3 k-chrono-green/design/export.py  (needs Pillow, numpy)
"""
import importlib.util
from pathlib import Path


def load(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


# Both folders have a draw.py and an export.py
K = load('k_chrono_draw', Path(__file__).resolve().parent / 'draw.py')
X = load('tidemaster_export', K.TIDEMASTER / 'design/export.py')

ROOT = K.HERE.parent
WIDTHS = [480, 466, 454, 416, 360]  # screen widths of the targets of app.json
LANGUAGES = (('es', 'ALTA', 'BAJA'), ('en', 'HIGH', 'LOW'))
SETS = {
    'port': (K.FIRA, 19, K.WHITE, 0, 1.2, X.SETS['port'][5]),
    'tide': (K.FIRA, 18, K.WHITE, 0, 0.6, X.SETS['tide'][5]),
    'steps': (K.FIRA, 16, K.GREY, 0, 0, X.DIGITS),
    'date': (K.FIRA, 23, K.INK, 0, 0, X.DIGITS),
}


def export(width):
    to = X.Export(ROOT, width)
    for language, high, low in LANGUAGES:
        to.screen(f'dial-{language}', K.dial(), K.tide_dial(high, low), K.steps_dial(), K.date_window())
    to.hand('tide', K.small_hand(K.LEFT, 0, *K.RED_FACETS), *K.LEFT)
    to.hand('steps', K.small_hand(K.RIGHT, 0, *K.GREY_FACETS), *K.RIGHT)
    to.hand('hour', K.hour_hand(0))
    to.hand('minute', K.minute_hand(0))
    to.hand('second', K.second_hand(0))
    cap = K.layer()
    K.cap(cap)
    to.hand('cap', cap)
    to.screen('aod', K.aod_marks())
    to.hand('aod-hour', K.aod_hand(K.HOUR), halo=False)
    to.hand('aod-minute', K.aod_hand(K.MINUTE), halo=False)
    return to


X.finish([export(width) for width in WIDTHS], K.HERE / 'preview.png', SETS)
