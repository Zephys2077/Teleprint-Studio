import type { Preset } from "./model";

// Each recipe contains a shadow, an atmospheric ink, a subject ink, reflected
// light and a paper white. The order on the plate depends on the material.
type Recipe = [name: string, shadow: string, air: string, body: string, glow: string, paper: string];

const recipes = {
  cyanotype: ["Prussian proof", "#21334e", "#386492", "#729ec5", "#b6d8df", "#edf3ea"],
  salt: ["Salt print", "#3f3445", "#765b67", "#b98979", "#e2bc9e", "#fff0d7"],
  malachite: ["Malachite wash", "#29464c", "#457d78", "#83b59a", "#d4c88d", "#f1edd4"],
  lac: ["Madder lake", "#493444", "#785166", "#bd727d", "#eda999", "#ffdfc7"],
  ochre: ["Yellow ochre", "#49403b", "#7b7160", "#be9152", "#ebc877", "#fff0c2"],
  glacier: ["Glacial milk", "#374665", "#5d79a4", "#93b5ca", "#c6dad6", "#f4f1da"],
  violet: ["Violet carbon", "#3e3455", "#705d88", "#ac91b4", "#dcc2c4", "#f6e9db"],
  marine: ["Tidal silver", "#243f55", "#427987", "#81b5bb", "#c5cbbb", "#edf5dd"],
  woad: ["Woad linen", "#343a59", "#52698c", "#90a2b0", "#dbc29e", "#f7eacc"],
  lacquer: ["Persimmon lacquer", "#46363a", "#63796d", "#c86e4d", "#ecad6f", "#f9e6be"],
  moss: ["Moss agate", "#34443e", "#628272", "#a3aa77", "#dabe85", "#f2e8c5"],
  apricot: ["Apricot vellum", "#483b43", "#80636c", "#c38b78", "#edbb94", "#ffedcd"],
  nocturne: ["Midnight enamel", "#29374e", "#466a91", "#a08aa6", "#e1aa87", "#f4dfc3"],
  mulberry: ["Mulberry silk", "#443247", "#746287", "#bc8198", "#e1b1aa", "#fbe4cf"],
  verdigris: ["Copper patina", "#343c41", "#578d89", "#bb8860", "#deb67a", "#f6e8c5"],
  amber: ["Lampblack & honey", "#3d373d", "#766456", "#bc9057", "#eab770", "#fff1d3"],
  willow: ["Willow porcelain", "#334554", "#587e90", "#92b2ac", "#ced4ba", "#f3edcf"],
  azurite: ["Azurite & gold", "#303856", "#536eaa", "#a68d81", "#e1b65f", "#fff0bb"],
  ember: ["Ember glass", "#483543", "#8b5856", "#d37c55", "#f6b876", "#ffebbd"],
  rosewood: ["Rosewood dusk", "#423949", "#6a7388", "#b17d79", "#d9aa8b", "#f7e3c8"],
  lilac: ["Lilac opal", "#39435a", "#657e99", "#ab9bba", "#ded2ba", "#f6f1e1"],
  pearl: ["Warm platinum", "#3d4148", "#6e757f", "#a6a7a1", "#d3c8b6", "#f5eddc"],
  cobalt: ["Cobalt flash", "#293553", "#4368a6", "#629ee0", "#a7cdea", "#d8ebff"],
  carmine: ["Carmine proof", "#472c46", "#8a476a", "#cb697f", "#eaa3ad", "#ffdae0"],
  peacock: ["Peacock foil", "#253c4d", "#377d90", "#50ada5", "#acd2a6", "#d7f2ca"],
  saffron: ["Saffron foil", "#453848", "#805e5b", "#c88747", "#eeb75d", "#ffdb90"],
} satisfies Record<string, Recipe>;

type Ink = keyof typeof recipes;
const selections: Record<string, [Ink, Ink, Ink]> = {
  capybara: ["apricot", "willow", "ochre"],
  jellyfish: ["marine", "mulberry", "ember"],
  aurora: ["malachite", "lilac", "ember"],
  rose: ["lac", "ochre", "lilac"],
  eclipse: ["carmine", "cobalt", "peacock"],
  koi: ["lacquer", "violet", "willow"],
  moth: ["moss", "mulberry", "ochre"],
  tram: ["cyanotype", "lacquer", "mulberry"],
  castle: ["malachite", "azurite", "salt"],
  knight: ["verdigris", "violet", "amber"],
  whale: ["cyanotype", "malachite", "lilac"],
  orrery: ["cobalt", "peacock", "carmine"],
  heron: ["willow", "ochre", "violet"],
  kiln: ["azurite", "lacquer", "malachite"],
  nautilus: ["mulberry", "saffron", "glacier"],
  sail: ["marine", "ember", "violet"],
  waterSteps: ["malachite", "ochre", "cyanotype"],
  kitchenWaltz: ["apricot", "woad", "verdigris"],
  firstPull: ["lacquer", "cyanotype", "ochre"],
  meteorOrchard: ["azurite", "moss", "violet"],
  indigoLoom: ["cyanotype", "lac", "verdigris"],
  starlingFold: ["pearl", "mulberry", "amber"],
  secondCup: ["rosewood", "willow", "amber"],
  duneLace: ["ochre", "marine", "mulberry"],
  foxTracks: ["lacquer", "glacier", "salt"],
  rosin: ["amber", "mulberry", "pearl"],
  glasshouse: ["malachite", "apricot", "lilac"],
  silkKite: ["lacquer", "azurite", "mulberry"],
  farSide: ["carmine", "lilac", "peacock"],
  towerClear: ["azurite", "salt", "malachite"],
  trojanHorse: ["amber", "verdigris", "violet"],
  oculus: ["pearl", "azurite", "apricot"],
  firstFerry: ["marine", "ochre", "rosewood"],
  sharedShelter: ["rosewood", "woad", "apricot"],
  summitCairn: ["glacier", "moss", "ember"],
  birthdayWish: ["amber", "mulberry", "willow"],
  bronzeNoon: ["verdigris", "azurite", "salt"],
  curtainCall: ["lac", "nocturne", "amber"],
  keepsake: ["salt", "woad", "mulberry"],
  velodrome: ["lacquer", "cyanotype", "ochre"],
  openLantern: ["amber", "mulberry", "verdigris"],
  inkSwallow: ["woad", "salt", "lac"],
  acornEaves: ["moss", "amber", "rosewood"],
  rainkeeper: ["marine", "mulberry", "verdigris"],
  homeNeedle: ["woad", "lac", "ochre"],
  tideStair: ["marine", "apricot", "lilac"],
  pocketDuet: ["azurite", "amber", "mulberry"],
  twoWindows: ["nocturne", "malachite", "apricot"],
  glasswing: ["lilac", "malachite", "lac"],
  oneMoreSlice: ["apricot", "moss", "rosewood"],
  borrowedHour: ["peacock", "violet", "saffron"],
  herOwnHat: ["mulberry", "moss", "apricot"],
  sideB: ["mulberry", "verdigris", "amber"],
  twoPortraits: ["salt", "woad", "lac"],
  alongside: ["rosewood", "verdigris", "amber"],
  signalDelay: ["nocturne", "mulberry", "apricot"],
  blueHem: ["woad", "apricot", "mulberry"],
  pearlButton: ["pearl", "verdigris", "lac"],
  sunPatch: ["ochre", "rosewood", "willow"],
  paperHouse: ["salt", "woad", "lacquer"],
  blueSpool: ["azurite", "mulberry", "moss"],
  orangeCourt: ["lacquer", "woad", "ochre"],
  snowLace: ["glacier", "apricot", "violet"],
  moonBasin: ["cobalt", "mulberry", "amber"],
  medusa: ["malachite", "salt", "violet"],
  daphne: ["moss", "lac", "willow"],
  ariadne: ["lac", "azurite", "amber"],
  psyche: ["lilac", "apricot", "malachite"],
  eurydice: ["woad", "salt", "mulberry"],
  penelope: ["pearl", "woad", "carmine"],
  persephone: ["lac", "moss", "amber"],
  atalanta: ["ochre", "malachite", "rosewood"],
  selene: ["glacier", "violet", "amber"],
  iris: ["willow", "verdigris", "mulberry"],
  hestia: ["ember", "woad", "salt"],
  amphitrite: ["marine", "lilac", "verdigris"],
  image: ["cyanotype", "lac", "malachite"],
};

function mountInks(id: string, category: string, recipe: Recipe) {
  const [name, shadow, air, body, glow, paper] = recipe;
  let colors = [shadow, air, body, glow, paper];
  if (category === "Greek mythology") colors = [shadow, air, body, paper, glow];
  if (id === "capybara" || id === "heron") colors = [shadow, glow, body, air, paper];
  if (["rose", "koi", "orrery", "nautilus", "tram"].includes(id)) colors = [shadow, body, glow, air, paper];
  return { name, colors };
}

export function withPrintPalettes(preset: Preset): Preset {
  const editions = selections[preset.id];
  if (!editions) return preset;
  return {
    ...preset,
    palettes: [...preset.palettes, ...editions.map(id => mountInks(preset.id, preset.category, recipes[id]))],
  };
}
