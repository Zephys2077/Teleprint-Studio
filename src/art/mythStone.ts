import type { MythPlate } from "./mythTypes";

export const mythStone: MythPlate[] = [
  {
    id: "medusa",
    name: "Medusa",
    description:
      "She holds her head high, but her brows draw together and her lips part. The serpents stir before she can speak.",
    gesture: "A coil lifts at her temple",
    unfolding:
      "One troubled eye emerges from the dark. Cool light finds the crease between her brows and the soft parting of her lips. Above her cheek a temple coil lifts, then slowly rests.",
    stages: [
      "The drawn brow",
      "Lips in half light",
      "A crown of coils",
      "The temple stirs",
    ],
    symbols: ["keepHerComposure", "partHerLips", "liftTheTempleCoil"],
    paper: 0x0b141b,
    colors: ["#263759", "#487f89", "#91d4b4", "#e0f2d9", "#91bbd5"],
    focus: [42.2, 50],
    accent: [76.1, 36.4],
    after: {
      artist: "Gian Lorenzo Bernini",
      work: "Bust of Medusa",
      url: "https://commons.wikimedia.org/wiki/File:Medusa_Bernini_Musei_Capitolini.jpg",
      license: "Public-domain photograph by Marie-Lan Nguyen (Jastrow), Capitoline Museums.",
    },
  },
  {
    id: "daphne",
    name: "Daphne",
    description:
      "Daphne has stopped running. Before the laurel takes hold, she lowers her eyes and takes one slow breath.",
    gesture: "One shoulder rises with her breath",
    unfolding:
      "Her eyelid and the bridge of her nose come into focus. Soft waves of hair tuck behind a narrow band. The portrait widens to the slope of her neck as a single breath lifts her shoulder.",
    stages: [
      "A lowered eyelid",
      "Waves under linen",
      "The turning neck",
      "A quiet breath",
    ],
    symbols: ["lowerHerEyes", "combTheWaves", "drawBreath"],
    paper: 0x101614,
    colors: ["#2b443e", "#68866c", "#c5bfa0", "#eeead6", "#acae7a"],
    focus: [48.6, 52.7],
    accent: [73.2, 92.7],
    after: {
      artist: "Harriet Goodhue Hosmer",
      work: "Daphne",
      url: "https://www.metmuseum.org/art/collection/search/11157",
      license: "The Metropolitan Museum of Art. CC0 Open Access.",
    },
  },
  {
    id: "ariadne",
    name: "Ariadne",
    description:
      "Ariadne sleeps with both arms behind her head. A fold of silk slips into shadow with the rise and fall of her breathing.",
    gesture: "Silk rises with her breath",
    unfolding:
      "The dark strokes of a closed eyelid appear first. Her cheek rests against her raised arm. The drawing follows the second arm around her head, then finds the silk rising across her chest.",
    stages: [
      "The closed eyelid",
      "A cheek at rest",
      "Her arms in an arch",
      "Breath in the silk",
    ],
    symbols: ["restHerEyelids", "loosenTheSleeve", "breatheInSilk"],
    paper: 0x17151b,
    colors: ["#393344", "#885a70", "#d5a391", "#f9dbc5", "#e3a07e"],
    focus: [52.8, 55.1],
    accent: [31.1, 83],
    after: {
      artist: "John William Waterhouse",
      work: "Ariadne",
      url: "https://commons.wikimedia.org/wiki/File:Ariadne_by_John_William_Waterhouse_(1898).jpg",
      license: "Public domain.",
    },
  },
  {
    id: "psyche",
    name: "Psyche",
    description:
      "Psyche leans close to a golden box. Curiosity has brought her this far. Her thumb holds the lid as she looks into the narrow opening.",
    gesture: "The gold lid tips open",
    unfolding:
      "The shadow under her brow appears beneath a sweep of hair. One palm steadies the box while her other hand rests against the lid. A thin gold edge lifts into the light.",
    stages: [
      "A searching eye",
      "The bent neck",
      "Hands on the box",
      "Gold at the hinge",
    ],
    symbols: ["searchTheDark", "cupTheCasket", "tipTheGoldenLid"],
    paper: 0x101522,
    colors: ["#36374d", "#817275", "#cdb198", "#eee0cf", "#f6c173"],
    focus: [43.3, 47.7],
    accent: [26.3, 56.9],
    after: {
      artist: "John William Waterhouse",
      work: "Psyche Opening the Golden Box",
      url: "https://commons.wikimedia.org/wiki/File:Psyche-Waterhouse.jpg",
      license: "Public domain.",
    },
  },
];
