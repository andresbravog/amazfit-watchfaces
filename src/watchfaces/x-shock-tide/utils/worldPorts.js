import { closeSync, openAssetsSync, readSync } from '@zos/fs';
import {
  hashName,
  NAME_SIZE,
  PLACE_HEADER_SIZE,
  PLACE_SIZE,
  PLACES_PATH,
  STATION_SIZE,
  STATIONS_PATH,
  WAVE_COUNT,
} from './worldFormat';

const MAX_SAME_NAME = 12;

function withFile(path, callback) {
  const fd = openAssetsSync({ path });
  try {
    return callback((position, length) => {
      const buffer = new ArrayBuffer(length);
      const size = readSync({
        fd,
        buffer,
        options: { offset: 0, length, position },
      });
      if (!(size > 0)) {
        throw new Error(`cannot read ${path}`);
      }
      return new DataView(buffer);
    });
  } finally {
    closeSync(fd);
  }
}

/** Numbers of the stations for a name, the best known place first */
function findStations(name) {
  const hash = hashName(name);

  return withFile(PLACES_PATH, (read) => {
    const count = read(0, PLACE_HEADER_SIZE).getUint32(0, true);
    const at = (i) => PLACE_HEADER_SIZE + i * PLACE_SIZE;

    let low = 0;
    let high = count;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (read(at(middle), PLACE_SIZE).getUint32(0, true) < hash) {
        low = middle + 1;
      } else {
        high = middle;
      }
    }

    const stations = [];
    const rows = Math.min(MAX_SAME_NAME, count - low);
    if (rows > 0) {
      const view = read(at(low), rows * PLACE_SIZE);
      for (let i = 0; i < rows; i++) {
        if (view.getUint32(i * PLACE_SIZE, true) !== hash) {
          break;
        }
        stations.push(view.getUint16(i * PLACE_SIZE + 4, true));
      }
    }
    return stations;
  });
}

function parseStation(view) {
  let name = '';
  for (let i = 0; i < NAME_SIZE && view.getUint8(i) !== 0; i++) {
    name += String.fromCharCode(view.getUint8(i));
  }

  const waves = [];
  for (let i = 0; i < WAVE_COUNT * 2; i++) {
    waves.push(view.getUint16(NAME_SIZE + 6 + i * 2, true));
  }

  return {
    name,
    offsets: [view.getInt8(NAME_SIZE), view.getInt8(NAME_SIZE + 1)],
    scale: view.getUint8(NAME_SIZE + 2),
    z0: view.getInt16(NAME_SIZE + 4, true),
    waves,
  };
}

/**
 * @param {string} name Normalized name of a town
 * @param {(port: object) => boolean} isRightPlace
 */
export function findWorldPort(name, isRightPlace) {
  const numbers = findStations(name);
  if (numbers.length === 0) {
    return undefined;
  }

  return withFile(STATIONS_PATH, (read) => {
    for (const number of numbers) {
      const port = parseStation(read(number * STATION_SIZE, STATION_SIZE));
      if (isRightPlace(port)) {
        return port;
      }
    }
    return undefined;
  });
}
