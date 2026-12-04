import type { Preset } from "./model";
import { mythStone } from "./mythStone";
import { mythHearth } from "./mythHearth";
import { mythSky } from "./mythSky";
import type { TimedStudy } from "./thirdLook";

export const marblePlates = [...mythStone, ...mythHearth, ...mythSky];
export const marbleById = new Map(
  marblePlates.map((plate) => [plate.id, plate]),
);
export const marblePeriod = 12;

export const marbleStudies: TimedStudy[] = marblePlates.map((plate) => ({
  id: plate.id,
  paper: plate.paper,
  cover: 9,
  stages: plate.stages,
  passages: [
    [1.65, plate.symbols[0]],
    [3.8, plate.symbols[1]],
    [9, plate.symbols[2]],
  ],
  action: {
    title: plate.gesture,
    cycle: [9, marblePeriod],
    sound: {
      target: "lustre",
      feature: "level",
      depth: 0.22,
      description: "Let the highlights brighten with the soundtrack.",
    },
  },
}));

export const marblePresets: Preset[] = marblePlates.map((plate) => ({
  id: plate.id,
  name: plate.name,
  category: "Greek mythology",
  description: plate.description,
  unfolding: plate.unfolding,
  after: plate.after,
  columns: 200,
  palettes: [
    { name: "Artist’s inks", colors: plate.colors },
    {
      name: "Attic clay",
      colors: ["#342129", "#8f4c3a", "#cc8b65", "#ffdfb2", "#eaa653"],
    },
    {
      name: "Moonstone",
      colors: ["#22263e", "#626681", "#9cc8c9", "#e4f6e7", "#c5aae6"],
    },
  ],
  controls: [
    {
      key: "gesture",
      label: "Gesture",
      min: 0,
      max: 1,
      step: 0.01,
      default: 0.7,
      unit: "",
    },
    {
      key: "lustre",
      label: "Lustre",
      min: 0,
      max: 1,
      step: 0.01,
      default: 0.65,
      unit: "",
    },
  ],
  variation: plate.name + " in clay",
  variationValues: { gesture: 0.9, lustre: 0.8 },
}));
