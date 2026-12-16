import { createWidget, prop, show_level, widget } from '@zos/ui';
import { px } from '@zos/utils';
import { GLYPH_FILES, GLYPHS } from './glyphs';

// One set of images for each screen size, see build-assets.py
// The closest one, because px() may round up by one pixel
const SCREEN_WIDTH = px(480);
const SCREEN_GLYPHS =
  GLYPHS[
    Object.keys(GLYPHS).reduce((best, width) =>
      Math.abs(width - SCREEN_WIDTH) < Math.abs(best - SCREEN_WIDTH)
        ? width
        : best,
    )
  ];

/**
 * A line of text made of one image per character (see build-assets.py).
 *
 * @param {object} options Positions in design pixels
 * @param {string} options.glyphs Name of a set of utils/glyphs.js
 * @param {number} options.x Left edge, centre or right edge, see `align`
 * @param {number} [options.screenX] The same in screen pixels, instead of `x`
 * @param {number} options.centerY
 * @param {'left' | 'center' | 'right'} options.align
 * @param {number} options.length Most characters it will ever show
 * @param {boolean} [options.isAod] For the always-on display
 * @returns {(characters: string[]) => void}
 */
export function createImageText({
  glyphs,
  x,
  screenX,
  centerY,
  align,
  length,
  isAod,
}) {
  const [height, widths] = SCREEN_GLYPHS[glyphs];
  const images = {};
  Object.keys(widths).forEach((character) => {
    const file = GLYPH_FILES[character] || character;
    images[character] = [widths[character], `glyphs/${glyphs}/${file}.png`];
  });
  // The images are already in screen pixels
  const y = Math.round(px(centerY) - height / 2);
  const anchor = screenX === undefined ? px(x) : screenX;
  // Making an image visible could also show it out of its own screen, so the
  // always-on display hides its images with a transparent one
  const blank = isAod ? images[' '] : undefined;

  const widgets = [];
  for (let i = 0; i < length; i++) {
    const imageWidget = createWidget(widget.IMG, {
      x: anchor,
      y,
      src: (blank || images[Object.keys(images)[0]])[1],
      show_level: isAod ? show_level.ONAL_AOD : show_level.ONLY_NORMAL,
    });
    if (!blank) imageWidget.setProperty(prop.VISIBLE, false);
    widgets.push(imageWidget);
  }

  let shown = undefined;

  return (characters) => {
    const key = characters.join('');
    if (key === shown) {
      return;
    }
    shown = key;

    const line = characters
      .map((character) => images[character])
      .filter(Boolean)
      .slice(0, length);
    const width = line.reduce((sum, [w]) => sum + w, 0);
    const shift = { left: 0, center: width / 2, right: width }[align];
    let left = Math.round(anchor - shift);

    widgets.forEach((imageWidget, i) => {
      if (i >= line.length) {
        if (blank) {
          imageWidget.setProperty(prop.MORE, { x: left, y, src: blank[1] });
        } else {
          imageWidget.setProperty(prop.VISIBLE, false);
        }
        return;
      }
      const [w, src] = line[i];
      imageWidget.setProperty(prop.MORE, { x: left, y, src });
      if (!blank) imageWidget.setProperty(prop.VISIBLE, true);
      left += w;
    });
  };
}
