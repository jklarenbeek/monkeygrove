// @vitest-environment happy-dom
// Real-DOM coverage of the line-draw ceremony screen: it renders the founding
// hexagram + balance dial, steps through each event, and calls onDone at the end.
// happy-dom is the only layer that catches a render/innerHTML throw the pure
// chapter tests can't.
import { test, beforeEach } from 'vitest';
import assert from 'node:assert/strict';
import { setLang } from '../src/i18n.js';
import { showLineCeremony, showStoryBeat, showAltar, showIsland, showGems } from '../src/screens/panels.js';
import { showResult } from '../src/screens/result.js';
import { freshStory } from '../src/story/engine.js';
import { lineCeremonies } from '../src/story/chapters.js';

const host = () => document.getElementById('screens');

beforeEach(() => {
  document.body.innerHTML = '<div id="screens"></div>';
  setLang('en');
});

test('renders an earned ceremony and reaches onDone after its single step', () => {
  const story = freshStory();
  story.lines[0] = true; // tide line drawn
  const events = lineCeremonies([0], { tide: 'earned' });
  let done = false;
  showLineCeremony(events, { story }, () => { done = true; });

  assert.ok(host().querySelector('#story-hex'), 'hexagram renders');
  assert.ok(host().querySelector('#story-balance').textContent.includes('1 of 6'));
  assert.match(host().querySelector('#story-text').innerHTML, /Tide Pools/);
  // Phase 6: the returning friend (the Tide line brings the duckling home) renders as
  // its REAL voxel model — an <svg> in the face slot — not an emoji stand-in.
  const face = host().querySelector('#story-face');
  assert.ok(face.querySelector('svg'), 'the friend arrives as a voxel mesh, not an emoji');
  assert.ok(face.querySelector('.story-friend'), 'friend is wrapped for its walk-home entrance');

  host().querySelector('#story-next').click(); // only one event -> done
  assert.equal(done, true);
});

test('a remembered (no-friend) beat keeps its emoji face, not a mesh', () => {
  const story = freshStory();
  story.lines[0] = true;
  const events = lineCeremonies([0], { tide: 'remembered' });
  showLineCeremony(events, { story }, () => {});
  const face = host().querySelector('#story-face');
  assert.equal(face.querySelector('svg'), null, 'remembered shores show the emoji, no friend mesh');
});

test('steps through a multi-event batch before finishing', () => {
  const story = freshStory();
  story.lines[0] = true; story.lines[4] = true;
  const events = lineCeremonies([0, 4], { tide: 'remembered', vines: 'earned' });
  assert.equal(events.length, 2);
  let done = false;
  showLineCeremony(events, { story }, () => { done = true; });

  host().querySelector('#story-next').click(); // advance past event 1
  assert.equal(done, false, 'not done after the first of two events');
  host().querySelector('#story-next').click(); // finish event 2
  assert.equal(done, true);
});

test('empty plan calls onDone immediately and renders nothing', () => {
  let done = false;
  showLineCeremony([], { story: freshStory() }, () => { done = true; });
  assert.equal(done, true);
  assert.equal(host().querySelector('#story-next'), null);
});

test('the reveal beat steps through its prose pages then finishes', () => {
  const story = freshStory();
  story.lines[0] = true; story.lines[1] = true; // tide + reveal drawn
  let done = false;
  showStoryBeat('reveal', { story }, () => { done = true; });
  assert.ok(host().querySelector('#story-hex'), 'hexagram renders');
  assert.match(host().querySelector('#story-text').innerHTML, /four|Four/);
  host().querySelector('#story-next').click(); // page 2
  assert.equal(done, false);
  host().querySelector('#story-next').click(); // finish
  assert.equal(done, true);
});

test('the sighting beat pages through the Crab King glimpse without drawing a line', () => {
  const story = freshStory();
  story.lines[0] = true; story.lines[1] = true; story.lines[2] = true; // through Ch03
  let done = false;
  showStoryBeat('sighting', { story }, () => { done = true; });
  assert.ok(host().querySelector('#story-hex'), 'hexagram renders');
  assert.match(host().querySelector('#story-text').innerHTML, /pincers/i);
  host().querySelector('#story-next').click(); // page 2 — Mimi's whisper
  assert.match(host().querySelector('#story-text').innerHTML, /waiting/i);
  host().querySelector('#story-next').click();
  assert.equal(done, true);
});

test('the echo beat renders the SHADOW island (moon-silver, inverted) and finishes', () => {
  const story = freshStory();
  story.lines[0] = true; // one gold line drawn -> its echo shows silver
  let done = false;
  showStoryBeat('echo', { story }, () => { done = true; });
  const hex = host().querySelector('#story-hex');
  assert.ok(hex.innerHTML.includes('#b9c9dd'), 'drawn lines render in shadow silver, not gold');
  assert.ok(!hex.innerHTML.includes('#f4c95d'), 'no gold in the echo realm');
  assert.match(host().querySelector('#story-text').innerHTML, /echo/i);
  host().querySelector('#story-next').click();
  host().querySelector('#story-next').click();
  assert.equal(done, true);
});

test('the worktable shows the persistent bloom chip and opens the Altar', () => {
  let altarOpened = false;
  showIsland({
    profile: { bananas: 10 },
    status: [{ id: 'lanterns', state: 'unlocked', emoji: '🏮', playerCost: 30 }],
    bloom: { linesDrawn: 3 },
    onClose: () => {},
    onFund: () => {},
    onAltar: () => { altarOpened = true; },
  });
  assert.match(host().textContent, /3 of 6/, 'bloom chip shows lines drawn');
  const altarBtn = host().querySelector('#island-altar');
  assert.ok(altarBtn, 'altar button renders');
  altarBtn.click();
  assert.equal(altarOpened, true);
});

test('the result screen offers a wonder door after the chest; opening it marks it seen', () => {
  const wonder = { id: 'twin_gem', titleKey: 'wonder.twin_gem.title', bodyKey: 'wonder.twin_gem.body' };
  let openedId = null;
  showResult({ rewards: ['🍌 5'], wonder, onWonderOpen: (id) => { openedId = id; }, onNext: () => {}, onHome: () => {} });
  // the door stays hidden until the chest is opened (never competes with the reward)
  assert.ok(host().querySelector('#result-wonder').classList.contains('hidden'));
  const chest = host().querySelector('#result-chest');
  assert.equal(chest.tagName, 'BUTTON');
  const spot = chest.closest('.chest-spot');
  assert(chest.querySelector('.chest-lid') && !spot.classList.contains('opened'));
  chest.click();
  assert.ok(chest.disabled);
  assert(spot.classList.contains('opened') && spot.querySelectorAll('.chest-sparks i').length);
  assert.equal(host().querySelector('.reward-item').textContent, '🍌 5');
  assert.ok(!host().querySelector('#result-wonder').classList.contains('hidden'), 'door appears after the chest');
  // the card stays hidden until the child chooses to open the door (opt-in)
  assert.ok(host().querySelector('#wonder-card').classList.contains('hidden'));
  host().querySelector('#result-wonder').click();
  assert.ok(!host().querySelector('#wonder-card').classList.contains('hidden'), 'the card reveals on tap');
  assert.match(host().querySelector('#wonder-card').textContent, /mirror twin/i);
  assert.equal(openedId, 'twin_gem', 'opening the door marks the wonder discovered');
});

test('a hat from the chest is shown on the player once the chest is open', () => {
  showResult({ rewards: ['🍌 5', '👑 Crown!'], hat: '<svg id="crowned"></svg>', onNext: () => {}, onHome: () => {} });
  assert.equal(host().querySelector('.won-hat'), null);
  host().querySelector('#result-chest').click();
  assert.ok(host().querySelector('.won-hat #crowned'));
  assert.match(host().querySelector('#reward-row').textContent, /Crown/);
});

test('no wonder means no door on the result screen', () => {
  showResult({ rewards: ['🍌 5'], onNext: () => {}, onHome: () => {} });
  assert.equal(host().querySelector('#result-wonder'), null);
});

test('the Gem Tree renders the secret 64 as an 8×8 hexagram grid that fills with gems', () => {
  const skills = [{ id: 'add_20', nameKey: 'skill.add_20', rating: 700, mastered: false, n: 4 }];
  const worlds = { tide: { pct: 0.2, skills }, garden: { pct: 0, skills: [] }, stump: { pct: 0, skills: [] }, vines: { pct: 0, skills: [] } };
  // 32 of 100 facts lit -> ~ round(64 * .32) = 20 hexagrams lit.
  const lit = [];
  for (let r = 1; r <= 10 && lit.length < 32; r++) for (let c = 1; c <= 10 && lit.length < 32; c++) lit.push(`${r}x${c}`);
  showGems({ report: { worlds, gems: { lit, total: 100 } }, onClose: () => {} });

  assert.equal(host().querySelectorAll('.hx').length, 64, 'the full 64 render');
  assert.equal(host().querySelectorAll('.hx.lit').length, Math.round(64 * 0.32), 'lit hexagrams track the gems');
  assert.match(host().textContent, /secret 64|I Ching|64/i);
  // every glyph is a real six-line hexagram
  assert.equal(host().querySelector('.hx').querySelectorAll('.hx-line').length, 6);
});

test('a number of the table that is tapped shows its sum, and the rows and columns it is made of', () => {
  const info = { pct: 0, skills: [] };
  showGems({ report: { worlds: { tide: info, garden: info, stump: info, vines: info }, gems: { lit: ['7x6', '6x7'], total: 100 } }, onClose: () => {} });
  const cells = () => [...host().querySelectorAll('#gem-grid .gem-cell:not(.head)')], sum = () => host().querySelector('#gem-sum').textContent.replaceAll('\u00a0', ' ');
  for (const [r, c] of [[6, 7], [7, 6], [1, 1], [10, 10]]) {
    cells()[(r - 1) * 10 + c - 1].click();
    assert.equal(sum(), `${r} × ${c} = ${r * c}`);
    assert.equal(cells().filter(el => !el.classList.contains('far')).length, r * c, 'as many bright squares as the answer');
    assert.equal(host().querySelectorAll('.gem-cell.head:not(.far)').length, r + c + 1);
    assert.equal(host().querySelector('.picked').textContent, String(r * c));
  }
  cells()[99].click();
  assert.equal(host().querySelectorAll('.far, .picked').length, 0);
  assert.doesNotMatch(sum(), /=/);
});

test('the Gem Tree grows the Tree of Learning: 10 nodes, 22 paths, lit from mastery + story', () => {
  const skills = [
    { id: 'counting', nameKey: 'skill.add_20', rating: 1100, mastered: true, n: 20 },
    { id: 'number_bonds', nameKey: 'skill.add_20', rating: 1100, mastered: true, n: 20 },
    { id: 'add_20', nameKey: 'skill.add_20', rating: 700, mastered: false, n: 4 },
  ];
  const worlds = { tide: { pct: 0.4, skills }, garden: { pct: 0, skills: [] }, stump: { pct: 0, skills: [] }, vines: { pct: 0, skills: [] } };
  const story = freshStory();
  story.lines[0] = true; // tide line drawn -> Foundation + Steps light up
  showGems({ report: { worlds, gems: { lit: [], total: 100 } }, story, onClose: () => {} });

  const tree = host().querySelector('#learning-tree');
  assert.ok(tree, 'the Tree of Learning renders');
  assert.equal(tree.querySelectorAll('line').length, 22, 'all 22 paths render');
  assert.equal(tree.querySelectorAll('text').length, 10, 'all 10 node labels render');
  // counting + number_bonds mastered -> the Foundation-Whole path is woven gold
  assert.match(tree.innerHTML, /#f4c95d/, 'a gold path renders');
  // add_20 started (n>0) but not mastered -> a growing (green) path renders
  assert.match(tree.innerHTML, /#7ccf7c/, 'a growing path renders');
  assert.match(host().textContent, /Tree of Learning/i);
});

test('the Gem Tree offers the wonder door and opening it marks the card seen', () => {
  const worlds = { tide: { pct: 0, skills: [] }, garden: { pct: 0, skills: [] }, stump: { pct: 0, skills: [] }, vines: { pct: 0, skills: [] } };
  const wonder = { id: 'gem_tree_64', titleKey: 'wonder.gem_tree_64.title', bodyKey: 'wonder.gem_tree_64.body' };
  let openedId = null;
  showGems({
    report: { worlds, gems: { lit: [], total: 100 } },
    story: freshStory(),
    wonder,
    onWonderOpen: (id) => { openedId = id; },
    onClose: () => {},
  });
  // the card stays hidden until the child chooses to open the door (opt-in)
  assert.ok(host().querySelector('#gems-wonder-card').classList.contains('hidden'));
  host().querySelector('#gems-wonder').click();
  assert.ok(!host().querySelector('#gems-wonder-card').classList.contains('hidden'), 'the card reveals on tap');
  assert.match(host().querySelector('#gems-wonder-card').textContent, /DNA/i);
  assert.equal(openedId, 'gem_tree_64', 'opening the door marks the wonder discovered');
});

test('keeping a memory story moves the fact to the player\'s anchors without leaving the tree', () => {
  const worlds = { tide: { pct: 0, skills: [] }, garden: { pct: 0, skills: [] }, stump: { pct: 0, skills: [] }, vines: { pct: 0, skills: [] } };
  const kept = [];
  showGems({
    report: { worlds, gems: { lit: [], total: 100 } },
    memory: { adoptable: [{ factKey: '6x8', wobbly: true }], adopted: [], canWalk: false },
    onAdopt: (factKey) => { kept.push(factKey); return { adoptable: [], adopted: [{ factKey, lociId: 'big_tree' }], canWalk: false }; },
    onClose: () => {},
  });
  const grid = host().querySelector('#gem-grid'), card = () => host().querySelector('#mem-story');
  assert.ok(card().classList.contains('hidden'));
  host().querySelector('[data-adopt="6x8"]').click();
  assert.ok(!card().classList.contains('hidden'));
  assert.ok(card().querySelector('b'), 'bold words in the story are elements');
  assert.doesNotMatch(card().textContent, /<b>/);
  host().querySelector('#mem-story-confirm').click();
  assert.deepEqual(kept, ['6x8']);
  assert.ok(card().classList.contains('hidden'));
  assert.equal(host().querySelector('[data-adopt]'), null);
  assert.equal(host().querySelector('#gem-grid'), grid, 'the tree itself stays, with its scroll position');
  host().querySelector('[data-reread="6x8"]').click();
  assert.ok(!card().classList.contains('hidden'));
  assert.ok(card().querySelector('#mem-story-confirm').classList.contains('hidden'), 'an own anchor is only told again');
});

test('the Altar renders the balance reading and closes', () => {
  const full = freshStory();
  full.lines = [true, true, true, true, true, true]; // Even Grove
  let closed = false;
  showAltar({ story: full, onClose: () => { closed = true; } });
  assert.match(host().querySelector('h2').textContent, /Balance Dial/);
  assert.match(host().textContent, /In balance/); // complete => in balance
  host().querySelector('#scr-back').click();
  assert.equal(closed, true);
});

test('the explorer and the pet wait beside the chest and may dress later', () => {
  let me = '<svg id="plain"></svg>';
  const draw = showResult({ rewards: ['🍌 5'], friends: () => [me, null], onNext() {}, onHome() {} });
  assert.equal(host().querySelectorAll('.chest-spot:not(.opened) .chest-friend').length, 2);
  assert.ok(host().querySelector('.chest-friend #plain'));
  me = '<img id="dressed">';
  draw();
  assert.ok(host().querySelector('.chest-friend #dressed') && !host().querySelector('#plain'));
  host().querySelector('#result-chest').click();
  assert.ok(host().querySelector('.opened .chest-friend #dressed'), 'and they stay when it opens');
});
