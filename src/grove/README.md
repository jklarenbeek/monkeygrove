# Dot’s ferry, Island Workshop and the village letters

The ferry is a lazy activity in [the registry](../scenes/registry.js). The WebGL
renderer belongs to the game. [Shore](shore.js) owns only its own scene,
orthographic camera and geometry. Deck tilt and cargo motion follow
[Shares](../math/sharing.js), which also governs the island sharing verb.
Only a complete split can light the harbour. The light is a profile flag.
No points, mastery, story lines, shop access or bridge unlocks are awarded.

[Art](art.js) uses cached `prop:` meshes and the island's shared
`voxelMaterial()`. The moving parts of the ducks and boat use their own
batched block geometry. Disposing this scene must leave the island meshes
and material intact. The close-up is part of the 3D world. Counters, cues
and buttons retain the same rounded shapes and faces as the island menus.
Project the touch targets when the scene opens or resizes, before the
first animation frame. A tilted deck also updates them during movement.

## Quest and help

[Quest](quest.js) applies a JarenJS transition table to help, next, try, move
and win events. A first tap on an empty pile is unscored. Help can compare
counts, pair the groups visually and show a small example. A previous assisted
attempt with an uneven first load and a comparison hint can start with
matching next time. The next task opens without help. Opening Help and
solving independently are recorded separately. A solved boat alone does
not demonstrate understanding.

At the picnic the comparison state highlights a least-filled plate.
The suggestion follows every tap, including a different choice, and
disappears on equal counts, cancellation or undo. When the tray is empty,
tapping a smaller plate can move a roll across. The alternate picnic
normally pairs twelve and nine. It starts without help, even after an
assisted attempt. Saved index 4 still selects the spare coconut trip and
index 5 selects the nine-roll picnic. The remaining trips add a six-roll
picnic, new equal shares and additional remainders. The next voyage
avoids the six most recently completed trips. The optional replay button
keeps the picnic comparison available when it differs from the next trip.

The TangleAI slot holds the last completed load under `profile.grove.sharing`.
It stores the scene, quantity, group count, first full arrangement and whether
a hint was opened. Reload starts the saved exercise with empty baskets.
Finishing a trip advances the saved exercise. The slot checks active profile
identity before writing. Web Locks serialize slot updates when available.
The v3 save remains authoritative. Its storage writer refuses to overwrite a
changed snapshot, but simultaneous editing in several tabs is unsupported.
No provider credentials, prompts, voice or personal identifiers go to an AI
service. The game does not call a generative model.

## Island Workshop

[Workshop](workshop.js) opens from any picnic win or the 🏮 hub button.
[Twilight](twilight.js) and the island use one [instanced model](lantern-frame.js).
The workshop disposes its own geometry and halos. The hub owns its smaller
decoration. It has no interaction tile, portal, navigation or unlock rule.

[Festival](festival.js) enumerates 2–4 rows and 1–6 lights per row. Three
of the 18 layouts have twelve lights. A turn must still fit the board. The
first goal accepts all three. Later rounds name a row count, so a child
can rebuild that arrangement or turn a matching one. Help marks just one
action and disappears after a move. The player can always leave.

| Current rows | First suggestion | If already found |
|---|---|---|
| 2 | 3 rows | 4 rows |
| 3 | 2 rows | 4 rows |
| 4 | Turn to 3 rows, or ask for 3 rows in early years | 2 rows |

A completed set offers a fresh game. Pass-and-play uses only a copy of
the solved pattern and keeps the original game in memory until handback.
A guest cannot save over the host. A [kept design](lanterns.js) is optional
on the existing v3 profile. The only allowed keys are `seed`, `rows`, `each`
and `paint`. The save path checks the active profile and rolls back on
write failure. A malformed design is dropped when loading the profile.
The ferry's teaching slot is independent. A saved decoration is never
evidence of mastery.

[Scripted selection checks](../../scripts/grove-festival.mjs) use a closed
choice list and a round key with synthetic layouts. Recompute admissible
choices locally, reject extra fields or stale replies, and use the same
local table on any failure. The shipped game calls that table directly.
The separate practice and evaluation fixtures check wiring and error
handling. No model judgement, teacher approval or learning effect is
implied. Review [the Dutch activities](../../docs/grove-pilot.md) before
considering any wider trial.

## Mimi and the village letters

[LetterGuide](../villages/guide.js) runs the JarenJS state table compiled by
[grove-mentor](../../scripts/grove-mentor.mjs). Help opens or hides a hint,
another hint or a retry cycles the three approaches, and advancing to the next
step closes the hint. [The quiz](../villages/quiz.js) alone checks answers.
The local [messages](../villages/guide-notes.js) supply the exact wording.

TangleAI memory retrieval ranks three [authored approaches](../villages/strategies.js)
on the device. Their four features represent a shared baseline, story,
detail and comparison. A reread, the chosen quantities or a near miss
can affect the query. The ordering uses cosine similarity plus 0.55 times
the stored confidence. This multiplier is a design choice. TangleAI’s
outcome projection adjusts only the visible approach when an answer is
tried with a hint open. A successful retry is weak evidence for ordering
hints. It cannot establish comprehension or change a score.

On completion, the optional `post.mimi` stores version 1, three bits
for which steps showed help in this letter and 36 integer weights
(understanding, modelling and calculating × four operations × three
approaches). Each is a confidence in twentieths, from 2 to 20 with a
default of 10. [The loader](../villages/atlas.js) drops invalid records.
The parent reset clears this record only. Neither the child’s selections
nor embeddings of their words are stored. No network or provider is needed.

## Progress across activities

The [activity ledger](../math/trail.js) and the [Moon Bay chapter](../villages/moon.js)
use the same local profile. A completed letter can update both the next
hint preference and the challenge level. Listening to the story has no
cost. A wrong answer or a hint keeps a win out of the independent streak.
Clearing hint preferences preserves this activity history. Neither the
calendar nor a change of scene can award a win.

The [clock](../climate.js) attaches one weather mesh to the active scene.
The [sculptor](sculptor.js) owns the shore and village gradients, stars and
grass. Moon Bay uses a permanent night sky so all three signals are always
visible. Tapping the fountain swaps Nori's story token for a seasonal one.
The lantern workshop keeps its authored twilight.

## Reproducing the tooling

The normal build uses the checked-in table and runtime. It can run with
only this repository and its npm lockfile. Authoring needs Node 24, the
locked Vite/esbuild toolchain and a TangleAI development checkout with
these installed packages. Set `GROVE_TOOLS` to that checkout, default
`../tangleai`. The authoring script checks the installed versions.

| Library | Version | Role |
|---|---|---|
| @jarenjs/flow and @jarenjs/validate | 0.275.1 | Compile a finite unconditional state table and check definitions and content |
| @jarenjs/core/message | 0.275.1 | Format Dutch and English cues locally |
| @tangleai/models | 0.98.1 | Check candidate hint IDs with synthetic inputs and scripted model replies |
| @tangleai/context/storage/slot | 0.98.1 | Store a single teaching summary per explorer |
| @tangleai/core/schemas/memory | 0.98.1 | Check authored approaches with JarenJS validation |
| @tangleai/memory/retrieval and /outcome | 0.98.1 | Rank hints and adjust confidence locally |

Run `npm run grove:verify` to check every state and event, scripted
rejections, generated bytes and license copies. To regenerate after an
intentional change, run `node scripts/grove.mjs --write`, inspect the diff,
then run the verifier and the game tests. The runtime bundles use esbuild and
carry SHA-256 digests. Both distribution formats include the license
copies for [core](vendor/core.LICENSE), [context](vendor/context.LICENSE)
and [memory](vendor/memory.LICENSE).

If the neighbouring checkout has moved on, the same verifier can run
against local release tags without changing either working tree. From
the root of Monkey Grove with both sibling repositories present, use a
fresh directory for the exact packages. The TangleAI packages need
workspace links so Node 24 can load their TypeScript sources.

```sh
tools=$(mktemp -d)
mkdir -p "$tools/node_modules/@jarenjs" "$tools/node_modules/@tangleai"
git -C ../jarenjs archive v0.275.1 packages/core packages/flow packages/json packages/validate | tar -xf - --strip-components=1 -C "$tools/node_modules/@jarenjs"
git -C ../tangleai archive v0.98.1 packages/context packages/models packages/core packages/memory | tar -xf - -C "$tools"
ln -s ../../packages/core "$tools/node_modules/@tangleai/core"
ln -s ../../packages/memory "$tools/node_modules/@tangleai/memory"
ln -s ../../packages/context "$tools/node_modules/@tangleai/context"
ln -s ../../packages/models "$tools/node_modules/@tangleai/models"
GROVE_TOOLS="$tools" npm run grove:verify
```

The scripted transport exercises structured output validation. It cannot
evaluate the quality of generated advice. The ferry, workshop and
village hints are authored locally in [content.js](content.js),
[festival-cues.js](festival-cues.js) and [guide-notes.js](../villages/guide-notes.js). Dutch educator review and
[follow-up family playtesting](../../docs/grove-pilot.md) are still open.

## The seventh voice

From My islands or Kiki’s song list, open the music mystery. Its
[authored DAG](../../scripts/chorus.dag.json) feeds JarenJS `compileDag`
through [the chorus builder](../../scripts/grove-chorus.mjs). The verifier
evaluates 131,072 combinations of six instruments, four island memories,
four states per book (unread or one of three endings) and the presence
of a saved composition. The resulting [offline table](vendor/chorus.js) gives a seven-bit
set of playable chapters. A village letter, a sharing round, three Moon Bay
signals and the lantern workshop each open a side entrance. A new explorer
can still reach all six instruments and the final concert from the two
starting paths. Returning villagers react to the music.

Each visit to [the three books](../language/journey.js) takes the
last chosen ending of each book as input, whichever course earned it.
All three courses use the same event numbers. Each supplies its own prose,
visitors, tasks, clues and concluding scenes. Choosing another ending can
change the shared room. Replaying a page keeps its evidence in that course. This keeps the graph acyclic even when two
books unlock paths in each other. The compiler compares every run with
three compact lookup tables. `links` holds 1,024 music rows, `trails`
has 256 rows of entrances, visitors and concert state, and `rooms` has 64
rows for the three gears of the shared door. An ending opens one music
entrance without awarding an instrument or inventing an island memory.
The two visitors come from the other books and carry their chosen gifts.
Each ending turns a gear. A changed choice moves the dial to a different
room. A saved song changes the final scene and can be played there.

The profile owns a [versioned album](../chorus/album.js). It stores bounded
completion counts, first-try wins, a bar in eighths and an eight-step tune
in the C major pentatonic scale. A rest occupies time. Only independent
wins raise the starting level on a replay. Listening and changing a
composition do not adjust currency or assessed maths mastery. The
main island alternates the child's tune and bridge rhythm in its final
bar. The ordinary offline build needs no JarenJS checkout, server,
microphone, recording, personal data upload or generated text.
