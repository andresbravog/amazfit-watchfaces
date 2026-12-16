import { localStorage } from '@zos/storage';
import { DEFAULT_PORT, findPort, getUtcOffset } from './findPort';

const CITY_STORAGE_KEY = 'tide-city';

export function getForecast(sensor) {
  // The method name differs between Zepp OS docs and typings
  return sensor.getForecast ? sensor.getForecast() : sensor.getForecastWeather();
}

export function getCityName(sensor) {
  const forecast = getForecast(sensor);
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
export function getPort(cityName, now) {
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
