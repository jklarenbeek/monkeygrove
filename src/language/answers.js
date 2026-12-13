export function present(item, rng) {
  const q = { ...item };
  if (q.options) q.options = rng.shuffle(q.options);
  if (q.parts) {
    q.parts = rng.shuffle(q.parts);
    if (q.parts.join(' ') === item.answer) q.parts.push(q.parts.shift());
  }
  return q;
}

const normalize = s => String(s ?? '').normalize('NFC').trim().replace(/\s+/gu, ' ').replace(/[’‘]/gu, "'");

export function checkAnswer(q, value) {
  const actual = normalize(value), expected = normalize(q.answer);
  if (!actual) return { empty: true, correct: false };
  if (actual === expected || (q.skillId === 'syntax' && !q.options &&
      actual.toLowerCase() === expected.toLowerCase())) return { correct: true, message: q.why };
  let message = q.hint;
  if (actual.toLowerCase() === expected.toLowerCase()) message = 'Kijk nog eens naar de hoofdletters.';
  else if (q.skillId === 'verb' && actual.replace(/[dt]+$/, '') === expected.replace(/[dt]+$/, '')) {
    message = 'Kijk naar de uitgang. ' + q.hint;
  } else if (actual.replaceAll("'", '') === expected.replaceAll("'", '')) message = 'Waar hoort de apostrof?';
  return { correct: false, message };
}
