# Refactoring

Use the [health review](HEALTH.md) when the intended player experience
stays the same. Describe the observable contract before moving code.

1. Pin representative inputs. Keep the seed, language, date, profile,
   stage, view and motion setting fixed where they affect the result.
2. Compare by behaviour. The [ferry](../../src/grove/README.md) and
   [sharing verb](../../src/verbs/ShareVerb.js) both need equal groups.
   The pure arithmetic belongs in [sharing](../../src/math/sharing.js).
   Each activity owns its feedback and completion rule.
3. Move one concept at a time to the lowest suitable existing owner.
   Preserve module exports, saved keys, the order of random draws, hint
   priority, rounded amounts, reward timing and resource disposal. Check
   that a shared import has not pulled a lazy scene into the initial bundle.
4. Run the same case before and after. Compare outputs and saved state,
   check the build costs, repair references and run the
   [required checks](CONVENTIONS.md#change-gate). Report the comparison.

If the outputs should differ, isolate that change and follow
[defect reproduction](QUIRKS.md). A changed expectation deserves its own
explanation and evidence.
