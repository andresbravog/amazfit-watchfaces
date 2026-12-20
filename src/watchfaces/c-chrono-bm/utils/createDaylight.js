import { createWidget, prop, show_level, widget } from '@zos/ui';
import { SCREEN } from './createHands';
import { getDaylight } from './getDaylight';
import { HAND_AXES } from './glyphs';

/**
 * The light of the day on a dial of 24 hours, turned so that it goes from sunrise to sunset.
 * Needs the images day-1 (half an hour) to day-47.
 * @param {number[]} center Of the dial, in screen pixels
 * @returns {(forecast: object) => void} Hides the light when the watch does not know the hours
 */
export function createDaylight([x, y]) {
  const base = { x: 0, y: 0, src: 'day-24.png', show_level: show_level.ONLY_NORMAL };
  const image = createWidget(widget.IMG, base);
  image.setProperty(prop.VISIBLE, false);
  let shown = '';

  return (forecast) => {
    const daylight = getDaylight(forecast);
    const key = daylight ? `${daylight.start}|${daylight.length}` : '';
    if (key === shown) return;
    shown = key;

    if (daylight) {
      const name = `day-${Math.max(1, Math.min(Math.round(daylight.length / 30), 47))}`;
      const [axisX, axisY] = HAND_AXES[SCREEN][name];
      image.setProperty(prop.MORE, {
        ...base,
        w: SCREEN,
        h: SCREEN,
        pos_x: x - axisX,
        pos_y: y - axisY,
        center_x: x,
        center_y: y,
        src: `${name}.png`,
        angle: Math.round(daylight.middle / 4) % 360,
      });
    }
    image.setProperty(prop.VISIBLE, Boolean(daylight));
  };
}
