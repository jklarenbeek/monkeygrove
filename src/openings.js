// Additions from outside the game. A separate entry can import this module, add
// something and then import main.js. The game itself adds nothing here, and works
// the same without additions.
//
// Every `add…` returns a function that takes the addition away again. Additions are
// read at the moment they are needed, so they can also arrive while a child plays.
// Their words come as functions, because a child can change the language. All of it
// is text: the game escapes it.
import { SCENES } from './scenes/registry.js';
import { loadActivity } from './scenes/load.js';
import { esc, WORLD_EMOJI } from './screens/core.js';

const taken = ['title', 'hub', 'chamber', 'walk', 'probe', 'cutscene'];
const buttons = new Map(), helpers = new Map(), desks = new Map();

function check(id, used) {
  if (used || !/^[a-z][a-z0-9-]*$/.test(id)) throw new Error(`This name cannot be added: ${id}`);
}

// A fault in an addition is reported to its developer and stays there.
async function attempt(run) {
  try {
    return await run();
  } catch (error) {
    console.error('[openings]', error);
  }
}

function add(list, id, entry) {
  check(id, list.has(id));
  list.set(id, entry);
  return () => { if (list.get(id) === entry) list.delete(id); };
}

// A faulty addition is left out. The rest of the screen stays usable.
function labelled(list) {
  return [...list].flatMap(([id, entry]) => {
    try {
      return [{ id: 'add-' + id, label: esc(entry.label()), entry }];
    } catch (error) {
      console.error('[openings]', id, error);
      return [];
    }
  });
}

// An activity for game.switchTo(id). scenes/registry.js describes `entry`.
export function addActivity(id, entry) {
  check(id, taken.includes(id) || Object.hasOwn(SCENES, id));
  SCENES[id] = entry;
  return () => { if (SCENES[id] === entry) delete SCENES[id]; };
}

// A button on the map: { label(), open(game, back) }. `back` opens the map again.
export const addMapButton = (id, entry) => add(buttons, id, entry);
export const mapButtons = () => labelled(buttons).map(({ id, label, entry }) =>
  ({ id, label, open: (game, back) => attempt(() => entry.open(game, back)) }));

// A question a child can ask under a hint: { label(), answer(question) }. The answer
// is a promise of plain text. Without text the hint of the game stays where it is.
export const addHelper = (id, entry) => add(helpers, id, entry);

// Somewhere a parent can ask a question, under Help on the page for parents:
// { label(), open({ steps }) }. `steps` is what happened last on this device, in the
// format `steps/1` of the recorder, and only when the parent kept steps, saw them on
// that page and chose to add them. Otherwise it is null. Without a desk there is no button.
export const addHelpDesk = (id, entry) => add(desks, id, entry);
// Its label goes on the page as text, so it is not escaped here. A faulty desk is left out.
export const helpDesks = () => [...desks].flatMap(([id, entry]) => {
  try {
    return [{ id: 'add-' + id, label: String(entry.label()), open: given => attempt(() => entry.open(given)) }];
  } catch (error) {
    console.error('[openings]', id, error);
    return [];
  }
});

// The buttons for one puzzle, or null. `question` describes the puzzle at the moment a
// child asks. A caller removes the row with its puzzle, and a late answer is then dropped.
export function askRow(question, reply) {
  const asks = labelled(helpers);
  if (!asks.length) return null;
  const row = document.createElement('div');
  row.className = 'asks';
  row.innerHTML = asks.map(({ id, label }) => `<button type="button" class="cue-button" id="${id}">${label}</button>`).join('');
  const all = [...row.children];
  const ask = async ({ entry }) => {
    for (const b of all) b.disabled = true;
    const text = await attempt(() => entry.answer(question()));
    for (const b of all) b.disabled = false;
    if (row.isConnected && typeof text === 'string' && text.trim()) reply(esc(text.trim()));
  };
  all.forEach((b, i) => {
    b.onclick = e => {
      e.stopPropagation();
      ask(asks[i]);
    };
  });
  return row;
}

// The current explorer plays a duel against someone who is somewhere else. `partner` is
// { name, score }, with null for a score that is not known yet. `onDone` receives
// { world, seed, score } once, after the last round. A child who leaves early reports
// nothing and can play the same seed again. Returns false if the duel did not start.
export async function startDuel(game, { world, seed, partner, onDone }) {
  if (!Object.hasOwn(WORLD_EMOJI, world) || !Number.isInteger(seed) || seed < 0 || seed >= 2 ** 32) return false;
  const { flowToken, profile } = game;
  const current = () => flowToken === game.flowToken && profile && profile === game.profile;
  const mod = await loadActivity(import('./duel.js'), current);
  if (!mod || (!game.chamber && !await game.prepareChamber()) || !current()) return false;
  new mod.Duel(game, [profile.id], world, seed, {
    soloChallenge: true, partner, onDone: result => attempt(() => onDone?.(result)),
  }).start();
  return true;
}
