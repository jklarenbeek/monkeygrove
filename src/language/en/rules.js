export function hint(q, actual, expected) {
  if (actual.toLowerCase() === expected.toLowerCase()) return 'Check the capital letters.';
  if (actual.replaceAll("'", '') === expected.replaceAll("'", '')) return 'Where does the apostrophe belong? ' + q.hint;
  if (q.skillId === 'marks' && actual.replace(/[^\p{L}]/gu, '') === expected.replace(/[^\p{L}]/gu, '')) {
    return 'Read it aloud. Check the punctuation. ' + q.hint;
  }
  if (q.overseas && actual === q.overseas) return 'That spelling is used overseas. Try the New Zealand spelling. ' + q.hint;
  if (q.sound && actual === q.sound) return 'It sounds right. Which meaning fits the sentence? ' + q.hint;
  if (q.skillId === 'verb' && /ed$/.test(actual) && !/ed$/.test(expected)) return 'Try a different verb form. ' + q.hint;
  return q.hint;
}
