# Prepare a release

This guide ends with a local candidate. Monkey Grove is a private npm
project. Its distribution is the static PWA. For an approved public
update, continue to [Publishing](PUBLISHING.md). Use the
[conventions](CONVENTIONS.md#decisions-and-delivery) for any separate
source commit.

## Identify the candidate

Record the current revision, existing edits, changed untracked inputs,
Node and npm versions and intended destination. If the working tree is
modified, HEAD alone cannot identify the release. Preserve the previous
known good build and its manifest outside `dist/` before building again.
Keep this material in ignored storage.

For a changed game, choose the next unused version before building.
Use `npm version patch --no-git-tag-version` for a correction or the
appropriate minor or major increment for a larger release. Review
`package.json` and `package-lock.json` together. Skip this step if
the target version is already prepared. The title reads this version
at build time. The [publication step](PUBLISHING.md) creates the tag
after verifying the deployed game.

Run `npm run check`. The build already includes the
[budget checks](../../scripts/check-budget.mjs). Record sizes, lazy chunks,
precached entries, warnings and skips. Inspect `dist/` for the expected
entry, asset paths, icons, manifest, service worker and licence notices.
Check that no development screenshots, real saves, secrets or test files
are present. The [Vite configuration](../../vite.config.js) owns the base
path and the offline asset policy.

The following examples use Bash and GNU tools from the repository root.
Keep the printed directory for this candidate. A later shell can set
`receipt` to the same directory.

```bash
set -euo pipefail
mkdir -p tmp
receipt=$(mktemp -d tmp/release.XXXXXXXX)
echo "$receipt"
git rev-parse HEAD > "$receipt/head"
git status --porcelain=v1 -uall > "$receipt/tree"
test -s dist/index.html
test -s dist/sw.js
test -s dist/licenses.txt
find dist -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum > "$receipt/build.sha256"
wc -l "$receipt/build.sha256"
```

## Test the built game

1. Run the [additional checks](CONVENTIONS.md#additional-checks) for
   affected features. For a first visit use `npm run test:atlas -- --offline`.
   For a completed trip use `node scripts/atlas-crossing.mjs --offline`.
   Check the skip route with `npm run test:phone -- --offline` when entry
   changes.
2. The [phone harness](../../scripts/phone.mjs) installs the service
   worker, reloads under its control, disables the network and reloads
   again. Watch the route complete and inspect screenshots. A development
   server run covers a different delivery path.
3. If distributing the standalone pilot too, run `node scripts/pilot-copy.mjs`
   then `npm run test:phone -- --file`. The file has its own storage and
   no Pages service worker. Keep the two results distinct.

## Upgrade rehearsal

Run `npm run test:update` after each build. Before a release add
`-- --from <folder>` with the files of the release that is live now
(`git archive origin/gh-pages`), and `-- --webkit` for the engine of Safari. That engine
is not an iPhone. After publishing, open the installed app on a real one.

When saves or caching change, test an existing explorer as well as a fresh
install. Use one disposable browser profile and a local server that can
serve the previous and candidate build at the **same origin and base path**.

1. Serve the previous verified build at `/monkeygrove/`. Install its
   service worker, reload and play. Make a garden change, finish a task
   and leave a different task in progress. Record the synthetic profile’s
   counters, settings and bookmark.
2. Switch the server’s document root to the candidate without clearing
   browser storage or changing port. Trigger the service worker update.
   Wait for the new controller, reload and confirm the candidate’s entry
   script matches `dist/index.html`.
3. Disable networking and reload. Compare the same explorer’s progress.
   Resume the task, switch profiles and return. Check migrations, missing
   fields, stale writes and duplicate payouts as applicable. Preserve
   the working old build and report any discrepancy.

## Hand off

Verify `sha256sum --check "$receipt/build.sha256"`. Record the tested
scenarios, entry script, file count, manifest and outstanding limitations.
If any inputs change, build a new candidate and repeat affected checks.
Retain the previous evidence. Without release authorization, finish here.

```json
{
  "$workflow": "release",
  "stages": [
    { "id": "identify", "run": "Record inputs and preserve the previous build", "pass": "Baseline available" },
    { "id": "build", "needs": ["identify"], "run": "npm run check", "pass": "Gate passes and manifest captured" },
    { "id": "replay", "needs": ["build"], "run": "Check the installed game and applicable upgrade", "pass": "Required journeys verified" },
    { "id": "candidate", "needs": ["replay"], "run": "Compare files with the manifest", "pass": "Tested candidate identified" }
  ]
}
```
