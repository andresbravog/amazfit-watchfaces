import { normalizePlace } from './normalizePlace';
import { PORTS } from './ports';
import { findWorldPort } from './worldPorts';

const QUARTERS_PER_DAY = 96;

export const DEFAULT_PORT = PORTS.find(({ name }) => name === 'Bilbao');

/** Difference between the watch and UTC, in quarters of an hour */
export function getUtcOffset({ utc, hour, minute }) {
  const utcMinutes = Math.floor(utc / 60000) % 1440;
  const quarters = Math.round((hour * 60 + minute - utcMinutes) / 15);
  return (quarters + QUARTERS_PER_DAY) % QUARTERS_PER_DAY;
}

/**
 * Port whose tides apply to a town, or undefined for an unknown one.
 * The time zone tells apart towns with the same name in different countries.
 *
 * @param {string} cityName
 * @param {number} [utcOffset] See getUtcOffset
 */
export function findPort(cityName, utcOffset) {
  const name = normalizePlace(cityName);
  if (!name) {
    return undefined;
  }

  const isRightPlace = ({ offsets }) =>
    utcOffset === undefined ||
    offsets.some(
      (offset) => (offset + QUARTERS_PER_DAY) % QUARTERS_PER_DAY === utcOffset,
    );

  // "Donostia / San Sebastián", "Barakaldo-Baracaldo"
  const parts = [name, ...name.split(/[/-]/)]
    .map((part) => part.trim())
    .filter((part, i, all) => part.length > 1 && all.indexOf(part) === i);

  for (const part of parts) {
    const port = PORTS.find(
      (item) => item.places.includes(`|${part}|`) && isRightPlace(item),
    );
    if (port) {
      return port;
    }
  }

  for (const part of parts) {
    try {
      const port = findWorldPort(part, isRightPlace);
      if (port) {
        return port;
      }
    } catch (error) {
      console.log('cannot read the world ports', error);
      return undefined;
    }
  }

  return undefined;
}
