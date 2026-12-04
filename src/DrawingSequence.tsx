import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { getPreset, renderArt } from "./art";
import { getFrameSize, type FrameConfig } from "./export";
import { drawingDuration, drawingSeconds } from "./art/timing";
import { collectionStudies } from "./art/collections";
import { normalizeRevealStyle, printPasses } from "./art/reveal";
import { Icon } from "./Icons";
import { useLiveCanvas } from "./useLiveCanvas";

const passes: Record<string, string[]> = {
  ...Object.fromEntries(collectionStudies.map(study => [study.id, ["Blank frame", ...study.stages]])),
  jellyfish: [
    "Blank frame",
    "Bell contour",
    "Veil hatching",
    "Ribbon color",
    "Full drift",
  ],
  capybara: [
    "Blank frame",
    "Muzzle contour",
    "Coat texture",
    "Citrus color",
    "Floating bath",
  ],
  aurora: [
    "Blank frame",
    "Shoreline",
    "Light curtains",
    "Sky color",
    "Reflected light",
  ],
  rose: [
    "Blank frame",
    "Stem lines",
    "Petal folds",
    "Bloom color",
    "Dedication",
  ],
  eclipse: [
    "Blank frame",
    "Lunar limb",
    "Corona rays",
    "Solar color",
    "Contact light",
  ],
  koi: [
    "Blank frame",
    "Fish contours",
    "Scale texture",
    "Koi markings",
    "Crossing wakes",
  ],
  moth: [
    "Blank frame",
    "Wing outline",
    "Wing veins",
    "Wing markings",
    "Lamplight",
  ],
  tram: [
    "Blank frame",
    "Carriage lines",
    "Window forms",
    "Cabin color",
    "Wet rails",
  ],
  image: [
    "Blank frame",
    "First contour",
    "Light and shadow",
    "Local color",
    "Full image",
  ],
  castle: [
    "Blank frame",
    "Gate and towers",
    "Stone courses",
    "Window light",
    "Valley mist",
  ],
  knight: [
    "Blank frame",
    "Visor slit",
    "Armour plates",
    "Crimson mantle",
    "The vigil",
  ],
  whale: [
    "Blank frame",
    "Arched back",
    "Throat pleats",
    "Blue depths",
    "Surface light",
  ],
  orrery: [
    "Blank frame",
    "Central axis",
    "Orbital rings",
    "Enamel planets",
    "Clockwork",
  ],
  heron: [
    "Blank frame",
    "Bill and neck",
    "Wing feathers",
    "Marsh reeds",
    "Shallows",
  ],
  kiln: [
    "Blank frame",
    "Lip and foot",
    "Throwing rings",
    "Celadon glaze",
    "Kiln light",
  ],
  nautilus: [
    "Blank frame",
    "Inner whorl",
    "Chamber walls",
    "Shell pigments",
    "Nacre light",
  ],
  sail: [
    "Blank frame",
    "Lantern mast",
    "Hull and stays",
    "Signal red",
    "The swell",
  ],
};
const stops = [0, 0.23, 0.48, 0.75, 1];
const bounded = (value: number) => Math.min(1, Math.max(0, value));

export function DrawingSequence({
  config,
  suspended,
}: {
  config: FrameConfig;
  suspended: boolean;
}) {
  const rail = useRef<HTMLElement>(null);
  const sticky = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const [amount, setAmount] = useState(0);
  const [reduced, setReduced] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [still, setStill] = useState(false);
  const [playback, setPlayback] = useState<
    "scroll" | "playing" | "paused" | "complete"
  >("scroll");
  const manualPlay = useRef(false);
  const clock = useRef({ time: 0, last: 0 });
  const scorePose = useRef({ origin: 0, time: -1, scene: "" });
  const labels = printPasses(normalizeRevealStyle(config.revealStyle), config.revealReverse)
    ?? passes[config.id] ?? passes.image;
  const preset = getPreset(config.id);
  const [width, height] = getFrameSize(config.aspect);
  const openingSeconds = drawingDuration(config.duration, config.processingSpeed);
  const active = stops.reduce(
    (result, stop, i) => (amount + 0.005 >= stop ? i : result),
    0,
  );
  const bounds = useRef({ start: 0, end: 1 });
  const measure = useRef<() => void>(() => {});
  const commit = (fraction: number) => {
    progress.current = bounded(fraction);
    setAmount(Math.round(progress.current * 100) / 100);
    requestPaint();
  };
  useEffect(() => {
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const changed = () => {
      setReduced(preference.matches);
      if (preference.matches) {
        manualPlay.current = false;
        setPlayback("scroll");
      }
    };
    const resetFrameClock = () => { clock.current.last = 0; };
    preference.addEventListener("change", changed);
    document.addEventListener("visibilitychange", resetFrameClock);
    return () => {
      preference.removeEventListener("change", changed);
      document.removeEventListener("visibilitychange", resetFrameClock);
    };
  }, []);
  useEffect(() => {
    if (reduced) return;
    const section = rail.current!,
      panel = sticky.current!;
    const updateBounds = () => {
      const top = section.getBoundingClientRect().top + window.scrollY;
      const offset = parseFloat(getComputedStyle(panel).top) || 0;
      const start = top - offset;
      bounds.current = {
        start,
        end: Math.max(
          start + 1,
          Math.min(
            top + section.offsetHeight - panel.offsetHeight - offset,
            document.documentElement.scrollHeight - innerHeight,
          ),
        ),
      };
    };
    const update = () => {
      const { start, end } = bounds.current;
      commit((window.scrollY - start) / (end - start));
    };
    const scrolled = () => {
      manualPlay.current = false;
      setPlayback("scroll");
      update();
    };
    measure.current = () => {
      updateBounds();
      if (!manualPlay.current) update();
    };
    measure.current();
    const size = new ResizeObserver(measure.current);
    size.observe(section);
    size.observe(document.body);
    window.addEventListener("scroll", scrolled, { passive: true });
    window.addEventListener("resize", measure.current);
    return () => {
      size.disconnect();
      window.removeEventListener("scroll", scrolled);
      window.removeEventListener("resize", measure.current);
    };
  }, [reduced]);
  function go(fraction: number) {
    manualPlay.current = false;
    setPlayback("scroll");
    if (!reduced) {
      measure.current();
      const { start, end } = bounds.current;
      window.scrollTo({
        top: start + (end - start) * fraction,
        behavior: "instant",
      });
    }
    commit(fraction);
  }
  function playSequence() {
    manualPlay.current = true;
    if (playback === "playing") {
      setPlayback("paused");
      setStill(true);
    } else {
      if (playback !== "paused" || progress.current >= 1) commit(0);
      clock.current.last = 0;
      setStill(false);
      setPlayback("playing");
    }
  }
  const previous = useRef<{
    config: FrameConfig;
    motion: number;
    fraction: number;
  } | null>(null);
  const { canvas, error, requestPaint } = useLiveCanvas(
    (surface, now, resized) => {
      const state = clock.current;
      const delta = state.last && !resized ? (now - state.last) / 1000 : 0;
      if (!still && !reduced) state.time += Math.min(0.125, delta);
      state.last = now;
      if (!reduced && playback === "playing" && manualPlay.current) {
        commit(progress.current + delta / openingSeconds);
        if (progress.current >= 1) setPlayback("complete");
      }
      const fraction = progress.current;
      if (
        !resized &&
        previous.current?.config === config &&
        previous.current.motion === state.time &&
        previous.current.fraction === fraction
      )
        return;
      const formationTime = fraction * drawingSeconds;
      const timelineTime = fraction * openingSeconds;
      const hasScore = config.inkScore?.enabled && config.inkScore.cues.length > 0;
      if (hasScore && (scorePose.current.time !== timelineTime || scorePose.current.scene !== config.id)) {
        // Seek to the cue's original pose. The study can then breathe while a pass is held.
        scorePose.current = { origin: state.time, time: timelineTime, scene: config.id };
      } else if (!hasScore) {
        scorePose.current.time = -1;
      }
      renderArt(surface, {
        ...config,
        time: hasScore ? timelineTime + (state.time - scorePose.current.origin) : state.time,
        inkScoreTime: timelineTime,
        formationTime,
        values: config.valuesAt?.(timelineTime) ?? config.values,
        audio: config.audioAt?.(timelineTime),
      });
      previous.current = { config, motion: state.time, fraction };
    },
    { fps: 30, playing: !reduced && (!still || playback === "playing"), suspended },
  );
  return (
    <section
      id="drawing-sequence"
      tabIndex={-1}
      ref={rail}
      className="sequence-rail"
      aria-labelledby="sequence-heading"
    >
      <div ref={sticky} className="sequence-sticky">
        <div className="sequence-heading">
          <div>
            <p className="section-kicker">{preset.name}</p>
            <h2 id="sequence-heading">Drawing sequence</h2>
          </div>
          <div className="sequence-tools">
            <p className="sequence-instruction">
              {reduced
                ? "Select a pass or drag the slider to inspect the drawing."
                : "Scroll through the drawing or drag the slider to a detail."}
            </p>
            {!reduced && (
              <button className="outline sequence-play" onClick={playSequence}>
                <Icon
                  name={playback === "playing" ? "pause" : "play"}
                  size={13}
                />
                {playback === "playing"
                  ? "Pause sequence"
                  : playback === "paused"
                    ? "Resume sequence"
                    : "Play sequence"}
              </button>
            )}
          </div>
        </div>
        <div className="sequence-deck">
          <div
            className={
              "sequence-screen" + (config.id === "image" ? " image-mat" : "")
            }
            style={{ "--frame-ratio": width / height } as CSSProperties}
          >
            <canvas
              ref={canvas}
              aria-label={preset.name + " drawing sequence"}
            />
            {error && (
              <span role="alert" className="stage-error">
                {error}
              </span>
            )}
          </div>
          <div className="sequence-control">
            <div className="sequence-cue-title">
              <Icon name="film" size={16} />
              <span>Drawing passes</span>
            </div>
            <div
              className="sequence-passes"
              role="group"
              aria-label="Drawing passes"
            >
              {labels.map((label, i) => (
                <button
                  key={i}
                  aria-pressed={active === i}
                  data-complete={i < active || undefined}
                  onClick={() => go(stops[i])}
                >
                  <span className="pass-index" aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span>{label}</span>
                </button>
              ))}
            </div>
            <label className="sequence-mobile-pass">
              Drawing pass
              <select
                value={active}
                onChange={(event) => go(stops[Number(event.target.value)])}
              >
                {labels.map((label, i) => (
                  <option key={label} value={i}>
                    {String(i + 1).padStart(2, "0")} · {label}
                  </option>
                ))}
              </select>
            </label>
            <div className="sequence-position">
              <input
                className="sequence-scrub"
                type="range"
                min="0"
                max="100"
                value={Math.round(amount * 100)}
                aria-label="Scrub drawing sequence"
                aria-valuetext={Math.round(amount * 100) + "% · " + labels[active]}
                style={{ "--drawing-progress": amount * 100 + "%" } as CSSProperties}
                onChange={(event) => {
                  manualPlay.current = true;
                  setPlayback("paused");
                  commit(event.currentTarget.valueAsNumber / 100);
                }}
              />
              <output aria-label="Drawing progress" aria-live="off">
                {String(Math.round(amount * 100)).padStart(2, "0")}%
              </output>
              {!reduced && (
                <button
                  className="icon-button"
                  aria-label={
                    still ? "Resume study motion" : "Pause study motion"
                  }
                  title={still ? "Resume study motion" : "Pause study motion"}
                  onClick={() => {
                    if (playback === "playing") setPlayback("paused");
                    setStill(!still);
                  }}
                >
                  <Icon name={still ? "play" : "pause"} size={15} />
                </button>
              )}
            </div>
          </div>
        </div>
        <a href="#studio" className="return-link">
          Return to workspace <span aria-hidden="true">↑</span>
        </a>
      </div>
    </section>
  );
}
