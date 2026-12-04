import { fileURLToPath } from 'node:url';
import { createReleaseStore } from './releases.mjs';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const cache = fileURLToPath(new URL('../.studio/releases/', import.meta.url));
const store = createReleaseStore(dist, cache);
try {
  const revision = await store.current();
  console.log('Archived production renderer ' + revision);
} catch (error) {
  if (!['EPERM', 'EACCES', 'EROFS', 'ENOSPC'].includes(error.code)) throw error;
  console.warn('The current build is ready. Unable to archive the renderer: ' + error.message);
}

