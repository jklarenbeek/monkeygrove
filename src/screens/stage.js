// Music-stage overlays: the song menu and the three song panels (Echo Song, Counting
// Song, Beat Bar). Like the business panels, these only build prompts + controls and
// submit the exact `action` shape the engine grades — grading lives in src/stage/engine.js
// (gradeStageRound). A wrong answer keeps the panel open and reveals a gentle hint.
import { open, heading, button, closeButton } from '../ui.js';
import { t } from '../i18n.js';
import { PROPS } from '../models.js';
import { cheer, drawn, friend, shown } from './figures.js';
import { ECHO_PADS, NOTE_TILES } from '../stage/data.js';
import './stage.css';

// The instruments that stand on the stage, as pictures for the songs that use them.
const floor = (rows, ...from) => Array.from({ length: rows }, (_, z) => from.map(([c, first, last]) => z >= first && z <= last ? c : '.').join(''));
const INSTRUMENTS = {
  echo: () => ({
    palette: { w: '#8a5230', r: '#ff8fa6', y: '#ffd166', b: '#6fb9dd', g: '#86dc98' },
    layers: [['', 'w.........w', '', '', '', 'w.........w'], ['', 'wwwwwwwwwww', '', '', '', 'wwwwwwwwwww'],
      floor(7, ['r', 0, 6], ['r', 0, 6], ['.', 0, 6], ['y', 0, 6], ['y', 0, 6], ['.', 0, 6], ['b', 1, 6], ['b', 1, 6], ['.', 0, 6], ['g', 1, 5], ['g', 1, 5])],
  }),
  count: () => PROPS.gong,
  beat: () => {
    const round = c => ['.' + c.repeat(4), ...Array(4).fill(c.repeat(6)), '.' + c.repeat(4)], pole = c => ['', '', '', '........' + c];
    const both = (c, extra) => round(c).map((row, z) => (row.padEnd(8, '.') + (z === 3 ? extra : '')));
    return {
      palette: { g: '#ffc94d', b: '#3f7fd0', w: '#fff6e4', p: '#6f7682', c: '#ffdc6b' },
      layers: [both('g', 'p'), both('b', 'p'), both('b', 'p'), both('g', 'p'), both('w', 'p'), pole('p'), ['', '', '.......ccc', '......ccccc', '.......ccc']],
    };
  },
};
const instrument = id => INSTRUMENTS[id] ? shown(drawn('song:' + id, INSTRUMENTS[id]), 'stage-picture') : ['div', { class: 't-icon' }];

export function showStagePrize({ prize, onNext, onFilm, onGarden, onMenu }) {
  open(() => [
    ['div', { style: 'flex:1' }],
    cheer('kitten'),
    heading(t('stage.correct')),
    ['div', { class: 'card' },
      ['p', { id: 'stage-prize', class: 'reward-item', role: 'status' }, prize.split(' · ').map((part, i) => [null, i > 0 && ' · ', ['span', {}, part]])],
      ['div', { class: 'menu-row' },
        button('stage-next', 'green', 'next', t('cue.next') + ' ›'),
        button('stage-film', 'soft', 'film', '🎬 ' + t('tale.echoTitle') + ' →\u00a0🌷'),
        button('stage-garden', 'soft', 'garden', '🌷 ' + t('garden.visit')),
        button('stage-menu', 'soft', 'menu', '🎵 ' + t('stage.songs'))]],
    ['div', { style: 'flex:2' }],
  ], { next: onNext, film: onFilm, garden: onGarden, menu: onMenu }, { className: 'result-screen' });
}

// The song menu: every song, playable ones tappable, locked ones showing their grade.
export function showStageSongs({ songs, gradeLabel, onPlay, onExit, onStory }) {
  const draw = open(() => [['div', { class: 'business-panel stage-menu' },
    ['div', { class: 'business-head' },
      heading(t('stage.songs')),
      ['button', { class: 'round-btn', id: 'stage-close', 'aria-label': t('nav.close'), on: { click: 'exit' } }, '✖️']],
    ['div', { class: 'card' },
      onStory && button('stage-story', 'stage-night', 'story', `🎵 ${t('stage.story')}`, { type: 'button' }),
      songs.map(song => ['div', { class: song.unlocked ? 'skill-row' : 'skill-row locked' },
        instrument(song.id),
        ['div', { class: 's-name' }, t(song.titleKey), ['div', { class: 'stage-desc' }, t(song.titleKey + '.desc')]],
        song.unlocked
          ? button(undefined, 'green', { action: 'play', with: song.id }, t('stage.play'), { 'data-song': song.id })
          : ['div', { class: 'curriculum-count' }, `🔒 ${t('stage.locked', { grade: gradeLabel(song.unlocksStage) })}`]])]]], {
    play: id => onPlay?.(id),
    story: () => onStory(draw()),
    exit: onExit,
  }, { className: 'business-screen stage-screen' });
}

// The frame of a song: the prompt, the song's own controls, the 💡 hint and the Done
// button. A wrong answer keeps the panel open and shows a nudge for this song (onSubmit
// returns { correct }), as the business panels do, so the two minigames feel the same.
function song({ round, prompt, controls, answer, actions, onSubmit, onClose }) {
  const hint = () => t('stage.hint.' + round.mode);
  let feedback = '';
  return open(() => [
    closeButton('←'),
    heading(t('stage.song.' + round.mode)),
    ['div', { class: 'card' },
      ['p', { class: 'business-prompt stage-says' }, ['span', { innerHTML: friend('🐱') }], ['span', {}, prompt]],
      controls(),
      ['div', { class: 'stage-feedback business-feedback', id: 'stage-feedback', hidden: !feedback }, feedback],
      ['div', { class: 'menu-row' },
        button('stage-hint', 'soft', 'hint', '💡', { 'aria-label': t('hud.hint') }),
        button('stage-done', 'green', 'done', t('stage.done'))]],
  ], {
    ...actions,
    close: onClose,
    hint() { feedback = hint(); },
    done() {
      const result = onSubmit?.(answer());
      if (result?.retry) feedback = t('business.save_failed');
      else if (result && result.correct === false && !result.handled) feedback = `${t('stage.almost')} ${hint()}`;
    },
  }, { className: 'stage-screen' });
}

const listen = () => button('stage-listen', 'soft', 'listen', t('stage.listen'));
const clear = () => button('stage-clear', 'soft', 'clear', t('stage.clear'));

// Echo Song: watch Kiki's pattern (Listen), then tap the pads back in order.
export function showStageEcho({ round, onNote, onSubmit, onClose }) {
  let sequence = [], replay = 0;
  const lit = new Set();
  const flash = (pad) => {
    lit.add(pad);
    draw();
    setTimeout(() => { lit.delete(pad); draw(); }, 240);
    onNote?.(pad);
  };
  const draw = song({
    round, prompt: t('stage.echo.prompt'), onSubmit, onClose,
    answer: () => ({ sequence: [...sequence] }),
    controls: () => [
      ['div', { class: 'menu-row' }, listen(), clear()],
      ['div', { class: 'stage-pads' }, ECHO_PADS.map(({ id, color }) => ['button', {
        class: lit.has(id) ? 'stage-pad lit' : 'stage-pad', 'data-pad': id, style: '--pad:' + color,
        'aria-label': t('stage.pad', { n: id + 1 }), on: { click: { action: 'pad', with: id } },
      }, ['span', { class: 'stage-pad-label' }, id + 1]])],
      // What the child has tapped so far, one bead for each note.
      ['div', { class: 'stage-echoed' },
        ['span', { class: 'stage-beads', 'aria-hidden': 'true' }, Array.from({ length: Math.max(round.length, sequence.length) }, (_, i) =>
          ['i', i < sequence.length ? { class: 'on', style: '--pad:' + ECHO_PADS[sequence[i]].color } : {}])],
        ['span', {}, ['span', { id: 'stage-echo-count' }, sequence.length], ` / ${round.length}`]]],
    actions: {
      // Play Kiki's sequence with light + sound, one note every 520ms.
      listen() {
        const turn = ++replay;
        round.sequence.forEach((note, i) => setTimeout(() => {
          if (turn === replay && root.isConnected) flash(note);
        }, 180 + i * 520));
      },
      clear() { replay++; sequence = []; },
      pad(id) { replay++; sequence.push(id); flash(id); },
    },
  });
  const root = draw();
}

// Counting Song: ring the gong on every beat that is a multiple of `step`. A "Count"
// metronome walks 1..N so the child can HEAR and SEE the skip-count rhythm (a marimba
// accent + gong pulse on each multiple) — an opt-in aid that never reveals the answer
// as a persistent marker, so the exercise itself stays intact (P2-6/P2-8).
export function showStageCount({ round, onNote, onCount, onSubmit, onClose }) {
  const chosen = new Set();
  let counting = 0; // the beat the metronome is on
  const tick = () => {
    counting = counting < round.beats && root.isConnected ? counting + 1 : 0;
    draw();
    if (!counting) return;
    onCount?.(counting, counting % round.step === 0);
    setTimeout(tick, 380);
  };
  const draw = song({
    round, prompt: t('stage.count.prompt', { step: round.step }), onSubmit, onClose,
    answer: () => ({ beats: [...chosen] }),
    controls: () => [
      ['div', { class: 'stage-beats' }, Array.from({ length: round.beats }, (_, k) => k + 1).map(n => ['button', {
        class: 'stage-beat' + (chosen.has(n) ? ' equipped' : '') + (n === counting ? ' counting' : ''),
        'data-beat': n, on: { click: { action: 'beat', with: n } },
      }, n])],
      ['div', { class: 'menu-row' }, button('stage-count-play', 'soft', 'play', `▶ ${t('stage.count.play')}`)]],
    actions: {
      beat(n) { if (!chosen.delete(n)) { chosen.add(n); onNote?.(n % 4); } },
      play() { if (!counting) tick(); },
    },
  });
  const root = draw();
}

// Every length has its own colour, on its key and in the bar.
const PIECES = { whole: '#ffd966', half: '#ffc46b', third: '#cdb2f2', quarter: '#9bd6f5', sixth: '#f9b3cf', eighth: '#a9e0a0' };
const share = ({ num, den }) => `${num}/${den}`;

// A small pie shows which part of a whole bar a note is. Drawn, because the Unicode music
// symbols (𝅗𝅥 𝅘𝅥𝅮 …) look different or are missing in some fonts.
function noteGlyph({ id, num, den }) {
  const turn = num / den * 2 * Math.PI, whole = num >= den;
  const x = (13 + 11 * Math.sin(turn)).toFixed(2), y = (13 - 11 * Math.cos(turn)).toFixed(2);
  return ['svg', { class: 'note-glyph', viewBox: '0 0 26 26', 'aria-hidden': 'true' },
    ['circle', { cx: 13, cy: 13, r: 11, fill: whole ? PIECES[id] : '#fff', stroke: '#6b4a2e', 'stroke-width': 1.4 }],
    !whole && ['path', { d: `M13,13 L13,2 A11,11 0 ${num / den > .5 ? 1 : 0},1 ${x},${y} Z`, fill: PIECES[id], stroke: '#6b4a2e', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }]];
}

// A running units total (in 24ths) shown as a reduced fraction: 0, 1/2, 3/4, … , 1 (whole).
function fractionLabel(units, whole) {
  if (units <= 0) return '0';
  if (units === whole) return t('stage.beat.whole');
  const g = ((a, b) => { while (b) { [a, b] = [b, a % b]; } return a; })(units, whole);
  return `${units / g}/${whole / g}`;
}

// Beat Bar: choose note values that add up to exactly one whole bar (fraction addition).
export function showStageBeat({ round, onBeat, onSubmit, onClose }) {
  let tiles = [], stop, timer;
  const total = () => tiles.reduce((sum, id) => sum + NOTE_TILES[id].units, 0);
  const sound = (i, playAll) => {
    if (!root.isConnected || i >= tiles.length) return;
    const { units } = NOTE_TILES[tiles[i]];
    stop = onBeat?.(units, i);
    if (playAll) timer = setTimeout(() => sound(i + 1, true), units * 100);
  };
  const root = song({
    round, prompt: t('stage.beat.prompt'), onSubmit, onClose,
    answer: () => ({ tiles: [...tiles] }),
    controls: () => [
      ['div', { class: 'stage-sum' },
        ['span', {}, `${t('stage.beat.total')}: `, ['b', { id: 'stage-beat-total' }, fractionLabel(total(), round.target)]],
        ['span', {}, t('stage.beat.whole')]],
      // The notes lie in the bar, each as long as it sounds.
      ['div', { class: total() > round.target ? 'stage-bar over' : 'stage-bar', 'aria-hidden': 'true' }, tiles.map(id =>
        ['i', { style: `width:${NOTE_TILES[id].units / round.target * 100}%;--piece:${PIECES[id]}` }, share(NOTE_TILES[id])])],
      ['div', { class: 'stage-notes' }, round.tiles.map(id => ['button', {
        class: 'tile pressable', 'data-note': id, style: '--piece:' + PIECES[id], on: { click: { action: 'note', with: id } },
      }, ['div', { class: 't-icon' }, noteGlyph(NOTE_TILES[id])],
        ['div', { class: 't-name' }, share(NOTE_TILES[id])]])],
      ['div', { class: 'menu-row' }, listen(), clear()]],
    actions: {
      listen() { sound(0, true); },
      clear() { tiles = []; },
      note(id) {
        if (total() >= round.target) return;
        tiles.push(id);
        sound(tiles.length - 1, false);
      },
    },
  })();
  // Every tap on this screen ends the note that still sounds, before it starts another.
  root.addEventListener('click', () => {
    clearTimeout(timer);
    stop?.();
    stop = null;
  }, true);
}
