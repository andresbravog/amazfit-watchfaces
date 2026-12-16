import { normalizePlace } from './normalizePlace';

const DICT = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  д: 'd',
  е: 'e',
  ё: 'yo',
  ж: 'zh',
  з: 'z',
  и: 'i',
  й: 'y',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'h',
  ц: 'ts',
  ч: 'ch',
  ш: 'sh',
  щ: 'sch',
  ъ: '',
  ы: 'i',
  ь: '',
  э: 'e',
  ю: 'yu',
  я: 'ya',
};

/**
 * Writes the name of a place with the characters that the faces have images
 * of: "Cádiz" -> "cadiz". Will return '' if it is impossible.
 * @param {String} text
 * @returns {String}
 */
export function transliterateToLatin(text) {
  const transliteratedText = normalizePlace(text)
    .split('')
    .map((char) => DICT[char] ?? char)
    .join('');

  return /^[a-z0-9 .'/-]+$/.test(transliteratedText) ? transliteratedText : '';
}
