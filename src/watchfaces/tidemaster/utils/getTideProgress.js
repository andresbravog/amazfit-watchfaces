import { createTidePredictor } from './tides';

const HOUR = 3600000;
const MINUTE = 60000;

/**
 * High or low tides before and after a moment.
 * @returns {{ previous: number, next: number, isNextHigh: boolean }}
 */
export function getTidesAround(port, utc) {
  const predictor = createTidePredictor(port, utc);
  const next = predictor.getNextTide(utc);

  // Some places have a single high tide a day, so it can be far behind
  let previous = undefined;
  let from = utc - 26 * HOUR;
  while (from < utc) {
    const { time } = predictor.getNextTide(from);
    if (time >= utc) break;
    previous = time;
    from = time + MINUTE;
  }

  return {
    previous: previous === undefined ? next.time - 6.2 * HOUR : previous,
    next: next.time,
    isNextHigh: next.isHigh,
  };
}

/** Degrees of the tide hand: high tide is up, low tide is down, clockwise */
export function getTideAngle({ previous, next, isNextHigh }, utc) {
  const progress = Math.max(0, Math.min((utc - previous) / (next - previous), 1));
  return (isNextHigh ? 180 : 0) + progress * 180;
}
