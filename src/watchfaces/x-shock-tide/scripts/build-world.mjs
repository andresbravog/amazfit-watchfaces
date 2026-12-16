/**
 * Writes the tides of the rest of the world (design/raw/world-*.bin).
 * Run build-assets.py afterwards to copy them to every screen size.
 *
 *   npm install --no-save --ignore-scripts @neaps/tide-database@0.10.20260924
 *   node scripts/build-world.mjs <cacheFolder> <pathOfTheDatabaseModule> <eot20Folder>
 *
 * Tides: stations of the Neaps tide database (NOAA, TICON-4, Kartverket...)
 * whose licence allows any use, and the EOT20 model where there is none
 * (ocean_tides of https://doi.org/10.17882/79489). Places: Wikidata (CC0).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { BAD_CLOCKS, getModelPorts } from './model-ports.mjs';
import { normalizePlace } from '../utils/normalizePlace.js';
import { CONSTITUENT_NAMES, createTidePredictor } from '../utils/tides.js';
import {
  hashName,
  NAME_SIZE,
  PLACE_HEADER_SIZE,
  PLACE_SIZE,
  STATION_SIZE,
} from '../utils/worldFormat.js';

const MIN_DISTANCE_KM = 15; // between stations
const MAX_PLACE_KM = 40;
const MIN_POPULATION = 2000;
const SCALES = [1, 2, 5, 10, 16]; // metres, one chart image each
const HOUR = 3600000;
// Our astronomical arguments leave out the constant part of these
const LAG_OFFSET = { K1: -90, O1: 90, P1: 90, Q1: 90, L2: 180 };

const [cache, databasePath, modelFolder] = process.argv.slice(2);
mkdirSync(cache, { recursive: true });
const { stations } = await import(databasePath);

const spanish = JSON.parse(
  readFileSync(new URL('./ports.json', import.meta.url), 'utf8'),
);

function distance(a, b) {
  const rad = Math.PI / 180;
  let dLon = Math.abs(a.lon - b.lon);
  if (dLon > 180) dLon = 360 - dLon;
  const x = dLon * rad * Math.cos(((a.lat + b.lat) / 2) * rad);
  return Math.hypot(x, (a.lat - b.lat) * rad) * 6371;
}

/** Cells of one degree, to avoid comparing everything with everything */
class Grid {
  cells = new Map();
  add(item) {
    const key = `${Math.floor(item.lat)},${Math.floor(item.lon)}`;
    if (!this.cells.has(key)) this.cells.set(key, []);
    this.cells.get(key).push(item);
  }
  near(point, maxKm) {
    const found = [];
    const reach = Math.min(
      180,
      Math.ceil(maxKm / 111 / Math.max(0.05, Math.cos((point.lat * Math.PI) / 180))),
    );
    for (let y = -1; y <= 1; y++) {
      for (let x = -reach; x <= reach; x++) {
        const lon = ((Math.floor(point.lon) + x + 540) % 360) - 180;
        const cell = this.cells.get(`${Math.floor(point.lat) + y},${lon}`);
        for (const item of cell || []) {
          const km = distance(point, item);
          if (km < maxKm) found.push({ item, km });
        }
      }
    }
    return found.sort((a, b) => a.km - b.km);
  }
  nearest(point, maxKm) {
    return this.near(point, maxKm)[0]?.item;
  }
}

function getOffset(timeZone, month) {
  const date = new Date(Date.UTC(2026, month, 15, 12));
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric',
    day: 'numeric', hour: 'numeric', minute: 'numeric',
  }).formatToParts(date);
  const get = (type) => Number(parts.find((p) => p.type === type).value);
  const local = Date.UTC(
    get('year'), get('month') - 1, get('day'), get('hour'), get('minute'),
  );
  return Math.round((local - date) / HOUR * 4);
}

const toWaves = (constituents) =>
  CONSTITUENT_NAMES.flatMap((name) => {
    const wave = constituents.find((c) => c.name === name);
    if (!wave) return [0, 0];
    const lag = (wave.phase + (LAG_OFFSET[name] || 0) + 720) % 360;
    return [Math.round(wave.amplitude * 1000), Math.round(lag * 10)];
  });

function getPort(constituents) {
  const waves = toWaves(constituents);

  let low = 0;
  let high = 0;
  for (let month = 0; month < 24; month++) {
    const start = Date.UTC(2026, month, 15);
    const tide = createTidePredictor({ z0: 0, waves }, start);
    for (let h = -360; h < 372; h++) {
      const height = tide.getHeight(start + h * HOUR);
      low = Math.min(low, height);
      high = Math.max(high, height);
    }
  }
  const scale = SCALES.find((s) => s >= high - low) || SCALES[SCALES.length - 1];
  return { z0: Math.round(-low * 1000), waves, scale, range: high - low };
}

const toAscii = (name) =>
  name.replace(/\s*[(,].*/, '').replace(/ø/g, 'o').replace(/Ø/g, 'O')
    .normalize('NFD').replace(/[^\x20-\x7e]/g, '').trim().slice(0, NAME_SIZE);

// ---- Places
async function fetchCsv(query) {
  for (let attempt = 0; attempt < 6; attempt++) {
    try {
      const response = await fetch(
        `https://query.wikidata.org/sparql?query=${encodeURIComponent(query)}`,
        {
          headers: { 'User-Agent': 'tide-port-table/1.0', Accept: 'text/csv' },
          signal: AbortSignal.timeout(90000),
        },
      );
      const text = await response.text();
      // A query that runs out of time ends with a Java error
      if (response.ok && !/Exception/.test(text)) return text;
      const seconds = Number(response.headers.get('retry-after')) || 20;
      await new Promise((resolve) => setTimeout(resolve, seconds * 1000));
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 20000));
    }
  }
  return undefined;
}

// The code NL belongs to the Kingdom, not to the country of the towns
const COUNTRY_ITEMS = { NL: 'VALUES ?k { wd:Q55 }' };

async function getPlaces(country, west, east) {
  const file = join(cache, `${country}_${west}_${east}.csv`);
  if (!existsSync(file)) {
    const lang = '"en","es","fr","de","it","pt"';
    const text = await fetchCsv(`SELECT ?i ?c ?links ?n WHERE {
      ${COUNTRY_ITEMS[country] || `?k wdt:P297 "${country}".`} ?i wdt:P17 ?k; wdt:P1082 ?pop;
        p:P625/psv:P625 ?v; wikibase:sitelinks ?links.
      ?v wikibase:geoLongitude ?x; wikibase:geoLatitude ?y.
      FILTER(?pop >= ${MIN_POPULATION} && ?links >= 4)
      FILTER(?x >= ${west} && ?x < ${east})
      BIND(CONCAT(STR(?x), " ", STR(?y)) AS ?c)
      ?i rdfs:label ?n. FILTER(LANG(?n) IN (${lang})) }`);
    if (text === undefined) {
      console.log(`no places for ${country} ${west}..${east}`);
      return [];
    }
    writeFileSync(file, text);
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  const places = new Map();
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/).slice(1)) {
    const match = line.match(/^([^,]+),([-\d.E]+) ([-\d.E]+),(\d+),"?(.*?)"?$/);
    if (!match) continue;
    const [, id, lon, lat, links, name] = match;
    if (!places.has(id)) {
      places.set(id, { lon: +lon, lat: +lat, links: +links, country, names: new Map() });
    }
    const { names } = places.get(id);
    names.set(name, (names.get(name) || 0) + 1);
  }
  return [...places.values()];
}

const BANDS = {
  US: [-180, -115, -100, -92, -87, -83, -80, -77, -75, -73, -71, 180],
  CA: [-180, -100, -70, 180],
  JP: [-180, 133, 136, 139, 180],
  DE: [-180, 8.5, 10, 180],
  FR: [-180, -1, 1, 3, 180],
  GB: [-180, -3, -1.5, 0, 180],
  IT: [-180, 10, 13, 180],
  IN: [-180, 76, 80, 180],
  CN: [-180, 114, 119, 180],
};

const accepted = stations.filter(
  (s) =>
    s.type === 'reference' &&
    s.quality?.accepted &&
    !BAD_CLOCKS.includes(s.id) &&
    s.license?.commercial_use &&
    s.harmonic_constituents.some((c) => c.name === 'M2'),
);

const places = new Grid();
const allPlaces = [];
const countries = new Set([...stations.map((s) => s.country_code), 'MA']);
for (const country of [...countries].filter(Boolean).sort()) {
  const bands = BANDS[country] || [-180, 181];
  for (let b = 0; b < bands.length - 1; b++) {
    for (const place of await getPlaces(country, bands[b], bands[b + 1])) {
      places.add(place);
      allPlaces.push(place);
    }
  }
}

// ---- Stations
/**
 * The scores of the stations of a city are almost equal, so the one named
 * after the city goes first: "Boston" rather than its neighbour "Lynn".
 * Stations up a river, where the tide arrives distorted (large M4), go last.
 */
function getRank(station) {
  const point = { lat: station.latitude, lon: station.longitude };
  const name = normalizePlace(toAscii(station.name));
  let bonus = 0;
  for (const { item } of places.near(point, MIN_DISTANCE_KM)) {
    const fame = Math.min(item.links, 300) / 20;
    for (const label of item.names.keys()) {
      const town = normalizePlace(label);
      if (name === town) bonus = Math.max(bonus, 10 + fame);
      else if (name.startsWith(`${town} `)) bonus = Math.max(bonus, 5 + fame);
    }
  }
  const getAmplitude = (wave) =>
    station.harmonic_constituents.find((c) => c.name === wave)?.amplitude || 0;
  const distortion =
    getAmplitude('M2') > 0.1
      ? Math.min(0.3, getAmplitude('M4') / getAmplitude('M2'))
      : 0;
  if (distortion > 0.15) bonus = 0;
  return station.quality.score + bonus - 50 * distortion;
}

const candidates = accepted
  .map((station) => ({ station, rank: getRank(station) }))
  .sort((a, b) => b.rank - a.rank)
  .map(({ station }) => station);

const grid = new Grid();
for (const port of spanish) grid.add({ ...port, isSpanish: true });

const world = [];
for (const station of candidates) {
  const point = { lat: station.latitude, lon: station.longitude };
  if (grid.nearest(point, MIN_DISTANCE_KM)) continue;
  const name = toAscii(station.name) || toAscii(station.locality || '');
  if (!name) continue;
  const item = {
    ...point,
    ...getPort(station.harmonic_constituents),
    index: world.length,
    name,
    country: station.country_code,
    offsets: [getOffset(station.timezone, 0), getOffset(station.timezone, 6)],
  };
  grid.add(item);
  world.push(item);
}
console.log(`${world.length} stations`);

// ---- Towns without a station: the model, where it can be trusted
const known = new Grid();
for (const station of stations) {
  if (!station.timezone) continue;
  known.add({ lat: station.latitude, lon: station.longitude, station });
}
function getTimeZone(place) {
  if (place.country === 'MA') return 'Africa/Casablanca';
  return known
    .near(place, 1000)
    .find(({ item }) => item.station.country_code === place.country)?.item.station
    .timezone;
}

const controls = stations
  .filter(
    (s) =>
      s.type === 'reference' &&
      s.quality?.accepted &&
      !BAD_CLOCKS.includes(s.id) &&
      s.harmonic_constituents.some((c) => c.name === 'M2' && c.amplitude > 0),
  )
  .map((s) => ({
    id: s.id,
    lat: s.latitude,
    lon: s.longitude,
    waves: toWaves(s.harmonic_constituents),
  }));
for (const port of spanish) controls.push({ ...port, id: `ihm/${port.name}` });

const modelGrid = new Grid();
const uncovered = allPlaces.filter((place) => !grid.nearest(place, MAX_PLACE_KM));
const model = getModelPorts({
  places: uncovered, controls, stations, folder: modelFolder, cache, Grid, distance, toWaves,
});
const modelPlaces = new Set(model.places);
for (const port of model.ports) {
  const timeZone = port.timeZone || getTimeZone(port);
  const name = toAscii(port.name);
  if (!timeZone || !name) continue;
  const item = {
    lat: port.lat,
    lon: port.lon,
    ...getPort(port.constituents),
    index: world.length,
    name,
    country: port.country,
    offsets: [getOffset(timeZone, 0), getOffset(timeZone, 6)],
    isModel: true,
  };
  modelGrid.add(item);
  world.push(item);
}
const modelPorts = world.filter((item) => item.isModel);
console.log(`${modelPorts.length} model ports for ${modelPlaces.size} towns`);
console.log(modelPorts.map((p) => `${p.name} ${p.country || ''}`).join(', '));

const stationBytes = new DataView(new ArrayBuffer(world.length * STATION_SIZE));
world.forEach((station, i) => {
  let at = i * STATION_SIZE;
  for (let c = 0; c < station.name.length; c++) {
    stationBytes.setUint8(at + c, station.name.charCodeAt(c));
  }
  at += NAME_SIZE;
  stationBytes.setInt8(at, station.offsets[0]);
  stationBytes.setInt8(at + 1, station.offsets[1]);
  stationBytes.setUint8(at + 2, station.scale);
  stationBytes.setInt16(at + 4, station.z0, true);
  station.waves.forEach((value, w) => {
    stationBytes.setUint16(at + 6 + w * 2, value, true);
  });
});

// ---- Names
const found = new Map(); // name -> [{ links, station }]
for (const place of allPlaces) {
  const station =
    grid.nearest(place, MAX_PLACE_KM) ||
    (modelPlaces.has(place) && modelGrid.nearest(place, MAX_PLACE_KM));
  if (!station || station.isSpanish) continue;
  for (const label of place.names.keys()) {
    for (const part of new Set([label, ...label.split(' / ')])) {
      const name = normalizePlace(part);
      if (name.length < 2 || !/^[a-z0-9.' -]+$/.test(name)) continue;
      if (!found.has(name)) found.set(name, []);
      found.get(name).push({ links: place.links, station });
    }
  }
}
// The stations' own names, after any town with the same name
for (const station of world) {
  const name = normalizePlace(station.name);
  if (!found.has(name)) found.set(name, []);
  found.get(name).push({ links: -1, station });
}

const rows = [];
for (const [name, places] of found) {
  const seen = new Set();
  for (const { station } of places.sort((a, b) => b.links - a.links)) {
    // Only the first one of each time zone can ever be chosen
    const key = station.offsets.join();
    if (seen.has(key)) continue;
    seen.add(key);
    rows.push({ hash: hashName(name), order: rows.length, index: station.index });
  }
}
rows.sort((a, b) => a.hash - b.hash || a.order - b.order);
const placeBytes = new DataView(
  new ArrayBuffer(PLACE_HEADER_SIZE + rows.length * PLACE_SIZE),
);
placeBytes.setUint32(0, rows.length, true);
rows.forEach(({ hash, index }, i) => {
  const at = PLACE_HEADER_SIZE + i * PLACE_SIZE;
  placeBytes.setUint32(at, hash, true);
  placeBytes.setUint16(at + 4, index, true);
});

const out = new URL('../design/raw/', import.meta.url);
mkdirSync(out, { recursive: true });
writeFileSync(new URL('world-stations.bin', out), new Uint8Array(stationBytes.buffer));
writeFileSync(new URL('world-places.bin', out), new Uint8Array(placeBytes.buffer));
console.log(
  `${found.size} names, ${rows.length} rows, ` +
    `${Math.round((stationBytes.byteLength + placeBytes.byteLength) / 1024)} KB`,
);
const scales = {};
for (const { scale } of world) scales[scale] = (scales[scale] || 0) + 1;
console.log('scales', scales, 'largest', Math.max(...world.map((s) => s.range)).toFixed(1));
