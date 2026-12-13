# Author a campaign

A campaign gives successive sessions one measurable outcome, a shared set
of decisions and an order of work. Start with the operator’s request or a
selected [roadmap question](../ROADMAP.md). A single change can use a
one-row router. Give each independent goal its own scope.

## Measure before splitting the work

1. Read the [conventions](CONVENTIONS.md) and check the existing router
   and tree. Record the revision, local differences, runtime, browser,
   save state, device or emulator and language. Use the actual path a
   player takes before relying on a development preset.
2. Follow the input through its owners. For a wrong answer that keeps
   returning, inspect selection, the saved attempt, the hint and the next
   draw separately. For a missing flag, compare entering, leaving early,
   collecting the chest and reopening the save. Include a negative control.
3. Run a scoped [health review](HEALTH.md). Save three lists in the router.
   A confirmed blocker comes before anything that depends on it. A nearby
   defect gets a disposition. A rejected explanation gets its evidence.
4. Choose a repeatable comparison. Include the command or the complete
   observation procedure, starting result, desired result and what would
   count as a regression. When a measurement is missing, establish it in
   an early order. Keep observations on real devices separate from
   [playtest and learning evidence](PLAYTEST.md).

## The router

Copy the [router template](templates/router.md) into a local
`TODO_<PROGRAM>.md`. Use a short uppercase programme name. Fill these
sections in order.

1. **Charter.** State the outcome from the player’s or contributor’s
   perspective, the scope, exclusions and the source of the request.
2. **Measured baseline.** Include the reproduction recipe, observations,
   cost and uncertainties. Preserve the original comparison when a later
   measure changes.
3. **Fixed decisions.** Give each shared decision an ID such as D1,
   its rationale and the constraint it imposes. A design detail used
   once belongs in that order. Resolve material forks using the current
   instructions or a specific operator choice before dependent work.
4. **Shared contracts.** Identify the owner of the saved data, maths
   rule, content, asset or tool. Point to existing checks. Name the
   device, accessibility and offline obligations that span orders.
5. **Preflight.** Name required inputs and authorizations. Preserve the
   work already present in the checkout.
6. **Order table.** Give every order an ID, filename, scope, prerequisites,
   size and evidence. Mark any separately authorized release.
7. **Sequencing.** Explain why each dependency matters. Put the measuring
   tool before the feature, the save contract before its readers, and
   the tested build before publication.
8. **Campaign acceptance.** Describe the complete journey to replay,
   documentation to change and claims that still require field evidence.
9. **Ledger.** Keep one row per order with state, dated record and next
   dependency. Append discoveries or authorized decision changes with the
   reason. Preserve earlier records.

## Work orders

Use [the order template](templates/work-order.md) for each
`TODO_<PROGRAM>_NN.md`. Start at `01`. Add the next unused number when
splitting or extending work. Keep earlier IDs stable and express the
actual dependency in the router.

A fresh session should be able to execute an order from the checkout,
the router and [Bootstrap](BOOTSTRAP.md). Give it the affected symbols,
expected and observed outputs, edge cases, files, ordered steps and
individually testable acceptance criteria. Include step zero to repeat
the measurement if a prerequisite changes its inputs.

For example, a gardening change might first establish exactly when a
plot unlocks, then render the plot, then verify the trip across a reload.
A separate release order can publish that verified build when requested.
A missing Android sound observation stays open even if the desktop
browser test passes.

## Running and closing

- Choose a ready order from the authorized scope. Read predecessor
  handoffs and check the starting state again. Fixed decisions stay
  settled unless the operator amends them.
- Record any changed premise, failure or blocked dependency. Keep the
  affected item open while independent work proceeds.
- Compare results to the checklist and the baseline. Write a
  [session record](templates/session-record.md) before updating the ledger.
  Preserve the history of failed attempts and meaningful trade-offs.
- At completion, replay the combined journey, compare costs, update
  durable guidance, and narrow or retire the roadmap question. Review
  the scoped diff and report exactly what remains local or has shipped.

### Author review

- [ ] Every order is reachable from the router with a reason for each dependency.
- [ ] The checklist includes an observable result, a negative case and the relevant gates.
- [ ] A new session can reproduce the baseline without an undocumented tool or personal data.
- [ ] The ledger separates technical checks, field observations and publication.

```json
{
  "$workflow": "campaign",
  "stages": [
    { "id": "baseline", "run": "Observe the route and review its owners", "pass": "Repeatable starting point" },
    { "id": "decisions", "needs": ["baseline"], "run": "Settle shared decisions", "pass": "Constraints have reasons" },
    { "id": "orders", "needs": ["decisions"], "run": "Write router and dependent orders", "pass": "Author review complete" },
    { "id": "execute", "needs": ["orders"], "run": "Run ready orders using Bootstrap", "pass": "Evidence and ledger agree" },
    { "id": "review", "needs": ["execute"], "run": "Check the complete journey", "pass": "Outcomes and limits recorded" }
  ]
}
```
