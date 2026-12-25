import { localSpeech } from './locales.js';
import { settings } from './state.js';

// Reads the words of the game aloud, only with a voice that is on this device and speaks the
// player's language. Without one there is nothing to offer.
export function reader() {
  const speech = window.speechSynthesis;
  const voice = localSpeech(speech?.getVoices() || [], settings().lang || 'en');
  if (!voice) return null;
  let speaking = null;
  const stop = () => { if (speaking) speech.cancel(); };
  return {
    stop,
    read(text) {
      stop();
      const line = new SpeechSynthesisUtterance(text);
      line.voice = voice;
      line.lang = voice.lang;
      line.rate = .88;
      speaking = line;
      line.onend = () => { if (speaking === line) speaking = null; };
      speech.speak(line);
    },
  };
}
