# Reproducing a defect

Use the [health review](HEALTH.md) to investigate a report such as
“the monkey goes the wrong way”. Keep the child’s description separate
from your proposed cause.

## From report to regression check

1. Identify the route, build, input device, language, saved progress,
   viewport and last action. Use a disposable explorer. Keep details
   that change the outcome and omit identifying information.
2. Make the smallest case that fails. State the expected and observed
   results in measurable terms. Add a comparison that should still work.
   Capture the failure on the affected surface before changing it.
3. Put arithmetic or state regressions in [Vitest](../../tests).
   Use a real touch or WebGL replay when the browser is responsible.
   Keep the reproduction as a test. Use a physical observation procedure
   if emulation cannot exercise the suspected behaviour.
4. Fix the cause within scope. Re-run the failing case, the comparison
   and the [applicable checks](CONVENTIONS.md#additional-checks). Keep
   unsuccessful attempts and residual device uncertainty in the record.

## Two useful distinctions

**Steering.** Hold up-right at the default view, turn the camera half a
turn, then repeat. Compare the monkey’s landing in screen coordinates.
A stick that draws in the correct direction can still move the player
the wrong way. [The steering replay](../../scripts/joystick-phone.mjs)
also turns the camera under a held thumb. Run
`npm run test:joystick -- --offline` against the built game.

**Sound.** Start fresh with music enabled. Stay in the tab.
[The audio probe](../../scripts/atlas-phone.mjs) rejects a first start
and measures samples from the music channel on recovery. A running
audio context or a click sound alone cannot establish that music plays.
This isolates one recovery mechanism. Leave the reported Android symptom
open until someone checks the affected hardware.
