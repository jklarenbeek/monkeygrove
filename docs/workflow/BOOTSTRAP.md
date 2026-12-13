# Execute one work order

Give a fresh session this page, the selected router, the order and access
to the working checkout. Include any authorization and limits in the
assignment. The session should be able to proceed without the original chat.

## Assignment

> Work on the assigned Monkey Grove order. Read the [conventions](CONVENTIONS.md),
> the router, the order and its named inputs first. Preserve existing
> changes. Reproduce the baseline and meet the acceptance checklist.
> Record the observations, limits and next dependency. Stay within the
> authorized scope for commits, releases and playtests.

## Start

1. From the repository root, capture `git status --short`, `git rev-parse HEAD`,
   `node --version` and `npm --version`. Inspect the existing diff and
   untracked inputs. Use `npm ci` for a fresh checkout.
2. Check the router ledger, fixed decisions, prerequisites and predecessor
   handoffs. Open the relevant parts of the [architecture](../../ARCHITECTURE.md)
   and the order’s source files. A clean clone lacks ignored orders. If
   given a goal alone, use the [campaign guide](CAMPAIGN.md) to scope it.
3. Check that the recorded baseline still applies. Reproduce a defect on
   the affected route. Re-measure if an earlier change moved the starting
   point. Identify which profile, language, viewport and build were used.

## Execute and hand off

1. Make small, testable changes. Run the focused check between steps. Keep
   unexpected findings and rejected leads with their evidence. Escalate
   only a decision that cannot be resolved from the assignment and sources.
2. Run `npm run check` and the applicable
   [additional checks](CONVENTIONS.md#additional-checks). Review the full
   scoped diff, including generated files, guides and tests.
3. Compare the outcome with each acceptance item. Distinguish a failed
   run, a skipped check and a pending playtest. Keep missing evidence
   open. Write the [record](templates/session-record.md) before updating
   the router ledger. When blocked, give the exact retry and remaining
   dependency.
4. Report what changed, what ran, what remains unverified and the delivery
   state. Continue with the next ready order only within the assigned
   campaign. For an authorized Pages release, follow [Release](RELEASE.md).

```json
{
  "$workflow": "execute",
  "stages": [
    { "id": "read", "run": "Check scope, decisions, tree and handoffs", "pass": "Dependencies identified" },
    { "id": "observe", "needs": ["read"], "run": "Confirm the starting behaviour", "pass": "Comparable baseline" },
    { "id": "change", "needs": ["observe"], "run": "Implement the order in small steps", "pass": "Focused assertions pass" },
    { "id": "verify", "needs": ["change"], "run": "Run the change gate and applicable checks", "pass": "Results recorded against acceptance" },
    { "id": "handoff", "needs": ["verify"], "run": "Record evidence and update the ledger", "pass": "Open items and delivery state explicit" }
  ]
}
```
