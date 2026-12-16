import { createWidget, prop, show_level, widget } from '@zos/ui';
import { px } from '@zos/utils';
import { HAND_AXES } from './glyphs';

// The closest of the sizes with images, because px() may round up by one pixel
export const SCREEN = Object.keys(HAND_AXES)
  .map(Number)
  .reduce((best, width) =>
    Math.abs(width - px(480)) < Math.abs(best - px(480)) ? width : best,
  );
export const CENTER = Math.round(SCREEN / 2);

/** A small hand: an image that turns around a point of the screen */
export function createHand(name, x, y) {
  const [axisX, axisY] = HAND_AXES[SCREEN][name];
  const props = {
    x: 0,
    y: 0,
    w: SCREEN,
    h: SCREEN,
    pos_x: x - axisX,
    pos_y: y - axisY,
    center_x: x,
    center_y: y,
    src: `${name}.png`,
    angle: 0,
    show_level: show_level.ONLY_NORMAL,
  };
  const hand = createWidget(widget.IMG, props);
  return (angle) => hand.setProperty(prop.MORE, { ...props, angle: Math.round(angle) % 360 });
}

/** The watch moves these by itself. `unit` is hour, minute or second */
export function createTimeHand(unit, name, level) {
  const [axisX, axisY] = HAND_AXES[SCREEN][name];
  createWidget(widget.TIME_POINTER, {
    [`${unit}_centerX`]: CENTER,
    [`${unit}_centerY`]: CENTER,
    [`${unit}_posX`]: axisX,
    [`${unit}_posY`]: axisY,
    [`${unit}_path`]: `${name}.png`,
    show_level: level,
  });
}
