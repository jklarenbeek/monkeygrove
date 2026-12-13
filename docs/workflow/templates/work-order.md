# Work order template

Copy the block to `TODO_<PROGRAM>_NN.md`. Use the [router](router.md)
and [conventions](../CONVENTIONS.md). The checklist defines completion.

```markdown
# <PROGRAM> <NN> · <title>

Router · TODO_<PROGRAM>.md
Binding decisions · <IDs>
Depends on · <orders and evidence required>
Read first · <paths, symbols, tests and relevant handoff>

## Goal
<Observable result and who benefits.>

## Design
<Reproduction, actual and expected result, reason, owner, edge cases,
save compatibility, offline behaviour and excluded work.>

## Files
- <path> — <why it is involved>

## Steps
0. <Re-measure when a prerequisite changed the target.>
1. <Small verifiable step and its focused check.>

## Acceptance checklist
- [ ] <Specific expected outcome and negative control>
- [ ] <Comparison, exact command or observation, limits and evidence location>
- [ ] <Change gate and relevant additional checks>
- [ ] <Documentation, session record and router ledger>
```

## Worked example · finish and revisit

**Router** · [Visiting an island](router.md#worked-example--visiting-an-island)

**Order** 02 · **Decisions** D1 and D2 · **Needs** 01 for the build
and early-exit control.

**Read first** · [flag and transact](../../../src/atlas/grove.js),
[chest payout](../../../src/chamberflow.js) and
[the touch replay](../../../scripts/atlas-crossing.mjs).

**Goal** · A player who finishes a chamber at Getijdenpoel can use the
earned watering can and reopen a watered garden.

**Design** · Verification only. Use a new Dutch explorer in groep 4,
age 8. Leaving early earned zero flags in the control. Count the flag
when the chest opens. An assisted solution still counts. Using the
watering can consumes it once.

**Files** · The replay and save assertions above are inputs. Screenshots
and logs belong in local evidence.

**Steps**

1. Confirm the build matches the control. If inputs changed, rerun the
   [change gate](../CONVENTIONS.md#change-gate) and `npm run test:atlas -- --offline`.
2. Run `node scripts/atlas-crossing.mjs --offline`. Observe the bridge,
   chamber, chest and flag. Check the plot and inventory after reload.
3. Compare the two runs and record which claims the two profiles can support.

**Acceptance checklist**

- [ ] Early exit gives zero flags. The completed trip gives exactly one.
- [ ] After watering and reopening, the plot is watered and no can remains.
- [ ] Gate evidence covers this build. Record the device and profile limits.
- [ ] Write the [record](session-record.md) and update the ledger.
