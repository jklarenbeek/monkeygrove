// A release tag identifies the installed game. The source checkout can be ahead
// of main, and gh-pages publishes from its own clone, so never tag local HEAD.
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';

const branch = 'refs/heads/gh-pages';
const site = 'https://jklarenbeek.github.io/monkeygrove/';
const run = (command, ...args) => execFileSync(command, args, { stdio: 'inherit' });
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();

function remote(ref) {
  const peeled = ref + '^{}';
  const lines = git('ls-remote', 'origin', branch, ref, peeled).split('\n');
  const refs = new Map(lines.map(line => line.split('\t').reverse()));
  return { pages: refs.get(branch), tag: refs.get(ref), target: refs.get(peeled) };
}

function checkCandidate(commit) {
  git('fetch', '--quiet', '--no-tags', 'origin', branch);
  assert.equal(git('rev-parse', 'FETCH_HEAD'), commit, 'Pages moved during verification');
  const paths = readdirSync('dist', { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry => (entry.parentPath + '/' + entry.name).slice('dist/'.length)).sort();
  const tracked = git('ls-tree', '-r', '--name-only', commit).split('\n')
    .filter(name => !['.gitignore', '.nojekyll'].includes(name)).sort();
  assert.deepEqual(paths, tracked, 'The release files differ from the Pages commit');
  const hashes = git('hash-object', '--no-filters', '--', ...paths.map(name => 'dist/' + name)).split('\n');
  for (const [i, name] of paths.entries()) {
    assert.equal(hashes[i], git('rev-parse', commit + ':' + name), 'Candidate mismatch in ' + name);
  }
  return paths;
}

function play(name) {
  return new Promise((resolve, reject) => {
    const child = spawn('npm', ['run', 'test:' + name, '--', '--pages'], { stdio: 'inherit' });
    child.on('error', reject);
    child.on('close', (code, signal) => {
      if (code === 0) resolve();
      else reject(new Error(name + ' replay failed (' + (signal || code) + ')'));
    });
  });
}

// Use separate Chrome profiles and output folders. Always wait for the other
// browser to close before reporting a failure. No failure can reach tagging.
export async function replay(journeys, runOne = play, parallel = false) {
  const pending = new Set(journeys);
  pending.delete('atlas');
  await runOne('atlas');
  const tasks = pending.values();
  const failures = [];
  async function worker() {
    for (const name of tasks) {
      if (failures.length) return;
      try { await runOne(name); } catch (error) { failures.push(error); }
    }
  }
  await Promise.all(parallel ? [worker(), worker()] : [worker()]);
  if (failures.length) throw new AggregateError(failures, 'Public phone replay failed');
}

async function verifyLive(paths, journeys) {
  const matches = name => execFileSync('curl', ['-fsS', '--max-time', '25', site + name],
    { maxBuffer: 8 * 1024 * 1024 }).equals(readFileSync('dist/' + name));
  for (let i = 0; i < 12 && !matches('index.html'); i++) await sleep(10000);
  for (const name of paths) assert(matches(name), 'Public file mismatch in ' + name);
  console.log('Verified', paths.length, 'public files');
  await replay(journeys, play, process.env.GROVE_REPLAY_JOBS === '2');
}

function publish(tag) {
  run('gh-pages', '-d', 'dist', '-m', 'Publish Monkey Grove ' + tag);
}

// Also used to finish a published release after an interrupted verification.
export async function release({ version, commit, journeys = [], verify = verifyLive, deploy = publish }) {
  assert(/^\d+\.\d+\.\d+$/.test(version), 'Expected a numeric major.minor.patch version');
  const tag = 'v' + version;
  const ref = 'refs/tags/' + tag;
  const before = remote(ref);
  const local = git('tag', '--list', tag, '--format=%(objectname)');
  if (!commit) {
    assert(!local && !before.tag, tag + ' is taken. Bump the package version before publishing.');
    deploy(tag);
    commit = remote(ref).pages;
    assert.notEqual(commit, before.pages, 'No new Pages commit was published');
  }
  assert.match(commit, /^[0-9a-f]{40}$/);
  console.log('Checking Monkey Grove', tag, 'on gh-pages', commit);
  assert.equal(remote(ref).pages, commit, 'Expected a different Pages commit');
  await verify(checkCandidate(commit), journeys);

  const current = remote(ref);
  assert.equal(current.pages, commit, 'Pages changed during the public replay');
  if (current.tag) {
    assert.equal(current.target, commit, 'Existing remote tag has a different target or is lightweight');
    if (!local) git('fetch', '--quiet', '--no-tags', 'origin', ref + ':' + ref);
  } else if (!local) {
    git('tag', '-a', tag, commit, '-m', 'Monkey Grove ' + tag + ' · verified GitHub Pages build');
  }
  assert.equal(git('cat-file', '-t', ref), 'tag', 'Expected an annotated tag');
  assert.equal(git('rev-parse', ref + '^{}'), commit, 'Local tag points elsewhere');
  if (!current.tag) git('push', '--no-follow-tags', 'origin', ref + ':' + ref);
  const after = remote(ref);
  assert.equal(after.tag, git('rev-parse', ref), 'Remote tag object mismatch');
  assert.equal(after.target, commit, 'Remote tag target mismatch');
  assert.equal(after.pages, commit, 'Pages changed during tagging');
  console.log('Verified', tag, after.tag, 'on gh-pages', after.target);
}

if (import.meta.main) {
  const [mode, ...args] = process.argv.slice(2);
  assert(['publish', 'tag'].includes(mode));
  const commit = mode === 'tag' ? args.shift() : undefined;
  if (mode === 'tag') assert.match(commit ?? '', /^[0-9a-f]{40}$/, 'Supply the full Pages commit to resume');
  const { version, scripts } = JSON.parse(readFileSync('package.json', 'utf8'));
  for (const name of args) assert(scripts['test:' + name]?.includes('-phone.mjs'), 'Unknown phone test ' + name);
  await release({ version, commit, journeys: args });
}
