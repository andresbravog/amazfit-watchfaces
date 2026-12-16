const ACCENTS = {
  a: 'áàâãäåāăąạảấầẩẫậắằẳẵặ',
  c: 'çćčĉ',
  d: 'ďđð',
  e: 'éèêëēėęěẹẻẽếềểễệ',
  g: 'ğģĝ',
  i: 'íìîïīįıịỉĩ',
  k: 'ķ',
  l: 'ĺļľł',
  n: 'ñńņňŋ',
  o: 'óòôõöøōőơọỏốồổỗộớờởỡợ',
  r: 'ŕřŗ',
  s: 'śšşșŝ',
  t: 'ťţțŧ',
  u: 'úùûüūůűųưụủũứừửữự',
  y: 'ýÿỳỵỷỹ',
  z: 'źżž',
  ae: 'æ',
  oe: 'œ',
  ss: 'ß',
  th: 'þ',
  "'": '’‘ʻʼ`',
  '': '̇',
};

const PLAIN = {};
for (const plain of Object.keys(ACCENTS)) {
  for (const accented of ACCENTS[plain]) {
    PLAIN[accented] = plain;
  }
}

/** "Sanlúcar de Barrameda, Cádiz" -> "sanlucar de barrameda" */
export function normalizePlace(name) {
  const text = String(name || '')
    .toLowerCase()
    .split(',')[0]
    .split('(')[0]
    .trim();

  let result = '';
  for (const char of text) {
    result += char in PLAIN ? PLAIN[char] : char;
  }
  return result;
}
