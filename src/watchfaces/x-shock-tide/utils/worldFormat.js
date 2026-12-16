/**
 * Layout of the files with the tides of the rest of the world, shared by
 * scripts/build-world.mjs and utils/worldPorts.js. Little endian.
 *
 * stations: name (ASCII, NAME_SIZE bytes), UTC offsets in January and July
 *   (int8, quarters of an hour), top of the chart (uint8, metres), unused byte,
 *   mean level (int16, mm), then amplitude (uint16, mm) and phase lag
 *   (uint16, tenths of a degree) of each constituent.
 * places: number of rows (uint32), then rows with the hash of the name (uint32) and station number (uint16), sorted by
 *   hash; the best known place goes first among equal names.
 */
export const NAME_SIZE = 26;
export const WAVE_COUNT = 18;
export const STATION_SIZE = NAME_SIZE + 4 + 2 + WAVE_COUNT * 4;
export const PLACE_HEADER_SIZE = 4;
export const PLACE_SIZE = 6;

export const STATIONS_PATH = 'raw/world-stations.bin';
export const PLACES_PATH = 'raw/world-places.bin';

/** FNV-1a, 32 bits */
export function hashName(name) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < name.length; i++) {
    hash = Math.imul(hash ^ name.charCodeAt(i), 0x01000193);
  }
  return hash >>> 0;
}
