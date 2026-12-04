import type { MythPlate } from "./mythTypes";

export const mythHearth: MythPlate[] = [
  {
    id: "eurydice",
    name: "Eurydice",
    description:
      "Eurydice reaches for the man leading her out of the underworld. Her arms are steady. Her lowered eyes give away the effort.",
    gesture: "The sleeve trembles at her wrist",
    unfolding:
      "Her lowered eyelid appears between her curls and lifted shoulder. Sea-green cloth trails behind her. A tremor runs through the pale sleeve above her outstretched arm.",
    stages: [
      "A lowered eyelid",
      "Wind in the mantle",
      "The arm extended",
      "A tremor at the cuff",
    ],
    symbols: ["gatherTheCurls", "drawBackTheMantle", "trembleAtTheCuff"],
    paper: 0x0d111b,
    colors: ["#263449", "#628294", "#a9c9cc", "#f3f2df", "#94d6cd"],
    focus: [55.7, 47.8],
    accent: [75.1, 83.1],
    after: {
      artist: "Edward Poynter",
      work: "Orpheus and Eurydice (1862)",
      url: "https://commons.wikimedia.org/wiki/File:Sir_Edward_John_Poynter_-_Orpheus_and_Eurydice.jpg",
      license: "Public domain",
    },
  },
  {
    id: "penelope",
    name: "Penelope",
    description:
      "Penelope has set her work aside. Her temple rests in her palm, and her eyes travel farther than the room around her.",
    gesture: "Her sleeve settles under her elbow",
    unfolding:
      "Her eyes emerge from the shadow beneath her hair. You see the cheek resting against her fingers, then the full weight of her forearm. The pale sleeve settles into a deeper fold.",
    stages: [
      "The waiting eyes",
      "Hair in half-light",
      "Cheek against the hand",
      "The weight of a sleeve",
    ],
    symbols: ["lightTheParting", "keepThePalmStill", "settleTheSleeve"],
    paper: 0x18121a,
    colors: ["#362835", "#856370", "#c89c88", "#f4dcca", "#d1a35b"],
    focus: [49.1, 39.9],
    accent: [25.4, 89.4],
    after: {
      artist: "Angelica Kauffmann",
      work: "Penelope at Her Loom (1764)",
      url: "https://commons.wikimedia.org/wiki/File:Angelica_Kaufmann_-_Penelope_at_her_Loom.jpg",
      license: "Public domain",
    },
  },
  {
    id: "persephone",
    name: "Persephone",
    description:
      "Persephone holds the bitten fruit close. Her hand stays with the pomegranate while her glance goes somewhere else.",
    gesture: "The pomegranate lifts a little",
    unfolding:
      "Her sideways glance cuts through the dark. The curls gather around her face and the folds of her gown reach her shoulder. In her hand the pomegranate lifts, its open seeds catching a garnet light.",
    stages: [
      "A sideways glance",
      "The weight of her curls",
      "Silk at the shoulder",
      "A lifted pomegranate",
    ],
    symbols: [
      "traceTheLooseCurl",
      "breatheThroughTheSilk",
      "liftThePomegranate",
    ],
    paper: 0x18151b,
    colors: ["#352838", "#785c70", "#c3a4a2", "#f6e4cd", "#d45f6f"],
    focus: [35.7, 43.7],
    accent: [37.2, 88.3],
    after: {
      artist: "Dante Gabriel Rossetti",
      work: "Proserpine (1874)",
      url: "https://commons.wikimedia.org/wiki/File:Dante_Gabriel_Rossetti_-_Proserpine.jpg",
      license: "Public domain",
    },
  },
  {
    id: "atalanta",
    name: "Atalanta",
    description:
      "The hunt is over. Atalanta turns toward Meleager with a questioning look, her shoulder still lifted from the chase.",
    gesture: "Her collar rises with one breath",
    unfolding:
      "The upward glance comes first. Light follows the braid around the back of her head and finds the clasp on her shoulder. A breath lifts the edge of her hunting dress, then lets it fall.",
    stages: [
      "The upward glance",
      "A tightly coiled braid",
      "The hunting dress",
      "One catching breath",
    ],
    symbols: ["followTheBraid", "gatherTheHuntingDress", "raiseTheClasp"],
    paper: 0x171815,
    colors: ["#332b30", "#846960", "#ceaa88", "#fae4bb", "#da9861"],
    focus: [58.4, 49.1],
    accent: [36.8, 88.6],
    after: {
      artist: "Peter Paul Rubens",
      work: "Atalanta and Meleager (about 1616)",
      url: "https://www.metmuseum.org/art/collection/search/437523",
      license: "CC0 · The Metropolitan Museum of Art",
    },
  },
];
