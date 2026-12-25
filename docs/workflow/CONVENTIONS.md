# Monkey Grove conventions

This is the common reference for work orders, health reviews and releases.
Follow the operator’s current instructions. Use the files and a repeatable
run to settle what the game does today. Repair stale instructions where you
find them.

## Game boundaries

| Area | Preserve | Check first |
|---|---|---|
| Runtime | One private ESM game built with Vite and Three.js. GitHub Pages serves the installable game at `/monkeygrove/`. Play continues offline after installation. | [Manifest](../../package.json), [build and service worker](../../vite.config.js), [budget checks](../../scripts/check-budget.mjs) |
| Scenes | The game owns the renderer. A scene releases its listeners, timers and resources on exit. Keep shared models alive and optional scenes lazy. | [Scene registry](../../src/scenes/registry.js), [architecture](../../ARCHITECTURE.md) |
| Presentation | Voxel gameplay, legible rounded controls, one active overlay, nearby actions and room for thumbs. Preserve low graphics, reduced motion, large text and contrast. | [Design](../../DESIGN.md), [screens](../../ARCHITECTURE.md#screens), [visual review](../visual-baseline.md) |
| Learning | Keep Dutch and English prompts equivalent. Preserve the child’s own group, parent settings, placement rules and the distinction between assisted and independent work. Check a fresh task before claiming transfer. | [Placement](../../src/curriculum/placement.js), [Mimi’s Check](../05-mimi-check.md), [upper primary](../upper-primary.md) |
| Progress | Browser-local saves belong to one explorer. Recheck the active profile before deferred writes. Keep old saves readable. Credit a completed action once, including after reload. | [State](../../src/state.js), [profile tests](../../tests/parent-curriculum.test.mjs) |
| Teaching tools | JarenJS checks authored content and transitions, formats messages, ranks reviewed hints and draws the screens behind Play locally. Keep a working offline path. The normal build consumes the checked-in outputs. | [Authoring and pinned tools](../../src/grove/README.md), [verifier](../../scripts/grove.mjs) |
| Privacy | Use synthetic profiles and invented examples. Keep child names, birthdays, identifiable homework, recordings and real saves out of tests, screenshots, logs and external services. | [Privacy](../../README.md#privacy), [playtest notes](PLAYTEST.md) |

Keep the game free of new account or service requirements. Consult the
existing owner of a behaviour before adding another copy. Separate
arithmetic and save transitions from presentation where possible. Match
the surrounding JavaScript. Keep the [vendored story engine](../../src/yijing/PROVENANCE.md)
intact. Regenerate authored runtimes through their tools.

## Change gate

From the repository root, run **`npm run check`**. Each stage must exit
successfully. It stops on the first failure. Save the command, runtime,
counts, warnings, skips and failures. Compare to the starting tree.
A focused test is useful while editing. Run the complete gate on the
finished change. Investigate browser and test-environment exceptions
even when the suite exits successfully.

| Stage | What to record |
|---|---|
| `npm test` | Vitest file and test counts, failures and skips. Includes the workflow checks. |
| `npm run lint` | Errors and warnings, with a reason for anything outstanding. The [ESLint configuration](../../eslint.config.js) permits warnings. |
| `npm run build` | Entry gzip in kB, precache entries and KiB, and the budget and lazy-load results. Investigate regressions before proposing a budget change. |
| `npm run test:e2e -- --require-browser` | The actual WebGL journey, transition samples and any page errors. This launches a Vite development server. Test the built PWA separately. |

Without `--require-browser` the standalone browser smoke, memory and
baseline scripts may skip successfully. A skip leaves that check open.
Use [browser setup](../../DEVELOPMENT.md#end-to-end-browser-tests) when needed.
Run `git diff --check` and review new files as well as tracked and staged
changes. A passing command cannot prove an unmeasured learning outcome.

## Additional checks

Choose by the behaviour affected. Record the reason when a named check
cannot run. Use the same build for related offline tests. Run browser
suites sequentially when they share ports or output directories.

| Change | Add to the gate |
|---|---|
| Title flight, its route or its camera | Look at the whole round on a phone and a wide screen, on Low and High. Check the title with less motion and `npm run test:welcome -- --offline`. |
| Story scenes, their moment or the shelf with stories | Run `npm run test:cinema -- --offline`, `npm run test:welcome -- --offline`, `npm run test:story` and `node scripts/cinema-layout.mjs`. Check that a replay pays nothing. Include `cinema` in public replays. |
| Farm, Rin's scales or what the shops get from the fields | Run `npm run test:farm`, `npm run test:shops -- --offline` and `npm run test:villages -- --offline`. |
| Service worker, start file or the notice of a new version | Run `npm run test:update`, also with `-- --webkit` and `-- --from <folder of the live release>`. |
| Memory Grove walks and optional recall | Run `npm run test:recall -- --offline` and `node scripts/recall-layout.mjs`. Include `recall` in public replays. Check the full collection, save retry and return to planting. |
| Hint order, recall, progress, save format or parent reporting | `npm run test:e2e:memory -- --require-browser` and a [save and upgrade check](RELEASE.md#upgrade-rehearsal) for persisted changes |
| Sharing Stump baskets and remainders | `npm run test:share` and `npm run test:share -- --offline`. Include `share` in public phone replays. |
| Ferry, picnic, workshop or village hints | `npm run test:phone -- --offline` and `npm run test:villages -- --offline` as applicable |
| Authored quests, approved hints, ranking or generated teaching assets | The gate runs `npm run grove:verify`. After an intended change, regenerate with the [authoring guide](../../src/grove/README.md) and review the generated files. |
| Interface language or region | Run `npm run test:locales -- --offline`, `node scripts/atlas-layout.mjs` and the relevant activity layouts. Include `locales` in public replays. |
| Language books, practice or reader picker | `npm run test:language -- --offline`, `npm run test:german -- --offline`, `npm run test:russian -- --offline` and `npm run test:romance -- --offline` cover the original eight curricula, profile changes and graph links. Include the matching `language`, `german`, `russian` and `romance` journeys when replaying these routes on a public release. |
| Star Sea, English in England or family transfers | Run `npm run test:voyage -- --offline --all` and include `voyage` in the public replay. Check bookmarks, file round trips and the original graph. |
| The seventh voice, new story links or compositions | `npm run test:chorus -- --offline`, memory and authoring gates, atlas and audio checks, upgrade a returning explorer. Include `chorus score` in public phone replays. |
| Procedural score or instruments | `npm run test:score -- --offline`, the atlas checks and a public `score` replay. Check all climates, silent play and transitions. |
| Chamber chests | Run `npm run test:chamber -- --offline`, the atlas checks, `node scripts/atlas-crossing.mjs --offline --guided` and `node scripts/chamber-layout.mjs`. Verify failed saves, one seed and watering can, garden placement, return and an upgraded full collection. Include `chamber` in public replays. |
| Arrival, audio, garden, styles, challenges or islands | `npm run test:atlas -- --offline`, `node scripts/atlas-crossing.mjs --offline` and `node scripts/atlas-layout.mjs` |
| Mimi's delivery bike and personal budget | Run `npm run test:bike -- --offline` with the atlas checks. Verify the reserve, shortfall, replay, prize retry and harvest. Include `bike` in public replays. |
| Mimi's kites, stall, stamp and shelter | Run `npm run test:kites -- --offline` and `node scripts/credit-layout.mjs` with the atlas checks. Verify separate prizes, first choices, delayed payback, the village budget and family review. Include `kites` in public replays and recheck `fares` for shared changes. |
| Kite printer | Run `npm run test:press -- --offline` with the trailer and kite checks. Verify the school and trailer unlock, the different bases for discount and interest, retry, harvest and family review. Include `press` in public replays. |
| Juice day | Run `npm run test:juice -- --offline` with kite, fare, picnic and crane checks. Verify open access, independent prices, fee reduction in both accounts, retry, harvest and parent review. Include `juice` in public replays. |
| Save for a rainy day | Run `npm run test:rainy -- --offline`, the receipt, locale and atlas checks and `node scripts/credit-layout.mjs`. Verify both budgets, repair shortfall, parent review, save failure, a single prize and a full garden. Include `rainy bill locales` in public replays. |
| Apple baskets | Run `npm run test:baskets -- --offline` with Juice day and kite checks. Check shopping for two and six, unit costs, bread, retry, one garden prize and the parent report. Include `baskets` in public replays. |
| Tuk’s workshop | Run `npm run test:loft -- --offline` with the cottage, printer and kite checks. Compare the total and monthly payments, loan balance, change in equity, collateral, retry and family review. Include `loft` in public replays. |
| Trailer savings and borrowing | Run `npm run test:credit -- --offline` and `node scripts/credit-layout.mjs` with the bike and atlas checks. Compare cash, delayed purchase and both contracts through a slow month. Include `credit` in public replays. |
| Mimi's cottage | Run `npm run test:mortgage -- --offline` and the credit checks. Check the unlock, missed payment, saving, equity and single prize. Include `mortgage` in public replays. |
| Bouwbaai, building plans or bridges | `npm run test:town -- --offline`, `npm run test:life -- --offline`, `node scripts/life-world.mjs` and the atlas checks above. Rehearse a returning explorer with a saved street. Include `town life` in public phone replays. |
| Lichtbaai, hex terrain or custom floors | `npm run test:hex -- --offline`, `node scripts/hex-world.mjs` and the Bouwbaai checks above. Check a saved coast after undo and reload. Include `hex` in public phone replays. |
| Personal tiles, district links or the home garden on the coast | `npm run test:weave -- --offline` and the Lichtbaai checks. Rehearse a saved coast with freight and a ripe crop. Check one harvest across both entrances and include `weave` in public phone replays. |
| Havenmarkt, cargo, trade or shared proceeds | `npm run test:freight -- --offline` and the Lichtbaai checks. Check stored loads across an upgrade and verify spending in the garden. Include `freight` in public phone replays. |
| Mimi's picnic at the harbour | `npm run test:picnic -- --offline` and `node scripts/picnic-layout.mjs` alongside the market checks. Compare the locked quay, price agreement and shared oven. Verify one prize per lesson and include `picnic` in public replays. |
| Boat fares | Run `npm run test:fares -- --offline` with the picnic, crane and market checks. Check the first answers after help, exit, reload and replay. Include `fares` in public replays. |
| Shared harbour crane | `npm run test:quay -- --offline` alongside picnic and freight. Check both family and village balances, the rebate, prize retry and the next pickup with the crane on and off. Include `quay` in public replays. |
| Music Beach, its houses, games or dance floor | `npm run test:houses -- --offline`, `node scripts/houses-layout.mjs`, the atlas checks and `npm run test:score -- --offline`. Include `houses` in public phone replays. |
| The first screens of a new explorer | `npm run test:welcome -- --offline`, `npm run test:maths -- --offline`, `npm run test:locales -- --offline` and `node scripts/atlas-layout.mjs`. Include `welcome` in public phone replays. |
| Removing an explorer | `npm run test:remove -- --offline`. Going back must change nothing and the other explorers keep everything. |
| Help for parents, the last steps or a help desk from outside | `npm run test:help -- --offline` and `npx vitest run tests/help.dom.test.mjs`. Check that nothing is kept or loaded while the switch is off, and that no request leaves the game. |
| The island clock, the place of an island or the clock graph | `npm run test:clock -- --offline`, `node scripts/clock-layout.mjs`, `node scripts/life-world.mjs`, `node scripts/hex-world.mjs`, the atlas and authoring checks. Include `clock` in public phone replays. |
| Operatie Plons, its grade gate or class album | `npm run test:splash -- --offline` and the map checks above. Include `splash` in the public phone replays. |
| Wardrobe, shop cosmetics or favourite outfits | `npm run test:dress -- --offline` plus the map checks above. Try owned, affordable and unaffordable combinations. |
| Touch movement or camera | `npm run test:joystick -- --offline`, including turns while holding the stick |
| Regional arithmetic, placement or new generators | Run `npm run test:maths -- --offline`, rehearse an upgrade and include `maths` in public replays. Compare the selected school with the [regional reference](../regional-maths.md). |
| Group placement, word problems or Moon Bay | `node scripts/upper-check-phone.mjs --offline`, `npm run test:expeditions -- --offline`, `node scripts/expeditions-layout.mjs` or `npm run test:moon -- --offline` for the affected routes |
| Page language or winter number pairs | `npm run test:mittens -- --offline` checks the language switch, number choices and spoken prompts. Include `mittens` in the public phone replays. |
| Seasons, dates, weather or daily rewards | `npm run test:seasons -- --offline`, `npm run test:daily -- --offline` and `npm run test:weather -- --offline` as applicable |
| Shops, baking or pizza | `npm run test:shops -- --offline` and `npm run test:pizza -- --offline` as applicable |
| Visuals, controls or wording | [Touch and readability checks](PLAYTEST.md#device-and-layout) in the affected locales and the relevant layout audit |
| Distribution, offline caching or a portable copy | [Release preparation](RELEASE.md) and the affected offline or file replay |

## Local and shared files

| Item | Location | Lifetime |
|---|---|---|
| Open question | [Roadmap](../ROADMAP.md) | Shared until answered or withdrawn |
| Campaign router | `TODO_<PROGRAM>.md` | Local decisions, dependencies and status |
| Work order | `TODO_<PROGRAM>_NN.md` | Local instructions for one outcome |
| Session record | `TODO_<PROGRAM>_NN_RECORD.md` | Local evidence, decisions, limitations and handoff |
| Runs and captures | `tmp/`, `plans/` or the harness’s ignored output directory | Local evidence with synthetic data |
| Game and process guides | Repository documentation and this folder | Shared, usable from the source checkout |

[Ignore rules](../../.gitignore) already cover campaign files and evidence.
Never force-add them. Use the filename convention in templates, and keep
specific campaign IDs, decisions and scratch links out of shared prose,
code and commit messages. Put durable decisions beside their implementation.
Keep unresolved intent on the roadmap before retiring scratch. Record the
source of a number, including costs and negative results. Date historical
examples. Update instructions when controls or routes move.

## Decisions and delivery

- Start from `git status --short` and `git rev-parse HEAD`. Identify existing edits
  and their ownership. Preserve them and isolate your work. Do not silently
  stash, reset, stage unrelated paths or assume a clean clone matches a
  modified checkout.
- Honour fixed router decisions. If a premise fails, record the conflict
  and evidence, continue independent work and use existing instructions
  to resolve it. Ask the operator only for a material unresolved choice.
- Leave work on the current checkout for review by default. When a source
  commit is requested, inspect the scoped diff and index, stage only reviewed
  paths or hunks, check the staged diff and record the commit. Push or tag
  only within the authorized scope.
- A Pages release includes the tested static game and one annotated
  `v<package version>` tag on its verified deployment commit. Follow
  [publishing](PUBLISHING.md) to check the remote tag before reporting
  completion. Source publication, outreach to families and transferring
  data are separate actions. Honour any narrower request.

```json
{
  "$workflow": "check",
  "stages": [
    { "id": "test", "run": "npm test", "pass": "exit 0" },
    { "id": "lint", "needs": ["test"], "run": "npm run lint", "pass": "exit 0" },
    { "id": "authoring", "needs": ["lint"], "run": "npm run grove:verify", "pass": "exit 0" },
    { "id": "build", "needs": ["authoring"], "run": "npm run build", "pass": "exit 0" },
    { "id": "browser", "needs": ["build"], "run": "npm run test:e2e -- --require-browser", "pass": "exit 0 with Chrome" }
  ]
}
```
