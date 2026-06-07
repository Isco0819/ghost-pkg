import { test } from 'node:test';
import assert from 'node:assert/strict';
import { levenshtein } from '../src/levenshtein.js';
import { extractPackageName } from '../src/scanner.js';
import { checkPackages } from '../src/checker.js';

// ── Levenshtein ──────────────────────────────────────────────────────────────

test('levenshtein: identical strings → 0', () => {
  assert.equal(levenshtein('react', 'react'), 0);
});

test('levenshtein: single substitution', () => {
  assert.equal(levenshtein('reect', 'react'), 1);
});

test('levenshtein: single insertion', () => {
  assert.equal(levenshtein('reat', 'react'), 1);
});

test('levenshtein: single deletion', () => {
  assert.equal(levenshtein('reacts', 'react'), 1);
});

test('levenshtein: empty string', () => {
  assert.equal(levenshtein('', 'abc'), 3);
  assert.equal(levenshtein('abc', ''), 3);
});

// ── extractPackageName ───────────────────────────────────────────────────────

test('extractPackageName: bare name', () => {
  assert.equal(extractPackageName('react'), 'react');
});

test('extractPackageName: subpath stripped', () => {
  assert.equal(extractPackageName('react/jsx-runtime'), 'react');
});

test('extractPackageName: scoped package', () => {
  assert.equal(extractPackageName('@scope/pkg'), '@scope/pkg');
});

test('extractPackageName: scoped with subpath', () => {
  assert.equal(extractPackageName('@scope/pkg/deep'), '@scope/pkg');
});

test('extractPackageName: relative path → null', () => {
  assert.equal(extractPackageName('./foo'), null);
  assert.equal(extractPackageName('../bar'), null);
});

test('extractPackageName: node: prefix → null', () => {
  assert.equal(extractPackageName('node:fs'), null);
});

test('extractPackageName: URL → null', () => {
  assert.equal(extractPackageName('https://example.com/mod.js'), null);
});

// ── Ghost detection (stubbed fetch) ──────────────────────────────────────────

// Three hardcoded ghost package names that definitely don't exist on npm
const GHOST_PACKAGES = [
  'xXx-totally-fake-ghost-pkg-abc123xXx',
  'this-pkg-does-not-exist-ghost-test-789',
  'zzz-nonexistent-ghost-detection-fixture',
];

// Stub fetch: returns 404 for ghost packages, 200 otherwise
function makeStubFetch(ghosts) {
  return async (url) => {
    const isGhost = ghosts.some(g => url.includes(encodeURIComponent(g)));
    if (isGhost) {
      return {
        status: 404,
        ok: false,
        json: () => Promise.resolve({ error: 'Not found' }),
      };
    }
    // Simulate search returning no results for did-you-mean
    if (url.includes('/-/v1/search')) {
      return {
        ok: true,
        json: () => Promise.resolve({ objects: [] }),
      };
    }
    return {
      status: 200,
      ok: true,
      json: () => Promise.resolve({ name: url.split('/').pop() }),
    };
  };
}

test('ghost detection: all 3 ghost packages flagged as non-existent', async () => {
  const stubFetch = makeStubFetch(GHOST_PACKAGES);
  const results = await checkPackages(GHOST_PACKAGES, 10, stubFetch);

  assert.equal(results.length, 3);
  for (const r of results) {
    assert.equal(r.exists, false, `expected ${r.pkg} to be a ghost`);
  }
});

test('ghost detection: real package passes', async () => {
  const stubFetch = makeStubFetch(GHOST_PACKAGES);
  const results = await checkPackages(['react'], 10, stubFetch);

  assert.equal(results[0].exists, true);
});

test('ghost detection: mixed batch identifies only ghosts', async () => {
  const stubFetch = makeStubFetch(GHOST_PACKAGES);
  const batch = ['react', GHOST_PACKAGES[0], 'chalk', GHOST_PACKAGES[1]];
  const results = await checkPackages(batch, 10, stubFetch);

  const ghosts = results.filter(r => r.exists === false).map(r => r.pkg);
  assert.deepEqual(ghosts.sort(), [GHOST_PACKAGES[0], GHOST_PACKAGES[1]].sort());
});

test('ghost detection: exit-code-1 condition (any ghost present)', async () => {
  const stubFetch = makeStubFetch(GHOST_PACKAGES);
  const results = await checkPackages([GHOST_PACKAGES[2], 'commander'], 10, stubFetch);
  const hasGhost = results.some(r => r.exists === false);
  assert.equal(hasGhost, true);
});
