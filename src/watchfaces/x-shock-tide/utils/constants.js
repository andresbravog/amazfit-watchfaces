import { px } from '@zos/utils';

export const COLORS = {
  primary: 0xd8d8d8,
  background: 0x28282b,
  aod: 0xb1b1b1,
  past: 0x6c6c6f,
};

export const FONTS = {
  primary: 'fonts/Tomorrow-SemiBold.ttf',
  secondary: 'fonts/Handjet-Light.ttf',
};

export const FONT_SIZE = {
  time: px(88),
  seconds: px(56),
  secondary: px(34),
};

export const WEEKDAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
export const WEEKDAYS_SPANISH = ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'];

// Value of getLanguage(), see "Multilingual Mapping" in the Zepp OS docs
export const LANGUAGE_SPANISH = 3;
