import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createServer } from "vite";

let server, actionCue, sceneDirections, presets, drawingDuration;
before(async () => {
  server = await createServer({
    mode: "test",
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  ({ actionCue, sceneDirections } =
    await server.ssrLoadModule("/src/actionCues.ts"));
  ({ presets } = await server.ssrLoadModule("/src/art/presets.ts"));
  ({ drawingDuration } = await server.ssrLoadModule("/src/art/timing.ts"));
});
after(() => server?.close());

test("each factory scene has a visible action and a real audio target", () => {
  for (const p of presets.filter((preset) => preset.id !== "image")) {
    const values = Object.fromEntries(
      p.controls.map((ctrl) => [ctrl.key, ctrl.default]),
    );
    const cue = actionCue(p.id, values, 8, 20, 6, 30);
    assert.equal(cue.status, "ready", p.name);
    assert.ok(
      cue.event >= 6 && cue.start <= cue.event && cue.event < cue.end,
      p.name,
    );
    assert.ok(
      p.controls.some(
        (ctrl) => ctrl.key === sceneDirections[p.id].sound.target,
      ),
      p.name,
    );
    for (const duration of [1, 2.57, 4, 8.01, 16, 120]) {
      for (const fps of [30, 60]) {
        const short = actionCue(
          p.id,
          values,
          8,
          duration,
          drawingDuration(duration, 0.5),
          fps,
        );
        assert.ok(
          short.start >= 0 && short.end <= duration && short.end > short.start,
          p.name,
        );
        assert.ok(
          Math.abs(Math.round(short.start * fps) - short.start * fps) < 1e-8,
          p.name,
        );
        assert.ok(
          Math.abs(short.end - short.start - Math.min(duration, 3)) < 1e-8,
          p.name,
        );
      }
    }
  }
});

test("a proof identifies when only the lead-in fits or an action has been disabled", () => {
  const cue = actionCue("castle", {}, 8, 2, 1.6, 30);
  assert.equal(cue.status, "lead-in");
  assert.deepEqual([cue.start, cue.end], [0, 2]);
  assert.equal(actionCue("kiln", { wheel: 0 }, 8, 20, 6, 30), undefined);
  assert.equal(actionCue("rose", { drift: 0 }, 8, 20, 6, 30), undefined);
  assert.equal(actionCue("koi", { wake: 0 }, 8, 20, 6, 30), undefined);
  assert.equal(actionCue("image", {}, 8, 20, 6, 30), undefined);
});

test("cue follows an audio-modulated clock and proof uses the same source frames", () => {
  const cue = actionCue("tram", { speed: 55 }, 8, 20, 6, 60, {
    target: "speed",
    at: () => ({ speed: 44 }),
  });
  assert.ok(Math.abs(cue.event - (8.1 * 55) / 44) <= 1 / 60);
  assert.equal(cue.status, "ready");
  const frame = Math.round((cue.event - cue.start) * 60);
  assert.ok(Math.abs(cue.start + frame / 60 - cue.event) < 1e-8);
});

test("the next koi contact is the same for a still envelope and an unmapped take", () => {
  const v = { speed: 103, tail: 65, separate: 62, wake: 60 };
  const direct = actionCue("koi", v, 8, 20, 6, 60);
  const mapped = actionCue("koi", v, 8, 20, 6, 60, { target: "wake", at: () => v });
  assert.deepEqual(mapped, direct);
  assert.equal(direct.status, "ready");
});
