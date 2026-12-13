import { test } from 'vitest';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const moduleURL = new URL('../scripts/pages-release.mjs', import.meta.url).href;

// Use an isolated local remote. Keep Git configuration and refs in the fixture.
function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'grove-pages-'));
  t.onTestFinished(() => rmSync(cwd, { recursive: true, force: true }));
  const options = { cwd, encoding: 'utf8', env: { PATH: process.env.PATH, HOME: cwd, GIT_ALLOW_PROTOCOL: 'file' } };
  const git = (...args) => execFileSync('git', args, options).trim();
  git('init', '-q', '-b', 'main');
  git('init', '-q', '--bare', 'remote.git');
  git('remote', 'add', 'origin', './remote.git');
  git('config', 'user.name', 'Test');
  git('config', 'user.email', 'test@example.invalid');
  git('config', 'push.followTags', 'true');
  mkdirSync(join(cwd, 'dist'));
  writeFileSync(join(cwd, 'index.html'), 'test game');
  writeFileSync(join(cwd, 'dist/index.html'), 'test game');
  git('add', 'index.html');
  git('commit', '-qm', 'Build');
  const pages = git('rev-parse', 'HEAD');
  git('commit', '-qm', 'Source', '--allow-empty');
  git('tag', '-a', 'other', pages, '-m', 'Keep local');

  function run(commit, replay = '') {
    const script = `
      import { release } from ${JSON.stringify(moduleURL)};
      import { execFileSync } from 'node:child_process';
      const push = rev => execFileSync('git', ['push', '-q', '--no-follow-tags', 'origin', rev + ':refs/heads/gh-pages']);
      await release({
        version: '2.1.3', commit: ${JSON.stringify(commit)},
        deploy: () => push('${pages}'),
        verify: () => { ${replay} },
      });
    `;
    return spawnSync(process.execPath, ['--input-type=module', '-e', script], options);
  }
  return { cwd, git, pages, run };
}

test('publish and retry point the single annotated version tag at the Pages build', t => {
  const { git, pages, run } = fixture(t);
  const first = run();
  assert.equal(first.status, 0, first.stderr);
  const remote = git('ls-remote', '--tags', 'origin');
  assert.equal(git('cat-file', '-t', 'refs/tags/v2.1.3'), 'tag');
  assert.equal(git('rev-parse', 'v2.1.3^{}'), pages);
  assert(remote.includes(pages + '\trefs/tags/v2.1.3^{}'));
  assert(!remote.includes('other'));
  assert.match(run().stderr, /is taken/);
  const retry = run(pages);
  assert.equal(retry.status, 0, retry.stderr);
  assert.equal(git('ls-remote', '--tags', 'origin'), remote);
});

test('failed replay, mismatched files and changed Pages tip cannot create a tag', t => {
  const { cwd, git, pages, run } = fixture(t);
  assert.match(run(undefined, "throw new Error('offline replay failed')").stderr, /offline replay failed/);
  writeFileSync(join(cwd, 'dist/index.html'), 'changed');
  assert.match(run(pages).stderr, /Candidate mismatch/);
  writeFileSync(join(cwd, 'dist/index.html'), 'test game');
  assert.match(run(pages, "push('HEAD')").stderr, /Pages changed during/);
  assert.match(run(pages).stderr, /different Pages commit/);
  assert.equal(git('ls-remote', '--tags', 'origin'), '');
  assert.equal(git('tag', '--list'), 'other');
});

test('an existing remote tag on another commit is never replaced', t => {
  const { git, pages, run } = fixture(t);
  git('push', '-q', '--no-follow-tags', 'origin', pages + ':refs/heads/gh-pages');
  git('tag', '-a', 'v2.1.3', '-m', 'Source');
  git('push', '-q', '--no-follow-tags', 'origin', 'refs/tags/v2.1.3');
  const before = git('ls-remote', '--tags', 'origin');
  assert.match(run(pages).stderr, /different target/);
  assert.equal(git('ls-remote', '--tags', 'origin'), before);
});

test('public replays wait for atlas and for both independent browsers before returning', async () => {
  const { replay } = await import('../scripts/pages-release.mjs');
  const started = [], done = [];
  let active = 0, peak = 0;
  async function play(name) {
    started.push(name);
    if (name !== 'atlas') assert.equal(done[0], 'atlas');
    peak = Math.max(peak, ++active);
    await new Promise(resolve => setTimeout(resolve, 5));
    active--;
    done.push(name);
  }
  await replay(['books', 'atlas', 'sea', 'books', 'maths'], play, true);
  assert.deepEqual(started, ['atlas', 'books', 'sea', 'maths']);
  assert.equal(peak, 2);
  assert.equal(active, 0);
  await assert.rejects(replay(['books', 'failed', 'skip'], async name => {
    if (name === 'failed') throw new Error('test failure');
    await play(name);
  }, true), AggregateError);
  assert(!started.includes('skip'));
  assert.equal(active, 0);
});
