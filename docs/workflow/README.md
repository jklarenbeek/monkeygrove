# Working on Monkey Grove

Start with the change a child, parent or contributor should notice. Use a short
order for a single fix. Use a campaign when several changes depend on one
another. Keep the decisions, checks and handoff together so the next session
can work without the chat history.

| I want to… | Start here | What I leave behind |
|---|---|---|
| Understand the repository | [Conventions](CONVENTIONS.md) | The boundaries, commands and evidence my change needs |
| Resume an assigned order | [Bootstrap](BOOTSTRAP.md) | A checked order and [session record](templates/session-record.md) |
| Turn a request or an [open question](../ROADMAP.md) into work | [Campaign authoring](CAMPAIGN.md) | A [router](templates/router.md) and [numbered orders](templates/work-order.md) |
| Review an area | [Health](HEALTH.md) | Findings, evidence and a disposition for each |
| Remove duplication or repair drift | [Refactoring](REFACTOR.md) | The same observable behaviour, with a comparison |
| Investigate something children noticed | [Defect reproduction](QUIRKS.md) | A repeatable failure and a regression check, or an explicit unknown |
| Evaluate touch play, accessibility or maths | [Playtesting](PLAYTEST.md) | Separate observations for the device, the game and the learner |
| Prepare a build and test an upgrade | [Release](RELEASE.md) | An identified, tested offline build |
| Publish an approved build | [Publishing](PUBLISHING.md) | A verified Pages revision, public file comparison, touch replay and matching remote version tag |

## First run

Use the repository root, a current Node 24 installation, npm and a system
Chrome or Chromium. Run `npm ci` in a fresh checkout. For a nonstandard
browser location, set `MG_CHROME` to the executable. See the
[local setup and browser notes](../../DEVELOPMENT.md#run-locally).

```sh
git status --short
npm run workflow:check
npm run check
```

The first npm command checks the workflow itself. The second runs the
[change gate](CONVENTIONS.md#change-gate), including those tests and a
real browser. Neither publishes. Use the
[additional checks](CONVENTIONS.md#additional-checks) for the surfaces you touch.

## Where things live

The [game guide](../../README.md), [design](../../DESIGN.md) and
[architecture](../../ARCHITECTURE.md) describe the game. This folder
describes how to change it. Working routers, orders, records and raw
evidence stay local. The [roadmap](../ROADMAP.md) carries outstanding
questions that should survive a fresh clone.

The JSON blocks describe ordered stages. `needs` lists earlier stage IDs.
The workflow test checks these relationships, local links and command
references. It also compares the change gate with `package.json`.
The blocks are reference data. Reading them cannot execute a command,
publish a game or authorize a playtest.
