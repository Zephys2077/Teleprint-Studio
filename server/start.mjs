import http from 'node:http';
import { createReadStream, createWriteStream } from 'node:fs';
import { mkdtemp, stat, rm, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { ApiError, MAX_TRACK_BYTES, findMediaTools, decodeTrack, prepareSoundtrack, createEncoder } from './media.mjs';
import { createReleaseStore } from './releases.mjs';

const dist = resolve(dirname(fileURLToPath(import.meta.url)), '../dist');
const releases = createReleaseStore(dist, resolve(dist, '../.studio/releases'));
const sizes = { portrait: [1080, 1920], landscape: [1920, 1080], square: [1080, 1080] };
const jobs = new Map();
let decoding = 0;
let reserving = 0;
const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

function json(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

async function body(req, limit) {
  if (Number(req.headers['content-length']) > limit) throw new ApiError(413, 'This request exceeds the supported size.');
  const pieces = [];
  let bytes = 0;
  for await (const chunk of req) {
    bytes += chunk.length;
    if (bytes > limit) throw new ApiError(413, 'This request exceeds the supported size.');
    pieces.push(chunk);
  }
  return Buffer.concat(pieces, bytes);
}

async function upload(req, file, limit) {
  if (Number(req.headers['content-length']) > limit) throw new ApiError(413, 'This audio file exceeds the supported size.');
  let bytes = 0;
  await pipeline(req, new Transform({
    transform(chunk, _encoding, callback) {
      bytes += chunk.length;
      if (bytes > limit) callback(new ApiError(413, 'This audio file exceeds the supported size.'));
      else callback(null, chunk);
    },
  }), createWriteStream(file, { flags: 'wx' }));
  if (bytes === 0) throw new ApiError(400, 'Choose a nonempty audio file.');
}

async function fileResponse(res, file, type, filename) {
  const info = await stat(file);
  res.writeHead(200, {
    'Content-Type': type,
    'Content-Length': info.size,
    'Cache-Control': 'no-store',
    ...(filename ? { 'Content-Disposition': 'attachment; filename="' + filename + '"' } : {}),
  });
  await pipeline(createReadStream(file), res);
}

async function clean(job) {
  if (job.cleaning) return job.cleaning;
  jobs.delete(job.id);
  job.controller.abort();
  const process = job.process;
  process?.child.stdin?.destroy();
  process?.child.kill();
  job.cleaning = (async () => {
    await process?.completed.catch(() => {});
    await rm(job.dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 120 });
  })();
  return job.cleaning;
}

function options(data) {
  if (!data || !Object.hasOwn(sizes, data.aspect) || ![30, 60].includes(data.fps)
    || !Number.isFinite(data.duration) || data.duration <= 0 || data.duration > 600) {
    throw new ApiError(400, 'Choose a valid layout, 30 or 60 fps and a duration of up to ten minutes.');
  }
  const frameCount = Math.max(1, Math.round(data.duration * data.fps));
  const audio = data.audio;
  if (audio && (!Number.isFinite(audio.trimStart) || !Number.isFinite(audio.trimEnd)
    || !Number.isFinite(audio.offset) || audio.trimStart < 0 || audio.trimEnd <= audio.trimStart
    || audio.trimEnd > 3601 || Math.abs(audio.offset) > 4200 || typeof audio.loop !== 'boolean')) {
    throw new ApiError(400, 'The soundtrack trim or timeline offset is invalid.');
  }
  return { size: sizes[data.aspect], fps: data.fps, duration: frameCount / data.fps, frameCount, audio };
}

async function handleExport(req, res, path) {
  if (path === '/api/exports' && req.method === 'POST') {
    const raw = await body(req, 8192);
    let data;
    try { data = JSON.parse(raw.toString('utf8')); } catch { throw new ApiError(400, 'Send valid export settings.'); }
    const config = options(data);
    if (jobs.size + reserving >= 2) throw new ApiError(429, 'Two exports are already running. Finish or cancel one first.');
    reserving++;
    try {
      if (!(await findMediaTools()).encoder) throw new ApiError(503, 'H.264/AAC encoding is unavailable. Install the packaged FFmpeg dependency or configure FFMPEG_PATH.');
      const id = randomUUID();
      const dir = await mkdtemp(join(tmpdir(), 'ascii-studio-export-'));
      jobs.set(id, { ...config, id, dir, count: 0, uploaded: false, updated: Date.now(), busy: false, controller: new AbortController() });
      return json(res, 201, { id, frameCount: config.frameCount });
    } finally {
      reserving--;
    }
  }
  const match = /^\/api\/exports\/([a-f0-9-]{36})(?:\/(audio|frames|finish)(?:\/(\d+))?)?$/.exec(path);
  if (!match || !jobs.has(match[1])) throw new ApiError(404, 'This export has ended. Start a new export.');
  const job = jobs.get(match[1]);
  if (req.method === 'DELETE' && !match[2]) {
    await clean(job);
    return json(res, 200, { cancelled: true });
  }
  if (req.method !== 'POST') throw new ApiError(405, 'Unsupported export method.');
  if (job.busy) throw new ApiError(409, 'Wait for the current frame or audio upload.');
  job.busy = true;
  job.updated = Date.now();
  try {
    if (match[2] === 'audio' && !match[3] && job.audio && !job.uploaded && job.count === 0) {
      const path = join(job.dir, 'source.wav');
      try {
        await upload(req, path, MAX_TRACK_BYTES);
        await prepareSoundtrack(path, join(job.dir, 'timeline.pcm'), job.audio, job.duration, job.controller.signal);
      } finally { await unlink(path).catch(() => {}); }
      job.uploaded = true;
      return json(res, 200, { uploaded: true });
    }
    if (match[2] === 'frames' && match[3] !== undefined) {
      if (Number(match[3]) !== job.count || job.count >= job.frameCount) throw new ApiError(409, 'The frame is out of sequence.');
      if (job.audio && !job.uploaded) throw new ApiError(409, 'Upload the selected soundtrack before sending frames.');
      const frame = await body(req, 16 * 1024 * 1024);
      if (frame.length < 33 || !frame.subarray(0, 8).equals(pngSignature) || frame.toString('ascii', 12, 16) !== 'IHDR'
        || frame.readUInt32BE(16) !== job.size[0] || frame.readUInt32BE(20) !== job.size[1]) {
        throw new ApiError(422, 'The rendered PNG does not match the selected output size.');
      }
      if (job.controller.signal.aborted) throw new ApiError(409, 'The export was cancelled.');
      if (!job.process) job.process = await createEncoder(job);
      if (job.controller.signal.aborted) { job.process.child.kill(); throw new ApiError(409, 'The export was cancelled.'); }
      await new Promise((resolveWrite, reject) => job.process.child.stdin.write(frame, (error) => error ? reject(error) : resolveWrite()));
      job.count++;
      return json(res, 200, { frame: job.count });
    }
    if (match[2] === 'finish' && !match[3]) {
      if (!job.process || job.count !== job.frameCount) throw new ApiError(409, 'All requested frames must arrive before encoding can finish.');
      // The MP4 contains a seekable fast-start header only after the process exits.
      job.process.child.stdin.end();
      await job.process.completed;
      await fileResponse(res, join(job.dir, 'movie.mp4'), 'video/mp4', 'ascii-studio.mp4');
      await clean(job);
      return;
    }
    throw new ApiError(400, 'Invalid export operation.');
  } catch (error) {
    if (!(error instanceof ApiError) || ![400, 409, 422].includes(error.status)) {
      await clean(job);
    }
    throw error;
  } finally {
    job.busy = false;
    job.updated = Date.now();
  }
}

async function decode(req, res) {
  if (decoding >= 2) throw new ApiError(429, 'Another audio file is being processed. Try again in a moment.');
  decoding++;
  let dir;
  const controller = new AbortController();
  const stopped = () => { if (!res.writableFinished) controller.abort(); };
  res.once('close', stopped);
  try {
    dir = await mkdtemp(join(tmpdir(), 'ascii-studio-audio-'));
    const input = join(dir, 'track');
    const output = join(dir, 'decoded.wav');
    await upload(req, input, MAX_TRACK_BYTES);
    await decodeTrack(input, output, controller.signal);
    await fileResponse(res, output, 'audio/wav');
  } finally {
    res.off('close', stopped);
    decoding--;
    if (dir) await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 120 });
  }
}

const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.ico': 'image/x-icon' };
async function staticFile(req, res, url) {
  if (!['GET', 'HEAD'].includes(req.method)) throw new ApiError(405, 'Unsupported method.');
  if (url.pathname === '/' || url.pathname === '/index.html') {
    const requested = url.searchParams.get('build');
    try {
      const { html, id } = await releases.page(requested);
      res.writeHead(200, { 'Content-Type': mime['.html'], 'Cache-Control': 'no-cache', 'X-Glyph-Build': id });
      return res.end(req.method === 'HEAD' ? undefined : html);
    } catch (error) {
      if (error.code === 'ENOENT') throw new ApiError(404, 'Build the production app with npm run build first.');
      if (requested !== null && [400, 404].includes(error.status)) {
        res.writeHead(error.status, { 'Content-Type': mime['.html'], 'Cache-Control': 'no-store' });
        const page = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Saved build unavailable · Teleprint Studio</title>
  <style>
    html { background: #151924; color: #ece8d9; font: 17px/1.5 Arial, sans-serif; }
    main { max-width: 40rem; margin: 12vh auto; padding: 2rem; }
    h1 { font-size: clamp(2rem, 6vw, 3rem); line-height: 1.05; letter-spacing: -.04em; }
    p { max-width: 34rem; }
    a { color: inherit; text-underline-offset: .25em; }
    header { color: #94ecc5; border-bottom: 1px solid; padding-bottom: 1rem; font-weight: bold; }
  </style>
</head>
<body><main>
  <header>Teleprint Studio</header>
  <h1>Saved build unavailable</h1>
  <p>This renderer could not be found in the local release archive. Open the current studio to inspect the project or use its current preset revision.</p>
  <a href="/">Open current studio</a>
</main></body>
</html>`;
        return res.end(req.method === 'HEAD' ? undefined : page);
      }
      // Still serve the current app if storage is read-only. Historical build
      // requests must always resolve to their exact archived files.
      if (requested !== null || !['EPERM', 'EACCES', 'EROFS', 'ENOSPC'].includes(error.code)) throw error;
      url.pathname = '/index.html';
      res.setHeader('X-Glyph-Archive', 'unavailable');
    }
  }
  const { file, immutable } = await releases.asset(url, req.headers.referer);
  const headers = { 'Content-Type': mime[extname(file)] || 'application/octet-stream', 'Cache-Control': immutable ? 'public, max-age=31536000, immutable' : 'no-cache' };
  res.writeHead(200, headers);
  if (req.method === 'HEAD') return res.end();
  await pipeline(createReadStream(file), res);
}

function localHostname(hostname) {
  return ['127.0.0.1', 'localhost', '[::1]'].includes(hostname);
}
const server = http.createServer(async (req, res) => {
  try {
    const base = new URL('http://' + req.headers.host);
    if (!localHostname(base.hostname)) throw new ApiError(403, 'Open the local studio on localhost.');
    const url = new URL(req.url, base);
    if (url.pathname.startsWith('/api/')) {
      if (req.headers.origin && !localHostname(new URL(req.headers.origin).hostname)) throw new ApiError(403, 'Open this request from the local studio.');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      if (url.pathname === '/api/health' && req.method === 'GET') {
        const media = await findMediaTools();
        return json(res, 200, { ready: true, decode: Boolean(media.decoder), video: Boolean(media.encoder) });
      }
      if (url.pathname === '/api/decode' && req.method === 'POST') return await decode(req, res);
      if (url.pathname.startsWith('/api/exports')) return await handleExport(req, res, url.pathname);
      throw new ApiError(404, 'Unknown media operation.');
    }
    await staticFile(req, res, url);
  } catch (error) {
    if (!res.headersSent && !res.destroyed) json(res, error.status || 500, { error: error.status ? error.message : 'The media operation failed. ' + error.message });
    else if (!res.destroyed && !res.writableEnded) res.destroy();
  }
});

const reaper = setInterval(() => {
  for (const job of jobs.values()) {
    if (!job.busy && Date.now() - job.updated > 120_000) clean(job).catch(() => {});
  }
}, 30_000);
reaper.unref();
server.requestTimeout = 30 * 60_000;
const port = Number(process.env.PORT || process.env.STUDIO_PORT || 4178);
server.on('error', (error) => { console.error('Local studio service:', error.message); process.exitCode = 1; });
server.listen(port, '127.0.0.1', () => console.log('Teleprint Studio is listening on http://127.0.0.1:' + server.address().port));
async function shutdown() {
  clearInterval(reaper);
  server.close();
  await Promise.allSettled(Array.from(jobs.values(), clean));
  process.exit();
}
process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);

