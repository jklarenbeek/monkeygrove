# Playtesting a maths adventure

Record three outcomes separately. **Operation** asks whether the controls
work. **Usability** asks whether a child can find and use them. **Transfer**
asks whether the child can apply the idea in a different problem. A
browser can establish the first. Keep the other two open until observed.

## Device and layout

Start with the [required checks](CONVENTIONS.md#additional-checks). Use
a synthetic explorer and distinguish these routes in the record.

| Route | What to check |
|---|---|
| Fresh start | Tap Play. Answer school group and age to reach the island, or skip both to reach the ferry. Try a back step and a correction. |
| Returning explorer | Reload, resume and check the same work. Change group in Map → More on the island → Group and age. Use a second explorer to check separation. |
| Installed game | Run the matching phone script with `--offline` against `dist/`. Confirm a service worker controls the page, then reload without the network. |
| Physical phone | Observe first-tap sound, pause and resume, thumb reach, camera turns, rotation and touch cancellation. Record device class, browser and orientation. |

Check Dutch and English. Start at 320 × 568, then try landscape and a
larger phone. Check larger text, high contrast, reduced motion and the
[visual baseline](../visual-baseline.md). Look for a single clear next
action, room for the joystick, readable maths, accessible alternatives
to drag, and controls large enough to tap. Verify that closing a panel
restores play. Record visible overlap and off-screen actions.

[Phone replays](../../scripts/phone.mjs) use a clean Chrome profile,
touch emulation and software WebGL. A development preset can reach a
later scene cheaply. Test the normal route as well. A screenshot cannot
prove a button responds.

## Observing play

Use the [Dutch family guide](../grove-pilot.md) for a family session.
Contact with families requires its own authorization. Get adult permission,
invite the child to choose whether to take part and stop when they want
to. Make short anonymous notes. Avoid recordings, identifiable screenshots
and private homework. Keep play optional and untimed for the child.

1. Give a goal without explaining the controls. Watch the first choice
   and where the child hesitates. Record finding the control separately
   from understanding the task.
2. Let the child try. If help is wanted, distinguish the game’s hint,
   a read-aloud, an adult explanation and a demonstration. Record what
   happens when support disappears.
3. Change the quantity, story or medium. After sharing twelve rolls
   with help, try nine without the arrow. Later, try six objects and
   three toys. For [word problems](../verhaalsommen.md), ask what is
   being sought before asking for the calculation. Check the unit and
   whether the answer makes sense. A child can point or show a model.
4. Offer a choice to explore, repeat or stop. Ask a parent to identify
   one activity and something to try together. Keep enjoyment, voluntary
   replay and mathematical understanding separate.

## Observation record

| Context | First action | Support | New task | Outcome | Uncertainty |
|---|---|---|---|---|---|
| Scene, device class and input | Found it, searched or stopped | None, reading, hint, demonstration or adult | What changed | Independent, assisted, stuck, declined or unobserved | What still needs checking |

Count attempts in each category and say how many were observed.
Do not count a declined task as an error. Ask an educator to check the
wording, diagrams and intended group. The [practice map](../upper-primary.md)
describes examples toward 1F and 1S. A completed level does not certify
attainment. Keep unobserved outcomes visible in the
[handoff](templates/session-record.md).

```json
{
  "$workflow": "playtest",
  "stages": [
    { "id": "route", "run": "Check the actual device or emulated route", "pass": "Build and conditions recorded" },
    { "id": "observe", "needs": ["route"], "run": "Observe voluntary play when authorized", "pass": "Support recorded or observation open" },
    { "id": "transfer", "needs": ["observe"], "run": "Offer a changed task when appropriate", "pass": "Outcome or missing evidence explicit" },
    { "id": "report", "needs": ["transfer"], "run": "Separate technical, usability and learning evidence", "pass": "Claims match observations" }
  ]
}
```
