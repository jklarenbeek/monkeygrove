import { localSpeech } from '../locales.js';
import { settings } from '../state.js';

export const voice = () => localSpeech(window.speechSynthesis?.getVoices() || [], settings().lang);

export function readCase(game, root, selector) {
  const v = voice();
  if (!v) return;
  const text = [...root.querySelectorAll(selector)].map(el => el.textContent).join('. ');
  const speech = new SpeechSynthesisUtterance(text);
  speech.voice = v;
  speech.lang = v.lang;
  speech.rate = .9;
  window.speechSynthesis.speak(speech);
  game.reading = true;
}

export function stopReading(game) {
  if (game?.reading) { window.speechSynthesis.cancel(); game.reading = false; }
}
