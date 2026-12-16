/** Leaves out the last words of a name that is too long */
export function shortenName(name, length) {
  if (name.length <= length) return name;

  const start = name.slice(0, length + 1);
  const end = start.lastIndexOf(' ');
  // One long word: there is no better place to cut it
  if (end <= 0) return name.slice(0, length);

  // "San Sebastian de la" -> "San Sebastian"
  return start.slice(0, end).replace(/( (DE|DEL|LA|LAS|LOS|EL|OF|THE|Y|AND))+$/, '');
}
