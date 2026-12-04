import type { MythPlate } from "./mythTypes";

export const mythSky: MythPlate[] = [
  {
    id: "selene",
    name: "Selene",
    description:
      "Selene looks up as though the night has called her name. Her lips are parted, but she has yet to answer.",
    gesture: "Moonlight catches the crescent",
    unfolding:
      "One upturned eye appears first, then the delicate shadow between her parted lips. Silver touches the clasp at her shoulder. The last glint travels up to the little crescent nestled in her hair.",
    after: {
      artist: "Bartholomeus Spranger",
      work: "Diana – Luna",
      url: "https://commons.wikimedia.org/wiki/File:Bartholomeus_Spranger_-_Diana_%E2%80%93_Luna.jpg",
      license: "Public domain",
    },
    stages: ["An upturned eye", "Parted lips", "The shoulder clasp", "The silver crescent"],
    symbols: ["wakeNightSilk", "catchTheClasp", "silverTheCrescent"],
    paper: 0x0b1120,
    colors: ["#343348", "#77839f", "#bfcfdd", "#f1eee4", "#f2d5af"],
    focus: [44, 43],
    accent: [49, 16],
  },
  {
    // Keep the original catalogue key for saved scenes, film cuts and shared variations.
    id: "iris",
    name: "Hebe",
    description:
      "Hebe, the cupbearer, pauses between guests. A smile just reaches her eyes as she looks up to see who is waiting.",
    gesture: "Light finds the gold at her shoulder",
    unfolding:
      "The eyes take shape first, followed by her lips and the rose ribbon between her curls. A loose lock lifts off the linen. Light moves along the fine gold edging and gathers at her shoulder fastening.",
    after: {
      artist: "Élisabeth Louise Vigée Le Brun",
      work: "Portrait of Anna Pitt as Hebe",
      url: "https://commons.wikimedia.org/wiki/File:Elisabeth_Vig%C3%A9e-Lebrun_-_Portrait_of_Anna_Pitt_as_Hebe_-_WGA25079.jpg",
      license: "Public domain",
    },
    stages: ["A sidelong smile", "The rose ribbon", "A loosening curl", "The gold fastening"],
    symbols: ["catchTheRibbon", "loosenTheCurl", "lightTheFastening"],
    paper: 0x18131a,
    colors: ["#4b3441", "#a17173", "#e2b39a", "#fff0d8", "#efbe73"],
    focus: [48, 50],
    accent: [31, 87],
  },
  {
    id: "hestia",
    name: "Hestia",
    description:
      "The fire is just below the frame. Amber reaches the fold at her throat while she gazes upward, listening to the room.",
    gesture: "Emberlight crosses the linen",
    unfolding:
      "Light picks out the raised eye, the tilted cheek and the long line of her throat. Fine folds of linen cross her shoulder. A soft rise in the cloth catches the amber from an unseen flame.",
    after: {
      artist: "François Lemoyne",
      work: "A Vestal Virgin Tending Fire",
      url: "https://collections.artsmia.org/art/1593",
      license: "Public domain",
    },
    stages: ["The lifted gaze", "Warmth on the jaw", "Folds at the shoulder", "Returning emberlight"],
    symbols: ["warmTheJaw", "liftTheLinen", "bringEmberlight"],
    paper: 0x190f18,
    colors: ["#493540", "#9c7072", "#dcaa8c", "#fff0cd", "#f7a362"],
    focus: [53, 30],
    accent: [36, 84],
  },
  {
    id: "amphitrite",
    name: "Amphitrite",
    description:
      "The sea queen holds Neptune’s gaze across the water. Her expression is quiet enough that a ripple of light catches the eye.",
    gesture: "A reflection crosses her shoulder",
    unfolding:
      "Fine engraved lines gather at the eye and turn around the cheek. Curls rise to a knot above her brow. Her chin stays lifted while a band of reflected light travels down the bare slope of her shoulder.",
    after: {
      artist: "Hendrick Goltzius",
      work: "Neptune and Amphitrite",
      url: "https://www.nga.gov/artworks/154023-neptune-and-amphitrite",
      license: "Public domain",
    },
    stages: ["A sidelong glance", "Pinned curls", "The lifted chin", "A traveling reflection"],
    symbols: ["traceTheHairpin", "raiseTheSeaLight", "carryTheRipple"],
    paper: 0x0a171d,
    colors: ["#2d444f", "#618e91", "#b0d4bd", "#f1edce", "#c6e5f3"],
    focus: [64, 53],
    accent: [38, 101],
  },
];

