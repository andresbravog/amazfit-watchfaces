import { getScene, SCENE_WATCHFACE } from '@zos/app';
import { Step, Time, Weather } from '@zos/sensor';
import { getLanguage, getTimeFormat, TIME_FORMAT_12 } from '@zos/settings';
import { createWidget, prop, show_level, widget } from '@zos/ui';
import { CENTER, createHand, createTimeHand, SCREEN } from '../utils/createHands';
import { createImageText } from '../utils/createImageText';
import { getDaylight, isDaylight } from '../utils/getDaylight';
import { getCityName, getForecast, getPort } from '../utils/getPort';
import { getTideAngle, getTidesAround } from '../utils/getTideProgress';
import { HAND_AXES } from '../utils/glyphs';
import { normalizePlace } from '../utils/normalizePlace';
import { shortenName } from '../utils/shortenName';

const LANGUAGE_SPANISH = 3;
// Centres of the small dials, see design/draw.py
const toScreen = (value) => Math.round((value * SCREEN) / 480);
const TIDE = [toScreen(144), CENTER];
const SUN = [toScreen(336), CENTER];
const STEPS = [CENTER, toScreen(338)];
const MAX_PORT_LENGTH = 22;
const MINUTE = 60000;
const HOURS = 24;

const NORMAL = show_level.ONLY_NORMAL;
const AOD = show_level.ONAL_AOD;

const getSuffix = () => (getLanguage() === LANGUAGE_SPANISH ? 'es' : 'en');

/** An image that stays still, placed by its axis like the hands */
function createPart(name, [x, y]) {
  const [axisX, axisY] = HAND_AXES[SCREEN][name];
  return createWidget(widget.IMG, {
    x: x - axisX,
    y: y - axisY,
    src: `${name}.png`,
    show_level: NORMAL,
  });
}

WatchFace({
  build() {
    // From back to front
    this.buildDial();
    this.buildSun();
    this.buildTide();
    this.buildSteps();
    this.buildTime();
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

  /** 24 hour hand; the ring is light from sunrise to sunset */
  buildSun() {
    const daylightImage = createWidget(widget.IMG, { x: 0, y: 0, src: 'day-24.png', show_level: NORMAL });
    daylightImage.setProperty(prop.VISIBLE, false);
    const marks = [];
    for (let hour = 0; hour < HOURS; hour++) {
      const mark = createPart(`day-tick-${hour}`, SUN);
      mark.setProperty(prop.VISIBLE, false);
      marks.push(mark);
    }
    createPart('day-shade', SUN);
    const turnHand = createHand('sun', ...SUN);

    const timeSensor = new Time();
    const weatherSensor = new Weather();
    let shown = undefined;

    const showDaylight = (daylight) => {
      const key = daylight ? `${daylight.start}|${daylight.length}` : '';
      if (key === shown) return;
      shown = key;

      if (daylight) {
        // There is an image for each half hour of daylight
        const image = `day-${Math.max(1, Math.min(Math.round(daylight.length / 30), 47))}`;
        const [axisX, axisY] = HAND_AXES[SCREEN][image];
        daylightImage.setProperty(prop.MORE, {
          x: 0,
          y: 0,
          w: SCREEN,
          h: SCREEN,
          pos_x: SUN[0] - axisX,
          pos_y: SUN[1] - axisY,
          center_x: SUN[0],
          center_y: SUN[1],
          src: `${image}.png`,
          angle: Math.round(daylight.middle / 4) % 360,
          show_level: NORMAL,
        });
      }
      daylightImage.setProperty(prop.VISIBLE, Boolean(daylight));
      marks.forEach((mark, hour) => {
        mark.setProperty(prop.VISIBLE, Boolean(daylight) && isDaylight(daylight, hour * 60));
      });
    };

    const update = () => {
      if (getScene() !== SCENE_WATCHFACE) return;
      turnHand((timeSensor.getHours() * 60 + timeSensor.getMinutes()) / 4);
      showDaylight(getDaylight(getForecast(weatherSensor)));
    };

    timeSensor.onPerMinute(update);
    createWidget(widget.WIDGET_DELEGATE, { resume_call: update });
  },

  buildTide() {
    const showPort = createImageText({ glyphs: 'port', x: 240, centerY: 135, align: 'center', length: MAX_PORT_LENGTH });
    const showTide = createImageText({ glyphs: 'tide', x: 240, centerY: 158, align: 'center', length: 9 });
    const showDate = createImageText({ glyphs: 'date', x: 343.2, centerY: 343.2, align: 'center', length: 2 });
    const turnHand = createHand('tide', ...TIDE);

    const timeSensor = new Time();
    const weatherSensor = new Weather();
    let tides = undefined;
    let tidesPort = undefined;

    const update = () => {
      if (getScene() !== SCENE_WATCHFACE) return;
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
      const [high, low] = getSuffix() === 'es' ? ['PLEAMAR', 'BAJAMAR'] : ['HIGH TIDE', 'LOW TIDE'];

      showTide([
        tides.isNextHigh ? high : low,
        ' ',
        ...`${hourText}:${minuteText}`,
        ...(is12Hour ? [' ', hour < 12 ? 'AM' : 'PM'] : []),
      ]);
      showPort([...shortenName(normalizePlace(port.name).toUpperCase(), MAX_PORT_LENGTH)]);
      showDate([...String(timeSensor.getDate())]);
    };

    // There is no way to unsubscribe, so it is registered only once
    timeSensor.onPerMinute(update);
    createWidget(widget.WIDGET_DELEGATE, { resume_call: update });
  },

  buildSteps() {
    const showSteps = createImageText({ glyphs: 'steps', x: 240, centerY: 356, align: 'center', length: 5 });
    const turnHand = createHand('steps', ...STEPS);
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
    createPart('cap', [CENTER, CENTER]);
    createTimeHand('hour', 'aod-hour', AOD);
    createTimeHand('minute', 'aod-minute', AOD);
  },
});
