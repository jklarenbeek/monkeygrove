export function hint(q, actual, expected) {
  if (actual.toLowerCase() === expected.toLowerCase()) return 'Kijk nog eens naar de hoofdletters.';
  if (q.skillId === 'verb' && actual.replace(/[dt]+$/, '') === expected.replace(/[dt]+$/, '')) {
    return 'Kijk naar de uitgang. ' + q.hint;
  }
  if (actual.replaceAll("'", '') === expected.replaceAll("'", '')) return 'Waar hoort de apostrof?';
  return q.hint;
}
