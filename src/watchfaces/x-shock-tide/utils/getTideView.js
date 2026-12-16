import { createTidePredictor } from './tides';

const MINUTE = 60000;
const HOUR = 60 * MINUTE;

/**
 * Everything the tide widgets show, in the watch's local time.
 * Local times are counted from the current wall clock, so no time zone
 * information is needed.
 *
 * @param {object} port Tidal constants
 * @param {{ utc: number, hour: number, minute: number }} now
 * @param {number} hoursAround Hours to show on each side of the current one
 */
export function getTideView(port, { utc, hour, minute }, hoursAround) {
  const predictor = createTidePredictor(port, utc);
  const minuteStart = utc - (utc % MINUTE);

  const next = predictor.getNextTide(utc);
  const minutesLeft = Math.round((next.time - minuteStart) / MINUTE);
  const nextMinutes = (hour * 60 + minute + minutesLeft) % 1440;

  // The middle bar is the closest whole hour
  const shift = minute >= 30 ? 1 : 0;
  const middleTime = minuteStart - minute * MINUTE + shift * HOUR;

  const bars = [];
  for (let i = -hoursAround; i <= hoursAround; i++) {
    bars.push({
      height: predictor.getHeight(middleTime + i * HOUR),
      hour: (hour + shift + i + 24) % 24,
      isPast: i < 0,
    });
  }

  return {
    next: {
      isHigh: next.isHigh,
      hour: Math.floor(nextMinutes / 60),
      minute: nextMinutes % 60,
    },
    bars,
  };
}
