import { localSpeech } from '../locales.js';
import { ask, button, card, cards, panel, picture, receipt, bar, tip, esc } from './ui.js';
import { stage } from './sky.js';

export function writing(ctx, back) {
  const { w } = ctx;
  const home = () => writing(ctx, back);
  panel(w.write, stage(8) + button('vz-dict', '🎧 ' + w.dict, 'at-gold') + card(w.compare) +
    cards(picture('vz-case0', '🐲', w.paper0.split('. ')[0]) + picture('vz-case1', '🗞️', w.paper1.split('. ')[0])), {
    'vz-dict': () => dictate(ctx, home),
    'vz-case0': () => investigate(ctx, 0, home),
    'vz-case1': () => investigate(ctx, 1, home),
  }, back);
}

function dictate(ctx, back) {
  const { w, lang, rng } = ctx;
  const words = rng.shuffle(w.dictWords.split('~')).slice(0, 6);
  const synth = globalThis.speechSynthesis;
  const stop = () => synth?.cancel();
  const exit = () => { stop(); back(); };
  function turn(i, wins, prize) {
    if (i === words.length) return receipt(ctx, w.dict, card(w.done + bar(wins, words.length)) +
      button('vz-again', w.again), { 'vz-again': () => dictate(ctx, back) }, back, { ...prize, bananas: 0 });
    const word = words[i];
    const voice = localSpeech(synth?.getVoices() || [], lang);
    const read = () => {
      if (!voice) return;
      stop();
      const utterance = new SpeechSynthesisUtterance(word);
      utterance.voice = voice;
      utterance.lang = voice.lang;
      utterance.rate = .82;
      synth.speak(utterance);
    };
    const intro = card(bar(i + 1, words.length) + w.dictInfo);
    const reveal = () => {
      stop();
      panel(w.dict, intro + card('<strong>' + esc(word) + '</strong>') + button('vz-hide', w.hide, 'at-mint'),
        { 'vz-hide': () => promptWord(false) }, exit);
    };
    const promptWord = spoken => {
      if (spoken) read();
      const root = ask({ ...ctx, summary: true, complete: i === words.length - 1 }, { title: w.dict, body: intro, answer: word, hint: word, why: word,
        matches: v => v === word }, (solo, paid) => { stop(); turn(i + 1, wins + solo, paid); }, exit);
      if (spoken) {
        const play = document.createElement('button');
        play.textContent = '🔊 ' + w.hear;
        play.onclick = read;
        root.querySelector('form').before(play);
      }
    };
    panel(w.dict, intro + (voice ? button('vz-hear', '🔊 ' + w.hear, 'at-mint') : '') +
      button('vz-show', w.show), { 'vz-show': reveal, 'vz-hear': () => promptWord(true) }, exit);
  }
  turn(0, 0);
}

function investigate(ctx, index, back) {
  const { w } = ctx;
  const facts = w['paper' + index].split('~').map(card).join('');
  const rows = w['case' + index].split('~');
  const prompt = rows.at(-1);
  function stage(n) {
    if (n < 10) return ask({ ...ctx, complete: n === 5 }, {
      title: w.compare, body: facts + card(rows[n]), options: rows.slice(n + 1, n + 4),
      answer: rows[n + 1], why: rows[n + 4], hint: w.track,
    }, () => stage(n + 5), back);
    const root = panel(w.letter, facts + card(prompt) +
      `<textarea maxlength="500" rows="4" autocomplete="off" aria-label="${esc(prompt)}"></textarea>
      <small>${w.privacy}</small>` + button('vz-review', w.check, 'at-mint'), {
      'vz-review': () => {
        const value = root.querySelector('textarea').value.trim();
        const ready = /^\p{Lu}/u.test(value) && /[.!?…]$/u.test(value);
        tip((ready ? '✍️ ' : w.tipWrite + ' ') + w.revise);
      },
    }, back);
  }
  stage(0);
}
