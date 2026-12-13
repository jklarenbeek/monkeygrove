// Stress marks are optional. Keep a distinct ё when the prompt tests it.
// Choice and ordering tasks always require an actual option or exact sequence.
const unstressed = s => s.replace(/([аеёиоуыэюя])\u0301/giu, '$1');
const withoutDots = s => s.replaceAll('ё', 'е');

export function matches(q, actual, expected) {
  if (q.options || q.parts) return actual === expected;
  const word = unstressed(actual).toLowerCase();
  return word === expected || (expected.includes('ё') && !q.requireYo && word === withoutDots(expected));
}

export function hint(q, actual, expected) {
  if (/[a-z]/i.test(actual)) return 'Проверь, все ли буквы русские. Можно открыть русскую клавиатуру под ответом.';
  const word = unstressed(actual).toLowerCase();
  if (withoutDots(word) === withoutDots(expected)) return 'Проверь выбор между е и ё. ' + q.hint;
  const signs = s => s.replace(/[ьъ]/g, '');
  if (signs(word) === signs(expected)) return 'Обрати внимание на мягкий и твёрдый знаки. ' + q.hint;
  if (word.replaceAll('нн', 'н') === expected.replaceAll('нн', 'н')) return 'Сколько букв н нужно? ' + q.hint;
  return q.hint;
}
