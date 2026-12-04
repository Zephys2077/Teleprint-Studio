import { hash } from "./art/grid";
import { koiPadSignal, koiWakeCue } from "./art/scenes/koi";
import { foxPrintCycle } from "./art/scenes/foxTracks";
import type { Feature } from "./audio/model";
import { timedStudies, collectionLeadIn } from "./art/collections";

type Values = Record<string, number>;
type Cycle = readonly [first: number, period: number];
interface Direction {
  title: string;
  cycle: Cycle | ((values: Values, seed: number) => Cycle | null);
  timingControls?: string[];
  sound: {
    feature: Feature;
    target: string;
    depth: number;
    description: string;
  };
}

export const sceneDirections: Partial<Record<string, Direction>> = {
  ...Object.fromEntries(timedStudies.map((study) => [study.id, study.action])),
  waterSteps: {
    title: "First spill", cycle: [8.65, 10],
    sound: { feature: "bass", target: "sluice", depth: 0.21, description: "Open the sluice a little wider on the low notes." },
  },
  kitchenWaltz: {
    title: "The heel turns", cycle: [2, 6],
    sound: { feature: "mid", target: "apronSwing", depth: 0.2, description: "Let the apron swing farther as the music fills out." },
  },
  firstPull: {
    title: "Ears lift free", cycle: [8.3, 12],
    sound: { feature: "treble", target: "coverage", depth: 0.12, description: "Bring out ink in the hare’s coat on bright notes." },
  },
  meteorOrchard: {
    title: "The train hangs", cycle: [8.55, 10],
    sound: { feature: "treble", target: "persistence", depth: 0.17, description: "Let the meteor’s pale train linger in the upper frequencies." },
  },
  indigoLoom: {
    title: "One pick seats", cycle: (v) => [80 / v.pace, 400 / v.pace], timingControls: ["pace"],
    sound: { feature: "mid", target: "pace", depth: 0.14, description: "Carry the shuttle across the warp with the midrange." },
  },
  starlingFold: {
    title: "The seam opens", cycle: [8.8, 12],
    sound: { feature: "bass", target: "spread", depth: 0.18, description: "Open the spacing between birds as the bass rises." },
  },
  secondCup: {
    title: "The saucer slides", cycle: [3.8, 6],
    sound: { feature: "bass", target: "pourStrength", depth: 0.16, description: "Thicken the stream of tea on low notes." },
  },
  duneLace: {
    title: "The lip gives", cycle: [8.3, 11],
    sound: { feature: "bass", target: "gust", depth: 0.22, description: "Lift more grains across the ridge on a bass swell." },
  },
  foxTracks: {
    title: "The second paw", cycle: foxPrintCycle, timingControls: ["strideLength"],
    sound: { feature: "mid", target: "snowSoftness", depth: 0.17, description: "Soften the snow around the fox’s tracks with the midrange." },
  },
  rosin: {
    title: "The return stroke", cycle: [1.5, 3],
    sound: { feature: "treble", target: "stringResponse", depth: 0.19, description: "Catch the upper notes in the string under the bow." },
  },
  glasshouse: {
    title: "Two drops meet", cycle: [8.7, 11],
    sound: { feature: "treble", target: "rain", depth: 0.14, description: "Gather more rain on the glass during bright passages." },
  },
  silkKite: {
    title: "The line catches", cycle: [8.6, 12],
    sound: { feature: "bass", target: "slack", depth: 0.16, description: "Feed a little more line from the reel on low notes." },
  },
  capybara: {
    title: "Chin meets the water",
    cycle: [7.6, 11.4],
    sound: {
      feature: "mid",
      target: "ripple",
      depth: 0.18,
      description: "Bring out the ripples under the capybara’s chin.",
    },
  },
  jellyfish: {
    title: "Bell pushes off",
    cycle: (v) => [0, 1 / v.rate],
    timingControls: ["rate"],
    sound: {
      feature: "bass",
      target: "thrust",
      depth: 0.24,
      description: "Give the bell a stronger push on bass accents.",
    },
  },
  aurora: {
    title: "Fold crosses the curtain",
    cycle: [9, 19],
    sound: {
      feature: "mid",
      target: "height",
      depth: 0.16,
      description: "Lift the curtain of light as the midrange builds.",
    },
  },
  rose: {
    title: "Petal touches the wrapper",
    cycle: (v) => (v.drift > 0 ? [11.9, 18] : null),
    timingControls: ["drift"],
    sound: {
      feature: "treble",
      target: "drift",
      depth: 0.16,
      description: "Let bright notes carry the loose petal farther.",
    },
  },
  eclipse: {
    title: "Daylight returns",
    cycle: (v) => [
      8.8 +
        (19.2 / (2 * Math.PI)) *
          Math.asin(1.65 / (2.6 + (100 - v.coverage) * 0.105)) +
        0.3,
      19.2,
    ],
    timingControls: ["coverage"],
    sound: {
      feature: "level",
      target: "corona",
      depth: 0.18,
      description: "Bring out the corona as the music swells.",
    },
  },
  koi: {
    title: "Wake reaches the pad",
    cycle: koiWakeCue,
    timingControls: ["speed", "wake", "separate", "tail"],
    sound: {
      feature: "bass",
      target: "wake",
      depth: 0.24,
      description: "Widen the wake left by each passing fish.",
    },
  },
  moth: {
    title: "Moth brakes at the lamp",
    cycle: [8.2, 14.6],
    sound: {
      feature: "treble",
      target: "spread",
      depth: 0.17,
      description: "Open the moth’s wings on the bright notes.",
    },
  },
  tram: {
    title: "Passenger boards",
    cycle: (v) => [(8.1 * 55) / v.speed, (18 * 55) / v.speed],
    timingControls: ["speed"],
    sound: {
      feature: "mid",
      target: "warmth",
      depth: 0.2,
      description: "Warm the carriage windows as the passenger boards.",
    },
  },
  castle: {
    title: "Lantern enters the gate",
    cycle: [9.8, 20],
    sound: {
      feature: "level",
      target: "windows",
      depth: 0.2,
      description: "Bring the stair windows up with a swell in the track.",
    },
  },
  knight: {
    title: "Moth lands on the glove",
    cycle: [7.8, 15.8],
    sound: {
      feature: "treble",
      target: "gleam",
      depth: 0.2,
      description: "Catch the high notes in the knight’s visor.",
    },
  },
  whale: {
    title: "Calf catches its mother",
    timingControls: ["glide"],
    cycle: (v, seed) => {
      const rate = 0.13 + v.glide * 0.0052;
      return [(4.68 - hash(2, 7, seed) * 1.2) / rate, (2 * Math.PI) / rate];
    },
    sound: {
      feature: "bass",
      target: "fins",
      depth: 0.2,
      description: "Deepen the sweep of the fins on low notes.",
    },
  },
  orrery: {
    title: "Escapement releases",
    cycle: (v) => [0, Math.PI / (1.75 + v.period * 0.017)],
    timingControls: ["period"],
    sound: {
      feature: "onset",
      target: "polish",
      depth: 0.18,
      description: "Catch each attack in the polished brass.",
    },
  },
  heron: {
    title: "Rear foot touches down",
    cycle: (_v, seed) => [9.95 - 0.75 * hash(2, 8, seed), 12.8],
    sound: {
      feature: "mid",
      target: "water",
      depth: 0.22,
      description: "Bring out the rings around the planted foot.",
    },
  },
  kiln: {
    title: "Blossom crosses the light",
    cycle: (v) => (v.wheel > 0 ? [8.8, (17.6 * 46) / v.wheel] : null),
    timingControls: ["wheel"],
    sound: {
      feature: "bass",
      target: "fire",
      depth: 0.2,
      description: "Lift the furnace light against the turning glaze.",
    },
  },
  nautilus: {
    title: "Shell coasts back",
    cycle: [5.15, 7.8],
    sound: {
      feature: "mid",
      target: "tide",
      depth: 0.16,
      description: "Carry a band of light across the shell.",
    },
  },
  sail: {
    title: "Crest lifts the bow",
    cycle: [9.3, 14],
    sound: {
      feature: "bass",
      target: "swell",
      depth: 0.2,
      description: "Raise the passing crest on the bass pulse.",
    },
  },
};

export interface ActionCue {
  title: string;
  event: number;
  start: number;
  end: number;
  status: "ready" | "drawing" | "lead-in";
}

export function actionCue(
  id: string,
  values: Values,
  seed: number,
  duration: number,
  opening: number,
  fps: number,
  modulation?: { target: string; at(t: number): Values },
): ActionCue | undefined {
  const direction = sceneDirections[id];
  if (!direction) return;
  const cycle =
    typeof direction.cycle === "function"
      ? direction.cycle(values, seed)
      : direction.cycle;
  const lead = 1.15;
  const frames = Math.max(1, Math.round(duration * fps));
  const lastFrame = (frames - 1) / fps;
  const leadIn = collectionLeadIn(id, duration);
  const visible = opening * 0.02 + 1 / fps;
  let event = Infinity;
  const timingModulation = modulation && direction.timingControls?.includes(modulation.target)
    ? modulation : undefined;
  if (id === "koi" && !cycle && !timingModulation) return;
  if (
    (timingModulation || id === "koi") &&
    typeof direction.cycle === "function"
  ) {
    // Both koi disturb the same pad. Follow the rendered wave, including changes from the soundtrack.
    let lastPhase: number | undefined,
      firstAfterOpening: number | undefined,
      lastDuringDrawing: number | undefined;
    let canMove = false;
    for (let frame = 0; frame < frames; frame++) {
      const t = frame / fps;
      const current = timingModulation ? timingModulation.at(t) : values;
      let phase: number, crossed: boolean;
      if (id === "koi") {
        if (current.wake <= 0) {
          lastPhase = undefined;
          continue;
        }
        phase = koiPadSignal(current, seed, t);
        crossed = lastPhase !== undefined && lastPhase < 0 && phase >= 0;
      } else {
        const pose = direction.cycle(current, seed);
        if (!pose) {
          lastPhase = undefined;
          continue;
        }
        phase = (t - pose[0]) / pose[1];
        crossed =
          lastPhase !== undefined &&
          Math.max(phase, lastPhase) >= 0 &&
          Math.floor(phase) !== Math.floor(lastPhase);
      }
      canMove = true;
      lastPhase = phase;
      if (!crossed || t < visible) continue;
      if (t >= opening + lead) {
        event = t;
        break;
      }
      if (t >= opening) firstAfterOpening ??= t;
      else lastDuringDrawing = t;
    }
    if (!canMove) return;
    if (!Number.isFinite(event))
      event = firstAfterOpening ?? lastDuringDrawing ?? Infinity;
  } else {
    if (!cycle) return;
    const [authoredFirst, period] = cycle;
    const first = authoredFirst - leadIn;
    if (period <= 0 || !Number.isFinite(period) || !Number.isFinite(first))
      return;
    const after = (t: number) =>
      first + Math.max(0, Math.ceil((t - first) / period)) * period;
    event = after(opening + lead);
    if (event > lastFrame) event = after(opening);
    if (event > lastFrame && first <= lastFrame) {
      const latest = first + Math.floor((lastFrame - first) / period) * period;
      if (latest >= visible) event = latest;
    }
  }
  const status =
    event > lastFrame ? "lead-in" : event < opening ? "drawing" : "ready";
  const eventFrame = Math.min(lastFrame, event) * fps;
  event = (leadIn ? Math.ceil(eventFrame - 1e-8) : Math.round(eventFrame)) / fps;
  const lastStart = Math.max(0, Math.floor((duration - 3) * fps + 1e-8) / fps);
  const start =
    status === "lead-in"
      ? lastStart
      : Math.max(
          0,
          Math.min(Math.round((event - lead) * fps) / fps, lastStart),
        );
  return {
    title: direction.title,
    event,
    start,
    end: Math.min(duration, start + 3),
    status,
  };
}
