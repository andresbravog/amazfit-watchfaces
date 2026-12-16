const DAY = 1440;

/**
 * How to draw the hours of daylight on a dial of 24 hours.
 * @param {object} forecast What the weather sensor returns
 * @returns {{ start: number, length: number, middle: number } | undefined}
 *   In minutes; undefined when the watch does not know them
 */
export function getDaylight(forecast) {
  const { tideData } = forecast || {};
  const today = tideData && tideData.count > 0 && tideData.data[0];
  if (!today || !today.sunrise || !today.sunset) return undefined;

  const start = today.sunrise.hour * 60 + today.sunrise.minute;
  const end = today.sunset.hour * 60 + today.sunset.minute;
  const length = (end - start + DAY) % DAY;
  // Also false for NaN
  if (!(length > 0)) return undefined;

  return { start, length, middle: (start + length / 2) % DAY };
}

/** Whether it is day at a minute of the day */
export function isDaylight({ start, length }, minute) {
  return (minute - start + DAY) % DAY <= length;
}
