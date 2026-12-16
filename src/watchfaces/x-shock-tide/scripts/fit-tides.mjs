/**
 * Derives the tidal constants of every port published by the Instituto
 * Hidrográfico de la Marina (IHM) from its official predictions, checks them on
 * a year that was not used for the fit, and writes scripts/ports.json.
 *
 *   node scripts/fit-tides.mjs [cacheFolder]
 *
 * Then run scripts/build-places.mjs to generate the files used by the watch.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  CONSTITUENT_NAMES,
  createTidePredictor,
  getConstituentState,
} from '../utils/tides.js';

const API = 'https://ideihm.covam.es/api-ihm/getmarea?format=json';
const FIT_YEARS = [2025, 2026];
const CHECK_YEAR = 2028;
const HOUR = 3600000;

// Ports that are less accurate than this on the check year are left out
const MAX_MINUTES_95 = 18;
const MAX_METRES_95 = 0.17;

const cache = process.argv[2] || join(tmpdir(), 'ihm-tides');
mkdirSync(cache, { recursive: true });

async function getJson(url, file) {
  const path = join(cache, file);
  if (!existsSync(path)) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${response.status} ${url}`);
    const text = await response.text();
    JSON.parse(text);
    writeFileSync(path, text);
  }
  return JSON.parse(readFileSync(path, 'utf8'));
}

async function loadYear(id, year) {
  const { mareas } = await getJson(
    `${API}&request=gettide&id=${id}&year=${year}`,
    `${id}-${year}.json`,
  );
  const rows = mareas.datos.marea.map(({ fecha, hora, altura, tipo }) => ({
    time: Date.parse(`${fecha}T${hora}:00Z`),
    height: Number(altura),
    isHigh: tipo === 'pleamar',
  }));
  if (rows.length < 1300) throw new Error(`only ${rows.length} tides`);
  return rows;
}

function solve(matrix, vector) {
  const n = vector.length;
  const m = matrix.map((row, i) => [...row, vector[i]]);
  for (let c = 0; c < n; c++) {
    let pivot = c;
    for (let r = c + 1; r < n; r++) {
      if (Math.abs(m[r][c]) > Math.abs(m[pivot][c])) pivot = r;
    }
    [m[c], m[pivot]] = [m[pivot], m[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const k = m[r][c] / m[c][c];
      for (let j = c; j <= n; j++) m[r][j] -= k * m[c][j];
    }
  }
  return m.map((row, i) => row[n] / row[i]);
}

/** Least squares on the heights, and on the slope being zero at each extreme */
function fit(rows) {
  const size = 1 + CONSTITUENT_NAMES.length * 2;
  const matrix = Array.from({ length: size }, () => new Array(size).fill(0));
  const vector = new Array(size).fill(0);

  const add = (row, target) => {
    for (let i = 0; i < size; i++) {
      vector[i] += row[i] * target;
      for (let j = 0; j < size; j++) matrix[i][j] += row[i] * row[j];
    }
  };

  for (const { time, height } of rows) {
    const values = [1];
    const slopes = [0];
    for (const name of CONSTITUENT_NAMES) {
      const { f, phase, speed } = getConstituentState(name, time);
      const perHour = speed * HOUR;
      values.push(f * Math.cos(phase), f * Math.sin(phase));
      slopes.push(-f * perHour * Math.sin(phase), f * perHour * Math.cos(phase));
    }
    add(values, height);
    add(slopes, 0);
  }

  const x = solve(matrix, vector);
  // Millimetres and tenths of a degree, to keep the watch file small
  return {
    z0: Math.round(x[0] * 1000),
    waves: CONSTITUENT_NAMES.flatMap((_, i) => {
      const a = x[1 + i * 2];
      const b = x[2 + i * 2];
      const lag = ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
      return [Math.round(Math.hypot(a, b) * 1000), Math.round(lag * 10)];
    }),
  };
}

function check(port, rows) {
  const minutes = [];
  const metres = [];
  let wrongType = 0;
  for (const { time, height, isHigh } of rows) {
    const from = time - 3 * HOUR;
    const next = createTidePredictor(port, from).getNextTide(from);
    if (next.isHigh !== isHigh) wrongType++;
    minutes.push(Math.abs(next.time - time) / 60000);
    metres.push(Math.abs(next.height - height));
  }
  const at = (list, q) =>
    [...list].sort((a, b) => a - b)[Math.floor(q * (list.length - 1))];
  return {
    wrongType,
    minutes50: at(minutes, 0.5),
    minutes95: at(minutes, 0.95),
    minutesMax: at(minutes, 1),
    metres95: at(metres, 0.95),
  };
}

const { estaciones } = await getJson(`${API}&request=getlist`, 'list.json');
const ports = [];

for (const { id, puerto, lat, lon } of estaciones.puertos) {
  try {
    const rows = [];
    for (const year of FIT_YEARS) rows.push(...(await loadYear(id, year)));
    const port = fit(rows);
    const r = check(port, await loadYear(id, CHECK_YEAR));
    const isGood =
      r.wrongType === 0 &&
      r.minutes95 <= MAX_MINUTES_95 &&
      r.metres95 <= MAX_METRES_95;

    console.log(
      `${isGood ? 'ok  ' : 'SKIP'} ${puerto.padEnd(42)} wrong ${r.wrongType}` +
        `  min ${r.minutes50.toFixed(1)}/${r.minutes95.toFixed(1)}/${r.minutesMax.toFixed(0)}` +
        `  m95 ${r.metres95.toFixed(2)}`,
    );
    if (isGood) ports.push({ id, name: puerto, lat: +lat, lon: +lon, ...port });
  } catch (error) {
    console.log(`SKIP ${puerto}: ${error.message}`);
  }
}

writeFileSync(
  new URL('./ports.json', import.meta.url),
  `[\n${ports.map((port) => JSON.stringify(port)).join(',\n')}\n]\n`,
);
console.log(`${ports.length} of ${estaciones.puertos.length} ports`);
