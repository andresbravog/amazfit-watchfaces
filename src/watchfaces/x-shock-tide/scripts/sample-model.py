"""Reads the EOT20 tide model next to a list of points (needs h5py, numpy).

python3 -I sample-model.py <folder with *_ocean_eot20.nc> <points.json> <out.json>

Each point gets the nearest sea cell: its distance in km, the amplitude (m) and
phase of every constituent, and how much the phase of M2 changes around it.
"""
import json
import math
import sys

import h5py
import numpy as np

NAMES = ['2N2', 'K1', 'K2', 'M2', 'M4', 'N2', 'O1', 'P1', 'Q1', 'S2', 'SA', 'SSA', 'T2']
STEP = 0.125
MAX_KM = 20
AROUND_KM = 25

folder, points_file, out_file = sys.argv[1:4]


def load(name):
    with h5py.File(f'{folder}/{name}_ocean_eot20.nc', 'r') as file:
        z = file['real'][:].astype(float) + 1j * file['imag'][:].astype(float)
    z[~np.isfinite(z) | (z == 0)] = np.nan  # zero means no data
    return z


grids = {name: load(name) for name in NAMES}
m2 = grids['M2']
wet = np.isfinite(m2)


def sample(lat, lon):
    shrink = max(0.05, math.cos(math.radians(lat)))
    lon %= 360
    row, column = round((lat + 90) / STEP), round(lon / STEP)
    reach = (MAX_KM + AROUND_KM) / 111.2 / STEP
    columns = min(120, int(reach / shrink) + 1)
    cells = []
    for i in range(max(0, row - int(reach) - 1), min(1440, row + int(reach) + 1) + 1):
        for k in range(column - columns, column + columns + 1):
            j = k % 2880
            if wet[i, j]:
                x, y = (k * STEP - lon) * shrink, i * STEP - 90 - lat
                cells.append((math.hypot(x, y) * 111.2, i, j))
    if not cells:
        return None
    km, i, j = min(cells)
    if km > MAX_KM:
        return None
    turns = [
        abs(math.degrees(np.angle(m2[a, b] / m2[i, j])))
        for distance, a, b in cells
        if distance <= km + AROUND_KM
    ]
    waves = {
        name: [abs(z[i, j]) / 100, math.degrees(np.angle(z[i, j])) % 360]
        for name, z in grids.items()
        if np.isfinite(z[i, j])
    }
    return {'km': km, 'spread': sum(turns) / len(turns), 'waves': waves}


with open(points_file) as file:
    points = json.load(file)
with open(out_file, 'w') as file:
    json.dump([sample(lat, lon) for lat, lon in points], file)
