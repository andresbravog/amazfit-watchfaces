const TRUST_AFTER = 20; // degrees

/**
 * The compass gives a wrong north until the watch has moved a little, although
 * it already returns numbers: do not trust it before it has turned.
 */
export function createCompassFilter() {
  let last = undefined;
  let turned = 0;

  return (heading) => {
    if (typeof heading !== 'number' || !isFinite(heading)) {
      last = undefined;
      turned = 0;
      return { angle: 0, isReliable: false };
    }
    if (last !== undefined) {
      turned += Math.abs(((heading - last + 540) % 360) - 180);
    }
    last = heading;
    return {
      angle: (360 - Math.round(heading)) % 360,
      isReliable: turned >= TRUST_AFTER,
    };
  };
}
