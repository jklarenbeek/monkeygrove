import { test } from 'vitest';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { findChrome } from '../scripts/test-browser.mjs';
import { languages } from '../src/locales.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const folder = join(root, 'docs/workflow');
const read = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
const { scripts } = JSON.parse(read(join(root, 'package.json')));
const pages = readdirSync(folder, { recursive: true })
  .filter(name => name.endsWith('.md')).map(name => join(folder, name));
const index = read(join(folder, 'README.md'));
const development = join(root, 'DEVELOPMENT.md');
const guides = [...pages, development, join(root, 'docs/ROADMAP.md')];
const editions = Object.keys(languages).map(locale => 'README.' + locale + '.md');

function checkLink(file, link) {
  if (/^(?:https?:\/\/|mailto:)/.test(link)) return;
  const [path, anchor] = link.split('#');
  const target = path ? resolve(dirname(file), path) : file;
  const context = relative(root, file) + ' links to ' + link;
  const local = relative(root, target).replaceAll('\\', '/');
  assert(!local.startsWith('..') && existsSync(target), context);
  assert(!/^(?:tmp\/|plans\/|dist\/|(?:TODO|PROGRESS).*\.md$)/.test(local), context);
  if (!anchor) return;
  // Workflow links use unique, plain-text Markdown headings.
  const headings = [...read(target).matchAll(/^#+ (.+)$/gm)].map(([, heading]) =>
    heading.toLowerCase().replace(/[^\p{L}\d _-]/gu, '').replaceAll(' ', '-'));
  assert(headings.includes(anchor), context);
}

test('every language has an illustrated player guide linked from the English introduction', () => {
  const intro = read(join(root, 'README.md')).split('\n## ')[0];
  for (const edition of editions) assert(intro.includes('](' + edition + ')'), edition);
  for (const name of ['README.md', ...editions]) {
    const file = join(root, name);
    const body = read(file);
    assert(body.includes('](https://jklarenbeek.github.io/monkeygrove/)'), name);
    assert(body.includes('](DEVELOPMENT.md)'), name);
    assert(!/\bnpm (run|test|ci|install)\b/.test(body), name);
    const images = [...body.matchAll(/!\[([^\]]*)\]\(([^)]+)\)/g)];
    assert(images.length >= 2, name);
    for (const [, alt, path] of images) {
      assert(alt.trim() && path.startsWith('docs/images/'), name + ' image ' + path);
    }
  }
});

test('player guides lead through development to the workflow and every playbook is reachable', () => {
  assert(read(development).includes('](docs/workflow/README.md)'));
  for (const file of pages) {
    const name = relative(folder, file).replaceAll('\\', '/');
    if (name !== 'README.md') assert(index.includes('](' + name + ')'), name);
  }
  const playerGuides = ['README.md', ...editions, 'docs/island-guide.md'].map(name => join(root, name));
  for (const file of [...guides, ...playerGuides]) {
    for (const [, link] of read(file).matchAll(/\]\(([^)\s]+)\)/g)) checkLink(file, link);
  }
});

test('workflow command references point to real npm scripts and Node entry points', () => {
  for (const file of guides) {
    const text = read(file);
    for (const [, cmd] of text.matchAll(/\bnpm run ([\w:-]+)/g)) {
      assert(Object.hasOwn(scripts, cmd), file + ' names missing npm script ' + cmd);
    }
    for (const [, path] of text.matchAll(/\bnode (scripts\/[\w./-]+\.mjs)/g)) {
      assert(existsSync(join(root, path)), file + ' names missing script ' + path);
    }
  }
});

function checkStages({ $workflow: name, stages }) {
  assert.equal(typeof name, 'string');
  assert(name && Array.isArray(stages) && stages.length, name);
  const seen = new Set();
  for (const { id, needs = [], run, pass } of stages) {
    const label = name + '/' + id;
    assert([id, run, pass].every(s => typeof s === 'string' && s.trim()), label);
    assert(!seen.has(id), 'Duplicate stage ' + label);
    assert(Array.isArray(needs), label);
    for (const dep of needs) assert(seen.has(dep), label + ' needs earlier stage ' + dep);
    seen.add(id);
  }
}

test('workflow stages are ordered and the documented change gate matches package.json', () => {
  const flows = new Map();
  for (const page of pages) {
    for (const [, body] of read(page).matchAll(/```json\n([\s\S]*?)\n```/g)) {
      const flow = JSON.parse(body);
      checkStages(flow);
      assert(!flows.has(flow.$workflow), 'Duplicate workflow in ' + page);
      flows.set(flow.$workflow, flow);
    }
  }
  for (const id of ['check', 'execute', 'campaign', 'health', 'playtest', 'release', 'publish']) {
    assert(flows.has(id), 'Missing workflow ' + id);
  }
  assert.equal(flows.get('check').stages.map(s => s.run).join(' && '), scripts.check);
  assert(scripts.check.includes('test:e2e -- --require-browser'));
  const delivery = flows.get('publish').stages;
  assert.deepEqual(delivery.at(-2).needs, ['replay']);
  assert.deepEqual(delivery.at(-1).needs, ['tag']);
  assert.equal(delivery.at(-1).id, 'verify-tag');
  assert(scripts.deploy.endsWith('npm run deploy:verified'));
  assert.equal(scripts['deploy:verified'], 'node scripts/pages-release.mjs publish');
  assert.equal(scripts['release:tag'], 'node scripts/pages-release.mjs tag');
});

test('a gate requiring Chrome cannot silently skip when the executable is missing', () => {
  assert.equal(findChrome({ paths: [], required: false }), undefined);
  assert.throws(() => findChrome({ paths: [], required: true }), /MG_CHROME/);
  assert.equal(findChrome({ paths: ['', process.execPath], required: true }), process.execPath);
});
