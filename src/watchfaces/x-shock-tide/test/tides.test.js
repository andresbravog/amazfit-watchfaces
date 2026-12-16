// Run with: bun test
import { describe, expect, mock, test } from 'bun:test';
import { closeSync, openSync, readSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { getTideView } from '../utils/getTideView';
import { createTidePredictor } from '../utils/tides';

// The file functions of the watch, on top of those of the computer
mock.module('@zos/fs', () => ({
  openAssetsSync: ({ path }) =>
    openSync(
      fileURLToPath(new URL(`../design/${path}`, import.meta.url)),
    ),
  readSync: ({ fd, buffer, options }) =>
    readSync(fd, new Uint8Array(buffer), 0, options.length, options.position),
  closeSync: (fd) => closeSync(fd),
}));

const {
  DEFAULT_PORT: PORT,
  findPort,
  getUtcOffset,
} = await import('../utils/findPort');

const MINUTE = 60000;

// Official predictions for Bilbao (UTC), © Instituto Hidrográfico de la Marina
const OFFICIAL = [
  ['2025-12-21T03:58Z', 3.982, true],
  ['2025-12-21T10:12Z', 1.026, false],
  ['2025-12-21T16:21Z', 3.765, true],
  ['2025-12-21T22:19Z', 1.127, false],
  ['2026-12-15T00:43Z', 1.496, false],
  ['2026-12-15T07:00Z', 3.624, true],
  ['2026-12-15T13:16Z', 1.406, false],
  ['2026-12-15T19:24Z', 3.305, true],
];

describe('tide prediction', () => {
  test.each(OFFICIAL)('matches the official tide at %s', (iso, height, isHigh) => {
    const time = Date.parse(iso);
    const from = time - 180 * MINUTE;
    const next = createTidePredictor(PORT, from).getNextTide(from);

    expect(next.isHigh).toBe(isHigh);
    expect(Math.abs(next.time - time) / MINUTE).toBeLessThan(13);
    expect(Math.abs(next.height - height)).toBeLessThan(0.1);
  });
});

describe('tide view', () => {
  test('shows local times across midnight, in winter time', () => {
    // 21:52 CET; the next low is officially 01:44 CET on the 16th
    const utc = Date.parse('2026-12-15T20:52:30Z');
    const { next, bars } = getTideView(PORT, { utc, hour: 21, minute: 52 }, 6);

    expect(next.isHigh).toBe(false);
    expect(next.hour).toBeLessThan(3);
    expect(bars).toHaveLength(13);
    expect(bars[6].hour).toBe(22);
    expect(bars[0].hour).toBe(16);
    expect(bars[12].hour).toBe(4);
  });

  test('shows summer time (UTC+2)', () => {
    const utc = Date.parse('2026-07-01T10:00:00Z');
    const { next } = getTideView(PORT, { utc, hour: 12, minute: 0 }, 6);
    const expected = new Date(
      createTidePredictor(PORT, utc).getNextTide(utc).time + 120 * MINUTE,
    );
    const shown = next.hour * 60 + next.minute;
    const wanted = expected.getUTCHours() * 60 + expected.getUTCMinutes();
    expect(Math.abs(shown - wanted)).toBeLessThanOrEqual(1);
  });
});

describe('port of a city', () => {
  test.each([
    ['SOPELANA', 'Bilbao'],
    ['Getxo', 'Bilbao'],
    ['Ondarroa', 'Bermeo'],
    ['Zarautz', 'Pasajes'],
    ['Santoña', 'Santander'],
    ['Bermeo', 'Bermeo'],
    ['Donostia / San Sebastián', 'Pasajes'],
    ['Santander, Cantabria', 'Santander'],
    ['Gijón', 'Gijón'],
    ['Cádiz', 'Cádiz'],
    ['Tarifa', 'Tarifa'],
    ['Las Palmas de Gran Canaria', 'Puerto de la Luz'],
  ])('%s uses %s', (city, port) => {
    expect(findPort(city)?.name).toBe(port);
  });

  test('does not guess for unknown cities', () => {
    expect(findPort('Madrid')).toBeUndefined();
    expect(findPort('')).toBeUndefined();
    expect(findPort(undefined)).toBeUndefined();
  });
});

// Official predictions for Boston (UTC), NOAA station 8443970
const BOSTON = [
  ['2026-12-15T01:53Z', false],
  ['2026-12-15T08:10Z', true],
  ['2026-12-15T14:08Z', false],
  ['2026-12-15T20:16Z', true],
  ['2026-12-16T02:38Z', false],
  ['2026-12-16T08:54Z', true],
];

describe('ports of the world', () => {
  const CET = 4;
  const at = (hours) => (hours * 4 + 96) % 96;

  test.each([
    ['Boston', -5, 'Boston'],
    ['San Francisco', -8, 'San Francisco'],
    ['Honolulu', -10, 'Honolulu'],
    ['New York', -5, 'New York'],
    ['Dublin', 0, 'Dublin'],
    ['Sydney', 11, 'Sydney'],
    ['Hamburg', 1, 'Cranz'],
    ['Ámsterdam', 1, 'I Jmuiden'],
    ['Londres', 0, 'London'],
    ['Venecia', 1, 'Venezia'],
    ['La Habana', -5, 'La Habana'],
    ['Oporto', 0, 'Porto'],
    ['Faro', 0, 'Faro'],
    ['Casablanca', 1, 'Casablanca'],
    ['Shanghái', 8, 'Shanghai'],
  ])('%s at UTC%i uses %s', (city, hours, port) => {
    expect(findPort(city, at(hours))?.name).toContain(port);
  });

  test('tells apart towns with the same name by their time zone', () => {
    expect(findPort('Santander', CET).name).toBe('Santander');
    expect(findPort('Cádiz', at(-5))?.name).not.toBe('Cádiz');

    const east = findPort('Portland', at(-5));
    const west = findPort('Portland', at(-8));
    expect(east?.name).toBeDefined();
    expect(east.name).not.toBe(west?.name);
  });

  test('computes the offset across midnight', () => {
    const offset = (iso, hour, minute) =>
      getUtcOffset({ utc: Date.parse(iso), hour, minute });

    expect(offset('2026-12-15T23:30:10Z', 0, 30)).toBe(CET);
    expect(offset('2026-12-15T01:00:50Z', 20, 0)).toBe(at(-5));
    expect(offset('2026-12-15T20:00:00Z', 1, 30)).toBe(at(5.5));
  });

  test('matches the official NOAA tides of Boston', () => {
    const port = findPort('Boston', at(-5));
    for (const [iso, isHigh] of BOSTON) {
      const time = Date.parse(iso);
      const from = time - 180 * MINUTE;
      const next = createTidePredictor(port, from).getNextTide(from);
      expect(next.isHigh).toBe(isHigh);
      expect(Math.abs(next.time - time) / MINUTE).toBeLessThan(15);
    }
  });
});
