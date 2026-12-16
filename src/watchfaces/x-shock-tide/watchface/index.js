import { getScene, SCENE_AOD, SCENE_WATCHFACE } from '@zos/app';
import {
  Battery,
  HeartRate,
  Pai,
  Step,
  Time,
  Weather,
} from '@zos/sensor';
import {
  DATE_FORMAT_DMY,
  getDateFormat,
  getLanguage,
  getTimeFormat,
  TIME_FORMAT_12,
} from '@zos/settings';
import { localStorage } from '@zos/storage';
import { createWidget, prop, widget } from '@zos/ui';
import { px } from '@zos/utils';
import { createImageText } from '../utils/createImageText';
import {
  COLORS,
  LANGUAGE_SPANISH,
  WEEKDAYS,
  WEEKDAYS_SPANISH,
} from '../utils/constants';
import { DEFAULT_PORT, findPort, getUtcOffset } from '../utils/findPort';
import { getTideView } from '../utils/getTideView';
import { transliterateToLatin } from '../utils/transliterateToLatin';
import {
  BACKGROUND_IMAGE_PROPS,
  TIME_COLON_OPTIONS,
  HOUR_OPTIONS,
  MINUTE_OPTIONS,
  SECOND_OPTIONS,
  TIME_POSTFIX_OPTIONS,
  DATE_OPTIONS,
  CITY_OPTIONS,
  STATUS_LIGHT_PROPS,
  STATUS_VIB_PROPS,
  STATUS_ALARM_PROPS,
  STATUS_DND_PROPS,
  STATUS_LOCK_PROPS,
  STATUS_BATTERY_PROPS,
  STATUS_VIB_OFF_PROPS,
  SUN_IMAGE_PROPS,
  SUNRISE_OPTIONS,
  SUNSET_OPTIONS,
  STATUS_CONNECTED_PROPS,
  STATUS_DISCONNECTED_PROPS,
  BATTERY_IMAGE_PROPS,
  BATTERY_LEVEL_OPTIONS,
  HEART_IMAGE_PROPS,
  HEART_OPTIONS,
  TODAY_RECT_PROPS,
  TODAY_TITLE_OPTIONS,
  TODAY_STEPS_OPTIONS,
  TODAY_PAI_OPTIONS,
  TIDE_RISING_IMAGE_PROPS,
  TIDE_FALLING_IMAGE_PROPS,
  TIDE_TIME_OPTIONS,
  DIAGRAM_BACKGROUND_PROPS,
  DIAGRAM_LABEL_OPTIONS,
  DIAGRAM_BAR_PROPS,
  DIAGRAM_MARK_PROPS,
  AOD_HOUR_OPTIONS,
  AOD_TIME_COLON_OPTIONS,
  AOD_MINUTE_OPTIONS,
  AOD_TIME_POSTFIX_OPTIONS,
} from './index.r.layout';

/** The method name differs between Zepp OS docs and typings */
function getForecast(sensor) {
  const forecast = sensor.getForecast
    ? sensor.getForecast()
    : sensor.getForecastWeather();

  return forecast || {};
}

const MAX_CITY_LENGTH = 34;
const CITY_STORAGE_KEY = 'tide-city';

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

/**
 * Nearest port to the city on the watch; keeps the last one if unknown.
 * @param {string} cityName
 * @param {{ utc: number, hour: number, minute: number }} now
 */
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

function getNow(timeSensor) {
  return {
    utc: timeSensor.getTime(),
    hour: timeSensor.getHours(),
    minute: timeSensor.getMinutes(),
  };
}

WatchFace({
  onInit() {
    console.log('watchface initing');
  },

  build() {
    console.log('watchface building');

    this.buildBackground();

    this.buildConnectionStatus();
    this.buildBatteryLevel();
    this.buildHeartRate();

    this.buildTodayStats();

    this.buildSun();
    this.buildTides();

    this.buildCity();
    this.buildTime();
    this.buildDate();
    this.buildStatusIcons();
  },

  onDestroy() {
    console.log('watchface destroying');
  },

  buildBackground() {
    createWidget(widget.IMG, BACKGROUND_IMAGE_PROPS);
  },

  buildTime() {
    const showHour = createImageText(HOUR_OPTIONS);
    createImageText(TIME_COLON_OPTIONS)([':']);
    const showMinute = createImageText(MINUTE_OPTIONS);
    const showSecond = createImageText(SECOND_OPTIONS);
    const showPostfix = createImageText(TIME_POSTFIX_OPTIONS);

    const showAodHour = createImageText(AOD_HOUR_OPTIONS);
    createImageText(AOD_TIME_COLON_OPTIONS)([':']);
    const showAodMinute = createImageText(AOD_MINUTE_OPTIONS);
    const showAodPostfix = createImageText(AOD_TIME_POSTFIX_OPTIONS);

    const timeSensor = new Time();

    let updateTimer = undefined;

    const updateSeconds = () => {
      const second = timeSensor.getSeconds();

      const secondString = second.toString().padStart(2, '0');
      showSecond([...secondString]);
    };

    const updateMinutes = () => {
      const hour = timeSensor.getHours();
      const minute = timeSensor.getMinutes();
      const is12HourFormat = getTimeFormat() === TIME_FORMAT_12;
      const hourValue = is12HourFormat ? hour % 12 || 12 : hour;

      const hourString = hourValue.toString();
      const minuteString = minute.toString().padStart(2, '0');
      const postfixString = is12HourFormat && hour > 11 ? 'P' : '';

      showHour([...hourString]);
      showMinute([...minuteString]);
      showPostfix([...postfixString]);

      showAodHour([...hourString]);
      showAodMinute([...minuteString]);
      showAodPostfix([...postfixString]);
    };

    const updateAll = () => {
      updateMinutes();
      updateSeconds();
    };

    const stopTimer = () => {
      if (updateTimer !== undefined) {
        clearInterval(updateTimer);
        updateTimer = undefined;
      }
    };

    timeSensor.onPerMinute(updateMinutes);

    createWidget(widget.WIDGET_DELEGATE, {
      resume_call: () => {
        const scene = getScene();

        if (scene === SCENE_WATCHFACE) {
          updateAll();
          stopTimer();
          updateTimer = setInterval(updateSeconds, 1000);
        } else if (scene === SCENE_AOD) {
          updateMinutes();
        }
      },
      pause_call: stopTimer,
    });
  },

  buildDate() {
    const showDate = createImageText(DATE_OPTIONS);

    const timeSensor = new Time();

    const update = () => {
      const day = timeSensor.getDate();
      const month = timeSensor.getMonth();
      const week = timeSensor.getDay();

      const weekdays =
        getLanguage() === LANGUAGE_SPANISH ? WEEKDAYS_SPANISH : WEEKDAYS;
      const dateString =
        getDateFormat() === DATE_FORMAT_DMY
          ? `${day}/${month}`
          : `${month}/${day}`;

      showDate([...`${weekdays[week - 1]} ${dateString}`]);
    };

    const updateIfVisible = () => {
      if (getScene() === SCENE_WATCHFACE) {
        update();
      }
    };

    // There is no way to unsubscribe, so it is registered only once
    timeSensor.onPerMinute(updateIfVisible);

    createWidget(widget.WIDGET_DELEGATE, {
      resume_call: updateIfVisible,
    });
  },

  buildCity() {
    const showCity = createImageText(CITY_OPTIONS);
    const timeSensor = new Time();
    const weatherSensor = new Weather();

    const update = () => {
      const weatherData = getForecast(weatherSensor);
      const cityName = weatherData.cityName || '';
      const city = transliterateToLatin(cityName).toUpperCase();
      const port = transliterateToLatin(getPort(cityName, getNow(timeSensor)).name).toUpperCase();

      // Always tell which port the tides belong to
      const both = `${city} / ${port}`;
      const isPortEnough =
        !city || city === port || both.length > MAX_CITY_LENGTH;
      showCity([...(isPortEnough ? port : both)]);
    };

    createWidget(widget.WIDGET_DELEGATE, {
      resume_call: () => {
        update();
      },
    });
  },

  buildStatusIcons() {
    const lightWidget = createWidget(widget.IMG, STATUS_LIGHT_PROPS);

    const vibWidget = createWidget(widget.IMG, STATUS_VIB_PROPS);
    const vibOffWidget = createWidget(
      widget.IMG_STATUS,
      STATUS_VIB_OFF_PROPS,
    );

    const alarmWidget = createWidget(
      widget.IMG_STATUS,
      STATUS_ALARM_PROPS,
    );

    const dndWidget = createWidget(
      widget.IMG_STATUS,
      STATUS_DND_PROPS,
    );

    const lockWidget = createWidget(
      widget.IMG_STATUS,
      STATUS_LOCK_PROPS,
    );

    const batteryWidget = createWidget(
      widget.IMG,
      STATUS_BATTERY_PROPS,
    );

    const batterySensor = new Battery();

    const update = () => {
      const current = batterySensor.getCurrent();

      if (current <= 20) {
        batteryWidget.setProperty(prop.ALPHA, 255);
      } else {
        batteryWidget.setProperty(prop.ALPHA, 0);
      }
    };

    createWidget(widget.WIDGET_DELEGATE, {
      resume_call: () => {
        batterySensor.onChange(update);
        update();
      },
      pause_call: () => {
        batterySensor.offChange(update);
      },
    });
  },

  buildSun() {
    createWidget(widget.IMG, SUN_IMAGE_PROPS);
    const showSunrise = createImageText(SUNRISE_OPTIONS);
    const showSunset = createImageText(SUNSET_OPTIONS);

    const weatherSensor = new Weather();

    const update = () => {
      const forecastWeather = getForecast(weatherSensor);
      const tideData = forecastWeather.tideData;
      const is12HourFormat = getTimeFormat() === TIME_FORMAT_12;

      if (!tideData || !(tideData.count > 0)) {
        showSunrise([...'--:--']);
        showSunset([...'--:--']);
        return;
      }

      const { sunrise, sunset } = tideData.data[0];

      const sunriseHour = (
        is12HourFormat ? sunrise.hour % 12 || 12 : sunrise.hour
      )
        .toString()
        .padStart(2, '0');
      const sunriseMinute = sunrise.minute.toString().padStart(2, '0');
      const sunrisePostfix = is12HourFormat && sunrise.hour > 11 ? 'P' : '';
      const sunriseText = is12HourFormat
        ? `${sunriseHour}:${sunriseMinute} ${sunrisePostfix}`
        : `${sunriseHour}:${sunriseMinute}`;

      const sunsetHour = (is12HourFormat ? sunset.hour % 12 || 12 : sunset.hour)
        .toString()
        .padStart(2, '0');
      const sunsetMinute = sunset.minute.toString().padStart(2, '0');
      const sunsetPostfix = is12HourFormat && sunset.hour > 11 ? 'P' : '';
      const sunsetText = is12HourFormat
        ? `${sunsetHour}:${sunsetMinute} ${sunsetPostfix}`
        : `${sunsetHour}:${sunsetMinute}`;

      showSunrise([...sunriseText]);
      showSunset([...sunsetText]);
    };

    createWidget(widget.WIDGET_DELEGATE, {
      resume_call: () => {
        update();
      },
    });
  },

  buildConnectionStatus() {
    createWidget(widget.IMG, STATUS_CONNECTED_PROPS);
    createWidget(widget.IMG_STATUS, STATUS_DISCONNECTED_PROPS);
  },

  buildBatteryLevel() {
    createWidget(widget.IMG, BATTERY_IMAGE_PROPS);
    const showBattery = createImageText(BATTERY_LEVEL_OPTIONS);

    const batterySensor = new Battery();

    const update = () => {
      const current = batterySensor.getCurrent();
      showBattery([...String(current), '%']);
    };

    createWidget(widget.WIDGET_DELEGATE, {
      resume_call: () => {
        batterySensor.onChange(update);
        update();
      },
      pause_call: () => {
        batterySensor.offChange(update);
      },
    });
  },

  buildHeartRate() {
    createWidget(widget.IMG, HEART_IMAGE_PROPS);
    const showHeartRate = createImageText(HEART_OPTIONS);

    const heartSensor = new HeartRate();

    const update = () => {
      const last = heartSensor.getLast();
      const text = (last || '--').toString();

      showHeartRate([...text]);
    };

    createWidget(widget.WIDGET_DELEGATE, {
      resume_call: () => {
        heartSensor.onLastChange(update);
        update();
      },
      pause_call: () => {
        heartSensor.offLastChange(update);
      },
    });
  },

  buildTodayStats() {
    createWidget(widget.FILL_RECT, TODAY_RECT_PROPS);
    const showTitle = createImageText(TODAY_TITLE_OPTIONS);

    const showSteps = createImageText(TODAY_STEPS_OPTIONS);
    const showPai = createImageText(TODAY_PAI_OPTIONS);

    const stepSensor = new Step();
    const paiSensor = new Pai();

    const update = () => {
      const stepsValue = stepSensor.getCurrent() || 0;
      const paiValue = paiSensor.getTotal() || 0;

      const isSpanish = getLanguage() === LANGUAGE_SPANISH;

      showTitle([isSpanish ? 'HOY' : 'TODAY']);
      showSteps([...String(stepsValue), isSpanish ? 'pasos' : 'steps']);
      showPai([...String(Math.round(paiValue)), 'pai']);
    };

    createWidget(widget.WIDGET_DELEGATE, {
      resume_call: () => {
        stepSensor.onChange(update);
        update();
      },
      pause_call: () => {
        stepSensor.offChange(update);
      },
    });
  },

  buildTides() {
    const HOURS_AROUND = 6;
    const LABEL_EVERY = 3;
    const X_START = 141; // design pixels
    const X_STEP = 19;
    const { y: BAR_Y, w: BAR_WIDTH, h: BAR_HEIGHT } = DIAGRAM_BAR_PROPS;

    const getBarX = (i) => px(X_START + i * X_STEP);
    const getBarCenter = (i) => getBarX(i) + BAR_WIDTH / 2;

    const risingWidget = createWidget(
      widget.IMG,
      TIDE_RISING_IMAGE_PROPS,
    );
    const fallingWidget = createWidget(
      widget.IMG,
      TIDE_FALLING_IMAGE_PROPS,
    );
    const showNextTime = createImageText(TIDE_TIME_OPTIONS);

    const scaleWidget = createWidget(widget.IMG, DIAGRAM_BACKGROUND_PROPS);
    let shownScale = undefined;
    createWidget(widget.IMG, {
      ...DIAGRAM_MARK_PROPS,
      x: getBarCenter(HOURS_AROUND) - px(16),
    });

    const barWidgets = [];
    const labels = [];

    for (let i = 0; i <= HOURS_AROUND * 2; i++) {
      barWidgets.push(
        createWidget(widget.FILL_RECT, {
          ...DIAGRAM_BAR_PROPS,
          x: getBarX(i),
        }),
      );

      if (i % LABEL_EVERY === 0) {
        labels.push({
          index: i,
          show: createImageText({
            ...DIAGRAM_LABEL_OPTIONS,
            screenX: getBarCenter(i),
          }),
        });
      }
    }

    const timeSensor = new Time();
    const weatherSensor = new Weather();

    const update = () => {
      const now = getNow(timeSensor);
      const port = getPort(getForecast(weatherSensor).cityName, now);
      const is12HourFormat = getTimeFormat() === TIME_FORMAT_12;
      const formatHour = (value) => (is12HourFormat ? value % 12 || 12 : value);

      const { next, bars } = getTideView(port, now, HOURS_AROUND);

      if (port.scale !== shownScale) {
        shownScale = port.scale;
        scaleWidget.setProperty(prop.MORE, {
          ...DIAGRAM_BACKGROUND_PROPS,
          src: `tide/scale-${port.scale}.png`,
        });
      }

      risingWidget.setProperty(prop.VISIBLE, next.isHigh);
      fallingWidget.setProperty(prop.VISIBLE, !next.isHigh);

      const hourString = formatHour(next.hour).toString().padStart(2, '0');
      const minuteString = next.minute.toString().padStart(2, '0');
      const postfix = is12HourFormat && next.hour > 11 ? ' P' : '';
      showNextTime([...`${hourString}:${minuteString}${postfix}`]);

      barWidgets.forEach((barWidget, i) => {
        const level = Math.max(0, Math.min(bars[i].height / port.scale, 1));
        const h = Math.max(2, Math.round(level * BAR_HEIGHT));

        barWidget.setProperty(prop.MORE, {
          ...DIAGRAM_BAR_PROPS,
          x: getBarX(i),
          y: BAR_Y + BAR_HEIGHT - h,
          h,
          color: bars[i].isPast ? COLORS.past : COLORS.primary,
        });
      });

      labels.forEach(({ index, show }) => {
        show([...String(formatHour(bars[index].hour))]);
      });
    };

    const updateIfVisible = () => {
      if (getScene() === SCENE_WATCHFACE) {
        update();
      }
    };

    // There is no way to unsubscribe, so it is registered only once
    timeSensor.onPerMinute(updateIfVisible);

    createWidget(widget.WIDGET_DELEGATE, {
      resume_call: updateIfVisible,
    });
  },
});
