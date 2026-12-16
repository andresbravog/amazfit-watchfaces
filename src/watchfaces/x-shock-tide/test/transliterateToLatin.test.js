import { expect, test } from 'bun:test';
import { GLYPHS } from '../utils/glyphs';
import { PORTS } from '../utils/ports';
import { transliterateToLatin } from '../utils/transliterateToLatin';

test('accents, signs and other alphabets', () => {
  expect(transliterateToLatin('Cádiz')).toBe('cadiz');
  expect(transliterateToLatin('A Coruña')).toBe('a coruna');
  expect(transliterateToLatin("Martha's Vineyard 2")).toBe("martha's vineyard 2");
  expect(transliterateToLatin('St. George')).toBe('st. george');
  expect(transliterateToLatin('Сочи')).toBe('sochi');
  expect(transliterateToLatin('東京')).toBe('');
  expect(transliterateToLatin('')).toBe('');
});

test('every port has a name that the face can show', () => {
  const [, widths] = Object.values(GLYPHS)[0].city;
  for (const { name } of PORTS) {
    const text = transliterateToLatin(name).toUpperCase();
    expect(text).not.toBe('');
    expect([...text].filter((char) => !(char in widths))).toEqual([]);
  }
});
