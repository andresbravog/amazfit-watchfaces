import { getScene, SCENE_WATCHFACE } from '@zos/app';
import { Compass, Step, Time, Weather } from '@zos/sensor';
import { getLanguage, getTimeFormat, TIME_FORMAT_12 } from '@zos/settings';
import { localStorage } from '@zos/storage';
import { createWidget, prop, show_level, widget } from '@zos/ui';
import { px } from '@zos/utils';
import { createCompassFilter } from '../utils/compassFilter';
import { LAYOUT } from '../utils/config';
import { createImageText } from '../utils/createImageText';
import { DEFAULT_PORT, findPort, getUtcOffset } from '../utils/findPort';
import { getTideAngle, getTidesAround } from '../utils/getTideProgress';
import { HAND_AXES } from '../utils/glyphs';
import { transliterateToLatin } from '../utils/transliterateToLatin';

const LANGUAGE_SPANISH = 3;
// The closest of the sizes with images, because px() may round up by one pixel
const SCREEN = Object.keys(HAND_AXES)
  .map(Number)
  .reduce((best, width) =>
    Math.abs(width - px(480)) < Math.abs(best - px(480)) ? width : best,
  );
const CENTER = Math.round(SCREEN / 2);
const SUBDIAL_Y = CENTER;
const TIDE_X = Math.round((LAYOUT.tideX * SCREEN) / 480);
const STEPS_X = Math.round((LAYOUT.stepsX * SCREEN) / 480);
const MAX_PORT_LENGTH = 20;
const MINUTE = 60000;
const CITY_STORAGE_KEY = 'tide-city';

const NORMAL = show_level.ONLY_NORMAL;
const AOD = show_level.ONAL_AOD;

const getSuffix = () => (getLanguage() === LANGUAGE_SPANISH ? 'es' : 'en');

/** A small hand: an image that turns around a point of the screen */
function createHand(name, x, y) {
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
    show_level: NORMAL,
  };
  const hand = createWidget(widget.IMG, props);
  return (angle) => hand.setProperty(prop.MORE, { ...props, angle: Math.round(angle) % 360 });
}

/** The watch moves these by itself. `unit` is hour, minute or second */
function createTimeHand(unit, name, level) {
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

function getCityName(sensor) {
  // The method name differs between Zepp OS docs and typings
  const forecast = sensor.getForecast
    ? sensor.getForecast()
    : sensor.getForecastWeather();
  return (forecast && forecast.cityName) || '';
}

let currentPort = undefined;
let currentPlace = undefined;

/** Port of the last known city: "offset|city" */
function getSavedPort() {
  try {
    const saved = localStorage.getItem(CITY_STORAGE_KEY, '');
    const separator = saved.indexOf('|');
    return separator > 0
      ? findPort(saved.slice(separator + 1), Number(saved.slice(0, separator)))
      : undefined;
  } catch (error) {
    console.log('cannot read the last city', error);
    return undefined;
  }
}

/** Nearest port to the city of the weather; keeps the last one if unknown */
function getPort(cityName, now) {
  currentPort = currentPort || getSavedPort() || DEFAULT_PORT;

  const utcOffset = getUtcOffset(now);
  const place = `${utcOffset}|${cityName}`;

  if (cityName && place !== currentPlace) {
    currentPlace = place;
    const port = findPort(cityName, utcOffset);
    if (port) {
      currentPort = port;
      try {
        localStorage.setItem(CITY_STORAGE_KEY, place);
      } catch (error) {
        console.log('cannot save the city', error);
      }
    }
  }

  return currentPort;
}

WatchFace({
  build() {
    // From back to front
    if (LAYOUT.hasCompass) this.buildCompass();
    this.buildDial();
    this.buildTide();
    this.buildSteps();
    this.buildTime();
  },

  onDestroy() {
    if (this.stopCompass) this.stopCompass();
  },

  buildCompass() {
    const props = {
      x: 0,
      y: 0,
      w: SCREEN,
      h: SCREEN,
      pos_x: 0,
      pos_y: 0,
      center_x: CENTER,
      center_y: CENTER,
      src: `ring-${getSuffix()}-dim.png`,
      angle: 0,
      show_level: NORMAL,
    };
    const ring = createWidget(widget.IMG, props);
    let compass = undefined;
    let isRunning = false;
    let filter = undefined;
    let suffix = undefined;
    let shown = undefined;

    const show = (angle, isReliable) => {
      const src = `ring-${suffix}${isReliable ? '' : '-dim'}.png`;
      const key = `${src}|${angle}`;
      if (key === shown) return;
      shown = key;
      ring.setProperty(prop.MORE, { ...props, src, angle });
    };

    const update = () => {
      const { angle, isReliable } = filter(compass.getDirectionAngle());
      show(angle, isReliable);
    };

    const stop = () => {
      if (!isRunning) return;
      isRunning = false;
      try {
        compass.offChange(update);
        compass.stop();
      } catch (error) {
        console.log('cannot stop the compass', error);
      }
    };

    const start = () => {
      stop();
      suffix = getSuffix();
      filter = createCompassFilter();
      show(0, false);
      // It uses battery: only while the face is on the screen
      if (getScene() !== SCENE_WATCHFACE) return;
      try {
        compass = compass || new Compass();
        isRunning = true;
        compass.onChange(update);
        compass.start();
      } catch (error) {
        console.log('cannot start the compass', error);
      }
    };

    this.stopCompass = stop;
    createWidget(widget.WIDGET_DELEGATE, { resume_call: start, pause_call: stop });
  },

  buildDial() {
    const props = { x: 0, y: 0, src: `dial-${getSuffix()}.png`, show_level: NORMAL };
    const dial = createWidget(widget.IMG, props);
    createWidget(widget.IMG, { x: 0, y: 0, src: 'aod.png', show_level: AOD });

    createWidget(widget.WIDGET_DELEGATE, {
      resume_call: () => {
        dial.setProperty(prop.MORE, { ...props, src: `dial-${getSuffix()}.png` });
      },
    });
  },

  buildTide() {
    const showPort = createImageText({ glyphs: 'port', x: 240, centerY: LAYOUT.portY, align: 'center', length: MAX_PORT_LENGTH });
    const showTide = createImageText({ glyphs: 'tide', x: 240, centerY: LAYOUT.nextTideY, align: 'center', length: 9 });
    const showDate = createImageText({ glyphs: 'date', x: 240, centerY: LAYOUT.dateY, align: 'center', length: 2 });
    const turnHand = createHand('tide', TIDE_X, SUBDIAL_Y);

    const timeSensor = new Time();
    const weatherSensor = new Weather();
    let tides = undefined;
    let tidesPort = undefined;

    const update = () => {
      const now = {
        utc: timeSensor.getTime(),
        hour: timeSensor.getHours(),
        minute: timeSensor.getMinutes(),
      };
      const port = getPort(getCityName(weatherSensor), now);

      // Looking for the tides takes a while: only after each one of them
      if (!tides || port !== tidesPort || now.utc >= tides.next || now.utc < tides.previous) {
        tides = getTidesAround(port, now.utc);
        tidesPort = port;
      }
      turnHand(getTideAngle(tides, now.utc));

      const minuteStart = now.utc - (now.utc % MINUTE);
      const minutesLeft = Math.round((tides.next - minuteStart) / MINUTE);
      const minutes = (now.hour * 60 + now.minute + minutesLeft) % 1440;
      const hour = Math.floor(minutes / 60);
      const is12Hour = getTimeFormat() === TIME_FORMAT_12;
      const hourText = is12Hour ? String(hour % 12 || 12) : String(hour).padStart(2, '0');
      const minuteText = String(minutes % 60).padStart(2, '0');
      const isSpanish = getSuffix() === 'es';
      const title = tides.isNextHigh
        ? isSpanish ? 'PLEAMAR' : 'HIGH TIDE'
        : isSpanish ? 'BAJAMAR' : 'LOW TIDE';

      showTide([
        title,
        ' ',
        ...`${hourText}:${minuteText}`,
        ...(is12Hour ? [' ', hour < 12 ? 'AM' : 'PM'] : []),
      ]);
      showPort([...transliterateToLatin(port.name).toUpperCase().slice(0, MAX_PORT_LENGTH)]);
      showDate([...String(timeSensor.getDate())]);
    };

    const updateIfVisible = () => {
      if (getScene() === SCENE_WATCHFACE) update();
    };

    // There is no way to unsubscribe, so it is registered only once
    timeSensor.onPerMinute(updateIfVisible);
    createWidget(widget.WIDGET_DELEGATE, { resume_call: updateIfVisible });
  },

  buildSteps() {
    const showSteps = createImageText({ glyphs: 'steps', x: LAYOUT.stepsX, centerY: LAYOUT.stepsTextY, align: 'center', length: 5 });
    const turnHand = createHand('steps', STEPS_X, SUBDIAL_Y);
    const stepSensor = new Step();

    const update = () => {
      const steps = stepSensor.getCurrent() || 0;
      const target = stepSensor.getTarget() || 10000;
      // It stays at the top once the goal is reached
      turnHand(Math.min(steps / target, 1) * 360);
      showSteps([...String(steps)]);
    };

    createWidget(widget.WIDGET_DELEGATE, {
      resume_call: () => {
        stepSensor.offChange(update);
        stepSensor.onChange(update);
        update();
      },
      pause_call: () => {
        stepSensor.offChange(update);
      },
    });
  },

  buildTime() {
    createTimeHand('hour', 'hour', NORMAL);
    createTimeHand('minute', 'minute', NORMAL);
    createTimeHand('second', 'second', NORMAL);
    createTimeHand('hour', 'aod-hour', AOD);
    createTimeHand('minute', 'aod-minute', AOD);
  },
});
