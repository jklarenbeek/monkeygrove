# Publish to GitHub Pages

Use this procedure only for an authorized release of the
[prepared candidate](RELEASE.md). The existing destination is
[Monkey Grove](https://jklarenbeek.github.io/monkeygrove/) on the
`gh-pages` branch. A release is complete when the public game passes its
phone replay and an annotated `v<version>` tag resolves to that exact Pages
commit on GitHub. Source delivery stays separate.
See [delivery scope](CONVENTIONS.md#decisions-and-delivery).

## Release cadence

For campaigns with regular releases authorized, give each independently
playable milestone its own version, tested source commit, push and verified
Pages release. Verify the deployment tag before replacing the build for
the next milestone. Preserve a local copy for the upgrade rehearsal.
Record an interrupted verification and resume that deployment by hash.

## Before publication

Use the Bash session and `receipt` directory from release preparation.
Confirm `origin` is the intended repository. Capture the remote branch
tips and compare them with the last known release. Resolve any unexpected
change before publishing. These commands assume the existing Pages setup.

```bash
set -euo pipefail
test -s "$receipt/build.sha256"
git remote get-url origin
git ls-remote origin refs/heads/main refs/heads/gh-pages > "$receipt/before"
cat "$receipt/before"
find dist -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum > "$receipt/current.sha256"
cmp "$receipt/build.sha256" "$receipt/current.sha256"
```

A fresh manifest catches extra files as well as missing or changed files.
If the comparison fails, return to preparation. Use a fresh package
version for every changed game. The publisher stops before deployment
when that version already has a local or remote tag.

## Publish and verify

Run the following command for the prepared directory. It uses the tested
files as they stand. Keep the receipt and capture the outcome.

```bash
set -euo pipefail
git ls-remote origin refs/heads/main refs/heads/gh-pages > "$receipt/current"
cmp "$receipt/before" "$receipt/current"
npm run deploy:verified 2>&1 | tee "$receipt/release.log"
git ls-remote origin refs/heads/main refs/heads/gh-pages > "$receipt/after"
cat "$receipt/after"
```

Pass additional affected phone journeys in the same invocation, for
example `npm run deploy:verified -- seasons weather` for an outdoor lighting
change. The atlas runs first. With independent phone journeys that use
separate output directories, prefix the command with `GROVE_REPLAY_JOBS=2`
to run two browsers at a time after the atlas. A failed journey still blocks
tagging. Run this command once per publication. The `npm run deploy` shortcut
builds first, then uses the same verification and tagging procedure.

The [release script](../../scripts/pages-release.mjs) performs these steps.

1. Check the version and publish `dist/` through the installed `gh-pages`
   tool. Record the new commit and check the Pages file list and Git blob
   hashes against the local build.
2. Allow time for propagation. Compare every public file with the tested
   bytes. Install the public game in Chrome with `npm run test:atlas -- --pages`.
   Check the introduction version, reload offline and complete the phone
   journey. Run any additional named phone checks.
3. Recheck the remote branch. Create an annotated tag from the package
   version on the verified **Pages commit**. The publisher uses a separate
   clone, so local `HEAD` may identify different source files. Push only
   the named tag. Read both the tag object and its peeled commit back from
   GitHub and confirm the Pages branch still matches.

Compare the source tip with the expected revision. Record the tag name,
tag object and Pages commit from the last line of the log. To recheck the
two tag references independently, run the following command.

```bash
tag="v$(node -p "require('./package.json').version")"
git ls-remote origin refs/heads/gh-pages "refs/tags/$tag" "refs/tags/$tag^{}"
```

## Resume an existing release

If the branch advanced but comparison, replay or tagging was interrupted,
keep the tested directory and obtain the exact 40-character Pages commit
from the publication log. Check it against the release receipt. Run
`npm run release:tag -- <full-pages-commit>` with that hash, followed by
any additional phone journeys. This repeats the verification steps without
republishing. It can reuse a matching annotated tag. It refuses to move
an existing tag or tag a different deployment.

## Recovery

- **Publication failed or timed out.** Read the remote refs and check
  the live files before retrying. Keep the existing candidate and logs.
- **Branch updated, site still old.** Wait for propagation and retry
  the read-only checks with a bounded timeout. Report pending verification
  if the site does not converge. Avoid another push to trigger a refresh.
- **Version conflict.** Keep published tags immutable. Resume the matching
  release or bump the package version and prepare a fresh build. Never
  force a tag, push every local tag or tag the source checkout by default.
- **Wrong assets or broken play.** Preserve evidence and identify the
  last verified release. Check whether older code can read saves written
  by the new game. An authorized rollback restores the reviewed game with
  a fresh patch version and repeats verification. Keep history intact.
  Prefer a compatible fix if rollback would lose progress.

Record the URL, branch revisions, release tag, file comparison, public replay and
remaining device limits in the [session record](templates/session-record.md).

```json
{
  "$workflow": "publish",
  "stages": [
    { "id": "review", "run": "Confirm authorization, destination, branches and tested bytes", "pass": "All match the request" },
    { "id": "publish", "needs": ["review"], "run": "Publish the identified directory", "pass": "Remote refs observed" },
    { "id": "compare", "needs": ["publish"], "run": "Compare public files with the candidate", "pass": "All expected hashes match" },
    { "id": "replay", "needs": ["compare"], "run": "Run the installed public route offline", "pass": "Version and phone journey confirmed" },
    { "id": "tag", "needs": ["replay"], "run": "Create and push the annotated game version tag", "pass": "Only the named tag published" },
    { "id": "verify-tag", "needs": ["tag"], "run": "Read the remote tag object and its peeled commit", "pass": "The tag points to the verified Pages revision" }
  ]
}
```
