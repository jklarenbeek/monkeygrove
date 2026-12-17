// One small addition for every opening in src/openings.js. The tests use it, and it
// shows how a separate entry adds something before it imports src/main.js.
import { addActivity, addHelper, addMapButton, startDuel } from '../../src/openings.js';
import { settings } from '../../src/state.js';

const words = {
  en: { pond: 'Duck pond', duel: 'Duel with Brave Otter', ask: 'Say it another way' },
  nl: { pond: 'Eendenvijver', duel: 'Duel met Dappere Otter', ask: 'Zeg het anders' },
};
const say = key => () => (words[settings().lang] ?? words.en)[key];

class Pond {
  constructor(game, ducks) { Object.assign(this, { game, ducks }); }
  enter() { this.open = true; return true; }
  exit() { this.open = false; }
  onHome() { return false; }
}

export function install({ answer = async q => `${q.text} 🦆`, partner = { name: 'Brave Otter', score: null }, onDone } = {}) {
  const undo = [
    addActivity('pond', {
      load: async () => ({ Pond }),
      canEnter: game => !!game.profile,
      make: (mod, game, params) => new mod.Pond(game, params.ducks ?? 3),
    }),
    addMapButton('pond', { label: say('pond'), open: game => game.switchTo('pond', { ducks: 5 }) }),
    addMapButton('otter', { label: say('duel'), open: game => startDuel(game, { world: 'garden', seed: 12345, partner, onDone }) }),
    addHelper('again', { label: say('ask'), answer }),
  ];
  return () => undo.forEach(remove => remove());
}
