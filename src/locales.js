// Profile language codes also distinguish regional English. Old saves used "en".
export const languages = {
  nl: ['Nederlands', 'nl', 'nl'],
  'en-GB': ['English · UK', 'gb', 'en-GB'],
  'en-US': ['English · USA', 'us', 'en-US'],
  'en-NZ': ['English · New Zealand', 'nz', 'en-NZ'],
  de: ['Deutsch', 'de', 'de-DE'],
  ru: ['Русский', 'ru', 'ru-RU'],
  es: ['Español', 'es', 'es-ES'],
  pt: ['Português', 'pt', 'pt-PT'],
  fr: ['Français', 'fr', 'fr-FR'],
};

export const supported = lang => lang === 'en' || Object.hasOwn(languages, lang);
export const baseLanguage = lang => lang?.split('-')[0];
export const documentLanguage = lang => languages[lang]?.[2] || 'en';

export function browserLanguage(locale = globalThis.navigator?.language) {
  const [base, region] = String(locale).toLowerCase().split(/[-_]/);
  if (base === 'en') return region === 'us' ? 'en-US' : region === 'nz' ? 'en-NZ' : 'en-GB';
  return Object.hasOwn(languages, base) ? base : 'en-GB';
}

export function localSpeech(voices, lang) {
  const code = documentLanguage(lang).toLowerCase();
  const local = voices.filter(v => v.localService && v.lang.split(/[-_]/)[0].toLowerCase() === baseLanguage(lang));
  return local.find(v => v.lang.replace('_', '-').toLowerCase() === code) || local[0];
}

// Display units only. Keep the exercise operands and saved answers numeric.
const units = { m: 'м', cm: 'см', km: 'км', dm: 'дм', mm: 'мм', kg: 'кг', g: 'г', L: 'л', ml: 'мл', min: 'мин', ct: 'цент.' };
export function measure(lang, value) {
  return lang === 'ru' && typeof value === 'string'
    ? value.replace(/\b(m|cm|km|dm|mm|kg|g|L|ml|min|ct)\b/g, u => units[u]) : value;
}
