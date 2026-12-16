/**
 * Offline tide prediction by harmonic synthesis:
 *
 *   height(t) = Z0 + sum( H * f * cos(V(t) + u - g) )
 *
 * H and g are port constants (see ports.js), V is the astronomical
 * argument, and f/u are the slow 18.6-year lunar node corrections.
 */
const DEG = Math.PI / 180;
const HOUR = 3600000;
const DAY = 24 * HOUR;
const CENTURY = 36525 * DAY;
const J2000 = 946728000000; // 2000-01-01T12:00:00Z

/**
 * Multiples of [T, s, h, p, p1] for each constituent, where T is the hour angle
 * of the mean sun, s/h the mean longitudes of moon/sun, p/p1 their perigees.
 * The last item picks the node correction.
 */
export const CONSTITUENTS = {
  M2: [2, -2, 2, 0, 0, 'M2'],
  S2: [2, 0, 0, 0, 0, null],
  N2: [2, -3, 2, 1, 0, 'M2'],
  K2: [2, 0, 2, 0, 0, 'K2'],
  NU2: [2, -3, 4, -1, 0, 'M2'],
  MU2: [2, -4, 4, 0, 0, 'M2'],
  '2N2': [2, -4, 2, 2, 0, 'M2'],
  L2: [2, -1, 2, -1, 0, 'M2'],
  T2: [2, 0, -1, 0, 1, null],
  K1: [1, 0, 1, 0, 0, 'K1'],
  O1: [1, -2, 1, 0, 0, 'O1'],
  P1: [1, 0, -1, 0, 0, null],
  Q1: [1, -3, 1, 1, 0, 'O1'],
  M4: [4, -4, 4, 0, 0, 'M4'],
  MS4: [4, -2, 2, 0, 0, 'M2'],
  MN4: [4, -5, 4, 1, 0, 'M4'],
  SA: [0, 0, 1, 0, 0, null],
  SSA: [0, 0, 2, 0, 0, null],
};

export const CONSTITUENT_NAMES = Object.keys(CONSTITUENTS);

function getNodeCorrection(type, n) {
  const sin = Math.sin(n);
  const cos = Math.cos(n);
  const sin2 = Math.sin(2 * n);
  const cos2 = Math.cos(2 * n);

  switch (type) {
    case 'M2':
      return { f: 1 - 0.037 * cos, u: -2.1 * sin };
    case 'M4':
      return { f: (1 - 0.037 * cos) * (1 - 0.037 * cos), u: -4.2 * sin };
    case 'K2':
      return {
        f: 1.024 + 0.286 * cos + 0.008 * cos2,
        u: -17.7 * sin + 0.7 * sin2,
      };
    case 'K1':
      return {
        f: 1.006 + 0.115 * cos - 0.009 * cos2,
        u: -8.9 * sin + 0.7 * sin2,
      };
    case 'O1':
      return {
        f: 1.009 + 0.187 * cos - 0.015 * cos2,
        u: 10.8 * sin - 1.3 * sin2,
      };
    default:
      return { f: 1, u: 0 };
  }
}

/**
 * Amplitude factor, phase (radians) and speed (radians/ms) of a constituent.
 */
export function getConstituentState(name, utcMs) {
  const [cT, cs, ch, cp, cp1, nodeType] = CONSTITUENTS[name];
  const t = (utcMs - J2000) / CENTURY;

  const T = ((utcMs % DAY) / HOUR) * 15;
  const s = 218.3164477 + 481267.88123421 * t;
  const h = 280.46646 + 36000.76983 * t;
  const p = 83.3532465 + 4069.0137287 * t;
  const p1 = 282.93735 + 1.71946 * t;
  const n = (125.04452 - 1934.136261 * t) * DEG;

  const { f, u } = getNodeCorrection(nodeType, n);
  const v = (cT * T + cs * s + ch * h + cp * p + cp1 * p1) % 360;
  const degreesPerCentury =
    cs * 481267.88123421 +
    ch * 36000.76983 +
    cp * 4069.0137287 +
    cp1 * 1.71946;

  return {
    f,
    phase: (v + u) * DEG,
    speed: ((cT * 15) / HOUR + degreesPerCentury / CENTURY) * DEG,
  };
}

/**
 * Prepares a predictor that is accurate for several days around `utcMs`.
 * @param {{ z0: number, waves: number[] }} port Mean level (mm), then amplitude
 *   (mm) and phase lag (tenths of a degree) of each of CONSTITUENT_NAMES
 * @param {number} utcMs
 */
export function createTidePredictor(port, utcMs) {
  const z0 = port.z0 / 1000;
  const waves = CONSTITUENT_NAMES.map((name, i) => {
    const amplitude = port.waves[i * 2] / 1000;
    const lag = port.waves[i * 2 + 1] / 10;
    const { f, phase, speed } = getConstituentState(name, utcMs);
    return { a: amplitude * f, phase: phase - lag * DEG, speed };
  });

  const getHeight = (ms) =>
    waves.reduce(
      (sum, { a, phase, speed }) =>
        sum + a * Math.cos(phase + speed * (ms - utcMs)),
      z0,
    );

  const getSlope = (ms) =>
    waves.reduce(
      (sum, { a, phase, speed }) =>
        sum - a * speed * Math.sin(phase + speed * (ms - utcMs)),
      0,
    );

  /** First high or low tide after `fromMs` */
  const getNextTide = (fromMs) => {
    const step = HOUR / 3;
    const isHigh = getSlope(fromMs) > 0;
    let start = fromMs;
    let end = fromMs + step;

    while (getSlope(end) > 0 === isHigh && end - fromMs < DAY) {
      start = end;
      end += step;
    }

    while (end - start > 5000) {
      const middle = (start + end) / 2;

      if (getSlope(middle) > 0 === isHigh) {
        start = middle;
      } else {
        end = middle;
      }
    }

    const time = (start + end) / 2;
    return { time, isHigh, height: getHeight(time) };
  };

  return { getHeight, getSlope, getNextTide };
}
