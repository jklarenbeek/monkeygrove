// Give a targeted cue without accepting missing marks or silently rewriting
// a spelling. NFC and apostrophe variants are handled by the answer engine.
const cues = {
  es: ['Fíjate en las mayúsculas.', 'Revisa la tilde, la ñ o la diéresis.'],
  pt: ['Confere as maiúsculas.', 'Verifica os acentos, o til e a cedilha.'],
  fr: ['Vérifie les majuscules.', 'Vérifie les accents, le tréma et la cédille.'],
};
const bare = word => word.normalize('NFD').replace(/\p{M}/gu, '');

export function hint(q, actual, expected, region) {
  const [capitals, marks] = cues[region.lang];
  if (actual.toLowerCase() === expected.toLowerCase()) return capitals + ' ' + q.hint;
  if (bare(actual) === bare(expected)) return marks + ' ' + q.hint;
  return q.hint;
}
