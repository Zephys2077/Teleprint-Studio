import { useLayoutEffect, useRef, useState } from "react";

type Draw = (
  canvas: HTMLCanvasElement,
  timestamp: number,
  resized: boolean,
) => void;

/** Keep the backing store on the physical pixel grid and stop work offscreen. */
export function useLiveCanvas(draw: Draw, { fps, playing, suspended = false }: {
  fps: number;
  playing: boolean;
  suspended?: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef(draw);
  latest.current = draw;
  const [error, setError] = useState("");
  const lastError = useRef("");
  const wake = useRef<(() => void) | null>(null);
  useLayoutEffect(() => {
    const surface = canvas.current;
    if (!surface || suspended) return;
    let frame = 0,
      visible = false,
      nextPaint = 0,
      dirty = true;
    let width = 0,
      height = 0,
      density = 0;
    const interval = 1000 / fps;
    function schedule() {
      if (visible && !document.hidden && !frame)
        frame = requestAnimationFrame(paint);
    }
    wake.current = schedule;
    function paint(now: number) {
      frame = 0;
      if (!surface || !visible || document.hidden) return;
      const ratio = window.devicePixelRatio || 1;
      if (
        width &&
        height &&
        (!playing || dirty || density !== ratio || now >= nextPaint - 0.5)
      ) {
        const w = Math.max(1, Math.round(width * ratio)),
          h = Math.max(1, Math.round(height * ratio));
        if (surface.width !== w) {
          surface.width = w;
          dirty = true;
        }
        if (surface.height !== h) {
          surface.height = h;
          dirty = true;
        }
        const restartClock =
          dirty || density !== ratio || now >= nextPaint + interval;
        density = ratio;
        try {
          latest.current(surface, now, dirty);
          if (lastError.current) {
            setError("");
            lastError.current = "";
          }
        } catch (reason) {
          const message =
            reason instanceof Error
              ? reason.message
              : "The preview could not be drawn.";
          if (message !== lastError.current) {
            lastError.current = message;
            setError(message);
          }
        }
        dirty = false;
        nextPaint = (restartClock ? now : nextPaint) + interval;
      }
      if (playing) schedule();
    }
    const size = new ResizeObserver(([entry]) => {
      width = entry.contentRect.width;
      height = entry.contentRect.height;
      dirty = true;
      schedule();
    });
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) {
        dirty = true;
        schedule();
      }
    });
    try { size.observe(surface, { box: "device-pixel-content-box" }); }
    catch { size.observe(surface); }
    visibility.observe(surface);
    window.addEventListener("resize", schedule);
    document.addEventListener("visibilitychange", schedule);
    return () => {
      size.disconnect();
      visibility.disconnect();
      window.removeEventListener("resize", schedule);
      document.removeEventListener("visibilitychange", schedule);
      cancelAnimationFrame(frame);
      wake.current = null;
    };
  }, [fps, suspended, playing]);
  // A paused compositor only needs a frame after its inputs, bounds or visibility change.
  useLayoutEffect(() => { if (!playing) wake.current?.(); });
  return { canvas, error, requestPaint: () => wake.current?.() };
}
