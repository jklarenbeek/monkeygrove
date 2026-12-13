// Standard German in Germany. Never silently replace an umlaut or ß.
const plain = s => s.replaceAll('ß', 'ss');
const vowels = s => s.toLowerCase().replace(/ä|ae/g, 'a').replace(/ö|oe/g, 'o').replace(/ü|ue/g, 'u');

export function hint(q, actual, expected) {
  if (actual.toLowerCase() === expected.toLowerCase()) return 'Achte auf Groß- und Kleinschreibung. ' + q.hint;
  if (plain(actual) === plain(expected)) return 'Hör auf die Länge des Vokals vor ss oder ß. ' + q.hint;
  if (vowels(actual) === vowels(expected)) return 'Fehlen die Punkte eines Umlauts? ' + q.hint;
  if (/^dass?$/i.test(actual) && /^dass?$/i.test(expected)) return 'Passt auch dieses oder welches? Dann schreibe das.';
  return q.hint;
}
