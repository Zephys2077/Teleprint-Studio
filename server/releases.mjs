import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { copyFile, link, mkdir, mkdtemp, readFile, readdir, realpath, rename, rm, stat } from 'node:fs/promises';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { ApiError } from './media.mjs';

const buildPattern = /^[0-9a-f]{64}$/;
const prefix = '/_build/';

function validId(id) {
  if (!buildPattern.test(id)) throw new ApiError(400, 'The requested studio build identifier is invalid.');
  return id;
}

export function assetName(pathname) {
  let decoded;
  try { decoded = decodeURIComponent(pathname); } catch { throw new ApiError(400, 'Invalid asset URL.'); }
  const parts = decoded.replace(/^\//, '').split('/');
  if (!parts.length || parts.some(part => !part || part === '.' || part === '..' || /[\\:\x00-\x1F]/.test(part))) {
    throw new ApiError(400, 'Invalid asset path.');
  }
  return parts.join('/');
}

async function existingFile(root, name) {
  const file = await realpath(join(root, name)).catch(() => undefined);
  const base = await realpath(root).catch(() => undefined);
  if (!file || !base || !file.startsWith(base + sep)) return undefined;
  return (await stat(file)).isFile() ? file : undefined;
}

async function inventory(root) {
  const files = [];
  async function visit(directory) {
    const entries = await readdir(directory, { withFileTypes: true });
    entries.sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
    for (const entry of entries) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) await visit(path);
      else if (entry.isFile()) {
        const info = await stat(path, { bigint: true });
        files.push({ name: relative(root, path).split(sep).join('/'), path, bytes: String(info.size), modified: String(info.mtimeNs) });
      }
    }
  }
  await visit(root);
  if (!files.some(f => f.name === 'index.html')) throw new ApiError(404, 'Build the production app with npm run build first.');
  return files;
}
const signature = files => JSON.stringify(files.map(f => [f.name, f.bytes, f.modified]));

async function installSnapshot(stage, target, files) {
  try { await rename(stage, target); return; } catch (error) {
    if (await existingFile(target, 'index.html')) return;
    if (process.platform !== 'win32' || !['EPERM', 'EBUSY', 'EACCES'].includes(error.code)) throw error;
  }
  // Some Windows volumes lock directory renames. Publish each complete staged
  // file atomically, with the entry page last to mark the release as readable.
  await mkdir(target, { recursive: true });
  if (await realpath(target) !== join(await realpath(dirname(target)), basename(target))) {
    throw new Error('The release directory resolves outside the local archive.');
  }
  const names = files.map(file => file.name).filter(name => name !== 'index.html');
  for (const name of [...names, 'index.html']) {
    const destination = join(target, name);
    await mkdir(dirname(destination), { recursive: true });
    try { await link(join(stage, name), destination); } catch (error) {
      if (error.code !== 'EEXIST' || !await existingFile(target, name)) throw error;
    }
  }
}

export function createReleaseStore(dist, cache) {
  dist = resolve(dist);
  cache = resolve(cache);
  let currentId;
  let cachedSignature;
  let pending;

  async function snapshot(attempt = 0) {
    const files = await inventory(dist);
    const before = signature(files);
    if (currentId && before === cachedSignature && await existingFile(join(cache, currentId), 'index.html')) return currentId;
    await mkdir(cache, { recursive: true });
    const stage = await mkdtemp(join(cache, '.incoming-'));
    let changed;
    try {
      const hash = createHash('sha256');
      for (const file of files) {
        const to = join(stage, file.name);
        await mkdir(dirname(to), { recursive: true });
        await copyFile(file.path, to);
        // Length-delimited names and unsigned byte lengths prevent ambiguous concatenation.
        hash.update(Buffer.from(JSON.stringify([file.name, file.bytes]) + '\n'));
        for await (const bytes of createReadStream(to)) hash.update(bytes);
      }
      changed = signature(await inventory(dist)) !== before;
      if (!changed) {
        const id = hash.digest('hex');
        const target = join(cache, id);
        await installSnapshot(stage, target, files);
        currentId = id;
        cachedSignature = before;
        return id;
      }
    } finally {
      await rm(stage, { recursive: true, force: true, maxRetries: 4, retryDelay: 90 });
    }
    if (attempt < 2) return snapshot(attempt + 1);
    throw new ApiError(503, 'The production files are being rebuilt. Reload when the build has finished.');
  }

  function current() {
    pending ??= snapshot().finally(() => { pending = undefined; });
    return pending;
  }
  async function archivedRoot(id) {
    const root = join(cache, validId(id));
    const canonical = await realpath(root).catch(() => undefined);
    const base = await realpath(cache).catch(() => undefined);
    if (!base || canonical !== join(base, id) || !await existingFile(root, 'index.html')) {
      throw new ApiError(404, 'This saved studio build is missing from the local release archive.');
    }
    return root;
  }
  async function page(requestedId) {
    const id = requestedId === null ? await current() : validId(requestedId);
    const root = await archivedRoot(id);
    const html = await readFile(join(root, 'index.html'), 'utf8');
    // Absolute Vite entry URLs also need a build prefix. Their relative module imports
    // then resolve within that release, including after a production rebuild.
    const tagged = html.replace(/\b(src|href)=(["'])\/(?!\/)/g, (_, attr, quote) => attr + '=' + quote + prefix + id + '/');
    return { id, html: tagged.replace(/<head\b[^>]*>/i, tag => tag + '<meta name="glyph-build" content="' + id + '">') };
  }
  function refererBuild(referer, origin) {
    try {
      const url = new URL(referer);
      if (url.origin !== origin) return null;
      const id = url.pathname.startsWith(prefix) ? url.pathname.slice(prefix.length).split('/')[0] : url.searchParams.get('build');
      return id && buildPattern.test(id) ? id : null;
    } catch { return null; }
  }
  async function asset(url, referer) {
    const explicit = url.pathname.startsWith(prefix);
    const parts = explicit ? url.pathname.slice(prefix.length).split('/') : [];
    const id = explicit ? validId(parts.shift() ?? '') : refererBuild(referer, url.origin);
    const name = assetName(explicit ? '/' + parts.join('/') : url.pathname);
    if (id) {
      const file = await existingFile(await archivedRoot(id), name);
      if (!file) throw new ApiError(404, 'This asset is missing from the saved studio build.');
      return { file, immutable: true };
    }
    const file = await existingFile(dist, name);
    if (file) return { file, immutable: name.startsWith('assets/') };
    if (name.startsWith('assets/')) {
      // Some Vite worker/preload URLs are absolute. A cached page can request its
      // old content-hashed URL without sending a referrer.
      const releases = await readdir(cache, { withFileTypes: true }).catch(() => []);
      for (const release of releases) {
        if (!release.isDirectory() || !buildPattern.test(release.name)) continue;
        const previous = await existingFile(join(cache, release.name), name);
        if (previous) return { file: previous, immutable: true };
      }
    }
    throw new ApiError(404, 'This studio asset is unavailable.');
  }
  return { current, page, asset };
}

