import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "vite";

test("media stays on a public visitor's device; the local studio detects its own service", async t => {
  const server = await createServer({
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  t.after(() => server.close());
  const { getExportMode } = await server.ssrLoadModule("/src/mediaService.ts");
  const { decodeFile } = await server.ssrLoadModule("/src/audio/pcm.ts");
  const calls = [];
  const location = new URL("https://teleprint.example");
  const originalLocation = Object.getOwnPropertyDescriptor(globalThis, "location");
  Object.defineProperty(globalThis, "location", { configurable: true, value: location });
  t.after(() => {
    if (originalLocation) Object.defineProperty(globalThis, "location", originalLocation);
    else delete globalThis.location;
  });
  t.mock.method(globalThis, "fetch", async (url, options) => {
    calls.push({ url, method: options.method ?? "GET" });
    return Response.json({ ready: true, decode: true, video: true });
  });
  assert.equal(await getExportMode(), "browser");
  await assert.rejects(decodeFile(new File(["audio"], "song.wav"), new AbortController().signal));
  assert.deepEqual(calls, []);
  location.hostname = "localhost";
  assert.deepEqual(await Promise.all([getExportMode(), getExportMode()]), ["local", "local"]);
  assert.deepEqual(calls, [{ url: "/api/health", method: "GET" }]);
  location.hostname = "teleprint.example";
  assert.equal(await getExportMode(), "browser");
  assert.equal(calls.length, 1);
});
