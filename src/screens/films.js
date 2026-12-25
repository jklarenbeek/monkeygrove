// "Watch the stories": every scene this explorer has seen, on one shelf. Watching
// again pays nothing and changes nothing on the island. A scene that is still to come
// keeps its place, so a child can see how long the story is.
import { open, heading, closeButton } from '../ui.js';
import { closeScreen } from './core.js';
import { t } from '../i18n.js';
import { audio } from '../audio.js';
import { filmShelf } from '../story/films.js';
import { voxelSvg } from '../voxelsvg.js';
import { getCreature } from '../mesh/creatures.js';
import { CHARS, PROPS } from '../models.js';
import { CREATURE_IDS } from '../mesh/creatures.js';
import './films.css';

const model = face => CHARS[face] || PROPS[face] || (CREATURE_IDS.includes(face) ? getCreature(face).full : null);
const pictures = new Map();
function picture(face) {
  if (!pictures.has(face)) pictures.set(face, voxelSvg(model(face)));
  return pictures.get(face);
}

function card(film) {
  const { id, open: ready, fresh, chapter } = film;
  const above = chapter ? t('film.chapter', { n: chapter }) : '';
  if (!ready) return ['div', { class: 'film film-hidden', key: id },
    ['span', { class: 'film-picture', 'aria-hidden': 'true' }, '🔒'], ['small', {}, above], ['b', {}, t('film.hidden')]];
  return ['button', { type: 'button', class: 'film pressable film-' + (chapter ? 'main' : 'side'), id: 'film-' + id, key: id, on: { click: { action: 'play', with: id } } },
    ['span', { class: 'film-picture', 'aria-hidden': 'true', innerHTML: picture(film.face) }],
    ['small', {}, above], ['b', {}, t(film.title)],
    fresh ? ['span', { class: 'film-new' }, t('film.new')] : null];
}

export function showFilms(game, back) {
  const profile = game.profile, films = filmShelf(profile);
  const row = (title, list) => [['h3', {}, title], ['div', { class: 'film-shelf' }, list.map(card)]];
  open(() => [
    closeButton('←'), heading('🎬 ' + t('film.all')),
    ['p', { class: 'film-about' }, t('film.about')],
    ['p', { class: 'film-count' }, t('film.count', { n: films.filter(f => f.open).length, max: films.length })],
    ...row(t('film.main'), films.filter(f => f.chapter)),
    ...row(t('film.side'), films.filter(f => !f.chapter)),
  ], {
    close: back,
    play(id) {
      audio.sfx('click');
      closeScreen();
      game.playCutscene(id, () => {
        if (game.profile !== profile) return;
        game.startHub();
        showFilms(game, back); // the next story is one tap away
      });
    },
  }, { className: 'films' });
}
