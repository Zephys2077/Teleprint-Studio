import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, readdir, rm, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import test from 'node:test';
import { assetName, createReleaseStore } from './releases.mjs';

test('an older renderer keeps its own HTML, worker and public audio after rebuilding', async t => {
  const root = await mkdtemp(join(tmpdir(), 'glyph-release-test-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const dist = join(root, 'dist');
  const cache = join(root, 'cache');
  await mkdir(join(dist, 'assets'), { recursive: true });
  await mkdir(join(dist, 'audio'));
  const origin = 'http://127.0.0.1:4178';
  const store = createReleaseStore(dist, cache);

  async function build(label) {
    await writeFile(join(dist, 'index.html'), '<html><head><script type="module" src="/assets/' + label + '.js"></script></head></html>');
    await writeFile(join(dist, 'assets', label + '.js'), 'export const scene = "' + label + '";');
    await writeFile(join(dist, 'audio', 'sample.wav'), label);
    return store.current();
  }
  const a = await build('first');
  assert.match(a, /^[0-9a-f]{64}$/);
  const repeated = await Promise.all([store.current(), createReleaseStore(dist, cache).current()]);
  assert.deepEqual(repeated, [a, a]);
  await unlink(join(dist, 'assets', 'first.js'));
  const b = await build('second');
  assert.notEqual(a, b);
  const oldPage = await store.page(a);
  assert.match(oldPage.html, new RegExp('name="glyph-build" content="' + a + '"'));
  assert.ok(oldPage.html.includes('/_build/' + a + '/assets/first.js'));
  assert.equal((await store.page(null)).id, b);

  const asset = (pathname, referer) => store.asset(new URL(pathname, origin), referer);
  assert.equal(await readFile((await asset('/_build/' + a + '/assets/first.js')).file, 'utf8'), 'export const scene = "first";');
  assert.equal(await readFile((await asset('/assets/first.js')).file, 'utf8'), 'export const scene = "first";');
  assert.equal(await readFile((await asset('/audio/sample.wav', origin + '/?build=' + a)).file, 'utf8'), 'first');
  assert.equal(await readFile((await asset('/audio/sample.wav')).file, 'utf8'), 'second');
  await assert.rejects(asset('/_build/' + a + '/assets/second.js'), /missing/);
  await assert.rejects(store.page('f'.repeat(64)), /missing/);
  await assert.rejects(store.page('../not-a-build'), /invalid/);
  assert.throws(() => assetName('/assets/%2e%2e/private'), /Invalid/);
  assert.equal((await readdir(cache)).length, 2);

  // A stored project can still open its immutable release without a current dist.
  await rm(dist, { recursive: true, force: true });
  assert.equal((await createReleaseStore(dist, cache).page(a)).id, a);
});

