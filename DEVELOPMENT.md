# Developing Monkey Grove

[Player guide](README.md) · [Contributor workflow](docs/workflow/README.md) · [Architecture](ARCHITECTURE.md) · [Design](DESIGN.md)

Monkey Grove is a browser game built with [Three.js](https://threejs.org/) and [Vite](https://vite.dev/).
Use Node.js 24, npm and a local installation of Chrome or Chromium. Run the commands below from the repository root.

[Local setup](#run-locally) · [Commands](#scripts) · [Browser tests](#end-to-end-browser-tests) · [Game systems](#game-systems) · [Project map](#project-map) · [Offline tests](#testing-the-islands-and-optional-challenges) · [Publishing](#deploy-to-github-pages)

## Run Locally

In a fresh checkout, install the locked dependencies and start Vite.

```sh
npm ci
npm run dev
```

Vite opens [the local game](http://localhost:5173/monkeygrove/) in a browser.
Use the address printed by Vite if the default port is busy. Opening `index.html`
directly skips the module server. After installation, local play can run offline.

Start with the [contributor workflow](docs/workflow/README.md) for a
[work order](docs/workflow/templates/work-order.md), a
[playtest](docs/workflow/PLAYTEST.md) or a release. The
[roadmap](docs/ROADMAP.md) lists open questions. To resume an assigned
order, use [Bootstrap](docs/workflow/BOOTSTRAP.md).

Run `npm run check` before handing off changes. See the [additional checks](docs/workflow/CONVENTIONS.md#additional-checks)
for the areas you changed. Keep real profiles and personal information out of
screenshots, examples and test fixtures.

## Scripts

```bash
npm run dev         # Vite dev server with hot reload
npm run workflow:check # Validate workflow links, commands and stages
npm run check       # Vitest, lint, build and a required WebGL browser run
npm test            # Vitest suites (simulated DOM — no browser needed)
npm run test:maths -- --offline  # School choice, placement, progress and reload after a build
npm run test:watch  # Vitest in watch mode
npm run test:e2e    # Headless-browser smoke test: boot -> profile -> hub -> kitchen
npm run test:e2e:memory # Headless-browser Memory Grove test with screenshots
npm run lint        # ESLint (flat config): size + correctness guardrails
npm run build       # Production build into dist/
npm run preview     # Serve the production build locally
npm run gen:icons   # Regenerate the PWA app icons into public/
npm run deploy      # Build, publish, verify and tag the Pages game
npm run debug       # Vite under the Node inspector (--inspect-brk)
```

See [End-To-End (Browser) Tests](#end-to-end-browser-tests) for `test:e2e`,
including how to run it on Fedora-family distributions.

## End-To-End (Browser) Tests

The unit tests use Vitest and a simulated DOM. The [smoke test](scripts/e2e.mjs)
opens the game in Chrome to test WebGL, screen changes and resource cleanup.

```sh
npm run test:e2e -- --require-browser
npm run test:e2e:memory -- --require-browser
```

The smoke test starts a temporary Vite server and drives the game through Playwright.
It visits the hub, bakery, pizzeria and music stage, checks for page errors and
monitors geometry counts during repeated transitions. The memory test saves
screenshots in `scripts/screens-memory/`. Both run headlessly with SwiftShader.

[Browser detection](scripts/test-browser.mjs) looks for an executable in this order.

1. `$MG_CHROME` — set this to any Chrome/Chromium binary to override the search
2. `/usr/bin/google-chrome`
3. `/usr/bin/chromium`
4. `/usr/bin/chromium-browser`

Without `--require-browser`, a missing browser can cause a standalone test to
skip with exit code zero. The change gate requires Chrome. Use the same flag
in a baseline run to catch missing browser installations.

### Fedora / RHEL-family hosts (incl. Nobara)

Install the distribution's Chromium package to use the system browser and its
native libraries.

```bash
sudo dnf install chromium     # provides /usr/bin/chromium, auto-detected below
npm run test:e2e
```

Google Chrome also works at `/usr/bin/google-chrome`. Set `MG_CHROME` for
a browser in a different location.

```bash
MG_CHROME=/path/to/chrome npm run test:e2e
```

#### Ubuntu container fallback with Distrobox

For a separate Ubuntu environment with Playwright's own browser, use
[Distrobox](https://github.com/89luca89/distrobox). The container shares the
checkout in your home directory. Install Node.js 24 and npm inside the container
before installing the project dependencies.

```bash
# On the host
sudo dnf install distrobox
distrobox create --name mg-e2e --image ubuntu:24.04 \
    --additional-packages "git curl ca-certificates"
distrobox enter mg-e2e

# Inside the container, after installing Node.js and npm
cd ~/path/to/monkeygrove
node -v
npm ci
npx playwright install-deps chromium
npx playwright install chromium
export MG_CHROME="$(node -e "console.log(require('playwright').chromium.executablePath())")"
npm run test:e2e -- --require-browser
```

## Game systems

### Practice and placement

The [maths engine](src/mathengine.js) tracks 39 skills with separate Elo-style
ratings. Its target for frontier practice is about 65% expected success.
A wrong answer can identify a misconception and bring back a visual model.
Echo Doors revisit skills when recent evidence fades. The [placement rules](src/curriculum/placement.js)
use a higher success target for confirmation and review.

The [school registry](src/curriculum/index.js) provides nine programmes on the
same eight-stage scale. See the [programme comparison](docs/regional-maths.md)
and [operand rules](src/math/school.js). A new explorer starts with a local
nickname, a duckling and a suggested programme based on the interface language.
Age and school year are optional. Later language changes leave the programme
alone. Skill evidence is shared across programmes. Each programme keeps its own
placement and unfinished check.

[Mimi’s Check](docs/05-mimi-check.md) uses up to 16 scored questions on the
[64-step ladder](docs/04-64-step-ladder.md). A clear run from the final stage
takes 13 scored answers plus two unscored items. The first two stages rely on
play. The check can look up to two stages ahead. Until a check, the reported
school year or age estimate guides practice. A measurement can move the practice
level below that starting point without restricting story access. Parents can
override a stage, choose strict practice or request another check. When a
birthday is supplied the automatic age estimate can advance over time.

The [parent dashboard](src/screens/parents.js) shows placement, recent accuracy,
independent and assisted work, activity summaries and coverage by objective.
Use the [regional phone test](scripts/maths-phone.mjs) to replay an American
placement check with French controls and a round trip through another programme.
The [reading courses](src/language/curricula.js) keep separate results and
bookmarks. The [English course for England](docs/england.md) has its own Year 3–6
library. An old New Zealand bookmark remains available through the New Zealand flag.

### Star Sea

The [map entry](src/voyage/voyage.js) loads the selected writing and story
content and the player's course. The [JarenJS graph](scripts/voyage.dag.json)
combines eight prior visits and eight memories from the original graph.
The [authoring check](scripts/grove-voyage.mjs) compares the packed lookup
against all 65,536 inputs. Run `npm run grove:verify` with the pinned tools.
The [phone journey](scripts/voyage-phone.mjs) runs with
`npm run test:voyage -- --offline --all`. Use `--file` for the standalone copy.
Run `node scripts/voyage-locales.mjs --offline` to open the stories, practice
and observation tools after switching to each of the nine locales.

### The island clock

The [clock graph](scripts/clock.dag.json) links twelve stories to the twelve hours,
the hours to four quarters and the quarters to the wheels below. The
[authoring check](scripts/grove-clock.mjs) compiles it with JarenJS, compares the
packed table against all 4,096 combinations and writes
[one small module](src/grove/vendor/clock.js). To give an hour another story, change
the graph and [the reader](src/clock/state.js) together, then run `node scripts/grove.mjs --write`.

The [daily counts](src/history.js) keep up to 190 practice days per subject
and course. Earlier records start with the remaining adaptive log. The
[transfer reader](src/voyage/transfer.js) rebuilds a restricted learning
record from a local file, with a new identifier and island alias. Import
appends one profile, rolls back a failed write and keeps the current explorer.
Settings, dates of birth, names, shop stock, pending checks, device
preferences and free writing are outside the format.

### Rendering and offline play

The Three.js renderer uses a shared clock for waves, shoreline foam and glints.
Chamber layouts and daylight vary with the seed. [Graphics settings](src/gfx.js)
choose a quality tier for the device and allow a manual override.
The installable app precaches the built game through a service worker. Vite
bundles Three.js. The [content packer](scripts/pack-content.mjs) stores the
shader strings and each Star Sea language in hashed gzip data assets. The
build counts the shader download on first load and all packs offline.

### Local data and privacy

Automatic saves stay in the browser. The parent can explicitly download a learning file. The app stores profiles, settings, progress,
cosmetics, streaks and maths history in `localStorage` under `monkeygrove.save`. Chamber submissions
can include the attempted pattern. Each explorer keeps one latest sharing
summary, including whether Help was opened. Keeping a lantern design saves
only the puzzle version, row count, lights per row and colour choice. A
friend’s turn stays in memory. Village progress keeps nine completion
counters, a flight counter, three garden designs, the difficulty and last
cove choice. After a complete letter, Mimi remembers which steps showed
hints and 36 small numbers that help order future hints for that explorer.
The parent screen shows the last letter summary. Under the detailed settings,
**Reset hint preferences** clears both the summary and these numbers without
removing stamps. The village hints store no verbatim letter responses, recordings or voice choices.
The ferry, workshop and villages have no free-text chat, external inference service or analytics. Deleting a profile removes
its sharing summary, activity record, design and village progress with it. If storage is unavailable, progress can be
lost on reload.

## Maintaining the player guides

[README.md](README.md) is the general English guide. Each entry in
[the language picker](src/locales.js) also has a `README.<locale>.md` at
the repository root. Keep the language links at the top, the play link
visible, and the link to this English guide at the end. Use the same
menu labels players see in each language.

Capture example screens with a fresh browser profile. The ferry example
uses four coconuts on the left and two on the right. The lantern example
uses three rows of four. Keep images in [docs/images](docs/images) so they
stay outside the installed game. Give each image a descriptive alternative
in its guide’s language. Run `npm run workflow:check` after updating links.

## Project Map

```text
index.html          single-page shell: WebGL canvas plus DOM overlay
style.css           full UI, HUD, screens, responsive layout
vite.config.js      Vite, Vitest, PWA, and GitHub Pages base path
eslint.config.js    ESLint flat config: size + correctness guardrails

src/
  main.js           slim game shell: boot, loop tick, scene switching, shared state
  openings.js       activities, map buttons, helpers and duels added by another build
  scenes/           scene registry + contract (one entry per activity, lazy chunks)
                    and the shared scene mounting helper
  appflow.js        title/player-picker/parents/settings screen flows
  checkupflow.js    Mimi's Check session flow (screens + probe machine)
  input.js          keyboard/touch/camera gestures -> semantic intents
  hub.js            island hub build, NPC talk, gate growth, hub menus
  chamberflow.js    one math chamber: pick problem, build, present, score, complete
  rewards.js        banana/egg/combo/chest payouts + emoji-fly juice
  avatar.js         player + pet follower mesh lifecycle
  world.js          Three.js renderer, orthographic camera, picking, zoom/pan,
                    daylight moods
  chamber/          ASCII diorama layouts + seeded variation (coastline carving,
                    landmarks, islets), hub island, portals, build plots
  gfx.js            quality tiers: device tier + Graphics setting -> GFX flags
  water.js          stylized shader water (shore-distance field, foam, waves);
                    waterfx.js adds lazy ripple/fish/bubble moments
  player.js         grid-hop movement, tap-to-walk, carrying, pet follower
  entities.js       stones, pots, crabs, portals, particles, props, labels
  ambient.js        living-island critters (butterflies, birds)
  voxel.js          ASCII voxel data to cached Three.js geometry
  mesh/             one file per character & pet voxel model
  models.js         props, cosmetics, ambient critters; re-exports mesh/
  anim.js           tweening and easing
  audio.js          procedural WebAudio music and SFX
  music/            regional scores and the beach band, loaded on demand
  config.js         central balance / palette / timing / quality knobs

  mathengine.js     pure adaptive math engine, mastery report, rating decay
  curriculum/       school programmes, age and year placement, Mimi's Check,
                    64-step ladder, coverage, eligibility
  math/             problem selection, generators, grading and ratings
  language/         reading courses, stories, answers and feedback
  atlas/            map, island navigation, gardens, Music Beach and school selector
  houses/           the seven houses of Music Beach: rooms, games and the dance floor of the club
  clock/            the island clock: lit hours, star wheels and the thirteenth hour
  business/         bakery/pizzeria sim: data, pure engine, controller, scene
  cutscene/         lazy 3D story cutscenes: director, dialog bar, scene scripts,
                    diorama place (DOM story cards remain the fallback)
  memory/           Memory Grove (docs/06): anchor-image catalog, pure engine
                    (gating, adoption, walks, codes, hint A/B, recall probe),
                    plus the hub walk + probe controllers
  verbs/            fetch, array, number-line, and share interactions
  island.js         restoration blueprints, gating, funding, daily perks
  mimi.js           Mimi's advice ladder
  state.js          save/load/migrate, profiles, settings, streaks, economy
  i18n.js, i18n/    messages, activity translations and regional spelling
  langFlags.js      one accessible language and region dialog with drawn flags
  a11y.js           comfort/accessibility: reduced motion, dyslexia font, contrast
  devtools.js       DEV-only debug hooks, gated out of production builds
  hud.js            equation banner, chips, speech bubble, toasts, panels
  screens.js, screens/  full-screen overlays, one module per family (title, warm-up,
                    settings, shop/pets, gem tree, business, parents, results)
  duel.js           hot-seat duel mode and challenge codes
  rng.js            seeded PRNG

tests/              Vitest suites for math, curriculum, state, UI wiring, chambers,
                    island, Mimi, models, portals. setup.mjs keeps a failed comparison
                    of page elements from printing, and filling memory with, the whole page
scripts/            e2e smoke test, PWA icon generation, playtest driver
docs/               research notes and retro-game inspiration
DESIGN.md           canonical game design document
ARCHITECTURE.md     technical architecture notes
```

## Testing the islands and optional challenges

After `npm run build`, run `npm run test:atlas -- --offline` and
`node scripts/atlas-crossing.mjs --offline`. The first test blocks the
initial audio start and samples the music signal after recovery. It also
checks onboarding, changing group, clothing, money, gifts, all six challenges,
saving and leaving an unfinished chamber. The second uses the map drawing,
crosses a bridge, finishes a chamber, plants and reloads. Use `--pages`
in place of `--offline` to verify the installed public build.
`node scripts/atlas-layout.mjs` checks target sizes and horizontal overflow
across all nine locale settings with regular and enlarged text.

Run `npm run test:maths -- --offline` for the programme picker, placement,
parent controls, progress preservation and reload. The same test supports
`--file` and `--pages`.

Run `npm run test:splash -- --offline` for the group restriction, the
eight paired-raft puzzles, help, first-clear rewards, the album, class
photo and encore. Include `splash` in the published phone checks.

## Testing the ferry, workshop and villages

Run `npm test`, `npm run build`, `npm run test:phone` and
`npm run test:phone -- --offline`. The last two use Chrome with a temporary
profile. The offline run reloads the built PWA after disabling networking.
For a local playtest without a server, `node scripts/pilot-copy.mjs` writes
`tmp/Monkey-Grove.html`. Open that copy in a browser with WebGL enabled.
It has its own local progress. File previews and storage support vary between
devices. `npm run test:phone -- --file` checks the standalone copy in Chrome.

Run `npm run test:share` for the 7 ÷ 3 example, larger remainders and
exact division. Run `npm run test:share -- --offline` to reach the Sharing
Stump from the map and check hints, undo and rewards in the installed game.

Run `npm run test:town -- --offline` for the editor and
`npm run test:life -- --offline` for a walk from a fresh save, all three
orders, the watering can, village projects, district travel and reload.
`node scripts/life-world.mjs` checks the bridge in both directions, physical
building taps, visiting friends, shelter, night shifts and both languages.

Run `npm run test:hex -- --offline` for edge matching, design selection,
the rescue, a swim, a reload and undo. `node scripts/hex-world.mjs` checks
the actual crossing, taps on the floor and lighthouse, both languages and
larger text. The installed journey also accepts `--file` and `--pages`.

Run `npm run test:weave -- --offline` to buy, repaint and move a building,
place a whole district, visit the garden on foot and sell one harvest
after reloading. Use `--pages` for the installed public version.

Run `npm run test:houses -- --offline` to play every game on Music Beach by touch,
including the five of the Crab Club, keep a beat in the studio and reload. `node scripts/houses-layout.mjs`
walks to every door and measures each screen in all languages, with larger
text and on five screen sizes.

Run `npm run test:welcome -- --offline` to start as a new explorer: a name, two questions,
the dressing room with an empty purse, a closed tab and the first steps on the island. Other journeys
pass these screens inside the shared `tap` of `scripts/phone.mjs`.

Run `npm run test:clock -- --offline` to read the time, light the hours, turn the star
wheels and walk to the island of the thirteenth hour. `node scripts/clock-layout.mjs`
walks to every hour and measures the map and each clock screen in all languages, with
larger text and on five screen sizes.

Run `npm run test:freight -- --offline` to build both routes from scratch,
reload a packed cart, trade with all three neighbours and use the proceeds
and watering can in the garden. It also accepts `--file` and `--pages`.
The coast world check measures vehicle movement on both paths.

Run `npm run test:villages -- --layout` for the nine-locale layout audit.
After the build and pilot copy, `npm run test:villages -- --offline`
and `npm run test:villages -- --file` exercise both offline routes.
After publishing, `npm run test:villages -- --pages` checks that the public
site has the local build’s entry script, then goes offline before the first
move. These checks use a disposable profile with touch emulation and software WebGL.

Run `npm run test:mittens -- --offline` to play the winter number pairs in Dutch
and English and check the page language and the words sent to a simulated local voice.

Run `npm run test:daily -- --offline` to play all four seasonal stories,
cross the 05:00 boundary with a puzzle open and verify a single star per
day after reloading. Use `--pages` for the installed release.

Use `npm run test:joystick` to measure the monkey’s landings during
portrait and landscape touch play, including camera turns with a thumb
held down. Use `-- --offline` for the cached build or `-- --pages`
for the published game. Both record screenshots of the bakery floor
before and after each push in `tmp/steering-*/`.

Use `npm run test:weather -- --offline` to check every sky, quiet
play, persistence and a change of weather while visiting the mill.
Use `npm run test:shops -- --offline` to shop at all three levels and
complete a bakery shift with a reload before serving.
Use `npm run test:pizza -- --offline` to enter Olli’s shop from the
street, correct a cut, fill four orders and restock the next day.
Run `npm run test:pizza -- --pages` to repeat this on the published
build with a fresh browser profile. The weather and shop checks also
accept `--pages`.

Use `npm run test:expeditions -- --offline` for the seven adventures,
an assisted retry, all three groups, two return trips and a parent report.
Use `--pages` for the live release. Run `node scripts/upper-check-phone.mjs --offline`
to complete Mimi’s Check for a new explorer in the final Dutch primary year without a birthday.
Run `node scripts/expeditions-layout.mjs` to audit layouts in all nine locales.

Use `npm run test:language -- --offline` to play all three books in the Dutch, NZ and US curricula, carry
choices through the concert, solve the Dutch and English source comparisons,
reload a bookmark and check the family report, language switching and accessibility settings.
Run `npm run test:locales -- --offline` to check the language dialog, profiles,
library, map and family view, including screen reader labels and reloads.
Use `npm run test:german -- --offline` to play the German books, follow their
secret paths and check the journal, source cases and language switches.
Use `npm run test:russian -- --offline` to play the Russian versions, enter
Cyrillic characters and verify the journal, bookmarks, reports and profile switch.
Use `npm run test:romance -- --offline` to play the Spanish, Portuguese and French books,
check accents and replay their interlinked endings. All four reading tests also support `--file` and `--pages`.
`npm run test:chorus -- --offline` checks the original music path.

Use `npm run test:moon -- --offline` for three chapters, level changes,
reloading and the parent report. `npm run test:seasons -- --offline`
visits all 16 combinations, restores the clock and checks automatic
transitions using a disposable browser clock. Both also accept
`--pages` for the installed release and `--file` for the pilot copy.

See [quest authoring and provenance](src/grove/README.md) for the JarenJS
tables. `npm run check` verifies them.

## Deploy To GitHub Pages

For an approved update, [test the offline build](docs/workflow/RELEASE.md)
and [publish the verified files](docs/workflow/PUBLISHING.md). Use
`npm run deploy:verified` to publish the exact directory that passed
the phone tests. The `npm run deploy` shortcut builds first. Both
verify the live game, run a phone replay and push an annotated
`v<version>` tag on the deployed `gh-pages` commit. The tag matches
the introduction screen. Source commits are handled separately.

This repository uses `/monkeygrove/` in `vite.config.js`. For first-time
setup on GitHub, select the following options.

```text
Settings -> Pages -> Source: Deploy from a branch
Branch: gh-pages
Folder: / (root)
```

[Open the published game](https://jklarenbeek.github.io/monkeygrove/).

If you fork the project under a different repository name, update `base` in
`vite.config.js` before deploying.

## Credits and licensing

Johannes Klarenbeek created Monkey Grove. The project draws on island games,
1980s Konami puzzle adventures and research on visual arithmetic practice.

Monkey Grove is available under the [GNU GPL version 2](LICENSE).
For a separate commercial licence, contact the author,
[Johannes Klarenbeek](mailto:jklarenbeek@gmail.com). The bundled Three.js
library uses the MIT licence. The author's [Yijing engine](src/yijing/PROVENANCE.md)
is included under the game's GPL-2.0 terms.
