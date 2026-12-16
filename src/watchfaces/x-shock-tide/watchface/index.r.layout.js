import { show_level, system_status } from '@zos/ui';
import { px } from '@zos/utils';
import { COLORS } from '../utils/constants';

export const BACKGROUND_IMAGE_PROPS = {
  x: 0,
  y: 0,
  src: 'common/background.png',
  show_level: show_level.ONLY_NORMAL,
};

export const HOUR_OPTIONS = {
  glyphs: 'time',
  x: 183,
  centerY: 334,
  align: 'right',
  length: 2,
};

export const AOD_HOUR_OPTIONS = {
  ...HOUR_OPTIONS,
  glyphs: 'timeAod',
  isAod: true,
};

export const TIME_COLON_OPTIONS = {
  glyphs: 'time',
  x: 194,
  centerY: 334,
  align: 'center',
  length: 1,
};

export const AOD_TIME_COLON_OPTIONS = {
  ...TIME_COLON_OPTIONS,
  glyphs: 'timeAod',
  isAod: true,
};

export const MINUTE_OPTIONS = {
  glyphs: 'time',
  x: 203,
  centerY: 334,
  align: 'left',
  length: 2,
};

export const AOD_MINUTE_OPTIONS = {
  ...MINUTE_OPTIONS,
  glyphs: 'timeAod',
  isAod: true,
};

export const SECOND_OPTIONS = {
  glyphs: 'seconds',
  x: 333,
  centerY: 348,
  align: 'left',
  length: 2,
};

export const TIME_POSTFIX_OPTIONS = {
  glyphs: 'postfix',
  x: 62,
  centerY: 334,
  align: 'right',
  length: 1,
};


export const AOD_TIME_POSTFIX_OPTIONS = {
  ...TIME_POSTFIX_OPTIONS,
  glyphs: 'postfixAod',
  isAod: true,
};

export const DATE_OPTIONS = {
  glyphs: 'small',
  x: 337,
  centerY: 314,
  align: 'left',
  length: 9,
};

export const CITY_OPTIONS = {
  glyphs: 'city',
  x: 194,
  centerY: 287,
  align: 'center',
  length: 34,
};

export const STATUS_LIGHT_PROPS = {
  x: px(121),
  y: px(383),
  src: 'status/lt.png',
  show_level: show_level.ONLY_NORMAL,
};

export const STATUS_VIB_PROPS = {
  x: px(161),
  y: px(380),
  src: 'status/vib.png',
  show_level: show_level.ONLY_NORMAL,
};

export const STATUS_VIB_OFF_PROPS = {
  x: px(161),
  y: px(380),
  src: 'status/vib_off.png',
  type: system_status.DISTURB,
  show_level: show_level.ONLY_NORMAL,
};

export const STATUS_ALARM_PROPS = {
  x: px(191),
  y: px(372),
  src: 'status/alarm.png',
  type: system_status.CLOCK,
  show_level: show_level.ONLY_NORMAL,
};

export const STATUS_DND_PROPS = {
  x: px(252),
  y: px(375),
  type: system_status.DISTURB,
  src: 'status/mute.png',
  show_level: show_level.ONLY_NORMAL,
};

export const STATUS_LOCK_PROPS = {
  x: px(293),
  y: px(381),
  type: system_status.LOCK,
  src: 'status/lock.png',
  show_level: show_level.ONLY_NORMAL,
};

export const STATUS_BATTERY_PROPS = {
  x: px(335),
  y: px(381),
  src: 'status/battery_alarm.png',
  show_level: show_level.ONLY_NORMAL,
};

export const SUN_IMAGE_PROPS = {
  x: px(47),
  y: px(108),
  src: 'sun/sun.png',
  show_level: show_level.ONLY_NORMAL,
};

export const SUNRISE_OPTIONS = {
  glyphs: 'small',
  x: 132,
  centerY: 121,
  align: 'left',
  length: 7,
};

export const SUNSET_OPTIONS = {
  ...SUNRISE_OPTIONS,
  centerY: 149,
};

export const STATUS_CONNECTED_PROPS = {
  x: px(73),
  y: px(72),
  src: 'status/connected.png',
  show_level: show_level.ONLY_NORMAL,
};

export const STATUS_DISCONNECTED_PROPS = {
  x: px(73),
  y: px(72),
  src: 'status/disconnected.png',
  type: system_status.DISCONNECT,
  show_level: show_level.ONLY_NORMAL,
};

export const BATTERY_IMAGE_PROPS = {
  x: px(117),
  y: px(74),
  src: 'battery/battery.png',
  show_level: show_level.ONLY_NORMAL,
};

export const BATTERY_LEVEL_OPTIONS = {
  glyphs: 'battery',
  x: 147,
  centerY: 86,
  align: 'center',
  length: 4,
};

export const HEART_IMAGE_PROPS = {
  x: px(203),
  y: px(72),
  src: 'heart/heart.png',
  show_level: show_level.ONLY_NORMAL,
};

export const HEART_OPTIONS = {
  glyphs: 'small',
  x: 238,
  centerY: 85.5,
  align: 'left',
  length: 3,
};

export const TODAY_RECT_PROPS = {
  x: px(300),
  y: px(72),
  w: px(100),
  h: px(28),
  radius: px(4),
  color: COLORS.primary,
  show_level: show_level.ONLY_NORMAL,
};

export const TODAY_TITLE_OPTIONS = {
  glyphs: 'title',
  x: 350,
  centerY: 86,
  align: 'center',
  length: 1,
};

export const TODAY_STEPS_OPTIONS = {
  glyphs: 'today',
  x: 433,
  centerY: 120,
  align: 'right',
  length: 7,
};

export const TODAY_PAI_OPTIONS = {
  glyphs: 'today',
  x: 394,
  centerY: 149,
  align: 'right',
  length: 5,
};

export const TIDE_RISING_IMAGE_PROPS = {
  x: px(54),
  y: px(170),
  src: 'tide/rising.png',
  show_level: show_level.ONLY_NORMAL,
};

export const TIDE_FALLING_IMAGE_PROPS = {
  ...TIDE_RISING_IMAGE_PROPS,
  src: 'tide/falling.png',
};

export const TIDE_TIME_OPTIONS = {
  glyphs: 'small',
  x: 74,
  centerY: 229,
  align: 'center',
  length: 7,
};

export const DIAGRAM_BACKGROUND_PROPS = {
  x: px(123),
  y: px(162),
  src: 'tide/scale-5.png',
  show_level: show_level.ONLY_NORMAL,
};

export const DIAGRAM_MARK_PROPS = {
  x: 0,
  y: px(248),
  src: 'diagram/mark.png',
  show_level: show_level.ONLY_NORMAL,
};

export const DIAGRAM_LABEL_OPTIONS = {
  glyphs: 'small',
  centerY: 244,
  align: 'center',
  length: 2,
};

export const DIAGRAM_BAR_PROPS = {
  x: 0,
  y: px(172),
  w: px(14),
  h: px(56),
  color: COLORS.primary,
  show_level: show_level.ONLY_NORMAL,
};
