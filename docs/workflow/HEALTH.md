# Health review

Use one scoped review for both [refactoring](REFACTOR.md) and
[defect reproduction](QUIRKS.md). Decide up front whether the assignment
covers an audit, behaviour-preserving cleanup, fixes or a combination.
An audit can end with no changes.

## Inspect

1. Read the [conventions](CONVENTIONS.md) and establish the starting
   state. Run the affected tests before changing anything. Record
   failures, existing warnings, missing tools and the cost of the build.
2. Follow a player action end to end. For example, trace sharing through
   the ferry and a chamber to the [shared maths](../../src/math/sharing.js),
   then inspect what each activity writes to the profile. Identical
   arithmetic can have different reward rules.
3. Compare equivalent calculations, validation, render paths and
   listeners. Check for an existing owner in the game and pinned
   teaching tools. Check the registry, dynamic imports, presets, saved
   IDs, translations and generated assets before declaring code unused.
4. Inspect the edges. Try a wrong answer followed by help and a fresh
   question, a player switch during a delayed write, a camera turn
   mid-hop, repeated scene entry, interrupted audio or a reload just
   before collecting a reward. Pick the cases that exercise the change.
5. Compare the actual controls and commands with the game guide,
   parent wording, developer instructions and playtest materials.

## Classify and close

| Finding | Action | Evidence |
|---|---|---|
| Confirmed in scope | Move equivalent code or reproduce and fix the defect under the assigned mandate | Before and after with a named check |
| Confirmed nearby | Record impact and where it belongs. Defer unrelated changes. | Minimal example and disposition |
| Checked and rejected | Say which observation ruled it out | Input and comparison that contradicted it |

Label inconclusive reports explicitly. Never count them as rejected.
Run the [change gate](CONVENTIONS.md#change-gate) after edits. Repeat the
original inspection. Report any remaining findings and whether another
pass would change anything. Hand off once using the
[session record](templates/session-record.md).

```json
{
  "$workflow": "health",
  "stages": [
    { "id": "scope", "run": "Identify owners and starting checks", "pass": "Scope and baseline recorded" },
    { "id": "compare", "needs": ["scope"], "run": "Compare implementations, behaviour and guides", "pass": "Evidence for each finding" },
    { "id": "classify", "needs": ["compare"], "run": "Separate moves, defects and unknowns", "pass": "Findings have a disposition" },
    { "id": "repeat", "needs": ["classify"], "run": "Verify authorized changes and repeat inspection", "pass": "Residual findings recorded" }
  ]
}
```
