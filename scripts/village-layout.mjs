// DEV-only layout audit. Use the actual game screens with synthetic progress.
// The production touch journey in villages-phone uses no development hook.
import assert from 'node:assert/strict';

export async function inspectVillages(page, size, shot) {
  const failures = [];
  await checkReadAloud(page);
  for (const [width, height] of [[320, 568], [568, 320], [390, 844], [640, 360], [1280, 800]]) {
    await size(width, height);
    const result = await page.evaluate(async () => {
      const { setLang } = await import('./src/i18n.js');
      const { languages } = await import('./src/locales.js');
      const { readPost, villages } = await import('./src/villages/atlas.js');
      const { mission, signals } = await import('./src/villages/moon.js');
      const { quiz } = await import('./src/villages/quiz.js');
      const { LetterGuide } = await import('./src/villages/guide.js');
      const v = window.__game.scene;
      const errors = [];
      let count = 0;
      const { shoppingRound } = await import('./src/villages/groceries.js');
      const { dailyRound, invitation } = await import('./src/villages/daily.js');
      const { checkBounds, checkMoon, checkDaily, showPrize, checkTownGame } = await import('./scripts/village-bounds.mjs');
      const check = (label) => {
        count++;
        checkBounds(v, label, errors);
      };
      v.calm = true;
      document.documentElement.style.setProperty('--text-scale', '1.3');
      document.documentElement.classList.add('high-contrast');
      for (const lang of Object.keys(languages)) {
        // Reserve space for a matching device voice, even on headless Chrome.
        v.voice = { localService: true, lang };
        v.lang = lang;
        setLang(lang);
        v.post = readPost(null, 2);
        v.show('map');
        check('map');
        v.show('shops');
        check('shops');
        for (const level of [0, 1, 2]) {
          v.basket = shoppingRound({}, level).value;
          for (const mode of ['basket', 'till', 'receipt']) {
            if (mode === 'receipt') showPrize(v, mode);
            else v.show(mode);
            check(mode + level);
            v.help = true;
            v.refresh();
            check(mode + level + ' help');
          }
        }
        v.show('map');
        checkDaily(v, dailyRound, invitation, check);
        checkMoon(v, mission, signals, check);
        v.start('flight');
        for (const [i] of v.flight.legs.entries()) {
          v.flight.index = i;
          v.help = true;
          v.refresh();
          check('air ' + i);
        }
        showPrize(v, 'delivered');
        check('delivered');
        for (const town of villages) {
          v.town = town;
          v.show('town');
          check(town.id);
          v.show('garden');
          check('garden');
          checkTownGame(v, town, check);
          v.show('town');
          v.start('letter');
          for (const level of [0, 1, 2]) for (const kind of ['letter', 'riddle']) for (const round of [0, 1, 2]) {
            v.quiz = quiz(kind, town.id, level, round);
            v.help = true;
            for (let i = 0; i < v.quiz.stages.length; i++) {
              v.quiz.index = i;
              v.guide = v.quiz.steps ? new LetterGuide() : null;
              for (let tip = 0; tip < (v.guide ? 3 : 1); tip++) {
                v.guide?.send(tip ? 'another' : 'ask', v.quiz);
                v.refresh();
                check(v.quiz.id + i + '-' + tip);
              }
            }
          }
        }
        v.show('ending');
        check('ending');
        for (const gift of ['song', 'picnic', 'kite']) {
          v.post.gift = gift;
          v.show('party');
          v.pick(2);
          check(gift);
        }
        v.post.plays.fill(1);
        v.show('map');
        check('map complete');
      }
      v.post = readPost(null, 2);
      v.town = villages[1];
      v.post.plays[4] = 1;
      v.start('letter');
      v.quiz.index = 1;
      v.act('help');
      return { errors, count };
    });
    failures.push(...result.errors.map((e) => width + ' ' + e));
    console.log(width, height, result.count, result.errors.length, result.errors.slice(0, 5));
    if (width <= 568) await shot('large-' + width);
  }
  assert.deepEqual(failures.slice(0, 15), []);
}

// A synthetic speech interface checks voice selection and exact text. Actual
// voices, pronunciation and audio routing still need a device check.
async function checkReadAloud(page) {
  const spoken = await page.evaluate(() => {
    const v = window.__game.scene;
    const real = window.speechSynthesis;
    const original = Object.getOwnPropertyDescriptor(window, 'speechSynthesis');
    const originalUtterance = Object.getOwnPropertyDescriptor(window, 'SpeechSynthesisUtterance');
    const voices = [{ lang: 'nl-NL', localService: false }, { lang: 'en-US', localService: true }];
    const captured = [];
    const output = {
      getVoices: () => voices,
      speak(u) { captured.push([u.voice.lang, u.text]); },
      cancel() { captured.push('cancel'); },
    };
    function restore(name, descriptor) {
      if (descriptor) Object.defineProperty(window, name, descriptor);
      else delete window[name];
    }
    try {
      Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: output });
      Object.defineProperty(window, 'SpeechSynthesisUtterance', {
        configurable: true, value: class { constructor(text) { this.text = text; } },
      });
      v.loadVoice();
      if (v.root.querySelector('[data-do=read]')) throw Error('A remote or mismatched voice was offered');
      v.act('bloom');
      v.act('letter');
      voices.push({ lang: 'nl-NL', localService: true });
      v.loadVoice();
      v.act('read');
      v.act('sentence');
      v.act('sentence');
      v.act('read');
      v.act('back');
      v.act('explore');
      return captured;
    } finally {
      restore('speechSynthesis', original);
      restore('SpeechSynthesisUtterance', originalUtterance);
      if (real) v.loadVoice();
    }
  });
  assert.equal(spoken[0][0], 'nl-NL');
  for (const fragment of ['Pip plukt 14 bloemen', 'Wat zoek je?', 'Alles samen', 'Het verschil']) {
    assert(spoken[0][1].includes(fragment));
  }
  assert.deepEqual(spoken.slice(1), ['cancel', ['nl-NL', 'Dot plukt er 6.'], 'cancel']);
  console.log('Checked on-device voice selection, text, sentence replay and cancellation with simulated voices');
}
