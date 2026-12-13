# Campaign router template

Copy the first block into `TODO_<PROGRAM>.md` in the repository root.
Keep it local. See [campaign authoring](../CAMPAIGN.md) and the
[work order](work-order.md).

```markdown
# <PROGRAM> · <outcome>

## Charter
> <One observable end state.>
Request or roadmap question, boundaries and exclusions.

## Measured baseline
Date, revision and existing edits, runtime, device, language, save and build.
Recipe, starting values, target, costs and known limits.
- Confirmed in scope
- Confirmed nearby and disposition
- Checked and rejected, with evidence

## Fixed decisions
- D1 · <name>. <Decision, why it matters and what it rules out.>

## Shared contracts
<Owners, data, tools, accessibility, privacy, checks and field evidence.>

## Preflight
<Materials, prerequisites, local work to preserve and authorized scope.>

## Orders
| ID | File | Goal | Size | Needs | Acceptance evidence |
|---|---|---|---|---|---|
| 01 | `TODO_<PROGRAM>_01.md` | … | S | — | … |

## Sequencing
<Why each predecessor must finish first.>

## Campaign acceptance
- [ ] <End-to-end result and comparison>
- [ ] <Applicable checks, documentation and any open field questions>

## Ledger
| ID | State | Dated record | Next dependency |
|---|---|---|---|
| 01 | Ready | — | … |

## Discoveries
<Append the date, evidence, impact and any authorized change to a decision.>
```

## Worked example · visiting an island

This abridged router illustrates a verification campaign. The companion
templates follow its second order.

> A new explorer can leave a chamber early, earn a flag on a later
> successful visit and return to the same garden offline.

The starting state is a synthetic Dutch explorer with zero flags on a
fresh install. Use the [new explorer test](../../../scripts/atlas-phone.mjs)
and [crossing test](../../../scripts/atlas-crossing.mjs) on the same build.
They use separate profiles. The first supplies the negative control.
The second supplies the completed trip. A single explorer leaving and
returning across both attempts still needs a continuous replay.

- **D1 · Ownership.** Credit the island whose gate was entered because
  a chamber may include review work from another skill.
- **D2 · Evidence.** Check saved state as well as the visible flag.
  An animation alone cannot establish that the plot survives reload.

| Order | Depends on | Acceptance |
|---|---|---|
| 01 · Identify the build and try leaving early | None | Zero flags after leaving early |
| 02 · Finish and revisit | 01 supplies the control and build identity | One flag, one watered plot and zero watering cans remaining |
| 03 · Replay with the same explorer | 01 and 02 establish separate controls | Leaving and returning with one profile gives the same final state |

The ledger can mark the separate controls verified while the continuous
journey remains open. Nothing in this example authorizes publication.
