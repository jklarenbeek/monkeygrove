import { languages } from './locales.js';
import { t, prepareLocale, setLang } from './i18n.js';
import { persistNow, profiles, settings, setActiveProfileLanguage } from './state.js';

const current = code => code === 'en' ? 'en-GB' : code;
const flag = code => `<span class="flag-icon flag-${languages[current(code)][1]}" aria-hidden="true"></span>`;

export function languageButton(lang, active) {
  const name = lang === 'en' ? 'English' : languages[lang][0];
  const selected = current(lang) === current(active);
  return `<button type="button" class="lang-btn${selected ? ' active' : ''}" lang="${lang}" data-lang="${lang}"
    aria-label="${name}" aria-pressed="${selected}">${flag(lang)}<span>${name}</span><b aria-hidden="true">${selected ? '✓' : ''}</b></button>`;
}

export function languagePicker(expanded = false) {
  const lang = current(settings().lang);
  const name = languages[lang][0];
  const label = t('settings.lang') + ' · ' + name;
  return `<button type="button" class="language-picker" aria-haspopup="dialog" aria-label="${label}" title="${label}">
    ${flag(lang)}${expanded ? `<span lang="${lang}">${name}</span>` : ''}<span aria-hidden="true">▾</span></button>`;
}

export function bindLanguage(root, refresh, profile = false) {
  const trigger = root.querySelector('.language-picker');
  if (!trigger) return;
  trigger.onclick = () => {
    const active = settings().lang;
    const dialog = document.createElement('dialog');
    dialog.className = 'language-dialog';
    dialog.setAttribute('aria-labelledby', 'language-heading');
    dialog.innerHTML = `<header><h2 id="language-heading">${t('settings.lang')}</h2>
      <button type="button" aria-label="${t('nav.back')}" class="language-close">✕</button></header>
      <div class="language-list">${Object.keys(languages).map(code => languageButton(code, active)).join('')}</div>
      <div role="alert"></div>`;
    root.append(dialog);
    dialog.onclose = () => dialog.remove();
    dialog.onkeydown = e => e.stopPropagation();
    dialog.onclick = async e => {
      e.stopPropagation();
      if (e.target.closest('.language-close') || e.target === dialog) return dialog.close();
      const next = e.target.closest('[data-lang]')?.dataset.lang;
      if (!next || dialog.ariaBusy === 'true') return;
      dialog.ariaBusy = 'true';
      try {
        await prepareLocale(next);
      } catch {
        dialog.ariaBusy = 'false';
        dialog.querySelector('[role=alert]').textContent = t('ui.load_language');
        return;
      }
      if (!dialog.open || !root.isConnected) return;
      dialog.close();
      setLang(next);
      const list = profiles();
      if (profile) setActiveProfileLanguage(next);
      else if (list.length === 1) list[0].lang = next;
      else if (list.length > 1) settings().nextLanguage = next;
      persistNow();
      refresh(next);
      document.querySelector('.language-picker')?.focus({ preventScroll: true });
    };
    dialog.showModal();
    dialog.querySelector('.active')?.focus();
  };
}
