# Monkey Grove 🍌 — Design Document (canonical)

A cozy, cute, Animal-Crossing-hearted voxel island game that secretly delivers
research-grade arithmetic practice to children who struggle with math. It began
for an 11-year-old who loves ACNH, Roblox and Minecraft, and now starts from the
Dutch primary-school arithmetic path (`NL_PO`) while keeping the child-facing
experience playful.

## Story & tone
The Crab King pinched all the island's numbers, and without them the monkeys
forgot how to plant, share and bake — the grove faded to gray. You are the new
caretaker. Chamber by chamber you bring the numbers home, and the island blooms
back to color. Crabs are mischievous thieves, never lethal; Mimi the monkey
guide never says "wrong" — she shows. Time only ever gives (daily gift, streak),
never takes. **No hearts. No Game Over. No school words for the child** (no
academy / lesson / test / score-penalty vocabulary in play). Parent-facing
screens may show curriculum, stage, and objective labels. Child UI vocabulary:
worlds, quests, eggs, coins, gems, pets.

## Form
Use one warm palette throughout. The playable world is a voxel diorama.
The isometric view is for walking. At the shore an orthographic close-up
brings faces and food within reach. Use the same palms, baskets, coconuts
and lighthouse in both views.

Frame the island in lagoon blue, teal, honey and warm cream. Keep purple
out of overlays, controls and ambient light. Reserve it for a specific
character, item or landscape feature when it helps a child recognise it,
such as the grape island, or when they choose it, such as lilac dye.

Keep the interface soft. The smiling monkey and banana frame the title.
Use familiar faces, cream buttons with rounded edges, and readable type for
numbers and words. Aim for 48 px targets. Three.js renders the world. The
DOM handles the controls in Dutch and English.

## Structure
- **Walkable hub island** with 4 regions = worlds, each initially gray/sleepy:
  - 🌊 **Tide Pools** — addition & subtraction (incl. missing addend)
  - 🌱 **Banana Garden** — multiplication (arrays!)
  - 🥥 **Sharing Stump** — division (fair sharing, remainders)
  - 🍇 **Vine Heights** — fractions (magnitude first, then equivalence)
- Each region portal leads to a **chamber run**: 3 problems per chamber,
  hand-authored diorama layouts (ASCII templates) with seeded variation so no
  two boards read alike: mirror flips, knolls and shade sprinkles, **carved
  coastlines** (a few shore tiles handed back to the sea — every carve is
  reverted unless all task cells provably stay reachable), a **per-world
  landmark** (Tide Pools lighthouse, Garden mushroom ring, Stump grand palm,
  Vines flowering arch), distant palm islets on the horizon, and a seeded
  **hour-of-the-day** light mood (the hub is always noon). All drawn from the
  chamber rng, so duel boards stay identical.
- Regions bloom (gray → color, props appear) as skill mastery rises — and so
  do their gates (see Hub island → Living gates).

## The first trip

On first Play, Dot needs a fair load. A child can try either basket, watch
the deck lean and repair a full load by tapping the smaller group. The harbour
light persists. Only a fair, complete load can light it. One uneven load is
an experiment. This scene does not change ratings, unlock the bakery or spend
currency. A spare-item trip needs an explicit choice to leave one ashore.

At the picnic three plates replace the two baskets. Let the child try
first. **Show me** marks a plate to try, follows the child's choices and
steps back when the plates are level again. **My turn** hides the arrow
sooner. Never move a roll on the child's behalf. A second picnic changes
the quantity and starts without the arrow.

The optional lantern festival takes equal groups in the other direction.
What can twelve look like? Each plus on the right adds one light to every
row. The left changes the number of rows. The objects stay countable even
when the child hangs too many. On a turn the coloured lights travel together
and the total stays still. Reduced motion shows the new pattern immediately.
One star marks each arrangement in this visit. A saved design reopens
with one star. Early years see a count out of twelve in place of a product.
The illuminated harbour is decoration. The separate festival in the Crab
King story still follows its original unlock rules.

During island tasks, the helper, model and instructions take turns. Next
advances one page, Try returns to the board. The visual help has no reading
deadline. Tap the two corners of a garden to preview a bed, then plant.
The original walking controls remain available by keyboard.

## The southern villages

The ferry opens a shortcut to three places on the walkable southern shore.
Tuk finds a drawing, Pip finds a scrap of a request and Olli follows a light.
Their three short chapters work in any village order. Each distinct activity
lights a cottage. Nine clues open Kora’s cove. Children can give everyone
fruit, make and echo a tune, or fly a kite. The cove stays open for return visits.

Keep quick movement, quiet care, decoration and puzzles equally available to
each child. Air mail waits for a decision before the plane banks. The garden
needs no currency or real-world wait. Each plot and roof colour reappears
on the island. No interest survey, new profile question or fixed play path.

Letters ask what needs finding before offering operations. A child can
highlight one sentence, hear it when a local voice is available and use
a bar model. A correct answer goes back into the story. Treat a poor reading
of the question and a calculation slip as different chances to help.
[Teaching notes and examples](docs/verhaalsommen.md)

## Explorer placement & curriculum spine
- First play creates a local explorer with no inferred age or school group.
  The parent view has a brief summary and a separate progress and settings
  section with the optional birthday, curriculum and grade controls.
- **Mimi’s Check** (docs/05-mimi-check.md) is available from the hub.
  Children can answer a school group question and skip the optional
  birthday. With no prior information or draft, answering “I don’t know”
  and skipping the birthday returns to play. Eligible children can take
  the adaptive placement check. Existing drafts and prior results survive.
- The measured frontier drives the practice window. It may sit *below* the
  age/groep floor — that is the point for the children who need extra attention
  — while story access never shrinks; upward it is capped at groep + 2. Groep
  1-2 is never probed (observation through play instead, per Dutch practice).
- The check is child-invocable forever after: Mimi offers it on a new school
  year, after long breaks, on sustained cruising/grinding, or a parent request,
  and the child can simply ask her. A fresh check earns a warm deflection
  instead of a redo. Completing a check is rewarded identically whatever the
  outcome — the result is a story beat, never a score.
- Children age quickly, so birthday-based profiles re-check the automatic floor
  on later sessions. When the child reaches a higher age band, the automatic
  lower bound may promote upward — and Mimi offers a fresh check for the new band.
- Parent-selected stage/group is the explicit override. If a parent chooses a
  different group, that confirmed stage becomes the lower bound for play.
  Parent overrides are not silently raised by birthdays; the suggested stage can
  keep moving, but the confirmed group remains the floor until the parent changes
  it.
- Targeting is soft by default: playable objectives from the lower bound upward
  into the next stage feed the adaptive engine as eligible game skills. Strict
  targeting keeps play close to the confirmed stage. If no eligible skills exist,
  the engine falls back to normal play.
- `NL_PO` is the only real curriculum mapping for now. English-speaking children
  in the Netherlands can use the English UI over the Dutch curriculum, but the
  design must not pretend to support other countries until their mappings exist.
  The pack registry, profile state, and parent UI are prepared for completely
  different country curricula once those mappings are defined.
- Internal IDs remain English (`grade_5`, `operations`,
  `nl_po.grade5.tables_3_4_6`). Dutch and English labels live in `i18n.js`.

## Core loop (60–120 s per chamber)
1. Enter chamber → equation banner slides in (e.g. `7 × ? = 42`).
2. Crabs never enter the answer zones; bumping a crab only scatters a few
   bananas (instant continue, comic "yoink").
3. Solve with the chamber's **verb**:
   - **Fetch** (base verb, all worlds): 4 number stones on pedestals / under
     smashable pots, values are misconception-tagged distractors. Compute
     first, then carry the chosen stone to the golden altar.
   - **Array** (Garden signature): walk onto the soil patch and grow a glowing
     r×c bed (arrows/drag extend it), watch sprouts pop. Distributive splits
     for big beds. Constructed response — guessing is impossible.
   - **Number line** (Vines signature): a long vine bridge 0…1 (later 0…2);
     stand where 3/4 lives and ring the gong. Tolerance scales with rating.
     Overshoot = comic splash + tick-mark scaffold appears. Magnitude sense!
   - **Share** (Stump signature): deal coconuts into baskets round-robin;
     leftovers become **remainder berries** → they feed the egg meter (the
     scariest part of division becomes the most coveted reward).
4. Correct → hit-pause, confetti, banana fountain, combo ding (rising pitch),
   pet flip. Wrong → soft friendly "boop", **the visual model materializes**
   (floor tiles light up as the array; tick marks fade in; baskets animate)
   and the world's helper friend (Pip, Olli…) explains in one short line,
   targeting the tagged misconception. Retry free, always.
5. 3 solves → the board itself **blooms** — flowers and sprouts pop across the
   floor with a shoreline ripple, so "Chamber complete!" is a place transformed,
   not just a toast — then the treasure chest: bananas + egg progress +
   sometimes a hat/gem. Occasionally an **Echo Door** shimmers afterwards: a
   2-problem bonus room that secretly reviews her weakest stale skill (spaced
   retrieval as loot).

## Math engine (src/mathengine.js — pure logic)
- **Skill ladder** (prereq chains):
  - tide: add_20 → sub_20 → missing_addend → add_100 (carry knob) → sub_100
  - garden: tables_a (2,5,10) → tables_b (3,4,6) → tables_c (7,8,9) →
    tables_mix (1–10) → mult_2digit (1×2-digit, partial products)
  - stump: div_facts (÷ by table set) → share (constructed) → div_remainder →
    missing_factor (`? × 6 = 42`)
  - vines: frac_magnitude (denoms widen 2,4 → 3,6,8 → 5,10,12) → frac_compare
    → frac_equiv → frac_of_n (3/4 of 24)
- **Elo-lite per skill**: rating starts 600; expected = 1/(1+10^((Di−Rp)/400));
  K=32 first 20 attempts then 16; hint-assisted correct counts 0.7. Problem
  params chosen so expected success ≈ 0.65.
- **Misconception distractors** (tagged, drive the explain line):
  addsub_confuse (7×6→13), off_by_table ((7±1)×6), no_carry (47+25→62),
  reversed (62→26), whole_number_bias (1/8 > 1/3 "because 8>3"),
  add_tops_bottoms (1/2+1/3→2/5), remainder_ignored, near_miss (±1/±2).
- **Scaffold level from rating**: 0 = model visible by default + labels,
  1 = model on demand (hint button), 2 = bare. Returns with each problem.
- **Per-fact gem tracking** for the times tables (key "7x8"): 3 lifetime
  corrects with the latest correct → gem lights (and its commutative twin).
- **Cold start**: first ~8 problems per world ramp fast ("wake the sleepy
  monkeys") to seed ratings.
- **Selection**: ~70% focus skill (lowest unmastered, prereqs met), 20%
  neighbor review, 10% older refresh; Echo Doors pull the weakest stale skill.
- **Forgetting curve**: "mastered" means *recently* mastered. A skill left
  unpracticed gently decays (a lazy, clock-driven view of its rating/mastery), so it
  can lapse back to "stale" — which is exactly what Echo Doors and neighbor review
  re-surface, bringing scaffolds back when a rusty skill returns.
- **Curriculum filter**: normal chamber selection accepts `allowedSkills` from
  the profile curriculum. Forced skill paths, duels, and deterministic challenge
  codes remain in control when they explicitly choose a skill.

## Parent visibility
- The parent screen explains the pedagogy and now shows the active profile's
  country, learning path, stage, domain coverage, and objective pills before the
  existing skill overview.
- Parents can change curriculum pack, stage/group, and targeting strictness,
  see the child-said groep, the measured functioneringsniveau, the last check
  date and its misconception watch-outs, and queue a new check with Mimi.
  Changing the pack recalculates the age estimate for that pack and resets the
  measured placement so old probes from a different curriculum do not leak into
  the new path (the child's stated groep survives — it is a fact about the child).
- Parents can also edit the birthday. That affects the automatic suggested
  stage immediately, while any parent-confirmed stage/group remains the override.
- Coverage is objective-based: covered, started, ready to play, or planned.
  Planned objectives are visible so parents can see the broader `NL_PO` map even
  before every requirement has a game mechanic.
- The same parent screen translates between English and Dutch. Raw internal
  curriculum IDs must never appear in the UI.

## Retention kit (exactly four systems)
1. **Daily streak flame** + small daily gift chest on first play of the day.
   Missing a day never punishes ("Pip kept your spot warm!"); streak freeze
   purchasable with bananas.
2. **Egg meter → pets**: correct answers (and remainder berries) fill the egg;
   it hatches with a suspense-crack animation into a cute pet (8+, rarities).
   Pets follow you everywhere, do a flip when you get one right. Tiny banana
   bonus, no hunger, no decay.
3. **Banyan Gem Tree**: the 10×10 times table as a gem mosaic in the great
   tree — earning 7×8 auto-lights 8×7 (built-in commutativity aha). Fraction
   gems hang on a vine arc ordered by magnitude (the display itself is a
   number line). This screen IS the progress dashboard, for kid and parent.
4. **Banana shop**: hats, fur colors, trails. Visible in play and in the hub.

## Island restoration (the story arc)
The ACNH build loop on top of the math core: blooming becomes something she
*does*, not something that happens to her. Without numbers the monkeys also
forgot how to **build** — as numbers come home, Mimi dreams up blueprints at
her worktable.
- **Mastery unlocks the blueprint, bananas pay the materials.** Gating uses
  progress points (sum of the four world mastery percentages, 0–4), so story
  progress can never be farmed with easy chambers. Mastery decides *what's
  possible*, bananas decide *what's next* (build vs. hat is a real choice).
- **Choices sequence, never exclude.** Every build stays available forever —
  her choices control order and who moves in next. No missable content, per
  the anti-anxiety guarantees.
- **Eight plot-based builds** (ACNH bridge-funding model; fixed plots in the
  hub template): lantern path 30🍌 (0.25pt) → fruit stand 60 (0.7 — Rin the
  Red Panda moves in, saves +8🍌/day) → flower garden 90 (1.2) → music stage
  120 (1.8 — Kiki the Kitten, three songs) → bakery 150 (2.4 — Mo the
  Piglet, +3 egg/day) → pizzeria 180 (2.6 — Olli the Owl, a second shop) →
  bridge 200 (3.0, opens the festival islet) →
  **festival plaza** 500 (3.4 + bridge). At the plaza the Crab King interrupts
  with his apology and pays half from the returned hoard; the festival makes
  the whole island bloom for good and he stays on, sheepish and tappable.
- **Builds are the story beats**: each pops in with confetti, a thank-you from
  the friend who moves in, and a small *living* perk — never lawn ornaments.
- Tap Mimi (or any 🔨 plot sign) for the worktable screen: built ✓ /
  blueprint + cost / "a future dream…" hint. New blueprints are announced
  once, on returning to the hub.
- src: `island.js` (pure logic — defs, gating, funding, perks, bridge rows),
  plots/builds/NPCs in `chamber.js` (HubPlace), worktable + finale in
  `screens.js`, flow in `main.js`.

## Financial literacy through ownership and production

Every explorer starts with usable land and can acquire tools, stock,
buildings and reusable plans. Show how growing, making and transporting
goods creates value for others. A garden harvest previews the alternatives
of selling all the produce or sharing part of it with the village. The
player works out profit from sale proceeds and seed costs, receives the
correct amount in their purse and can see the savings still needed to
purchase an asset. Creative property and the free starter garden belong
to the explorer throughout.

Extend this loop into independent producers, buyer choice, accessible
markets, cooperation and community-funded services. Show why customers
need choices and how competition, shared infrastructure and market
concentration affect prices and the opportunities available to people.
Let learners investigate consequences for producers, workers, owners and
customers through reversible stories with transparent rules.

The longer-term curriculum will add budgets, saving goals, reinvestment,
and age-appropriate optional borrowing and mortgage stories. Their terms,
repayments, costs and risks are visible. A financial scenario can be
replayed, and its outcomes cannot remove a child's earned home or garden.
Learning evidence measures understanding and transfer across examples.

## Bakery/Pizzeria business simulation
The village shopping street offers guest shifts at Mo’s bakery and Olli’s
pizzeria from the first visit. Players earn each island building separately.
The street and island doors lead to the same saved shift for that shop.
Mo welcomes visitors to an octagonal cottage with a wheat-coloured floor.
Olli greets them in a wider trattoria with a terracotta floor. Friends such
as Tuk, Pip and Dot queue for orders. Olli can visit Mo as a customer.

The first pizza is for sharing. Tapping the pizza cycles through equal cuts.
Number buttons give another way to choose. The child sees the topping on
the slices and can revise the order before baking. Later recipes introduce
equal groups of basil leaves, spoonfuls of sauce, fractions of a batch and
scaling the ingredients. A short question, picture and optional spoken
prompt support reading. Children can take payment, give change and refill
the pantry. The end-of-day review offers one question at a time.

Ingredient sets are disjoint so each shop is a
real, self-contained economy. The parent dashboard sums both shops for objective
coverage and also shows a per-shop orders/profit breakdown. On the **hub** each
shop's plot shows a distinct storefront building (voxel models in `models.js`):
the bakery a Dutch/German stepped-gable townhouse (warm oven glow in the windows),
the pizzeria an Italian trattoria with a tiled roof and a wood-fire chimney that
puffs smoke — not the old shared oven prop.

There is no timer, debt, loss spiral, or shame. Mistakes keep the customer
waiting kindly and offer another try. The shop is child-facing as orders, ovens,
coins, stock, and upgrades; parent-facing progress maps to `NL_PO` objectives
for money, measurement, fractions, ratios, percentages, profit, and data.

**"Serve it golden" (the one place the world's clock breathes).** A real shop
can't take forever — food cools, customers want their order. We honour that
without breaking the bar by making promptness a *reward gradient, never a
penalty*: once a dish is baked it stays warm for a short window; serve it while
golden and the happy customer leaves a small **fresh tip** (+coins, a sparkle).
Miss the window and the dish simply **cools** — it still sells at full base
price, nothing is burned or lost, and the shopkeeper gives one gentle "next time
serve it golden" nudge. Crucially the warm-window clock **only runs while the
child is walking the shop and pauses the instant any panel is open**, so it can
never race a math answer (the mirror of "crabs freeze while an answer is placed").
Tuning: `BALANCE.freshWindowMs` / `freshTipCents`; logic in
`business/controller.js` (`coolDown`, `freeRoaming`, `celebrateFreshServe`) and
`business/engine.js` (`completeOrder` tip).

## Music stage (Kiki's three songs)
The `stage` build opens Kiki the Kitten's music stage — a small 3D backdrop
(raised platform, golden gong, footlight lanterns, Kiki) driven by a song menu
and one panel per song. Each song is a distinct game that quietly practices real
arithmetic, gated by grade so difficulty ramps along the journey:
- **Echo Song** — repeat back Kiki's growing pad pattern (sequence memory/order).
  Pads carry a permanent number so identity never depends on colour (colour-blind
  safe); the flash drops its motion under `reducedMotion()`.
- **Counting Song** — ring the gong on the beats that are multiples of *n*
  (skip-counting / times tables). A "count along" metronome walks 1..N, sounding
  each count (rising tones, a marimba accent on multiples) and pulsing the gong —
  so the rhythm is *embodied*, never a persistent answer key.
- **Beat Bar** — fill one bar from note values that sum to a whole (fraction
  addition). Tiles show a drawn fraction-pie glyph (font-proof, reinforces size).
"Rhythm" is expressed as *which beats*, never *when* — no timing is graded
(anti-anxiety). Correct rounds feed the SAME mastery the chambers use
(`reinforceSkill`: the Counting Song → `tables_a`, the Beat Bar → `frac_magnitude`),
so the stage and the worlds share one signal. The `music_skip_count` "did you
know" wonder fires deliberately from the Counting Song (Kiki is the Garden /
skip-counting friend). Files: `src/stage/*` and `src/screens/stage.js`.

## Hub island
Walkable (same grid-hop tech as chambers). Your monkey + pets idle and wander;
waves lap. Region portals are living gates that bloom with mastery (below). NPCs:
Mimi (guide & island architect), the build friends (Rin, Kiki, Mo) and the Crab
King (finale: comically apologetic, pays half the festival plaza, then lives on
the islet). The egg nest is a tappable spot that opens the pets screen.
- **The farm** (`src/farm/`) grows what the shops use. A field asks three small questions
  (how many seeds, which part to water, how many full boxes) and its harvest lands in the
  stock of the bakery, the pizzeria or Rin's shelf. Milk is poured with jugs of different
  sizes. At the stall the child looks for the best price, which is not the highest one.
  Every job pays like one customer. At Rin's scales the child weighs carrots with loose weights.
- **Living gates** (`LivingPortal` in `entities.js`): each world's portal grows
  with that world's mastery — the same pct that blooms the floor — through five
  stages: bare gray stone → sprouting vines → climbing vines with buds →
  garland in bloom → flower crown with a golden star. Each world blooms in its
  own color (banana-yellow garden, sea-blue tides, peach stump, lavender
  vines); the film in the opening breathes with that color, fireflies drift up
  inside it, the name tag bobs, and the gate does a happy jelly-bounce when the
  player walks near. Stage-ups are celebrated on the next hub visit — the new
  vines pop in with confetti and a toast — and the saved stage
  (`flags.portalStages`) only ever rises: a rating dip can never wilt a gate
  (anti-anxiety guarantee). After the festival every gate is radiant for good.
  Thresholds in `config.js` (`portalStage`), vine overlay models in
  `models.js` (`portalVine1..3`).
- **Mimi is a companion, not a signpost** (`mimi.js`): she wanders near her
  worktable, turns to greet the player, and carries a floating 💬 tag (📜 when
  a blueprint waits). Talking walks an advice ladder — affordable build →
  exact bananas missing → "almost a new blueprint" nudge → weakest world →
  egg/streak — before cozy chatter; the hub greeting reuses the top line, so
  every return home starts with the next useful step. When her line is "we
  can build X!", the worktable opens right after it (the AC walk-you-there).
- **Talking is AC-style, every input**: stand beside any hub friend and the
  round action button becomes 💬 (Space/Enter or tap it); walking into them
  bumps a chat too; tapping a character directly also works (characters and
  Mimi's tag are raycast targets, so taps don't fall through to the floor
  tile behind them). Player and friend turn to face each other.
- **Ambient life** (`ambient.js`): butterflies flutter between flowers and
  rest on them; birds fly in over the water, land, hop, peck and flee when
  approached. Density grows with mastery and builds (the flower garden adds
  butterflies) — the island literally gets more alive as it blooms. Chambers
  get two quiet butterflies, nothing more (no distraction during tasks).
  Ambient rng forks its own stream so duel-critical draws stay aligned.

## Multiplayer (shipped, `duel.js`)
- **Hot-seat duel**: two profiles alternate problems from the same seed,
  banana race over 3 rounds; the duel button appears on the title screen once
  a second profile exists.
- **Challenge codes**: a short code (world + rounds + base36 seed) reproduces
  the identical run on any machine to compare scores.

## Controls
- Keyboard: arrows/WASD hop, Space interact, E hint.
- Tap a tile to walk there, tap an object to interact, or swipe for one hop.
- The joystick follows the view as the camera turns. Press the ring or drag
  the yellow handle to move. Lifting a thumb finishes the current hop.

## Anti-anxiety guarantees (non-negotiable)
- Wrong answers cost nothing and always teach (model + one-line why).
- Crabs freeze while a stone is carried / an answer is being placed.
- No countdown timers in core play (optional "Lightning Vine" fluency mode
  unlocks only after a skill is accurate, per the research). The one soft clock —
  the shop's "serve it golden" warm window — grades *only* a bonus tip, never a
  math answer, and pauses whenever a panel is open (see Bakery/Pizzeria above).
- Progress language celebrates understanding ("You can SEE the sevens now!"),
  never speed or rank.

## Art & audio direction
- Pastel ACNH-adjacent palette; soft hemisphere light + one warm directional;
  AO baked in vertex colors; squash-and-stretch hops; particles everywhere
  the math succeeds. (A retro CRT toggle stays on the wishlist as an
  unlockable easter egg — not built.)
- WebAudio synth: cozy marimba/kalimba island loop, pentatonic SFX, rising
  combo tones, friendly "boop" for wrong (never a buzzer). Optional procedural
  ambient beds (shore/birds/oven warmth) on their own mutable "Nature sounds" group.
- **Liveliness layers (tier-gated, child-safe).** A quality-tier system (`gfx.js`,
  Settings → Graphics: Auto/Low/Medium/High) drives in-engine sky + warm tone mapping,
  contact shadows, prop-density scatter, an ambient ecosystem (fireflies/bees/motes),
  gentle GPU sway, a glow language, shader water, world reactivity, build-NPC
  routines, per-creature animation, chamber juice, and soft camera moments. All are
  **additive and reversible**: every layer keys off a `GFX` flag, `reducedMotion()`
  calms all motion, and **Low tier reproduces the pre-liveliness renderer**. The
  non-negotiable bar (see Anti-anxiety guarantees): a child always reads every number,
  prompt, button, and model instantly; nothing decorative obscures or out-competes the
  math; a wrong answer stays a warm "try this way," never red/shake/wilt.
- **Water is one stylized shader** (`water.js`): a shore-distance field baked from
  the island's real footprint drives a shallow→deep gradient and an animated foam
  band that hugs the actual coastline; low-frequency vertex waves and rare drifting
  sun glints keep the sea alive without competing with the math. Its clock is
  **global to the session**, so hub↔chamber↔shop transitions never visibly reset the
  water. Playful one-shot moments (hop ripples, fish shadows, bubbles) stay in a
  lazy chunk (`waterfx.js`). Per-chamber **daylight moods** (noon/morning/golden/
  breezy) retune sun, hemisphere, and water tint subtly — always bright, never dusky.
- **The island feels touched.** Feet leave prints in sand and snow, lamps throw light
  on the ground at night, open water answers a finger, and now and then a whale comes to
  look. Tap it for a rainbow. Around New Year there are fireworks without a bang. These
  are gifts, never tasks: no counter, no reward, no text, and none of the big ones
  during a lesson.
- **Auto graphics tier is capability-based**: desktops → High, capable phones and
  tablets → Medium (sky, fog, shadows, shader water, decor), and only genuinely
  weak or tiny touch devices → Low. DPR is deliberately not a signal — it used to
  class every modern iPhone as Low. The guess is corrected by measuring: a device that
  cannot keep up gets a lighter picture by itself.

## Build order (each step was shippable — 1–10 shipped, secrets pending)
1. Chamber + grid-hop player feel (touch-first) → 2. Fetch loop + juice +
audio → 3. Math engine + distractors + Elo → 4. Array verb + Garden world →
5. Save/streak/i18n → 6. Number line + Share verbs, Vines/Stump/Tide worlds →
7. Gem tree, pets, shop, hub island → 8. Echo Doors, duel → 9. `NL_PO`
curriculum spine, groep-first Explorer placement, Mimi's Check, curriculum-aware
chambers, and parent coverage → 10. Bakery/pizzeria shop simulation with
helper customers, stock, upgrades, payment/change, recipe prep, and parent
curriculum coverage from business-mode progress.
