import type { Preset } from "./model";
import type { TimedStudy } from "./thirdLook";

type InkPalette = [
  name: string,
  shadow: string,
  cool: string,
  mid: string,
  warm: string,
  light: string,
];

interface Entry {
  id: string;
  name: string;
  category: "Romance" | "Solo cat";
  description: string;
  cue: [number, string];
  stages: TimedStudy["stages"];
  functions: [string, string, string];
  dials: [string, string];
  inks: [InkPalette, InkPalette, InkPalette];
  variation: string;
  values: [number, number];
  audio: [TimedStudy["action"]["sound"]["feature"], string, 0 | 1];
}

const entries: Entry[] = [
  {
    id: "sideB",
    name: "Side B",
    category: "Romance",
    description:
      "He turns the record over. She leaves her coat on the stool and stays for the other side.",
    cue: [10.5, "He turns the record over"],
    stages: [
      "Apricot label",
      "Record grooves",
      "Two listeners",
      "The other side",
    ],
    functions: ["followRunout", "liftTheRim", "turnRecord"],
    dials: ["Disc speed", "Shop light"],
    inks: [
      ["Runout", "#40404b", "#557f79", "#a87181", "#c58d76", "#f5c48c"],
      ["Cherry Vinyl", "#353345", "#497c87", "#b24f6a", "#c48d86", "#ffd4ab"],
      ["Closing Time", "#394455", "#678396", "#967d91", "#c69e85", "#f1deb1"],
    ],
    variation: "After Closing",
    values: [28, 77],
    audio: ["level", "Warm the record shop as the track fills out.", 1],
  },
  {
    id: "twoPortraits",
    name: "Two Portraits",
    category: "Romance",
    description:
      "Two dates turn their sketchbooks towards each other. Her last pencil stroke catches his crooked forelock.",
    cue: [10, "Her page turns towards him"],
    stages: [
      "Pencil outline",
      "Two sketchbooks",
      "The crooked curl",
      "Pages turn",
    ],
    functions: ["turnHisSketch", "showForelock", "turnHerSketch"],
    dials: ["Page turn", "Pencil weight"],
    inks: [
      ["Sanguine", "#433a46", "#68898a", "#995f69", "#c9977c", "#ead1a9"],
      ["Red Chalk", "#493e48", "#798079", "#a95d52", "#c68b73", "#f1d9b2"],
      ["Silverpoint", "#354051", "#698893", "#8f768e", "#b39ca2", "#e2dccb"],
    ],
    variation: "Soft Graphite",
    values: [38, 83],
    audio: ["mid", "Deepen the pencil strokes with the midrange.", 1],
  },
  {
    id: "alongside",
    name: "Alongside",
    category: "Romance",
    description:
      "He walks beside her departing train. Their palms line up for one stride before the window pulls away.",
    cue: [9.5, "Their palms line up"],
    stages: [
      "Carriage stripe",
      "Sash and platform",
      "Lifted hands",
      "Last stride",
    ],
    functions: ["paceCarriage", "raisePalms", "alignPalms"],
    dials: ["Carriage pace", "Platform light"],
    inks: [
      ["Rail Green", "#414752", "#638381", "#9c727b", "#cca288", "#e1bd91"],
      ["Night Express", "#29384e", "#57799a", "#926d8a", "#b68e88", "#f2d4ac"],
      ["June Morning", "#414b49", "#78968a", "#ab7c71", "#d6a889", "#f5e4b5"],
    ],
    variation: "Local Service",
    values: [31, 75],
    audio: [
      "level",
      "Lift the light along the platform as the music rises.",
      1,
    ],
  },
  {
    id: "signalDelay",
    name: "Signal Delay",
    category: "Romance",
    description:
      "A woman at home reaches towards a man at sea. Their hands meet across the glass a beat apart.",
    cue: [10, "Her palm meets his image"],
    stages: ["Tablet edge", "Porthole", "His raised hand", "Her answer"],
    functions: ["raiseHisHand", "waitForReply", "touchTheGlass"],
    dials: ["Reply delay", "Screen glow"],
    inks: [
      ["Cabin Blue", "#373447", "#536c80", "#9b666e", "#c28e78", "#eecaa0"],
      ["Night Watch", "#30374d", "#4e7793", "#957389", "#ad8f88", "#e8d5b8"],
      ["Home Fire", "#413344", "#556e75", "#b2766e", "#d5a489", "#f9dfab"],
    ],
    variation: "Across the Water",
    values: [82, 68],
    audio: ["mid", "Bring out the screen light on their fingertips.", 1],
  },
  {
    id: "blueHem",
    name: "Blue Hem",
    category: "Romance",
    description:
      "On the courthouse steps a groom frees a snag in his bride’s dress. She offers him her hand as the blue silk falls.",
    cue: [10.5, "The caught fold falls loose"],
    stages: ["Stone steps", "Blue train", "Brass pin", "A hand to stand"],
    functions: ["noticeTheSnag", "kneelAtTheStep", "freeTheSilk"],
    dials: ["Silk slack", "Step light"],
    inks: [
      ["Civil Blue", "#454251", "#7999b3", "#9c8791", "#c6a498", "#e1c7a0"],
      ["Delft", "#38435b", "#648bbf", "#957988", "#c5a499", "#f4d5af"],
      ["Blush Silk", "#514056", "#a37898", "#a18794", "#cf9f91", "#f6d8ab"],
    ],
    variation: "Something Blue",
    values: [81, 67],
    audio: [
      "treble",
      "Catch the higher notes along the edges of the steps.",
      1,
    ],
  },
  {
    id: "pearlButton",
    name: "Pearl Button",
    category: "Romance",
    description:
      "She helps her husband fasten his cuff. His hand rests over hers on their quilt.",
    cue: [12, "She guides the button through"],
    stages: [
      "Quilt stitching",
      "Cuff and slit",
      "Pearl button",
      "Resting hands",
    ],
    functions: ["steadyTheCuff", "makeRoomForHer", "guideTheButton"],
    dials: ["Hand pause", "Lamplight"],
    inks: [
      ["Rose Quilt", "#554b58", "#70908c", "#995c72", "#c39786", "#e2c7b2"],
      ["Evening Linen", "#454857", "#798792", "#997c95", "#c69e8e", "#f6d9af"],
      ["Madder", "#503e46", "#777d71", "#ab6363", "#cc967f", "#f5dbb8"],
    ],
    variation: "By the Bedside",
    values: [78, 38],
    audio: ["level", "Warm the pearl and the nearby quilt stitching.", 1],
  },
  {
    id: "sunPatch",
    name: "Sun Patch",
    category: "Solo cat",
    description:
      "A tabby on the sill opens one eye and stretches both paws into the last stripe of morning sun.",
    cue: [9, "Both paws find the light"],
    stages: ["Sill and blinds", "Tabby stripes", "Reaching paws", "In the sun"],
    functions: ["followWindowLight", "settleOnSill", "stretchToSun"],
    dials: ["Light travel", "Stretch length"],
    inks: [
      ["Oat Milk", "#59525b", "#949e94", "#b88e67", "#cca676", "#ebd0a0"],
      [
        "Apricot Morning",
        "#5b4951",
        "#8c9e93",
        "#b87960",
        "#d7a06e",
        "#f8d99e",
      ],
      ["Cool Sill", "#4d5663", "#87a3aa", "#9d8582", "#bfa398", "#eee0bb"],
    ],
    variation: "Late Morning",
    values: [78, 83],
    audio: ["level", "Move the sun stripe a little farther with the track.", 0],
  },
  {
    id: "paperHouse",
    name: "Paper House",
    category: "Solo cat",
    description:
      "A calico works its way into a carton. One ear lifts the flap before its chin settles on the rim.",
    cue: [8.5, "One ear lifts the flap"],
    stages: [
      "Packing creases",
      "Calico patches",
      "The loose flap",
      "Chin on the edge",
    ],
    functions: ["enterTheCarton", "restOnTheCrease", "raiseTheFlap"],
    dials: ["Flap swing", "Floor light"],
    inks: [
      ["Packing Paper", "#41434d", "#657d7c", "#a37b65", "#c89975", "#edd8b1"],
      ["Rainy Studio", "#394758", "#6f8d98", "#937b79", "#b99b88", "#eadebd"],
      ["October Box", "#514144", "#737f65", "#b87c5b", "#d5a370", "#f8e1b5"],
    ],
    variation: "Window Seat",
    values: [76, 72],
    audio: ["mid", "Lift the window light on the studio floor.", 1],
  },
  {
    id: "blueSpool",
    name: "Blue Spool",
    category: "Solo cat",
    description:
      "A tuxedo cat hooks a cobalt thread. The reel turns and the loop goes slack beneath its white paw.",
    cue: [9.5, "The reel turns under a single pull"],
    stages: [
      "The worktable",
      "Thread and reel",
      "A hooked paw",
      "The loose loop",
    ],
    functions: ["suspendTheThread", "settleTheLoop", "turnTheReel"],
    dials: ["Thread slack", "Reel travel"],
    inks: [
      ["Cobalt Thread", "#3e3949", "#41699a", "#678477", "#ac847a", "#ebd4ad"],
      ["Red Thread", "#423940", "#b64d64", "#7a8a80", "#b18a72", "#f6dec1"],
      ["Sea Silk", "#394752", "#419b9b", "#708699", "#b09a88", "#f5dec1"],
    ],
    variation: "Loose Winding",
    values: [87, 70],
    audio: ["bass", "Let low notes loosen the thread on the table.", 0],
  },
  {
    id: "orangeCourt",
    name: "Orange Court",
    category: "Solo cat",
    description:
      "A ginger tabby stops an orange with its paw. Once it stops rocking, the fruit makes a fine chin rest.",
    cue: [9, "A paw stops the orange"],
    stages: ["Glazed tiles", "Orange branches", "Paw and rind", "A chin rest"],
    functions: ["rollAcrossTheTiles", "restAgainstTheRind", "stopTheOrange"],
    dials: ["Roll distance", "Leaf shadow"],
    inks: [
      ["Seville", "#3e4b50", "#708d7a", "#a37268", "#cf875b", "#edbd86"],
      ["Terracotta", "#494349", "#788360", "#b67762", "#dd8b51", "#f2cd8d"],
      ["Winter Citrus", "#394b60", "#728f94", "#9e7979", "#cd9266", "#f4d6a6"],
    ],
    variation: "Under the Leaves",
    values: [77, 81],
    audio: ["mid", "Bring out the shadows of the orange leaves.", 1],
  },
  {
    id: "snowLace",
    name: "Snow Lace",
    category: "Solo cat",
    description:
      "A dark cat follows a snowflake onto its nose. After one lick a bead of water clings to its whisker.",
    cue: [9.5, "The flake touches the nose"],
    stages: ["Slate roofs", "Dark whiskers", "The white flake", "One bead"],
    functions: ["driftToTheNose", "lickTheSnow", "watchTheCrystal"],
    dials: ["Flake drift", "Whisker light"],
    inks: [
      ["Blue Slate", "#343542", "#617083", "#8b838d", "#b6b69c", "#e4e5dc"],
      ["Lilac Snow", "#393345", "#77708d", "#9d8c9a", "#c0b4ae", "#f5e9df"],
      ["Winter Moss", "#303b41", "#657d7e", "#8d9690", "#b3b99b", "#edecd3"],
    ],
    variation: "First Flurry",
    values: [80, 78],
    audio: ["treble", "Pick out the whisker and its droplet on high notes.", 1],
  },
  {
    id: "moonBasin",
    name: "Moon Basin",
    category: "Solo cat",
    description:
      "A smoke-grey cat laps the reflected moon apart. The water grows still beneath its lifted chin.",
    cue: [10.5, "The first ring cuts the moon"],
    stages: ["Basin rim", "Smoke-grey coat", "A broken moon", "Still water"],
    functions: ["leanOverWater", "gatherTheDrop", "breakTheReflection"],
    dials: ["Ripple reach", "Moonlight"],
    inks: [
      ["Pewter Moon", "#243747", "#526b7d", "#879aa0", "#b6c4bd", "#e4d9aa"],
      ["Copper Moon", "#323647", "#665c70", "#9e888c", "#c7a5a1", "#f4c79b"],
      ["Jade Water", "#233d41", "#527574", "#84a4a0", "#b9cabb", "#ece4b1"],
    ],
    variation: "Full Moon",
    values: [88, 84],
    audio: ["level", "Light the reflected moon as the music swells.", 1],
  },
];

function key(label: string) {
  return (
    label[0].toLowerCase() +
    label.slice(1).replace(/ (.)/g, (_, letter: string) => letter.toUpperCase())
  );
}
export const fifthPresets: Preset[] = entries.map((entry) => ({
  id: entry.id,
  name: entry.name,
  category: entry.category,
  description: entry.description,
  columns: 136,
  controls: entry.dials.map((label) => ({
    key: key(label),
    label,
    min: 0,
    max: 100,
    step: 1,
    default: 50,
    unit: "%",
  })),
  palettes: entry.inks.map(([name, ...colors]) => ({ name, colors })),
  variation: entry.variation,
  variationValues: Object.fromEntries(
    entry.dials.map((label, i) => [key(label), entry.values[i]]),
  ),
}));
export const fifthLook: TimedStudy[] = entries.map((entry) => ({
  id: entry.id,
  cover: entry.cue[0],
  paper: 0x161722,
  stages: entry.stages,
  passages: [
    [1.9, entry.functions[0]],
    [4.2, entry.functions[1]],
    [entry.cue[0], entry.functions[2]],
  ],
  action: {
    title: entry.cue[1],
    cycle: [entry.cue[0], 20],
    sound: {
      target: key(entry.dials[entry.audio[2]]),
      feature: entry.audio[0],
      depth: 0.16,
      description: entry.audio[1],
    },
  },
}));
const ids = new Set(entries.map((entry) => entry.id));
export function isFifthLook(id: string) {
  return ids.has(id);
}
