# Session record template

Write `TODO_<PROGRAM>_NN_RECORD.md` beside the [order](work-order.md).
Keep raw evidence in ignored storage. Record a blocked outcome promptly.
Append a dated resolution if the work resumes. Preserve earlier
observations, including failed attempts. Update the router ledger after
the record exists.

```markdown
# <PROGRAM> <NN> · <outcome> · <date>

## Summary
<What the player or contributor can do now. State the outcome and scope.>

## Files
<Changed paths and reasons. Identify pre-existing edits separately.>

## Decisions and divergences
<Binding decisions, choices, changed assumptions and why. Include nearby
findings and rejected explanations with the evidence that ruled them out.>

## Measurement
<Revision and local changes, runtime, device, language, profile, build,
recipe, baseline, observed result, comparison and limits.>

## Gate output
| Command or observation | Exit or outcome | Counts, cost, warnings and skips | Evidence |
|---|---|---|---|
| … | … | … | … |

## Delivery
<Local changes, any requested source commit and any authorized release.
For Pages include the source and deployment revisions, tested file count,
comparison, offline replay, annotated tag and verified remote target.>

## Open issues
<Failed, skipped or unobserved checks, consequences and retry procedure.>

## Handoff
<Next dependency, exact files and command, remaining acceptance items
and explicit exclusions. Use “None” when complete.>
```

## Worked example · finish and revisit

A condensed record for the [example order](work-order.md), using a
December 2026 replay. The order checks the completed trip. The
[example router](router.md) also calls for a separate continuous journey.

**Summary and files.** The offline player crossed the bridge, opened the
chest, planted tulips and reopened a watered plot. The example verifies
existing behaviour. No game files changed for this replay.

**Decisions and measurement.** The entered gate determined the flag.
The saved plot supplied the persistence check. Both replays used Dutch,
synthetic Chrome touch profiles, software WebGL and the same installed
build. The early-exit control and the successful trip used different
explorers. The child-facing labels were Dutch. The completed trip
started at 360 × 640 in groep 4, age 8.

| Check | Observation |
|---|---|
| `npm run check` | Exit 0. 699 tests in 80 files. Lint reported two existing length warnings and zero errors. The WebGL check completed ten transitions without a page error. |
| Build | Entry size 296.26 kB gzip. The precache held 37 entries totalling 1519.46 KiB. All 42 built files matched the manifest used for the replays. |
| `npm run test:atlas -- --offline` | Exit 0. No flag after leaving an unfinished chamber. |
| `node scripts/atlas-crossing.mjs --offline` | Exit 0. Three sums, one chamber, one flag, one watered plot, zero cans remaining. |
| Browser errors | Zero reported by either replay. Both used the cached build. |

**Delivery and limits.** Local verification only. The test selects the
correct stone using the board’s answer tag. It establishes movement,
reward and storage behaviour. It cannot establish independent arithmetic.

**Handoff.** The next order needs one explorer to leave early, retry,
finish and reload. Start from the two scripts above. Keep the early-exit
assertion before retrying. Check both the saved count and the visible flag.
