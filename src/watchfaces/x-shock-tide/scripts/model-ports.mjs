/**
 * Ports for the towns without a tide station nearby, from the EOT20 model.
 *
 * The model is good on open coasts and bad in rivers, lagoons and seas almost
 * without tides. So a town only gets a port when the model agrees with the
 * real stations that are nearest to it.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CONSTITUENTS,
  createTidePredictor,
  getConstituentState,
} from '../utils/tides.js';

const MINUTE = 60000;
const DAY = 1440 * MINUTE;
const CONTROL_KM = 150;
const PORT_KM = 30; // between model ports
const MAX_SPREAD = 3; // degrees of M2 around the town
const MIN_RANGE = 0.3; // metres

/**
 * Ports accepted by hand, better than showing another city's tide. They start
 * from a real station or from the model at `sea`, moved by the published delay
 * when there is one. The ones without a delay can be wrong by an hour or more
 * in the rivers, and by several hours where there is almost no tide.
 */
const MANUAL_PORTS = [
  // Open coasts without stations around to check them
  { name: 'Casablanca', country: 'MA', lat: 33.6, lon: -7.62 },
  { name: 'Agadir', country: 'MA', lat: 30.42, lon: -9.6 },
  { name: 'Praia', country: 'CV', lat: 14.92, lon: -23.51 }, // see BAD_CLOCKS
  // The rule misses them by little, and most stations around agree (2 to 7 min)
  { name: 'Faro', timeZone: 'Europe/Lisbon', lat: 37.02, lon: -7.93 },
  { name: 'Busan', timeZone: 'Asia/Seoul', lat: 35.1, lon: 129.04 },
  { name: 'Dubai', timeZone: 'Asia/Dubai', lat: 25.26, lon: 55.28 },
  { name: 'Mumbai', timeZone: 'Asia/Kolkata', lat: 18.95, lon: 72.83 },
  // tidetimes.org.uk: 87 minutes after Herne Bay, 15 more or less. The range
  // is roughly a third larger.
  {
    name: 'London', timeZone: 'Europe/London', lat: 51.505, lon: -0.09,
    station: /^ticon\/herne_bay/, minutes: 87, ratio: 1.3,
  },
  // Comune di Venezia: 47 minutes after the platform in the open sea
  {
    name: 'Venezia', timeZone: 'Europe/Rome', lat: 45.43, lon: 12.33,
    sea: [45.31, 12.51], minutes: 47,
  },
  // NOAA: 48 (high) and 40 (low) minutes before Key West, 0.76 of its height
  {
    name: 'La Habana', timeZone: 'America/Havana', lat: 23.14, lon: -82.36,
    station: /^noaa\/8724580$/, minutes: -44, ratio: 0.76,
  },
  // Rivers: the tide is that of the mouth
  { name: 'Shanghai', timeZone: 'Asia/Shanghai', lat: 31.23, lon: 121.47, sea: [31.3, 121.9] },
  { name: 'Bangkok', timeZone: 'Asia/Bangkok', lat: 13.75, lon: 100.5, sea: [13.45, 100.6] },
  { name: 'Montevideo', timeZone: 'America/Montevideo', lat: -34.9, lon: -56.2 },
  // Seas almost without tides
  { name: 'Athina', timeZone: 'Europe/Athens', lat: 37.97, lon: 23.72, sea: [37.9, 23.6] },
  { name: 'Istanbul', timeZone: 'Europe/Istanbul', lat: 41.01, lon: 28.97 },
];
const BY_HAND_KM = 30;

/** Regions and islands are poor names for a port */
const REGION =
  /island|isl[ae]|insel|îles?\b|isol[ae]|ilhas?\b|provin|distri|county|condado|comté|grafschaft|region|región|région|land\b|sussex|archip|occidental|oriental|peninsula|cape\b.*island/i;

/** Stations one hour away from their neighbours and from the model */
export const BAD_CLOCKS = [
  'ticon/vigo-208a-esp-uhslc_rq',
  'ticon/praia_cape_verde-222a-cpv-uhslc_rq',
];

const turn = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
const mix = (a, b, part) => (a + part * (((b - a + 540) % 360) - 180) + 720) % 360;

/** EOT20 lacks some small waves, which follow from their larger neighbours */
function toConstituents(waves) {
  const all = { ...waves };
  const { M2, N2, S2 } = waves;
  if (N2) all.NU2 = [0.194 * N2[0], mix(N2[1], M2[1], 0.13)];
  if (S2) all.L2 = [0.028 * M2[0], mix(M2[1], S2[1], 0.5)];
  if (waves['2N2']) all.MU2 = [1.2 * waves['2N2'][0], waves['2N2'][1]];
  return Object.entries(all).map(([name, [amplitude, phase]]) => ({
    name,
    amplitude,
    phase,
  }));
}

/** The same tide, some minutes later and higher or lower */
function shiftTide(constituents, minutes = 0, ratio = 1) {
  return constituents
    .filter(({ name }) => name in CONSTITUENTS)
    .map(({ name, amplitude, phase }) => {
      const degrees =
        (getConstituentState(name, 0).speed * MINUTE * minutes * 180) / Math.PI;
      return { name, amplitude: amplitude * ratio, phase: (phase + degrees + 720) % 360 };
    });
}

function getTides(port, from, to) {
  const tides = [];
  let time = from;
  while (time < to) {
    const predictor = createTidePredictor(port, time);
    const end = Math.min(to, time + 5 * DAY);
    while (time < end) {
      const tide = predictor.getNextTide(time);
      tides.push(tide);
      time = tide.time + MINUTE;
    }
  }
  return tides;
}

const START = Date.UTC(2027, 2, 1);

function getRange(port) {
  const heights = getTides(port, START, START + 30 * DAY).map((t) => t.height);
  return Math.max(...heights) - Math.min(...heights);
}

/** Minutes between the tides of a station and those of the model */
function getError(real, model) {
  const modelTides = getTides(model, START - DAY / 4, START + 59.25 * DAY);
  const errors = getTides(real, START, START + 59 * DAY)
    .map((tide) =>
      Math.min(
        ...modelTides
          .filter((other) => other.isHigh === tide.isHigh)
          .map((other) => Math.abs(other.time - tide.time) / MINUTE),
      ),
    )
    .sort((a, b) => a - b);
  const at = (part) => errors[Math.floor(part * (errors.length - 1))];
  return { typical: at(0.5), bad: at(0.95) };
}

/**
 * @param {object} options
 * @param {{ lat: number, lon: number, links: number }[]} options.places
 * @param {{ id: string, lat: number, lon: number, waves: number[] }[]} options.controls
 * @param {object[]} options.stations The tide database
 * @param {string} options.folder EOT20 files
 * @param {string} options.cache
 * @param {Function} options.Grid
 * @param {Function} options.distance
 * @param {(constituents: object[]) => number[]} options.toWaves
 * @returns {{ ports: object[], places: object[] }} The ports, and the towns
 *   that may use them
 */
export function getModelPorts({
  places, controls, stations, folder, cache, Grid, distance, toWaves,
}) {
  const manual = MANUAL_PORTS.map((port) => ({
    ...port,
    lat: port.sea ? port.sea[0] : port.lat,
    lon: port.sea ? port.sea[1] : port.lon,
  }));
  const points = [...controls, ...places, ...manual];
  const input = join(cache, 'model-points.json');
  const output = join(cache, 'model-samples.json');
  writeFileSync(input, JSON.stringify(points.map(({ lat, lon }) => [lat, lon])));
  execFileSync('python3', [
    '-I', fileURLToPath(new URL('./sample-model.py', import.meta.url)),
    folder, input, output,
  ], { stdio: 'inherit' });
  const samples = JSON.parse(readFileSync(output, 'utf8'));

  const sampled = points.map((point, i) => {
    const sample = samples[i];
    if (!sample) return undefined;
    const constituents = toConstituents(sample.waves);
    const model = { z0: 0, waves: toWaves(constituents) };
    return { ...sample, point, lat: point.lat, lon: point.lon, constituents, model };
  });

  const grid = new Grid();
  const checked = sampled.slice(0, controls.length).filter(Boolean);
  for (const control of checked) {
    control.error = getError({ z0: 0, waves: control.point.waves }, control.model);
    grid.add(control);
  }

  const isNear = (list, point) =>
    list.some((other) => distance(point, other) < BY_HAND_KM);

  const isReliable = (item, minControlKm = 0) => {
    if (item.spread > MAX_SPREAD || getRange(item.model) < MIN_RANGE) return false;
    const [amplitude, phase] = item.waves.M2;
    const near = grid
      .near(item, CONTROL_KM)
      .filter(({ item: other, km }) => {
        const [otherAmplitude, otherPhase] = other.waves.M2;
        const ratio = amplitude / otherAmplitude;
        return (
          km >= minControlKm &&
          turn(phase, otherPhase) < 40 && ratio > 0.5 && ratio < 2
        );
      })
      .slice(0, 3)
      .map(({ item: { error } }) => error.typical <= 12 && error.bad <= 40);
    return near[0] === true && near.filter(Boolean).length * 2 > near.length;
  };

  // How well the rule works: stations judged only by others 40 km away
  const judged = checked.filter(
    (c) => !isNear(MANUAL_PORTS, c) && isReliable(c, 40),
  );
  const at = (key, part) => {
    const sorted = judged.map((c) => c.error[key]).sort((a, b) => a - b);
    return Math.round(sorted[Math.floor(part * (sorted.length - 1))]);
  };
  const share = (test) =>
    `${Math.round((judged.filter(test).length / judged.length) * 100)}%`;
  console.log(
    `model rule on ${judged.length} of ${checked.length} stations: ` +
      `typical error ${at('typical', 0.5)} min, 90% of ports under ${at('typical', 0.9)}; ` +
      `within 15 min ${share((c) => c.error.typical <= 15)}, ` +
      `over 30 min ${share((c) => c.error.typical > 30)}`,
  );
  console.log(
    'worst:',
    [...judged].sort((a, b) => b.error.typical - a.error.typical).slice(0, 15)
      .map((c) => `${c.point.id} ${Math.round(c.error.typical)}`).join(', '),
  );

  const ports = MANUAL_PORTS.map((port, i) => {
    const source = port.station
      ? stations.find((s) => port.station.test(s.id)).harmonic_constituents
      : sampled[controls.length + places.length + i].constituents;
    return { ...port, constituents: shiftTide(source, port.minutes, port.ratio) };
  });

  const portGrid = new Grid();
  ports.forEach((port) => portGrid.add(port));

  const accepted = places.filter((place) => isNear(MANUAL_PORTS, place));
  sampled
    .slice(controls.length, controls.length + places.length)
    .filter((item) => item && !isNear(MANUAL_PORTS, item) && isReliable(item))
    .map((item) => ({
      ...item,
      isRegion: [...item.point.names.keys()].some((name) => REGION.test(name)),
    }))
    .sort((a, b) => a.isRegion - b.isRegion || b.point.links - a.point.links)
    .forEach(({ point, constituents }) => {
      accepted.push(point);
      if (portGrid.nearest(point, PORT_KM)) return;
      const [name] = [...point.names].sort((a, b) => b[1] - a[1])[0];
      const port = { name, country: point.country, lat: point.lat, lon: point.lon, constituents };
      portGrid.add(port);
      ports.push(port);
    });

  return { ports, places: accepted };
}
